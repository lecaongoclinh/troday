-- Run after V005, with application writes paused. Current bootstrap already uses this model.
-- Each house service already stores its own name/unit/price/calculation method.
-- No house service, room setting or historical invoice is rewritten or deleted.
DELIMITER $$
DROP PROCEDURE IF EXISTS _troday_house_owned_services_v006$$
CREATE PROCEDURE _troday_house_owned_services_v006()
BEGIN
    IF DATABASE() IS NULL OR (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('house_services','room_services','invoice_items'))<>3 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Select the Troday database before applying V006';
    END IF;
    IF (SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='house_services'
          AND COLUMN_NAME IN ('name','unit','default_unit_price','default_calculation_method'))<>4 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='House services must store their own complete configuration before V006';
    END IF;

    IF EXISTS(SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='house_services'
          AND CONSTRAINT_NAME='fk_house_services_catalog' AND CONSTRAINT_TYPE='FOREIGN KEY') THEN
        ALTER TABLE house_services DROP FOREIGN KEY fk_house_services_catalog;
    END IF;
    IF EXISTS(SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='house_services'
          AND INDEX_NAME='uq_house_services_catalog') THEN
        ALTER TABLE house_services DROP INDEX uq_house_services_catalog;
    END IF;
    IF EXISTS(SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='house_services'
          AND INDEX_NAME='ix_house_services_catalog_lookup') THEN
        ALTER TABLE house_services DROP INDEX ix_house_services_catalog_lookup;
    END IF;
    IF EXISTS(SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='house_services'
          AND COLUMN_NAME='catalog_service_id') THEN
        ALTER TABLE house_services DROP COLUMN catalog_service_id;
    END IF;
    DROP TABLE IF EXISTS rental_services;
END$$
CALL _troday_house_owned_services_v006()$$
DROP PROCEDURE _troday_house_owned_services_v006$$
DELIMITER ;
