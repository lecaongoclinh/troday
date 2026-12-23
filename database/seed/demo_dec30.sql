-- TrọDay | Bổ sung kịch bản cuối tháng cho CSDL demo đã nạp bản bốn nhà, chạy một lần.
-- Trên CSDL mới chỉ dùng BE/insert_data.sql (đã bao gồm phần này).
-- Chạy bằng mysql ở chế độ batch, không dùng --force. Nếu có lỗi hãy ngắt phiên để rollback.
SET NAMES utf8mb4;
SET @d_old_zone=@@SESSION.time_zone;
SET time_zone='+00:00';
START TRANSACTION;
-- BEGIN DEMO DEC30
-- TrọDay, tuần bảo vệ đồ án. Giờ hiển thị là giờ Việt Nam, các mốc DATETIME lưu UTC.
-- Chỉ nạp một lần trên bộ demo bốn nhà. Không dùng --force. Không sửa bản ghi đã có.
SET @d_safe=@@SESSION.sql_safe_updates, @d_now=UTC_TIMESTAMP(6);
SET SESSION sql_safe_updates=0;
SET @d_today=DATE(@d_now + INTERVAL 7 HOUR);
-- Khi nạp ngoài đợt bảo vệ, dùng bảy ngày kế tiếp để vẫn có lịch có thể thao tác.
SET @d_end=IF(@d_today BETWEEN '2026-12-23' AND '2026-12-30',DATE('2026-12-30'),DATE(@d_today)+INTERVAL 7 DAY);
SET @d_month=DATE_SUB(@d_today,INTERVAL DAYOFMONTH(@d_today)-1 DAY);
SET @d_admin=(SELECT id FROM users WHERE email='admin@troday.example' AND role='ADMIN');
SET @d_pdf='fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd';

