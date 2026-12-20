# Bảng rà soát lỗi báo cáo DATN_V1

**Tài liệu rà soát:** [Báo cáo DATN_V1.docx](./Báo%20cáo%20DATN_V1.docx)  
**Căn cứ:** các lưu ý của giảng viên và đối chiếu nội dung hiện có trong báo cáo. Số trang dưới đây lấy theo mục lục của bản DOCX, vì vậy cần cập nhật lại sau khi chỉnh sửa và cập nhật mục lục.

## 1. Lỗi cần ưu tiên sửa trước khi gửi

| STT | Mức độ | Vị trí hiện tại | Lỗi/chưa hợp lý | Đề xuất xử lý |
|---:|---|---|---|---|
| 1 | **Nghiêm trọng** | Bìa; Lời mở đầu; Kết luận | Chưa có căn cứ thể hiện tên đề tài trên bìa đã khớp tuyệt đối với tên đăng ký trên hệ thống của trường. Trong báo cáo còn dùng lẫn **Trọday**, **Troday** và **TrọDay**. | Sao chép đúng một tên đề tài từ hệ thống đăng ký; dùng thống nhất tên sản phẩm “Trọday” trong toàn văn, hình, bảng và mã nguồn. |
| 2 | **Nghiêm trọng** | Sau “LỜI CẢM ƠN”, mục lục | Thiếu trang phân công công việc theo yêu cầu: STT, họ tên–MSV, công việc, tỷ lệ đóng góp. | Chèn “PHÂN CÔNG CÔNG VIỆC” ngay sau Lời cảm ơn; tổng tỷ lệ đóng góp phải bằng 100%. Cập nhật mục lục. |
| 3 | **Nghiêm trọng** | Chương 1, 2, 3; mục lục tr. 15, 27, 83 | Chương 1 chỉ khoảng tr. 15–26, Chương 2 khoảng tr. 27–82, Chương 3 khoảng tr. 83–95. Như vậy Chương 1 chưa đạt tối thiểu 15 trang; Chương 2 quá dài; Chương 3 chỉ khoảng 13 trang, chưa đạt định hướng 25–30 trang. | Cân đối lại dung lượng: Chương 1 tối thiểu 15 trang; Chương 2 khoảng 25 trang bằng cách rút gọn UC/biểu đồ/diễn giải trùng; Chương 3 khoảng 25–30 trang bằng các chức năng chính đã cài đặt và ảnh minh chứng có chọn lọc. |
| 4 | **Nghiêm trọng** | 2.1.1, Bảng tác nhân, phần kết luận Chương 1 và 2 | Số nhóm tác nhân không thống nhất: bảng có “Người dùng (User)”, “Người thuê”, “Chủ trọ”, “Quản trị viên”; phần hiện trạng nói 4 nhóm gồm khách, người thuê, chủ trọ, quản trị viên; nhưng kết luận Chương 1 và 2 lại nói 3 nhóm. “Người dùng” vừa là khái niệm tổng quát vừa được liệt kê như actor riêng. | Quyết định rõ mô hình actor: nếu “Người dùng” là actor tổng quát thì thể hiện quan hệ kế thừa với Người thuê/Chủ trọ/Quản trị viên; nếu khách là actor riêng thì dùng thống nhất “Khách truy cập”. Sửa bảng, UC tổng quan, yêu cầu chức năng và kết luận cho cùng một mô hình. |
| 5 | **Nghiêm trọng** | 2.2.1–2.2.4, Hình 1–20 | Phần UC chi tiết đang chia thành khoảng 19 UC/module, trong khi yêu cầu là biểu đồ UC tổng quát phải gom thành các khối chính và UC chi tiết chỉ chọn 4–5 chức năng đặc trưng. Cấu trúc hiện tại làm Chương 2 dài và phân tán trọng tâm. | UC tổng quát chỉ giữ các khối: tài khoản, phòng/tin đăng, lịch xem–thuê, hợp đồng–hóa đơn, ở ghép, quản trị. Chọn 4–5 UC đặc trưng để vẽ chi tiết và đặc tả; các chức năng còn lại mô tả ngắn trong bảng yêu cầu hoặc phụ lục nếu cần. |
| 6 | **Nghiêm trọng** | 2.2.5, Bảng 4–11 | Chưa có đoạn dẫn bắt buộc trước phần đặc tả UC: “Do số lượng UC trong hệ thống rất nhiều…”. | Bổ sung đoạn dẫn đúng ý giảng viên, nêu rõ tiêu chí chọn 4–5 UC và phạm vi của phần đặc tả. |
| 7 | **Nghiêm trọng** | 2.2.2–2.2.5 | UC và kịch bản chưa đồng bộ. UC chi tiết có “Quản lý tin đã lưu”, “Trao đổi qua hội thoại”, “Phản hồi hợp đồng”, “Yêu cầu điều chỉnh hợp đồng”, “Tra cứu hóa đơn”, “Quản lý dịch vụ”, “Quản lý cư trú”, nhưng phần đặc tả chỉ có 8 kịch bản và không phải tất cả UC trên được đặc tả. Ngược lại, kịch bản “Đăng ký tài khoản và đăng nhập” không thể hiện rõ trong danh sách UC chi tiết. | Lập ma trận **UC – kịch bản – activity – sequence – chức năng cài đặt**. Mỗi UC được chọn phải có đúng tên và đúng luồng tương ứng trong các phần; bỏ hoặc gom các UC không được phân tích. |
| 8 | **Nghiêm trọng** | 2.3.2, Bảng 20–25 | Sequence gồm đăng nhập, thêm phòng, tạo tin, tìm kiếm, lịch xem và thống kê; nhưng các kịch bản/UC nổi bật lại gồm hợp đồng, mời ở ghép và hóa đơn. “Xem thống kê của chủ trọ” cũng chưa xuất hiện tương ứng trong danh sách UC chi tiết và 8 kịch bản. | Chỉ giữ sequence của 4–5 UC đã chọn. Tên sequence phải trùng 100% với UC và kịch bản; loại sequence thống kê nếu không phải chức năng đặc trưng hoặc bổ sung đầy đủ UC/kịch bản liên quan. |
| 9 | **Nghiêm trọng** | Các Hình UC, Activity, Sequence | Chưa có bằng chứng trong phần văn bản cho việc đã xác định và thống nhất quan hệ `include`/`extend`; nguy cơ dùng sai quan hệ hoặc dùng để mô tả thứ tự xử lý. | Rà lại từng quan hệ: `include` dùng cho hành vi bắt buộc được gọi lại; `extend` dùng cho hành vi mở rộng có điều kiện. Đồng bộ quan hệ giữa UC tổng quan, UC chi tiết, kịch bản và activity; không dùng `include`/`extend` thay cho gọi API hay bước giao diện. |
| 10 | **Nghiêm trọng** | 2.2.5.1–2.2.5.8 | Một số kịch bản gộp nhiều nghiệp vụ độc lập vào một UC, ví dụ “Đăng ký tài khoản và đăng nhập”, “Tạo tin đăng và xét duyệt”, “Đề nghị, duyệt lịch xem và ghi nhận quyết định thuê”. Việc gộp này làm actor, tiền/hậu điều kiện và luồng thay đổi giữa chừng. | Tách UC khi có mục tiêu, actor hoặc trạng thái kết thúc khác nhau; nếu vẫn gộp thì nêu rõ các UC con và quan hệ `include`, đồng thời không để kịch bản chuyển actor mà không có bước/điều kiện rõ ràng. |
| 11 | **Nghiêm trọng** | 2.2.5.4, Bảng 7 | Luồng lịch xem và quyết định thuê chưa hoàn toàn nhất quán: hậu điều kiện nói tạo điều kiện lập hợp đồng, nhưng các bước không mô tả đầy đủ việc chủ trọ xác nhận “đã đến xem” và các trạng thái chuyển tiếp; câu “Người chọn Đề nghị lịch xem” thiếu chủ thể. | Chuẩn hóa trạng thái và actor: Chờ duyệt → Đã chấp nhận → Đã xem/Không đến/Hủy → Đồng ý thuê/Không thuê. Mỗi chuyển trạng thái phải có actor thực hiện, điều kiện và kết quả. |
| 12 | **Nghiêm trọng** | 2.2.5.5, Bảng 8 | Kịch bản hợp đồng có lỗi logic ngày: bước 3 dùng hợp đồng đến 31/05/2027; phần điều chỉnh ở Bảng 9 lại ghi ví dụ gia hạn đến 30/11/2027 nhưng hậu điều kiện ghi 31/10/2027. | Chọn một mốc ngày duy nhất và sửa toàn bộ ví dụ, hậu điều kiện, ngoại lệ, hình và dữ liệu demo theo mốc đó. |
| 13 | **Nghiêm trọng** | 2.2.5.8, Bảng 11 | Đánh số bước bị lặp/quay ngược: sau bước 6 phát hành hóa đơn lại có bước 5 và 6 cho người thuê. Điều này làm kịch bản không thể hiện được trình tự trước–sau. | Đánh lại toàn bộ bước theo một luồng thống nhất; tách luồng chủ trọ và luồng người thuê hoặc dùng nhánh/ngoại lệ rõ ràng. |
| 14 | **Nghiêm trọng** | 2.4, Bảng 26, Hình ERD | Phần thiết kế CSDL thiếu đoạn đề dẫn theo yêu cầu. Ngoài ra, mục ERD trong phần trích xuất văn bản không thể hiện nội dung/diễn giải đi kèm, cần kiểm tra hình có bị thiếu hoặc không hiển thị trong bản nộp. | Bổ sung đoạn: “Trong quá trình phân tích, nhóm đã thực hiện trích xuất, phân tích và lựa chọn các thực thể…”; sau ERD nêu các nhóm quan hệ chính, khóa và ràng buộc quan trọng. Kiểm tra hình, caption, đánh số và khả năng hiển thị khi xuất PDF. |
| 15 | **Nghiêm trọng** | 3.2, Hình 21–26; đối chiếu mục lục | Chương 3 chủ yếu liệt kê giao diện theo vai trò, chưa chứng minh đầy đủ các chức năng đã gợi ý ở Chương 2 như hợp đồng, cư trú, hóa đơn, ở ghép, quản trị và gợi ý AI. | Chọn các chức năng trọng tâm đã cam kết trong thiết kế và đưa ảnh thực tế tương ứng: tìm/gợi ý phòng, ở ghép, tạo tin–duyệt, lịch xem, hợp đồng, hóa đơn, quản trị. Mỗi nhóm ảnh phải có mô tả thao tác và kết quả. Chức năng chưa cài đặt phải ghi rõ là phạm vi chưa hoàn thành, không mô tả như đã hoàn chỉnh. |
| 16 | **Nghiêm trọng** | 3.3.1–3.3.4, tr. 88–95 | Phần kiểm thử dài khoảng 8 trang và liệt kê 23 ca chức năng cùng nhiều ca tích hợp, trái yêu cầu chỉ trình bày phương pháp/kỹ thuật và một vài testcase mẫu trong 3–4 trang. Hơn nữa, mục “Tổng hợp kết quả” chưa có số liệu thực thi Pass/Fail hoặc minh chứng. | Rút còn 3–4 trang: nêu phương pháp, phạm vi, tiêu chí và 4–6 testcase đại diện. Đưa bảng đầy đủ sang phụ lục nếu cần. Bổ sung kết quả thực tế, ngày/môi trường kiểm thử và tỷ lệ Pass/Fail; không khẳng định “đã kiểm thử toàn bộ” nếu chưa có bằng chứng. |
| 17 | **Nghiêm trọng** | 2.6; Chương 3; Kết luận | Báo cáo mô tả AI/Embedding và Logistic Regression khá nhiều nhưng chưa tách rõ: AI được sử dụng ở đâu, hỗ trợ tác vụ nào, phần nào là luật cố định, phần nào là mô hình đã huấn luyện, mô hình đã chạy trong sản phẩm hay chỉ là thiết kế đề xuất. | Thêm tiểu mục “Ứng dụng AI trong đồ án”: đầu vào, đầu ra, vị trí tích hợp, lợi ích, giới hạn, dữ liệu huấn luyện và trạng thái triển khai. Đồng bộ tuyên bố “đã cài đặt” với kết quả demo và mã nguồn. |
| 18 | **Nghiêm trọng** | 2.6.1–2.6.2; bảng/công thức gợi ý | Tên và mô tả thuật toán chưa nhất quán: gợi ý phòng dùng embedding/Cosine, gợi ý ở ghép dùng Logistic Regression nhưng phần nội dung cũng mô tả bộ luật trọng số và mô hình dự phòng. Chưa phân định rõ pipeline thực tế và pipeline đề xuất. | Vẽ một pipeline duy nhất cho từng chức năng: dữ liệu → lọc bắt buộc → tạo đặc trưng/vector → chấm điểm/mô hình → xếp hạng → hiển thị. Ghi rõ thành phần nào đã chạy trong phiên bản cuối và thành phần nào là hướng phát triển. |
| 19 | **Cao** | 2.2.5 và 2.3 | Sequence đang được trình bày như mô tả nhiều bước nghiệp vụ; yêu cầu chỉ cần chú thích 2–3 dòng, không cần kịch bản/API. | Giữ hình sequence gọn, chỉ chú thích mục đích, actor và kết quả chính trong 2–3 dòng; bỏ tên endpoint, payload hoặc diễn giải lặp lại kịch bản. |
| 20 | **Cao** | Toàn báo cáo | Nội dung có nhiều lỗi biên tập rõ ràng: “kịch bản/ode/API”, “phòng sở”, “hồ sở”, “tìm tiếm”, “eackend”, “kiểm thị”, “điều kiện tài chính” bị thiếu chữ, câu dính chữ và lặp từ “Chủ trọ chủ trọ”. | Chạy một vòng rà chính tả và đọc lại thủ công theo từng chương; thống nhất thuật ngữ: backend, frontend, cơ sở dữ liệu, người thuê, chủ trọ, tin đăng, lịch xem. |
| 21 | **Cao** | Bìa, nhận xét, cuối báo cáo | Mốc thời gian không thống nhất: bìa ghi tháng 12/2026, trong khi trang nhận xét giảng viên ghi ngày tháng 12/2025. | Sửa toàn bộ mốc năm theo đợt nộp thực tế; để trống ngày ký nhưng không để sai năm. |
| 22 | **Cao** | Chương 1, 2, 3 và Kết luận | Báo cáo khẳng định hệ thống có các chức năng hoàn chỉnh cho cả ba đối tượng, nhưng phần “Những điểm đạt được và hạn chế” lại đặt chất lượng gợi ý và kiểm thử như hạn chế, còn mục “Hạn chế của hệ thống” để trống. | Tách rõ “đã cài đặt”, “đã kiểm thử”, “đang thử nghiệm” và “chưa triển khai”; viết các hạn chế thực tế vào đúng mục, không để kết luận mâu thuẫn với Chương 3. |
| 23 | **Cao** | 2.1.2, 3.2, 3.3 | Yêu cầu chức năng có quản lý hợp đồng, cư trú, dịch vụ, hóa đơn, đánh giá, báo cáo, nhưng ảnh cài đặt và testcase mẫu không phủ đều các chức năng này. Đây là khoảng trống traceability giữa yêu cầu–cài đặt–kiểm thử. | Tạo bảng truy vết tối thiểu gồm mã yêu cầu, UC, màn hình/hình minh chứng, testcase và trạng thái. Các yêu cầu không làm phải loại khỏi phạm vi hoặc ghi rõ hạn chế. |
| 24 | **Cao** | Header, footer, mục lục, danh mục hình/bảng | Chưa có bằng chứng đã kiểm tra header/footer, số trang, caption và trường mục lục sau khi biên tập. Mục lục hiện còn dấu trường Word như `PAGEREF`, `SEQ`; đây là dấu hiệu cần cập nhật trường trước khi xuất bản. | Thiết lập header/footer theo mẫu trường; cập nhật toàn bộ Field/TOC, danh mục hình và bảng; xuất PDF rồi kiểm tra lại số trang, ngắt trang, caption và liên kết mục lục. |
| 25 | **Trung bình** | Phần Kết luận, Tài liệu tham khảo | Kết luận còn sơ sài; “Những điểm đạt được” và “Hạn chế” không cân đối. Tài liệu tham khảo rất ít và cách đánh số website bị lặp `[1]`. | Viết kết luận theo 3 phần: kết quả đạt được có minh chứng, hạn chế có nguyên nhân, hướng phát triển gắn với hạn chế. Chuẩn hóa tài liệu tham khảo và đánh số duy nhất. |

