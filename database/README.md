# Database

## Tạo mới cho local và kiểm thử

Nạp [BE/schema.sql](../BE/schema.sql), chọn `troday`, sau đó chạy [BE/insert_data.sql](../BE/insert_data.sql) một lần. Tệp [BE/schema_v2.sql](../BE/schema_v2.sql) giống hệt `BE/schema.sql`, chỉ dùng một trong hai. Mỗi tệp đã có 50 bảng và các thay đổi đến V013. Không nạp thêm migration trên database mới.

Chạy [verify_demo.sql](seed/verify_demo.sql) để đối chiếu số lượng và kiểm tra giá, chỉ số, sức chứa, người đại diện. Dùng [install_demo_files.py](seed/install_demo_files.py) để tạo các PDF mẫu trong kho tệp của BE. Xem [lệnh nạp và tài khoản thử](../BE/README.md#chạy-local).

## Nâng cấp database đã có dữ liệu

Sao lưu, tạm dừng ghi, chọn đúng database và chỉ chạy các migration còn thiếu theo thứ tự. Bản nâng cấp có thể chứa thêm tài khoản, giao dịch và lịch sử so với bộ mẫu. Không chạy lại schema hay toàn bộ `insert_data.sql` trên bản đang dùng.

Schema hiện tại giữ 151 FK chính và 83 CHECK; bỏ 8 FK bắc cầu, chuyển 76 kiểm tra đơn giản về backend và dọn cấu trúc riêng của liên kết cư trú. Với database cũ, triển khai BE có validation rồi chạy [V004](migrations/V004__retain_core_references.sql). Migration kiểm tra tham chiếu trước khi khôi phục FK, giữ dữ liệu/index và chạy lại được; hỗ trợ cả schema gốc và database đã chạy V003. Sau V004, chạy [V005](migrations/V005__remove_residency_account_link.sql) để thu hồi token liên kết cư trú và dọn cột riêng của chức năng. Không chạy lại V004 sau V005. V003 chỉ còn là lịch sử. Xem [chính sách ràng buộc](../docs/DATABASE_CONSTRAINT_POLICY.md).

Dịch vụ được quản lý trực tiếp theo nhà qua `house_services`, áp dụng theo phòng qua `room_services`; không có danh mục dịch vụ chung. Với database đã chạy V005, chạy [V006](migrations/V006__house_owned_services.sql). Với database đã chạy V006, chạy [V007](migrations/V007__contract_expiry_with_active_stays.sql) để bật nhắc hết hạn hợp đồng và giữ phòng `OCCUPIED` cho đến khi người thuê cuối cùng rời đi. Database mới dùng bootstrap hiện tại có 50 bảng. Xem [mô hình dịch vụ theo nhà](../docs/HOUSE_SERVICES.md).

Sau V007, chạy [V008](migrations/V008__contract_service_terms.sql) để lưu bảng giá trên phiên bản hợp đồng. Đối chiếu các phiên bản còn thiếu theo [hướng dẫn nâng cấp](../docs/HOUSE_SERVICES.md#nâng-cấp-dữ-liệu). Sau đó chạy [V009](migrations/V009__align_upgraded_schema.sql) để tạo lại view `v5_current_residents` sau khi gỡ cột ở V005, đồng bộ thứ tự trigger kiểm tra hợp đồng và tên chỉ mục cũ. Chạy thử `SELECT COUNT(*) FROM v5_current_residents;` trước khi mở lại ứng dụng.

Sau V009, chạy [V010](migrations/V010__roommate_sleep_privacy.sql) một lần trên CSDL cũ để bổ sung giờ ngủ dạng HH:mm và nhu cầu không gian riêng. Có thể chạy lại an toàn. Các tiêu chí mới là tùy chọn. Hồ sơ cũ giữ nguyên nhóm giờ giấc và các phản hồi đã ghi nhận.

Sau V010, chạy [V011](migrations/V011__contract_tenant_conflicts.sql) trước khi triển khai backend mới. Khi lập hợp đồng, hệ thống kiểm tra từng thành viên có tài khoản và còn ở hoặc dự kiến vào ở. Hợp đồng khác đang hiệu lực hoặc chờ xác nhận luôn chặn việc lập mới. Hợp đồng nháp hoặc đã xác nhận chỉ chặn nếu thời hạn trùng ít nhất một ngày. Người đã rời phòng và lượt ở đã hủy không tính vào kiểm tra.

V011 giữ nguyên các giao dịch đã có. Riêng CSDL demo cũ có thể chạy [repair_tenant01_contract.sql](seed/repair_tenant01_contract.sql) để hủy bản chờ mẫu `HD-79-UVK-001`, trả phòng về trạng thái trống và giữ lịch sử của `tenant01`. Tệp chỉ tác động khi hợp đồng mẫu còn đúng phiên bản ban đầu và `HD-79-001` vẫn đang hiệu lực.

Sau V011, chạy [V012](migrations/V012__new_rental_room_price.sql) để kiểm tra tiền thuê của hợp đồng mới lập từ lịch xem theo giá phòng ngay trong giao dịch. Nếu giá phòng thay đổi, hãy tải lại biểu mẫu trước khi gửi. Tiền cọc vẫn do chủ trọ nhập. Hợp đồng đã ký không bị thay đổi.

Sau V012, chạy [V013](migrations/V013__occupant_email_invitations.sql) một lần trước khi khởi động backend mới. Bảng `occupant_email_invitations` lưu thư mời chờ đăng ký và trạng thái gửi. Xem [cấu hình gửi thư](../BE/README.md#mời-người-ở-ghép).

Nếu máy local đã nạp **đúng bộ mẫu cũ** và chưa có `tenant37` đến `tenant49`, có thể bổ sung riêng phần từ `-- BEGIN AN NHIEN DEMO` đến `-- END AN NHIEN DEMO` trong `BE/insert_data.sql`. Chạy một lần trong kết nối UTF-8, sau `SET time_zone = '+00:00'; START TRANSACTION;`, rồi `COMMIT;` nếu thành công. Nếu có lỗi, chạy `ROLLBACK;` và đóng kết nối. Với hồ sơ cũ còn thiếu mã khu vực, dùng [roommate_preferred_area_demo.sql](seed/roommate_preferred_area_demo.sql) sau V002. CSDL mới đã có sẵn mã cho cả 72 hồ sơ.

### Bổ sung bốn nhà trên bản demo đã có An Nhiên

Bỏ qua bước này khi vừa nạp trọn `BE/insert_data.sql`. Chỉ áp dụng cho bản demo local đã có V009 và dữ liệu gốc. Kiểm tra các tài khoản `tenant50` đến `tenant129`, mã nhà `demo-four-*` và hợp đồng `HD-ML-*`, `HD-BM-*`, `HD-ST-*`, `HD-GM-*` chưa tồn tại. Sao lưu trước khi chạy.

1. Trong cùng kết nối MySQL tới CSDL local đã chọn, chạy `SET NAMES utf8mb4; SET time_zone = '+00:00'; START TRANSACTION;`.
2. Để có đủ dữ liệu kiểm tra, chạy từ `-- BEGIN FOUR HOUSES DEMO` đến hết `-- END DEMO DEC30` trong [insert_data.sql](../BE/insert_data.sql). Dừng khi có lỗi. Hai khối thêm 104 tài khoản, 5 nhà, 64 phòng, 27 tin, 33 hợp đồng và 151 hóa đơn.
3. Chạy [verify_demo.sql](seed/verify_demo.sql) trong cùng kết nối. Số lượng có thể khác trên máy có giao dịch riêng. Nếu có lỗi, chạy `ROLLBACK;` và đóng kết nối. Nếu kiểm tra đạt, chạy `COMMIT;` và đóng kết nối.
4. Từ thư mục gốc chạy `python database/seed/install_demo_files.py` để bổ sung PDF. Xem các [kịch bản theo tài khoản](../BE/README.md#chạy-local).

### Bổ sung tuần demo 30/12

- CSDL mới đã có phần này khi nạp `BE/insert_data.sql`. Bỏ qua nếu đã có `tenant150@troday.example` và hợp đồng `HD-ML-501`.
- Với bản demo cũ đã có bốn nhà Mộc Lan, Ban Mai, Sân Trong và Gió Mát, sao lưu trước. Chạy [demo_dec30.sql](seed/demo_dec30.sql) đúng một lần bằng MySQL ở chế độ batch trên CSDL demo đã chọn. Tệp tự mở và chốt giao dịch, tương ứng khối `BEGIN DEMO DEC30` trong bộ nạp mới. Không dùng `--force`. Nếu có lỗi, đóng kết nối để hủy giao dịch.
- Từ thư mục gốc, chạy `python database/seed/install_demo_files.py` để tạo các PDF minh họa rồi đối chiếu [verify_demo.sql](seed/verify_demo.sql). Trên CSDL đã sử dụng, tổng số dòng có thể khác. Xem [kịch bản theo tài khoản](../BE/README.md#demo-đến-ngày-30122026).

## Lịch sử V5

Các hướng dẫn V5 dưới đây là lịch sử tích hợp cho `room_rental_v5_20261023`, không phải quy trình khởi tạo backend hiện tại. Đường dẫn kiểm thử `BE/scripts/test-mysql.py` trong tài liệu cũ không còn tồn tại; bộ hồi quy hiện có là `BE/tests/test_regressions.py`.

```text
database/
├── source/       # SQL nguồn do owner sửa và bàn giao
└── migrations/   # Migration được tích hợp, có thứ tự chạy rõ ràng
```

`source/schema.sql` là bản SQL nguồn được tích hợp từ `../../wireframe/room_rental_wireframe_v5/database/schema.sql`, có 42 bảng và các view/trigger/procedure hiện có. `migrations/V001__api_idempotency.sql` bổ sung bảng lưu gửi lặp cho API, với response xác thực được mã hóa bởi backend.

Với database mới: import `source/schema.sql` trước, sau đó chọn đúng database `room_rental_v5_20261023` và chạy migration V001. Với database đã có schema V5 tương ứng: chỉ chạy V001 sau khi kiểm tra đích. Không chạy lại source trên database hiện có. Backend không tự thực thi các file này.

Với database đã tạo trước tính năng chọn khu vực ở ghép, chạy thêm [V002](migrations/V002__roommate_preferred_area.sql). Migration giữ nguyên tên khu vực trên hồ sơ cũ. Người thuê xác nhận khu vực từ danh mục vào lần lưu hồ sơ tiếp theo.

Kiểm thử tự động dùng `BE/scripts/test-mysql.py`: tạo instance và datadir mới ở temp, cổng ngẫu nhiên, import cả hai file, chạy Maven rồi dừng instance. Script không dùng server MySQL đang chạy trên máy. URL test tự cấu hình chỉ được trỏ tới DB riêng vì test có ghi dữ liệu/trigger.

Schema hiện có dùng MySQL 8.0.16 trở lên, khuyến nghị MySQL 8.4; tạo database `room_rental_v5_20261023`. Script `schema.sql` tạo mới database nên phải kiểm tra môi trường và tên database trước khi chạy. Dùng database và tài khoản riêng cho local/test.

Backend dùng Spring JDBC; không tự tạo schema và không tự chạy migration khi khởi động. A tích hợp schema/migration; B giữ SQL nguồn nhà/tin/lịch, C giữ SQL giao dịch thuê theo kế hoạch.