CREATE TEMPORARY TABLE d_guard (test VARCHAR(80) PRIMARY KEY,ok INT NOT NULL CHECK(ok=1)) ENGINE=InnoDB;
CREATE TEMPORARY TABLE d_houses (
 code CHAR(2) PRIMARY KEY,house_id BIGINT UNIQUE,owner_id BIGINT,name VARCHAR(150),address VARCHAR(255),
 province CHAR(2),ward CHAR(5),area_label VARCHAR(90),base_price INT,water INT,internet INT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_houses
SELECT RIGHT(h.creation_key,2),h.id,h.landlord_id,h.name,h.address,h.province_code,h.locality_code,h.area_label,
       r.rent_price,IF(h.creation_key='demo-four-ML',18000,NULL),IF(h.creation_key='demo-four-ML',90000,NULL)
FROM rental_houses h JOIN rooms r ON r.house_id=h.id AND r.room_number='302'
JOIN users u ON u.id=h.landlord_id
WHERE h.creation_key IN ('demo-four-ML','demo-four-BM','demo-four-ST','demo-four-GM')
 AND u.email=CASE RIGHT(h.creation_key,2) WHEN 'ST' THEN 'landlord03@troday.example'
     WHEN 'GM' THEN 'landlord05@troday.example' ELSE 'landlord01@troday.example' END;
SET @d_ml=(SELECT house_id FROM d_houses WHERE code='ML');
SET @d_owner=(SELECT owner_id FROM d_houses WHERE code='ML');
INSERT INTO d_guard SELECT 'four_demo_houses',COUNT(*)=4 AND @d_admin IS NOT NULL FROM d_houses;
INSERT INTO d_guard SELECT 'not_already_loaded',COUNT(*)=0 FROM users WHERE email REGEXP '^tenant(13[0-9]|14[0-9]|15[0-3])@troday[.]example$';
INSERT INTO d_guard SELECT 'new_rooms_only',COUNT(*)=0 FROM rooms WHERE house_id=@d_ml AND room_number BETWEEN '501' AND '508';
INSERT INTO d_guard SELECT 'ml_price_list',COUNT(*)=4 AND SUM(
 (name='Tiền điện' AND default_unit_price=3500 AND default_calculation_method='METERED') OR
 (name='Tiền nước' AND default_unit_price=18000 AND default_calculation_method='METERED') OR
 (name='Internet' AND default_unit_price=90000 AND default_calculation_method='PER_ROOM') OR
 (name='Vệ sinh' AND default_unit_price=25000 AND default_calculation_method='PER_PERSON'))=4
FROM house_services WHERE house_id=@d_ml AND is_active=1;

-- 130–136 là người ký hợp đồng và thành viên. 137 đang xin ở cùng 132. 138–153 đi xem phòng.
CREATE TEMPORARY TABLE d_people (
 n INT PRIMARY KEY,full_name VARCHAR(100),gender VARCHAR(10),occupation VARCHAR(100),bio VARCHAR(255),
 house_code CHAR(2),user_id BIGINT UNIQUE
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_people(n,full_name,gender,occupation,bio,house_code) VALUES
 (130,'Trần Uyên Thư','FEMALE','Điều dưỡng','Làm ca tại bệnh viện, chia tiền thuê với em gái và ghi chỉ số điện vào cuối tháng.','ML'),
 (131,'Lưu Quốc Đạt','MALE','Kỹ thuật viên mạng','Cùng bạn thuê phòng gần công ty. Tôi phụ trách kiểm tra và đóng tiền phòng.','ML'),
 (132,'Ngô Hải Yến','FEMALE','Biên tập viên','Ở một mình, muốn tìm bạn nữ ở cùng, không hút thuốc và chia lịch dọn nhà.','ML'),
 (133,'Vũ Bảo Long','MALE','Giáo viên tiếng Anh','Muốn gia hạn thêm sáu tháng để dạy hết khóa ở trung tâm ngoại ngữ.','ML'),
 (134,'Đặng Minh Khuê','FEMALE','Nhân viên ngân hàng','Vừa chuyển công tác, đã ký thuê và đang đợi bàn giao chìa khóa.','ML'),
 (135,'Trần Uyên Nhi','FEMALE','Sinh viên điều dưỡng','Ở cùng chị gái, thường học tại thư viện và về nhà trước 21 giờ.','ML'),
 (136,'Phạm Gia Khải','MALE','Kỹ thuật viên điện','Ở cùng Quốc Đạt, cuối tuần về thăm gia đình.','ML'),
 (137,'Bùi Cẩm Vân','FEMALE','Nhân viên xuất bản','Đã gặp Hải Yến, thống nhất mỗi người một bàn làm việc và thay nhau nấu cơm.','ML'),
 (138,'Hà Ngọc Hân','FEMALE','Họa sĩ minh họa','Vẽ sách thiếu nhi tại nhà, thích ngồi gần cửa kính.','ML'),
 (139,'Trần Hữu Toàn','MALE','Đầu bếp','Hay thử món mới ở nhà, dọn bếp ngay sau khi nấu.','BM'),
 (140,'Võ Thanh Vy','FEMALE','Sinh viên kiến trúc','Cần chỗ làm mô hình, muốn ở cùng các bạn trong nhóm đồ án.','ST'),
 (141,'Nguyễn Minh Triết','MALE','Lễ tân khách sạn','Làm ca đêm nên cần ngủ bù vào buổi sáng.','GM'),
 (142,'Hoàng Thảo My','FEMALE','Nhiếp ảnh gia','Thường chụp sản phẩm bằng ánh sáng tự nhiên, có thể ở ghép với bạn làm sáng tạo.','ML'),
 (143,'Tạ Bích Ngân','FEMALE','Kế toán kho','Nấu cơm mang đi làm, ưu tiên nhà gần chợ.','ST'),
 (144,'Lê Quốc Thịnh','MALE','Sinh viên cơ khí','Muốn chia tiền thuê với hai bạn cùng lớp, tự đi học bằng xe máy.','BM'),
 (145,'Phan Nhã Phương','FEMALE','Phiên dịch viên','Làm việc từ xa cho khách hàng nước ngoài, thường họp video buổi sáng.','GM'),
 (146,'Nguyễn Nhật Quang','MALE','Nhân viên vận hành','Đổi ca mỗi tuần, cần không gian riêng để nghỉ.','ML'),
 (147,'Đinh Tú Anh','FEMALE','Giáo viên mỹ thuật','Dạy vẽ cuối tuần, muốn đặt giá vẽ sát cửa sổ.','BM'),
 (148,'Hồ Thùy Dương','FEMALE','Sinh viên sư phạm','Muốn ở cùng bạn, cần nơi soạn giáo án mà không ảnh hưởng tới giờ nghỉ.','ST'),
 (149,'Nguyễn Hoàng Duy','MALE','Nhân viên bếp','Thích tự chuẩn bị bữa ăn và thường đi chợ vào sáng sớm.','GM'),
 (150,'Phạm Thiên Kim','FEMALE','Thiết kế nội thất','Làm việc tại Bình Thạnh, muốn đo chỗ đặt bàn trước khi dọn vào.','ML'),
 (151,'Võ Phúc An','MALE','Sinh viên công nghệ thông tin','Tìm phòng cho nhóm làm đồ án, muốn có góc học chung và khu ngủ riêng.','ML'),
 (152,'Lâm Thanh Hà','FEMALE','Nhân viên bảo hiểm','Chuyển từ ký túc xá, muốn có bếp để tự nấu.','BM'),
 (153,'Đỗ Đình Khang','MALE','Kỹ thuật viên xét nghiệm','Trực luân phiên, muốn thuê lâu dài nếu khu nhà yên tĩnh.','ST');
INSERT INTO users(email,phone_number,password_hash,full_name,role,created_at)
SELECT CONCAT('tenant',n,'@troday.example'),CONCAT('000',LPAD(n,7,'0')),SHA2('123456',256),full_name,'TENANT',
    DATE(@d_month)-INTERVAL 6 MONTH FROM d_people ORDER BY n;
UPDATE d_people p JOIN users u ON u.email=CONCAT('tenant',p.n,'@troday.example') SET p.user_id=u.id;
INSERT INTO tenants(id) SELECT user_id FROM d_people;
INSERT INTO personal_profiles(user_id,gender,occupation,bio) SELECT user_id,gender,occupation,bio FROM d_people;

-- Xác minh căn cước và hồ sơ quyền cho thuê mới, chỉ dùng PDF giả lập.
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT user_id,CONCAT('du-lieu-khoi-tao/dec30/HS-',n,'.pdf'),CONCAT('Ho-so-',n,'.pdf'),
    'application/pdf',647,@d_pdf,'IDENTITY','ACTIVE' FROM d_people WHERE n IN (130,131,132,133,134,137,150,151);
INSERT INTO tenant_identity_verifications(tenant_id,identity_number,identity_file_id,status,reviewed_by_id,reviewed_at,created_at)
SELECT p.user_id,CONCAT('DEMO-NT-',p.n),f.id,IF(p.n>=150,'PENDING','APPROVED'),
    IF(p.n>=150,NULL,@d_admin),IF(p.n>=150,NULL,DATE(@d_month)-INTERVAL 5 MONTH),
    IF(p.n>=150,TIMESTAMP(@d_now),DATE(@d_month)-INTERVAL 6 MONTH)
FROM d_people p JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/dec30/HS-',p.n,'.pdf');
INSERT INTO rental_houses(landlord_id,name,address,province_code,locality_code,area_label,creation_key)
VALUES (@d_owner,'Nhà trọ Sân Nắng','52/6 Nguyễn Gia Trí, phường Bình Thạnh, TP. Hồ Chí Minh','79','26929','Bình Thạnh','demo-dec30-SN');
SET @d_sn=LAST_INSERT_ID();
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
VALUES (@d_owner,'du-lieu-khoi-tao/dec30/SN.pdf','So-huu-SN.pdf','application/pdf',647,@d_pdf,'LANDLORD_PROOF','ACTIVE');
SET @d_file=LAST_INSERT_ID();
INSERT INTO rental_house_verifications(house_id,applicant_landlord_id,house_version,house_snapshot,right_type,scope_description,valid_from,submitted_at)
SELECT id,landlord_id,verification_version,JSON_OBJECT('name',name,'address',address,'provinceCode',province_code,
    'localityCode',locality_code,'latitude',latitude,'longitude',longitude),'OWNER','Xin xác minh quyền cho thuê nhà Sân Nắng.',@d_today,@d_now
FROM rental_houses WHERE id=@d_sn;
INSERT INTO house_verification_documents(verification_id,file_id,document_type) VALUES (LAST_INSERT_ID(),@d_file,'OWNER_PROOF');

-- Khu tầng 5 Mộc Lan. Các phòng 301–304 và phòng 203 vẫn dùng cho kịch bản cũ.
INSERT INTO rooms(house_id,room_number,area,rent_price,deposit_amount,max_occupants,allow_additional_occupants,notes,created_at)
SELECT @d_ml,num,area,rent,rent,cap,cap>1,note,DATE(@d_month)-INTERVAL 6 MONTH FROM (
 SELECT '501' num,28 area,3900000 rent,2 cap,'Hai giường đơn, cửa sổ có rèm cản sáng cho người làm ca.' note
 UNION ALL SELECT '502',32,4100000,3,'Có kệ giày, chỗ đặt hai bàn máy tính và tủ khóa.'
 UNION ALL SELECT '503',26,3600000,2,'Hai bàn đọc sách, khu bếp tách khỏi chỗ nghỉ.'
 UNION ALL SELECT '504',21,3200000,1,'Góc làm việc nhìn ra sân trong, cuối hành lang.'
 UNION ALL SELECT '505',24,3500000,2,'Chờ bàn giao chìa khóa và ghi chỉ số đầu vào.'
 UNION ALL SELECT '506',29,3800000,2,'Cửa sổ hướng sân sau, có ban công nhỏ.'
 UNION ALL SELECT '507',25,3650000,2,'Gần cầu thang, có bếp riêng.'
 UNION ALL SELECT '508',27,3700000,2,'Đang thay rèm và kiểm tra đèn trước khi mở lại.'
) a;
INSERT INTO room_services(room_id,house_id,house_service_id,is_active)
SELECT r.id,r.house_id,s.id,1 FROM rooms r JOIN house_services s ON s.house_id=r.house_id
WHERE r.house_id=@d_ml AND r.room_number BETWEEN '501' AND '508' AND s.is_active=1;
INSERT INTO contract_templates(created_by_id,name,version,content,active)
VALUES (@d_admin,'Thuê phòng ở ghép theo học kỳ',1,
 '<p><strong>Điều 1. Bàn giao phòng</strong></p><p>Hai bên ghi nhận tình trạng tài sản, số chìa khóa và chỉ số công tơ khi giao nhận.</p><p><strong>Điều 2. Thành viên ở ghép</strong></p><p>Người đại diện thông báo thay đổi thành viên và thống nhất ngày vào ở với chủ trọ.</p><p><strong>Điều 3. Đối soát</strong></p><p>Hai bên đối chiếu các khoản đã thanh toán và tiền cọc khi kết thúc học kỳ.</p>',1);

CREATE TEMPORARY TABLE d_leases (
    ref VARCHAR(20) PRIMARY KEY, house_code CHAR(2), owner_id BIGINT, house_id BIGINT, room_id BIGINT,
    num CHAR(3), slot INT, starts DATE, ends DATE, rent INT, rep BIGINT, member_id BIGINT, contract_id BIGINT, rev_id BIGINT
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_leases(ref,house_code,owner_id,house_id,room_id,num,slot,starts,ends,rent,rep)
SELECT CONCAT('HD-ML-',r.room_number),'ML',@d_owner,@d_ml,r.id,r.room_number,p.n-129,
 IF(p.n=134,DATE(@d_end),DATE(@d_month)-INTERVAL 3 MONTH),
 IF(p.n=133,LAST_DAY(@d_month),DATE(@d_month)+INTERVAL 6 MONTH-INTERVAL 1 DAY),r.rent_price,p.user_id
FROM d_people p JOIN rooms r ON r.house_id=@d_ml AND r.room_number=CAST(p.n+371 AS CHAR) WHERE p.n BETWEEN 130 AND 134;
INSERT INTO files(owner_user_id,storage_key,original_name,mime_type,size_bytes,sha256,purpose,status)
SELECT owner_id,CONCAT('du-lieu-khoi-tao/dec30/',ref,'.pdf'),CONCAT(ref,'.pdf'),
    'application/pdf',647,@d_pdf,'CONTRACT','ACTIVE' FROM d_leases;
INSERT INTO contracts(contract_number,room_id,house_id,landlord_id,paper_document_file_id,source,start_date,end_date,rent_amount,deposit_amount,created_at)
SELECT l.ref,l.room_id,l.house_id,l.owner_id,f.id,'PAPER_IMPORT',l.starts,l.ends,l.rent,l.rent,IF(l.slot=5,@d_now-INTERVAL 1 DAY,l.starts - INTERVAL 3 DAY)
FROM d_leases l JOIN files f ON f.storage_key=CONCAT('du-lieu-khoi-tao/dec30/',l.ref,'.pdf') ORDER BY l.ref;
UPDATE d_leases l JOIN contracts c ON c.contract_number=l.ref SET l.contract_id=c.id;
INSERT INTO room_tenants(contract_id,room_id,tenant_id,full_name,phone_number,identity_number,date_of_birth,gender,
    permanent_address,intake_source,status,planned_move_in_date,created_at)
SELECT l.contract_id,l.room_id,p.user_id,p.full_name,u.phone_number,CONCAT('DEMO-NT-',p.n),
    DATE_ADD('1996-02-12',INTERVAL (p.n*53 MOD 3000) DAY),p.gender,
    CONCAT('Số ',p.n,', đường Hoa Cau, ',ELT(1+MOD(p.n,4),'Cần Thơ','Đồng Nai','Ninh Bình','Huế')),
    'PAPER_IMPORT','PLANNED',l.starts,IF(l.slot=5,@d_now-INTERVAL 1 DAY,l.starts - INTERVAL 3 DAY)
FROM d_leases l JOIN d_people p ON p.house_code=l.house_code AND
    (p.n=129+l.slot OR (l.slot=1 AND p.n=135) OR (l.slot=2 AND p.n=136))
JOIN users u ON u.id=p.user_id;
UPDATE d_leases l JOIN room_tenants t ON t.contract_id=l.contract_id AND t.tenant_id=l.rep SET l.member_id=t.id;
INSERT INTO contract_revisions(contract_id,revision_number,created_by_id,kind,status,start_date,end_date,effective_from,
    rent_amount,deposit_amount,content,members_snapshot,service_terms_snapshot,representative_room_tenant_id,document_file_id,created_at)
SELECT l.contract_id,1,l.owner_id,'PAPER_IMPORT','IMPORTED',l.starts,l.ends,l.starts,l.rent,l.rent,
    CONCAT('Phòng ',l.num,', ',h.name,', ',h.address,'. Người đại diện là ',p.full_name,
       '. Tiền thuê ',l.rent,' đồng mỗi tháng, cọc một tháng. Điện 3.500 đ/kWh, nước ',h.water,
       ' đ/m³, Internet ',h.internet,' đ/phòng, vệ sinh 25.000 đ/người/tháng. ',
       'Chốt chỉ số công tơ cùng người thuê. Khi trả phòng hai bên kiểm kê tài sản và đối chiếu cọc.'),
    (SELECT JSON_ARRAYAGG(JSON_OBJECT('id',t.id,'tenantId',t.tenant_id,'fullName',t.full_name,'representative',t.id=l.member_id))
     FROM room_tenants t WHERE t.contract_id=l.contract_id),
    (SELECT JSON_ARRAYAGG(JSON_OBJECT('roomServiceId',s.room_service_id,'houseServiceId',s.house_service_id,
        'name',s.name,'unit',s.unit,'calculationMethod',s.calculation_method,'unitPrice',CAST(s.unit_price AS CHAR)))
     FROM active_room_services s WHERE s.room_id=l.room_id),l.member_id,c.paper_document_file_id,c.created_at
FROM d_leases l JOIN d_houses h ON h.code=l.house_code JOIN d_people p ON p.user_id=l.rep JOIN contracts c ON c.id=l.contract_id;
UPDATE d_leases l JOIN contract_revisions v ON v.contract_id=l.contract_id SET l.rev_id=v.id;
UPDATE contracts c JOIN d_leases l ON c.id=l.contract_id
SET c.representative_room_tenant_id=l.member_id,c.current_revision_id=l.rev_id,c.status='CONFIRMED';
UPDATE room_tenants t JOIN d_leases l ON l.contract_id=t.contract_id
SET t.status='ACTIVE',t.move_in_date=l.starts,t.move_in_confirmed_by_id=l.owner_id,t.move_in_confirmed_at=l.starts WHERE l.slot<5;
UPDATE contracts c JOIN d_leases l ON c.id=l.contract_id SET c.status='ACTIVE',c.activated_at=l.starts WHERE l.slot<5;
UPDATE rooms r JOIN d_leases l ON r.id=l.room_id SET r.status=IF(l.slot=5,'RESERVED','OCCUPIED');
INSERT INTO contract_change_requests(contract_id,requested_by_id,representative_room_tenant_id,base_revision_id,type,
    requested_effective_date,proposal_snapshot,message)
SELECT contract_id,rep,member_id,rev_id,'RENEWAL',ends + INTERVAL 1 DAY,
    JSON_OBJECT('reason','Gia hạn thêm một học kỳ để tiện đi dạy.','newEndDate',DATE_FORMAT(ends + INTERVAL 6 MONTH,'%Y-%m-%d')),
    'Tôi muốn thuê thêm sáu tháng để tiện đi dạy. Chủ nhà có thể giữ nguyên giá và ngày thanh toán không?'
FROM d_leases WHERE slot=4;
INSERT INTO reviews(reviewer_id,room_id,contract_id,room_tenant_id,rating,content)
SELECT l.rep,l.room_id,l.contract_id,l.member_id,IF(l.slot=1,5,4),
    CONCAT(h.name,IF(l.slot=1,' có rèm cản sáng nên tôi ngủ được sau ca đêm.',
        ' có chỗ đọc sách yên tĩnh. Đường lên tầng năm cần thêm đèn vào buổi tối.'))
FROM d_leases l JOIN d_houses h ON h.house_id=l.house_id WHERE l.slot IN (1,3);
CREATE TEMPORARY TABLE d_bills (
    contract_id BIGINT, period_start DATE, age_months INT, people INT, state VARCHAR(16),
    kwh INT, water INT, kwh_start INT, water_start INT, invoice_id BIGINT, PRIMARY KEY(contract_id,period_start)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_bills(contract_id,period_start,age_months,people,state,kwh,water,kwh_start,water_start)
SELECT b.*, 310+b.people*53+SUM(kwh) OVER w-kwh, 53+b.people*7+SUM(water) OVER w-water
FROM (
    SELECT l.contract_id,DATE(@d_month) - INTERVAL a.m MONTH AS period_start,a.m AS age_months,
        t.people,CASE WHEN a.m=1 AND l.slot=3 THEN 'OVERDUE' WHEN a.m>0 THEN 'PAID'
            WHEN l.slot=2 THEN 'DRAFT' ELSE 'UNPAID' END AS state,
        25+22*t.people+MOD(p.n*7+a.m*13,39) AS kwh,2*t.people+MOD(p.n+a.m,4)+1 AS water
    FROM d_leases l JOIN d_people p ON p.user_id=l.rep
    JOIN (SELECT contract_id,COUNT(*) people FROM room_tenants WHERE status='ACTIVE' GROUP BY contract_id) t
        ON t.contract_id=l.contract_id
    CROSS JOIN (SELECT 0 m UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3) a
    WHERE l.slot<5 AND DATE(@d_month) - INTERVAL a.m MONTH >= l.starts AND (l.slot<>4 OR a.m>0)
) b
WINDOW w AS (PARTITION BY b.contract_id ORDER BY b.period_start);
INSERT INTO invoices(contract_id,room_id,contract_revision_id,payer_room_tenant_id,payer_snapshot,billing_period,
    due_date,occupant_count_at_billing,created_by_id,created_at)
SELECT l.contract_id,l.room_id,l.rev_id,t.id,JSON_OBJECT('fullName',t.full_name,'tenantId',t.tenant_id,'roomTenantId',t.id),
    b.period_start,IF(b.age_months=0,@d_end,b.period_start + INTERVAL 10 DAY),
    b.people,l.owner_id,IF(b.age_months=0,TIMESTAMP(@d_now),b.period_start + INTERVAL 1 DAY)
FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id JOIN room_tenants t ON t.id=l.member_id
ORDER BY b.period_start,l.ref;
UPDATE d_bills b JOIN invoices i ON i.contract_id=b.contract_id AND i.billing_period=b.period_start SET b.invoice_id=i.id;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT b.invoice_id,l.room_id,0,'RENT','Tiền thuê tháng','tháng',1,l.rent,l.rent
FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,room_service_id,name_snapshot,unit_snapshot,
    calculation_method_snapshot,previous_reading,current_reading,quantity,unit_price_snapshot,amount)
SELECT invoice_id,room_id,pos,'SERVICE',service_id,service_name,unit,method,first_reading,first_reading+qty,qty,price,qty*price
FROM (
    SELECT b.invoice_id,l.room_id,s.*,
        CASE s.unit WHEN 'kWh' THEN b.kwh_start WHEN 'm³' THEN b.water_start END AS first_reading,
        CASE s.method WHEN 'PER_ROOM' THEN 1 WHEN 'PER_PERSON' THEN b.people
            WHEN 'METERED' THEN IF(s.unit='kWh',b.kwh,b.water) END AS qty
    FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id JOIN contract_revisions v ON v.id=l.rev_id
    JOIN JSON_TABLE(v.service_terms_snapshot,'$[*]' COLUMNS(
        pos FOR ORDINALITY,service_id BIGINT PATH '$.roomServiceId',service_name VARCHAR(100) PATH '$.name',
        unit VARCHAR(30) PATH '$.unit',method VARCHAR(40) PATH '$.calculationMethod',price DECIMAL(15,2) PATH '$.unitPrice'
    )) s ON TRUE
) prices;
INSERT INTO invoice_items(invoice_id,room_id,position,item_type,name_snapshot,unit_snapshot,quantity,unit_price_snapshot,amount)
SELECT b.invoice_id,l.room_id,5,IF(l.slot=1,'DISCOUNT','OTHER'),
    IF(l.slot=1,'Hỗ trợ chi phí trong ngày bảo trì bơm nước','Cấp thêm thẻ cổng theo yêu cầu'),
    'lần',1,IF(l.slot=1,80000,50000),IF(l.slot=1,80000,50000)
FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id WHERE b.age_months=0 AND l.slot IN (1,2);
UPDATE invoices i JOIN d_bills b ON b.invoice_id=i.id SET i.status='UNPAID' WHERE b.state<>'DRAFT';
UPDATE invoices i JOIN d_bills b ON b.invoice_id=i.id
SET i.status='PAID',i.paid_by_id=i.created_by_id,i.paid_at=b.period_start + INTERVAL (4+MOD(b.kwh,6)) DAY WHERE b.state='PAID';
UPDATE invoices i JOIN d_bills b ON b.invoice_id=i.id SET i.status='OVERDUE' WHERE b.state='OVERDUE';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.rep,'INVOICE_ISSUED',CONCAT('Hóa đơn phòng ',l.num,' tháng ',DATE_FORMAT(b.period_start,'%m/%Y')),
    CONCAT('Tổng cộng ',CAST(t.total_amount AS UNSIGNED),' đồng. Vui lòng kiểm tra chỉ số điện, nước trước khi thanh toán.'),
    'INVOICE',b.invoice_id,CONCAT('dec30:bill:',l.ref)
FROM d_bills b JOIN d_leases l ON l.contract_id=b.contract_id JOIN invoice_totals t ON t.invoice_id=b.invoice_id WHERE b.state='UNPAID';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.owner_id,'CONTRACT_CHANGE_REQUESTED',CONCAT('Gia hạn ',l.ref),r.message,
    'CONTRACT_CHANGE_REQUEST',r.id,CONCAT('dec30:renew:',l.ref)
FROM d_leases l JOIN contract_change_requests r ON r.contract_id=l.contract_id;

-- Ba trạng thái biên tập và kiểm duyệt. Ảnh minh họa lấy từ các tin cùng nhà.
SET @d_room=(SELECT id FROM rooms WHERE house_id=@d_ml AND room_number='506');
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status)
SELECT @d_owner,@d_ml,@d_room,'Phòng hướng sân sau tại Mộc Lan','Phù hợp với người làm việc tại nhà. Có thể hẹn xem vào buổi sáng để kiểm tra hướng nắng. Ảnh minh họa.','PENDING_REVIEW';
SET @d_room=(SELECT id FROM rooms WHERE house_id=@d_ml AND room_number='507');
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,reviewed_at,reviewed_by_id,rejection_reason)
SELECT @d_owner,@d_ml,@d_room,'Phòng gần cầu thang trên đường Nguyễn Gia Trí','Thuận tiện đi học ở Bình Thạnh, có thể hẹn xem sau giờ làm. Ảnh minh họa.','REJECTED',@d_now,@d_admin,'Cần bổ sung ảnh chụp thực tế lối đi vào phòng.';
SET @d_rejected=LAST_INSERT_ID();
SET @d_room=(SELECT id FROM rooms WHERE house_id=@d_ml AND room_number='508');
INSERT INTO posts(landlord_id,house_id,room_id,title,content,status,reviewed_at,reviewed_by_id,published_at,hidden_by_id,hidden_at,hidden_reason,created_at)
SELECT @d_owner,@d_ml,@d_room,'Phòng yên tĩnh gần khu đại học','Nằm cuối dãy, ít người đi ngang. Vui lòng hẹn trước để xem phòng. Ảnh minh họa.',
 'HIDDEN',@d_now-INTERVAL 3 DAY,@d_admin,@d_now-INTERVAL 3 DAY,@d_owner,@d_now,'Đang thay rèm và đèn.',@d_now-INTERVAL 4 DAY;
INSERT INTO moderation_actions(actor_user_id,target_post_id,action,reason,before_snapshot,after_snapshot,occurred_at)
VALUES (@d_admin,@d_rejected,'POST_REJECT','Cần bổ sung ảnh chụp thực tế lối đi vào phòng.',JSON_OBJECT('status','PENDING_REVIEW'),JSON_OBJECT('status','REJECTED'),@d_now);
INSERT INTO post_images(post_id,external_url,position)
SELECT p.id,i.external_url,i.position FROM rooms r JOIN posts p ON p.room_id=r.id
JOIN rooms src ON src.house_id=@d_ml AND src.room_number=CASE r.room_number WHEN '506' THEN '301' WHEN '507' THEN '302' ELSE '303' END
JOIN posts orig ON orig.room_id=src.id AND orig.status='APPROVED'
JOIN post_images i ON i.post_id=orig.id AND i.external_url IS NOT NULL AND i.position<3
WHERE r.house_id=@d_ml AND r.room_number IN ('506','507','508');
INSERT INTO post_amenities(post_id,amenity)
SELECT p.id,CASE r.room_number WHEN '506' THEN 'Ban công' WHEN '507' THEN 'Bếp' ELSE 'Chỗ để xe' END
FROM rooms r JOIN posts p ON p.room_id=r.id WHERE r.house_id=@d_ml AND r.room_number IN ('506','507','508');

-- Lịch xem ở bốn nhà, 2–4 khung giờ mỗi ngày.
CREATE TEMPORARY TABLE d_visits (
 slot INT PRIMARY KEY,num CHAR(3),days_before INT,local_hour INT,state VARCHAR(16),
 need VARCHAR(350),question VARCHAR(250),reply VARCHAR(250),notes VARCHAR(180)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
INSERT INTO d_visits VALUES
 (138,'301',6,14,'SCHEDULED','Mình vẽ minh họa ở nhà, cần ban công có ánh sáng và chỗ kê bàn vẽ cạnh cửa kính.',
 'Mình có thể mang theo thước đo khoảng trống cạnh ban công không ạ?','Được em, anh đã hẹn em ở cổng.','Đo góc đặt bàn vẽ sát ban công.'),
 (139,'302',6,18,'PENDING','Tôi tìm phòng có bếp riêng ở Tân Hương, thuận tiện nấu ăn sau khi tan ca.',
 'Em muốn xem bếp và nơi đặt nồi chiên sau ca làm.','Em gửi giúp anh giờ tan ca để anh xếp lịch nhé.','Kiểm tra ổ cắm và thông gió khu bếp.'),
 (140,'303',5,14,'SCHEDULED','Nhóm sinh viên kiến trúc muốn ở gần Trần Thái Tông, ngủ trên gác và đặt bàn làm mô hình phía dưới.',
 'Cả nhóm em đến đo chỗ đặt bàn làm mô hình được chứ ạ?','Được nhé, tôi đã dành nửa giờ để các bạn cùng xem.','Nhóm sinh viên xem chiều cao gác và lối chuyển bàn.'),
 (141,'304',5,16,'PENDING','Tôi trực đêm tại khách sạn ở Hải Châu, muốn phòng đơn cuối hành lang ít tiếng động.',
 'Tôi ngủ ban ngày nên muốn nghe thử tiếng ồn khi mọi người đi làm về.','Anh chọn một khung giờ chiều để tôi thu xếp mở cửa nhé.','Kiểm tra tiếng ồn ở phòng cuối dãy.'),
 (142,'301',4,13,'PENDING','Mình cần nơi chụp sản phẩm ở Bình Thạnh, ưu tiên phòng sáng tự nhiên, có ban công thoáng.',
 'Mình muốn xem hướng nắng đầu giờ chiều ở ban công.','Bạn gửi đề nghị, tôi sẽ kiểm tra lịch bàn giao chìa khóa.','Xem ánh sáng và chỗ dựng phông chụp.'),
 (143,'302',4,17,'SCHEDULED','Tìm chỗ ở Cầu Giấy có bếp tách khu ngủ để chuẩn bị cơm mang đi làm.',
 'Tôi đi từ kho về, có thể xem sau giờ làm được không?','Tôi đã ghi lịch. Chị tới cổng gọi tôi mở cửa nhé.','Xem bếp và đường ra chợ gần nhà.'),
 (144,'303',3,15,'SCHEDULED','Ba bạn cơ khí ở ghép, cần gác lửng và chỗ để xe gần Tân Hương.',
 'Bọn em muốn xem lối để xe và khoảng trống dưới gác.','Đã chốt giờ. Các em đến cùng nhau để xem cách bố trí nhé.','Kiểm tra khoảng trống dưới gác lửng.'),
 (145,'301',3,17,'PENDING','Tìm phòng có ban công trên đường Hải Phòng, đủ sáng để họp trực tuyến.',
 'Em làm ở nhà, muốn đo khoảng cách từ bàn đến cửa.','Bạn gửi khung giờ để tôi xếp người dẫn lên nhé.','Xem hướng đặt màn hình để tránh chói.'),
 (146,'304',2,14,'SCHEDULED','Mình tìm phòng đơn ở cuối hành lang gần Nguyễn Gia Trí để ngủ bù sau khi trực.',
 'Tôi muốn hỏi về giờ mở cửa vì thường về muộn.','Tôi sẽ hướng dẫn cách ra vào khi anh đến xem theo lịch.','Xem lối ra vào khi đổi ca.'),
 (147,'301',2,18,'PENDING','Tôi cần góc đặt giá vẽ sát cửa kính và ban công đón nắng ở Tân Phú.',
 'Tôi muốn ghé sau buổi dạy để đo chỗ kê giá vẽ.','Cô gửi giờ dự kiến, tôi kiểm tra trước khi xác nhận nhé.','Đo chiều rộng ban công.'),
 (148,'303',1,15,'PENDING','Nhóm mình cần phòng có gác để học và soạn giáo án bên dưới ở Cầu Giấy.',
 'Mình có thể xem cùng một bạn thực tập không?','Được, hai bạn gửi giờ trống để tôi sắp xếp nhé.','Hai bạn cùng xem chỗ đặt bàn học.'),
 (149,'302',1,17,'SCHEDULED','Ưu tiên bếp tách biệt chỗ ngủ và thuận đường ra chợ ở Hải Châu.',
 'Tôi cần xem lối đi từ bãi xe lên bếp.','Hẹn anh tại cổng theo giờ đã chọn, tôi dẫn anh lên.','Xem lối đi và chỗ chuẩn bị bữa sáng.'),
 (150,'301',0,16,'PENDING','Tìm phòng có nắng sáng trên đường Nguyễn Gia Trí. Muốn đặt bàn thiết kế gần cửa kính hướng ban công.',
 'Em vừa đo lại bàn, dài 1,4 m. Em muốn ghé đo khoảng trống sát cửa kính.','Em gửi lịch chiều giúp anh. Anh sẽ mang theo thước dây.','Đo vị trí bàn thiết kế dài 1,4 m.'),
 (151,'303',0,18,'SCHEDULED','Nhóm sinh viên Bình Thạnh cần phòng ở ghép có gác lửng cho ba người, kê bàn làm đồ án bên dưới.',
 'Nhóm em có ba bạn. Bọn em muốn xem chỗ ngủ và chỗ để máy tính.','Anh đã xác nhận lịch, cả nhóm gặp anh dưới cổng nhé.','Ba sinh viên xem gác và chỗ đặt máy tính.'),
 (152,'302',0,19,'PENDING','Sau khi rời ký túc xá mình muốn có bếp riêng, ưu tiên quanh Tân Hương để tiện đi làm.',
 'Tôi muốn xem khu bếp sau khi tan sở.','Chị chọn giờ tối phù hợp rồi gửi đề nghị nhé.','Kiểm tra lối chuyển đồ từ ký túc xá.'),
 (153,'304',0,20,'SCHEDULED','Tôi muốn ở một mình gần Trần Thái Tông, cần phòng cuối dãy yên tĩnh vì trực luân phiên.',
 'Tôi trực tới tối, muốn kiểm tra lối đi khi về muộn.','Lịch tối đã xác nhận. Tôi sẽ đón anh ở sảnh.','Xem lối vào buổi tối và độ yên tĩnh.');
CREATE TEMPORARY TABLE d_chats (
 tenant_id BIGINT PRIMARY KEY,owner_id BIGINT,house_id BIGINT,room_id BIGINT,post_id BIGINT,
 slot INT UNIQUE,starts DATETIME,opened DATETIME(6) UNIQUE,chat_id BIGINT,visit_id BIGINT,proposal_id BIGINT
);
INSERT INTO d_chats(tenant_id,owner_id,house_id,room_id,post_id,slot,starts)
SELECT p.user_id,h.owner_id,h.house_id,r.id,a.id,p.n,
 TIMESTAMP(@d_end)-INTERVAL v.days_before DAY+INTERVAL (v.local_hour-7) HOUR
FROM d_people p JOIN d_houses h ON h.code=p.house_code JOIN d_visits v ON v.slot=p.n
JOIN rooms r ON r.house_id=h.house_id AND r.room_number=v.num
JOIN posts a ON a.room_id=r.id AND a.landlord_id=h.owner_id AND a.status='APPROVED' AND a.availability_status='OPEN'
WHERE r.status='AVAILABLE' AND (a.availability_expires_at IS NULL OR a.availability_expires_at>TIMESTAMP(@d_end)+INTERVAL 15 HOUR)
 AND EXISTS (SELECT 1 FROM v_effective_house_verifications ev WHERE ev.house_id=h.house_id);
INSERT INTO d_guard SELECT 'open_listings',COUNT(*)=16 FROM d_chats;
INSERT INTO d_guard SELECT 'no_overlap',COUNT(*)=0 FROM d_chats x JOIN room_viewing_requests a
 ON (a.created_by_id=x.owner_id OR a.room_id=x.room_id OR a.tenant_id=x.tenant_id)
 AND a.status='SCHEDULED' AND a.starts_at<x.starts+INTERVAL 30 MINUTE AND a.ends_at>x.starts;
UPDATE d_chats SET opened=LEAST(TIMESTAMP(@d_now)-INTERVAL (175-slot) HOUR,starts-INTERVAL 1 DAY);
-- Khi nạp lại giữa tuần, không để đề nghị chờ xử lý ở giờ đã qua.
UPDATE d_visits v JOIN d_chats x ON x.slot=v.slot SET v.state=IF(x.starts+INTERVAL 30 MINUTE<=@d_now,'COMPLETED','SCHEDULED'),
 v.reply='Tôi xác nhận lịch. Hẹn gặp bạn tại cổng nhà trọ.'
WHERE x.starts<=@d_now+INTERVAL 1 MINUTE;
INSERT INTO room_search_profiles(tenant_id,details)
SELECT x.tenant_id,JSON_OBJECT('title',CASE v.num WHEN '301' THEN 'Phòng có ban công' WHEN '302' THEN 'Phòng có bếp riêng'
 WHEN '303' THEN 'Phòng ở ghép có gác lửng' ELSE 'Phòng đơn yên tĩnh' END,
 'address',SUBSTRING(SUBSTRING_INDEX(h.address,',',1),LOCATE(' ',h.address)+1),'areaLabel',h.area_label,'provinceCode',h.province,
 'minArea',IF(v.num='304',20,22),'maxRent',h.base_price+600000,'minCapacity',CASE v.num WHEN '304' THEN 1 WHEN '303' THEN 3 ELSE 2 END,
 'amenities',JSON_ARRAY('Wifi','WC riêng'),'description',v.need)
FROM d_chats x JOIN d_houses h ON h.house_id=x.house_id JOIN d_visits v ON v.slot=x.slot;
INSERT INTO room_saved_searches(tenant_id,details)
SELECT x.tenant_id,JSON_OBJECT('q',h.area_label,'minArea',20,'maxRent',h.base_price+600000,'provinceCode',h.province,'amenities','Wifi')
FROM d_chats x JOIN d_houses h ON h.house_id=x.house_id;
INSERT INTO favorite_posts(user_id,post_id,created_at) SELECT tenant_id,post_id,opened-INTERVAL 15 MINUTE FROM d_chats;
INSERT INTO conversations(type,room_id,post_id,created_at)
SELECT 'ROOM_INQUIRY',room_id,post_id,opened FROM d_chats;
UPDATE d_chats x JOIN conversations c ON c.post_id=x.post_id AND c.created_at=x.opened SET x.chat_id=c.id;
INSERT INTO api_room_inquiries(post_id,tenant_id,landlord_id,conversation_id)
SELECT post_id,tenant_id,owner_id,chat_id FROM d_chats;
INSERT INTO conversation_participants(conversation_id,user_id,joined_at,last_read_at)
SELECT chat_id,tenant_id,opened,@d_now FROM d_chats;
INSERT INTO conversation_participants(conversation_id,user_id,joined_at,last_read_at)
SELECT chat_id,owner_id,opened,@d_now FROM d_chats;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT x.chat_id,x.tenant_id,UUID(),CONCAT('Phòng ',v.num,' tại ',h.name,': ',v.question),
    x.opened
FROM d_chats x JOIN d_visits v ON v.slot=x.slot JOIN d_houses h ON h.house_id=x.house_id;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT x.chat_id,x.owner_id,UUID(),v.reply,x.opened + INTERVAL IF(v.state='PENDING',12,25) MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot;
UPDATE conversations c JOIN d_chats x ON x.chat_id=c.id JOIN chat_messages m ON m.conversation_id=c.id AND m.sender_id=x.owner_id
SET c.last_message_id=m.id,c.last_message_at=m.sent_at;
INSERT INTO api_conversation_read_cursors(conversation_id,user_id,last_message_id)
SELECT x.chat_id,m.sender_id,m.id FROM d_chats x JOIN chat_messages m ON m.conversation_id=x.chat_id;
INSERT INTO room_viewing_proposals(room_id,house_id,conversation_id,tenant_id,landlord_id,client_request_key,starts_at,ends_at,notes,created_at)
SELECT x.room_id,x.house_id,x.chat_id,x.tenant_id,x.owner_id,UUID(),x.starts,x.starts + INTERVAL 30 MINUTE,v.notes,x.opened + INTERVAL 15 MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot WHERE x.starts>@d_now+INTERVAL 1 MINUTE;
UPDATE d_chats x JOIN room_viewing_proposals p ON p.conversation_id=x.chat_id SET x.proposal_id=p.id;
INSERT INTO room_viewing_requests(room_id,house_id,conversation_id,tenant_id,created_by_id,starts_at,ends_at,notes,status,
    attendance_confirmed_by_id,attendance_confirmed_at,rental_decision,rental_decided_by_id,rental_decided_at,
    cancelled_at,cancelled_by_id,cancellation_reason,created_at)
SELECT x.room_id,x.house_id,x.chat_id,x.tenant_id,x.owner_id,x.starts,x.starts + INTERVAL 30 MINUTE,v.notes,v.state,
    IF(v.state='COMPLETED',x.owner_id,NULL),IF(v.state='COMPLETED',x.starts + INTERVAL 30 MINUTE,NULL),'WAITING',
    NULL,NULL,NULL,NULL,NULL,
    x.opened + INTERVAL 20 MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot WHERE v.state<>'PENDING';
UPDATE d_chats x JOIN room_viewing_requests r ON r.conversation_id=x.chat_id SET x.visit_id=r.id;
UPDATE room_viewing_proposals p JOIN d_chats x ON x.proposal_id=p.id
SET p.status='ACCEPTED',p.reviewed_by_id=x.owner_id,p.reviewed_at=x.opened + INTERVAL 20 MINUTE,p.scheduled_viewing_id=x.visit_id
WHERE x.visit_id IS NOT NULL;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key,created_at)
SELECT x.owner_id,'VIEWING_REQUESTED',CONCAT('Đề nghị xem ',h.name,' · ',v.num),v.notes,
    'ROOM_VIEWING_PROPOSAL',x.proposal_id,CONCAT('dec30:visit:',h.code,':',x.slot),x.opened+INTERVAL 15 MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot JOIN d_houses h ON h.house_id=x.house_id WHERE v.state='PENDING';
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key,created_at)
SELECT x.tenant_id,'VIEWING_SCHEDULED',CONCAT('Đã hẹn xem ',h.name,' · ',v.num),v.reply,
    'ROOM_VIEWING',x.visit_id,CONCAT('dec30:book:',h.code,':',x.slot),x.opened+INTERVAL 25 MINUTE