## 2. Những điểm chưa thể kết luận chỉ từ văn bản trích xuất

| Nội dung cần kiểm tra trực tiếp trong DOCX/PDF | Lý do |
|---|---|
| Quan hệ `include`/`extend` trong các hình UC | Nội dung XML chỉ giữ caption, không giữ được cách nối và nhãn quan hệ của hình. Cần mở từng hình để kiểm tra, nhưng nguyên tắc phải khớp với lỗi STT 9. |
| UC tổng quan đã gom thành khối hay chưa | Cần xem Hình 1. Dù hình đã gom khối, số lượng UC chi tiết hiện tại vẫn vượt yêu cầu và cần tinh gọn. |
| Có VNPay Sandbox trong actor hay không | Văn bản trích xuất không tìm thấy chuỗi “VNPay”/“Sandbox”; vẫn cần kiểm tra các hình UC vì tên actor trong hình có thể không xuất hiện trong text XML. Nếu có, loại khỏi actor và mô tả như dịch vụ tích hợp ngoài hệ thống ở phần kiến trúc. |
| Header, footer, căn lề, thụt đầu dòng và ngắt dòng | Đây là lỗi trình bày trực quan, cần kiểm tra trên PDF cuối cùng ở nhiều trang đại diện. |
| Hình ERD và các biểu đồ có bị mất khi xuất PDF hay không | Phần text có caption nhưng không có nội dung hình; cần kiểm tra trực tiếp ảnh nhúng và PDF. |

