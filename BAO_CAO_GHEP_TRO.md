# Báo cáo thuật toán ghép trọ Trọday

## Tóm tắt

Trọday gợi ý bạn ở ghép dựa trên khu vực, ngân sách, ngày có thể vào ở, tình trạng chỗ ở, giới tính mong muốn và thói quen sinh hoạt. Đề xuất triển khai theo hai giai đoạn. Giai đoạn 1 dùng công thức có trọng số cố định và thu phản hồi. Giai đoạn 2 huấn luyện Logistic Regression, sau đó kiểm tra xem mô hình có đưa được nhiều hồ sơ phù hợp hơn lên đầu danh sách hay không.

## 1. Hiện trạng

- **Khu vực.** Trên web và mobile, người dùng gõ để tìm rồi chọn tên trong danh mục. Backend kiểm tra mã và lưu tên hiển thị. Hồ sơ cùng mã khu vực có điểm khu vực cao hơn hồ sơ chỉ cùng tỉnh/thành. Hồ sơ cũ vẫn hiện tên đã nhập và cần xác nhận lại để có mã.
- **Điều kiện bắt buộc.** Các tiêu chí sinh hoạt bắt buộc được kiểm tra hai chiều. Tiêu chí số hiện yêu cầu đúng giá trị đã chọn. Giới tính mong muốn hiện tham gia tính tương đồng.
- **Xếp hạng.** Backend tính tương đồng bằng embedding khi dịch vụ AI khả dụng và dùng vector có cấu trúc khi cần dự phòng. Hệ thống chọn tối đa 100 ứng viên rồi mới gọi mô hình Logistic Regression để xếp lại nếu có mô hình khả dụng.
- **Phản hồi.** Backend lưu đánh giá phù hợp của từng bên cùng phiên bản hồ sơ và đặc trưng của cặp trong `roommate_pair_feedback`. Repo có sẵn chương trình xuất phản hồi và huấn luyện.

Hai điểm cần sửa trước là khoảng ngân sách chỉ giao tại một mức giá đang được tính bằng 0, và điểm trùng mã khu vực cần được đưa trực tiếp vào bước chọn ứng viên. Ví dụ, người đặt đúng 3 triệu và người chấp nhận 2–4 triệu có thể thống nhất ở 3 triệu. Công thức hiện tại đo độ dài khoảng giao nên cho điểm 0 trong trường hợp này.

[So khớp tiêu chí](BE/src/main/java/com/troday/api/service/RoommateFeatures.java) · [Chọn và xếp hạng ứng viên](BE/src/main/java/com/troday/api/service/RoommateService.java)

## 2. Giai đoạn 1 — Chấm điểm theo quy tắc

Kiểm tra yêu cầu bắt buộc của cả hai bên trước. Ví dụ, nếu Lan chỉ chấp nhận người không nuôi thú cưng thì Minh bị loại khi khai có nuôi mèo. Nếu Lan chỉ ưu tiên người không nuôi, Minh nhận điểm thấp hơn ở tiêu chí này và vẫn được xét. Khi đặt điều kiện về mức gọn gàng, form cần ghi rõ người dùng chọn đúng một mức hay chọn ngưỡng tối thiểu.

| Thành phần | Trọng số khởi đầu | Điểm từ 0 đến 1 |
|---|---:|---|
| Khu vực | 30% | Cùng mã được 1. Cùng tỉnh/thành nhưng khác mức hoặc mã khu vực được 0,5. Khác tỉnh/thành được 0. |
| Ngân sách | 25% | Không giao được 0. Có mức giá chung dùng `0,5 + 0,5 × tỷ lệ giao`. Hai mức giá cố định bằng nhau được 1. |
| Sinh hoạt | 25% | So mong muốn của mỗi người với thói quen của người kia, tính theo mức quan trọng và lấy trung bình hai chiều có dữ liệu. |
| Ngày có thể ở ghép | 10% | `max(0, 1 − số ngày lệch / 30)`. |
| Tình trạng chỗ ở | 10% | Hai người cùng tìm, hoặc một người có chỗ và một người đang tìm, được 1. Hai người đều có chỗ được 0. |