FROM d_chats x JOIN d_visits v ON v.slot=x.slot JOIN d_houses h ON h.house_id=x.house_id WHERE v.state='SCHEDULED';

-- Nhu cầu chia tiền thuê tính theo đầu người. 503 đã có người đại diện, còn một chỗ.
INSERT INTO roommate_profiles(tenant_id,housing_status,current_room_tenant_id,available_from,budget_min,budget_max,
 preferred_location,preferred_area_code,preferred_gender,active,created_at)
SELECT p.user_id,IF(p.n=132,'IN_SYSTEM','NO_ACCOMMODATION'),l.member_id,@d_end,
 IF(p.n IN (132,137),1600000,FLOOR(h.base_price/IF(v.num='303',3,2))-150000),
 IF(p.n IN (132,137),2100000,FLOOR(h.base_price/IF(v.num='303',3,2))+450000),
 CONCAT(h.area_label,', ',SUBSTRING_INDEX(h.address,', ',-1)),h.ward,p.gender,1,@d_now-INTERVAL 12 DAY
FROM d_people p JOIN d_houses h ON h.code=p.house_code LEFT JOIN d_leases l ON l.rep=p.user_id
LEFT JOIN d_visits v ON v.slot=p.n WHERE p.n IN (132,137) OR v.num IN ('301','302','303');
INSERT INTO profile_lifestyles(profile_id,criterion_id,self_value,preferred_value,is_mandatory,importance)
SELECT r.id,c.id,CAST(CASE c.code
    WHEN 'SLEEP_SCHEDULE' THEN CASE WHEN p.n IN (132,137,139,143,149,152) THEN '"Ngủ sớm"' WHEN p.n IN (140,141,146,151,153) THEN '"Ngủ muộn"' ELSE '"Linh hoạt"' END
    WHEN 'SMOKING' THEN '"Không hút"' WHEN 'CLEANLINESS' THEN IF(p.n IN (137,143,149,152),'5','4')
    WHEN 'NOISE_LEVEL' THEN IF(p.n IN (132,137,138,142,145,150),'2','3')
    WHEN 'GUESTS' THEN IF(p.n IN (140,144,148,151),'"Thỉnh thoảng"','"Hiếm khi"')
    WHEN 'PETS' THEN 'false' END AS JSON),
    CAST(CASE c.code WHEN 'SLEEP_SCHEDULE' THEN '"Linh hoạt"' WHEN 'SMOKING' THEN '"Không hút"'
        WHEN 'CLEANLINESS' THEN '4' WHEN 'NOISE_LEVEL' THEN '2' WHEN 'GUESTS' THEN '"Thỉnh thoảng"'
        WHEN 'PETS' THEN 'false' END AS JSON),
    c.code='SMOKING',IF(c.code IN ('SMOKING','CLEANLINESS'),5,3)
