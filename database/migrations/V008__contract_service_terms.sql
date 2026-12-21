-- MySQL 8.0.29+. Chạy trước khi cập nhật BE trên CSDL cũ. schema_v2.sql đã có trigger.
-- NULL = chưa đối chiếu đơn giá, [] = hợp đồng không có dịch vụ.
SET NAMES utf8mb4;
-- Lưu giá trong cùng giao dịch với sp_create_rental_contract và sp_apply_contract_change.
-- Khi chuyển phòng, dùng đúng phương án hai bên đã xác nhận.
CREATE TRIGGER IF NOT EXISTS trg_revision_service_terms
BEFORE INSERT ON contract_revisions FOR EACH ROW
SET NEW.service_terms_snapshot = CASE
  WHEN NEW.service_terms_snapshot IS NOT NULL THEN NEW.service_terms_snapshot
  WHEN NEW.kind = 'INITIAL' AND NEW.status = 'PENDING_CONFIRMATION' THEN (
    SELECT COALESCE(JSON_ARRAYAGG(JSON_OBJECT(
      'roomServiceId', s.room_service_id, 'houseServiceId', s.house_service_id,
      'name', s.name, 'unit', s.unit, 'calculationMethod', s.calculation_method,
      'unitPrice', CAST(s.unit_price AS CHAR)
    )), JSON_ARRAY())
    FROM contracts c JOIN active_room_services s ON s.room_id=c.room_id
    WHERE c.id=NEW.contract_id
  )
  WHEN NEW.kind = 'TRANSFER' THEN (
    SELECT JSON_EXTRACT(x.proposal_snapshot, '$.serviceTerms')
    FROM contracts c JOIN contract_change_requests x
      ON x.contract_id=c.previous_contract_id AND x.target_room_id=c.room_id
    WHERE c.id=NEW.contract_id AND x.type='TRANSFER' AND x.status='READY_TO_APPLY'
  )
  ELSE NULL
END;

-- Chỉ khôi phục ba hợp đồng mẫu đã có điều khoản rõ ràng và đủ bốn dòng
-- trên hóa đơn đã phát hành. Không dùng đơn giá hiện tại để điền dữ liệu cũ.
UPDATE contract_revisions r
JOIN contracts c ON c.id=r.contract_id
JOIN (
    SELECT i.contract_revision_id, i.contract_id, JSON_ARRAYAGG(JSON_OBJECT(
        'roomServiceId', l.room_service_id, 'houseServiceId', rs.house_service_id,
        'name', l.name_snapshot, 'unit', l.unit_snapshot,
        'calculationMethod', l.calculation_method_snapshot, 'unitPrice', CAST(l.unit_price_snapshot AS CHAR)
    )) AS terms
    FROM invoices i
    JOIN invoice_items l ON l.invoice_id=i.id AND l.item_type='SERVICE'
    JOIN room_services rs ON rs.id=l.room_service_id AND rs.room_id=i.room_id
    WHERE i.id IN (SELECT MIN(id) FROM invoices WHERE status IN ('UNPAID','OVERDUE','PAID')
                   GROUP BY contract_revision_id)
    GROUP BY i.contract_revision_id, i.contract_id
    HAVING COUNT(*)=4
       AND SUM(l.name_snapshot='Tiền điện' AND l.unit_snapshot='kWh' AND l.calculation_method_snapshot='METERED' AND l.unit_price_snapshot=3500)=1
       AND SUM(l.name_snapshot='Tiền nước' AND l.unit_snapshot='m³' AND l.calculation_method_snapshot='METERED' AND l.unit_price_snapshot=20000)=1
       AND SUM(l.name_snapshot='Internet' AND l.unit_snapshot='phòng/tháng' AND l.calculation_method_snapshot='PER_ROOM' AND l.unit_price_snapshot=100000)=1
       AND SUM(l.name_snapshot='Vệ sinh khu chung' AND l.unit_snapshot='người/tháng' AND l.calculation_method_snapshot='PER_PERSON' AND l.unit_price_snapshot=30000)=1
) verified ON verified.contract_revision_id=r.id AND verified.contract_id=c.id
SET r.service_terms_snapshot=verified.terms
WHERE r.kind='PAPER_IMPORT' AND r.service_terms_snapshot IS NULL
  AND c.contract_number IN ('HD-79-001','HD-01-018','HD-48-024')
  AND r.content LIKE '%Điện 3.500 đồng/kWh, nước 20.000 đồng/m³, internet 100.000 đồng/phòng và vệ sinh khu chung 30.000 đồng/người mỗi tháng.%';

UPDATE contract_revisions r
JOIN contract_change_requests x ON x.proposed_revision_id=r.id AND x.status='COMPLETED'
JOIN contract_revisions base ON base.id=x.base_revision_id AND base.contract_id=r.contract_id
JOIN contracts c ON c.id=r.contract_id
SET r.service_terms_snapshot=base.service_terms_snapshot
WHERE c.contract_number IN ('HD-79-001','HD-01-018','HD-48-024')
  AND r.kind='RENEWAL' AND base.kind='PAPER_IMPORT' AND BINARY r.content=BINARY base.content
  AND base.service_terms_snapshot IS NOT NULL AND r.service_terms_snapshot IS NULL;

-- Các bản còn thiếu phải được đối chiếu với hợp đồng gốc.
SELECT contract_id, id AS revision_id, status FROM contract_revisions
WHERE service_terms_snapshot IS NULL AND status NOT IN ('CANCELLED','DRAFT');