Tỷ lệ giao ngân sách là độ dài khoảng giao chia cho độ dài khoảng hợp. Nếu hai khoảng chỉ chạm nhau thì tỷ lệ giao bằng 0 và điểm ngân sách bằng 0,5. Điểm tổng bằng `100 × tổng (trọng số × điểm thành phần) / tổng trọng số của tiêu chí có dữ liệu`. Khi bằng điểm, ưu tiên cặp có nhiều tiêu chí đã đối chiếu hơn. Các trọng số trên là mức khởi đầu để kiểm thử.

**Ví dụ Lan–Minh.** Hai người cùng phường, ngân sách lần lượt 2–4 và 3–4 triệu, ngày vào ở lệch 15 ngày và cùng đang tìm phòng. Lan ưu tiên người không nuôi thú cưng với mức quan trọng 5, đồng thời muốn bạn ở ghép gọn gàng mức 4 với mức quan trọng 3. Minh nuôi mèo, cả hai đều khai gọn gàng mức 4 và Minh chỉ đặt yêu cầu về gọn gàng. Điểm sinh hoạt theo chiều Lan → Minh là `3 / (5 + 3) = 0,375`, chiều Minh → Lan là `1`. Điểm tổng là `30 + 18,75 + 17,19 + 5 + 10 ≈ 81/100`.

## 3. Giai đoạn 2 — Thu dữ liệu và huấn luyện

| Điểm thu thập | Dữ liệu | Mục đích |
|---|---|---|
| Thẻ gợi ý xuất hiện trên màn hình | Hai mã hồ sơ, phiên bản hồ sơ, thời điểm đầu tiên, thứ hạng và phiên bản thuật toán | Biết người dùng đã thấy hồ sơ nào và hồ sơ xuất hiện ở vị trí nào. |
| Người dùng đánh giá | Phản hồi mỗi bên và đặc trưng của cặp tại phiên bản tương ứng | Tạo nhãn huấn luyện. |
| Lời mời gửi trực tiếp từ thẻ | Mã lời mời và trạng thái phản hồi | Đo tỷ lệ lời mời được chấp nhận từ các gợi ý đầu. |

Khi cả hai đánh giá phù hợp, gán nhãn `1`. Khi ít nhất một người đánh giá không phù hợp, gán nhãn `0`. Cặp chưa đủ phản hồi vẫn dùng được để đo lượt xem và tương tác. Đặc trưng huấn luyện lấy từ phiên bản hồ sơ lúc gợi ý, để việc sửa hồ sơ về sau không làm thay đổi ý nghĩa phản hồi cũ.

Chia dữ liệu theo hồ sơ thành tập huấn luyện, kiểm định và kiểm thử. Chuẩn hóa đặc trưng dựa trên tập huấn luyện, rồi cho Logistic Regression học hệ số của từng đặc trưng. Điểm mô hình có dạng `sigmoid(hệ số chặn + tổng (đặc trưng đã chuẩn hóa × hệ số học được))`. Các hệ số có thể dương hoặc âm và không cần cộng thành 100%. Bộ lọc bắt buộc vẫn chạy trước bước này.

So sánh mô hình với công thức cố định trên cùng tập ứng viên. Dùng Average Precision để kiểm tra mô hình có đưa cặp phù hợp lên đầu hay không. Khi thử nghiệm trên app, theo dõi thêm tỷ lệ lời mời từ 10 gợi ý đầu được chấp nhận và tỷ lệ người dùng nhận quá ít gợi ý.

[Quy tắc gán nhãn và chương trình huấn luyện](AI/roommate_recommendation/train.py) · [Xuất dữ liệu huấn luyện](AI/roommate_recommendation/export_feedback.sql)

## 4. Trạng thái triển khai

- **Đã triển khai trước đó:** chọn khu vực trên web và mobile, lưu mã địa danh và so khớp theo mã ở backend.
- **Đề xuất cho bước tiếp theo:** ghi lượt hiển thị thẻ và liên kết với lời mời, áp dụng công thức 0–100 trước khi giới hạn ứng viên, thu đủ phản hồi rồi huấn luyện lại mô hình. Ví dụ và trọng số trong báo cáo minh họa thiết kế đề xuất.
