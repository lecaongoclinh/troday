-- Danh mục dùng cho hồ sơ ở ghép trên VPS. Không tạo tài khoản hoặc giao dịch mẫu.
-- Giữ nguyên các tiêu chí mà quản trị viên đã cấu hình, kể cả tiêu chí đã tắt.
SET NAMES utf8mb4;
INSERT INTO lifestyle_criteria (code, name, category, value_type, allowed_values) VALUES
 ('SLEEP_SCHEDULE', 'Giờ giấc sinh hoạt', 'Nếp sinh hoạt', 'CATEGORY', JSON_ARRAY('Ngủ sớm','Ngủ muộn','Linh hoạt')),
 ('SMOKING', 'Hút thuốc', 'Quy tắc ở chung', 'CATEGORY', JSON_ARRAY('Không hút','Thỉnh thoảng','Thường xuyên')),
 ('CLEANLINESS', 'Mức độ gọn gàng (1–5)', 'Nếp sinh hoạt', 'NUMBER', NULL),
 ('NOISE_LEVEL', 'Mức độ tiếng ồn (1 yên tĩnh, 5 náo nhiệt)', 'Nếp sinh hoạt', 'NUMBER', NULL),
 ('GUESTS', 'Tần suất có khách ghé', 'Quy tắc ở chung', 'CATEGORY', JSON_ARRAY('Hiếm khi','Thỉnh thoảng','Thường xuyên')),
 ('PETS', 'Nuôi thú cưng', 'Quy tắc ở chung', 'BOOLEAN', NULL),
 ('SLEEP_TIME', 'Giờ ngủ thường ngày', 'Nếp sinh hoạt', 'TIME', NULL),
 ('PRIVACY', 'Cần không gian riêng', 'Quy tắc ở chung', 'BOOLEAN', NULL)
ON DUPLICATE KEY UPDATE id = id;
