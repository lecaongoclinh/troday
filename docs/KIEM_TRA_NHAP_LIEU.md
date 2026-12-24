# Rà soát nhập liệu Trọday

## Phạm vi

Danh mục [contract.json](../shared/api/contract.json) có 60 bộ định nghĩa với 205 trường và 181 API, trong đó 83 API có khai báo trường đầu vào. [Kiểm thử định dạng](../shared/tests/validation.test.ts) duyệt 67 khai báo số trong các bộ định nghĩa và 63 khai báo số tại từng API. Hai nhóm có trường trùng nhau. Mỗi khai báo thuộc kiểu `integer`, `decimal`, `money`, `id` hoặc `id[]` đều được thử với `abc`, `2abc` và `1e3` khi nhập và khi kiểm tra trước lúc gửi.

Các ô tạo riêng trên Web và Mobile còn có quy tắc theo nghiệp vụ. Ví dụ, mã phòng và mã hợp đồng do người dùng đặt có thể chứa chữ. Mã tài nguyên dùng để gọi API phải là số nguyên dương. Số giấy tờ được giữ dạng văn bản, tối đa 30 ký tự.

## Các trường cần kiểm tra khi thay đổi form

| Chức năng | Thử nhập | Kết quả mong đợi |
| --- | --- | --- |
| Đăng ký, đặt lại mật khẩu | Điện thoại có chữ, OTP `001234`, mật khẩu mới chỉ có khoảng trắng | Điện thoại gồm 9–15 chữ số, cho phép dấu + ở đầu. OTP giữ đủ 6 chữ số. Mật khẩu mới từ 10 ký tự và không được toàn khoảng trắng. |
| Nhà và phòng | Mã `A101`, diện tích `21.75`, sức chứa `2.5`, `-1`, `1e3` | Giữ nguyên mã phòng. Diện tích dương, tối đa 2 số lẻ. Sức chứa là số nguyên dương. |
| Giá thuê, tiền cọc, dịch vụ, ngân sách | `3500000.50`, `-1`, `1.000.000`, `1.001` | Giá trị tiền không âm, tối đa 13 chữ số nguyên và 2 số lẻ. Kiểm tra thêm mức tối thiểu theo nghiệp vụ. |
| Hóa đơn và nhập chỉ số | `0.001`, `1.2345`, chỉ số cuối nhỏ hơn chỉ số đầu | Chỉ số là số nguyên không âm, tối đa 9 chữ số. Chỉ số đầu lấy từ kỳ trước được khóa. Chỉ số cuối phải từ chỉ số đầu trở lên. |
| Tìm phòng, tìm người ở ghép | Dán chữ vào giá, nhập khoảng đảo chiều, nhập tiện ích bằng tiếng Việt | Áp dụng định dạng riêng cho trường số và kiểm tra quan hệ giữa hai đầu khoảng. Giữ nguyên văn bản ở ô tiện ích. |
| Lịch xem, đánh giá | Thời lượng lẻ, số sao ngoài khoảng 1–5 | Chọn 30, 60, 90 hoặc 120 phút. Điểm đánh giá là số nguyên từ 1 đến 5. |
| Hợp đồng và người ở | `HD-ML-203`, ngày kết thúc trước ngày bắt đầu, lời mời qua `09abc` | Giữ nguyên mã hợp đồng. Báo lỗi ngày và thông tin liên hệ sai. |
| Tin đăng, nhắn tin, quản trị | Thử chuỗi rỗng, khoảng trắng ở ô bắt buộc, tiếng Việt có dấu, mã tham chiếu sai | Ô văn bản giữ dấu tiếng Việt. Kiểm tra trường bắt buộc và mã tham chiếu theo loại dữ liệu. |

## Kiểm tra lại

- Web dùng [bộ xử lý nhập liệu](../FE_Web/src/data/formInputs.js) cho thao tác gõ, dán, thả và gửi form. Khi dán vào ô HTML kiểu số, dùng dấu chấm cho phần thập phân để tránh trình duyệt bỏ dấu phẩy. Thử cả chọn hết rồi thay thế, xóa và nhập lại.
- Mobile sử dụng [quy tắc nhập chung](../shared/api/input.ts). Ô thập phân dùng `updateDraft` đổi dấu phẩy thành dấu chấm. Nếu một lần dán chứa ký tự sai, ô giữ giá trị trước đó. Danh sách mã và khoảng giá trị có quy tắc dấu phẩy riêng.
- BE kiểm tra lại dữ liệu qua DTO và [InputNumbers](../BE/src/main/java/com/troday/api/validation/InputNumbers.java). Chạy [kiểm thử API](../BE/tests/test_regressions.py) với CSDL kiểm thử riêng vì các luồng này tạo và cập nhật bản ghi.
- Từ thư mục gốc dự án, chạy `node --experimental-strip-types --test shared/tests/*.test.ts`, `npm --prefix FE_Web run test:browser`, `npm --prefix FE_Mobile run typecheck` và `npm --prefix FE_Mobile test`. Đặt biến `TRODAY_LIVE_API_URL` trỏ tới BE thử nghiệm để chạy cả kiểm thử kết nối.

Các bài Chrome dùng dữ liệu mô phỏng, có thử gõ và dán ở một số ô đại diện. Kiểm thử danh mục theo kiểu dữ liệu không bao quát từng thao tác trên mọi màn hình. Vẫn cần thử bàn phím tiếng Việt, tự động điền và dán từ ứng dụng ngoài trên thiết bị Android, iOS thật.