## 3. Thứ tự sửa đề xuất

1. Chốt tên đề tài, tên sản phẩm, actor và phạm vi chức năng.
2. Tinh gọn UC tổng quan/chi tiết; chọn 4–5 UC; lập ma trận UC–kịch bản–sequence–activity–cài đặt–kiểm thử.
3. Sửa các kịch bản sai trạng thái, sai đánh số và sai ngày; rà lại `include`/`extend`.
4. Bổ sung đề dẫn CSDL, phần AI và bảng phân công công việc.
5. Cân lại số trang Chương 1–3; bổ sung ảnh minh chứng chức năng chính, rút gọn kiểm thử.
6. Rà chính tả, định dạng, header/footer, mục lục/danh mục; xuất PDF và kiểm tra lần cuối.

## 4. Phương án UC đề xuất cho hệ thống Trọday

### 4.1. Nguyên tắc xác định actor

Nên dùng bốn actor chính trong mô hình UC:

| Actor | Vai trò trong hệ thống | Ghi chú mô hình hóa |
|---|---|---|
| **Khách truy cập** | Xem trang khám phá, tìm kiếm và xem tin công khai; đăng ký hoặc đăng nhập. | Không có quyền thao tác trên dữ liệu riêng tư. |
| **Người thuê** | Quản lý hồ sơ, tìm phòng, lưu tin, nhắn tin, hẹn xem, thuê phòng, hóa đơn và tìm bạn ở ghép. | Có thể kế thừa các UC công khai của Khách truy cập sau khi đăng nhập. |
| **Chủ trọ** | Quản lý nhà/phòng, quyền cho thuê, tin đăng, lịch xem, hợp đồng, cư trú, dịch vụ và hóa đơn. | Chỉ thao tác trên nhà/phòng thuộc quyền quản lý. |
| **Quản trị viên** | Kiểm duyệt tin, xác minh người dùng/chủ trọ, quản lý tài khoản, xử lý báo cáo và theo dõi nhật ký. | Không nên gộp với Chủ trọ hoặc Người thuê. |

