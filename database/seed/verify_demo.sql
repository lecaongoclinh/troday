-- Kiểm tra chỉ đọc sau khi nạp BE/insert_data.sql. Chọn đúng CSDL trước khi chạy.
-- Trên CSDL mới, cột thuc_te phải khớp voi_mau_moi. CSDL đã sử dụng có thể có thêm dữ liệu.
SET NAMES utf8mb4;
SELECT 'Bảng' AS hang_muc, COUNT(*) AS thuc_te, 49 AS voi_mau_moi
FROM information_schema.tables WHERE table_schema=DATABASE() AND table_type='BASE TABLE'
UNION ALL SELECT 'View',COUNT(*),7 FROM information_schema.views WHERE table_schema=DATABASE()
UNION ALL SELECT 'Trigger',COUNT(*),36 FROM information_schema.triggers WHERE trigger_schema=DATABASE()
UNION ALL SELECT 'Procedure',COUNT(*),36 FROM information_schema.routines WHERE routine_schema=DATABASE() AND routine_type='PROCEDURE'
UNION ALL SELECT 'Khóa ngoại',COUNT(*),148 FROM information_schema.referential_constraints WHERE constraint_schema=DATABASE()
UNION ALL SELECT 'CHECK',COUNT(*),81 FROM information_schema.check_constraints WHERE constraint_schema=DATABASE()
UNION ALL SELECT 'Tài khoản',COUNT(*),160 FROM users
UNION ALL SELECT 'Nhà',COUNT(*),68 FROM rental_houses
UNION ALL SELECT 'Phòng',COUNT(*),134 FROM rooms
UNION ALL SELECT 'Tin',COUNT(*),94 FROM posts
UNION ALL SELECT 'Tin mẫu thiếu mô tả hoặc lặp thông số',COUNT(*),0 FROM posts
WHERE COALESCE(TRIM(content),'')='' OR REGEXP_LIKE(content,
    'm²|[0-9][[:space:]]*(triệu|đồng|đ/)|tiền cọc|đặt cọc|tối đa [0-9]|kWh|đ/m³|Internet thu riêng|Tiện ích ghi trong tin','i')
UNION ALL SELECT 'Hồ sơ tìm trọ',COUNT(*),88 FROM room_search_profiles
UNION ALL SELECT 'Mô tả phòng mong muốn khác nhau',COUNT(DISTINCT NULLIF(TRIM(details->>'$.description'),'')),88 FROM room_search_profiles
UNION ALL SELECT 'Hồ sơ ở ghép',COUNT(*),87 FROM roommate_profiles
UNION ALL SELECT 'Hợp đồng',COUNT(*),43 FROM contracts
UNION ALL SELECT 'Phiên bản hợp đồng',COUNT(*),44 FROM contract_revisions
UNION ALL SELECT 'Hóa đơn',COUNT(*),166 FROM invoices
UNION ALL SELECT 'Dòng hóa đơn',COUNT(*),842 FROM invoice_items
UNION ALL SELECT 'Ảnh tin đăng',COUNT(*),407 FROM post_images
UNION ALL SELECT 'Người ở (gồm lịch sử)',COUNT(*),59 FROM room_tenants
UNION ALL SELECT 'Yêu cầu vào ở',COUNT(*),8 FROM occupant_join_requests
UNION ALL SELECT 'Yêu cầu thay đổi hợp đồng',COUNT(*),9 FROM contract_change_requests
UNION ALL SELECT 'Đề nghị lịch xem',COUNT(*),39 - (
    SELECT COUNT(*) FROM room_viewing_requests r JOIN users u ON u.id=r.tenant_id
    WHERE u.email REGEXP '^tenant(13[89]|14[0-9]|15[0-3])@troday[.]example$'
    AND NOT EXISTS (SELECT 1 FROM room_viewing_proposals p WHERE p.scheduled_viewing_id=r.id)
) FROM room_viewing_proposals
UNION ALL SELECT 'Lịch xem',COUNT(*),43 + (
    SELECT COUNT(*) FROM room_viewing_requests r JOIN users u ON u.id=r.tenant_id
    WHERE u.email REGEXP '^tenant(139|141|142|145|147|148|150|152)@troday[.]example$'
) FROM room_viewing_requests
UNION ALL SELECT 'Hội thoại',COUNT(*),77 FROM conversations
UNION ALL SELECT 'Tin nhắn',COUNT(*),147 FROM chat_messages
UNION ALL SELECT 'Lời mời ở ghép',COUNT(*),30 FROM roommate_requests
UNION ALL SELECT 'Đánh giá',COUNT(*),16 FROM reviews
UNION ALL SELECT 'Báo cáo',COUNT(*),10 FROM reports
UNION ALL SELECT 'Tệp mẫu',COUNT(*),154 FROM files WHERE storage_key LIKE 'du-lieu-khoi-tao/%';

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
SELECT 'Người thuê đang ở có thêm hợp đồng chờ xác nhận',COUNT(*)
FROM room_tenants m JOIN contracts c ON c.id=m.contract_id
JOIN room_tenants resident ON resident.tenant_id=m.tenant_id AND resident.status='ACTIVE'
JOIN contracts home ON home.id=resident.contract_id AND home.status='ACTIVE'
WHERE m.status='PLANNED' AND c.status='PENDING_CONFIRMATION'
UNION ALL
SELECT 'Đại diện hiện tại lệch lịch sử',COUNT(*) FROM contracts c
LEFT JOIN contract_representative_history h ON h.contract_id=c.id AND h.is_current
WHERE c.status IN ('ACTIVE','CONFIRMED','PENDING_CONFIRMATION') AND NOT (c.representative_room_tenant_id <=> h.room_tenant_id)
UNION ALL
SELECT 'Dòng hóa đơn sai số tiền',COUNT(*) FROM invoice_items
WHERE amount<>ROUND(quantity*unit_price_snapshot,2)
UNION ALL
SELECT 'Thiếu ảnh tin bốn nhà',COUNT(*) FROM posts p JOIN rental_houses h ON h.id=p.house_id
WHERE h.creation_key LIKE 'demo-four-%' AND NOT EXISTS (SELECT 1 FROM post_images i WHERE i.post_id=p.id)
UNION ALL
SELECT 'Đề nghị đã duyệt lệch lịch',COUNT(*) FROM room_viewing_proposals p
LEFT JOIN room_viewing_requests v ON v.id=p.scheduled_viewing_id
WHERE p.status='ACCEPTED' AND (v.id IS NULL OR v.room_id<>p.room_id OR v.tenant_id<>p.tenant_id
    OR v.conversation_id<>p.conversation_id OR v.created_by_id<>p.landlord_id)
