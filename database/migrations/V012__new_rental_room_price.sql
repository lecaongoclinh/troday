-- V012. Chỉ áp dụng khi tạo hợp đồng từ lịch xem. Không sửa hợp đồng đã ký.
SET NAMES utf8mb4;
DELIMITER $$
DROP TRIGGER IF EXISTS trg_contracts_before_insert$$
CREATE TRIGGER trg_contracts_before_insert BEFORE INSERT ON contracts FOR EACH ROW PRECEDES trg_contracts_before_insert_rights
BEGIN
  DECLARE v_room_status VARCHAR(40);
  DECLARE v_room_rent DECIMAL(15,2);
  SELECT status, rent_price INTO v_room_status, v_room_rent FROM rooms WHERE id = NEW.room_id FOR UPDATE;
  IF NEW.status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Create a DRAFT contract before adding members and a revision'; END IF;
  IF v_room_status <> 'AVAILABLE' OR EXISTS (SELECT 1 FROM room_tenants WHERE room_id = NEW.room_id AND status = 'ACTIVE') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room is not available for a new contract';
  END IF;
  IF EXISTS (SELECT 1 FROM contracts WHERE room_id = NEW.room_id AND status IN ('DRAFT','PENDING_CONFIRMATION','CONFIRMED','ACTIVE')) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room already has an open contract';
  END IF;
  IF NEW.source = 'NEW_RENTAL' AND NOT EXISTS (
    SELECT 1 FROM room_viewing_requests WHERE id = NEW.viewing_id AND room_id = NEW.room_id
      AND tenant_id = NEW.viewing_tenant_id AND status = 'COMPLETED' AND rental_decision = 'AGREED'
  ) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'New rental requires a completed and agreed viewing'; END IF;
  IF NEW.source = 'NEW_RENTAL' AND NOT (NEW.rent_amount <=> v_room_rent) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tiền thuê phải bằng giá hiện tại của phòng. Vui lòng tải lại thông tin phòng.';
  END IF;
END$$
DELIMITER ;
