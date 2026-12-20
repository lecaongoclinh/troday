# Backend Trọday

Xem [cấu trúc và ranh giới các tầng](../docs/BACKEND_ARCHITECTURE.md) trước khi thêm endpoint, truy vấn hoặc tích hợp mới.

Schema hiện tại giữ 148 khóa ngoại chính và 81 CHECK nghiệp vụ; bỏ 8 FK bắc cầu, 76 CHECK đã có kiểm tra trong BE và các cấu trúc riêng của chức năng liên kết cư trú đã loại bỏ. Xem [chính sách ràng buộc dữ liệu](../docs/DATABASE_CONSTRAINT_POLICY.md). Với database có sẵn, triển khai BE mới rồi chạy [V004](../database/migrations/V004__retain_core_references.sql); migration hỗ trợ cả database đã chạy V003. Sau V004, chạy [V005](../database/migrations/V005__remove_residency_account_link.sql) để gỡ liên kết tài khoản với lượt cư trú. Backend không tự chạy migration. Không chạy lại V004 sau V005.

Dịch vụ được quản lý trực tiếp theo nhà qua `house_services`, áp dụng theo phòng qua `room_services`; không có danh mục dịch vụ chung. Với database đã chạy V005, chạy [V006](../database/migrations/V006__house_owned_services.sql). Với database đã chạy V006, chạy [V007](../database/migrations/V007__contract_expiry_with_active_stays.sql) để bật nhắc hết hạn hợp đồng và cho phép hợp đồng hết hạn khi người thuê vẫn ở. Database mới dùng bootstrap hiện tại có 49 bảng. Xem [mô hình dịch vụ theo nhà](../docs/HOUSE_SERVICES.md).

Yêu cầu: JDK 17 trở lên, Maven và MySQL.

## Cấu hình dùng chung

Trong thư mục `BE`, tạo file `.env` từ mẫu nếu chưa có:

```powershell
Copy-Item .env.example .env
```

Chỉnh các biến theo môi trường của bạn:

| Biến | Ý nghĩa |
| --- | --- |
| `PORT` | Cổng HTTP của backend, mặc định `8081`. |
| `DB_URL` | JDBC URL của cơ sở dữ liệu MySQL. |
| `DB_USERNAME` | Tài khoản MySQL. |
| `DB_PASSWORD` | Mật khẩu MySQL; để trống nếu tài khoản không có mật khẩu. |

Backend tự đọc `.env` khi chạy từ thư mục `BE` hoặc thư mục gốc repository. Biến môi trường của hệ điều hành được ưu tiên hơn giá trị trong file. Khởi động lại backend sau khi sửa cấu hình.

File dùng định dạng `KEY=value`, không thêm `export` hoặc dấu nháy bao quanh giá trị. `.env` đã được Git bỏ qua; chỉ chia sẻ `.env.example` và không điền thông tin bí mật vào file mẫu.

