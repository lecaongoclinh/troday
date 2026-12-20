-- Run after V004 on an existing Troday database, with application writes paused.
-- Retire invitation tokens without deleting their history or existing tenant/stay relations.
-- Current bootstrap already omits these columns; this migration can be re-run.
DELIMITER $$
DROP PROCEDURE IF EXISTS _troday_remove_residency_link_v005$$
CREATE PROCEDURE _troday_remove_residency_link_v005()
BEGIN
    IF DATABASE() IS NULL OR (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('verification_tokens','room_tenants'))<>2 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Select the Troday database before applying V005';
    END IF;

    UPDATE verification_tokens
    SET revoked_at=COALESCE(revoked_at,UTC_TIMESTAMP(6))
    WHERE purpose='OCCUPANT_LINK' AND revoked_at IS NULL;

    IF EXISTS(SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='verification_tokens'
          AND CONSTRAINT_NAME='fk_tokens_occupant' AND CONSTRAINT_TYPE='FOREIGN KEY') THEN
        ALTER TABLE verification_tokens DROP FOREIGN KEY fk_tokens_occupant;
    END IF;
    IF EXISTS(SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='verification_tokens'
          AND CONSTRAINT_NAME='ck_verification_tokens_link_target' AND CONSTRAINT_TYPE='CHECK') THEN
        ALTER TABLE verification_tokens DROP CHECK ck_verification_tokens_link_target;
    END IF;
    IF EXISTS(SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='verification_tokens'
          AND INDEX_NAME='ix_tokens_occupant_lookup') THEN
        ALTER TABLE verification_tokens DROP INDEX ix_tokens_occupant_lookup;
    END IF;
    IF EXISTS(SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='verification_tokens'
          AND COLUMN_NAME='target_room_tenant_id') THEN
        ALTER TABLE verification_tokens DROP COLUMN target_room_tenant_id;
    END IF;
    IF EXISTS(SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='room_tenants'
          AND COLUMN_NAME='account_linked_at') THEN
        ALTER TABLE room_tenants DROP COLUMN account_linked_at;
    END IF;
END$$
CALL _troday_remove_residency_link_v005()$$
DROP PROCEDURE _troday_remove_residency_link_v005$$
DELIMITER ;
