-- Chỉ áp dụng cho dữ liệu demo cũ. Giữ hợp đồng Thành Thái cùng lịch sử giao dịch.
-- Chạy bằng mysql theo lô, dừng và rollback nếu có lỗi.
-- Mặc định chỉ xử lý bản chờ. Chế độ hủy bản đã xác nhận phải được chọn riêng.
SET NAMES utf8mb4;
START TRANSACTION;
SET @fix_target = IF(@cancel_confirmed_tenant01 <=> 1, 'CONFIRMED', 'PENDING_CONFIRMATION');
SET @cancel_confirmed_tenant01 = NULL;
SET @fix_contract = NULL, @fix_revision = NULL, @fix_room = NULL, @fix_viewing = NULL,
    @fix_member = NULL, @fix_notice = NULL, @fix_now = UTC_TIMESTAMP(6);
SET @fix_reason = 'Hủy hợp đồng mẫu Ung Văn Khiêm vì người thuê đang có hợp đồng hiệu lực tại Thành Thái.';

SELECT c.id, rv.id, r.id, v.id, m.id, n.id
INTO @fix_contract, @fix_revision, @fix_room, @fix_viewing, @fix_member, @fix_notice
FROM users u
JOIN room_tenants home ON home.tenant_id=u.id AND home.status='ACTIVE'
JOIN contracts current_home ON current_home.id=home.contract_id
  AND current_home.contract_number='HD-79-001' AND current_home.status='ACTIVE'
JOIN contracts c ON c.viewing_tenant_id=u.id AND c.contract_number='HD-79-UVK-001'
  AND c.source='NEW_RENTAL' AND c.status=@fix_target AND c.activated_at IS NULL AND c.closed_at IS NULL
JOIN room_tenants m ON m.id=c.representative_room_tenant_id AND m.contract_id=c.id
  AND m.tenant_id=u.id AND m.status='PLANNED'
JOIN contract_revisions rv ON rv.id=c.current_revision_id AND rv.contract_id=c.id
  AND rv.revision_number=1 AND rv.kind='INITIAL' AND rv.status=@fix_target
  AND (@fix_target='PENDING_CONFIRMATION' OR (rv.tenant_confirmed_by_id=u.id AND rv.tenant_confirmed_at IS NOT NULL))
JOIN rooms r ON r.id=c.room_id AND r.status='RESERVED'
JOIN room_viewing_requests v ON v.id=c.viewing_id AND v.tenant_id=u.id AND v.rental_decision='AGREED'
JOIN notifications n ON n.user_id=u.id AND n.event_key=CONCAT('seed-tenant01:CONTRACT_SENT:',c.id)
WHERE u.email='tenant01@troday.example'
  AND NOT EXISTS (SELECT 1 FROM room_tenants other WHERE other.contract_id=c.id AND other.id<>m.id)
  AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.contract_id=c.id)
  AND NOT EXISTS (SELECT 1 FROM contract_change_requests x WHERE x.contract_id=c.id)
  AND NOT EXISTS (SELECT 1 FROM occupant_join_requests j WHERE j.contract_id=c.id)
FOR UPDATE;

UPDATE room_tenants SET status='CANCELLED', cancellation_reason=@fix_reason, updated_at=@fix_now
WHERE id=@fix_member;
-- Giữ trạng thái và dấu thời gian của phiên bản đã được hai bên xác nhận.
UPDATE contract_revisions SET status='CANCELLED', updated_at=@fix_now
WHERE id=@fix_revision AND status='PENDING_CONFIRMATION';
UPDATE contracts SET status='CANCELLED', closed_at=@fix_now, closure_reason=@fix_reason, updated_at=@fix_now
WHERE id=@fix_contract;
CALL _v5_sync_room(@fix_room);
UPDATE room_viewing_requests SET rental_decision='WITHDRAWN', rental_withdrawn_at=@fix_now, updated_at=@fix_now
WHERE id=@fix_viewing;
UPDATE notifications SET title='Đã hủy hợp đồng mẫu phòng Ung Văn Khiêm', content=@fix_reason,
    is_read=TRUE, read_at=COALESCE(read_at,@fix_now), updated_at=@fix_now
WHERE id=@fix_notice;
COMMIT;
SELECT @fix_contract AS cancelled_contract_id, @fix_room AS released_room_id;