`Hệ thống`, `MySQL`, mô hình embedding và Logistic Regression là thành phần bên trong, không phải actor của UC tổng quan. Dịch vụ ngoài như cổng thanh toán chỉ được đưa vào mô hình khi sản phẩm thực sự tích hợp; không đưa “VNPay Sandbox” vào danh sách tác nhân nếu chỉ là môi trường thử nghiệm.

### 4.2. Các UC nên có trong biểu đồ UC tổng quan

Biểu đồ tổng quan chỉ nên thể hiện **các khối nghiệp vụ chính**, không vẽ toàn bộ nút thao tác nhỏ. Đề xuất gồm 6 khối sau:

| Mã khối | Khối nghiệp vụ | Các UC cấp cao nên thể hiện | Actor chính |
|---|---|---|---|
| G1 | Tài khoản và hồ sơ | Đăng ký tài khoản; Đăng nhập/đăng xuất; Quản lý hồ sơ; Xác minh danh tính | Khách truy cập, Người thuê, Chủ trọ, Quản trị viên |
| G2 | Phòng trọ và tin đăng | Tìm kiếm phòng; Xem chi tiết tin; Lưu tin; Quản lý nhà/phòng; Quản lý tin đăng; Kiểm duyệt tin | Khách truy cập, Người thuê, Chủ trọ, Quản trị viên |
| G3 | Trao đổi và lịch xem | Nhắn tin; Gửi đề nghị xem phòng; Phản hồi lịch xem; Ghi nhận kết quả xem | Người thuê, Chủ trọ |
| G4 | Thuê phòng và cư trú | Quyết định thuê; Lập/xác nhận hợp đồng; Điều chỉnh hợp đồng; Quản lý người ở/cư trú | Người thuê, Chủ trọ |
| G5 | Dịch vụ và hóa đơn | Quản lý dịch vụ; Lập/phát hành hóa đơn; Tra cứu hóa đơn; Ghi nhận đã thu | Người thuê, Chủ trọ |
| G6 | Tìm bạn ở ghép và quản trị | Quản lý hồ sơ ở ghép; Gợi ý bạn ở ghép; Gửi/phản hồi lời mời; Quản lý tài khoản; Xử lý báo cáo | Người thuê, Quản trị viên |

