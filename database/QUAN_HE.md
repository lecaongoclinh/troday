# Quan hệ trong schema nguồn Trọday

Có 43 bảng và 145 khóa ngoại, gồm 83 khóa đơn và 62 khóa ghép. Mỗi dòng ghi cột nguồn và cột đích theo cùng thứ tự. Danh sách chỉ tính database/source/schema.sql, chưa cộng các bảng do migration khác tạo thêm.

## Sáu khóa đã bỏ trong V003

Ba bảng contract_revisions, contract_change_requests và occupant_join_requests đều bắt buộc có người đại diện thuộc đúng hợp đồng. Khóa ghép tới room_tenants và fk_occupants_contract_room bảo đảm hợp đồng tồn tại. Vì vậy đã bỏ fk_revisions_contract, fk_changes_contract và fk_join_contract.

Khi có giá trị, ck_occupant_join_requests_applicant_consent buộc người xác nhận là applicant_id. ck_proposal_evidence buộc người duyệt là landlord_id và người rút là tenant_id. Các mã này đã được kiểm tra qua fk_join_applicant, fk_proposal_tenant và fk_proposal_owner kết hợp với fk_houses_landlord. Vì vậy đã bỏ fk_join_applicant_consent, fk_proposal_reviewer và fk_proposal_withdrawer.

Giữ các CHECK này ở trạng thái ENFORCED. Nếu thay đổi quy tắc ủy quyền hoặc cho phép thiếu người đại diện, cần đánh giá lại sáu khóa trên.

## users (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `locked_by_id` | `users(id)` | `fk_users_locked_by` |

## tenants (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `id` | `users(id)` | `fk_tenants_user` |

## landlords (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `id` | `users(id)` | `fk_landlords_user` |

## admins (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `id` | `users(id)` | `fk_admins_user` |

## personal_profiles (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `user_id` | `users(id)` | `fk_profiles_user` |
| `avatar_file_id` | `files(id)` | `fk_profiles_avatar` |

## files (4)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `owner_user_id` | `users(id)` | `fk_files_owner_user_id` |
| `report_id` | `reports(id)` | `fk_files_report_id` |
| `chat_message_id` | `chat_messages(id)` | `fk_files_chat_message_id` |
| `landlord_verification_id` | `landlord_verifications(id)` | `fk_files_landlord_verification_id` |

## landlord_verifications (3)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `applicant_user_id` | `users(id)` | `fk_landlord_applicant` |
| `identity_file_id` | `files(id)` | `fk_landlord_identity` |
| `reviewed_by_id` | `admins(id)` | `fk_landlord_reviewer` |

## tenant_identity_verifications (3)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `tenant_id` | `tenants(id)` | `fk_identity_tenant` |
| `identity_file_id` | `files(id)` | `fk_identity_file` |
| `reviewed_by_id` | `admins(id)` | `fk_identity_reviewer` |

## auth_sessions (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `user_id` | `users(id)` | `fk_sessions_user` |

## verification_tokens (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `user_id` | `users(id)` | `fk_tokens_user` |
| `target_room_tenant_id` | `room_tenants(id)` | `fk_tokens_occupant` |

## rental_houses (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `landlord_id` | `landlords(id)` | `fk_houses_landlord` |

## rooms (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `house_id` | `rental_houses(id)` | `fk_rooms_house` |

## rental_services (0)

Không có khóa ngoại đi ra.

## house_services (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `house_id` | `rental_houses(id)` | `fk_house_services_house` |
| `catalog_service_id` | `rental_services(id)` | `fk_house_services_catalog` |

## room_services (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `room_id, house_id` | `rooms(id, house_id)` | `fk_room_services_room_house` |
| `house_service_id, house_id` | `house_services(id, house_id)` | `fk_room_services_house_service` |

## posts (4)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `house_id, landlord_id` | `rental_houses(id, landlord_id)` | `fk_posts_house_owner` |
| `room_id, house_id` | `rooms(id, house_id)` | `fk_posts_room_house` |
| `reviewed_by_id` | `admins(id)` | `fk_posts_reviewer` |
| `hidden_by_id` | `users(id)` | `fk_posts_hidden_by` |

## post_images (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `post_id` | `posts(id)` | `fk_post_images_post` |
| `file_id` | `files(id)` | `fk_post_images_file` |

