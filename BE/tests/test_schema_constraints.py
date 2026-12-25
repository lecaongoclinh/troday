"""Validate core references and application validation on an isolated test database."""
import json
import os
import subprocess
from pathlib import Path
import unittest

from test_regressions import BASE, DB_PORT, call, data, rows, sql

POLICY = json.loads((Path(__file__).parent / 'fixtures/constraint-policy.json').read_text(encoding='utf-8'))


@unittest.skipUnless(os.getenv('TRODAY_ALLOW_TEST_WRITES') == '1', 'Requires isolated test database')
class SchemaConstraintPolicy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not BASE.startswith(('http://127.0.0.1:', 'http://localhost:')) or DB_PORT == '3306':
            raise RuntimeError('Schema checks require a dedicated local MySQL port and API')

    def test_database_keeps_core_foreign_keys_and_omits_transitive_duplicates(self):
        actual = set(sql("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS "
                         "WHERE CONSTRAINT_SCHEMA=DATABASE() AND CONSTRAINT_TYPE='FOREIGN KEY'").splitlines())
        self.assertEqual({fk['name'] for fk in POLICY['retainedForeignKeys']}, actual)
        self.assertFalse(set(POLICY['removedForeignKeys']) & actual)

    def test_core_foreign_keys_reject_orphan_references(self):
        with self.assertRaises(subprocess.CalledProcessError) as failure:
            sql("INSERT INTO favorite_posts(user_id,post_id) VALUES(99999999,99999999)")
        self.assertIn(b'1452', failure.exception.stderr)

    def test_residency_link_schema_is_retired(self):
        columns = sql("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() "
                      "AND ((TABLE_NAME='verification_tokens' AND COLUMN_NAME='target_room_tenant_id') "
                      "OR (TABLE_NAME='room_tenants' AND COLUMN_NAME='account_linked_at'))")
        self.assertEqual('0', columns)
        self.assertEqual('0', sql("SELECT COUNT(*) FROM verification_tokens "
                                  "WHERE purpose='OCCUPANT_LINK' AND revoked_at IS NULL"))

    def test_residency_link_endpoints_are_retired(self):
        for path in ['/me/residency-links', '/contracts/1/members/2/account-invitations']:
            status, body, _ = call(path, body={}, method='POST')
            self.assertEqual(404, status, body)

    def test_service_catalog_schema_is_retired(self):
        self.assertEqual('0', sql("SELECT COUNT(*) FROM information_schema.TABLES "
                                  "WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='rental_services'"))
        self.assertEqual('0', sql("SELECT COUNT(*) FROM information_schema.COLUMNS "
                                  "WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='house_services' "
                                  "AND COLUMN_NAME='catalog_service_id'"))

    def test_service_catalog_endpoints_are_retired(self):
        for path, method in [('/rental-services', 'GET'), ('/admin/rental-services', 'POST'),
                             ('/admin/rental-services/1', 'PATCH')]:
            status, body, _ = call(path, body={} if method != 'GET' else None, method=method)
            self.assertEqual(404, status, body)

    def test_simple_checks_are_removed_and_workflow_guards_remain(self):
        checks = set(sql("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS "
                         "WHERE CONSTRAINT_SCHEMA=DATABASE() AND CONSTRAINT_TYPE='CHECK'").splitlines())
        self.assertEqual(POLICY['retainedCheckCount'], len(checks))
        self.assertFalse(set(POLICY['removedChecks']) & checks)
        self.assertTrue(set(POLICY['proofChecks']) <= checks)
        self.assertTrue({'ck_contracts_source_evidence', 'ck_contracts_representative',
                         'ck_invite_status', 'ck_invite_delivery',
                         'ck_room_tenants_stay_dates', 'ck_invoice_items_price',
                         'ck_invoice_items_meter', 'ck_conversations_context',
                         'ck_proposal_evidence'} <= checks)

    def test_reference_lookups_keep_their_index_coverage(self):
        indexes = {}
        result = sql("SELECT TABLE_NAME,INDEX_NAME,GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX SEPARATOR ',') "
                     "FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() "
                     "GROUP BY TABLE_NAME,INDEX_NAME")
        for line in result.splitlines():
            table, name, columns = line.split('\t')
            indexes.setdefault(table, []).append(columns.split(','))
        for requirement in POLICY['lookupRequirements']:
            expected = requirement['columns']
            with self.subTest(table=requirement['table'], columns=expected):
                self.assertTrue(any(actual[:len(expected)] == expected
                                    for actual in indexes.get(requirement['table'], [])))

    def test_backend_rejects_values_after_their_database_checks_are_removed(self):
        owner = data('/auth/login', body={'identifier': 'landlord01@troday.example', 'password': '123456'}, method='POST')
        house = rows(data('/houses', owner['accessToken']))[0]['id']
        status, body, _ = call(f'/houses/{house}/rooms', owner['accessToken'],
                              {'code': 'INVALID-AREA', 'area': -1, 'capacity': 2,
                               'rentAmount': 1000000, 'depositAmount': 0}, 'POST')
        self.assertEqual(422, status, body)
        status, body, _ = call(f'/houses/{house}/services', owner['accessToken'],
                              {'name': 'Invalid price', 'unit': 'month',
                               'calculationMethod': 'PER_ROOM', 'unitPrice': -1}, 'POST')
        self.assertEqual(422, status, body)
        status, body, _ = call('/auth/register', body={'fullName': 'Missing contact',
                                                      'password': 'Valid-test-password-123'}, method='POST')
        self.assertEqual(422, status, body)