Trong Hình UC tổng quan, mỗi khối chỉ cần là một UC cấp cao nối với actor tương ứng. Các UC con được trình bày ở một hoặc hai hình chi tiết, không dồn tất cả vào Hình 1.

### 4.3. Danh sách UC đầy đủ để quản lý phạm vi

Danh sách dưới đây dùng làm **danh mục chức năng** và ma trận truy vết. Không nhất thiết phải vẽ tất cả thành hình UC chi tiết trong báo cáo chính.

#### A. UC dùng chung và của Khách truy cập

| Mã | UC | Actor | Ghi chú |
|---|---|---|---|
| UC01 | Đăng ký tài khoản | Khách truy cập | Có thể `include` Kiểm tra dữ liệu hợp lệ. |
| UC02 | Đăng nhập | Khách truy cập, Người thuê, Chủ trọ, Quản trị viên | `include` Xác thực tài khoản và Mở phiên. |
| UC03 | Đăng xuất | Người thuê, Chủ trọ, Quản trị viên | Kết thúc phiên hiện tại. |
| UC04 | Tìm kiếm phòng trọ | Khách truy cập, Người thuê | Lọc, sắp xếp và phân trang là các bước bên trong UC. |
| UC05 | Xem chi tiết tin đăng | Khách truy cập, Người thuê | `extend` Lưu tin/Nhắn tin/Đề nghị lịch xem khi người dùng đã đăng nhập. |

