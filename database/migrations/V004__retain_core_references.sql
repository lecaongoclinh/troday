-- V004 supersedes the FK-free policy of V003. Apply explicitly to the selected Troday database.
-- Preflight checks all core references before any constraint is changed. No row/column/index deletion.
-- Can upgrade the original schema, V003, or an already-current database; can be re-run.
SET @troday_core_foreign_keys = '[
  {
    "table": "users",
    "name": "fk_users_locked_by",
    "ddl": "ALTER TABLE `users` ADD CONSTRAINT `fk_users_locked_by` FOREIGN KEY (`locked_by_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `users` c WHERE c.`locked_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`locked_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "tenants",
    "name": "fk_tenants_user",
    "ddl": "ALTER TABLE `tenants` ADD CONSTRAINT `fk_tenants_user` FOREIGN KEY (`id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `tenants` c WHERE c.`id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "landlords",
    "name": "fk_landlords_user",
    "ddl": "ALTER TABLE `landlords` ADD CONSTRAINT `fk_landlords_user` FOREIGN KEY (`id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `landlords` c WHERE c.`id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "admins",
    "name": "fk_admins_user",
    "ddl": "ALTER TABLE `admins` ADD CONSTRAINT `fk_admins_user` FOREIGN KEY (`id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `admins` c WHERE c.`id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "personal_profiles",
    "name": "fk_profiles_user",
    "ddl": "ALTER TABLE `personal_profiles` ADD CONSTRAINT `fk_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `personal_profiles` c WHERE c.`user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "personal_profiles",
    "name": "fk_profiles_avatar",
    "ddl": "ALTER TABLE `personal_profiles` ADD CONSTRAINT `fk_profiles_avatar` FOREIGN KEY (`avatar_file_id`) REFERENCES `files` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `personal_profiles` c WHERE c.`avatar_file_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `files` p WHERE p.`id`=c.`avatar_file_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "files",
    "name": "fk_files_owner_user_id",
    "ddl": "ALTER TABLE `files` ADD CONSTRAINT `fk_files_owner_user_id` FOREIGN KEY (`owner_user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `files` c WHERE c.`owner_user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`owner_user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "files",
    "name": "fk_files_report_id",
    "ddl": "ALTER TABLE `files` ADD CONSTRAINT `fk_files_report_id` FOREIGN KEY (`report_id`) REFERENCES `reports` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `files` c WHERE c.`report_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `reports` p WHERE p.`id`=c.`report_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "files",
    "name": "fk_files_chat_message_id",
    "ddl": "ALTER TABLE `files` ADD CONSTRAINT `fk_files_chat_message_id` FOREIGN KEY (`chat_message_id`) REFERENCES `chat_messages` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `files` c WHERE c.`chat_message_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `chat_messages` p WHERE p.`id`=c.`chat_message_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "files",
    "name": "fk_files_landlord_verification_id",
    "ddl": "ALTER TABLE `files` ADD CONSTRAINT `fk_files_landlord_verification_id` FOREIGN KEY (`landlord_verification_id`) REFERENCES `landlord_verifications` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `files` c WHERE c.`landlord_verification_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `landlord_verifications` p WHERE p.`id`=c.`landlord_verification_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "landlord_verifications",
    "name": "fk_landlord_applicant",
    "ddl": "ALTER TABLE `landlord_verifications` ADD CONSTRAINT `fk_landlord_applicant` FOREIGN KEY (`applicant_user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `landlord_verifications` c WHERE c.`applicant_user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`applicant_user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "landlord_verifications",
    "name": "fk_landlord_identity",
    "ddl": "ALTER TABLE `landlord_verifications` ADD CONSTRAINT `fk_landlord_identity` FOREIGN KEY (`identity_file_id`) REFERENCES `files` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `landlord_verifications` c WHERE c.`identity_file_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `files` p WHERE p.`id`=c.`identity_file_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "landlord_verifications",
    "name": "fk_landlord_reviewer",
    "ddl": "ALTER TABLE `landlord_verifications` ADD CONSTRAINT `fk_landlord_reviewer` FOREIGN KEY (`reviewed_by_id`) REFERENCES `admins` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `landlord_verifications` c WHERE c.`reviewed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `admins` p WHERE p.`id`=c.`reviewed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "tenant_identity_verifications",
    "name": "fk_identity_tenant",
    "ddl": "ALTER TABLE `tenant_identity_verifications` ADD CONSTRAINT `fk_identity_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `tenant_identity_verifications` c WHERE c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "tenant_identity_verifications",
    "name": "fk_identity_file",
    "ddl": "ALTER TABLE `tenant_identity_verifications` ADD CONSTRAINT `fk_identity_file` FOREIGN KEY (`identity_file_id`) REFERENCES `files` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `tenant_identity_verifications` c WHERE c.`identity_file_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `files` p WHERE p.`id`=c.`identity_file_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "tenant_identity_verifications",
    "name": "fk_identity_reviewer",
    "ddl": "ALTER TABLE `tenant_identity_verifications` ADD CONSTRAINT `fk_identity_reviewer` FOREIGN KEY (`reviewed_by_id`) REFERENCES `admins` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `tenant_identity_verifications` c WHERE c.`reviewed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `admins` p WHERE p.`id`=c.`reviewed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "auth_sessions",
    "name": "fk_sessions_user",
    "ddl": "ALTER TABLE `auth_sessions` ADD CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `auth_sessions` c WHERE c.`user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "verification_tokens",
    "name": "fk_tokens_user",
    "ddl": "ALTER TABLE `verification_tokens` ADD CONSTRAINT `fk_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `verification_tokens` c WHERE c.`user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "verification_tokens",
    "name": "fk_tokens_occupant",
    "ddl": "ALTER TABLE `verification_tokens` ADD CONSTRAINT `fk_tokens_occupant` FOREIGN KEY (`target_room_tenant_id`) REFERENCES `room_tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `verification_tokens` c WHERE c.`target_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`id`=c.`target_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "rental_houses",
    "name": "fk_houses_landlord",
    "ddl": "ALTER TABLE `rental_houses` ADD CONSTRAINT `fk_houses_landlord` FOREIGN KEY (`landlord_id`) REFERENCES `landlords` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `rental_houses` c WHERE c.`landlord_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `landlords` p WHERE p.`id`=c.`landlord_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "rooms",
    "name": "fk_rooms_house",
    "ddl": "ALTER TABLE `rooms` ADD CONSTRAINT `fk_rooms_house` FOREIGN KEY (`house_id`) REFERENCES `rental_houses` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `rooms` c WHERE c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_houses` p WHERE p.`id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "house_services",
    "name": "fk_house_services_house",
    "ddl": "ALTER TABLE `house_services` ADD CONSTRAINT `fk_house_services_house` FOREIGN KEY (`house_id`) REFERENCES `rental_houses` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `house_services` c WHERE c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_houses` p WHERE p.`id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "house_services",
    "name": "fk_house_services_catalog",
    "ddl": "ALTER TABLE `house_services` ADD CONSTRAINT `fk_house_services_catalog` FOREIGN KEY (`catalog_service_id`) REFERENCES `rental_services` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `house_services` c WHERE c.`catalog_service_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_services` p WHERE p.`id`=c.`catalog_service_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_services",
    "name": "fk_room_services_room_house",
    "ddl": "ALTER TABLE `room_services` ADD CONSTRAINT `fk_room_services_room_house` FOREIGN KEY (`room_id`, `house_id`) REFERENCES `rooms` (`id`, `house_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_services` c WHERE c.`room_id` IS NOT NULL AND c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rooms` p WHERE p.`id`=c.`room_id` AND p.`house_id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_services",
    "name": "fk_room_services_house_service",
    "ddl": "ALTER TABLE `room_services` ADD CONSTRAINT `fk_room_services_house_service` FOREIGN KEY (`house_service_id`, `house_id`) REFERENCES `house_services` (`id`, `house_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_services` c WHERE c.`house_service_id` IS NOT NULL AND c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `house_services` p WHERE p.`id`=c.`house_service_id` AND p.`house_id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "posts",
    "name": "fk_posts_house_owner",
    "ddl": "ALTER TABLE `posts` ADD CONSTRAINT `fk_posts_house_owner` FOREIGN KEY (`house_id`, `landlord_id`) REFERENCES `rental_houses` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `posts` c WHERE c.`house_id` IS NOT NULL AND c.`landlord_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_houses` p WHERE p.`id`=c.`house_id` AND p.`landlord_id`=c.`landlord_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "posts",
    "name": "fk_posts_room_house",
    "ddl": "ALTER TABLE `posts` ADD CONSTRAINT `fk_posts_room_house` FOREIGN KEY (`room_id`, `house_id`) REFERENCES `rooms` (`id`, `house_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `posts` c WHERE c.`room_id` IS NOT NULL AND c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rooms` p WHERE p.`id`=c.`room_id` AND p.`house_id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "posts",
    "name": "fk_posts_reviewer",
    "ddl": "ALTER TABLE `posts` ADD CONSTRAINT `fk_posts_reviewer` FOREIGN KEY (`reviewed_by_id`) REFERENCES `admins` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `posts` c WHERE c.`reviewed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `admins` p WHERE p.`id`=c.`reviewed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "posts",
    "name": "fk_posts_hidden_by",
    "ddl": "ALTER TABLE `posts` ADD CONSTRAINT `fk_posts_hidden_by` FOREIGN KEY (`hidden_by_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `posts` c WHERE c.`hidden_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`hidden_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "post_images",
    "name": "fk_post_images_post",
    "ddl": "ALTER TABLE `post_images` ADD CONSTRAINT `fk_post_images_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `post_images` c WHERE c.`post_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`post_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "post_images",
    "name": "fk_post_images_file",
    "ddl": "ALTER TABLE `post_images` ADD CONSTRAINT `fk_post_images_file` FOREIGN KEY (`file_id`) REFERENCES `files` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `post_images` c WHERE c.`file_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `files` p WHERE p.`id`=c.`file_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "post_amenities",
    "name": "fk_post_amenities_post",
    "ddl": "ALTER TABLE `post_amenities` ADD CONSTRAINT `fk_post_amenities_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `post_amenities` c WHERE c.`post_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`post_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "favorite_posts",
    "name": "fk_favorites_user",
    "ddl": "ALTER TABLE `favorite_posts` ADD CONSTRAINT `fk_favorites_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `favorite_posts` c WHERE c.`user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "favorite_posts",
    "name": "fk_favorites_post",
    "ddl": "ALTER TABLE `favorite_posts` ADD CONSTRAINT `fk_favorites_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `favorite_posts` c WHERE c.`post_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`post_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_requests",
    "name": "fk_viewings_room_house",
    "ddl": "ALTER TABLE `room_viewing_requests` ADD CONSTRAINT `fk_viewings_room_house` FOREIGN KEY (`room_id`, `house_id`) REFERENCES `rooms` (`id`, `house_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_requests` c WHERE c.`room_id` IS NOT NULL AND c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rooms` p WHERE p.`id`=c.`room_id` AND p.`house_id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_requests",
    "name": "fk_viewings_house_owner",
    "ddl": "ALTER TABLE `room_viewing_requests` ADD CONSTRAINT `fk_viewings_house_owner` FOREIGN KEY (`house_id`, `created_by_id`) REFERENCES `rental_houses` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_requests` c WHERE c.`house_id` IS NOT NULL AND c.`created_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_houses` p WHERE p.`id`=c.`house_id` AND p.`landlord_id`=c.`created_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_requests",
    "name": "fk_viewings_conversation_room",
    "ddl": "ALTER TABLE `room_viewing_requests` ADD CONSTRAINT `fk_viewings_conversation_room` FOREIGN KEY (`conversation_id`, `room_id`) REFERENCES `conversations` (`id`, `room_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_requests` c WHERE c.`conversation_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversations` p WHERE p.`id`=c.`conversation_id` AND p.`room_id`=c.`room_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_requests",
    "name": "fk_viewings_conversation_tenant",
    "ddl": "ALTER TABLE `room_viewing_requests` ADD CONSTRAINT `fk_viewings_conversation_tenant` FOREIGN KEY (`conversation_id`, `tenant_id`) REFERENCES `conversation_participants` (`conversation_id`, `user_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_requests` c WHERE c.`conversation_id` IS NOT NULL AND c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversation_participants` p WHERE p.`conversation_id`=c.`conversation_id` AND p.`user_id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_requests",
    "name": "fk_viewings_conversation_creator",
    "ddl": "ALTER TABLE `room_viewing_requests` ADD CONSTRAINT `fk_viewings_conversation_creator` FOREIGN KEY (`conversation_id`, `created_by_id`) REFERENCES `conversation_participants` (`conversation_id`, `user_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_requests` c WHERE c.`conversation_id` IS NOT NULL AND c.`created_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversation_participants` p WHERE p.`conversation_id`=c.`conversation_id` AND p.`user_id`=c.`created_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_requests",
    "name": "fk_viewings_attendance",
    "ddl": "ALTER TABLE `room_viewing_requests` ADD CONSTRAINT `fk_viewings_attendance` FOREIGN KEY (`attendance_confirmed_by_id`) REFERENCES `landlords` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_requests` c WHERE c.`attendance_confirmed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `landlords` p WHERE p.`id`=c.`attendance_confirmed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_requests",
    "name": "fk_viewings_rental_decider",
    "ddl": "ALTER TABLE `room_viewing_requests` ADD CONSTRAINT `fk_viewings_rental_decider` FOREIGN KEY (`rental_decided_by_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_requests` c WHERE c.`rental_decided_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`rental_decided_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_requests",
    "name": "fk_viewings_cancelled_by",
    "ddl": "ALTER TABLE `room_viewing_requests` ADD CONSTRAINT `fk_viewings_cancelled_by` FOREIGN KEY (`cancelled_by_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_requests` c WHERE c.`cancelled_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`cancelled_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_templates",
    "name": "fk_templates_creator",
    "ddl": "ALTER TABLE `contract_templates` ADD CONSTRAINT `fk_templates_creator` FOREIGN KEY (`created_by_id`) REFERENCES `admins` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_templates` c WHERE c.`created_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `admins` p WHERE p.`id`=c.`created_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_room_house",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_room_house` FOREIGN KEY (`room_id`, `house_id`) REFERENCES `rooms` (`id`, `house_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`room_id` IS NOT NULL AND c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rooms` p WHERE p.`id`=c.`room_id` AND p.`house_id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_house_owner",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_house_owner` FOREIGN KEY (`house_id`, `landlord_id`) REFERENCES `rental_houses` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`house_id` IS NOT NULL AND c.`landlord_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_houses` p WHERE p.`id`=c.`house_id` AND p.`landlord_id`=c.`landlord_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_viewing_tenant",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_viewing_tenant` FOREIGN KEY (`viewing_id`, `room_id`, `viewing_tenant_id`) REFERENCES `room_viewing_requests` (`id`, `room_id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`viewing_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND c.`viewing_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_viewing_requests` p WHERE p.`id`=c.`viewing_id` AND p.`room_id`=c.`room_id` AND p.`tenant_id`=c.`viewing_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_previous",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_previous` FOREIGN KEY (`previous_contract_id`) REFERENCES `contracts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`previous_contract_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`previous_contract_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_paper",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_paper` FOREIGN KEY (`paper_document_file_id`) REFERENCES `files` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`paper_document_file_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `files` p WHERE p.`id`=c.`paper_document_file_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_representative",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_representative` FOREIGN KEY (`id`, `representative_room_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`id` IS NOT NULL AND c.`representative_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`id` AND p.`id`=c.`representative_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_initial_representative",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_initial_representative` FOREIGN KEY (`id`, `initial_representative_room_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`id` IS NOT NULL AND c.`initial_representative_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`id` AND p.`id`=c.`initial_representative_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_viewing_initial_rep",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_viewing_initial_rep` FOREIGN KEY (`id`, `initial_representative_room_tenant_id`, `viewing_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`id` IS NOT NULL AND c.`initial_representative_room_tenant_id` IS NOT NULL AND c.`viewing_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`id` AND p.`id`=c.`initial_representative_room_tenant_id` AND p.`tenant_id`=c.`viewing_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contracts",
    "name": "fk_contract_current_revision",
    "ddl": "ALTER TABLE `contracts` ADD CONSTRAINT `fk_contract_current_revision` FOREIGN KEY (`id`, `current_revision_id`) REFERENCES `contract_revisions` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contracts` c WHERE c.`id` IS NOT NULL AND c.`current_revision_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contract_revisions` p WHERE p.`contract_id`=c.`id` AND p.`id`=c.`current_revision_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_tenants",
    "name": "fk_occupants_contract_room",
    "ddl": "ALTER TABLE `room_tenants` ADD CONSTRAINT `fk_occupants_contract_room` FOREIGN KEY (`contract_id`, `room_id`) REFERENCES `contracts` (`id`, `room_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_tenants` c WHERE c.`contract_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`room_id`=c.`room_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_tenants",
    "name": "fk_occupants_tenant",
    "ddl": "ALTER TABLE `room_tenants` ADD CONSTRAINT `fk_occupants_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_tenants` c WHERE c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_tenants",
    "name": "fk_occupants_approved_join",
    "ddl": "ALTER TABLE `room_tenants` ADD CONSTRAINT `fk_occupants_approved_join` FOREIGN KEY (`join_request_id`, `contract_id`, `tenant_id`) REFERENCES `occupant_join_requests` (`id`, `contract_id`, `applicant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_tenants` c WHERE c.`join_request_id` IS NOT NULL AND c.`contract_id` IS NOT NULL AND c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `occupant_join_requests` p WHERE p.`id`=c.`join_request_id` AND p.`contract_id`=c.`contract_id` AND p.`applicant_id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_tenants",
    "name": "fk_occupants_move_in_owner",
    "ddl": "ALTER TABLE `room_tenants` ADD CONSTRAINT `fk_occupants_move_in_owner` FOREIGN KEY (`contract_id`, `move_in_confirmed_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_tenants` c WHERE c.`contract_id` IS NOT NULL AND c.`move_in_confirmed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`move_in_confirmed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_tenants",
    "name": "fk_occupants_move_out_owner",
    "ddl": "ALTER TABLE `room_tenants` ADD CONSTRAINT `fk_occupants_move_out_owner` FOREIGN KEY (`contract_id`, `move_out_confirmed_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_tenants` c WHERE c.`contract_id` IS NOT NULL AND c.`move_out_confirmed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`move_out_confirmed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_tenants",
    "name": "fk_occupants_linked_by",
    "ddl": "ALTER TABLE `room_tenants` ADD CONSTRAINT `fk_occupants_linked_by` FOREIGN KEY (`account_linked_by_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_tenants` c WHERE c.`account_linked_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`account_linked_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_revisions",
    "name": "fk_revisions_template",
    "ddl": "ALTER TABLE `contract_revisions` ADD CONSTRAINT `fk_revisions_template` FOREIGN KEY (`template_id`) REFERENCES `contract_templates` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_revisions` c WHERE c.`template_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contract_templates` p WHERE p.`id`=c.`template_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_revisions",
    "name": "fk_revisions_creator",
    "ddl": "ALTER TABLE `contract_revisions` ADD CONSTRAINT `fk_revisions_creator` FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_revisions` c WHERE c.`created_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`created_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_revisions",
    "name": "fk_revisions_representative",
    "ddl": "ALTER TABLE `contract_revisions` ADD CONSTRAINT `fk_revisions_representative` FOREIGN KEY (`contract_id`, `representative_room_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_revisions` c WHERE c.`contract_id` IS NOT NULL AND c.`representative_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`representative_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_revisions",
    "name": "fk_revisions_landlord_confirmation",
    "ddl": "ALTER TABLE `contract_revisions` ADD CONSTRAINT `fk_revisions_landlord_confirmation` FOREIGN KEY (`contract_id`, `landlord_confirmed_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_revisions` c WHERE c.`contract_id` IS NOT NULL AND c.`landlord_confirmed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`landlord_confirmed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_revisions",
    "name": "fk_revisions_tenant_confirmation",
    "ddl": "ALTER TABLE `contract_revisions` ADD CONSTRAINT `fk_revisions_tenant_confirmation` FOREIGN KEY (`representative_room_tenant_id`, `tenant_confirmed_by_id`) REFERENCES `room_tenants` (`id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_revisions` c WHERE c.`representative_room_tenant_id` IS NOT NULL AND c.`tenant_confirmed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`id`=c.`representative_room_tenant_id` AND p.`tenant_id`=c.`tenant_confirmed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_revisions",
    "name": "fk_revisions_document",
    "ddl": "ALTER TABLE `contract_revisions` ADD CONSTRAINT `fk_revisions_document` FOREIGN KEY (`document_file_id`) REFERENCES `files` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_revisions` c WHERE c.`document_file_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `files` p WHERE p.`id`=c.`document_file_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_requester",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_requester` FOREIGN KEY (`representative_room_tenant_id`, `requested_by_id`) REFERENCES `room_tenants` (`id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`representative_room_tenant_id` IS NOT NULL AND c.`requested_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`id`=c.`representative_room_tenant_id` AND p.`tenant_id`=c.`requested_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_representative",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_representative` FOREIGN KEY (`contract_id`, `representative_room_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`contract_id` IS NOT NULL AND c.`representative_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`representative_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_base_revision_id",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_base_revision_id` FOREIGN KEY (`contract_id`, `base_revision_id`) REFERENCES `contract_revisions` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`contract_id` IS NOT NULL AND c.`base_revision_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contract_revisions` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`base_revision_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_proposed_revision_id",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_proposed_revision_id` FOREIGN KEY (`contract_id`, `proposed_revision_id`) REFERENCES `contract_revisions` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`contract_id` IS NOT NULL AND c.`proposed_revision_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contract_revisions` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`proposed_revision_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_target",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_target` FOREIGN KEY (`target_room_id`) REFERENCES `rooms` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`target_room_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rooms` p WHERE p.`id`=c.`target_room_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_result",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_result` FOREIGN KEY (`result_contract_id`, `target_room_id`, `contract_id`) REFERENCES `contracts` (`id`, `room_id`, `previous_contract_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`result_contract_id` IS NOT NULL AND c.`target_room_id` IS NOT NULL AND c.`contract_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`result_contract_id` AND p.`room_id`=c.`target_room_id` AND p.`previous_contract_id`=c.`contract_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_reviewer",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_reviewer` FOREIGN KEY (`contract_id`, `reviewed_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`contract_id` IS NOT NULL AND c.`reviewed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`reviewed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_tenant_confirmation",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_tenant_confirmation` FOREIGN KEY (`representative_room_tenant_id`, `tenant_confirmed_by_id`) REFERENCES `room_tenants` (`id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`representative_room_tenant_id` IS NOT NULL AND c.`tenant_confirmed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`id`=c.`representative_room_tenant_id` AND p.`tenant_id`=c.`tenant_confirmed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_applier",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_applier` FOREIGN KEY (`contract_id`, `applied_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`contract_id` IS NOT NULL AND c.`applied_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`applied_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "occupant_join_requests",
    "name": "fk_join_source_roommate",
    "ddl": "ALTER TABLE `occupant_join_requests` ADD CONSTRAINT `fk_join_source_roommate` FOREIGN KEY (`source_roommate_request_id`, `contract_id`) REFERENCES `roommate_requests` (`id`, `target_contract_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `occupant_join_requests` c WHERE c.`source_roommate_request_id` IS NOT NULL AND c.`contract_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `roommate_requests` p WHERE p.`id`=c.`source_roommate_request_id` AND p.`target_contract_id`=c.`contract_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "occupant_join_requests",
    "name": "fk_join_applicant",
    "ddl": "ALTER TABLE `occupant_join_requests` ADD CONSTRAINT `fk_join_applicant` FOREIGN KEY (`applicant_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `occupant_join_requests` c WHERE c.`applicant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`applicant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "occupant_join_requests",
    "name": "fk_join_requester",
    "ddl": "ALTER TABLE `occupant_join_requests` ADD CONSTRAINT `fk_join_requester` FOREIGN KEY (`requested_by_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `occupant_join_requests` c WHERE c.`requested_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`requested_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "occupant_join_requests",
    "name": "fk_join_representative",
    "ddl": "ALTER TABLE `occupant_join_requests` ADD CONSTRAINT `fk_join_representative` FOREIGN KEY (`contract_id`, `representative_room_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `occupant_join_requests` c WHERE c.`contract_id` IS NOT NULL AND c.`representative_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`representative_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "occupant_join_requests",
    "name": "fk_join_representative_consent",
    "ddl": "ALTER TABLE `occupant_join_requests` ADD CONSTRAINT `fk_join_representative_consent` FOREIGN KEY (`representative_room_tenant_id`, `representative_consented_by_id`) REFERENCES `room_tenants` (`id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `occupant_join_requests` c WHERE c.`representative_room_tenant_id` IS NOT NULL AND c.`representative_consented_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`id`=c.`representative_room_tenant_id` AND p.`tenant_id`=c.`representative_consented_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "occupant_join_requests",
    "name": "fk_join_reviewer",
    "ddl": "ALTER TABLE `occupant_join_requests` ADD CONSTRAINT `fk_join_reviewer` FOREIGN KEY (`contract_id`, `reviewed_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `occupant_join_requests` c WHERE c.`contract_id` IS NOT NULL AND c.`reviewed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`reviewed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "occupant_join_requests",
    "name": "fk_join_completed",
    "ddl": "ALTER TABLE `occupant_join_requests` ADD CONSTRAINT `fk_join_completed` FOREIGN KEY (`id`, `contract_id`, `applicant_id`, `completed_room_tenant_id`) REFERENCES `room_tenants` (`join_request_id`, `contract_id`, `tenant_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `occupant_join_requests` c WHERE c.`id` IS NOT NULL AND c.`contract_id` IS NOT NULL AND c.`applicant_id` IS NOT NULL AND c.`completed_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`join_request_id`=c.`id` AND p.`contract_id`=c.`contract_id` AND p.`tenant_id`=c.`applicant_id` AND p.`id`=c.`completed_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "roommate_profiles",
    "name": "fk_roommate_profile_tenant",
    "ddl": "ALTER TABLE `roommate_profiles` ADD CONSTRAINT `fk_roommate_profile_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `roommate_profiles` c WHERE c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "roommate_profiles",
    "name": "fk_roommate_profile_stay",
    "ddl": "ALTER TABLE `roommate_profiles` ADD CONSTRAINT `fk_roommate_profile_stay` FOREIGN KEY (`current_room_tenant_id`, `tenant_id`) REFERENCES `room_tenants` (`id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `roommate_profiles` c WHERE c.`current_room_tenant_id` IS NOT NULL AND c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`id`=c.`current_room_tenant_id` AND p.`tenant_id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "profile_lifestyles",
    "name": "fk_profile_lifestyle_profile",
    "ddl": "ALTER TABLE `profile_lifestyles` ADD CONSTRAINT `fk_profile_lifestyle_profile` FOREIGN KEY (`profile_id`) REFERENCES `roommate_profiles` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `profile_lifestyles` c WHERE c.`profile_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `roommate_profiles` p WHERE p.`id`=c.`profile_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "profile_lifestyles",
    "name": "fk_profile_lifestyle_criterion",
    "ddl": "ALTER TABLE `profile_lifestyles` ADD CONSTRAINT `fk_profile_lifestyle_criterion` FOREIGN KEY (`criterion_id`) REFERENCES `lifestyle_criteria` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `profile_lifestyles` c WHERE c.`criterion_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `lifestyle_criteria` p WHERE p.`id`=c.`criterion_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "roommate_requests",
    "name": "fk_roommate_request_sender",
    "ddl": "ALTER TABLE `roommate_requests` ADD CONSTRAINT `fk_roommate_request_sender` FOREIGN KEY (`sender_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `roommate_requests` c WHERE c.`sender_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`sender_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "roommate_requests",
    "name": "fk_roommate_request_receiver",
    "ddl": "ALTER TABLE `roommate_requests` ADD CONSTRAINT `fk_roommate_request_receiver` FOREIGN KEY (`receiver_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `roommate_requests` c WHERE c.`receiver_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`receiver_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "roommate_requests",
    "name": "fk_roommate_request_contract",
    "ddl": "ALTER TABLE `roommate_requests` ADD CONSTRAINT `fk_roommate_request_contract` FOREIGN KEY (`target_contract_id`) REFERENCES `contracts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `roommate_requests` c WHERE c.`target_contract_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`target_contract_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoices",
    "name": "fk_invoice_contract_room",
    "ddl": "ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoice_contract_room` FOREIGN KEY (`contract_id`, `room_id`) REFERENCES `contracts` (`id`, `room_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoices` c WHERE c.`contract_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`room_id`=c.`room_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoices",
    "name": "fk_invoice_revision",
    "ddl": "ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoice_revision` FOREIGN KEY (`contract_id`, `contract_revision_id`) REFERENCES `contract_revisions` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoices` c WHERE c.`contract_id` IS NOT NULL AND c.`contract_revision_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contract_revisions` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`contract_revision_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoices",
    "name": "fk_invoice_payer",
    "ddl": "ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoice_payer` FOREIGN KEY (`contract_id`, `payer_room_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoices` c WHERE c.`contract_id` IS NOT NULL AND c.`payer_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`payer_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoices",
    "name": "fk_invoice_replacement",
    "ddl": "ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoice_replacement` FOREIGN KEY (`replacement_of_id`, `contract_id`, `billing_period`) REFERENCES `invoices` (`id`, `contract_id`, `billing_period`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoices` c WHERE c.`replacement_of_id` IS NOT NULL AND c.`contract_id` IS NOT NULL AND c.`billing_period` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `invoices` p WHERE p.`id`=c.`replacement_of_id` AND p.`contract_id`=c.`contract_id` AND p.`billing_period`=c.`billing_period`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoices",
    "name": "fk_invoice_created_by_id",
    "ddl": "ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoice_created_by_id` FOREIGN KEY (`created_by_id`) REFERENCES `landlords` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoices` c WHERE c.`created_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `landlords` p WHERE p.`id`=c.`created_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoices",
    "name": "fk_invoice_paid_by_id",
    "ddl": "ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoice_paid_by_id` FOREIGN KEY (`paid_by_id`) REFERENCES `landlords` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoices` c WHERE c.`paid_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `landlords` p WHERE p.`id`=c.`paid_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoices",
    "name": "fk_invoice_cancelled_by_id",
    "ddl": "ALTER TABLE `invoices` ADD CONSTRAINT `fk_invoice_cancelled_by_id` FOREIGN KEY (`cancelled_by_id`) REFERENCES `landlords` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoices` c WHERE c.`cancelled_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `landlords` p WHERE p.`id`=c.`cancelled_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoice_items",
    "name": "fk_invoice_items_invoice_room",
    "ddl": "ALTER TABLE `invoice_items` ADD CONSTRAINT `fk_invoice_items_invoice_room` FOREIGN KEY (`invoice_id`, `room_id`) REFERENCES `invoices` (`id`, `room_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoice_items` c WHERE c.`invoice_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `invoices` p WHERE p.`id`=c.`invoice_id` AND p.`room_id`=c.`room_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "invoice_items",
    "name": "fk_invoice_items_room_service",
    "ddl": "ALTER TABLE `invoice_items` ADD CONSTRAINT `fk_invoice_items_room_service` FOREIGN KEY (`room_service_id`, `room_id`) REFERENCES `room_services` (`id`, `room_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `invoice_items` c WHERE c.`room_service_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_services` p WHERE p.`id`=c.`room_service_id` AND p.`room_id`=c.`room_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "reviews",
    "name": "fk_review_stay",
    "ddl": "ALTER TABLE `reviews` ADD CONSTRAINT `fk_review_stay` FOREIGN KEY (`room_tenant_id`, `contract_id`, `room_id`, `reviewer_id`) REFERENCES `room_tenants` (`id`, `contract_id`, `room_id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `reviews` c WHERE c.`room_tenant_id` IS NOT NULL AND c.`contract_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND c.`reviewer_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`id`=c.`room_tenant_id` AND p.`contract_id`=c.`contract_id` AND p.`room_id`=c.`room_id` AND p.`tenant_id`=c.`reviewer_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "reviews",
    "name": "fk_review_hidden_by",
    "ddl": "ALTER TABLE `reviews` ADD CONSTRAINT `fk_review_hidden_by` FOREIGN KEY (`hidden_by_id`) REFERENCES `admins` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `reviews` c WHERE c.`hidden_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `admins` p WHERE p.`id`=c.`hidden_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "conversations",
    "name": "fk_conversation_post_room",
    "ddl": "ALTER TABLE `conversations` ADD CONSTRAINT `fk_conversation_post_room` FOREIGN KEY (`post_id`, `room_id`) REFERENCES `posts` (`id`, `room_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `conversations` c WHERE c.`post_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`post_id` AND p.`room_id`=c.`room_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "conversations",
    "name": "fk_conversation_roommate",
    "ddl": "ALTER TABLE `conversations` ADD CONSTRAINT `fk_conversation_roommate` FOREIGN KEY (`roommate_request_id`) REFERENCES `roommate_requests` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `conversations` c WHERE c.`roommate_request_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `roommate_requests` p WHERE p.`id`=c.`roommate_request_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "conversations",
    "name": "fk_conversation_last_message",
    "ddl": "ALTER TABLE `conversations` ADD CONSTRAINT `fk_conversation_last_message` FOREIGN KEY (`id`, `last_message_id`) REFERENCES `chat_messages` (`conversation_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `conversations` c WHERE c.`id` IS NOT NULL AND c.`last_message_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `chat_messages` p WHERE p.`conversation_id`=c.`id` AND p.`id`=c.`last_message_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "conversation_participants",
    "name": "fk_participants_conversation",
    "ddl": "ALTER TABLE `conversation_participants` ADD CONSTRAINT `fk_participants_conversation` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `conversation_participants` c WHERE c.`conversation_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversations` p WHERE p.`id`=c.`conversation_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "conversation_participants",
    "name": "fk_participants_user",
    "ddl": "ALTER TABLE `conversation_participants` ADD CONSTRAINT `fk_participants_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `conversation_participants` c WHERE c.`user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "chat_messages",
    "name": "fk_messages_participant",
    "ddl": "ALTER TABLE `chat_messages` ADD CONSTRAINT `fk_messages_participant` FOREIGN KEY (`conversation_id`, `sender_id`) REFERENCES `conversation_participants` (`conversation_id`, `user_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `chat_messages` c WHERE c.`conversation_id` IS NOT NULL AND c.`sender_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversation_participants` p WHERE p.`conversation_id`=c.`conversation_id` AND p.`user_id`=c.`sender_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "chat_messages",
    "name": "fk_messages_shared_post",
    "ddl": "ALTER TABLE `chat_messages` ADD CONSTRAINT `fk_messages_shared_post` FOREIGN KEY (`shared_post_id`) REFERENCES `posts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `chat_messages` c WHERE c.`shared_post_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`shared_post_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "notifications",
    "name": "fk_notifications_user",
    "ddl": "ALTER TABLE `notifications` ADD CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `notifications` c WHERE c.`user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "reports",
    "name": "fk_reports_reporter_id",
    "ddl": "ALTER TABLE `reports` ADD CONSTRAINT `fk_reports_reporter_id` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `reports` c WHERE c.`reporter_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`reporter_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "reports",
    "name": "fk_reports_reported_user_id",
    "ddl": "ALTER TABLE `reports` ADD CONSTRAINT `fk_reports_reported_user_id` FOREIGN KEY (`reported_user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `reports` c WHERE c.`reported_user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`reported_user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "reports",
    "name": "fk_reports_reported_post_id",
    "ddl": "ALTER TABLE `reports` ADD CONSTRAINT `fk_reports_reported_post_id` FOREIGN KEY (`reported_post_id`) REFERENCES `posts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `reports` c WHERE c.`reported_post_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`reported_post_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "reports",
    "name": "fk_reports_contract_id",
    "ddl": "ALTER TABLE `reports` ADD CONSTRAINT `fk_reports_contract_id` FOREIGN KEY (`contract_id`) REFERENCES `contracts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `reports` c WHERE c.`contract_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "reports",
    "name": "fk_reports_roommate_request_id",
    "ddl": "ALTER TABLE `reports` ADD CONSTRAINT `fk_reports_roommate_request_id` FOREIGN KEY (`roommate_request_id`) REFERENCES `roommate_requests` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `reports` c WHERE c.`roommate_request_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `roommate_requests` p WHERE p.`id`=c.`roommate_request_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "reports",
    "name": "fk_reports_handled_by_id",
    "ddl": "ALTER TABLE `reports` ADD CONSTRAINT `fk_reports_handled_by_id` FOREIGN KEY (`handled_by_id`) REFERENCES `admins` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `reports` c WHERE c.`handled_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `admins` p WHERE p.`id`=c.`handled_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "moderation_actions",
    "name": "fk_moderation_actor_user_id",
    "ddl": "ALTER TABLE `moderation_actions` ADD CONSTRAINT `fk_moderation_actor_user_id` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `moderation_actions` c WHERE c.`actor_user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`actor_user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "moderation_actions",
    "name": "fk_moderation_target_user_id",
    "ddl": "ALTER TABLE `moderation_actions` ADD CONSTRAINT `fk_moderation_target_user_id` FOREIGN KEY (`target_user_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `moderation_actions` c WHERE c.`target_user_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`target_user_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "moderation_actions",
    "name": "fk_moderation_target_post_id",
    "ddl": "ALTER TABLE `moderation_actions` ADD CONSTRAINT `fk_moderation_target_post_id` FOREIGN KEY (`target_post_id`) REFERENCES `posts` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `moderation_actions` c WHERE c.`target_post_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`target_post_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "moderation_actions",
    "name": "fk_moderation_target_report_id",
    "ddl": "ALTER TABLE `moderation_actions` ADD CONSTRAINT `fk_moderation_target_report_id` FOREIGN KEY (`target_report_id`) REFERENCES `reports` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `moderation_actions` c WHERE c.`target_report_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `reports` p WHERE p.`id`=c.`target_report_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "moderation_actions",
    "name": "fk_moderation_related_report_id",
    "ddl": "ALTER TABLE `moderation_actions` ADD CONSTRAINT `fk_moderation_related_report_id` FOREIGN KEY (`related_report_id`) REFERENCES `reports` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `moderation_actions` c WHERE c.`related_report_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `reports` p WHERE p.`id`=c.`related_report_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "moderation_actions",
    "name": "fk_moderation_target_landlord_verification_id",
    "ddl": "ALTER TABLE `moderation_actions` ADD CONSTRAINT `fk_moderation_target_landlord_verification_id` FOREIGN KEY (`target_landlord_verification_id`) REFERENCES `landlord_verifications` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `moderation_actions` c WHERE c.`target_landlord_verification_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `landlord_verifications` p WHERE p.`id`=c.`target_landlord_verification_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "moderation_actions",
    "name": "fk_moderation_target_tenant_verification_id",
    "ddl": "ALTER TABLE `moderation_actions` ADD CONSTRAINT `fk_moderation_target_tenant_verification_id` FOREIGN KEY (`target_tenant_verification_id`) REFERENCES `tenant_identity_verifications` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `moderation_actions` c WHERE c.`target_tenant_verification_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenant_identity_verifications` p WHERE p.`id`=c.`target_tenant_verification_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_change_requests",
    "name": "fk_changes_cancelled_by",
    "ddl": "ALTER TABLE `contract_change_requests` ADD CONSTRAINT `fk_changes_cancelled_by` FOREIGN KEY (`cancelled_by_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_change_requests` c WHERE c.`cancelled_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`cancelled_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "occupant_join_requests",
    "name": "fk_join_cancelled_by",
    "ddl": "ALTER TABLE `occupant_join_requests` ADD CONSTRAINT `fk_join_cancelled_by` FOREIGN KEY (`cancelled_by_id`) REFERENCES `users` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `occupant_join_requests` c WHERE c.`cancelled_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `users` p WHERE p.`id`=c.`cancelled_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_member",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_member` FOREIGN KEY (`contract_id`, `room_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`contract_id` IS NOT NULL AND c.`room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_account",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_account` FOREIGN KEY (`contract_id`, `room_tenant_id`, `tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`, `tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`contract_id` IS NOT NULL AND c.`room_tenant_id` IS NOT NULL AND c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`room_tenant_id` AND p.`tenant_id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_previous",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_previous` FOREIGN KEY (`contract_id`, `previous_history_id`) REFERENCES `contract_representative_history` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`contract_id` IS NOT NULL AND c.`previous_history_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contract_representative_history` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`previous_history_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_previous_member",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_previous_member` FOREIGN KEY (`contract_id`, `previous_room_tenant_id`) REFERENCES `room_tenants` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`contract_id` IS NOT NULL AND c.`previous_room_tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_tenants` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`previous_room_tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_revision",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_revision` FOREIGN KEY (`contract_id`, `basis_revision_id`) REFERENCES `contract_revisions` (`contract_id`, `id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`contract_id` IS NOT NULL AND c.`basis_revision_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contract_revisions` p WHERE p.`contract_id`=c.`contract_id` AND p.`id`=c.`basis_revision_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_recorder",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_recorder` FOREIGN KEY (`contract_id`, `recorded_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`contract_id` IS NOT NULL AND c.`recorded_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`recorded_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_consent_recorder",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_consent_recorder` FOREIGN KEY (`contract_id`, `consent_recorded_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`contract_id` IS NOT NULL AND c.`consent_recorded_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`consent_recorded_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_ended_by",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_ended_by` FOREIGN KEY (`contract_id`, `ended_by_id`) REFERENCES `contracts` (`id`, `landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`contract_id` IS NOT NULL AND c.`ended_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `contracts` p WHERE p.`id`=c.`contract_id` AND p.`landlord_id`=c.`ended_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "contract_representative_history",
    "name": "fk_rep_history_consent_file",
    "ddl": "ALTER TABLE `contract_representative_history` ADD CONSTRAINT `fk_rep_history_consent_file` FOREIGN KEY (`consent_file_id`) REFERENCES `files` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `contract_representative_history` c WHERE c.`consent_file_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `files` p WHERE p.`id`=c.`consent_file_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_proposals",
    "name": "fk_proposal_room",
    "ddl": "ALTER TABLE `room_viewing_proposals` ADD CONSTRAINT `fk_proposal_room` FOREIGN KEY (`room_id`,`house_id`) REFERENCES `rooms` (`id`,`house_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_proposals` c WHERE c.`room_id` IS NOT NULL AND c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rooms` p WHERE p.`id`=c.`room_id` AND p.`house_id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_proposals",
    "name": "fk_proposal_owner",
    "ddl": "ALTER TABLE `room_viewing_proposals` ADD CONSTRAINT `fk_proposal_owner` FOREIGN KEY (`house_id`,`landlord_id`) REFERENCES `rental_houses` (`id`,`landlord_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_proposals` c WHERE c.`house_id` IS NOT NULL AND c.`landlord_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_houses` p WHERE p.`id`=c.`house_id` AND p.`landlord_id`=c.`landlord_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_proposals",
    "name": "fk_proposal_tenant",
    "ddl": "ALTER TABLE `room_viewing_proposals` ADD CONSTRAINT `fk_proposal_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_proposals` c WHERE c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_proposals",
    "name": "fk_proposal_conversation",
    "ddl": "ALTER TABLE `room_viewing_proposals` ADD CONSTRAINT `fk_proposal_conversation` FOREIGN KEY (`conversation_id`,`room_id`) REFERENCES `conversations` (`id`,`room_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_proposals` c WHERE c.`conversation_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversations` p WHERE p.`id`=c.`conversation_id` AND p.`room_id`=c.`room_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_proposals",
    "name": "fk_proposal_tenant_member",
    "ddl": "ALTER TABLE `room_viewing_proposals` ADD CONSTRAINT `fk_proposal_tenant_member` FOREIGN KEY (`conversation_id`,`tenant_id`) REFERENCES `conversation_participants` (`conversation_id`,`user_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_proposals` c WHERE c.`conversation_id` IS NOT NULL AND c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversation_participants` p WHERE p.`conversation_id`=c.`conversation_id` AND p.`user_id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_proposals",
    "name": "fk_proposal_owner_member",
    "ddl": "ALTER TABLE `room_viewing_proposals` ADD CONSTRAINT `fk_proposal_owner_member` FOREIGN KEY (`conversation_id`,`landlord_id`) REFERENCES `conversation_participants` (`conversation_id`,`user_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_proposals` c WHERE c.`conversation_id` IS NOT NULL AND c.`landlord_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversation_participants` p WHERE p.`conversation_id`=c.`conversation_id` AND p.`user_id`=c.`landlord_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_viewing_proposals",
    "name": "fk_proposal_schedule",
    "ddl": "ALTER TABLE `room_viewing_proposals` ADD CONSTRAINT `fk_proposal_schedule` FOREIGN KEY (`scheduled_viewing_id`,`room_id`,`tenant_id`) REFERENCES `room_viewing_requests` (`id`,`room_id`,`tenant_id`)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_viewing_proposals` c WHERE c.`scheduled_viewing_id` IS NOT NULL AND c.`room_id` IS NOT NULL AND c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `room_viewing_requests` p WHERE p.`id`=c.`scheduled_viewing_id` AND p.`room_id`=c.`room_id` AND p.`tenant_id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "rental_house_verifications",
    "name": "fk_house_proof_house",
    "ddl": "ALTER TABLE `rental_house_verifications` ADD CONSTRAINT fk_house_proof_house FOREIGN KEY (house_id) REFERENCES rental_houses(id)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `rental_house_verifications` c WHERE c.`house_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_houses` p WHERE p.`id`=c.`house_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "rental_house_verifications",
    "name": "fk_house_proof_applicant",
    "ddl": "ALTER TABLE `rental_house_verifications` ADD CONSTRAINT fk_house_proof_applicant FOREIGN KEY (applicant_landlord_id) REFERENCES landlords(id)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `rental_house_verifications` c WHERE c.`applicant_landlord_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `landlords` p WHERE p.`id`=c.`applicant_landlord_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "rental_house_verifications",
    "name": "fk_house_proof_reviewer",
    "ddl": "ALTER TABLE `rental_house_verifications` ADD CONSTRAINT fk_house_proof_reviewer FOREIGN KEY (reviewed_by_id) REFERENCES admins(id)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `rental_house_verifications` c WHERE c.`reviewed_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `admins` p WHERE p.`id`=c.`reviewed_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "rental_house_verifications",
    "name": "fk_house_proof_revoker",
    "ddl": "ALTER TABLE `rental_house_verifications` ADD CONSTRAINT fk_house_proof_revoker FOREIGN KEY (revoked_by_id) REFERENCES admins(id)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `rental_house_verifications` c WHERE c.`revoked_by_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `admins` p WHERE p.`id`=c.`revoked_by_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "house_verification_documents",
    "name": "fk_house_document_verification",
    "ddl": "ALTER TABLE `house_verification_documents` ADD CONSTRAINT fk_house_document_verification FOREIGN KEY (verification_id) REFERENCES rental_house_verifications(id)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `house_verification_documents` c WHERE c.`verification_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `rental_house_verifications` p WHERE p.`id`=c.`verification_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "house_verification_documents",
    "name": "fk_house_document_file",
    "ddl": "ALTER TABLE `house_verification_documents` ADD CONSTRAINT fk_house_document_file FOREIGN KEY (file_id) REFERENCES files(id)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `house_verification_documents` c WHERE c.`file_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `files` p WHERE p.`id`=c.`file_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "api_room_inquiries",
    "name": "fk_api_inquiry_post",
    "ddl": "ALTER TABLE `api_room_inquiries` ADD CONSTRAINT fk_api_inquiry_post FOREIGN KEY (post_id) REFERENCES posts(id)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `api_room_inquiries` c WHERE c.`post_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`post_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "api_room_inquiries",
    "name": "fk_api_inquiry_conversation",
    "ddl": "ALTER TABLE `api_room_inquiries` ADD CONSTRAINT fk_api_inquiry_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(id)",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `api_room_inquiries` c WHERE c.`conversation_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `conversations` p WHERE p.`id`=c.`conversation_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "post_embeddings",
    "name": "fk_embedding_post",
    "ddl": "ALTER TABLE `post_embeddings` ADD CONSTRAINT fk_embedding_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `post_embeddings` c WHERE c.`post_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `posts` p WHERE p.`id`=c.`post_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_search_profiles",
    "name": "fk_room_search_profile_tenant",
    "ddl": "ALTER TABLE `room_search_profiles` ADD CONSTRAINT fk_room_search_profile_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_search_profiles` c WHERE c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "room_saved_searches",
    "name": "fk_room_saved_search_tenant",
    "ddl": "ALTER TABLE `room_saved_searches` ADD CONSTRAINT fk_room_saved_search_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `room_saved_searches` c WHERE c.`tenant_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `tenants` p WHERE p.`id`=c.`tenant_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "roommate_pair_feedback",
    "name": "fk_feedback_low",
    "ddl": "ALTER TABLE `roommate_pair_feedback` ADD CONSTRAINT fk_feedback_low FOREIGN KEY (low_profile_id) REFERENCES roommate_profiles(id) ON DELETE CASCADE",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `roommate_pair_feedback` c WHERE c.`low_profile_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `roommate_profiles` p WHERE p.`id`=c.`low_profile_id`)) INTO @troday_invalid_reference"
  },
  {
    "table": "roommate_pair_feedback",
    "name": "fk_feedback_high",
    "ddl": "ALTER TABLE `roommate_pair_feedback` ADD CONSTRAINT fk_feedback_high FOREIGN KEY (high_profile_id) REFERENCES roommate_profiles(id) ON DELETE CASCADE",
    "preflight": "SELECT EXISTS(SELECT 1 FROM `roommate_pair_feedback` c WHERE c.`high_profile_id` IS NOT NULL AND NOT EXISTS(SELECT 1 FROM `roommate_profiles` p WHERE p.`id`=c.`high_profile_id`)) INTO @troday_invalid_reference"
  }
]';
DELIMITER $$
DROP PROCEDURE IF EXISTS _troday_constraints_v004$$
CREATE PROCEDURE _troday_constraints_v004()
BEGIN
    DECLARE done BOOLEAN DEFAULT FALSE;
    DECLARE table_name_ VARCHAR(64);
    DECLARE name_ VARCHAR(64);
    DECLARE ddl_ VARCHAR(2048);
    DECLARE preflight_ VARCHAR(2048);
    DECLARE kind_ VARCHAR(64);
    DECLARE message_ VARCHAR(128);
    DECLARE references_ CURSOR FOR
        SELECT j.table_,j.name_,j.ddl_,j.preflight_
        FROM JSON_TABLE(@troday_core_foreign_keys,'$[*]' COLUMNS(
            table_ VARCHAR(64) PATH '$.table',name_ VARCHAR(64) PATH '$.name',
            ddl_ VARCHAR(2048) PATH '$.ddl',preflight_ VARCHAR(2048) PATH '$.preflight')) j;
    DECLARE removals_ CURSOR FOR
        SELECT TABLE_NAME,CONSTRAINT_NAME,CONSTRAINT_TYPE
        FROM information_schema.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA=DATABASE()
          AND ((CONSTRAINT_TYPE='FOREIGN KEY' AND CONSTRAINT_NAME IN ('fk_revisions_contract','fk_changes_contract','fk_join_contract','fk_join_applicant_consent','fk_conversation_room','fk_rep_history_consent_tenant','fk_proposal_reviewer','fk_proposal_withdrawer'))
            OR (CONSTRAINT_TYPE='CHECK' AND CONSTRAINT_NAME IN ('ck_users_bool_in_app_enabled','ck_users_bool_email_enabled','ck_users_bool_push_enabled','ck_users_contact','ck_files_size','ck_rooms_rent_price','ck_rooms_deposit_amount','ck_rooms_area','ck_rooms_capacity','ck_house_services_default_unit_price','ck_house_services_bool_active','ck_room_services_unit_price_override','ck_room_services_bool_active','ck_post_images_position','ck_rep_history_bool','ck_contract_templates_bool_active','ck_roommate_profiles_budget_min','ck_roommate_profiles_budget_max','ck_roommate_profiles_budget','ck_roommate_profiles_bool_active','ck_lifestyle_criteria_bool_active','ck_profile_lifestyles_bool_is_mandatory','ck_profile_lifestyles_importance','ck_invoice_items_position','ck_reviews_rating','ck_conversation_participants_bool_muted','ck_conversation_participants_bool_archived','ck_conversation_participants_bool_deleted','ck_notifications_bool_is_read','ck_users_role','ck_users_status','ck_files_purpose','ck_files_visibility','ck_files_status','ck_landlord_verifications_status','ck_tenant_identity_verifications_status','ck_verification_tokens_purpose','ck_rooms_status','ck_rental_services_default_calculation_method','ck_house_services_default_method','ck_posts_status','ck_posts_availability_status','ck_room_viewing_requests_status','ck_room_viewing_requests_rental_decision','ck_rep_history_event','ck_contracts_source','ck_contracts_status','ck_room_tenants_status','ck_room_tenants_intake_source','ck_contract_revisions_kind','ck_contract_revisions_status','ck_contract_change_requests_type','ck_contract_change_requests_status','ck_occupant_join_requests_status','ck_roommate_profiles_housing_status','ck_lifestyle_criteria_value_type','ck_roommate_requests_scenario','ck_roommate_requests_status','ck_invoices_status','ck_invoice_items_type','ck_reviews_status','ck_conversations_type','ck_chat_messages_message_type','ck_reports_type','ck_reports_status','ck_proposal_status','ck_house_right_type','ck_house_proof_status','ck_room_services_method_override','ck_contracts_rent_amount','ck_contracts_deposit_amount','ck_contract_revisions_rent_amount','ck_contract_revisions_deposit_amount','ck_contract_revisions_number','ck_contract_templates_version','ck_invoices_occupant_count','ck_invoices_period')))
        ORDER BY TABLE_NAME,CONSTRAINT_NAME;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done=TRUE;

    IF DATABASE() IS NULL OR (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('users','rooms','contracts'))<>3 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Select the Troday database before applying V004';
    END IF;
    IF (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA=DATABASE() AND CONSTRAINT_TYPE='CHECK' AND ENFORCED='YES'
          AND CONSTRAINT_NAME IN ('ck_occupant_join_requests_applicant_consent','ck_conversations_context','ck_rep_history_consent','ck_proposal_evidence'))<>4 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='The four relational CHECK guards are required before applying V004';
    END IF;

    OPEN references_;
    preflight_loop: LOOP
        FETCH references_ INTO table_name_,name_,ddl_,preflight_;
        IF done THEN LEAVE preflight_loop; END IF;
        SET @troday_constraint_sql=preflight_;
        PREPARE troday_constraint_statement FROM @troday_constraint_sql;
        EXECUTE troday_constraint_statement;
        DEALLOCATE PREPARE troday_constraint_statement;
        IF @troday_invalid_reference=1 THEN
            SET message_=CONCAT('Invalid reference for ',name_,'. Correct data before restoring this FK.');
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT=message_;
        END IF;
    END LOOP;
    CLOSE references_;

    SET done=FALSE;
    OPEN removals_;
    remove_loop: LOOP
        FETCH removals_ INTO table_name_,name_,kind_;
        IF done THEN LEAVE remove_loop; END IF;
        SET @troday_constraint_sql=CONCAT('ALTER TABLE `',REPLACE(table_name_,'`','``'),'` DROP ',
            IF(kind_='FOREIGN KEY','FOREIGN KEY','CHECK'),' `',REPLACE(name_,'`','``'),'`');
        PREPARE troday_constraint_statement FROM @troday_constraint_sql;
        EXECUTE troday_constraint_statement;
        DEALLOCATE PREPARE troday_constraint_statement;
    END LOOP;
    CLOSE removals_;

    SET done=FALSE;
    OPEN references_;
    restore_loop: LOOP
        FETCH references_ INTO table_name_,name_,ddl_,preflight_;
        IF done THEN LEAVE restore_loop; END IF;
        IF NOT EXISTS(SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME=table_name_
              AND CONSTRAINT_NAME=name_ AND CONSTRAINT_TYPE='FOREIGN KEY') THEN
            SET @troday_constraint_sql=ddl_;
            PREPARE troday_constraint_statement FROM @troday_constraint_sql;
            EXECUTE troday_constraint_statement;
            DEALLOCATE PREPARE troday_constraint_statement;
        END IF;
    END LOOP;
    CLOSE references_;
END$$
CALL _troday_constraints_v004()$$
DROP PROCEDURE _troday_constraints_v004$$
DELIMITER ;
SET @troday_core_foreign_keys=NULL;
SET @troday_constraint_sql=NULL;
SET @troday_invalid_reference=NULL;
