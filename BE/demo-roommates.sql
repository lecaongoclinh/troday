-- Demo o ghep, MySQL 8. Phu hop danh muc hien tai cua database local.
-- Mat khau chung: DemoTroday123! Khong xoa/sua tai khoan da ton tai.
-- Chay lai se bo qua email da co. Khong dung mysql --force.
SET NAMES utf8mb4;
START TRANSACTION;
CREATE TEMPORARY TABLE demo_roommate_checks (total INT CHECK (total = 7));
INSERT INTO demo_roommate_checks
SELECT COUNT(*) FROM lifestyle_criteria WHERE active = TRUE AND
 ((code='SLEEP_TIME' AND value_type='TIME')
 OR (code='LIFESTYLE' AND value_type='CATEGORY')
 OR (code IN ('CLEANLINESS','QUIETNESS','GUEST_FREQUENCY') AND value_type='NUMBER')
 OR (code IN ('SMOKING','PETS') AND value_type='BOOLEAN'));

CREATE TEMPORARY TABLE demo_roommate_input (
 email VARCHAR(150) PRIMARY KEY, full_name VARCHAR(150), gender VARCHAR(30),
 location VARCHAR(500), budget_min DECIMAL(15,2), budget_max DECIMAL(15,2),
 day_offset INT, active BOOLEAN, habits JSON, bio VARCHAR(1000)
);
INSERT INTO demo_roommate_input VALUES
 ('demo.an@troday.example','Demo Nguyễn Minh An','MALE','Cầu Giấy, Hà Nội',2000000,3500000,7,TRUE,
  JSON_OBJECT('SLEEP_SCHEDULE','Ngủ sớm','SMOKING','Không hút','CLEANLINESS',5,'NOISE_LEVEL',1,'GUESTS','Hiếm khi','PETS',JSON_EXTRACT('false','$')),
  'Hồ sơ chính: ngủ sớm, không hút thuốc, gọn gàng và thích yên tĩnh.'),
 ('demo.binh@troday.example','Demo Trần Gia Bình','MALE','Cầu Giấy, Hà Nội',2000000,3500000,7,TRUE,
  JSON_OBJECT('SLEEP_SCHEDULE','Ngủ sớm','SMOKING','Không hút','CLEANLINESS',5,'NOISE_LEVEL',1,'GUESTS','Hiếm khi','PETS',JSON_EXTRACT('false','$')),
  'Thói quen giống An, cùng khu vực, ngân sách và ngày chuyển vào.'),
 ('demo.chi@troday.example','Demo Lê Phương Chi','FEMALE','Cầu Giấy, Hà Nội',2000000,3500000,7,TRUE,
  JSON_OBJECT('SLEEP_SCHEDULE','Ngủ sớm','SMOKING','Không hút','CLEANLINESS',4,'NOISE_LEVEL',2,'GUESTS','Thỉnh thoảng','PETS',JSON_EXTRACT('false','$')),
  'Khá giống An nhưng thích có bạn ghé thăm và sinh hoạt thoải mái hơn.'),
 ('demo.dung@troday.example','Demo Phạm Quốc Dũng','MALE','Cầu Giấy, Hà Nội',2000000,3500000,7,TRUE,
  JSON_OBJECT('SLEEP_SCHEDULE','Ngủ muộn','SMOKING','Thường xuyên','CLEANLINESS',1,'NOISE_LEVEL',5,'GUESTS','Thường xuyên','PETS',JSON_EXTRACT('true','$')),
  'Cùng điều kiện thuê với An nhưng thói quen sinh hoạt khác rõ rệt.'),
 ('demo.ha@troday.example','Demo Vũ Thu Hà','FEMALE','Hải Châu, Đà Nẵng',5000000,7000000,45,TRUE,
  JSON_OBJECT('SLEEP_SCHEDULE','Ngủ sớm','SMOKING','Không hút','CLEANLINESS',5,'NOISE_LEVEL',1,'GUESTS','Hiếm khi','PETS',JSON_EXTRACT('false','$')),
  'Giống thói quen của An nhưng khác thành phố, ngân sách và ngày chuyển vào.'),
 ('demo.linh@troday.example','Demo Đỗ Khánh Linh','FEMALE','Cầu Giấy, Hà Nội',2000000,3500000,7,FALSE,
  JSON_OBJECT('SLEEP_SCHEDULE','Ngủ sớm','SMOKING','Không hút','CLEANLINESS',5,'NOISE_LEVEL',1,'GUESTS','Hiếm khi','PETS',JSON_EXTRACT('false','$')),
  'Hồ sơ đang ẩn để kiểm tra bật/tắt hiển thị trong gợi ý.');

