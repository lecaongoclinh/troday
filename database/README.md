# Database

Backend hiện tại dùng database `troday`. Tạo mới bằng một file [`BE/schema_v2.sql`](../BE/schema_v2.sql), đã gồm toàn bộ 49 bảng, index, FK, CHECK, view, trigger và procedure; không cần nhập thêm schema/bảng hỗ trợ hoặc chạy migration. Với database đã triển khai qua V006, chạy tiếp [V007](migrations/V007__contract_expiry_with_active_stays.sql). Dữ liệu local/test tùy chọn nằm trong `BE/insert_data.sql`. Xem [hướng dẫn backend](../BE/README.md) và [kiến trúc hiện tại](../docs/BACKEND_ARCHITECTURE.md).

Schema hiện tại giữ 148 FK chính và 81 CHECK; bỏ 8 FK bắc cầu, chuyển 76 kiểm tra đơn giản về backend và dọn cấu trúc riêng của liên kết cư trú. Với database cũ, triển khai BE có validation rồi chạy [V004](migrations/V004__retain_core_references.sql). Migration kiểm tra tham chiếu trước khi khôi phục FK, giữ dữ liệu/index và chạy lại được; hỗ trợ cả schema gốc và database đã chạy V003. Sau V004, chạy [V005](migrations/V005__remove_residency_account_link.sql) để thu hồi token liên kết cư trú và dọn cột riêng của chức năng. Không chạy lại V004 sau V005. V003 chỉ còn là lịch sử. Xem [chính sách ràng buộc](../docs/DATABASE_CONSTRAINT_POLICY.md).

Dịch vụ được quản lý trực tiếp theo nhà qua `house_services`, áp dụng theo phòng qua `room_services`; không có danh mục dịch vụ chung. Với database đã chạy V005, chạy [V006](migrations/V006__house_owned_services.sql). Với database đã chạy V006, chạy [V007](migrations/V007__contract_expiry_with_active_stays.sql) để bật nhắc hết hạn hợp đồng và giữ phòng `OCCUPIED` cho đến khi người thuê cuối cùng rời đi. Database mới dùng bootstrap hiện tại có 49 bảng. Xem [mô hình dịch vụ theo nhà](../docs/HOUSE_SERVICES.md).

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
