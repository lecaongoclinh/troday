-- Run after V006 with application writes paused.
-- Expiring a contract does not claim that its active residents have moved out.
DELIMITER $$
DROP PROCEDURE IF EXISTS _troday_contract_expiry_v007$$
CREATE PROCEDURE _troday_contract_expiry_v007()
BEGIN
    IF DATABASE() IS NULL OR (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA=DATABASE()
          AND TABLE_NAME IN ('contracts','rooms','room_tenants','notifications'))<>4 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Select the Troday database after V006 before applying V007';
    END IF;
    IF (SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='contracts'
          AND COLUMN_NAME IN ('id','room_id','status','end_date','closed_at','closure_reason'))<>6
       OR (SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='room_tenants'
          AND COLUMN_NAME IN ('contract_id','status','cancellation_reason','updated_at'))<>4
       OR (SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='notifications'
          AND COLUMN_NAME IN ('user_id','type','title','content','resource_type','resource_id','event_key'))<>7 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Contract expiry requires the current V5 contract and notification schema';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.ROUTINES
        WHERE ROUTINE_SCHEMA=DATABASE() AND ROUTINE_NAME='_v5_sync_room' AND ROUTINE_TYPE='PROCEDURE') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='V5 room synchronization procedure is required before V007';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.ROUTINES
        WHERE ROUTINE_SCHEMA=DATABASE() AND ROUTINE_NAME='_v5_cancel_requests' AND ROUTINE_TYPE='PROCEDURE') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='V5 contract request cancellation procedure is required before V007';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.ROUTINES
        WHERE ROUTINE_SCHEMA=DATABASE() AND ROUTINE_NAME='_v5_room_load' AND ROUTINE_TYPE='PROCEDURE') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='V5 room capacity procedure is required before V007';
    END IF;
END$$
CALL _troday_contract_expiry_v007()$$
DROP PROCEDURE _troday_contract_expiry_v007$$