#### B. UC của Người thuê

| Mã | UC | Quan hệ/điều kiện chính |
|---|---|---|
| UC06 | Quản lý hồ sơ cá nhân | Có thể `include` Cập nhật thông tin liên hệ. |
| UC07 | Gửi hồ sơ xác minh | `include` Tải minh chứng; `extend` Rút hồ sơ khi còn chờ xử lý. |
| UC08 | Lưu/bỏ lưu tin đăng | Chỉ dành cho người thuê đã đăng nhập. |
| UC09 | Nhắn tin với chủ trọ | `include` Kiểm tra thành viên hội thoại. |
| UC10 | Gửi và theo dõi lịch xem phòng | `include` Kiểm tra phòng còn khả dụng. |
| UC11 | Ghi nhận quyết định thuê | `extend` từ Theo dõi lịch xem khi lịch đã ở trạng thái Đã xem phòng. |
| UC12 | Xem và xác nhận hợp đồng | `include` Kiểm tra đúng phiên bản hợp đồng. |
| UC13 | Gửi yêu cầu điều chỉnh hợp đồng | `extend` từ Xem hợp đồng đang hiệu lực. |
| UC14 | Xem hóa đơn | Có thể `extend` Thanh toán ngoài hệ thống nếu sản phẩm chỉ ghi nhận đã thu thủ công. |
| UC15 | Quản lý hồ sơ ở ghép | Khai báo ngân sách, khu vực và tiêu chí sinh hoạt. |
| UC16 | Xem gợi ý bạn ở ghép | `include` Lọc điều kiện bắt buộc và Xếp hạng ứng viên. |
| UC17 | Gửi/phản hồi lời mời ở ghép | `include` Kiểm tra không tự gửi và không trùng lời mời. |
| UC18 | Mời người ở ghép vào hợp đồng hiện tại | `include` Người được mời đồng ý và Chủ trọ duyệt; không gộp với UC16. |

