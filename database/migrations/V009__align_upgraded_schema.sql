-- Chạy sau V008 trên CSDL nâng cấp, khi đã sao lưu và tạm dừng ghi.
-- MySQL mở rộng rt.* lúc tạo view. Sau V005 phải tạo lại để loại account_linked_at.
SET NAMES utf8mb4;
CREATE OR REPLACE VIEW v5_current_residents AS
SELECT rt.*, c.contract_number, c.landlord_id, c.status AS contract_status,
  (rt.id = c.representative_room_tenant_id) AS is_representative,
  (c.status <> 'ACTIVE') AS needs_reconciliation
FROM room_tenants rt JOIN contracts c ON c.id = rt.contract_id WHERE rt.status = 'ACTIVE';

-- V007 đã tạo lại trigger nghiệp vụ. Đưa kiểm tra quyền về sau nó như schema mới.
DELIMITER $$
DROP TRIGGER IF EXISTS trg_contracts_before_update_rights$$
CREATE TRIGGER trg_contracts_before_update_rights BEFORE UPDATE ON contracts FOR EACH ROW
BEGIN
  IF NEW.end_date>OLD.end_date OR NEW.room_id<>OLD.room_id OR (NEW.source<>'PAPER_IMPORT' AND NEW.status<>OLD.status AND NEW.status IN ('PENDING_CONFIRMATION','CONFIRMED','ACTIVE')) THEN
    CALL _v5_require_house_rights(NEW.room_id);
  END IF;
END$$

-- Đổi tên các chỉ mục tự sinh của FK cũ. Giữ nguyên cột, thứ tự và tính duy nhất.
DROP PROCEDURE IF EXISTS _troday_align_indexes_v009$$
CREATE PROCEDURE _troday_align_indexes_v009()
BEGIN
  DECLARE finished BOOLEAN DEFAULT FALSE;
  DECLARE t, old_name, new_name VARCHAR(64);
  DECLARE legacy_indexes CURSOR FOR
    SELECT s.table_name, s.index_name, CONCAT('ix_', SUBSTRING(s.index_name,4), '_lookup')
    FROM information_schema.statistics s
    WHERE s.table_schema=DATABASE() AND s.seq_in_index=1 AND s.non_unique=1
      AND LEFT(s.index_name,3)='fk_' AND CHAR_LENGTH(s.index_name)<=57
      AND (EXISTS (SELECT 1 FROM information_schema.referential_constraints fk
                   WHERE fk.constraint_schema=s.table_schema AND fk.table_name=s.table_name
                     AND fk.constraint_name=s.index_name)
           OR s.index_name IN ('fk_rep_history_consent_tenant','fk_conversation_room',
              'fk_join_applicant_consent','fk_proposal_reviewer','fk_proposal_withdrawer'))
      AND NOT EXISTS (SELECT 1 FROM information_schema.statistics idx
                      WHERE idx.table_schema=s.table_schema AND idx.table_name=s.table_name
                        AND idx.index_name=CONCAT('ix_', SUBSTRING(s.index_name,4), '_lookup'));
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET finished=TRUE;
  OPEN legacy_indexes;
  rename_loop: LOOP
    FETCH legacy_indexes INTO t, old_name, new_name;
    IF finished THEN LEAVE rename_loop; END IF;
    SET @rename_index_sql=CONCAT('ALTER TABLE `', REPLACE(t,'`','``'),
       '` RENAME INDEX `', REPLACE(old_name,'`','``'), '` TO `', REPLACE(new_name,'`','``'), '`');
    PREPARE rename_index_stmt FROM @rename_index_sql;
    EXECUTE rename_index_stmt;
    DEALLOCATE PREPARE rename_index_stmt;
  END LOOP;
  CLOSE legacy_indexes;
  SET @rename_index_sql=NULL;
END$$
CALL _troday_align_indexes_v009()$$
DROP PROCEDURE _troday_align_indexes_v009$$
DELIMITER ;