DROP PROCEDURE IF EXISTS sp_expire_rental_contract$$
CREATE PROCEDURE sp_expire_rental_contract(IN p_contract BIGINT)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_room BIGINT;
  DECLARE v_locked_room BIGINT;
  DECLARE v_owner BIGINT;
  DECLARE v_status VARCHAR(40);
  DECLARE v_end_date DATE;

  SELECT room_id INTO v_room FROM contracts WHERE id = p_contract;
  IF v_room IS NOT NULL THEN
    SELECT r.id INTO v_locked_room FROM rooms r WHERE r.id = v_room FOR UPDATE;
    SELECT status, end_date, landlord_id INTO v_status, v_end_date, v_owner
      FROM contracts WHERE id = p_contract FOR UPDATE;

    IF v_status = 'ACTIVE' AND v_end_date < DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR) THEN
      UPDATE room_tenants
        SET status = 'CANCELLED', cancellation_reason = 'Contract expired before planned move-in',
            updated_at = UTC_TIMESTAMP(6)
        WHERE contract_id = p_contract AND status = 'PLANNED';

      CALL _v5_cancel_requests(p_contract, v_owner, 'Contract term expired', NULL);

      UPDATE contracts
        SET status = 'EXPIRED', closed_at = UTC_TIMESTAMP(6),
            closure_reason = 'Contract term expired', updated_at = UTC_TIMESTAMP(6)
        WHERE id = p_contract AND status = 'ACTIVE';

      CALL _v5_sync_room(v_room);
    END IF;
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_contracts_before_update$$
CREATE TRIGGER trg_contracts_before_update BEFORE UPDATE ON contracts FOR EACH ROW
BEGIN
  DECLARE v_revision VARCHAR(40);
  DECLARE v_rep_at DATETIME(6);
  DECLARE v_rep_status VARCHAR(40);
  DECLARE v_rep_date DATE;
  IF NOT (NEW.room_id <=> OLD.room_id) OR NOT (NEW.house_id <=> OLD.house_id)
    OR NOT (NEW.landlord_id <=> OLD.landlord_id) OR NOT (NEW.source <=> OLD.source)
    OR NOT (NEW.viewing_id <=> OLD.viewing_id) OR NOT (NEW.viewing_tenant_id <=> OLD.viewing_tenant_id)
    OR NOT (NEW.previous_contract_id <=> OLD.previous_contract_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Contract origin and room are immutable; create a transfer contract';
  END IF;
  IF OLD.status IN ('TERMINATED','EXPIRED','CANCELLED') AND NEW.status <> OLD.status THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Closed contracts cannot reopen';
  END IF;
  IF NEW.initial_representative_room_tenant_id IS NULL THEN SET NEW.initial_representative_room_tenant_id = NEW.representative_room_tenant_id; END IF;
  IF OLD.initial_representative_room_tenant_id IS NOT NULL AND NOT (NEW.initial_representative_room_tenant_id <=> OLD.initial_representative_room_tenant_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Initial representative is immutable';
  END IF;
  IF NEW.source = 'NEW_RENTAL' AND NEW.status IN ('DRAFT','PENDING_CONFIRMATION','CONFIRMED','ACTIVE') AND NOT EXISTS (
    SELECT 1 FROM room_viewing_requests WHERE id = NEW.viewing_id AND status = 'COMPLETED' AND rental_decision = 'AGREED'
  ) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Live rental requires an agreed viewing'; END IF;
  IF NEW.status IN ('CONFIRMED','ACTIVE') THEN
    SELECT status INTO v_revision FROM contract_revisions WHERE id = NEW.current_revision_id AND contract_id = NEW.id;
    IF v_revision IS NULL OR (v_revision <> 'CONFIRMED' AND NOT (NEW.source = 'PAPER_IMPORT' AND v_revision = 'IMPORTED')) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Contract requires its confirmed or imported current revision';
    END IF;
  END IF;
  IF NEW.status = 'ACTIVE' THEN
    SELECT status, move_in_date, move_in_confirmed_at INTO v_rep_status, v_rep_date, v_rep_at
    FROM room_tenants WHERE id = NEW.representative_room_tenant_id AND contract_id = NEW.id;
    IF v_rep_status IS NULL OR v_rep_status <> 'ACTIVE' OR v_rep_date NOT BETWEEN NEW.start_date AND NEW.end_date
      OR v_rep_at IS NULL OR v_rep_at > UTC_TIMESTAMP(6) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active contract requires an active confirmed representative';
    END IF;
    IF OLD.status <> 'ACTIVE' AND (NEW.activated_at IS NULL OR v_rep_at > NEW.activated_at) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Activation requires representative move-in first';
    END IF;
    IF OLD.status = 'ACTIVE' AND NOT (NEW.activated_at <=> OLD.activated_at) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Do not change original activation time during handover';
    END IF;
  END IF;
  IF OLD.representative_room_tenant_id IS NOT NULL AND NOT (NEW.representative_room_tenant_id <=> OLD.representative_room_tenant_id) THEN
    IF OLD.status <> 'ACTIVE' OR NEW.status <> 'ACTIVE' OR NOT EXISTS (
      SELECT 1 FROM contract_representative_history h WHERE h.contract_id = NEW.id
        AND h.room_tenant_id = NEW.representative_room_tenant_id AND h.is_current = TRUE
        AND h.event_type = 'HANDOVER' AND h.previous_room_tenant_id = OLD.representative_room_tenant_id
    ) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Representative change requires a recorded handover'; END IF;
  END IF;
  IF NEW.status IN ('TERMINATED','EXPIRED','CANCELLED') AND OLD.status NOT IN ('TERMINATED','EXPIRED','CANCELLED') THEN
    IF NEW.status = 'EXPIRED' AND OLD.status <> 'ACTIVE' THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only an active contract can expire';
    END IF;
    IF NEW.status IN ('TERMINATED','CANCELLED')
      AND EXISTS (SELECT 1 FROM room_tenants WHERE contract_id = NEW.id AND status IN ('ACTIVE','PLANNED')) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Close or cancel every open stay before terminating or cancelling the contract';
    END IF;
    IF NEW.status = 'EXPIRED'
      AND EXISTS (SELECT 1 FROM room_tenants WHERE contract_id = NEW.id AND status = 'PLANNED') THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cancel planned stays before expiring the contract';
    END IF;
    IF NEW.closed_at IS NULL OR NULLIF(TRIM(NEW.closure_reason), '') IS NULL THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Closing requires a timestamp and reason';
    END IF;
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_rooms_before_update_workflow$$
CREATE TRIGGER trg_rooms_before_update_workflow BEFORE UPDATE ON rooms FOR EACH ROW
BEGIN
  DECLARE v_load BIGINT;
  IF NEW.max_occupants <> OLD.max_occupants THEN
    CALL _v5_room_load(OLD.id, NULL, v_load);
    IF NEW.max_occupants < v_load THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room capacity cannot be reduced below committed places'; END IF;
  END IF;
  IF NEW.status IN ('AVAILABLE','MAINTENANCE')
    AND EXISTS (SELECT 1 FROM room_tenants WHERE room_id=OLD.id AND status='ACTIVE') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room with active residents must remain occupied';
  END IF;
  IF NEW.status = 'AVAILABLE'
    AND EXISTS (SELECT 1 FROM contracts WHERE room_id=OLD.id AND status IN ('DRAFT','PENDING_CONFIRMATION','CONFIRMED','ACTIVE')) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Occupied or reserved room cannot be marked available';
  END IF;
END$$
DELIMITER ;