#### C. UC của Chủ trọ

| Mã | UC | Quan hệ/điều kiện chính |
|---|---|---|
| UC19 | Quản lý nhà trọ | Tạo, sửa, xem nhà thuộc quyền quản lý. |
| UC20 | Quản lý phòng trọ | `include` Kiểm tra nhà thuộc chủ trọ. |
| UC21 | Gửi hồ sơ xác minh quyền cho thuê | `include` Tải chứng cứ. |
| UC22 | Tạo và gửi duyệt tin đăng | `include` Kiểm tra dữ liệu tin và Điều kiện quyền cho thuê. |
| UC23 | Sửa/gửi lại tin bị từ chối | `extend` từ Quản lý tin đăng khi tin có trạng thái Từ chối. |
| UC24 | Phản hồi lịch xem phòng | Chấp nhận, từ chối, hủy hoặc ghi nhận kết quả xem. |
| UC25 | Lập và gửi hợp đồng | `include` Kiểm tra lịch xem, phòng và quyền cho thuê. |
| UC26 | Xác nhận người thuê vào ở | `extend` từ Quản lý hợp đồng khi hợp đồng đã được xác nhận. |
| UC27 | Quản lý người ở/cư trú | Thêm, kết thúc hoặc thay đổi người đại diện theo điều kiện nghiệp vụ. |
| UC28 | Quản lý dịch vụ phòng | Thiết lập đơn giá và phương pháp tính. |
| UC29 | Lập/phát hành hóa đơn | `include` Tính các khoản thu và Kiểm tra hóa đơn trùng kỳ. |
| UC30 | Ghi nhận đã thu hóa đơn | Chỉ thực hiện với hóa đơn đã phát hành và còn hợp lệ. |
| UC31 | Xem thống kê cho thuê | Chỉ đưa vào UC nếu đã có màn hình và dữ liệu minh chứng trong Chương 3. |

#### D. UC của Quản trị viên

| Mã | UC | Quan hệ/điều kiện chính |
|---|---|---|
| UC32 | Quản lý tài khoản người dùng | Khóa, mở khóa hoặc xem trạng thái theo quyền. |
| UC33 | Xét duyệt xác minh người thuê/chủ trọ | `include` Xem minh chứng; `extend` Từ chối kèm lý do. |
| UC34 | Kiểm duyệt tin đăng | `include` Đối chiếu nội dung và quyền cho thuê; `extend` Từ chối kèm lý do. |
| UC35 | Xử lý báo cáo vi phạm | `include` Ghi nhận quyết định và nhật ký quản trị. |
| UC36 | Quản lý danh mục dùng chung | Tiêu chí ở ghép, dịch vụ hoặc mẫu hợp đồng nếu các danh mục này thực sự có trong sản phẩm. |
| UC37 | Tra cứu nhật ký quản trị | Nên giữ ở mức UC quản trị, không đưa vào UC người dùng. |

### 4.4. Năm UC chi tiết đặc trưng nên chọn để đưa vào báo cáo chính

Nên chọn 5 UC dưới đây để vừa bao phủ các actor vừa thể hiện điểm nổi bật của đề tài. Các UC còn lại chỉ cần nằm trong danh mục hoặc bảng yêu cầu chức năng.

