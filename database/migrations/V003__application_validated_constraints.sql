-- Application-validated references and scalar constraints, MySQL 8.0.16+.
-- Run explicitly on the selected Troday database. Does not delete rows or columns.
-- Existing indexes, primary keys, unique keys and NOT NULL columns are retained.
-- Re-runnable: only constraints that are still present are selected.
DELIMITER $$
DROP PROCEDURE IF EXISTS _troday_migrate_constraints_v003$$
CREATE PROCEDURE _troday_migrate_constraints_v003()
BEGIN
    DECLARE done BOOLEAN DEFAULT FALSE;
    DECLARE target_table VARCHAR(64);
    DECLARE target_constraint VARCHAR(64);
    DECLARE target_type VARCHAR(64);
    DECLARE targets CURSOR FOR
        SELECT TABLE_NAME, CONSTRAINT_NAME, CONSTRAINT_TYPE
        FROM information_schema.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = DATABASE()
            AND TABLE_NAME IN (
                'admins',
                'api_conversation_read_cursors',
                'api_request_replays',
                'api_room_inquiries',
                'auth_sessions',
                'chat_messages',
                'contract_change_requests',
                'contract_representative_history',
                'contract_revisions',
                'contract_templates',
                'contracts',
                'conversation_participants',
                'conversations',
                'favorite_posts',
                'files',
                'house_services',
                'house_verification_documents',
                'invoice_items',
                'invoices',
                'landlord_verifications',
                'landlords',
                'lifestyle_criteria',
                'moderation_actions',
                'notifications',
                'occupant_join_requests',
                'personal_profiles',
                'post_amenities',
                'post_embeddings',
                'post_images',
                'posts',
                'profile_lifestyles',
                'rental_house_verifications',
                'rental_houses',
                'rental_services',
                'reports',
                'reviews',
                'room_saved_searches',
                'room_search_profiles',
                'room_services',
                'room_tenants',
                'room_viewing_proposals',
                'room_viewing_requests',
                'roommate_pair_feedback',
                'roommate_profiles',
                'roommate_requests',
                'rooms',
                'tenant_identity_verifications',
                'tenants',
                'users',
                'verification_tokens'
            )
            AND (CONSTRAINT_TYPE = 'FOREIGN KEY'
                OR (CONSTRAINT_TYPE = 'CHECK' AND CONSTRAINT_NAME IN (
                    'ck_users_bool_in_app_enabled',
                    'ck_users_bool_email_enabled',
                    'ck_users_bool_push_enabled',
                    'ck_users_contact',
                    'ck_files_size',
                    'ck_rooms_rent_price',
                    'ck_rooms_deposit_amount',
                    'ck_rooms_area',
                    'ck_rooms_capacity',
                    'ck_house_services_default_unit_price',
                    'ck_house_services_bool_active',
                    'ck_room_services_unit_price_override',
                    'ck_room_services_bool_active',
                    'ck_post_images_position',
                    'ck_rep_history_bool',
                    'ck_contract_templates_bool_active',
                    'ck_roommate_profiles_budget_min',
                    'ck_roommate_profiles_budget_max',
                    'ck_roommate_profiles_budget',
                    'ck_roommate_profiles_bool_active',
                    'ck_lifestyle_criteria_bool_active',
                    'ck_profile_lifestyles_bool_is_mandatory',
                    'ck_profile_lifestyles_importance',
                    'ck_invoice_items_position',
                    'ck_reviews_rating',
                    'ck_conversation_participants_bool_muted',
                    'ck_conversation_participants_bool_archived',
                    'ck_conversation_participants_bool_deleted',
                    'ck_notifications_bool_is_read'
                )))
        ORDER BY CASE WHEN CONSTRAINT_TYPE = 'FOREIGN KEY' THEN 0 ELSE 1 END,
            TABLE_NAME, CONSTRAINT_NAME;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    IF DATABASE() IS NULL OR
        (SELECT COUNT(*) FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('users','rooms','contracts')) <> 3 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Select the Troday database before applying V003';
    END IF;
    OPEN targets;
    drop_loop: LOOP
        FETCH targets INTO target_table, target_constraint, target_type;
        IF done THEN LEAVE drop_loop; END IF;
        SET @troday_constraint_ddl = CONCAT(
            'ALTER TABLE `', REPLACE(target_table, '`', '``'), '` DROP ',
            IF(target_type = 'FOREIGN KEY', 'FOREIGN KEY', 'CHECK'),
            ' `', REPLACE(target_constraint, '`', '``'), '`');
        PREPARE troday_constraint_statement FROM @troday_constraint_ddl;
        EXECUTE troday_constraint_statement;
        DEALLOCATE PREPARE troday_constraint_statement;
    END LOOP;
    CLOSE targets;
END$$
CALL _troday_migrate_constraints_v003()$$
DROP PROCEDURE _troday_migrate_constraints_v003$$
DELIMITER ;
SET @troday_constraint_ddl = NULL;