FROM d_people p JOIN roommate_profiles r ON r.tenant_id=p.user_id
JOIN lifestyle_criteria c ON c.code IN ('SLEEP_SCHEDULE','SMOKING','CLEANLINESS','NOISE_LEVEL','GUESTS','PETS');
INSERT INTO roommate_requests(sender_id,receiver_id,scenario,target_contract_id,status,message,created_at,responded_at)
SELECT p.user_id,u.id,IF(p.n=132,'JOIN_SYSTEM_ROOM','SEARCH_TOGETHER'),l.contract_id,
 IF(p.n IN (132,138),'ACCEPTED','PENDING'),
 CASE p.n WHEN 132 THEN 'Phòng 503 còn chỗ, mình đã có hai bàn đọc sách. Bạn qua xem để thống nhất cách chia tiền thuê nhé?'
 WHEN 138 THEN 'Bạn chụp ảnh còn mình vẽ minh họa, cùng thuê phòng có ban công và chia lịch làm việc nhé?'
 WHEN 140 THEN 'Mình đang tìm người thuê chung gần Trần Thái Tông. Bạn muốn xem phòng có gác cùng mình không?'
 ELSE 'Mình muốn chia đôi tiền thuê ở Bình Thạnh. Bạn có muốn ghé xem ban công và bàn làm việc cùng mình không?' END,
 @d_now-INTERVAL 8 DAY,IF(p.n IN (132,138),@d_now-INTERVAL 7 DAY,NULL)
