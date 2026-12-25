# Backend Trọday

Xem [cấu trúc và ranh giới các tầng](../docs/BACKEND_ARCHITECTURE.md) trước khi thêm endpoint, truy vấn hoặc tích hợp mới.

Schema hiện tại giữ 151 khóa ngoại chính và 83 CHECK nghiệp vụ; bỏ 8 FK bắc cầu, 76 CHECK đã có kiểm tra trong BE và các cấu trúc riêng của chức năng liên kết cư trú đã loại bỏ. Xem [chính sách ràng buộc dữ liệu](../docs/DATABASE_CONSTRAINT_POLICY.md). Với database có sẵn, triển khai BE mới rồi chạy [V004](../database/migrations/V004__retain_core_references.sql); migration hỗ trợ cả database đã chạy V003. Sau V004, chạy [V005](../database/migrations/V005__remove_residency_account_link.sql) để gỡ liên kết tài khoản với lượt cư trú. Backend không tự chạy migration. Không chạy lại V004 sau V005.

Dịch vụ được quản lý trực tiếp theo nhà qua `house_services`, áp dụng theo phòng qua `room_services`; không có danh mục dịch vụ chung. Với database đã chạy V005, chạy [V006](../database/migrations/V006__house_owned_services.sql). Với database đã chạy V006, chạy [V007](../database/migrations/V007__contract_expiry_with_active_stays.sql) để bật nhắc hết hạn hợp đồng và cho phép hợp đồng hết hạn khi người thuê vẫn ở. Database mới dùng bootstrap hiện tại có 50 bảng. Xem [mô hình dịch vụ theo nhà](../docs/HOUSE_SERVICES.md).