-- Chuyen kich ban sang danh muc dang su dung, khong sua danh muc chung.
UPDATE demo_roommate_input SET habits = JSON_OBJECT(
 'CLEANLINESS',JSON_EXTRACT(habits,'$.CLEANLINESS'),
 'QUIETNESS',6-CAST(JSON_EXTRACT(habits,'$.NOISE_LEVEL') AS UNSIGNED),
 'SLEEP_TIME',CASE WHEN JSON_EXTRACT(habits,'$.CLEANLINESS')=1 THEN '02:00' ELSE '22:00' END,
 'SMOKING',JSON_EXTRACT(CASE WHEN JSON_EXTRACT(habits,'$.CLEANLINESS')=1 THEN 'true' ELSE 'false' END,'$'),
 'PETS',JSON_EXTRACT(habits,'$.PETS'),
 'GUEST_FREQUENCY',CASE WHEN JSON_EXTRACT(habits,'$.CLEANLINESS')=1 THEN 5
                      WHEN JSON_EXTRACT(habits,'$.CLEANLINESS')=4 THEN 3 ELSE 1 END,
 'LIFESTYLE',CASE WHEN JSON_EXTRACT(habits,'$.CLEANLINESS')=1 THEN 'NANG_DONG'
                 WHEN JSON_EXTRACT(habits,'$.CLEANLINESS')=4 THEN 'CAN_BANG' ELSE 'YEN_TINH' END
);

-- Chi tao ho so cho email moi; khong ghi de du lieu demo da chinh sua.
DELETE d FROM demo_roommate_input d JOIN users u ON u.email=d.email;
INSERT INTO users (email,password_hash,full_name,role,status)
SELECT email,SHA2('DemoTroday123!',256),full_name,'TENANT','ACTIVE' FROM demo_roommate_input;
INSERT INTO tenants (id)
SELECT u.id FROM users u JOIN demo_roommate_input d ON d.email=u.email;
INSERT INTO personal_profiles (user_id,gender,occupation,bio)
SELECT u.id,d.gender,'Nhân viên văn phòng',d.bio FROM users u JOIN demo_roommate_input d ON d.email=u.email;
INSERT INTO roommate_profiles
 (tenant_id,housing_status,available_from,budget_min,budget_max,preferred_location,preferred_gender,active)
SELECT u.id,'NO_ACCOMMODATION',DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR)+INTERVAL d.day_offset DAY,
 d.budget_min,d.budget_max,d.location,'ANY',d.active
FROM users u JOIN demo_roommate_input d ON d.email=u.email;
INSERT INTO profile_lifestyles (profile_id,criterion_id,self_value,preferred_value,is_mandatory,importance)
SELECT p.id,c.id,JSON_EXTRACT(d.habits,CONCAT('$.',c.code)),
 JSON_EXTRACT(d.habits,CONCAT('$.',c.code)),FALSE,3
FROM demo_roommate_input d JOIN users u ON u.email=d.email
JOIN roommate_profiles p ON p.tenant_id=u.id
JOIN lifestyle_criteria c ON c.active=TRUE AND JSON_CONTAINS_PATH(d.habits,'one',CONCAT('$.',c.code));
COMMIT;
DROP TEMPORARY TABLE demo_roommate_input;
DROP TEMPORARY TABLE demo_roommate_checks;
SELECT u.email,u.full_name,p.active,p.preferred_location,COUNT(l.id) AS habit_count
FROM users u JOIN roommate_profiles p ON p.tenant_id=u.id
LEFT JOIN profile_lifestyles l ON l.profile_id=p.id
WHERE u.email IN ('demo.an@troday.example','demo.binh@troday.example','demo.chi@troday.example',
 'demo.dung@troday.example','demo.ha@troday.example','demo.linh@troday.example')
GROUP BY u.email,u.full_name,p.active,p.preferred_location;