FROM d_people p LEFT JOIN d_leases l ON l.rep=p.user_id
JOIN users u ON u.email=CONCAT('tenant',CASE p.n WHEN 132 THEN 137 WHEN 138 THEN 142 WHEN 140 THEN 148 WHEN 150 THEN 60 END,'@troday.example')
WHERE p.n IN (132,138,140,150);
INSERT INTO conversations(type,roommate_request_id,created_at)
SELECT 'ROOMMATE',r.id,r.responded_at FROM roommate_requests r JOIN d_people p ON p.user_id=r.sender_id WHERE r.status='ACCEPTED';
INSERT INTO conversation_participants(conversation_id,user_id,joined_at)
SELECT c.id,u.id,c.created_at FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id
JOIN d_people p ON p.user_id=r.sender_id JOIN users u ON u.id IN (r.sender_id,r.receiver_id);
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,content,sent_at)
SELECT c.id,r.receiver_id,UUID(),
    IF(p.n=132,'Mình đã xem phòng, thống nhất chia tiền thuê và dọn bếp luân phiên. Bạn gửi yêu cầu cho chủ nhà nhé.',
       'Chúng mình cùng xem giờ nắng ở ban công nhé. Mình mang thước đo chỗ đặt bàn.'),
    @d_now - INTERVAL 4 DAY
FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN d_people p ON p.user_id=r.sender_id;
INSERT INTO chat_messages(conversation_id,sender_id,client_message_key,message_type,shared_post_id,sent_at)
SELECT c.id,r.sender_id,UUID(),'POST_SHARE',f.post_id,@d_now - INTERVAL 3 DAY
FROM conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN d_people p ON p.user_id=r.sender_id
JOIN d_chats f ON f.tenant_id=p.user_id WHERE p.n=138;
UPDATE conversations c JOIN roommate_requests r ON r.id=c.roommate_request_id JOIN d_people p ON p.user_id=r.sender_id
JOIN chat_messages m ON m.conversation_id=c.id AND m.message_type=IF(p.n=132,'TEXT','POST_SHARE')
SET c.last_message_id=m.id,c.last_message_at=m.sent_at;
INSERT INTO occupant_join_requests(contract_id,source_roommate_request_id,applicant_id,requested_by_id,representative_room_tenant_id,
    planned_move_in_date,status,representative_consented_by_id,representative_consented_at,applicant_consented_by_id,applicant_consented_at,message,created_at)
SELECT l.contract_id,r.id,r.receiver_id,r.sender_id,l.member_id,@d_end,'PENDING_LANDLORD',
    r.sender_id,@d_now - INTERVAL 3 DAY,r.receiver_id,@d_now - INTERVAL 1 DAY,
    CONCAT('Xin thêm ',u.full_name,' vào phòng 503. Hai bên đã gặp trực tiếp và thống nhất chia đôi tiền thuê.'),@d_now - INTERVAL 3 DAY
