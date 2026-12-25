# Chính sách ràng buộc dữ liệu

Giữ khóa ngoại bảo vệ quan hệ chính; chỉ bỏ những FK có thể suy ra đầy đủ từ FK khác và các CHECK được giữ lại. Các kiểm tra giá trị đơn giản được thực hiện trong backend trước khi bỏ CHECK tương ứng.

| Thành phần | Schema gốc | Schema hiện tại |
|---|---:|---:|
| Bảng chính và hỗ trợ | 50 | 50 |
| Khóa ngoại | 158 | 151 |
| CHECK | 159 | 83 |

## Tám FK bắc cầu được bỏ

| FK | Quan hệ thay thế hoặc điều kiện bảo đảm |
|---|---|
| `fk_revisions_contract` | Phiên bản → người đại diện trong `room_tenants` → hợp đồng; FK ghép còn lại giữ đúng cặp hợp đồng/phòng. |
| `fk_changes_contract` | Yêu cầu thay đổi → phiên bản gốc → người đại diện → hợp đồng. |
| `fk_join_contract` | Yêu cầu thêm người → người đại diện trong `room_tenants` → hợp đồng. |
| `fk_join_applicant_consent` | CHECK đồng thuận buộc người xác nhận là người nộp đơn; FK của người nộp đơn được giữ. |
| `fk_conversation_room` | CHECK ngữ cảnh yêu cầu tin đăng khi có phòng; FK ghép hội thoại/tin đăng và FK tin đăng/phòng giữ tham chiếu phòng. |
| `fk_rep_history_consent_tenant` | CHECK đồng thuận buộc người xác nhận trùng người thuê; `fk_rep_history_account` giữ quan hệ cư trú/người thuê. |
| `fk_proposal_reviewer` | CHECK bằng chứng buộc người duyệt là chủ nhà; FK đề xuất → nhà → chủ nhà được giữ. |
| `fk_proposal_withdrawer` | CHECK bằng chứng buộc người rút đề xuất là người thuê; FK người thuê được giữ. |

Bốn CHECK là điều kiện để bỏ năm FK ở cuối bảng: `ck_occupant_join_requests_applicant_consent`, `ck_conversations_context`, `ck_rep_history_consent`, `ck_proposal_evidence`. Các CHECK này tiếp tục được database thực thi và được migration kiểm tra trước khi thay đổi FK.

Không thể bỏ một FK chỉ vì có đường JOIN giữa hai bảng: cần giữ cả sự tồn tại và tính nhất quán của các ID trên cùng bản ghi. Ví dụ, một FK ghép có thể ngăn `room_id` thuộc nhà A đi cùng `rental_house_id` của nhà B. Cột ID vẫn được giữ trong thay đổi này; đây không phải migration xóa cột hay chuẩn hóa toàn bộ mô hình sang 3NF.

## CHECK chuyển sang backend

76 CHECK được chuyển về BE gồm:

- 29 kiểm tra đã có trong DTO/service hoặc kiểu dữ liệu Java: liên hệ đăng ký, kích thước file, diện tích/sức chứa/giá phòng, giá dịch vụ, ngân sách ở ghép, mức quan trọng, điểm đánh giá, thứ tự ảnh/khoản thu và các cờ boolean.
- 39 kiểm tra danh sách giá trị cho vai trò, trạng thái, loại nghiệp vụ và phương thức tính phí. Setter của entity dùng `ValueRules.oneOf`; giá trị ngoài danh sách bị từ chối bằng lỗi `INVALID_INPUT` (HTTP 422).
- 8 kiểm tra số/ngày: tiền thuê và tiền cọc hợp đồng/phiên bản không âm; số phiên bản hợp đồng và phiên bản mẫu lớn hơn 0; số người tính phí không âm; kỳ hóa đơn phải là ngày đầu tháng. Entity gọi `ValueRules.nonNegative`, `positive` hoặc `monthStart`.

Các kiểm tra tại entity không phụ thuộc HTTP hay repository. Service giữ các quy tắc nghiệp vụ và phân quyền; controller ánh xạ lỗi ra HTTP. Stored procedure tiếp tục sử dụng kiểm tra đầu vào và các giá trị trạng thái do workflow sinh ra.