## post_amenities (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `post_id` | `posts(id)` | `fk_post_amenities_post` |

## favorite_posts (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `user_id` | `users(id)` | `fk_favorites_user` |
| `post_id` | `posts(id)` | `fk_favorites_post` |

## room_viewing_requests (8)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `room_id, house_id` | `rooms(id, house_id)` | `fk_viewings_room_house` |
| `house_id, created_by_id` | `rental_houses(id, landlord_id)` | `fk_viewings_house_owner` |
| `conversation_id, room_id` | `conversations(id, room_id)` | `fk_viewings_conversation_room` |
| `conversation_id, tenant_id` | `conversation_participants(conversation_id, user_id)` | `fk_viewings_conversation_tenant` |
| `conversation_id, created_by_id` | `conversation_participants(conversation_id, user_id)` | `fk_viewings_conversation_creator` |
| `attendance_confirmed_by_id` | `landlords(id)` | `fk_viewings_attendance` |
| `rental_decided_by_id` | `tenants(id)` | `fk_viewings_rental_decider` |
| `cancelled_by_id` | `users(id)` | `fk_viewings_cancelled_by` |

## contract_representative_history (10)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `contract_id, room_tenant_id` | `room_tenants(contract_id, id)` | `fk_rep_history_member` |
| `contract_id, room_tenant_id, tenant_id` | `room_tenants(contract_id, id, tenant_id)` | `fk_rep_history_account` |
| `contract_id, previous_history_id` | `contract_representative_history(contract_id, id)` | `fk_rep_history_previous` |
| `contract_id, previous_room_tenant_id` | `room_tenants(contract_id, id)` | `fk_rep_history_previous_member` |
| `contract_id, basis_revision_id` | `contract_revisions(contract_id, id)` | `fk_rep_history_revision` |
| `contract_id, recorded_by_id` | `contracts(id, landlord_id)` | `fk_rep_history_recorder` |
| `contract_id, consent_recorded_by_id` | `contracts(id, landlord_id)` | `fk_rep_history_consent_recorder` |
| `room_tenant_id, consented_by_id` | `room_tenants(id, tenant_id)` | `fk_rep_history_consent_tenant` |
| `contract_id, ended_by_id` | `contracts(id, landlord_id)` | `fk_rep_history_ended_by` |
| `consent_file_id` | `files(id)` | `fk_rep_history_consent_file` |

## contract_templates (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `created_by_id` | `admins(id)` | `fk_templates_creator` |

## contracts (9)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `room_id, house_id` | `rooms(id, house_id)` | `fk_contract_room_house` |
| `house_id, landlord_id` | `rental_houses(id, landlord_id)` | `fk_contract_house_owner` |
| `viewing_id, room_id, viewing_tenant_id` | `room_viewing_requests(id, room_id, tenant_id)` | `fk_contract_viewing_tenant` |
| `previous_contract_id` | `contracts(id)` | `fk_contract_previous` |
| `paper_document_file_id` | `files(id)` | `fk_contract_paper` |
| `id, representative_room_tenant_id` | `room_tenants(contract_id, id)` | `fk_contract_representative` |
| `id, initial_representative_room_tenant_id` | `room_tenants(contract_id, id)` | `fk_contract_initial_representative` |
| `id, initial_representative_room_tenant_id, viewing_tenant_id` | `room_tenants(contract_id, id, tenant_id)` | `fk_contract_viewing_initial_rep` |
| `id, current_revision_id` | `contract_revisions(contract_id, id)` | `fk_contract_current_revision` |

## room_tenants (6)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `contract_id, room_id` | `contracts(id, room_id)` | `fk_occupants_contract_room` |
| `tenant_id` | `tenants(id)` | `fk_occupants_tenant` |
| `join_request_id, contract_id, tenant_id` | `occupant_join_requests(id, contract_id, applicant_id)` | `fk_occupants_approved_join` |
| `contract_id, move_in_confirmed_by_id` | `contracts(id, landlord_id)` | `fk_occupants_move_in_owner` |
| `contract_id, move_out_confirmed_by_id` | `contracts(id, landlord_id)` | `fk_occupants_move_out_owner` |
| `account_linked_by_id` | `users(id)` | `fk_occupants_linked_by` |