FROM d_leases l JOIN roommate_requests r ON r.target_contract_id=l.contract_id JOIN users u ON u.id=r.receiver_id;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT l.owner_id,'OCCUPANT_JOIN_REQUESTED',CONCAT('Thêm thành viên vào ',l.ref),j.message,
    'OCCUPANT_JOIN_REQUEST',j.id,CONCAT('dec30:join:',l.ref)
FROM d_leases l JOIN occupant_join_requests j ON j.contract_id=l.contract_id;
INSERT INTO notifications(user_id,type,title,content,resource_type,resource_id,event_key)
SELECT r.receiver_id,'ROOMMATE_REQUESTED',CONCAT(p.full_name,' muốn tìm phòng cùng bạn'),r.message,
    'ROOMMATE_REQUEST',r.id,CONCAT('dec30:pair:',p.n)
FROM roommate_requests r JOIN d_people p ON p.user_id=r.sender_id WHERE r.status='PENDING';
INSERT INTO reports(reporter_id,reported_post_id,type,reason,status)
SELECT tenant_id,post_id,'VIOLATION','Ảnh minh họa chưa cho thấy rõ lan can. Nhờ kiểm tra lại ảnh thực tế với chủ trọ trước khi tôi đến xem.','PENDING'
FROM d_chats WHERE slot=150;