83 CHECK còn lại bảo vệ quan hệ giữa nhiều trường, bằng chứng và đồng thuận, vòng đời hợp đồng/cư trú, dữ liệu snapshot, tính tiền/chỉ số và điều kiện cập nhật đồng thời. Khóa chính, UNIQUE, NOT NULL, trigger, stored procedure và transaction vẫn được giữ. Index tra cứu có khai báo tường minh; V004 không xóa index, V005/V006 chỉ dọn index và cột của những chức năng đã loại bỏ.

Danh sách từng FK, CHECK, lý do và quy tắc BE nằm trong `BE/tests/fixtures/constraint-policy.json`. Công cụ ghi SQL trực tiếp phải tuân thủ các kiểm tra đã chuyển về Java.

## Áp dụng

Khi tạo mới, dùng `BE/schema.sql` hoặc `BE/schema_v2.sql`. Hai tệp giống nhau, gồm 50 bảng và các thay đổi đến V013. Chỉ nạp một tệp schema. Xem [hướng dẫn nạp dữ liệu local](../BE/README.md#chạy-local). Bản `database/source/schema.sql` giữ tên database V5 riêng.

Khi nâng cấp, sao lưu và tạm dừng ghi. Dùng backend đã có validation, chọn đúng database rồi chạy các bước còn thiếu. Không chạy lại bootstrap trên database có dữ liệu.

```sql
USE troday;
SOURCE database/migrations/V004__retain_core_references.sql;
SOURCE database/migrations/V005__remove_residency_account_link.sql;
SOURCE database/migrations/V006__house_owned_services.sql;
SOURCE database/migrations/V007__contract_expiry_with_active_stays.sql;
SOURCE database/migrations/V008__contract_service_terms.sql;
SOURCE database/migrations/V009__align_upgraded_schema.sql;
```

Lệnh SOURCE dùng trong mysql client từ thư mục gốc repository. Backend không tự chạy migration khi khởi động. Với database đã chạy V004, tiếp tục từ V005. Không chạy lại V004 sau V005 vì V004 còn tham chiếu cột đã bị V005 loại bỏ.

V004 nâng cấp trực tiếp từ schema gốc hoặc database đã chạy V003. Nó kiểm tra dữ liệu đối với toàn bộ 150 FK chính trước khi đổi ràng buộc, dừng và báo tên FK nếu có tham chiếu mồ côi; sau đó bỏ 8 FK dư thừa, bỏ 77 CHECK và thêm những FK chính còn thiếu. Không xóa hàng, cột hoặc index. Migration có thể chạy lại. Nên dừng luồng ghi trong lúc chạy vì DDL không gói toàn bộ migration trong một transaction.

V003 được giữ làm lịch sử của chính sách bỏ toàn bộ FK trước đây; V004 thay thế chính sách đó. Không dùng V003 làm bước cuối cho triển khai mới. Nếu đã áp dụng V003, dùng V004 để khôi phục FK chính sau khi xử lý dữ liệu không hợp lệ được báo.

## Loại bỏ liên kết tài khoản với lượt cư trú (V005)

Đã gỡ hai API gửi/nhận liên kết (API-027 và API-028) cùng thao tác web/mobile. V005 thu hồi token `OCCUPANT_LINK` cũ bằng `revoked_at`, giữ lịch sử token, bỏ `verification_tokens.target_room_tenant_id`, FK `fk_tokens_occupant`, CHECK `ck_verification_tokens_link_target`, index của cột này và `room_tenants.account_linked_at`.

Các quan hệ `room_tenants.tenant_id` hiện có vẫn được giữ. Thành viên có tài khoản được chỉ định qua nghiệp vụ hợp đồng/thêm người hiện hành; không có bước nhận liên kết sau đó cho hồ sơ cư trú chưa gắn tài khoản. Bảng `verification_tokens` tiếp tục phục vụ xác minh số điện thoại và đặt lại mật khẩu. Tổng số bảng vẫn là 50; tổng FK còn 149 và CHECK còn 81. Trong các CHECK bỏ so với schema gốc, 77 được chuyển về BE, một CHECK được bỏ cùng chức năng.

Triển khai khi tạm dừng luồng ghi: dừng BE cũ, chạy các migration còn thiếu theo thứ tự V004 → V005 → V006, khởi động BE mới. V005 chạy lại được trên schema hiện tại. API đã gỡ trả 404 và bỏ qua bộ phát lại idempotency, tránh trả lại kết quả lời mời đã lưu từ phiên bản cũ.

## Dịch vụ theo từng nhà (V006)

V006 bỏ bảng `rental_services`, FK `fk_house_services_catalog`, cột `house_services.catalog_service_id` và các index chỉ phục vụ danh mục chung. Danh sách dịch vụ, đơn vị, giá, cách tính của từng nhà đã được lưu đầy đủ trong `house_services`; cấu hình `room_services` và snapshot hóa đơn được giữ nguyên. Tổng số bảng còn 49, FK còn 148, CHECK còn 81. Tổng kiểm tra chuyển về BE còn 76; CHECK trên bảng danh mục cũ không còn cần thiết khi bảng bị loại bỏ.

Chạy sau V005. Không chạy lại V004 sau V005/V006. Database mới dùng bootstrap hiện tại; không cần chạy lại các migration cũ. Ba API danh mục chung API-137/138/139 đã gỡ; giao diện tạo dịch vụ trực tiếp trong nhà. Xem [mô hình và API dịch vụ](HOUSE_SERVICES.md).

## Hợp đồng hết hạn khi người thuê còn ở (V007)

V007 gửi thông báo cho chủ trọ và người đang ở một ngày trước `end_date`. Sau ngày kết thúc, job đổi hợp đồng `ACTIVE` sang `EXPIRED`, hủy các lượt ở `PLANNED` và yêu cầu điều chỉnh còn mở. Các lượt ở `ACTIVE` vẫn được giữ; trigger đồng bộ phòng giữ `OCCUPIED` và chặn cập nhật thủ công về `AVAILABLE` hoặc `MAINTENANCE` khi còn người ở. Khi lượt ở cuối cùng chuyển sang `LEFT`, logic hiện tại đồng bộ phòng thành `AVAILABLE` (hoặc giữ `MAINTENANCE` nếu phòng đã ở trạng thái bảo trì). V007 không thêm cột hay bảng.

Chạy sau V006. Hợp đồng đã `EXPIRED` không thể mở lại; gia hạn phải được áp dụng khi hợp đồng còn `ACTIVE`.

## Thư mời đăng ký ở ghép (V013)

Bảng `occupant_email_invitations` có ba khóa ngoại bảo vệ quan hệ giữa hợp đồng, đại diện, người gửi và yêu cầu sau đăng ký. Hai CHECK giới hạn trạng thái nghiệp vụ và trạng thái gửi. Khóa duy nhất trên cặp `contract_id` và `open_email` ngăn hai thư đang chờ cùng lúc cho một email trong một hợp đồng.

## Kiểm thử

`EntityValueValidationTest` kiểm tra trực tiếp các setter được thay CHECK: nhận giá trị hợp lệ, xử lý null và từ chối giá trị sai. `BE/tests/test_schema_constraints.py` kiểm tra danh sách 151 FK, 83 CHECK, index, khả năng chặn tham chiếu mồ côi và validation qua API.

Bộ hồi quy API tiếp tục kiểm tra hợp đồng, cư trú, hóa đơn, chat, file và phân quyền trên MySQL riêng. Quy trình kiểm thử migration bao gồm bootstrap mới, nâng cấp từ schema gốc và nâng cấp sau V003; chạy V004 hai lần, đối chiếu index/số dòng và thử dữ liệu mồ côi. Không áp dụng lên database đang sử dụng.

Đã kiểm tra ngày 13/12/2026: 118 test Java và 34 test API/database cho mỗi trường hợp trong ba trường hợp trên đều đạt. Dữ liệu mồ côi làm V004 dừng trước khi đổi ràng buộc; sau khi xử lý dữ liệu, V004 khôi phục đủ 150 FK và chạy lại được.

Sau khi gỡ liên kết cư trú: 120 test Java và 36 test API/database trên mỗi database tạo mới/nâng cấp đều đạt. V005 được chạy hai lần, xác nhận thu hồi token cũ, không đổi số hàng hay quan hệ cư trú và không đổi index ngoài cột được loại bỏ. Build web, 50 test dùng chung và 55 test mobile đạt (một test mobile được bỏ qua theo cấu hình). Typecheck mobile còn thiếu dependency `@react-native-community/datetimepicker` và `expo-location` trong workspace.