| Thứ tự | UC đặc tả | Actor chính | Lý do chọn | Thành phần nên đồng bộ |
|---:|---|---|---|---|
| 1 | **Tìm kiếm và gợi ý phòng trọ** | Khách truy cập, Người thuê | Thể hiện chức năng cốt lõi của nền tảng và phần gợi ý AI. | UC, activity, sequence, giao diện khám phá, testcase tìm kiếm/gợi ý. |
| 2 | **Tạo và kiểm duyệt tin đăng** | Chủ trọ, Quản trị viên | Thể hiện luồng hai actor, trạng thái chờ duyệt và kiểm soát quyền. | UC, activity, sequence, giao diện chủ trọ/admin, testcase duyệt/từ chối. |
| 3 | **Đề nghị và xử lý lịch xem phòng** | Người thuê, Chủ trọ | Thể hiện kết nối hai phía và là điều kiện để hình thành hợp đồng. | UC, activity, sequence, trạng thái lịch xem, testcase chấp nhận/hủy/không đến. |
| 4 | **Gợi ý và kết nối bạn ở ghép** | Người thuê | Là chức năng khác biệt của đề tài, có lọc điều kiện bắt buộc và xếp hạng tương thích. | UC, activity, mô tả AI, giao diện hồ sơ/gợi ý, testcase gửi và phản hồi lời mời. |
| 5 | **Lập, xác nhận hợp đồng và ghi nhận vào ở** | Chủ trọ, Người thuê | Liên kết trực tiếp từ lịch xem sang thuê và cư trú, thể hiện nghiệp vụ quản lý thuê trọ. | UC, activity, sequence, hợp đồng/cư trú, testcase đúng phiên bản và xác nhận vào ở. |

**Phương án thay thế:** Nếu giảng viên yêu cầu phải thể hiện hóa đơn thay cho một UC trên, có thể thay UC số 5 bằng **Lập, phát hành và ghi nhận đã thu hóa đơn**. Khi đó hợp đồng/cư trú nên được mô tả ngắn trong phần yêu cầu và bảng truy vết, không mở thêm nhiều hình chi tiết.

### 4.5. Đoạn dẫn đề xuất trước phần đặc tả UC

> Do số lượng UC trong hệ thống rất nhiều, trong khi đó phạm vi đồ án giới hạn về số trang, nên nhóm chọn một số UC đặc trưng cho hệ thống để đưa vào báo cáo phân tích thiết kế. Các UC được lựa chọn đại diện cho những luồng nghiệp vụ cốt lõi của Trọday, bao gồm tìm kiếm/gợi ý phòng trọ, tạo và kiểm duyệt tin đăng, đề nghị lịch xem phòng, kết nối bạn ở ghép và lập hợp đồng. Các UC còn lại được tổng hợp trong bảng yêu cầu chức năng và được đối chiếu với phạm vi cài đặt, kiểm thử.

### 4.6. Quy tắc thống nhất `include` và `extend`

| Quan hệ | Dùng khi | Ví dụ phù hợp trong Trọday | Không nên dùng cho |
|---|---|---|---|
| `include` | Luồng con luôn xảy ra và là một phần bắt buộc của UC chính. | Tạo/gửi duyệt tin `include` Kiểm tra dữ liệu; Lập hóa đơn `include` Tính khoản thu. | Mọi bước giao diện, mọi API hoặc mọi bước tuần tự nhỏ. |
| `extend` | Luồng mở rộng chỉ xảy ra khi có điều kiện hoặc lựa chọn của người dùng. | Xem tin `extend` Lưu tin; Tin đăng `extend` Từ chối kèm lý do; Lịch xem `extend` Hủy lịch. | Luồng bắt buộc, quan hệ kế thừa actor hoặc việc gọi service. |
| Kế thừa actor | Một actor chuyên biệt thừa hưởng quyền của actor tổng quát. | Người thuê/Chủ trọ có thể kế thừa các UC công khai của Khách truy cập nếu thiết kế hệ thống cho phép. | Dùng `include` để nối actor với actor. |

Sau khi chốt 5 UC chi tiết, nhóm nên tạo một ma trận duy nhất với các cột: **Mã UC, tên UC, actor, tiền điều kiện, hậu điều kiện, kịch bản, activity, sequence, màn hình Chương 3 và testcase**. Nếu một dòng không có màn hình hoặc testcase tương ứng thì phải ghi rõ “chưa triển khai”, không mô tả là chức năng đã hoàn thiện.