INSERT INTO d_guard SELECT 'lease_snapshots',COUNT(*)=5 AND MIN(JSON_LENGTH(v.service_terms_snapshot))=4
 FROM d_leases l JOIN contract_revisions v ON v.id=l.rev_id;
INSERT INTO d_guard SELECT 'invoice_totals',COUNT(*)=15 AND MIN(t.total_amount)>0
 FROM d_bills b JOIN invoice_totals t ON t.invoice_id=b.invoice_id;
INSERT INTO d_guard SELECT 'appointments',COUNT(*)=16 AND COUNT(DISTINCT DATE(x.starts+INTERVAL 7 HOUR))=7
 FROM d_chats x LEFT JOIN room_viewing_proposals p ON p.id=x.proposal_id
 WHERE (x.proposal_id IS NULL AND x.visit_id IS NOT NULL AND x.starts<=@d_now+INTERVAL 1 MINUTE)
    OR (p.status='ACCEPTED' AND p.scheduled_viewing_id=x.visit_id) OR (p.status='PENDING' AND x.visit_id IS NULL);
INSERT INTO d_guard SELECT 'roommate_connections',COUNT(*)=4 FROM d_people p JOIN roommate_requests r ON r.sender_id=p.user_id;
INSERT INTO d_guard SELECT 'join_503',COUNT(*)=1 FROM d_leases l JOIN occupant_join_requests j ON j.contract_id=l.contract_id WHERE l.num='503';
DROP TEMPORARY TABLE d_chats,d_visits,d_bills,d_leases,d_people,d_houses,d_guard;
SET SESSION sql_safe_updates=@d_safe;
-- END DEMO DEC30
COMMIT;
SET time_zone=@d_old_zone;
