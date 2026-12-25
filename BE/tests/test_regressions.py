"""API regressions against an isolated seeded MySQL instance. Never point at production.

TRODAY_TEST_API=http://127.0.0.1:18081/api/v1
TRODAY_TEST_MYSQL=<mysql executable>; TRODAY_TEST_DB_PORT=33572
TRODAY_ALLOW_TEST_WRITES=1 python -X utf8 -m unittest discover -s tests -v
"""
import base64
from concurrent.futures import ThreadPoolExecutor
import csv
import io
import datetime as dt
from decimal import Decimal
import hashlib
import json
import os
from pathlib import Path
import subprocess
import time
import unittest
import urllib.error
import urllib.request
import uuid

BASE = os.getenv('TRODAY_TEST_API', 'http://127.0.0.1:18081/api/v1')
MYSQL = os.getenv('TRODAY_TEST_MYSQL', r'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe')
DB_PORT = os.getenv('TRODAY_TEST_DB_PORT', '33572')
TODAY = dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).date()

def sql(statement):
    result = subprocess.run([MYSQL, '--protocol=tcp', '-h127.0.0.1', '-P'+DB_PORT, '-uroot', '--default-character-set=utf8mb4', '-N', '-B', 'troday'], input=statement.encode(), stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
    return result.stdout.decode('utf-8').strip()

def call(path, token=None, body=None, method='GET', headers=None, raw=None):
    h = {'Accept':'application/json', **(headers or {})}
    if token: h['Authorization']='Bearer '+token
    if method != 'GET': h.setdefault('Idempotency-Key', str(uuid.uuid4()))
    if body is not None: h['Content-Type']='application/json'
    data = raw if raw is not None else json.dumps(body,ensure_ascii=False).encode() if body is not None else None
    request = urllib.request.Request(BASE+path, data=data, method=method, headers=h)
    try: response=urllib.request.urlopen(request, timeout=25)
    except urllib.error.HTTPError as error: response=error
    value=response.read(); response.close()
    return response.status, json.loads(value) if 'json' in response.headers.get('Content-Type','') else value, response.headers

def data(path, token=None, body=None, method='GET', headers=None):
    status, result, _=call(path,token,body,method,headers)
    if status>=400: raise AssertionError(f'{method} {path}: {status} {result}')
    return result['data']

def rows(value): return value.get('items',[]) if isinstance(value,dict) else value

@unittest.skipUnless(os.getenv('TRODAY_ALLOW_TEST_WRITES')=='1','Requires isolated test database and explicit test-write flag')
class Regressions(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not BASE.startswith(('http://127.0.0.1:', 'http://localhost:')) or DB_PORT=='3306':
            raise RuntimeError('Tests require a dedicated local MySQL port and API')
        cls.admin=data('/auth/login',body={'identifier':'admin@troday.example','password':'123456'},method='POST')
        cls.owner=data('/auth/login',body={'identifier':'landlord01@troday.example','password':'123456'},method='POST')
        cls.tenant=data('/auth/login',body={'identifier':'tenant01@troday.example','password':'123456'},method='POST')
        cls.a=cls.new_user();cls.b=cls.new_user()

    @classmethod
    def new_user(cls):
        email='regression-'+uuid.uuid4().hex+'@example.test'
        data('/auth/register',body={'fullName':'Regression Tenant','email':email,'password':'A-test-password-123'},method='POST')
        return data('/auth/login',body={'identifier':email,'password':'A-test-password-123'},method='POST')

    def test_34_form_numbers_reject_text_truncation_and_overflow(self):
        owner = self.owner['accessToken']
        house = rows(data('/houses', owner))[0]
        path = f"/houses/{house['id']}/rooms"
        room = {'code': 'TEST-' + uuid.uuid4().hex[:8], 'capacity': 2, 'area': '20.5',
                'rentAmount': '1500000', 'depositAmount': 0}
        for field, value in [('capacity', 'abc'), ('capacity', 2.5), ('capacity', True),
                             ('rentAmount', '1e3'), ('rentAmount', '10000000000000'),
                             ('area', '3.555'), ('depositAmount', -100)]:
            with self.subTest(field=field, value=value):
                self.assertEqual(422, call(path, owner, {**room, field: value}, 'POST')[0])
        self.assertEqual(422, call('/auth/register', body={
            'phoneNumber': '09abc123456', 'fullName': 'Invalid phone',
            'password': 'Test-password-123'}, method='POST')[0])
        self.assertEqual(422, call('/posts?minArea=0x20')[0])

    def test_01_pagination_validation_and_search(self):
        s,value,_=call('/posts?pageSize=1')
        self.assertEqual(200,s);page=value['data'];self.assertEqual(1,len(page['items']));self.assertGreater(page['totalItems'],1)
        first=page['items'][0]['id'];second=data('/posts?pageSize=1&page=2');self.assertNotEqual(first,second['items'][0]['id'])
        self.assertEqual(422,call('/posts?pageSize=101')[0]);self.assertEqual(422,call('/posts?page=0')[0])
        self.assertEqual([],data('/posts?q=zzzz-no-such-post-9911')['items'])

    def test_public_post_landlord_summary(self):
        post = rows(data('/posts?pageSize=1'))[0]
        owner = int(post['landlordId'])
        name = sql(f'SELECT full_name FROM users WHERE id={owner}')
        expected = {'id': str(owner), 'fullName': name}
        self.assertEqual(expected, post['landlordSummary'])
        self.assertEqual(expected, data(f"/posts/{post['id']}")['landlordSummary'])

    def test_02_resident_contract_access_and_csv(self):
        contracts=rows(data('/contracts',self.tenant['accessToken']))
        self.assertTrue(contracts)
        contract = contracts[0]
        detail = data(f"/contracts/{contract['id']}", self.tenant['accessToken'])
        owner = int(contract['landlordId'])
        expected = {'id': str(owner), 'fullName': sql(f'SELECT full_name FROM users WHERE id={owner}')}
        self.assertEqual(expected, contract['landlordSummary'])
        self.assertEqual(expected, detail['landlordSummary'])
        token=self.owner['accessToken']
        self.assertEqual(422,call('/residents/export',token)[0])
        houses=rows(data('/houses',token))
        self.assertTrue(houses)
        house=houses[0]
        path='/residents/export?houseId='+str(house['id'])
        self.assertEqual(404,call(path,self.tenant['accessToken'])[0])
        status,content,headers=call(path,token)
        self.assertEqual(200,status);self.assertIn('text/csv',headers['Content-Type']);self.assertTrue(content.startswith(b'\xef\xbb\xbf'))
        table=list(csv.reader(io.StringIO(content.decode('utf-8-sig'))))
        self.assertEqual('DANH SÁCH NGƯỜI ĐANG Ở',table[0][0])
        self.assertEqual(house['name'],table[1][1])
        self.assertEqual(house['address'],table[2][1])
        self.assertEqual(['STT','Mã hợp đồng','Phòng','Họ và tên người ở'],table[4][:4])
        self.assertTrue(all(len(row)==11 for row in table))
        self.assertEqual([str(i+1) for i in range(len(table)-5)], [row[0] for row in table[5:]])
        expected=sql("SELECT COUNT(*) FROM room_tenants m JOIN contracts c ON c.id=m.contract_id WHERE m.status='ACTIVE' AND c.house_id="+str(int(house['id'])))
        self.assertEqual(int(expected),len(table)-5)

    def test_03_roles_idempotency_and_house_version(self):
        areas = data('/roommate-areas', self.owner['accessToken'])
        area = next(area for area in areas if area['code'] == '00166')
        body={'name':'Regression House','address':'Address','provinceCode':area['provinceCode'],
              'localityCode':area['code'],'areaLabel':area['label']}
        self.assertEqual(403,call('/houses',self.a['accessToken'],body,'POST')[0])
        key={'Idempotency-Key':str(uuid.uuid4())}
        one=data('/houses',self.owner['accessToken'],body,'POST',key)
        self.assertEqual(body['localityCode'], one['localityCode'])
        two=data('/houses',self.owner['accessToken'],body,'POST',key);self.assertEqual(one['id'],two['id'])
        self.assertEqual(409,call('/houses',self.owner['accessToken'],{**body,'name':'Other'},'POST',key)[0])
        hid=one['id'];self.assertEqual(428,call(f'/houses/{hid}',self.owner['accessToken'],{'name':'New'},'PATCH')[0])
        self.assertEqual(409,call(f'/houses/{hid}',self.owner['accessToken'],{'name':'New'},'PATCH',{'If-Match':'"0"'})[0])
        changed=data(f'/houses/{hid}',self.owner['accessToken'],{'name':'New','localityCode':None},'PATCH',{'If-Match':'"'+str(one['rowVersion'])+'"'})
        self.assertGreater(changed['rowVersion'],one['rowVersion'])
        self.assertIsNone(changed['localityCode'])
        room=data(f'/houses/{hid}/rooms',self.owner['accessToken'],{'code':'EMPTY','area':20,'capacity':3,'rentAmount':1000000,'depositAmount':0},'POST')
        self.assertEqual(404,call('/rooms/'+str(room['id']))[0])

    def test_04_chat_isolation_payload_and_read_state(self):
        post=rows(data('/posts'))[0]
        ca=data('/conversations/room-inquiries',self.a['accessToken'],{'postId':post['id']},'POST')
        cb=data('/conversations/room-inquiries',self.b['accessToken'],{'postId':post['id']},'POST')
        self.assertNotEqual(ca['id'],cb['id']);self.assertEqual(2,len(ca['participants']))
        self.assertEqual(403,call(f"/conversations/{ca['id']}/messages",self.b['accessToken'])[0])
        key=str(uuid.uuid4());payload={'type':'TEXT','content':'Private message','clientMessageKey':key}
        m=data(f"/conversations/{ca['id']}/messages",self.a['accessToken'],payload,'POST')
        retry=data(f"/conversations/{ca['id']}/messages",self.a['accessToken'],payload,'POST');self.assertEqual(m,retry)
        self.assertEqual(409,call(f"/conversations/{ca['id']}/messages",self.a['accessToken'],{**payload,'content':'Changed'},'POST')[0])
        self.assertIn(call(f"/conversations/{ca['id']}/messages",self.a['accessToken'],{'type':'IMAGE','clientMessageKey':str(uuid.uuid4())},'POST')[0],(400,422))

    def test_05_files_validate_bytes_scope_and_signed_download(self):
        image=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9WQAAAAASUVORK5CYII=')
        file=data('/files/upload-sessions',self.a['accessToken'],{'purpose':'IDENTITY','originalName':'proof.png','mimeType':'image/png','sizeBytes':len(image),'sha256':hashlib.sha256(image).hexdigest()},'POST');fid=file['fileId']
        self.assertEqual(409,call(f'/files/{fid}/complete',self.a['accessToken'],{},'POST')[0])
        self.assertEqual(403,call(f'/files/{fid}/content',self.b['accessToken'],method='PUT',raw=image,headers={'Content-Type':'image/png'})[0])
        self.assertEqual(204,call(f'/files/{fid}/content',self.a['accessToken'],method='PUT',raw=image,headers={'Content-Type':'image/png'})[0])
        self.assertEqual('ACTIVE',data(f'/files/{fid}/complete',self.a['accessToken'],{},'POST')['status'])
        self.assertEqual(403,call(f'/files/{fid}',self.b['accessToken'])[0])
        link=data(f'/files/{fid}/download-links',self.a['accessToken'],{},'POST')['downloadUrl']
        self.assertEqual(image,call(link.removeprefix('/api/v1'))[1])
        self.assertGreaterEqual(call(link.removeprefix('/api/v1')+'bad')[0],400)

    def test_06_invoice_snapshot_patch_and_discount(self):
        c=self.paper_contract(self.new_user())
        period=str(TODAY.replace(day=1))
        body={'contractId':c['id'],'billingPeriod':period,'dueDate':period,'items':[{'type':'RENT','name':'Rent','unit':'month','quantity':1,'unitPrice':1000},{'type':'DISCOUNT','name':'Discount','unit':'once','quantity':1,'unitPrice':100}]}
        invoice=data('/invoices',self.owner['accessToken'],body,'POST');self.assertEqual(float(c['rentAmount'])-100,float(invoice['total']));self.assertEqual(2,len(invoice['items']))
        patched=data('/invoices/'+str(invoice['id']),self.owner['accessToken'],{'dueDate':period[:8]+'20'},'PATCH')
        self.assertEqual(2,len(patched['items']));self.assertEqual(float(c['rentAmount'])-100,float(patched['total']))
        self.assertIn('unit',patched['items'][0]);self.assertTrue(sql('SELECT payer_snapshot IS NOT NULL FROM invoices WHERE id='+str(invoice['id']))=='1')

    def test_07_lock_revokes_sessions_and_audit_is_json(self):
        target=self.new_user();uid=target['user']['id']
        self.assertEqual(200,call(f'/admin/users/{uid}/lock',self.admin['accessToken'],{'reason':'Regression test'},'POST')[0])
        self.assertEqual(401,call('/me',target['accessToken'])[0])
        self.assertEqual('1',sql(f'SELECT JSON_VALID(after_snapshot) FROM moderation_actions WHERE target_user_id={uid} ORDER BY id DESC LIMIT 1'))

    def test_08_criteria_replace_and_accept_chat_end(self):
        for user in (self.a,self.b):
            data('/me/roommate-profile',user['accessToken'],{'housingStatus':'NO_ACCOMMODATION','availableFrom':str(TODAY),'preferredAreaCode':'01','budgetMin':0,'budgetMax':10000000,'active':True},'PUT')
        criterion=data('/admin/lifestyle-criteria',self.admin['accessToken'],{'code':'reg-'+uuid.uuid4().hex[:12],'name':'Regression Boolean','category':'TEST','valueType':'BOOLEAN','allowedValues':[True,False],'active':True},'POST')
        invalid={'criteria':[{'criterionId':criterion['id'],'selfValue':{'bad':True},'preferredValue':'bad','importance':1,'isMandatory':False}]}
        self.assertIn(call('/me/roommate-profile/lifestyles',self.a['accessToken'],invalid,'PUT')[0],(400,422))
        valid={'criteria':[{'criterionId':criterion['id'],'selfValue':True,'preferredValue':False,'importance':1,'isMandatory':False}]}
        data('/me/roommate-profile/lifestyles',self.a['accessToken'],valid,'PUT');data('/me/roommate-profile/lifestyles',self.a['accessToken'],valid,'PUT')
        invite=data('/roommate-requests',self.a['accessToken'],{'receiverId':self.b['user']['id'],'scenario':'SEARCH_TOGETHER','message':'Test'},'POST')
        accepted=data(f"/roommate-requests/{invite['id']}/response",self.b['accessToken'],{'decision':'ACCEPT'},'POST');self.assertIsNotNone(accepted['conversationId'])
        cid=accepted['conversationId'];data(f"/roommate-requests/{invite['id']}/end",self.a['accessToken'],{'reason':'Finished'},'POST')
        self.assertEqual(409,call(f'/conversations/{cid}/messages',self.a['accessToken'],{'type':'TEXT','content':'Blocked','clientMessageKey':str(uuid.uuid4())},'POST')[0])

    def test_09_services_zero_price_and_template_immutability(self):
        house=rows(data('/houses',self.owner['accessToken']))[0]
        service=data(f"/houses/{house['id']}/services",self.owner['accessToken'],{'name':'reg-'+uuid.uuid4().hex[:8],'unit':'month','unitPrice':0,'calculationMethod':'PER_ROOM','active':True},'POST')
        room=house['rooms'][0]
        setting=data(f"/rooms/{room['id']}/service-settings/{service['id']}",self.owner['accessToken'],{'active':True,'unitPriceOverride':0},'PUT')
        self.assertIsNotNone(setting['id']);self.assertEqual(0,float(setting['effectiveUnitPrice']))
        template=data('/admin/contract-templates',self.admin['accessToken'],{'name':'reg-'+uuid.uuid4().hex[:8],'content':'Terms'},'POST')
        self.assertIn(call(f"/admin/contract-templates/{template['id']}",self.admin['accessToken'],{'content':'Changed'},'PATCH')[0],(400,422))

    def test_30_services_belong_to_the_house_and_rooms_choose_their_services(self):
        token = self.owner['accessToken']
        houses = [h for h in rows(data('/houses', token)) if h.get('rooms')]
        self.assertGreaterEqual(len(houses), 2)
        one, two = houses[:2]
        body = {'name': 'House-only-' + uuid.uuid4().hex[:8], 'unit': 'month',
                'unitPrice': 12345, 'calculationMethod': 'PER_ROOM', 'active': True}
        service = data(f"/houses/{one['id']}/services", token, body, 'POST')
        self.assertNotIn('serviceId', service)
        other = data(f"/houses/{two['id']}/services", token, {**body, 'unitPrice': 23456}, 'POST')
        self.assertNotEqual(service['id'], other['id'])
        self.assertEqual(409, call(f"/houses/{one['id']}/services", token, body, 'POST')[0])
        room = one['rooms'][0]['id']
        url = f"/rooms/{room}/service-settings/{service['id']}"
        setting = data(url, token, {'active': True}, 'PUT')
        self.assertEqual(12345, float(setting['effectiveUnitPrice']))
        self.assertEqual(0, float(data(url, token, {'unitPriceOverride': 0}, 'PUT')['effectiveUnitPrice']))
        self.assertEqual(12345, float(data(url, token, {'unitPriceOverride': None}, 'PUT')['effectiveUnitPrice']))
        self.assertEqual(422, call(f"/rooms/{room}/service-settings/{other['id']}", token, {'active': True}, 'PUT')[0])
        for invalid in [{'name': ''}, {'unit': ''}, {'name': 'x' * 101}, {'calculationMethod': 'UNKNOWN'}]:
            self.assertEqual(422, call(f"/houses/{one['id']}/services", token, {**body, **invalid}, 'POST')[0])

    def agreed_viewing(self, user, exclude_room=0, landlord=None):
        uid = user['user']['id']
        owner = (landlord or self.owner)['user']['id']
        room_id=int(sql(f"SELECT r.id FROM rooms r JOIN rental_houses h ON h.id=r.house_id WHERE h.landlord_id={owner} AND r.id<>{int(exclude_room)} AND r.status='AVAILABLE' AND r.max_occupants>=2 AND EXISTS(SELECT id FROM posts WHERE room_id=r.id) AND EXISTS(SELECT id FROM v_effective_house_verifications v WHERE v.house_id=h.id) AND NOT EXISTS(SELECT 1 FROM contracts c WHERE c.room_id=r.id AND c.status IN ('DRAFT','PENDING_CONFIRMATION','CONFIRMED','ACTIVE')) LIMIT 1"))
        # A fixture represents an already completed appointment; all triggers remain enabled.
        hid=int(sql(f'SELECT house_id FROM rooms WHERE id={room_id}'))
        post_id=int(sql(f'SELECT id FROM posts WHERE room_id={room_id} LIMIT 1'))
        cid=int(sql(f"INSERT INTO conversations(type,room_id,post_id) VALUES ('ROOM_INQUIRY',{room_id},{post_id});SELECT LAST_INSERT_ID();"))
        sql(f"INSERT INTO conversation_participants(conversation_id,user_id,joined_at) VALUES ({cid},{uid},UTC_TIMESTAMP(6)),({cid},{owner},UTC_TIMESTAMP(6));")
        vid=int(sql(f"INSERT INTO room_viewing_requests(room_id,house_id,conversation_id,tenant_id,created_by_id,starts_at,ends_at,status,attendance_confirmed_by_id,attendance_confirmed_at,rental_decision,rental_decided_by_id,rental_decided_at) VALUES ({room_id},{hid},{cid},{uid},{owner},UTC_TIMESTAMP(6)-INTERVAL 2 HOUR,UTC_TIMESTAMP(6)-INTERVAL 1 HOUR,'COMPLETED',{owner},UTC_TIMESTAMP(6)-INTERVAL 1 HOUR,'AGREED',{uid},UTC_TIMESTAMP(6));SELECT LAST_INSERT_ID();"))
        return room_id, vid

    def rental_body(self, viewing_id, offset=0):
        start = TODAY + dt.timedelta(days=offset)
        rent = sql(f"SELECT r.rent_price FROM rooms r JOIN room_viewing_requests v ON v.room_id=r.id WHERE v.id={viewing_id}")
        return {'viewingId': viewing_id, 'contractNumber': 'REG-' + uuid.uuid4().hex,
                'startDate': str(start), 'endDate': str(start + dt.timedelta(days=30)),
                'rentAmount': rent, 'depositAmount': 0, 'content': 'Terms'}

    def test_contract_tenant_conflicts(self):
        owner = self.owner['accessToken']
        room, viewing = self.agreed_viewing(self.tenant)
        response = call(f'/viewings/{viewing}/contract-impact', owner)
        self.assertEqual(409, response[0], response[1])
        self.assertIn('còn hiệu lực', response[1]['detail'])
        # An active agreement blocks even a future lease with no date overlap.
        body = self.rental_body(viewing, 900)
        self.assertEqual(409, call('/contracts', owner, body, 'POST')[0])
        user = self.new_user()
        _, other = self.agreed_viewing(user, room)
        extra = {'fullName': 'Other member', 'tenantId': self.tenant['user']['id']}
        status, error, _ = call('/contracts', owner, {**self.rental_body(other), 'extraMembers': [extra]}, 'POST')
        self.assertEqual(409, status, error)
        self.assertIn('còn hiệu lực', error['detail'])
        paper = {**body, 'roomId': room, 'paperDocumentFileId': self.upload(self.owner, 'CONTRACT'),
                 'members': [{**extra, 'representative': True}], 'serviceTerms': []}
        del paper['viewingId']
        status, error, _ = call('/contract-imports', owner, paper, 'POST')
        self.assertEqual(409, status, error)
        self.assertIn('còn hiệu lực', error['detail'])
        self.assertEqual('AVAILABLE', sql(f'SELECT status FROM rooms WHERE id={room}'))
        self.assertEqual('0', sql(f'SELECT COUNT(*) FROM contracts WHERE viewing_id IN ({viewing},{other})'))

    def test_concurrent_contracts_for_same_tenant(self):
        user = self.new_user()
        other = data('/auth/login', body={'identifier': 'landlord02@troday.example',
                                         'password': '123456'}, method='POST')
        owners = [self.owner['accessToken'], other['accessToken']]
        first = self.agreed_viewing(user)
        second = self.agreed_viewing(user, landlord=other)
        bodies = [self.rental_body(first[1]), self.rental_body(second[1])]
        with ThreadPoolExecutor(max_workers=2) as workers:
            results = list(workers.map(lambda token, body: call('/contracts', token, body, 'POST'), owners, bodies))
        self.assertEqual([201, 409], sorted(r[0] for r in results), results)
        lost = next(i for i, result in enumerate(results) if result[0] == 409)
        self.assertIn('chờ xác nhận', results[lost][1]['detail'])
        owner = owners[lost]
        room, viewing = (first, second)[lost]
        self.assertEqual('AVAILABLE', sql(f'SELECT status FROM rooms WHERE id={room}'))
        self.assertEqual(409, call('/contracts', owner, self.rental_body(viewing, 40), 'POST')[0])
        contract = results[1-lost][1]['data']
        data(f"/contracts/{contract['id']}/confirm", user['accessToken'],
             {'revisionId': contract['currentRevisionId']}, 'POST')
        status, error, _ = call('/contracts', owner, self.rental_body(viewing, 30), 'POST')
        self.assertEqual(409, status, error)
        self.assertIn('trùng', error['detail'])
        next_contract = data('/contracts', owner, self.rental_body(viewing, 31), 'POST')
        self.assertEqual('PENDING_CONFIRMATION', next_contract['status'])
        for item, token in [(contract, owners[1-lost]), (next_contract, owner)]:
            data(f"/contracts/{item['id']}/cancel", token, {'reason': 'Test complete'}, 'POST')

    def test_10_contract_revision_move_in_and_departure(self):
        user=self.new_user()
        room_id,vid=self.agreed_viewing(user)
        impact = data(f'/viewings/{vid}/contract-impact', self.owner['accessToken'])
        self.assertEqual(Decimal(sql(f'SELECT rent_price FROM rooms WHERE id={room_id}')),
                         Decimal(str(impact['rentAmount'])))
        template=rows(data('/contract-templates',self.owner['accessToken']))[0]['id']
        body = {**self.rental_body(vid), 'endDate': str(TODAY + dt.timedelta(days=365)),
                'rentAmount': impact['rentAmount'], 'depositAmount': 123456, 'templateId': template,
                'extraMembers': [{'fullName': 'Later Arrival'}]}
        wrong_price = str(Decimal(str(impact['rentAmount'])) + 1)
        status, error, _ = call('/contracts', self.owner['accessToken'], {**body, 'rentAmount': wrong_price}, 'POST')
        self.assertEqual(409, status, error)
        self.assertIn('giá hiện tại', error['detail'])
        self.assertEqual('AVAILABLE', sql(f'SELECT status FROM rooms WHERE id={room_id}'))
        self.assertEqual('0', sql(f'SELECT COUNT(*) FROM contracts WHERE viewing_id={vid}'))
        contract=data('/contracts',self.owner['accessToken'],body,'POST');self.assertEqual(2,len(contract['members']))
        self.assertEqual(Decimal(str(impact['rentAmount'])), Decimal(str(contract['rentAmount'])))
        self.assertEqual(123456, Decimal(str(contract['depositAmount'])))
        self.assertEqual(str(template),sql('SELECT template_id FROM contract_revisions WHERE id='+str(contract['currentRevisionId'])))
        revision = rows(data(f"/contracts/{contract['id']}/revisions", user['accessToken']))[0]
        self.assertEqual(template, revision['templateId'])
        self.assertEqual(contract['serviceTerms'], revision['serviceTerms'])
        self.assertIsInstance(revision['serviceTerms'], list)
        self.assertTrue(revision['templateName'])
        self.assertGreaterEqual(revision['templateVersion'], 1)
        self.assertEqual('RESERVED',sql(f'SELECT status FROM rooms WHERE id={room_id}'))
        initial=contract['currentRevisionId']
        draft=data(f"/contracts/{contract['id']}/revision-requests",user['accessToken'],{'reason':'Change terms','revisionId':initial},'POST')
        self.assertEqual('CANCELLED',sql(f'SELECT status FROM contract_revisions WHERE id={initial}'))
        self.assertEqual(revision['serviceTerms'], draft['serviceTerms'])
        path = f"/contracts/{contract['id']}/revisions/{draft['id']}"
        self.assertEqual(409, call(path, self.owner['accessToken'], {'rentAmount': wrong_price}, 'PATCH')[0])
        data(f"/contracts/{contract['id']}/revisions/{draft['id']}",self.owner['accessToken'],{'content':'New terms'},'PATCH')
        data(f"/contracts/{contract['id']}/revisions/{draft['id']}/submit",self.owner['accessToken'],{},'POST')
        self.assertEqual(409,call(f"/contracts/{contract['id']}/confirm",user['accessToken'],{'revisionId':initial},'POST')[0])
        data(f"/contracts/{contract['id']}/confirm",user['accessToken'],{'revisionId':draft['id']},'POST')
        rep=contract['representativeRoomTenantId'];later=next(m['id'] for m in contract['members'] if m['id']!=rep)
        moved=data(f"/contracts/{contract['id']}/move-ins",self.owner['accessToken'],{'memberIds':[rep],'moveInDate':str(TODAY)},'POST')
        self.assertEqual('ACTIVE',moved['status']);self.assertEqual('PLANNED',next(m['status'] for m in moved['members'] if m['id']==later))
        data(f"/contracts/{contract['id']}/move-ins",self.owner['accessToken'],{'memberIds':[later],'moveInDate':str(TODAY)},'POST')
        data(f"/contracts/{contract['id']}/members/{later}/move-out",self.owner['accessToken'],{'moveOutDate':str(TODAY)},'POST')
        data(f"/contracts/{contract['id']}/members/{rep}/move-out",self.owner['accessToken'],{'moveOutDate':str(TODAY)},'POST')
        self.assertEqual('TERMINATED',sql(f"SELECT status FROM contracts WHERE id={contract['id']}"));self.assertEqual('AVAILABLE',sql(f'SELECT status FROM rooms WHERE id={room_id}'))


    def upload(self, user, purpose):
        image=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9WQAAAAASUVORK5CYII=')
        file=data('/files/upload-sessions',user['accessToken'],{'purpose':purpose,'originalName':'proof.png','mimeType':'image/png','sizeBytes':len(image),'sha256':hashlib.sha256(image).hexdigest()},'POST');fid=file['fileId']
        status,body,_=call(f'/files/{fid}/content',user['accessToken'],method='PUT',raw=image,headers={'Content-Type':'image/png'})
        self.assertEqual(204,status,body);data(f'/files/{fid}/complete',user['accessToken'],{},'POST');return fid

    def paper_contract(self, user, extra=None, services=()):
        owner=self.owner['accessToken']
        hid=int(sql(f"SELECT h.id FROM rental_houses h JOIN v_effective_house_verifications v ON v.house_id=h.id WHERE h.landlord_id={self.owner['user']['id']} LIMIT 1"))
        house=data('/houses/'+str(hid),owner)
        room=data(f"/houses/{house['id']}/rooms",owner,{'code':'REG-'+uuid.uuid4().hex[:10],'area':25,'capacity':4,'rentAmount':1000000,'depositAmount':1000000},'POST')
        terms = []
        for name, unit, method, price in services:
            name += "-" + uuid.uuid4().hex[:7]
            config = data(f"/houses/{hid}/services", owner, {
                'name': name, 'unit': unit, 'unitPrice': price, 'calculationMethod': method,
            }, 'POST')
            applied = data(f"/rooms/{room['id']}/service-settings/{config['id']}", owner,
                           {'active': True}, 'PUT')
            terms.append({'roomServiceId': applied['id'], 'houseServiceId': config['id'],
                          'name': name, 'unit': unit, 'calculationMethod': method, 'unitPrice': price})
        fid=self.upload(self.owner,'CONTRACT')
        members=[{'fullName':user['user']['fullName'],'tenantId':user['user']['id'],'representative':True,'moveInDate':str(TODAY)}]+(extra or [])
        result=data('/contract-imports',owner,{'roomId':room['id'],'paperDocumentFileId':fid,'contractNumber':'PAPER-'+uuid.uuid4().hex,'startDate':str(TODAY),'endDate':str(TODAY+dt.timedelta(days=365)),'rentAmount':1000000,'depositAmount':1000000,'content':'Signed terms','members':members,'serviceTerms':terms},'POST')
        return data('/contracts/'+str(result['contractId']),owner)

    def test_11_paper_import_renewal_and_termination(self):
        tenant=self.new_user();c=self.paper_contract(tenant);cid=c['id']
        self.assertEqual('ACTIVE',c['status']);self.assertEqual('PAPER_IMPORT',c['source'])
        self.assertEqual(200,call('/contracts/'+str(cid),tenant['accessToken'])[0])
        revision=rows(data(f'/contracts/{cid}/revisions',tenant['accessToken']))[0]
        self.assertEqual('IMPORTED',revision['status'])
        change=data(f'/contracts/{cid}/change-requests',tenant['accessToken'],{'type':'RENEWAL','baseRevisionId':c['currentRevisionId'],'effectiveDate':str(TODAY),'newEndDate':str(TODAY+dt.timedelta(days=730)),'reason':'Renew'},'POST')
        change=data(f"/contract-change-requests/{change['id']}/decision",self.owner['accessToken'],{'decision':'APPROVE'},'POST')
        self.assertIsNotNone(change['proposedRevisionId'])
        data(f"/contract-change-requests/{change['id']}/confirm",tenant['accessToken'],{'proposedRevisionId':change['proposedRevisionId'],'proposalHash':change['proposalHash']},'POST')
        applied=data(f"/contract-change-requests/{change['id']}/apply",self.owner['accessToken'],{},'POST');self.assertEqual('COMPLETED',applied['status'])
        renewed=data(f'/contracts/{cid}',self.owner['accessToken']);self.assertEqual(str(TODAY+dt.timedelta(days=730)),renewed['endDate'])
        change=data(f'/contracts/{cid}/change-requests',tenant['accessToken'],{'type':'TERMINATION','baseRevisionId':renewed['currentRevisionId'],'effectiveDate':str(TODAY),'reason':'End lease'},'POST')
        change=data(f"/contract-change-requests/{change['id']}/decision",self.owner['accessToken'],{'decision':'APPROVE'},'POST')
        data(f"/contract-change-requests/{change['id']}/confirm",tenant['accessToken'],{'proposalHash':change['proposalHash']},'POST')
        data(f"/contract-change-requests/{change['id']}/apply",self.owner['accessToken'],{},'POST')
        self.assertEqual('TERMINATED',sql(f'SELECT status FROM contracts WHERE id={cid}'))
        self.assertEqual('0',sql(f"SELECT COUNT(*) FROM room_tenants WHERE contract_id={cid} AND status IN ('PLANNED','ACTIVE')"))

    def test_12_join_consents_handover_and_new_representative(self):
        tenant=self.new_user();applicant=self.new_user();c=self.paper_contract(tenant);cid=c['id']
        join=data('/occupant-join-requests',tenant['accessToken'],{'contractId':cid,'applicantId':applicant['user']['id'],'plannedMoveInDate':str(TODAY),'message':'Join'},'POST')
        data(f"/occupant-join-requests/{join['id']}/consents",tenant['accessToken'],{'consent':True},'POST')
        data(f"/occupant-join-requests/{join['id']}/consents",applicant['accessToken'],{'consent':True},'POST')
        data(f"/occupant-join-requests/{join['id']}/approve",self.owner['accessToken'],{},'POST')
        completed=data(f"/occupant-join-requests/{join['id']}/complete",self.owner['accessToken'],{},'POST');next_member=completed['member']['id']
        self.assertEqual(str(TODAY),completed['member']['moveInDate'])
        data(f'/contracts/{cid}/representative-handovers',self.owner['accessToken'],{'departingMemberId':c['representativeRoomTenantId'],'successorMemberId':next_member,'reason':'Handover','consentRecorded':True},'POST')
        history=rows(data(f'/contracts/{cid}/representative-history',self.owner['accessToken']));self.assertGreaterEqual(len(history),2)
        current=data(f'/contracts/{cid}',applicant['accessToken']);self.assertEqual(applicant['user']['id'],current['representativeTenantId'])
        self.assertEqual(403,call(f'/contracts/{cid}/change-requests',tenant['accessToken'],{'type':'TERMINATION','baseRevisionId':current['currentRevisionId'],'effectiveDate':str(TODAY),'reason':'Old representative'},'POST')[0])

    def test_13_verification_proofs_and_role_grant(self):
        tenant=self.new_user();fid=self.upload(tenant,'IDENTITY')
        verification=data('/me/landlord-verifications',tenant['accessToken'],{'identityNumber':str(100000000000+int(uuid.uuid4().hex[:6],16)),'identityFileId':fid},'POST')
        self.assertEqual(200,call(f'/files/{fid}',self.admin['accessToken'])[0])
        self.assertEqual(422,call(f"/admin/landlord-verifications/{verification['id']}/decision",self.admin['accessToken'],{'decision':'APPROVE'},'POST')[0])
        data(f"/admin/landlord-verifications/{verification['id']}/decision",self.admin['accessToken'],{'decision':'APPROVE','evidenceChecked':True},'POST')
        self.assertIn('LANDLORD',data('/me',tenant['accessToken'])['roles'])
        house=data('/houses',tenant['accessToken'],{'name':'Verified House','address':'Test address','provinceCode':'01'},'POST')
        proof=self.upload(tenant,'LANDLORD_PROOF')
        verification=data(f"/houses/{house['id']}/verifications",tenant['accessToken'],{'rightType':'OWNER','scopeDescription':'Entire house','validFrom':str(TODAY),'documents':[{'fileId':proof,'documentType':'OWNER_PROOF'}]},'POST')
        self.assertTrue(verification['documents'])
        data(f"/admin/house-verifications/{verification['id']}/decision",self.admin['accessToken'],{'decision':'APPROVE','evidenceChecked':True},'POST')
        self.assertTrue(data(f"/houses/{house['id']}/rental-right",tenant['accessToken'])['effective'])
        data(f"/admin/house-verifications/{verification['id']}/revoke",self.admin['accessToken'],{'reason':'Revoke for test'},'POST')
        self.assertFalse(data(f"/houses/{house['id']}/rental-right",tenant['accessToken'])['effective'])

    def test_14_notifications_cutoff_and_monotonic_read(self):
        uid=self.a['user']['id'];key='reg-'+uuid.uuid4().hex
        nid=int(sql(f"INSERT INTO notifications(user_id,type,title,content,event_key) VALUES ({uid},'TEST','Test','Test','{key}');SELECT LAST_INSERT_ID();"))
        data('/me/notifications/read-all',self.a['accessToken'],{'throughCreatedAt':'2000-01-01T00:00:00Z'},'POST')
        self.assertEqual('0',sql(f'SELECT is_read FROM notifications WHERE id={nid}'))
        first=data(f'/me/notifications/{nid}/read-state',self.a['accessToken'],{'isRead':True},'PUT')
        at=sql(f'SELECT read_at FROM notifications WHERE id={nid}')
        data(f'/me/notifications/{nid}/read-state',self.a['accessToken'],{'isRead':True},'PUT')
        self.assertEqual(at,sql(f'SELECT read_at FROM notifications WHERE id={nid}'))

    def test_15_report_catalogue_payload_and_target_scope(self):
        post=rows(data('/posts'))[0]
        report=data('/reports',self.a['accessToken'],{'type':'VIOLATION','targetType':'POST','targetId':post['id'],'reason':'Check target'},'POST')
        decision=data(f"/admin/reports/{report['id']}/decision",self.admin['accessToken'],{'decision':'RESOLVE','resolution':'Resolved test'},'POST')
        self.assertEqual('RESOLVED',decision['status'])
        self.assertIn(call('/reports',self.a['accessToken'],{'type':'DISPUTE','targetType':'CONTRACT','targetId':1,'reason':'Unauthorized'},'POST')[0],(403,404))


    def test_16_transfer_between_houses_keeps_all_members(self):
        tenant=self.new_user();c=self.paper_contract(tenant,[{'fullName':'Planned Arrival','representative':False}]);cid=c['id']
        house=data('/houses',self.owner['accessToken'],{'name':'Transfer target','address':'Different house','provinceCode':'01'},'POST')
        fid=self.upload(self.owner,'LANDLORD_PROOF')
        proof=data(f"/houses/{house['id']}/verifications",self.owner['accessToken'],{'rightType':'OWNER','scopeDescription':'Whole house','validFrom':str(TODAY),'documents':[{'fileId':fid,'documentType':'OWNER_PROOF'}]},'POST')
        data(f"/admin/house-verifications/{proof['id']}/decision",self.admin['accessToken'],{'decision':'APPROVE','evidenceChecked':True},'POST')
        room=data(f"/houses/{house['id']}/rooms",self.owner['accessToken'],{'code':'T1','capacity':3,'area':30,'rentAmount':2000000,'depositAmount':2000000},'POST')
        service = data(f"/houses/{house['id']}/services", self.owner['accessToken'],
                       {'name': 'Internet', 'unit': 'phòng', 'calculationMethod': 'PER_ROOM', 'unitPrice': 50000}, 'POST')
        config = f"/rooms/{room['id']}/service-settings/{service['id']}"
        data(config, self.owner['accessToken'], {'active': True, 'unitPriceOverride': 0}, 'PUT')
        options = []
        page = 1
        while True:
            available = data(f'/contracts/{cid}/transfer-options?page={page}', tenant['accessToken'])
            options.extend(rows(available))
            if page >= available['totalPages']:
                break
            page += 1
        self.assertIn(room['id'], [option['roomId'] for option in options])
        change=data(f'/contracts/{cid}/change-requests',tenant['accessToken'],{'type':'TRANSFER','baseRevisionId':c['currentRevisionId'],'targetRoomId':room['id'],'effectiveDate':str(TODAY),'reason':'Move to another house','proposal':{'content':'New room terms','endDate':c['endDate']}},'POST')
        change=data(f"/contract-change-requests/{change['id']}/decision",self.owner['accessToken'],{'decision':'APPROVE'},'POST')
        data(f"/contract-change-requests/{change['id']}/confirm",tenant['accessToken'],{'proposalHash':change['proposalHash']},'POST')
        sql(f"UPDATE rooms SET rent_price=2100000 WHERE id={room['id']}")
        data(config, self.owner['accessToken'], {'unitPriceOverride': 90000}, 'PUT')
        applied=data(f"/contract-change-requests/{change['id']}/apply",self.owner['accessToken'],{},'POST')
        target=data('/contracts/'+str(applied['resultContractId']),tenant['accessToken'])
        self.assertEqual(2,len(target['members']));self.assertEqual(room['id'],target['roomId']);self.assertEqual('TERMINATED',sql(f'SELECT status FROM contracts WHERE id={cid}'))
        self.assertEqual(2000000, float(target['rentAmount']))
        self.assertEqual(0, Decimal(target['serviceTerms'][0]['unitPrice']))

    def test_17_refresh_rotation_and_password_reset_grant(self):
        tenant=self.new_user();old=tenant['refreshToken']
        rotated=data('/auth/refresh',body={},method='POST',headers={'Refresh-Token':old});self.assertTrue(rotated['refreshToken']);self.assertNotEqual(old,rotated['refreshToken'])
        self.assertEqual(401,call('/auth/refresh',body={},method='POST',headers={'Refresh-Token':old})[0])
        reset=data('/auth/password-resets',body={'identifier':tenant['user']['email']},method='POST')
        inbox=Path(os.getenv('VERIFICATION_LOCAL_INBOX') or Path(__file__).resolve().parents[2]/'.cache/review-inbox')
        delivery=next(file.read_text(encoding='utf-8') for file in inbox.glob('*.txt') if ('target='+tenant['user']['email']) in file.read_text(encoding='utf-8'))
        code=delivery.split('code=')[1].strip()
        grant=data('/auth/password-resets/verify',body={'selector':reset['selector'],'code':code},method='POST')['resetGrant']
        data('/auth/password-resets/complete',body={'resetGrant':grant,'newPassword':'Changed-password-123'},method='POST')
        self.assertEqual(401,call('/me',rotated['accessToken'])[0])
        self.assertTrue(data('/auth/login',body={'identifier':tenant['user']['email'],'password':'Changed-password-123'},method='POST')['accessToken'])

    def test_18_concurrent_room_inquiry_is_singleton(self):
        from concurrent.futures import ThreadPoolExecutor
        tenant=self.new_user();post=rows(data('/posts'))[0]
        with ThreadPoolExecutor(max_workers=6) as pool:
            conversations=list(pool.map(lambda _:data('/conversations/room-inquiries',tenant['accessToken'],{'postId':post['id']},'POST'),range(6)))
        self.assertEqual(1,len({conversation['id'] for conversation in conversations}))
        self.assertTrue(all(len(conversation['participants'])==2 for conversation in conversations))

    def test_19_chat_read_cursor_and_transaction_rollback(self):
        tenant=self.new_user();owner_id=self.owner['user']['id']
        post_id=sql(f"SELECT p.id FROM v_public_house_posts p JOIN rooms r ON r.id=p.room_id WHERE p.landlord_id={owner_id} AND p.availability_status='OPEN' AND p.availability_expires_at>UTC_TIMESTAMP(6) AND r.status='AVAILABLE' LIMIT 1")
        conversation=data('/conversations/room-inquiries',tenant['accessToken'],{'postId':post_id},'POST');cid=conversation['id']
        first=data(f'/conversations/{cid}/messages',self.owner['accessToken'],{'type':'TEXT','content':'One','clientMessageKey':str(uuid.uuid4())},'POST')['message']
        second=data(f'/conversations/{cid}/messages',self.owner['accessToken'],{'type':'TEXT','content':'Two','clientMessageKey':str(uuid.uuid4())},'POST')['message']
        cursor=data(f'/conversations/{cid}/read-state',tenant['accessToken'],{'lastReadMessageId':second['id']},'PUT')
        old=data(f'/conversations/{cid}/read-state',tenant['accessToken'],{'lastReadMessageId':first['id']},'PUT');self.assertEqual(cursor['lastReadAt'],old['lastReadAt']);self.assertEqual(0,old['unreadCount'])
        uid=tenant['user']['id'];self.assertEqual(second['id'],sql(f'SELECT last_message_id FROM api_conversation_read_cursors WHERE conversation_id={cid} AND user_id={uid}'))
        before=sql(f'SELECT COUNT(*) FROM chat_messages WHERE conversation_id={cid}')
        self.assertEqual(422,call(f'/conversations/{cid}/messages',tenant['accessToken'],{'type':'IMAGE','clientMessageKey':str(uuid.uuid4()),'fileIds':['999999999']},'POST')[0])
        self.assertEqual(before,sql(f'SELECT COUNT(*) FROM chat_messages WHERE conversation_id={cid}'))

    def test_20_profile_and_settings_types(self):
        tenant=self.new_user();token=tenant['accessToken']
        self.assertEqual(422,call('/me/profile',token,{'fullName':{'bad':True}},'PATCH')[0])
        self.assertEqual(422,call('/me/profile',token,{'role':'ADMIN'},'PATCH')[0])
        data('/me/profile',token,{'fullName':'Updated profile','bio':'Typed input'},'PATCH')
        self.assertEqual(422,call('/me/notification-settings',token,{'inAppEnabled':'yes'},'PATCH')[0])
        data('/me/notification-settings',token,{'inAppEnabled':False},'PATCH')
        me=data('/me',token);self.assertEqual('Updated profile',me['fullName']);self.assertFalse(me['settings']['inAppEnabled']);self.assertNotIn('ADMIN',me['roles'])

    def test_21_landlord_post_filters_use_local_creation_dates(self):
        owner = self.owner['accessToken']
        post = rows(data('/landlord/posts?pageSize=1', owner))[0]
        sql(f"UPDATE posts SET created_at='2026-10-24 17:00:00' WHERE id={post['id']}")
        filters = f"houseId={post['houseId']}&roomId={post['roomId']}"
        included = rows(data(f'/landlord/posts?{filters}&createdFrom=2026-10-25&createdTo=2026-10-25', owner))
        self.assertIn(post['id'], [row['id'] for row in included])
        excluded = rows(data(f'/landlord/posts?{filters}&createdTo=2026-10-24', owner))
        self.assertNotIn(post['id'], [row['id'] for row in excluded])
        self.assertEqual(422, call('/landlord/posts?createdFrom=2026-10-26&createdTo=2026-10-24', owner)[0])

    def test_22_renewal_requires_confirmation_of_the_amended_proposal(self):
        tenant = self.new_user()
        tenant_token = tenant['accessToken']
        contract = self.paper_contract(tenant)
        contract_url = f"/contracts/{contract['id']}"
        change = data(f"{contract_url}/change-requests", tenant_token, {
            'type': 'RENEWAL', 'baseRevisionId': contract['currentRevisionId'], 'effectiveDate': str(TODAY),
            'newEndDate': str(TODAY + dt.timedelta(days=730)), 'reason': 'Renew', 'acceptUnchangedProposal': True,
        }, 'POST')
        owner = self.owner['accessToken']
        url = f"/contract-change-requests/{change['id']}"
        new_end = str(TODAY + dt.timedelta(days=750))
        self.assertIsNone(change['tenantConfirmedAt'])
        self.assertEqual(409, call(f'{url}/decision', owner, {'decision': 'APPROVE', 'proposalHash': 'old'}, 'POST')[0])
        approved = data(f'{url}/decision', owner, {
            'decision': 'APPROVE', 'proposalHash': change['proposalHash'], 'amendment': {'newEndDate': new_end},
        }, 'POST')
        self.assertEqual('APPROVED_WAITING_CONFIRMATION', approved['status'])
        self.assertIsNone(approved['tenantConfirmedAt'])
        self.assertEqual(new_end, json.loads(approved['proposalSnapshot'])['newEndDate'])
        self.assertEqual(str(TODAY + dt.timedelta(days=730)),
                         json.loads(approved['proposalSnapshot'])['originalRequest']['newEndDate'])
        self.assertEqual(approved['proposalHash'], data(url, tenant_token)['proposalHash'])
        self.assertEqual(409, call(f'{url}/apply', owner, {}, 'POST')[0])
        self.assertEqual(409, call(f'{url}/confirm', tenant_token, {
            'proposalHash': change['proposalHash'], 'proposedRevisionId': approved['proposedRevisionId'],
        }, 'POST')[0])
        confirmed = data(f'{url}/confirm', tenant_token, {
            'proposalHash': approved['proposalHash'], 'proposedRevisionId': approved['proposedRevisionId'],
        }, 'POST')
        self.assertEqual('READY_TO_APPLY', confirmed['status'])
        self.assertEqual(contract['currentRevisionId'], data(contract_url, owner)['currentRevisionId'])
        self.assertEqual('COMPLETED', data(f'{url}/apply', owner, {}, 'POST')['status'])
        self.assertEqual(new_end, data(contract_url, owner)['endDate'])

    def test_23_contact_invite_can_be_accepted_without_a_roommate_connection(self):
        tenant, applicant, stranger = (self.new_user() for _ in range(3))
        contract = self.paper_contract(tenant)
        body = {'contractId': contract['id'], 'applicantContact': applicant['user']['email'],
                'plannedMoveInDate': str(TODAY), 'representativeConsent': True}
        join = data('/occupant-join-requests', tenant['accessToken'], body, 'POST')
        url = f"/occupant-join-requests/{join['id']}"
        self.assertTrue(join['representativeConsented'])
        self.assertFalse(join['applicantConsented'])
        self.assertEqual(409, call('/occupant-join-requests', tenant['accessToken'], body, 'POST')[0])
        self.assertEqual(403, call(f'{url}/consents', stranger['accessToken'], {'consent': True}, 'POST')[0])
        invitation = next(row for row in rows(data('/occupant-join-requests', applicant['accessToken'])) if row['id'] == join['id'])
        self.assertEqual(contract['contractNumber'], invitation['contractNumber'])
        self.assertEqual('PENDING_LANDLORD', data(f'{url}/consents', applicant['accessToken'], {'consent': True}, 'POST')['status'])
        self.assertEqual('APPROVED', data(f'{url}/approve', self.owner['accessToken'], {}, 'POST')['status'])
        result = data(f'{url}/complete', self.owner['accessToken'], {}, 'POST')
        self.assertEqual(applicant['user']['id'], result['member']['tenantId'])

    def test_occupant_candidate_search(self):
        sender, applicant = self.new_user(), self.new_user()
        cid = self.paper_contract(sender)['id']
        token = sender['accessToken']
        path = f'/contracts/{cid}/join-candidates/search'
        email = applicant['user']['email']
        lookup = lambda query: data(path, token, {'query': query}, 'POST')
        self.assertEqual(403, call(path, applicant['accessToken'], {'query': email}, 'POST')[0])
        self.assertFalse(lookup('regression-')['items'])
        row = lookup(email)['items'][0]
        self.assertEqual(applicant['user']['id'], row['id'])
        self.assertNotIn(email, str(row))
        phone = '09' + str(uuid.uuid4().int)[:8]
        sql(f"UPDATE users SET phone_number='{phone}', full_name='Đặng Thu Hà' WHERE id={row['id']}")
        self.assertEqual(row['id'], lookup(phone)['items'][0]['id'])
        self.assertFalse(lookup('Đặng Thu Hà')['items'])
        self.assertFalse(lookup('099999999999999')['canInviteByEmail'])
        self.assertTrue(lookup('absent@example.test')['canInviteByEmail'])
        self.assertFalse(lookup(sender['user']['email'])['canInviteByEmail'])
        sql(f"INSERT INTO roommate_requests(sender_id,receiver_id,scenario,status) "
            f"VALUES({row['id']},{sender['user']['id']},'FIND_TOGETHER','ACCEPTED')")
        for query in ('Hà', 'ha', 'thu ha', 'THU   HÀ', 'dang', 'Đặng Thu Hà'):
            with self.subTest(query=query):
                result = lookup(query)
                self.assertEqual([row['id']], [item['id'] for item in result['items']])
                self.assertFalse(result['canInviteByEmail'])
                self.assertNotIn(email, str(result))
        for query in ('h', '%%', '__', 're', '09'):
            self.assertFalse(lookup(query)['items'])
        self.assertEqual(row['id'], lookup('regression-')['items'][0]['id'])
        self.assertEqual(row['id'], lookup(phone[:4])['items'][0]['id'])
        self.assertEqual(row['id'], lookup('')['items'][0]['id'])
        data('/occupant-join-requests', token, {'applicantId': row['id'], 'contractId': cid,
             'plannedMoveInDate': str(TODAY)}, 'POST')
        self.assertFalse(lookup(email)['items'])
        self.assertFalse(lookup(email)['canInviteByEmail'])
        self.assertFalse(lookup('thu ha')['items'])

    def test_occupant_names_only_match_current_connections_before_limit(self):
        sender = self.new_user()
        cid = self.paper_contract(sender)['id']
        path = f'/contracts/{cid}/join-candidates/search'
        def search(query):
            return data(path, sender['accessToken'], {'query': query}, 'POST')['items']

        # The last name sorts beyond the first five suggestions.
        for i in range(6):
            uid = self.new_user()['user']['id']
            name = 'Vũ Minh An' if i == 5 else f'Bảo {i}'
            sql(f"UPDATE users SET full_name='{name}' WHERE id={uid};"
                f"INSERT INTO roommate_requests(sender_id,receiver_id,scenario,status) "
                f"VALUES({sender['user']['id']},{uid},'FIND_TOGETHER','ACCEPTED')")
        self.assertEqual(5, len(search('')))
        self.assertEqual([uid], [item['id'] for item in search('minh an')])
        sql(f"UPDATE roommate_requests SET ended_at=UTC_TIMESTAMP() WHERE sender_id={sender['user']['id']} AND receiver_id={uid}")
        self.assertFalse(search('Vũ Minh An'))

    @unittest.skipUnless(os.getenv('TRODAY_TEST_INBOX'), 'Requires local invitation inbox')
    def test_occupant_email_invitation(self):
        owner = self.new_user()
        token = owner['accessToken']
        cid = self.paper_contract(owner)['id']
        path = f'/contracts/{cid}/occupant-email-invitations'
        email = uuid.uuid4().hex + '@example.test'
        body = {'email': email, 'plannedMoveInDate': str(TODAY), 'message': 'Hẹn gặp bạn',
                'representativeConsent': True}
        self.assertEqual(409, call(path, token, {**body, 'email': self.b['user']['email']}, 'POST')[0])
        self.assertEqual(403, call(path, self.b['accessToken'], body, 'POST')[0])
        result = data(path, token, body, 'POST')
        self.assertFalse('token' in str(result))
        self.assertEqual(409, call(path, token, body, 'POST')[0])
        item = '/occupant-email-invitations/' + result['id']
        self.assertEqual(429, call(item + '/resend', token, {}, 'POST')[0])
        self.assertEqual(1, len(data(path, token)))
        def read_token(previous=None):
            for _ in range(60):
                for file in Path(os.environ['TRODAY_TEST_INBOX']).glob('*.txt'):
                    text = file.read_text(encoding='utf8')
                    if 'target=' + email in text and '#invite=' in text:
                        value = text.split('#invite=')[1].splitlines()[0]
                        if value != previous:
                            return value
                time.sleep(.25)
            self.fail('Invitation not received')
        first = read_token()
        claim = '/occupant-email-invitations/claim'
        self.assertEqual(403, call(claim, self.b['accessToken'], {'token': first}, 'POST')[0])
        sql(f"UPDATE occupant_email_invitations SET queued_at=UTC_TIMESTAMP()-INTERVAL 2 MINUTE WHERE id={result['id']}")
        data(item + '/resend', token, {}, 'POST')
        self.assertEqual(409, call(claim, self.b['accessToken'], {'token': first}, 'POST')[0])
        second = read_token(first)
        account = {'email': email, 'fullName': 'Người nhận', 'password': 'Test-Password-123'}
        data('/auth/register', body=account, method='POST')
        other = data('/auth/login', body={'identifier': email, 'password': account['password']}, method='POST')['accessToken']
        self.assertFalse(rows(data('/occupant-join-requests', other)))
        with ThreadPoolExecutor(2) as pool:
            attempts = list(pool.map(lambda _: call(claim, other, {'token': second}, 'POST')[0], range(2)))
        self.assertEqual([200, 409], sorted(attempts))
        self.assertEqual([], data(path, token))
        joins = rows(data('/occupant-join-requests', other))
        self.assertEqual(1, len(joins))
        join = joins[0]
        self.assertEqual('PENDING_CONSENT', join['status'])
        self.assertEqual('Hẹn gặp bạn', join['message'])
        self.assertTrue(join['representativeConsented'])
        self.assertFalse(join['applicantConsented'])
        self.assertEqual('PENDING_LANDLORD', data(f"/occupant-join-requests/{join['id']}/consents",
                         other, {'consent': True}, 'POST')['status'])
        for action in ('cancel', 'expire'):
            item = data(path, token, {**body, 'email': uuid.uuid4().hex + '@example.test'}, 'POST')
            url = '/occupant-email-invitations/' + item['id']
            if action == 'cancel':
                self.assertEqual('CANCELLED', data(url + '/cancel', token, {}, 'POST')['status'])
            else:
                sql(f"UPDATE occupant_email_invitations SET expires_at=UTC_TIMESTAMP()-INTERVAL 1 HOUR WHERE id={item['id']}")
            self.assertEqual(409, call(url + '/resend', token, {}, 'POST')[0])
            self.assertEqual([], data(path, token))

    def test_32_contract_rates_survive_listing_changes_and_early_renewal(self):
        owner = self.owner['accessToken']
        user = self.new_user()
        tenant = user['accessToken']
        c = self.paper_contract(user, services=[('Điện', 'kWh', 'METERED', 3500)])
        contract = f"/contracts/{c['id']}"
        room = f"/rooms/{c['roomId']}"
        service = c['serviceTerms'][0]
        config = f"/houses/{c['houseId']}/services/{service['houseServiceId']}"
        month = TODAY.replace(day=1)
        def preview(period):
            return data(f"{contract}/invoice-preview?billingPeriod={period}", owner)
        original = preview(month)
        data(room, owner, {'rentAmount': 1500000}, 'PATCH')
        data(config, owner, {'unitPrice': 5000}, 'PATCH')
        self.assertEqual(original, preview(month))
        change = data(contract + '/change-requests', tenant, {
            'type': 'RENEWAL', 'baseRevisionId': c['currentRevisionId'], 'effectiveDate': str(TODAY),
            'newEndDate': str(TODAY + dt.timedelta(days=730)), 'reason': 'Gia hạn',
        }, 'POST')
        url = f"/contract-change-requests/{change['id']}"
        data(config, owner, {'unitPrice': 5500}, 'PATCH')
        self.assertEqual(409, call(url + '/decision', owner, {
            'decision': 'APPROVE', 'proposalHash': change['proposalHash']}, 'POST')[0])
        offer = data(url, owner)
        approved = data(url + '/decision', owner, {
            'decision': 'APPROVE', 'proposalHash': offer['proposalHash']}, 'POST')
        terms = json.loads(approved['proposalSnapshot'])
        self.assertEqual(5500, Decimal(terms['serviceTerms'][0]['unitPrice']))
        self.assertEqual(1500000, Decimal(terms['rent_amount']))
        first = dt.date.fromisoformat(c['endDate']) + dt.timedelta(days=1)
        self.assertEqual(str(first), terms['priceFrom'])
        following = (first.replace(day=1) + dt.timedelta(days=32)).replace(day=1)
        data(config, owner, {'unitPrice': 7000, 'active': False}, 'PATCH')
        data(room, owner, {'rentAmount': 2500000}, 'PATCH')
        data(url + '/confirm', tenant, {'proposedRevisionId': approved['proposedRevisionId'],
                                        'proposalHash': approved['proposalHash']}, 'POST')
        self.assertEqual(409, call(f'{contract}/invoice-preview?billingPeriod={following}', owner)[0])
        data(url + '/apply', owner, {}, 'POST')
        self.assertEqual(original, preview(month))
        self.assertEqual(1000000, Decimal(data(contract, owner)['rentAmount']))
        renewed = preview(following)
        self.assertEqual(approved['proposedRevisionId'], renewed['contractRevisionId'])
        self.assertEqual(1500000, Decimal(renewed['rentAmount']))
        self.assertEqual(5500, Decimal(renewed['services'][0]['unitPrice']))
        if first.day != 1:
            self.assertEqual(409, call(f"{contract}/invoice-preview?billingPeriod={first.replace(day=1)}", owner)[0])
        items = [{'type': 'RENT', 'unitPrice': 1},
                 {'type': 'SERVICE', 'roomServiceId': service['roomServiceId'], 'unitPrice': 1,
                  'previousReading': 20, 'currentReading': 30}]
        invoice = data('/invoices', owner, {'contractId': c['id'], 'billingPeriod': str(month),
                       'dueDate': str(TODAY), 'items': items}, 'POST')
        self.assertEqual(c['currentRevisionId'], invoice['contractRevisionId'])
        self.assertEqual(1035000, Decimal(invoice['total']))
        path = f"/invoices/{invoice['id']}"
        self.assertEqual(1035000, Decimal(data(path, owner, {'items': items}, 'PATCH')['total']))
        items[1]['roomServiceId'] = '999999999'
        self.assertEqual(422, call(path, owner, {'items': items}, 'PATCH')[0])

    def test_33_missing_service_terms_are_not_an_empty_price_list(self):
        owner = self.owner['accessToken']
        c = self.paper_contract(self.new_user())
        url = f"/contracts/{c['id']}/invoice-preview?billingPeriod={TODAY.replace(day=1)}"
        self.assertEqual([], data(url, owner)['services'])
        sql(f"UPDATE contract_revisions SET service_terms_snapshot=NULL WHERE id={int(c['currentRevisionId'])}")
        self.assertEqual(409, call(url, owner)[0])

    def test_24_service_invoice_preview_inherits_only_published_previous_readings(self):
        tenant = self.new_user()
        contract = self.paper_contract(tenant, services=[
            ('Điện kiểm thử', 'kWh', 'METERED', 3500),
            ('Internet kiểm thử', 'phòng', 'PER_ROOM', 150000),
            ('Vệ sinh kiểm thử', 'người', 'PER_PERSON', 10000),
        ])
        owner = self.owner['accessToken']
        service_ids = {s['calculationMethod']: s['roomServiceId'] for s in contract['serviceTerms']}
        period = TODAY.replace(day=1)
        next_period = (period + dt.timedelta(days=32)).replace(day=1)
        url = f"/contracts/{contract['id']}/invoice-preview"
        self.assertEqual(403, call(f'{url}?billingPeriod={period}', tenant['accessToken'])[0])

        def quote(month):
            return data(f'{url}?billingPeriod={month}', owner)

        def meter(preview):
            return next(row for row in preview['services'] if row['calculationMethod'] == 'METERED')

        def body(month, preview, current, previous=None):
            lines = [{'type': 'RENT'}]
            for method, service_id in service_ids.items():
                line = {'type': 'SERVICE', 'roomServiceId': service_id}
                if method == 'METERED':
                    line['currentReading'] = current
                    if previous is not None:
                        line['previousReading'] = previous
                lines.append(line)
            return {'contractId': contract['id'], 'billingPeriod': str(month), 'dueDate': str(month + dt.timedelta(days=7)),
                    'payerRoomTenantId': preview['defaultPayerId'], 'previewVersion': preview['previewVersion'], 'items': lines}

        first = quote(period)
        self.assertIsNone(meter(first)['previousReading'])
        self.assertEqual(422, call('/invoices', owner, body(period, first, 120), 'POST')[0])
        for start, end in [(100.5, 120), (100, '120.25'), (100, None), (100, '1e3'), (100, 1000000000)]:
            self.assertEqual(422, call('/invoices', owner, body(period, first, end, start), 'POST')[0])
        draft = data('/invoices', owner, body(period, first, 120, 100), 'POST')
        self.assertNotIn('inheritedReading', next(i for i in draft['items'] if i.get('calculationMethod') == 'METERED'))
        self.assertIsNone(meter(quote(next_period))['previousReading'])
        tenant_token = tenant['accessToken']
        detail = f"/invoices/{draft['id']}"
        listing = f"/invoices?contractId={contract['id']}&includeSummary=true"
        self.assertEqual('DRAFT', data(detail, owner)['status'])
        self.assertEqual(403, call(detail, tenant_token)[0])
        for suffix in ['', '&status=DRAFT', '&audience=tenant', '&audience=landlord']:
            hidden = data(listing + suffix, tenant_token)
            self.assertEqual([], rows(hidden))
            self.assertEqual(0, hidden['totalItems'])
            self.assertEqual(0, int(hidden['summary']['invoiceCount']))
        data(detail + '/issue', owner, {}, 'POST')
        self.assertEqual(draft['id'], data(detail, tenant_token)['id'])
        visible = data(listing + '&audience=tenant', tenant_token)
        self.assertEqual([draft['id']], [row['id'] for row in rows(visible)])
        self.assertEqual(1, int(visible['summary']['invoiceCount']))

        preview = quote(next_period)
        self.assertEqual('120', str(meter(preview)['previousReading']))
        self.assertEqual(409, call('/invoices', owner, body(next_period, preview, 150, 119), 'POST')[0])
        self.assertEqual(str(period), meter(preview)['previousBillingPeriod'])
        self.assertEqual(3500, Decimal(str(meter(preview)['unitPrice'])))
        self.assertEqual(422, call('/invoices', owner, body(next_period, preview, 119), 'POST')[0])
        incomplete = body(next_period, preview, 150)
        incomplete['items'].pop()
        self.assertEqual(422, call('/invoices', owner, incomplete, 'POST')[0])

        data(f"/invoices/{draft['id']}/cancel", owner, {'reason': 'Chỉ số cần duyệt lại'}, 'POST')
        self.assertIsNone(meter(quote(next_period))['previousReading'])
        self.assertEqual(409, call('/invoices', owner, body(next_period, preview, 150), 'POST')[0])
        replacement = data(f"/invoices/{draft['id']}/replacements", owner, body(period, first, 120, 100), 'POST')
        data(f"/invoices/{replacement['id']}/issue", owner, {}, 'POST')

        current = data('/invoices', owner, body(next_period, quote(next_period), 150), 'POST')
        charges = {row['calculationMethod']: row for row in current['items'] if row['type'] == 'SERVICE'}
        self.assertEqual((120, 150, 30, 105000), tuple(Decimal(str(charges['METERED'][key])) for key in (
            'previousReading', 'currentReading', 'quantity', 'amount')))
        self.assertEqual(150000, Decimal(str(charges['PER_ROOM']['amount'])))
        self.assertEqual(10000, Decimal(str(charges['PER_PERSON']['amount'])))
        self.assertEqual(1265000, Decimal(str(current['total'])))
        self.assertEqual('120', str(charges['METERED']['inheritedReading']))
        self.assertEqual('150', str(charges['METERED']['currentReading']))
        path = f"/invoices/{current['id']}"
        self.assertEqual(409, call(path, owner, body(next_period, preview, 155, 121), 'PATCH')[0])
        self.assertEqual(422, call(path, owner, body(next_period, preview, '155.1'), 'PATCH')[0])
        edited = data(path, owner, body(next_period, preview, 155, 120), 'PATCH')
        self.assertEqual('155', str(next(i for i in edited['items'] if i.get('calculationMethod') == 'METERED')['currentReading']))

    def test_25_batch_invoices_only_accept_active_meters_and_return_created_drafts(self):
        owner = self.owner['accessToken']
        tenant = self.new_user()
        first = self.paper_contract(tenant, services=[
            ('Điện hàng loạt', 'kWh', 'METERED', 3500),
            ('Internet hàng loạt', 'phòng', 'PER_ROOM', 150000),
        ])
        second = self.paper_contract(self.new_user(), services=[('Nước hàng loạt', 'm³', 'METERED', 15000)])
        fixed_only = self.paper_contract(self.new_user(), services=[('Internet phòng khác', 'phòng', 'PER_ROOM', 200000)])
        house = first['houseId']
        self.assertEqual([house, house], [second['houseId'], fixed_only['houseId']])
        electricity, internet = [s['roomServiceId'] for s in first['serviceTerms']]
        water = second['serviceTerms'][0]['roomServiceId']
        meter = first['serviceTerms'][0]
        data(f"/rooms/{first['roomId']}/service-settings/{meter['houseServiceId']}", owner,
             {'active': False}, 'PUT')
        previous = TODAY.replace(day=1)
        period = (previous + dt.timedelta(days=32)).replace(day=1)
        old = data('/invoices', owner, {
            'contractId': first['id'], 'billingPeriod': str(previous), 'dueDate': str(previous),
            'items': [{'type': 'RENT'}, {'type': 'SERVICE', 'roomServiceId': electricity,
                'previousReading': 100, 'currentReading': 120}],
        }, 'POST')
        data(f"/invoices/{old['id']}/issue", owner, {}, 'POST')
        url = f'/houses/{house}/invoice-batch-preview?billingPeriod={period}'
        self.assertEqual(403, call(url, tenant['accessToken'])[0])
        rows = {room['contractId']: room for room in data(url, owner)['rooms']}
        self.assertNotIn(fixed_only['id'], rows)
        first_quote, second_quote = rows[first['id']], rows[second['id']]
        self.assertEqual([electricity], [item['roomServiceId'] for item in first_quote['services']])
        self.assertEqual([water], [item['roomServiceId'] for item in second_quote['services']])
        self.assertEqual(120, Decimal(str(first_quote['services'][0]['previousReading'])))
        self.assertIsNone(second_quote['services'][0]['previousReading'])
        self.assertEqual(1150000, Decimal(str(first_quote['baseTotal'])))
        self.assertEqual(1000000, Decimal(str(first_quote['rentAmount'])))
        self.assertEqual([internet], [item['roomServiceId'] for item in first_quote['fixedServices']])
        self.assertIn(first_quote['defaultPayerId'], [payer['id'] for payer in first_quote['payers']])

        def submission(row, **reading):
            return {'contractId': row['contractId'], 'previewVersion': row['previewVersion'], 'readings': [reading]}

        body = {'billingPeriod': str(period), 'dueDate': str(period + dt.timedelta(days=7)), 'rooms': [
            submission(first_quote, roomServiceId=electricity, currentReading=150),
            submission(second_quote, roomServiceId=water, previousReading=21, currentReading=20),
        ]}
        post = f'/houses/{house}/invoice-batches'
        key = {'Idempotency-Key': str(uuid.uuid4())}
        fractional = {**body, 'rooms': [submission(first_quote, roomServiceId=electricity, currentReading='150.5')]}
        self.assertEqual([first['id']], [row['contractId'] for row in data(post, owner, fractional, 'POST')['skipped']])
        batch = data(post, owner, body, 'POST', key)
        self.assertEqual([first['id']], [row['contractId'] for row in batch['created']])
        self.assertEqual([second['id']], [row['contractId'] for row in batch['skipped']])
        invoice = batch['created'][0]['invoice']
        self.assertEqual('DRAFT', invoice['status'])
        self.assertNotEqual(old['id'], invoice['id'])
        self.assertEqual(1255000, Decimal(str(invoice['total'])))
        self.assertEqual({electricity, internet}, {item['roomServiceId'] for item in invoice['items'] if item['type'] == 'SERVICE'})
        self.assertEqual(batch, data(post, owner, body, 'POST', key))
        after_first = {room['contractId']: room for room in data(url, owner)['rooms']}
        self.assertEqual((invoice['id'], 'DRAFT'), (after_first[first['id']]['invoiceId'], after_first[first['id']]['invoiceStatus']))
        self.assertNotIn('invoiceId', after_first[second['id']])

        body['rooms'][1]['readings'][0]['currentReading'] = 24
        body['issueImmediately'] = 'true'
        self.assertEqual(422, call(post, owner, body, 'POST')[0])
        body['issueImmediately'] = True
        body['rooms'][1].update({
            'expectedTotal': '1045000', 'payerRoomTenantId': second_quote['defaultPayerId'],
            'extras': [{'name': 'Gửi xe', 'quantity': '2', 'unitPrice': '50000'}],
        })
        mismatch = data(post, owner, body, 'POST')
        self.assertFalse(mismatch['created'])
        self.assertEqual(2, len(mismatch['skipped']))
        self.assertNotIn('invoiceId', next(room for room in data(url, owner)['rooms'] if room['contractId'] == second['id']))
        body['rooms'][1]['expectedTotal'] = '1145000'
        issue_key = {'Idempotency-Key': str(uuid.uuid4())}
        retried = data(post, owner, body, 'POST', issue_key)
        self.assertEqual(retried, data(post, owner, body, 'POST', issue_key))
        self.assertEqual([second['id']], [row['contractId'] for row in retried['created']])
        self.assertEqual([first['id']], [row['contractId'] for row in retried['skipped']])
        self.assertEqual(1145000, Decimal(str(retried['created'][0]['invoice']['total'])))
        self.assertEqual('UNPAID', retried['created'][0]['invoice']['status'])
        issued = data(f"/invoices/{invoice['id']}/issue", owner, {}, 'POST')
        after_issue = {room['contractId']: room for room in data(url, owner)['rooms']}
        self.assertEqual(issued['status'], after_issue[first['id']]['invoiceStatus'])
        self.assertEqual('UNPAID', after_issue[second['id']]['invoiceStatus'])
        self.assertEqual(1145000, Decimal(str(after_issue[second['id']]['invoiceTotal'])))

    def test_26_room_recommendation_reuses_required_filters_and_limits_the_page(self):
        from urllib.parse import urlencode

        example = data('/posts?pageSize=1')['items'][0]
        params = urlencode({'q': example['title'], 'maxRent': example['rentAmount'],
                            'provinceCode': example['house']['provinceCode'], 'pageSize': 1})
        result = data(f'/recommendations/rooms?{params}')
        self.assertIn(result['method'], {'embedding-cosine', 'keyword-fallback'})
        self.assertEqual(1, len(result['items']))
        self.assertLessEqual(Decimal(str(result['items'][0]['rentAmount'])), Decimal(str(example['rentAmount'])))
        self.assertEqual(example['house']['provinceCode'], result['items'][0]['house']['provinceCode'])
        no_room = data('/recommendations/rooms?q=phong&maxRent=0')
        self.assertEqual([], no_room['items'])
        self.assertEqual(422, call('/recommendations/rooms?q=phong&pageSize=11')[0])
        if result['method'] == 'embedding-cosine':
            match = result['items'][0]['recommendation']
            self.assertLessEqual(abs(match['score']), 1)
            self.assertEqual('384', sql(f"SELECT dimension FROM post_embeddings WHERE post_id={result['items'][0]['id']}"))

    def test_27_pair_feedback_is_explicit_private_and_bound_to_profile_versions(self):
        first, second = self.new_user(), self.new_user()
        areas = data('/roommate-areas', first['accessToken'])
        area = next(area for area in areas if area['code'] == '00166')
        self.assertEqual('01', area['provinceCode'])
        body = {'housingStatus': 'NO_ACCOMMODATION', 'availableFrom': str(TODAY), 'active': True,
                'budgetMin': 2000000, 'budgetMax': 3500000}
        profile_path = '/me/roommate-profile'
        self.assertEqual(422, call(profile_path, first['accessToken'], {**body, 'preferredLocation': 'Cầu Giấy'}, 'PUT')[0])
        self.assertEqual(422, call(profile_path, first['accessToken'], {**body, 'preferredAreaCode': '99999'}, 'PUT')[0])
        body['preferredAreaCode'] = area['code']
        left = data(profile_path, first['accessToken'], {**body, 'preferredLocation': 'Tên nhập tay'}, 'PUT')
        self.assertEqual(area['label'], left['preferredLocation'])
        self.assertEqual(area['code'], left['preferredAreaCode'])
        right = data('/me/roommate-profile', second['accessToken'], body, 'PUT')
        matches = [next(match for match in rows(data('/roommate-matches', user['accessToken']))
                        if match['profile']['id'] == target['id'])
                   for user, target in [(first, right), (second, left)]]
        revision = matches[0]['feedbackRevision']
        self.assertTrue(all(match['method'] in {'hybrid-cosine-lifestyle', 'logistic-regression'} for match in matches))
        self.assertTrue(all(0 <= match['hybridScore'] <= 1 for match in matches))
        self.assertAlmostEqual(matches[0]['hybridScore'], matches[1]['hybridScore'], places=6)
        for match in matches:
            if match['method'] == 'hybrid-cosine-lifestyle':
                self.assertEqual(match['score'], match['hybridScore'])
        self.assertTrue(all(-1 <= match['similarity'] <= 1 for match in matches))
        self.assertEqual(revision, matches[1]['feedbackRevision'])
        path = f"/roommate-matches/{right['id']}/feedback"
        self.assertEqual(401, call(path, body={'feedbackRevision': revision, 'suitable': True}, method='PUT')[0])
        self.assertEqual(409, call(path, first['accessToken'], {'feedbackRevision': 'old', 'suitable': True}, 'PUT')[0])
        right_swipe = {'feedbackRevision': revision, 'suitable': True, 'sendInvitation': True}
        sent = data(path, first['accessToken'], right_swipe, 'PUT')
        self.assertTrue(sent['recorded'])
        self.assertEqual('SENT', sent['invitationStatus'])
        self.assertEqual('ALREADY_OPEN', data(path, first['accessToken'], right_swipe, 'PUT')['invitationStatus'])
        invitations = rows(data('/roommate-requests?direction=incoming', second['accessToken']))
        self.assertEqual([(sent['invitationId'], 'PENDING')], [(item['id'], item['status']) for item in invitations])
        self.assertNotIn(right['id'], [match['profile']['id'] for match in rows(data('/roommate-matches', first['accessToken']))])
        self.assertIn(right['id'], [match['profile']['id'] for match in rows(data('/roommate-matches?reviewed=liked', first['accessToken']))])
        query = f"SELECT low_suitable,high_suitable FROM roommate_pair_feedback WHERE low_profile_id={left['id']} AND high_profile_id={right['id']}"
        self.assertEqual('1\tNULL', sql(query))
        data(f"/roommate-matches/{left['id']}/feedback", second['accessToken'], {
            'feedbackRevision': revision, 'suitable': False,
        }, 'PUT')
        self.assertEqual('1\t0', sql(query))
        self.assertEqual([], rows(data('/roommate-requests?direction=outgoing', second['accessToken'])))
        data(f"/roommate-requests/{sent['invitationId']}/cancel", first['accessToken'], {}, 'POST')
        self.assertNotIn('invitationId', data(path, first['accessToken'], right_swipe, 'PUT'))
        invitations = rows(data('/roommate-requests?direction=outgoing', first['accessToken']))
        self.assertEqual([(sent['invitationId'], 'CANCELLED')], [(item['id'], item['status']) for item in invitations])

    def test_28_room_search_profile_is_private_and_applies_filters_without_keywords(self):
        tenant = self.a['accessToken']
        other = self.b['accessToken']
        profile_path = '/me/room-search-profile'
        results_path = '/recommendations/rooms?useProfile=true'
        example = data('/posts?pageSize=1')['items'][0]
        self.assertIsNone(data(profile_path, tenant))
        self.assertEqual(401, call(results_path)[0])
        self.assertEqual(403, call(profile_path, self.admin['accessToken'])[0])
        self.assertEqual(404, call(results_path, other)[0])
        self.assertEqual(422, call(profile_path, tenant, {'minArea': 35, 'maxArea': 20}, 'PUT')[0])
        body = {'title': '  Phòng   studio ', 'address': 'Gần ga Metro',
                'description': 'Một mô tả không xuất hiện nguyên văn trong tin đăng',
                'provinceCode': example['house']['provinceCode'], 'minArea': example['room']['area'],
                'maxRent': example['rentAmount'], 'amenities': example['amenities'][:1]}
        stored = data(profile_path, tenant, body, 'PUT')
        self.assertEqual('Phòng studio', stored['title'])
        self.assertEqual(stored, data(profile_path, tenant))
        self.assertIsNone(data(profile_path, other))
        result = data(results_path, tenant)
        self.assertIn(result['method'], {'embedding-cosine', 'filters-only'})
        self.assertTrue(result['items'])
        for item in result['items']:
            self.assertEqual(stored['provinceCode'], item['house']['provinceCode'])
            self.assertGreaterEqual(Decimal(str(item['room']['area'])), Decimal(str(stored['minArea'])))
            self.assertLessEqual(Decimal(item['rentAmount']), Decimal(str(stored['maxRent'])))
            self.assertTrue(set(stored['amenities']).issubset(item['amenities']))
        sorted_result = data('/posts?useProfile=true&sort=rentAsc', tenant)
        self.assertEqual(result['totalItems'], sorted_result['totalItems'])
        self.assertEqual(422, call(profile_path, tenant, {'provinceCode': '79', 'localityCode': '00166'}, 'PUT')[0])
        ward_profile = data(profile_path, tenant, {'provinceCode': '01', 'localityCode': '00166'}, 'PUT')
        self.assertEqual('00166', ward_profile['localityCode'])
        self.assertEqual('Phường Cầu Giấy, Thành phố Hà Nội', ward_profile['areaLabel'])
        self.assertEqual(ward_profile, data(profile_path, tenant))

    def test_29_saved_room_search_restores_filters_and_stays_separate_from_profile(self):
        tenant = self.a['accessToken']
        other = self.b['accessToken']
        saved_path = '/me/room-saved-search'
        result_path = '/recommendations/rooms?useSavedSearch=true'
        example = data('/posts?pageSize=1')['items'][0]
        profile = data('/me/room-search-profile', tenant, {'description': 'Hồ sơ riêng'}, 'PUT')
        self.assertIsNone(data(saved_path, tenant))
        self.assertEqual(401, call(result_path)[0])
        self.assertEqual(422, call(saved_path, tenant, {'radiusKm': 3}, 'PUT')[0])
        self.assertEqual(422, call(saved_path, tenant, {}, 'PUT')[0])
        body = {'provinceCode': example['house']['provinceCode'], 'maxRent': example['rentAmount'],
                'minArea': example['area'], 'amenities': ','.join(example['amenities'][:1])}
        stored = data(saved_path, tenant, body, 'PUT')
        self.assertEqual(stored, data(saved_path, tenant))
        self.assertEqual(profile, data('/me/room-search-profile', tenant))
        self.assertIsNone(data(saved_path, other))
        self.assertEqual(404, call(result_path, other)[0])
        self.assertEqual(422, call(result_path + '&useProfile=true', tenant)[0])
        first = data(result_path, tenant)
        self.assertIn(first['method'], {'embedding-cosine', 'filters-only'})
        self.assertTrue(first['items'])
        for item in first['items']:
            self.assertEqual(body['provinceCode'], item['house']['provinceCode'])
            self.assertGreaterEqual(Decimal(item['area']), Decimal(body['minArea']))
            self.assertLessEqual(Decimal(item['rentAmount']), Decimal(body['maxRent']))
        self.assertEqual([], data('/posts?maxRent=0', tenant)['items'])
        self.assertEqual(stored, data(saved_path, tenant))
        updated = data(saved_path, tenant, {'maxRent': 0}, 'PUT')
        self.assertEqual(0, updated['maxRent'])
        self.assertEqual([], data(result_path, tenant)['items'])

if __name__=='__main__':unittest.main(verbosity=2)