Việc đọc file sử dụng [cơ chế nhập cấu hình của Spring Boot](https://docs.spring.io/spring-boot/3.5/reference/features/external-config.html#features.external-config.files.importing.extensionless).

## Chạy local

Với MySQL local hoặc kiểm thử, mở các tệp bằng MySQL Workbench hoặc chạy các lệnh sau từ thư mục gốc repo. Dùng một MySQL riêng có thể tạo database `troday` mới. Nạp từng tệp theo thứ tự và dừng nếu có lỗi.

```powershell
mysql --default-character-set=utf8mb4 -u root -p -e "SOURCE BE/schema_v2.sql"
mysql --default-character-set=utf8mb4 -u root -p troday -e "SOURCE BE/insert_data.sql"
```

[`BE/schema_v2.sql`](schema_v2.sql) là file tạo CSDL mới hoàn chỉnh theo thiết kế hiện tại: database `troday`, 49 bảng, 148 FK, 81 CHECK, 7 view, 35 trigger và 35 procedure. File gộp 42 bảng nghiệp vụ và 7 bảng hỗ trợ API; không cần nhập thêm `schema.sql`, `api-support.sql` hoặc chạy V001–V007. Lệnh CREATE DATABASE dừng nếu `troday` đã tồn tại. Backend có thể chạy lại phần khởi tạo hỗ trợ bằng IF NOT EXISTS khi khởi động.

`BE/insert_data.sql` là tệp dữ liệu local/test tùy chọn, không nằm trong `schema_v2.sql`. Tệp nạp một lần trong một giao dịch, với khóa ngoại và trigger được bật. Các tài khoản dưới đây có mật khẩu kiểm thử `123456` và dùng miền `.example`.

Khối `BEGIN TENANT01 WORKFLOW DATA` tự lưu giá trị `SQL_SAFE_UPDATES`, tạm tắt khi cập nhật dữ liệu kịch bản rồi khôi phục ở cuối khối. Không cần tắt Safe Updates trong Preferences của Workbench. Nếu bản SQL cũ dừng ở lỗi 1175 trước `COMMIT`, chạy `ROLLBACK;` và `DROP TEMPORARY TABLE IF EXISTS seed_tenant01_contexts;` trong chính tab/kết nối đang lỗi, sau đó mở lại tệp đã sửa và chạy toàn bộ. Không chạy lại toàn bộ seed nếu lần trước đã `COMMIT`; khi đó chỉ bổ sung khối tenant01 trong một giao dịch riêng.

| Tài khoản | Họ tên | Luồng có dữ liệu |
| --- | --- | --- |
| `admin@troday.example` | Nguyễn Thị Diệu Hương | Duyệt tin, xét hồ sơ và xử lý báo cáo |
| `landlord01@troday.example` | Nguyễn Văn Tấn | Hợp đồng và hóa đơn phòng Thành Thái |
| `landlord06@troday.example` | Võ Thị Kim Oanh | Xét yêu cầu thêm người ở phòng Phạm Như Xương |
| `tenant01@troday.example` | Nguyễn Minh An | Đại diện phòng Thành Thái, có lời mời đến/đi, chat chủ trọ và bạn ghép, lịch xem, hợp đồng chờ xác nhận và hóa đơn |
| `tenant04@troday.example` | Phạm Thu Hà | Tìm phòng ở ghép tại Tân Phú, có lịch xem và hội thoại |
| `tenant13@troday.example` | Võ Đức Thành | Yêu cầu gia hạn hợp đồng tại Tương Mai |
| `tenant25@troday.example` | Nguyễn Hải Yến | Kết nối ở ghép tại Hòa Khánh, đã gửi yêu cầu thêm người |

Sau đó chạy trong thư mục `BE`:

```powershell
mvn spring-boot:run
```

API sử dụng tiền tố `/api/v1`; với cấu hình mẫu, địa chỉ là `http://localhost:8081/api/v1`.

Với database đã tạo trước tính năng chọn khu vực ở ghép, chạy [migration V002](../database/migrations/V002__roommate_preferred_area.sql) trên database trong `DB_URL` trước khi khởi động backend mới.

### Ghi chú dữ liệu khởi tạo

- **Tin phòng.** Dùng lại 60 tin đã crawl từ Phongtro123 và ThuePhongTro, gồm 20 tin mỗi thành phố tại TP. Hồ Chí Minh, Hà Nội và Đà Nẵng. Giữ giá và diện tích theo bản crawl, địa chỉ, tiện ích và 280 liên kết ảnh. Mỗi cụm tin trong SQL có URL nguồn. Tên nhà được đặt theo địa điểm. Tiền cọc, sức chứa, phí dịch vụ, tài khoản chủ trọ và tình trạng khai thác là dữ liệu xây dựng cho kiểm thử. Giá và ảnh có thể thay đổi ở trang nguồn.
- **Hồ sơ ở ghép.** Lấy 36 dòng trong CSV 10.000 dòng, chọn theo giới tính, bối cảnh công việc và kiểu ở tương thích để xây kịch bản. `requirements_snapshot` lưu `sourceUserId` và `sourceAge` để đối chiếu. Nghề nghiệp và dữ liệu sinh hoạt được Việt hóa. Tên, lời giới thiệu và nơi muốn ở được xây dựng theo các khu vực có phòng. Khoảng ngân sách tính bằng VNĐ/người/tháng, căn theo phần tiền chia đôi của một phòng trong khu vực, với độ rộng điều chỉnh từ khoảng ngân sách nguồn. Hồ sơ tìm phòng và bộ lọc dùng giá cả phòng. [Lifestyle Preferences Dataset](https://huggingface.co/datasets/cive202/Lifestyle_Preferences_Dataset)
- **Tiêu chí sinh hoạt.** Giữ giờ giấc, hút thuốc, gọn gàng, tiếng ồn, khách ghé và thú cưng. Gộp nhóm hút thuốc của CSV thành ba lựa chọn tiếng Việt và dùng `pets` để biểu diễn việc có nuôi và mức chấp nhận bạn cùng phòng nuôi. `guests_preference` được dùng để xây cả tần suất bản thân có khách và mức tần suất mong muốn. Bỏ giờ thức chính xác, uống rượu bia, chế độ ăn, cách học, sở thích và loại phòng ưa thích khỏi hồ sơ seed để tập trung vào việc ở chung. Giữ giới tính mong muốn ở trường riêng của hồ sơ.
- **Nghiệp vụ.** Có hợp đồng, hóa đơn nhiều kỳ với chỉ số điện nước nối tiếp, lịch xem, lời mời ở ghép, yêu cầu thêm người, gia hạn và báo cáo. Lịch sử đại diện được trigger tạo khi nạp hợp đồng. Phiên và mã xác thực được seed dưới dạng lịch sử đã hết hạn. Ảnh phòng tải từ URL nguồn. Tệp định danh, giấy tờ chủ nhà và bản đính kèm hợp đồng trong `files` chỉ có metadata giả lập, vì bytes thuộc kho upload. Nội dung hợp đồng vẫn đọc được trong `contract_revisions`.
- **Kịch bản tenant01.** Trần Ngọc Mai gửi lời mời chờ phản hồi. Lê Hoàng Nam đã kết nối, có tin phòng được chia sẻ trong chat và một yêu cầu vào ở chờ Nam đồng ý. Lý Thường Kiệt có lịch đã hẹn, Lương Thế Vinh có đề nghị chờ duyệt, Trường Chinh có lịch đã xem đang chờ quyết định thuê. Hợp đồng Ung Văn Khiêm chờ Minh An xác nhận hoặc góp ý; phòng được giữ theo trạng thái hợp đồng. Khối `BEGIN TENANT01 WORKFLOW DATA` trong `insert_data.sql` có thể nạp riêng vào database local đã có seed, trong một giao dịch.
- **Bảng phát sinh khi chạy.** `api_request_replays` nhận dữ liệu khi gửi yêu cầu API. `post_embeddings` được hệ thống tạo khi chạy mô hình. `roommate_pair_feedback` nhận nhãn do người dùng đánh giá phù hợp để phục vụ huấn luyện. Migration `api_idempotency` thuộc luồng schema V5 riêng và có dữ liệu khi phát sinh yêu cầu xác thực tương ứng.

## Cập nhật BE/FE ngày 17/11/2026

Xem [bảng thay đổi theo BE-01…BE-27, FE-01…FE-06 và kiểm tra](../docs/BE_FE_2026-11-17.md).

Các GET danh sách nhận `page=1&pageSize=20&q=...`, trả `data.items` và `meta.pagination`; pageSize từ 1 đến 100. Khởi động lại cả BE và FE để dùng adapter mới. Thêm PUT/GET `/files/{id}/content` để tải/đọc bytes.

Spring tạo các bảng phụ bằng `src/main/resources/api-support.sql` (CREATE TABLE IF NOT EXISTS), giữ nguyên schema nghiệp vụ và dữ liệu cũ. Tài khoản DB cần quyền tạo bảng ở lần đầu, hoặc DBA chạy file này trước. Pool MySQL được đặt UTC/READ COMMITTED. Không chạy lại schema/seed trên DB đã có dữ liệu.

Tham khảo các biến mới trong `.env.example`: kho tệp/khóa ký URL, provider gửi mã hoặc inbox local cho phát triển, allowlist `PAPER_IMPORT_USER_IDS` và bật/tắt worker. Mặc định không cấp quyền import và không giả gửi mã khi chưa cấu hình provider. Với local có thể đặt `VERIFICATION_LOCAL_INBOX=../.cache/local-inbox` trong `.env`; thư mục này chỉ dùng cho phát triển.

`mvn test` chạy kiểm thử API contract, validation, ranh giới kiến trúc, phân trang và lưu file. `mvn package` chạy các kiểm tra này trước khi đóng gói. Bộ hồi quy API thật dùng Python, có yêu cầu cờ ghi rõ ràng và DB tạm; xem hướng dẫn trong tài liệu thay đổi. Các kiểm tra trên DB tạm không thay thế kiểm tra migration/backup dữ liệu thật.
