-- Kiểm tra chỉ đọc sau khi nạp BE/insert_data.sql. Chọn đúng CSDL trước khi chạy.
-- Trên CSDL mới, cột thuc_te phải khớp voi_mau_moi. CSDL đã sử dụng có thể có thêm dữ liệu.
SET NAMES utf8mb4;
SELECT 'Bảng' AS hang_muc, COUNT(*) AS thuc_te, 49 AS voi_mau_moi
FROM information_schema.tables WHERE table_schema=DATABASE() AND table_type='BASE TABLE'
UNION ALL SELECT 'View',COUNT(*),7 FROM information_schema.views WHERE table_schema=DATABASE()
UNION ALL SELECT 'Trigger',COUNT(*),36 FROM information_schema.triggers WHERE trigger_schema=DATABASE()
UNION ALL SELECT 'Procedure',COUNT(*),35 FROM information_schema.routines WHERE routine_schema=DATABASE() AND routine_type='PROCEDURE'
UNION ALL SELECT 'Khóa ngoại',COUNT(*),148 FROM information_schema.referential_constraints WHERE constraint_schema=DATABASE()
UNION ALL SELECT 'CHECK',COUNT(*),81 FROM information_schema.check_constraints WHERE constraint_schema=DATABASE()
UNION ALL SELECT 'Tài khoản',COUNT(*),56 FROM users
UNION ALL SELECT 'Nhà',COUNT(*),63 FROM rental_houses
UNION ALL SELECT 'Phòng',COUNT(*),70 FROM rooms
UNION ALL SELECT 'Tin',COUNT(*),67 FROM posts
UNION ALL SELECT 'Hồ sơ ở ghép',COUNT(*),40 FROM roommate_profiles
UNION ALL SELECT 'Hợp đồng',COUNT(*),11 FROM contracts
UNION ALL SELECT 'Phiên bản hợp đồng',COUNT(*),12 FROM contract_revisions
UNION ALL SELECT 'Hóa đơn',COUNT(*),15 FROM invoices
UNION ALL SELECT 'Dòng hóa đơn',COUNT(*),77 FROM invoice_items
UNION ALL SELECT 'Tệp mẫu',COUNT(*),92 FROM files WHERE storage_key LIKE 'du-lieu-khoi-tao/%';

-- Mỗi dòng kiểm tra phải có so_loi bằng 0 khi vừa nạp xong.
SELECT 'Hồ sơ mẫu thiếu mã khu vực' AS kiem_tra, COUNT(*) AS so_loi
FROM roommate_profiles p JOIN users u ON u.id=p.tenant_id
WHERE u.email LIKE '%@troday.example' AND COALESCE(p.preferred_area_code,'')=''
UNION ALL
SELECT 'Phiên bản thiếu bảng giá',COUNT(*) FROM contract_revisions
WHERE status NOT IN ('CANCELLED','DRAFT') AND (service_terms_snapshot IS NULL OR JSON_TYPE(service_terms_snapshot)<>'ARRAY')
UNION ALL
SELECT 'Dịch vụ sai phòng hoặc nhà',COUNT(*)
FROM contract_revisions v JOIN contracts c ON c.id=v.contract_id
JOIN JSON_TABLE(v.service_terms_snapshot,'$[*]' COLUMNS(
    room_service BIGINT PATH '$.roomServiceId',house_service BIGINT PATH '$.houseServiceId'
)) s ON TRUE
LEFT JOIN room_services r ON r.id=s.room_service AND r.house_service_id=s.house_service AND r.room_id=c.room_id AND r.house_id=c.house_id
WHERE r.id IS NULL
UNION ALL
SELECT 'Đơn giá hóa đơn khác phiên bản đã ký',COUNT(*)
FROM invoice_items l JOIN invoices i ON i.id=l.invoice_id JOIN contract_revisions v ON v.id=i.contract_revision_id
LEFT JOIN JSON_TABLE(v.service_terms_snapshot,'$[*]' COLUMNS(
    service_id BIGINT PATH '$.roomServiceId',price DECIMAL(15,2) PATH '$.unitPrice'
)) s ON s.service_id=l.room_service_id
WHERE (l.item_type='SERVICE' AND NOT (s.price <=> l.unit_price_snapshot))
   OR (l.item_type='RENT' AND l.unit_price_snapshot<>v.rent_amount)
UNION ALL
SELECT 'Chỉ số không nối tiếp giữa hai kỳ',COUNT(*)
FROM invoices i JOIN invoices prev ON prev.contract_id=i.contract_id AND prev.billing_period=i.billing_period - INTERVAL 1 MONTH
JOIN invoice_items cur ON cur.invoice_id=i.id AND cur.calculation_method_snapshot='METERED'
JOIN invoice_items old_line ON old_line.invoice_id=prev.id AND old_line.room_service_id=cur.room_service_id
WHERE i.status<>'CANCELLED' AND prev.status IN ('PAID','UNPAID','OVERDUE')
  AND cur.previous_reading<>old_line.current_reading
UNION ALL
SELECT 'Phòng vượt sức chứa',COUNT(*) FROM v5_room_capacity_usage
WHERE active_count+planned_count+held_count>max_occupants
UNION ALL
SELECT 'Phòng có người ở nhưng sai trạng thái',COUNT(*)
FROM v5_current_residents t JOIN rooms r ON r.id=t.room_id WHERE r.status<>'OCCUPIED'
UNION ALL
SELECT 'Đại diện hiện tại lệch lịch sử',COUNT(*) FROM contracts c
LEFT JOIN contract_representative_history h ON h.contract_id=c.id AND h.is_current
WHERE c.status IN ('ACTIVE','CONFIRMED','PENDING_CONFIRMATION') AND NOT (c.representative_room_tenant_id <=> h.room_tenant_id);

-- So sánh hóa đơn đã hủy với bản thay thế ở A101 và hai kỳ giá ở A203.
SELECT c.contract_number,i.billing_period,v.revision_number,i.status,t.rent_amount,t.service_amount,
       t.other_amount,t.discount_amount,t.total_amount
FROM contracts c JOIN invoices i ON i.contract_id=c.id
JOIN contract_revisions v ON v.id=i.contract_revision_id JOIN invoice_totals t ON t.invoice_id=i.id
WHERE c.contract_number LIKE 'HD-AN-%' ORDER BY c.contract_number,i.billing_period,i.id;
