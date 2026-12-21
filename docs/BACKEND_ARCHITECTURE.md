# Cấu trúc backend Trọday

Backend sử dụng Spring Boot 3.5, Java 17 và Maven. Mã được chia theo tầng; các adapter hạ tầng có package riêng. URL và cấu trúc dữ liệu công khai tiếp tục phục vụ web/mobile hiện tại.

```text
com.troday.api
├── config                  Cấu hình Spring, CORS, MVC và Jackson
├── controller              Nhận HTTP, bind/validate DTO, chọn status và response
├── dto                     Dữ liệu đầu vào/đầu ra và tiêu chí thao tác
├── service                 Điều phối nghiệp vụ và transaction
├── repository              Spring Data JPA
│   ├── jdbc                SQL, khóa bản ghi, stored procedure, JDBC row mapping
│   └── projection          Kết quả đọc bất biến dùng chung giữa repository và service
├── entity                  Ánh xạ dữ liệu JPA
├── exception               Lỗi nghiệp vụ không phụ thuộc HTTP
├── security                Xác minh session và tạo danh tính người dùng
├── storage                 Cổng lưu file và adapter filesystem
├── integration
│   ├── ai                  HTTP client gọi dịch vụ AI
│   └── verification        Adapter gửi mã xác minh
├── recommendation          Tạo đặc trưng, vector và xếp hạng
├── catalog                 Đọc danh mục khu vực
├── realtime                Cổng phát sự kiện cho tầng nghiệp vụ
├── job                     Tác vụ theo lịch
├── support                 Tiện ích serialization dùng chung
└── web                     Adapter HTTP dùng chung
    └── realtime            Kết nối SSE, heartbeat và vòng đời subscription
```

**Chiều phụ thuộc**

```text
HTTP → controller → service → repository → MySQL
                  ↘ security → repository
                       service → FileStorage → LocalFileStorage
                       service → RealtimePublisher ← web.realtime.RealtimeHub
job → service → repository
```

Controller không gọi repository. Service không nhận servlet request, đọc header, tạo `ResponseEntity`, trả `ApiResponseDto` hoặc thực thi SQL. Repository không gọi service, controller, security hay HTTP adapter.

`OperationContextResolver` chuyển request thành `OperationContext`: danh tính đã được xác minh, tiêu chí tìm kiếm và phiên bản kỳ vọng. Context không chứa servlet, access token hoặc refresh token. Refresh token được bind riêng ở endpoint làm mới phiên.

`SessionAuthenticator` kiểm tra bearer session và trạng thái tài khoản. Các use case sử dụng `context.actor().requireUserId()` hoặc `requireAdminId()`. SSE xác minh lại token khi heartbeat để đóng kết nối đã bị thu hồi.

**HTTP và DTO**

Controller bind các DTO tài khoản/xác minh bằng Bean Validation. Các payload PATCH, snapshot và tài liệu nghiệp vụ linh hoạt vẫn có thể dùng `JsonNode`; đây là dữ liệu đầu vào của use case, không phải servlet request.

HTTP status thành công được khai báo bằng annotation trên controller. `http-contract.json` phục vụ tài liệu và công cụ đối chiếu; response advice không đọc file này để quyết định status lúc chạy.

`ApiAdvice` chỉ định dạng response: envelope, metadata, ETag và biểu diễn ID/số tiền tương thích frontend. `ApiExceptionHandler` chuyển `DomainException`/lỗi validation/lỗi persistence thành lỗi HTTP. Bảng ánh xạ `Failure → HTTP status` nằm trong `web.FailureStatus`.

Các kết quả phân trang được tạo trong service/repository. `ResultPage` giữ hành vi lọc và phân trang của các collection hiện có; các truy vấn đã phân trang SQL được giữ nguyên. Advice không lọc hoặc cắt danh sách. Danh sách tin nhắn dùng cursor nên giữ nguyên kết quả của use case.

**Truy cập dữ liệu và transaction**

JPA repository quản lý entity và truy vấn theo entity. Repository JDBC chứa SQL, phép join, allowlist cột lọc, ánh xạ JDBC và gọi stored procedure. Service truyền ID, tiêu chí tìm kiếm hoặc giá trị nghiệp vụ; không truyền `JdbcTemplate` hay callback JDBC.