## contract_revisions (6)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `template_id` | `contract_templates(id)` | `fk_revisions_template` |
| `created_by_id` | `users(id)` | `fk_revisions_creator` |
| `contract_id, representative_room_tenant_id` | `room_tenants(contract_id, id)` | `fk_revisions_representative` |
| `contract_id, landlord_confirmed_by_id` | `contracts(id, landlord_id)` | `fk_revisions_landlord_confirmation` |
| `representative_room_tenant_id, tenant_confirmed_by_id` | `room_tenants(id, tenant_id)` | `fk_revisions_tenant_confirmation` |
| `document_file_id` | `files(id)` | `fk_revisions_document` |

## contract_change_requests (10)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `representative_room_tenant_id, requested_by_id` | `room_tenants(id, tenant_id)` | `fk_changes_requester` |
| `contract_id, representative_room_tenant_id` | `room_tenants(contract_id, id)` | `fk_changes_representative` |
| `contract_id, base_revision_id` | `contract_revisions(contract_id, id)` | `fk_changes_base_revision_id` |
| `contract_id, proposed_revision_id` | `contract_revisions(contract_id, id)` | `fk_changes_proposed_revision_id` |
| `target_room_id` | `rooms(id)` | `fk_changes_target` |
| `result_contract_id, target_room_id, contract_id` | `contracts(id, room_id, previous_contract_id)` | `fk_changes_result` |
| `contract_id, reviewed_by_id` | `contracts(id, landlord_id)` | `fk_changes_reviewer` |
| `representative_room_tenant_id, tenant_confirmed_by_id` | `room_tenants(id, tenant_id)` | `fk_changes_tenant_confirmation` |
| `contract_id, applied_by_id` | `contracts(id, landlord_id)` | `fk_changes_applier` |
| `cancelled_by_id` | `users(id)` | `fk_changes_cancelled_by` |

## occupant_join_requests (8)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `source_roommate_request_id, contract_id` | `roommate_requests(id, target_contract_id)` | `fk_join_source_roommate` |
| `applicant_id` | `tenants(id)` | `fk_join_applicant` |
| `requested_by_id` | `tenants(id)` | `fk_join_requester` |
| `contract_id, representative_room_tenant_id` | `room_tenants(contract_id, id)` | `fk_join_representative` |
| `representative_room_tenant_id, representative_consented_by_id` | `room_tenants(id, tenant_id)` | `fk_join_representative_consent` |
| `contract_id, reviewed_by_id` | `contracts(id, landlord_id)` | `fk_join_reviewer` |
| `id, contract_id, applicant_id, completed_room_tenant_id` | `room_tenants(join_request_id, contract_id, tenant_id, id)` | `fk_join_completed` |
| `cancelled_by_id` | `users(id)` | `fk_join_cancelled_by` |

## roommate_profiles (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `tenant_id` | `tenants(id)` | `fk_roommate_profile_tenant` |
| `current_room_tenant_id, tenant_id` | `room_tenants(id, tenant_id)` | `fk_roommate_profile_stay` |

## lifestyle_criteria (0)

Không có khóa ngoại đi ra.

## profile_lifestyles (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `profile_id` | `roommate_profiles(id)` | `fk_profile_lifestyle_profile` |
| `criterion_id` | `lifestyle_criteria(id)` | `fk_profile_lifestyle_criterion` |

## roommate_requests (3)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `sender_id` | `tenants(id)` | `fk_roommate_request_sender` |
| `receiver_id` | `tenants(id)` | `fk_roommate_request_receiver` |
| `target_contract_id` | `contracts(id)` | `fk_roommate_request_contract` |

## invoices (7)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `contract_id, room_id` | `contracts(id, room_id)` | `fk_invoice_contract_room` |
| `contract_id, contract_revision_id` | `contract_revisions(contract_id, id)` | `fk_invoice_revision` |
| `contract_id, payer_room_tenant_id` | `room_tenants(contract_id, id)` | `fk_invoice_payer` |
| `replacement_of_id, contract_id, billing_period` | `invoices(id, contract_id, billing_period)` | `fk_invoice_replacement` |
| `created_by_id` | `landlords(id)` | `fk_invoice_created_by_id` |
| `paid_by_id` | `landlords(id)` | `fk_invoice_paid_by_id` |
| `cancelled_by_id` | `landlords(id)` | `fk_invoice_cancelled_by_id` |

