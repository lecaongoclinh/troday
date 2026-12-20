-- Existing profiles retain their display text until the tenant confirms an area.
SET @roommate_area_ddl = IF(
    EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'roommate_profiles'
          AND column_name = 'preferred_area_code'
    ),
    'DO 0',
    'ALTER TABLE roommate_profiles ADD COLUMN preferred_area_code VARCHAR(5) NULL AFTER preferred_location'
);
PREPARE roommate_area_stmt FROM @roommate_area_ddl;
EXECUTE roommate_area_stmt;
DEALLOCATE PREPARE roommate_area_stmt;
