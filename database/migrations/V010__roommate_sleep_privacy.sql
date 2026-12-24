-- Thêm lựa chọn mới. Không suy diễn giờ ngủ từ nhóm giờ giấc cũ.
SET NAMES utf8mb4;
INSERT INTO lifestyle_criteria (code, name, category, value_type, allowed_values) VALUES
 ('SLEEP_TIME', 'Giờ ngủ thường ngày', 'Nếp sinh hoạt', 'TIME', NULL),
 ('PRIVACY', 'Cần không gian riêng', 'Quy tắc ở chung', 'BOOLEAN', NULL)
ON DUPLICATE KEY UPDATE id = id;