## invoice_items (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `invoice_id, room_id` | `invoices(id, room_id)` | `fk_invoice_items_invoice_room` |
| `room_service_id, room_id` | `room_services(id, room_id)` | `fk_invoice_items_room_service` |

## reviews (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `room_tenant_id, contract_id, room_id, reviewer_id` | `room_tenants(id, contract_id, room_id, tenant_id)` | `fk_review_stay` |
| `hidden_by_id` | `admins(id)` | `fk_review_hidden_by` |

## conversations (4)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `room_id` | `rooms(id)` | `fk_conversation_room` |
| `post_id, room_id` | `posts(id, room_id)` | `fk_conversation_post_room` |
| `roommate_request_id` | `roommate_requests(id)` | `fk_conversation_roommate` |
| `id, last_message_id` | `chat_messages(conversation_id, id)` | `fk_conversation_last_message` |

## conversation_participants (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `conversation_id` | `conversations(id)` | `fk_participants_conversation` |
| `user_id` | `users(id)` | `fk_participants_user` |

## chat_messages (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `conversation_id, sender_id` | `conversation_participants(conversation_id, user_id)` | `fk_messages_participant` |
| `shared_post_id` | `posts(id)` | `fk_messages_shared_post` |

## notifications (1)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `user_id` | `users(id)` | `fk_notifications_user` |

## reports (6)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `reporter_id` | `users(id)` | `fk_reports_reporter_id` |
| `reported_user_id` | `users(id)` | `fk_reports_reported_user_id` |
| `reported_post_id` | `posts(id)` | `fk_reports_reported_post_id` |
| `contract_id` | `contracts(id)` | `fk_reports_contract_id` |
| `roommate_request_id` | `roommate_requests(id)` | `fk_reports_roommate_request_id` |
| `handled_by_id` | `admins(id)` | `fk_reports_handled_by_id` |

## moderation_actions (7)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `actor_user_id` | `users(id)` | `fk_moderation_actor_user_id` |
| `target_user_id` | `users(id)` | `fk_moderation_target_user_id` |
| `target_post_id` | `posts(id)` | `fk_moderation_target_post_id` |
| `target_report_id` | `reports(id)` | `fk_moderation_target_report_id` |
| `related_report_id` | `reports(id)` | `fk_moderation_related_report_id` |
| `target_landlord_verification_id` | `landlord_verifications(id)` | `fk_moderation_target_landlord_verification_id` |
| `target_tenant_verification_id` | `tenant_identity_verifications(id)` | `fk_moderation_target_tenant_verification_id` |

## room_viewing_proposals (7)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `room_id,house_id` | `rooms(id,house_id)` | `fk_proposal_room` |
| `house_id,landlord_id` | `rental_houses(id,landlord_id)` | `fk_proposal_owner` |
| `tenant_id` | `tenants(id)` | `fk_proposal_tenant` |
| `conversation_id,room_id` | `conversations(id,room_id)` | `fk_proposal_conversation` |
| `conversation_id,tenant_id` | `conversation_participants(conversation_id,user_id)` | `fk_proposal_tenant_member` |
| `conversation_id,landlord_id` | `conversation_participants(conversation_id,user_id)` | `fk_proposal_owner_member` |
| `scheduled_viewing_id,room_id,tenant_id` | `room_viewing_requests(id,room_id,tenant_id)` | `fk_proposal_schedule` |

## rental_house_verifications (4)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `house_id` | `rental_houses(id)` | `fk_house_proof_house` |
| `applicant_landlord_id` | `landlords(id)` | `fk_house_proof_applicant` |
| `reviewed_by_id` | `admins(id)` | `fk_house_proof_reviewer` |
| `revoked_by_id` | `admins(id)` | `fk_house_proof_revoker` |

## house_verification_documents (2)

| Cột nguồn | Bảng và cột đích | Khóa ngoại |
|---|---|---|
| `verification_id` | `rental_house_verifications(id)` | `fk_house_document_verification` |
| `file_id` | `files(id)` | `fk_house_document_file` |