UNION ALL
SELECT 'Hội thoại lệch tin cuối',COUNT(*) FROM conversations c LEFT JOIN chat_messages m ON m.id=c.last_message_id
WHERE c.last_message_id IS NOT NULL AND (m.id IS NULL OR m.conversation_id<>c.id OR m.sent_at<>c.last_message_at)
UNION ALL
SELECT 'Ngày hẹn không đủ 7 ngày hoặc sai người liên hệ',IF(COUNT(*)=16 AND
 COUNT(DISTINCT DATE(p.starts_at+INTERVAL 7 HOUR))=7 AND COUNT(q.conversation_id)=16,0,1)
FROM (
    SELECT conversation_id,tenant_id,landlord_id,starts_at FROM room_viewing_proposals
    UNION ALL
    SELECT conversation_id,tenant_id,created_by_id,starts_at FROM room_viewing_requests r
    WHERE NOT EXISTS (SELECT 1 FROM room_viewing_proposals a WHERE a.scheduled_viewing_id=r.id)
) p JOIN users u ON u.id=p.tenant_id
LEFT JOIN api_room_inquiries q ON q.conversation_id=p.conversation_id AND q.tenant_id=p.tenant_id AND q.landlord_id=p.landlord_id
WHERE u.email REGEXP '^tenant(13[89]|14[0-9]|15[0-3])@troday[.]example$'
UNION ALL
SELECT 'Hồ sơ thiếu tiêu chí ở ghép',COUNT(*) FROM roommate_profiles p JOIN users u ON u.id=p.tenant_id
WHERE u.email LIKE '%@troday.example' AND (SELECT COUNT(*) FROM profile_lifestyles l
    JOIN lifestyle_criteria c ON c.id=l.criterion_id WHERE l.profile_id=p.id
    AND c.code IN ('SLEEP_SCHEDULE','SMOKING','CLEANLINESS','NOISE_LEVEL','GUESTS','PETS'))<>6;

-- So sánh hóa đơn đã hủy với bản thay thế ở A101 và hai kỳ giá ở A203.
SELECT c.contract_number,i.billing_period,v.revision_number,i.status,t.rent_amount,t.service_amount,
       t.other_amount,t.discount_amount,t.total_amount
FROM contracts c JOIN invoices i ON i.contract_id=c.id
JOIN contract_revisions v ON v.id=i.contract_revision_id JOIN invoice_totals t ON t.invoice_id=i.id
WHERE c.contract_number LIKE 'HD-AN-%' ORDER BY c.contract_number,i.billing_period,i.id;
