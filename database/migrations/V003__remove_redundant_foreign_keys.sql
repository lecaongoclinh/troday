-- Existing V5 databases only. Select the target database first.
-- Requires enforced CHECK constraints and the original V5 composite keys.
-- Representative membership implies contract existence through room_tenants.
-- Consent and proposal actors are constrained by ck_occupant_join_requests_applicant_consent
-- and ck_proposal_evidence to equal IDs already checked by the remaining FKs.

SET @ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'contract_revisions'
      AND constraint_name = 'fk_revisions_contract'
), 'ALTER TABLE contract_revisions DROP FOREIGN KEY fk_revisions_contract', 'DO 0');
PREPARE fk_cleanup FROM @ddl;
EXECUTE fk_cleanup;
DEALLOCATE PREPARE fk_cleanup;

SET @ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'contract_change_requests'
      AND constraint_name = 'fk_changes_contract'
), 'ALTER TABLE contract_change_requests DROP FOREIGN KEY fk_changes_contract', 'DO 0');
PREPARE fk_cleanup FROM @ddl;
EXECUTE fk_cleanup;
DEALLOCATE PREPARE fk_cleanup;

SET @ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'occupant_join_requests'
      AND constraint_name = 'fk_join_contract'
), 'ALTER TABLE occupant_join_requests DROP FOREIGN KEY fk_join_contract', 'DO 0');
PREPARE fk_cleanup FROM @ddl;
EXECUTE fk_cleanup;
DEALLOCATE PREPARE fk_cleanup;

SET @ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'occupant_join_requests'
      AND constraint_name = 'fk_join_applicant_consent'
), 'ALTER TABLE occupant_join_requests DROP FOREIGN KEY fk_join_applicant_consent', 'DO 0');
PREPARE fk_cleanup FROM @ddl;
EXECUTE fk_cleanup;
DEALLOCATE PREPARE fk_cleanup;

SET @ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'room_viewing_proposals'
      AND constraint_name = 'fk_proposal_reviewer'
), 'ALTER TABLE room_viewing_proposals DROP FOREIGN KEY fk_proposal_reviewer', 'DO 0');
PREPARE fk_cleanup FROM @ddl;
EXECUTE fk_cleanup;
DEALLOCATE PREPARE fk_cleanup;

SET @ddl = IF(EXISTS (
    SELECT 1 FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'room_viewing_proposals'
      AND constraint_name = 'fk_proposal_withdrawer'
), 'ALTER TABLE room_viewing_proposals DROP FOREIGN KEY fk_proposal_withdrawer', 'DO 0');
PREPARE fk_cleanup FROM @ddl;
EXECUTE fk_cleanup;
DEALLOCATE PREPARE fk_cleanup;