Stored procedure trong schema hiện tại tự quản lý transaction. Các use case gọi procedure tiếp tục giữ ranh giới giao dịch hiện có; không thêm `@Transactional` bao ngoài các procedure này. Các thao tác thuần Java/JPA giữ transaction của service. `VerificationAttemptRepository` dùng transaction riêng để lưu số lần nhập mã sai ngay cả khi thao tác xác minh bên ngoài rollback.

`WorkflowRepository` cung cấp các thao tác persistence chung như gọi procedure, khóa hợp đồng và phân trang ID. `DomainPolicy` chỉ phối hợp các chính sách truy cập/trạng thái, kiểm tra phiên bản, audit và thông báo qua các dependency chuyên trách; không cung cấp kết nối database công khai.

Schema chạy mới chính thức là `BE/schema.sql` cho database `troday`. `BE/insert_data.sql` chỉ dùng cho local/test. Schema đã gồm 7 bảng hỗ trợ API. Spring có thể chạy lại `BE/src/main/resources/api-support.sql` với `IF NOT EXISTS`. Khi thay đổi cấu trúc, đồng bộ `BE/schema.sql` và `BE/schema_v2.sql` cùng phần bảng hỗ trợ tương ứng. Các bản SQL V5 trong `database/source` và migration V001 là lịch sử triển khai riêng; không trộn với bootstrap hiện tại.

Schema giữ FK chính và CHECK bảo vệ các bất biến nghiệp vụ; bỏ 8 FK bắc cầu đã được chứng minh dư thừa. Các kiểm tra giá trị đơn giản được thực hiện tại DTO/service hoặc entity qua `validation.ValueRules`, không phụ thuộc HTTP. Xem [chính sách ràng buộc và migration V004](DATABASE_CONSTRAINT_POLICY.md) trước khi thêm luồng ghi hoặc xóa dữ liệu.

**File và realtime**

`FileService` kiểm tra chủ sở hữu, mục đích, trạng thái và các tham chiếu nghiệp vụ. `FileStorage` xử lý lưu bytes, kiểm tra hash/type, đường dẫn và chữ ký. `FileController` tạo URL, header tải xuống và chuyển kết quả thành resource HTTP.

Nghiệp vụ chỉ phát sự kiện qua `RealtimePublisher`. `web.realtime.RealtimeHub` quản lý `SseEmitter`; sự kiện trong transaction được gửi sau commit.

**Kiểm tra và mở rộng**

Chạy trong `BE`:

```powershell
mvn clean test
mvn package
```

`LayerArchitectureTest` kiểm tra chiều phụ thuộc, ngăn HTTP/JDBC/SQL lọt vào service, ngăn web adapter truy cập repository trực tiếp và kiểm tra constructor injection. Các test khác kiểm tra API contract, validation, phân trang, filesystem và chữ ký tải file.

`tests/test_regressions.py` kiểm tra API thật trên MySQL riêng. Chỉ chạy với API và database tạm, bật `TRODAY_ALLOW_TEST_WRITES=1`; bộ test có ghi dữ liệu. Không trỏ vào database local đang sử dụng hoặc production.

Khi thêm endpoint: khai báo request DTO và validation ở controller, đặt quy tắc nghiệp vụ trong service, đặt truy vấn ở repository và ánh xạ lỗi bằng `Failure`. Chỉ thêm package mới khi có một trách nhiệm cụ thể cần tách.

Đợt refactor ngày 13/12/2026 đã được kiểm tra bằng 22 test Java và 29 kịch bản hồi quy API trên MySQL tạm. Danh sách 188 endpoint trước và sau refactor được đối chiếu không thay đổi.

Ngày 13/12/2026: gỡ hai API gửi/nhận liên kết tài khoản với lượt cư trú, DTO/service/query và các thao tác web/mobile. Còn 186 mapping controller (184 mục API nghiệp vụ và hai API truyền nội dung file). V005 dọn cấu trúc token liên kết; giữ quan hệ tài khoản/người thuê hiện có. Xem chính sách database để áp dụng migration theo thứ tự.

Dịch vụ theo nhà: đã gỡ danh mục `rental_services` cùng entity/repository và API-137/138/139. BillingService quản lý `house_services` và `room_services`; còn 183 mapping controller, tương ứng 181 API nghiệp vụ và hai API truyền file. V006 nâng cấp database mà giữ nguyên cấu hình dịch vụ và hóa đơn.