Trước khi chạy BE mới trên cơ sở dữ liệu cũ, áp dụng [V008](../database/migrations/V008__contract_service_terms.sql) để lưu giá dịch vụ cùng phiên bản hợp đồng. Sau V008, chạy [V009](../database/migrations/V009__align_upgraded_schema.sql) để cập nhật view cư trú, thứ tự trigger và tên chỉ mục. Hai tệp khởi tạo mới đã có các thay đổi này. Xem [cách xử lý hợp đồng thiếu bảng giá](../docs/HOUSE_SERVICES.md#giá-theo-hợp-đồng).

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

## Mời người ở ghép

Với CSDL đã có V012, chọn đúng database và chạy [V013](../database/migrations/V013__occupant_email_invitations.sql) một lần trước khi chạy backend mới. Database khởi tạo từ schema mới đã có bảng này.

Đặt các biến dưới đây trong `BE/.env` nếu chạy Java trực tiếp, `.env` gốc với Docker Compose local hoặc `deploy/.env` trên VPS. Khởi động lại backend sau khi cấu hình. Không đưa thông tin xác thực vào Git.

| Biến | Cách dùng |
|---|---|
| `INVITATION_WEB_URL` | URL gốc của Web mà người nhận mở được. Dùng HTTPS khi gửi thật. Compose production dùng miền `APP_DOMAIN`. Máy phát triển có thể dùng `http://localhost:5173`. |
| `SMTP_HOST`, `SMTP_PORT` | Máy chủ SMTP hỗ trợ STARTTLS, mặc định cổng 587. |
| `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` | Tài khoản SMTP, mật khẩu ứng dụng và địa chỉ gửi đã được nhà cung cấp cho phép. Nếu bỏ trống địa chỉ gửi, dùng tên tài khoản. |
| `VERIFICATION_DELIVERY_URL`, `VERIFICATION_DELIVERY_TOKEN` | Nếu bỏ trống `SMTP_HOST`, BE có thể dùng dịch vụ HTTP đang gửi OTP. Dịch vụ cần hỗ trợ POST JSON gồm `target`, `purpose=OCCUPANT_REGISTRATION_INVITE`, `inviteUrl`, `expiresAt`, chấp nhận header `Idempotency-Key` và trả 2xx khi tiếp nhận. |
| `VERIFICATION_LOCAL_INBOX` | Chỉ dành cho thử nghiệm khi không cấu hình SMTP và HTTP. Trỏ tới thư mục riêng, ngoài thư mục công khai, ví dụ `../.cache/invite-inbox` nếu chạy từ BE. Mỗi tệp chứa một liên kết dùng một lần. Compose production luôn tắt hộp thư này. |

Đại diện mở **Hợp đồng → Mời người ở ghép vào phòng**. Nhập từ 2 ký tự trong tên của người đã kết nối, có dấu hoặc không dấu. Ví dụ, gõ `thu ha` để tìm `Trần Thu Hà`. Biểu mẫu hiển thị tối đa 5 người phù hợp. Nhập đầy đủ email hoặc số điện thoại để tìm người chưa kết nối.

Hệ thống chỉ đề nghị gửi thư khi email chưa có tài khoản. Mở lại form để kiểm tra trạng thái, rút thư hoặc gửi lại sau 60 giây. Trạng thái chờ đăng ký nghĩa là dịch vụ gửi thư đã tiếp nhận. Thao tác gửi lại vô hiệu hóa liên kết cũ và tạo hạn dùng 48 giờ mới.

Người nhận mở liên kết trên Web và đăng ký hoặc đăng nhập bằng chính email nhận thư. Nếu tải lại trang trong lúc đăng ký, mở lại liên kết từ email. Sau khi nhận lời mời, người thuê có thể phản hồi từ Web hoặc Mobile trong mục Hợp đồng. Không có bước tự động đồng ý hay tự động thêm thành viên. Việc tìm tài khoản và gửi lời mời trong ứng dụng vẫn hoạt động khi chưa cấu hình dịch vụ mail.

## Chạy local

Dùng MySQL 8 riêng cho local/test, chưa có database `troday`. Trong MySQL Workbench, bật dừng khi gặp lỗi và mở [schema.sql](schema.sql) trước. Khi tạo thành công, chọn `troday`, chạy [insert_data.sql](insert_data.sql) một lần rồi chạy [verify_demo.sql](../database/seed/verify_demo.sql). Hoặc chạy từ thư mục gốc dự án trong PowerShell, dừng ngay khi có lỗi.

```powershell
mysql --default-character-set=utf8mb4 -u root -p -e "SOURCE BE/schema.sql"
if ($LASTEXITCODE) { throw "Không tạo được troday. Dừng nạp dữ liệu." }
mysql --default-character-set=utf8mb4 -u root -p troday -e "SOURCE BE/insert_data.sql"
if ($LASTEXITCODE) { throw "Nạp dữ liệu thất bại." }
mysql --default-character-set=utf8mb4 -u root -p troday -e "SOURCE database/seed/verify_demo.sql"
python database/seed/install_demo_files.py
```

**Chỉ chọn một schema.** [schema.sql](schema.sql) và [schema_v2.sql](schema_v2.sql) có nội dung giống nhau. Mỗi tệp tạo 50 bảng gồm 43 bảng nghiệp vụ và 7 bảng hỗ trợ API, 151 FK, 83 CHECK, 7 view, 36 trigger và 36 procedure. Bỏ qua các migration và `api-support.sql` khi nạp mới. Nếu đã có CSDL, xem [hướng dẫn nâng cấp](../database/README.md). Không dùng `--force`.

**Kết quả trên CSDL mới** gồm 160 tài khoản, 68 nhà, 134 phòng, 94 tin với 407 ảnh, 88 hồ sơ tìm trọ, 87 hồ sơ ở ghép, 43 hợp đồng, 44 phiên bản và 166 hóa đơn. Các dòng `so_loi` đều bằng 0. Tệp dữ liệu dùng ngày tương đối theo giờ Việt Nam và lưu thời điểm theo UTC. Phiên đăng nhập, tin nhắn riêng và lịch sử phát sinh trên máy của từng người không được sao chép vào bộ mẫu.

**Tệp đính kèm.** Lệnh Python 3 tạo 154 bản của cùng một PDF minh họa trong `BE/uploads`, khớp kích thước và SHA-256 trong SQL. Khi BE dùng kho tệp riêng, thêm `--root "đường dẫn FILE_STORAGE_ROOT"`. Script giữ nguyên các tệp có sẵn. Chỉ cần bước này để mở các PDF trên ứng dụng.

Tệp dữ liệu dùng một giao dịch với FK và trigger bật, tự khôi phục Safe Updates. Nếu Workbench dừng trước `COMMIT`, chạy `ROLLBACK;` trong cùng kết nối và mở kết nối mới trước khi nạp lại. Không chạy lại toàn bộ tệp sau khi đã commit. Các tài khoản thử dùng mật khẩu `123456` và miền `.example`.

| Tài khoản | Họ tên | Luồng có dữ liệu |
| --- | --- | --- |
| `admin@troday.example` | Nguyễn Thị Diệu Hương | Duyệt tin, xét hồ sơ và xử lý báo cáo |
| `landlord01@troday.example` | Nguyễn Văn Tấn | Quản lý nhà An Nhiên, hợp đồng, dịch vụ, thu tiền theo nhà và duyệt lịch xem A303 |
| `landlord06@troday.example` | Võ Thị Kim Oanh | Xét yêu cầu thêm người ở phòng Phạm Như Xương |
| `tenant01@troday.example` | Nguyễn Minh An | Đại diện phòng Thành Thái, có lời mời đến/đi, chat chủ trọ và bạn ghép, lịch xem và hóa đơn, chỉ có hợp đồng Thành Thái đang hiệu lực |
| `tenant04@troday.example` | Phạm Thu Hà | Tìm phòng ở ghép tại Tân Phú, có lịch xem và hội thoại |
| `tenant13@troday.example` | Võ Đức Thành | Yêu cầu gia hạn hợp đồng tại Tương Mai |
| `tenant25@troday.example` | Nguyễn Hải Yến | Kết nối ở ghép tại Hòa Khánh, đã gửi yêu cầu thêm người |
| `tenant38@troday.example` | Trần Gia Hân | Nhận bàn giao đại diện A101, xem hóa đơn thay thế 4.682.500 đ |
| `tenant39@troday.example` | Bùi Thanh Tùng | Đã đồng ý chuyển A102 sang A301. Chủ trọ có thể áp dụng ngay |
| `tenant40@troday.example` | Phan Khánh Ly | Xác nhận trả A103 sớm, theo dõi tranh chấp phụ phí chìa khóa |
| `tenant41@troday.example` | Lý Hữu Phát | A201 đã hết hạn nhưng chưa trả phòng |
| `tenant42@troday.example` | Võ Bảo Ngân | Hợp đồng A202 đã xác nhận, chờ chủ trọ ghi nhận chuyển vào |
| `tenant43@troday.example` | Đinh Hoàng Duy | A203 gia hạn, đổi giá thuê và Internet từ đầu tháng |
| `tenant44@troday.example` | Mai Minh Khoa | Được giữ chỗ ở ghép tại A203, chờ xác nhận chuyển vào |
| `tenant45@troday.example` | Hồ Thanh Trúc | Bộ lọc đã lưu, gợi ý ghép trọ, chat và lịch xem A303 |
| `tenant46@troday.example` | Phạm Ngọc Yên | Đã trả A304 và đồng ý thuê A303, chủ trọ có thể lập hợp đồng |
| `tenant47@troday.example` | Lê Đình Khôi | Chờ xét hồ sơ chủ trọ |
| `tenant48@troday.example` | Châu Minh Vũ | Đang bị khóa, dùng admin để kiểm tra mở khóa |
| `tenant49@troday.example` | Nguyễn Ngọc Liên | Có hồ sơ chủ trọ bị từ chối và lý do để nộp lại |
| `tenant50@troday.example` | Nguyễn Ngọc Mai | Mộc Lan 101, hai người ở, hóa đơn giảm 80.000 đ khi bảo trì bơm |
| `tenant52@troday.example` | Trần Lệ Quyên | Mộc Lan 103, một kỳ quá hạn và yêu cầu thêm người chờ duyệt |
| `tenant54@troday.example` | Ngô Bích Vân | Mộc Lan 202, hợp đồng sắp hết hạn, xin gia hạn 6 tháng |
| `tenant56@troday.example` | Đoàn Nhã Uyên | Mộc Lan 204, chờ ghi nhận vào ở |
| `tenant60@troday.example` | Hồ Khánh Linh | Đề nghị xem 301, ghép bạn và chia sẻ tin trong chat |
| `tenant61@troday.example` | Bùi Duy Nam | Đã hẹn xem 302, có tin nhắn ghim trong hội thoại |
| `tenant62@troday.example` | Trịnh Minh Châu | Đã đồng ý thuê 302, chủ trọ có thể lập hợp đồng |
| `tenant64@troday.example` | Võ Ngọc Diệp | Đã xem 303, chờ quyết định thuê |
| `tenant65@troday.example` | Lâm Hà Vi | Đã đồng ý ở cùng Quyên, chờ chủ nhà phê duyệt |

Ở A303, thử xem đề nghị của Minh An và lịch của Trúc trước khi lập hợp đồng cho Yên. Khi gửi hợp đồng, hệ thống sẽ đóng đề nghị chờ và hủy lịch tương lai của cùng phòng.

**Bốn nhà nhiều phòng** dùng cùng trình tự nghiệp vụ để các thành viên có thể thao tác riêng. Dùng hậu tố `@troday.example` với các tên đăng nhập sau.

| Nhà (mã hợp đồng) | Chủ trọ | Người thuê |
| --- | --- | --- |
| Mộc Lan (HD-ML) · Bình Thạnh | landlord01 | tenant50–69 |
| Ban Mai (HD-BM) · Tân Phú | landlord01 | tenant70–89 |
| Sân Trong (HD-ST) · Cầu Giấy | landlord03 | tenant90–109 |
| Gió Mát (HD-GM) · Hải Châu | landlord05 | tenant110–129 |

1. Với `landlord01`, thử đổi giữa Mộc Lan và Ban Mai, lọc và xuất người ở theo nhà. Xem yêu cầu vào ở phòng 103, nhận phòng 204 và gia hạn 202.
2. Chọn kỳ hiện tại khi vừa nạp mẫu. Phòng 102 có bản nháp cộng phí thẻ cổng. Phòng 203 chưa lập hóa đơn, có chỉ số kỳ trước và Internet miễn phí. Dùng phòng này thử lập hóa đơn hàng loạt.
3. Xem tin 301–304, tin 401 chờ duyệt và bản nháp 402. Kiểm tra đề nghị, lịch xem, trường hợp khách không đến và hủy lịch. Lập hợp đồng 302 sau khi thử lịch xem của phòng này vì hợp đồng mới sẽ đóng lịch còn chờ.
4. Dùng `admin` để duyệt tin 401, xem hồ sơ xác minh và xử lý báo cáo. Các số liên hệ đầu 000, mã DEMO và PDF là giả lập. Ảnh minh họa dùng lại URL của tin gốc, cần Internet.

Chạy trong thư mục `BE`. Dùng UTC cho JVM để thời điểm xác nhận của Java khớp với giờ UTC trong MySQL, tránh lệch 7 giờ trên máy dùng giờ Việt Nam. Trong IDE, thêm `-Duser.timezone=UTC` vào VM options.

```powershell
mvn spring-boot:run "-Dspring-boot.run.jvmArguments=-Duser.timezone=UTC"
```

API sử dụng tiền tố `/api/v1`; với cấu hình mẫu, địa chỉ là `http://localhost:8081/api/v1`.

Với database đã tạo trước tính năng chọn khu vực ở ghép, chạy [migration V002](../database/migrations/V002__roommate_preferred_area.sql) trên database trong `DB_URL` trước khi khởi động backend mới.

### Demo đến ngày 30/12/2026

Dùng địa chỉ có đuôi `@troday.example`. Bộ dữ liệu mới có sẵn trong `insert_data.sql`. Nếu đã có dữ liệu bốn nhà, xem [cách bổ sung một lần](../database/README.md#bổ-sung-tuần-demo-3012).

| Tài khoản | Thao tác gợi ý |
| --- | --- |
| `tenant60`, `tenant62`, `tenant64` | Mở Khám phá → Tìm theo hồ sơ, so sánh phòng 301, 302 và 303 ở Mộc Lan. |
| `tenant138` và `tenant142` | Xem kết nối ở ghép đã chấp nhận và tin 301 được chia sẻ trong cuộc trò chuyện. |
| `tenant150` | Có lời mời gửi cho tenant60, lưu tin 301 và đề nghị xem vị trí kê bàn lúc 16 giờ ngày 30/12. |
| `tenant151` | Hẹn xem gác lửng phòng 303 Mộc Lan lúc 18 giờ ngày 30/12. |
| `tenant152`, `tenant153` | Đề nghị xem bếp phòng 302 Ban Mai lúc 19 giờ và lịch xem phòng 304 Sân Trong lúc 20 giờ ngày 30/12. |
| `landlord01` | Mộc Lan có yêu cầu vào ở 503, gia hạn 504 và bàn giao 505. Phòng 501 có giảm trừ, 502 có hóa đơn nháp kèm phí cấp thẻ, 503 nợ kỳ trước. Dùng 203 hoặc 504 để tạo hóa đơn từ chỉ số kỳ trước. |
| `tenant130` đến `tenant134` | Lần lượt là người đại diện các phòng 501–505. Dùng tenant132 và tenant137 để đối chiếu yêu cầu thêm người ở. |
| `admin` | Xác minh nhà Sân Nắng và hồ sơ tenant150, xét tin 506, xem lý do từ chối tin 507, báo cáo và nhật ký. |

Giờ trong bảng theo Việt Nam. Khi nạp từ 23 đến 30/12/2026, 16 khung giờ xem phòng trải từ 24 đến 30/12. Các buổi đã kết thúc trước lúc nạp được mô phỏng ở trạng thái đã xem. Ngoài đợt này, lịch mới trải trong bảy ngày sau ngày nạp. Thao tác trên ứng dụng có thể làm thay đổi trạng thái và kết quả gợi ý.

### Ghi chú dữ liệu khởi tạo

- **Tin phòng.** Dùng lại 60 tin đã crawl từ Phongtro123 và ThuePhongTro, gồm 20 tin mỗi thành phố tại TP. Hồ Chí Minh, Hà Nội và Đà Nẵng. Giữ giá và diện tích theo bản crawl, địa chỉ, tiện ích và 280 liên kết ảnh. Mỗi cụm tin trong SQL có URL nguồn. Mục “Mô tả thêm” tóm tắt đường đi, khu vực xung quanh, giờ giấc hoặc điều kiện thuê từ bản crawl. Các tin mô phỏng bổ sung dùng tình huống riêng. Khi thêm tin mẫu, giữ giá, tiền cọc, diện tích, sức chứa, tiện ích và dịch vụ ở các trường riêng. Tên nhà được đặt theo địa điểm. Tiền cọc, sức chứa, phí dịch vụ, tài khoản chủ trọ và tình trạng khai thác là dữ liệu xây dựng cho kiểm thử. Giá và ảnh có thể thay đổi ở trang nguồn.
- **Gợi ý phòng.** Có 72 hồ sơ tìm trọ với phần mô tả riêng. Khi dịch vụ AI đang chạy và đã lập chỉ mục tin còn trống, đăng nhập bằng từng tài khoản dưới đây, vào **Khám phá → Tìm theo hồ sơ**. Ba hồ sơ có cùng điều kiện lọc tại Bình Thạnh. Mở **Sửa hồ sơ tìm trọ** để đối chiếu nhu cầu với phòng được gợi ý.

  | Tài khoản | Nhu cầu nổi bật | Phòng dự kiến đứng đầu ở Nhà trọ Mộc Lan |
  | --- | --- | --- |
  | `tenant60@troday.example` | Góc làm việc sát cửa kính, ban công đón nắng | 301 |
  | `tenant62@troday.example` | Bếp tách chỗ ngủ để nấu ăn mỗi tối | 302 |
  | `tenant64@troday.example` | Nhóm sinh viên muốn ngủ trên gác và học bên dưới | 303 |

  Thứ tự có thể thay đổi nếu tin hết hạn, phòng được giữ chỗ hoặc người thuê sửa hồ sơ.

- **Hồ sơ ở ghép.** Bốn hồ sơ mới gắn với kịch bản An Nhiên. Các hồ sơ còn lại lấy 36 dòng trong CSV 10.000 dòng, chọn theo giới tính, bối cảnh công việc và kiểu ở tương thích để xây kịch bản. `requirements_snapshot` lưu `sourceUserId` và `sourceAge` để đối chiếu. Nghề nghiệp và dữ liệu sinh hoạt được Việt hóa. Tên, lời giới thiệu và nơi muốn ở được xây dựng theo các khu vực có phòng. Khoảng ngân sách tính bằng VNĐ/người/tháng, căn theo phần tiền chia đôi của một phòng trong khu vực, với độ rộng điều chỉnh từ khoảng ngân sách nguồn. Hồ sơ tìm phòng và bộ lọc dùng giá cả phòng. [Lifestyle Preferences Dataset](https://huggingface.co/datasets/cive202/Lifestyle_Preferences_Dataset)
- **Tiêu chí sinh hoạt.** Giữ giờ giấc, hút thuốc, gọn gàng, tiếng ồn, khách ghé và thú cưng. Gộp nhóm hút thuốc của CSV thành ba lựa chọn tiếng Việt và dùng `pets` để biểu diễn việc có nuôi và mức chấp nhận bạn cùng phòng nuôi. `guests_preference` được dùng để xây cả tần suất bản thân có khách và mức tần suất mong muốn. Bỏ giờ thức chính xác, uống rượu bia, chế độ ăn, cách học, sở thích và loại phòng ưa thích khỏi hồ sơ seed để tập trung vào việc ở chung. Giữ giới tính mong muốn ở trường riêng của hồ sơ.
- **Nghiệp vụ.** Có hợp đồng, hóa đơn nhiều kỳ với chỉ số điện nước nối tiếp, lịch xem, lời mời ở ghép, yêu cầu thêm người, gia hạn và báo cáo. Lịch sử đại diện được trigger tạo khi nạp hợp đồng. Phiên và mã xác thực được seed dưới dạng lịch sử đã hết hạn. Ảnh phòng tải từ URL nguồn. Bảng `files` lưu thông tin tệp. Kho upload chứa PDF giả lập cho hồ sơ, hợp đồng và báo cáo. Nội dung hợp đồng vẫn đọc được trong `contract_revisions`.
- **Kịch bản tenant01.** Trần Ngọc Mai gửi lời mời chờ phản hồi. Lê Hoàng Nam đã kết nối, có tin phòng được chia sẻ trong chat và một yêu cầu vào ở chờ Nam đồng ý. Lý Thường Kiệt có lịch đã hẹn, Lương Thế Vinh có đề nghị chờ duyệt, Trường Chinh có lịch đã xem đang chờ quyết định thuê. Hợp đồng Ung Văn Khiêm chờ Minh An xác nhận hoặc góp ý; phòng được giữ theo trạng thái hợp đồng. Khối `BEGIN TENANT01 WORKFLOW DATA` trong `insert_data.sql` có thể nạp riêng vào database local đã có seed, trong một giao dịch.
- **Bảng phát sinh khi chạy.** `api_request_replays` nhận dữ liệu khi gửi yêu cầu API. `post_embeddings` được hệ thống tạo khi chạy mô hình. `roommate_pair_feedback` nhận nhãn do người dùng đánh giá phù hợp để phục vụ huấn luyện. Migration `api_idempotency` thuộc luồng schema V5 riêng và có dữ liệu khi phát sinh yêu cầu xác thực tương ứng.

## Cập nhật BE/FE ngày 17/11/2026

Xem [bảng thay đổi theo BE-01…BE-27, FE-01…FE-06 và kiểm tra](../docs/BE_FE_2026-11-17.md).

Các GET danh sách nhận `page=1&pageSize=20&q=...`, trả `data.items` và `meta.pagination`; pageSize từ 1 đến 100. Khởi động lại cả BE và FE để dùng adapter mới. Thêm PUT/GET `/files/{id}/content` để tải/đọc bytes.

Spring tạo các bảng phụ bằng `src/main/resources/api-support.sql` (CREATE TABLE IF NOT EXISTS), giữ nguyên schema nghiệp vụ và dữ liệu cũ. Tài khoản DB cần quyền tạo bảng ở lần đầu, hoặc DBA chạy file này trước. Pool MySQL được đặt UTC/READ COMMITTED. Không chạy lại schema/seed trên DB đã có dữ liệu.

Tham khảo các biến mới trong `.env.example`: kho tệp/khóa ký URL, provider gửi mã hoặc inbox local cho phát triển, allowlist `PAPER_IMPORT_USER_IDS` và bật/tắt worker. Mặc định không cấp quyền import và không giả gửi mã khi chưa cấu hình provider. Với local có thể đặt `VERIFICATION_LOCAL_INBOX=../.cache/local-inbox` trong `.env`; thư mục này chỉ dùng cho phát triển.

`mvn test` chạy kiểm thử API contract, validation, ranh giới kiến trúc, phân trang và lưu file. `mvn package` chạy các kiểm tra này trước khi đóng gói. Bộ hồi quy API thật dùng Python, có yêu cầu cờ ghi rõ ràng và DB tạm; xem hướng dẫn trong tài liệu thay đổi. Các kiểm tra trên DB tạm không thay thế kiểm tra migration/backup dữ liệu thật.
