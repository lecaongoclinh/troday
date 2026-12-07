# TrọDay — Tài liệu bàn giao ngữ cảnh AI từ báo cáo gốc

## Hướng dẫn sử dụng

Nguồn: `D22_3_Quyển đồ án (1).pdf`, 100 trang PDF, trang in 0–99. Đề tài: Xây dựng hệ thống quản lý thuê trọ và tìm kiếm bạn ở ghép tích hợp gợi ý phòng trọ và ghép trọ.

Tài liệu này tập hợp nội dung gốc liên quan đến hai chức năng gợi ý, cùng bối cảnh nghiệp vụ, dữ liệu, kiến trúc, kiểm thử và kết luận. Phần trích xuất giữ nguyên văn bản PDF, kể cả điểm chưa nhất quán; chỉ bỏ đầu trang và số trang lặp lại. Các khối văn bản giữ bố cục trích xuất, không phải bản báo cáo đã sửa. Công thức và sơ đồ có thể không được tái hiện đầy đủ bằng trích xuất văn bản: xem PDF gốc đi kèm để đối chiếu. Trang ghi bên dưới là số trang in (trang PDF tương ứng bằng số trang in + 1).

**Phân biệt nguồn:** File `TroDay_Bo_sung_bao_cao_goi_y.md` đi kèm là phương án sửa đề xuất của AI trước đó, không phải nội dung gốc hay bằng chứng đã triển khai. Chưa cung cấp mã nguồn, schema thực tế, tập dữ liệu huấn luyện hoặc kết quả thực nghiệm độc lập.

## Prompt gợi ý gửi AI khác

> Hãy đọc toàn bộ tài liệu này và PDF gốc nếu cần xem công thức, sơ đồ. Phân tích hai chức năng gợi ý phòng trọ và bạn ở ghép của TrọDay dựa trên báo cáo gốc. Đối chiếu nghiệp vụ, dữ liệu, thuật toán, kiến trúc, triển khai và kiểm thử; phát hiện mâu thuẫn, thiếu sót và đề xuất phương án sửa logic, khả thi. Phân biệt nội dung đã được báo cáo mô tả, thiết kế dự kiến và phần chưa có bằng chứng triển khai. Không tự tạo số liệu thực nghiệm, không mặc định phương án đề xuất đã được cài đặt. Nếu đọc file đề xuất bổ sung, hãy đánh giá độc lập và chỉ ra điểm cần sửa tiếp.

## Các vị trí cần đối chiếu

- Trang 20 và 74: tên mô hình embedding Base/Small.
- Trang 72–82: toàn bộ thiết kế hai chức năng gợi ý.
- Trang 77–81: trọng số, đặc trưng, phản hồi, huấn luyện Logistic Regression.
- Trang 92–95: các ca kiểm thử và tổng hợp kết quả.
- Trang 97–98: hạn chế và hướng phát triển.

---


# 1. Nội dung AI nguyên gốc — mục 2.6 (trang in 72–82)


## Trang in 72 — PDF trang 73

```text
d) Luồng tin nhắn và thông báo
       Khi gửi tin nhắn, backend kiểm tra thành viên hội thoại, nội dung và khóa nhận
diện tin nhắn từ phía khách. Tin nhắn được lưu vào MySQL trước khi phát sự kiện đến
người nhận. Với các thao tác nằm trong giao dịch do Spring quản lý, RealtimeHub gửi
sự kiện sau khi giao dịch hoàn tất thành công.
       Website kết nối SSE tại /api/v1/events qua reverse proxy trong cấu hình triển
khai. Khi nhận sự kiện tin nhắn hoặc thông báo, website tải lại dữ liệu liên quan.
Website còn tải nền định kỳ để đối chiếu dữ liệu, bao gồm thông báo do các quy trình
MySQL tạo ra. Mobile hiện chủ yếu lấy dữ liệu qua API yêu cầu – phản.
2.6. Thiết kế chức năng gợi ý thông minh
       Chức năng gợi ý thông minh được thiết kế nhằm hỗ trợ người thuê tìm phòng và
lựa chọn bạn ở ghép phù hợp với nhu cầu và sở thích cá nhân cũng như điều kiện tài .
Hệ thống được thiết kế 2 chính năng gợi ý chính:
   -   Gợi ý phòng trọ: Sử dụng phương pháp Vector Embedding kết hợp Cosine
       Similarity để biểu diễn thông tin phòng trọ và nhu cầu tìm kiếm của người thuê
       dưới dạng vector, sau đó tính toán mức độ tương đồng và xếp hạng các phòng trọ
       phù hợp.
   -   Gợi ý bạn ở ghép: Sử dụng thuật toán Logistic Regression để phân tích đặc điểm,
       nhu cầu và thói quen sinh hoạt của người thuê, từ đó dự đoán xác suất tương thích
       giữa hai người và đề xuất những người có khả năng phù hợp cao.
Hai chức năng được thiết kế xử lý độc lập nhưng cùng một mục tiêu chung là nâng cao
trải nghiệm tìm kiếm phòng trọ và kết nối bạn ở ghép của người dùng.
2.6.1. Thiết kế chức năng gợi ý phòng trọ dựa trên Vector Embedding và Cosine
Similarity
a) Xác định dữ liệu đầu vào
       Chức năng sử dụng hai nhóm dữ liệu: thông tin phòng trọ và nhu cầu người thuê.
Thông tin phòng được tổng hợp từ các bảng posts, rooms, rental_houses và
post_amenities, bao gồm tiêu đề, nội dung mô tả, địa chỉ, diện tích, giá thuê và tiện ích.
Nhu cầu người thuê được lấy từ biểu mẫu tìm kiếm hoặc biểu mẫu yêu cầu gợi ý.

Nhóm dữ liệu       Nguồn             Vai trò
```


## Trang in 73 — PDF trang 74

```text
Tin đăng            posts             Tiêu đề, mô tả, thời điểm đăng, trạng thái phê duyệt
                                      và khả dụng

Phòng               rooms             Giá thuê, diện tích, sức chứa và trạng thái phòng

Vị trí              rental_houses     Địa chỉ, khu vực, mã tỉnh và địa bàn, tọa độ khi có

Tiện ích            post_amenities Tiện ích mô tả trong tin và điều kiện được người
                                      thuê chọn

Nhu cầu             Biểu        mẫu Câu mô tả tự do và các bộ lọc có cấu trúc
                    Khám phá

                        Bảng 29. Dữ liệu đầu vào chức năng gợi ý
b) Lọc các phòng đủ điều kiện
         Trước khi tính độ tương đồng giữa nhu cầu của người thuê và thông tin phòng
trọ, hệ thống xác định một tập phòng trọ đủ điều kiện làm ứng viên. Phòng chỉ được đưa
vào tập này khi tin đăng đã được duyệt, còn khả dụng, phòng đang sẵn sàng cho thuê và
quyền cho thuê nhà còn hiệu lực.
         Sau đó, các điều kiện bắt buộc do người dùng lựa chọn, chẳng hạn giá tối thiểu,
giá tối đa, diện tích, vị trí, sức chứa hoặc bán kính tìm kiếm được áp dụng trên dữ liệu
có cấu trúc trước khi xếp hạng. Việc lọc được thực hiện bằng dữ liệu có cấu trúc trước
khi sử dụng embedding, nhằm tránh đề xuất phòng có nội dung tương đồng nhưng không
đáp ứng nhu cầu thực tế. Ví dụ, người thuê muốn tìm một nhà có phòng yên tĩnh, sánh
sáng tự nhiên tốt, đồng thời áp dụng một bộ lọc chọn giá tối đa là 3 triệu đồng và diện
tích tối thiểu là 15 m². Giá và diện tích được lọc qua dữ liệu từ cơ sở dữ liệu trước khi
tính toán và đánh giá độ tương đồng.
c) Chuẩn hóa và tạo nội dung biểu diễn
         Dữ liệu của mỗi phòng được chuyển thành một đoạn văn theo cấu trúc thống
nhất. Quá trình chuẩn hóa gồm loại bỏ thẻ HTML, chuẩn hóa, ký tự không cần thiết,
khoảng trắng thừa và thống nhất đơn vị giá thuê, diện tích. Nội dung được ghép theo thứ
tự: tiêu đề, địa chỉ, khu vực, diện tích, giá thuê, sức chứa, tiện ích, mô tả. Danh sách tiện
ích được sắp xếp, trường trống được bỏ qua, giá thuê được biểu diễn theo đồng/tháng,
```


## Trang in 74 — PDF trang 75

```text
diện tích theo m². Mô tả nhu cầu của người thuê cũng được làm sạch tương tự và giới
hạn 1000 ký tự.
      Ví dụ biểu diễn thông tin của một phòng trọ như sau: “Phòng trọ tại khu vực
Thanh xuân, diện tích 25 m², giá thuê 3.800.000 đồng/tháng. Có điều hòa, chỗ để xe và
ban công. Không gian thoáng mát, ánh sáng tốt, phù hợp người cần nơi ở yên tĩnh.”.
Nhu cầu người thuê cũng được biểu diễn bằng một đoạn văn tương ứng: “Cần tìm phòng
tại Thanh xuân, diện tích từ 20 m², ngân sách tối đa 4.000.000 đồng/tháng. Ưu tiên
phòng yên tĩnh, có điều hòa và chỗ để xe”. Ví dụ trên minh hoạ cách chuẩn hóa và biểu
diễn dữ liệu. Các thông tin chưa được khai báo được bỏ qua, tránh tự suy diễn thành đặc
điểm của phòng hoặc nhu cầu người thuê.
d) Tạo vector embedding
      Nhóm sử dụng mô hình intfloat/multilingual-e5-small thông qua thư viện
Sentence Transformers. Mô hình tạo vector 384 chiều và sử dụng tiền tố query: cho mô
tả nhu cầu tìm kiếm của người thuê, và passage: cho mô tả nội dung của phòng trọ, kể
cả khi văn bản đầu vào không phải tiếng Anh. Việc lựa chọn cuối cùng cần dựa trên kết
quả thử nghiệm với dữ liệu tiếng Việt của hệ thống [1].
Gọi E là mô hình embedding, vector biểu diễn được xác định như sau:
                            𝑞 = 𝐸(𝑛ℎ𝑢 𝑐ầ𝑢 𝑛𝑔ườ𝑖 𝑡ℎ𝑢ê)
                            𝑣𝑖 = 𝐸(𝑛ộ𝑖 𝑑𝑢𝑛𝑔 𝑝ℎò𝑛𝑔 𝑖)
Vector của tin đăng được tính trước và lưu để tái sử dụng. Khi người dùng yêu cầu gợi
ý, hệ thống chỉ cần tạo vector nhu cầu rồi so sánh với các phòng đủ điều kiện.
e) Tính độ tương đồng và xếp hạng
      Với các vector đã chuẩn hóa, độ tương đồng giữa nhu cầu và phòng tính bằng:
                                             𝑞 ⋅ 𝑣𝑖
                             𝑐𝑜𝑠(𝑞, 𝑣𝑖 ) =
                                           ||𝑞|| ||𝑣𝑖 ||
Trong đó, 𝑞 là vector nhu cầu tìm kiếm và 𝑣𝑖 là vector biểu diễn mô tả phòng thứ i.
      Giá trị càng lớn thể hiện hai nội dung càng gần nhau trong không gian biểu diễn.
Hệ thống sắp xếp các ứng viên theo điểm giảm dần và lấy tối đa K kết quả, API trả tối
đa là 10 phòng. Khi bằng điểm, có thể ưu tiên tin có thời điểm công khai mới hơn và mã
tin giảm dần để bảo đảm thứ tự ổn định. Điểm cosine được sử dụng để xếp hạng, không
được diễn giải trực tiếp thành phần trăm mức độ phù hợp.
```


## Trang in 75 — PDF trang 76

```text
f) Lưu trữ và cập nhật vector
       Thiết kế bổ sung bảng post_embeddings để lưu trữ thông tin vector, gồm các
thông tin chính:


                   Trường            Ý nghĩa

                   post_id           Tin đăng được biểu diễn.

                   model_version     Phiên bản mô hình embedding.

                   source_hash       Mã kiểm tra nội dung nguồn.

                   dimension         Số chiều vector.

                   embedding         Dữ liệu vector.

                   updated_at        Thời điểm cập nhật.

                     Bảng 30. Bảng lưu trữ vector post_embeddings
       Trường source_hash được tính từ toàn bộ nội dung dùng để tạo vector, gồm cả
thông tin phòng, vị trí và tiện ích. Khi nguồn dữ liệu thay đổi, vector tương ứng được
tạo lại. Việc kiểm tra khả dụng vẫn được thực hiện tại thời điểm trả kết quả, kể cả khi
vector đã được lưu trước đó.
2.6.2. Thiết kế chức năng gợi ý bạn ở ghép sử dụng Logistic Regression
       Chức năng gợi ý bạn ở ghép được mô hình hóa dưới dạng bài toán phân loại nhị
phân trên từng cặp hồ sơ người thuê. Mỗi cặp hồ sơ gồm một người đang tìm bạn ở ghép
và một ứng viên tiềm năng.
       Quá trình gợi ý được triển khai qua hai giai đoạn. Trong giai đoạn đầu, khi hệ
thống chưa có đủ dữ liệu phản hồi, các ứng viên được lọc bằng điều kiện bắt buộc và
xếp hạng bằng bộ quy tắc chấm điểm có trọng số. Sau khi thu thập đủ phản hồi, hệ thống
xây dựng tập dữ liệu có nhãn và huấn luyện mô hình Logistic Regression. Mô hình sau
huấn luyện được sử dụng để dự đoán xác suất tương thích giữa hai người.
2.6.2.1. Xác định bài toán
```


## Trang in 76 — PDF trang 77

```text
Bài toán gợi ý bạn ở ghép được xác định là bài toán đánh giá mức độ tương thích giữa
hai người dùng có nhu cầu tìm người ở chung phòng. Đơn vị xử lý là một cặp hồ sơ:
                                        (𝑢, 𝑣 )
Trong đó:
  •   𝑢 là người đang tìm bạn ở ghép;
  •   𝑣 là ứng viên tiềm năng;
  •   đầu ra là xác suất hoặc điểm tương thích giữa hai người.
Hệ thống sử dụng các thông tin được khai báo trong hồ sơ và các tiêu chí liên quan đến
nhu cầu thuê trọ, thói quen sinh hoạt và yêu cầu khi sống chung.
Các tiêu chí được chia thành hai nhóm chính:
  •   Tiêu chí về nhu cầu thuê trọ: ngân sách, khu vực mong muốn, thời điểm bắt đầu
      ở ghép, thời hạn thuê và tình trạng chỗ ở hiện tại.
  •   Tiêu chí về thói quen sinh hoạt: giờ ngủ, mức độ sạch sẽ, nhu cầu yên tĩnh, hút
      thuốc, nuôi thú cưng, tần suất có khách và các sở thích sinh hoạt khác.
Đối với mỗi tiêu chí, người dùng có thể khai báo:
  •   giá trị hoặc thói quen của bản thân;
  •   yêu cầu mong muốn đối với người ở ghép;
  •   mức độ quan trọng;
  •   tiêu chí có phải là điều kiện bắt buộc hay không.
      Quá trình đánh giá được thực hiện theo hai chiều. Nếu người 𝑢 yêu cầu người ở
ghép không hút thuốc, hệ thống sẽ kiểm tra thói quen hút thuốc của người 𝑣. Đồng thời,
hệ thống cũng kiểm tra các yêu cầu bắt buộc của người 𝑣 đối với người 𝑢.
      Nếu một trong hai người không đáp ứng điều kiện bắt buộc của người còn lại,
cặp hồ sơ sẽ bị loại khỏi danh sách gợi ý. Trường hợp thiếu dữ liệu ở một tiêu chí bắt
buộc cũng không được xem là phù hợp mặc định.
      Đầu ra của bài toán là danh sách các ứng viên đáp ứng điều kiện bắt buộc, được
sắp xếp theo mức độ tương thích giảm dần. Trong giai đoạn đầu, điểm tương thích được
tính bằng bộ quy tắc. Khi có đủ dữ liệu phản hồi, mô hình Logistic Regression được sử
dụng để dự đoán xác suất tương thích.
2.6.2.2. Xây dựng bộ quy tắc gợi ý ban đầu
```


## Trang in 77 — PDF trang 78

```text
        Trong giai đoạn đầu, hệ thống chưa có đủ dữ liệu để huấn luyện mô hình học
máy. Do đó, hệ thống sử dụng bộ quy tắc để lọc và tính điểm tương thích giữa hai hồ
sơ. Quá trình gồm hai bước:
  1.    Kiểm tra các điều kiện bắt buộc.
  2.    Tính điểm tương thích cho các cặp hồ sơ vượt qua bước lọc.
Các điều kiện bắt buộc có thể bao gồm: Khoảng ngân sách có khả năng đáp ứng; Khu
vực thuê trọ; Thời gian bắt đầu ở ghép; Quy định về hút thuốc hoặc thú cưng; Số người
ở tối đa; Các yêu cầu an toàn hoặc quy định riêng của phòng.
  Các tiêu chí nhạy cảm không được sử dụng mặc định để loại người dùng. Chỉ nên
xem xét các yêu cầu này khi thực sự cần thiết, phù hợp với quy định áp dụng và do
người dùng chủ động khai báo.
a. Xác định trọng số cho các tiêu chí
Bộ trọng số khởi tạo được đề xuất như sau:
        Tiêu chí                     Ký hiệu               Trọng số
        Ngân sách                              𝐵           0,25
        Khu vực                                𝐿           0,20
        Thời điểm bắt đầu ở ghép               𝑇           0,15
        Giờ giấc sinh hoạt                     𝑆           0,15
        Mức độ sạch sẽ                         𝐶           0,10
        Mức độ yên tĩnh                        𝑄           0,10
        Lối sống và sở thích                   𝑉           0,05
                               Bảng 31. Bộ tiêu chí ghép bạn
Tổng các trọng số bằng 1:
                   0,25 + 0,20 + 0,15 + 0,15 + 0,10 + 0,10 + 0,05 = 1
Điểm tương thích ban đầu được tính theo công thức:
       𝑆𝑐𝑜𝑟𝑒(𝑢, 𝑣 ) = 0,25𝐵 + 0,20𝐿 + 0,15𝑇 + 0,15𝑆 + 0,10𝐶 + 0,10𝑄 + 0,05𝑉
Trong đó, mỗi thành phần có giá trị từ 0 đến 1:
  •     0: không tương thích;
  •     0,5: tương thích một phần;
  •     1: tương thích cao.
```


## Trang in 78 — PDF trang 79

```text
Điểm cuối cùng được chuyển sang phần trăm:
                       𝐶𝑜𝑚𝑝𝑎𝑡𝑖𝑏𝑖𝑙𝑖𝑡𝑦(𝑢, 𝑣 ) = 𝑆𝑐𝑜𝑟𝑒 (𝑢, 𝑣 ) × 100
Các trọng số trên chỉ là trọng số khởi tạo. Khi hệ thống thu thập được dữ liệu phản hồi,
các trọng số này có thể được thay thế hoặc điều chỉnh dựa trên kết quả huấn luyện mô
hình Logistic Regression.
b. Chuẩn hóa điểm tương đồng
Đối với hai khoảng ngân sách:
                              𝐼𝑢 = [𝑎𝑢 , 𝑏𝑢 ],   𝐼𝑣 = [𝑎𝑣 , 𝑏𝑣 ]
Mức độ giao nhau giữa hai khoảng được tính như sau:
                                𝑚𝑎𝑥(0, 𝑚𝑖𝑛(𝑏𝑢 , 𝑏𝑣 ) − 𝑚𝑎𝑥 (𝑎𝑢 , 𝑎𝑣 ))
                   𝐵(𝑢, 𝑣 ) =
                                   𝑚𝑎𝑥 (𝑏𝑢 , 𝑏𝑣 ) − 𝑚𝑖𝑛(𝑎𝑢 , 𝑎𝑣 )
Công thức được áp dụng khi mẫu số lớn hơn 0. Nếu hai khoảng ngân sách không giao
nhau, điểm có thể được đặt bằng 0 hoặc cặp hồ sơ bị loại nếu ngân sách là điều kiện bắt
buộc.
Khi thiếu ngân sách, hệ thống ghi nhận giá trị thiếu và không mặc định hai người tương
thích hoàn toàn.
Đối với khu vực, hệ thống có thể quy đổi theo mức độ gần nhau:
        Mức độ                                   Điểm
        Cùng khu vực                             1,0
        Khu vực liền kề                          0,7
        Khu vực ở khoảng cách trung bình         0,4
        Quá xa                                   0 hoặc loại
                          Bảng 32. Bảng quy đổi điểm khu vực
Đối với thời điểm bắt đầu ở ghép:
                                                  |𝑑𝑎𝑡𝑒𝑢 − 𝑑𝑎𝑡𝑒𝑣 |
                       𝑇(𝑢, 𝑣 ) = 𝑚𝑎𝑥 (0,1 −                      )
                                                       𝐷𝑚𝑎𝑥
Trong đó 𝐷𝑚𝑎𝑥 là số ngày chênh lệch tối đa được chấp nhận.
Đối với các tiêu chí được đánh giá theo thang điểm từ 1 đến 5:
                                                         |𝑥𝑢 − 𝑥𝑣 |
                          𝑆𝑖𝑚𝑖𝑙𝑎𝑟𝑖𝑡𝑦 (𝑥𝑢 , 𝑥𝑣 ) = 1 −
                                                             4
```


## Trang in 79 — PDF trang 80

```text
Công thức này có thể được áp dụng cho mức độ sạch sẽ, nhu cầu yên tĩnh hoặc tần suất
sinh hoạt.
Đối với các tiêu chí đúng/sai:
      Trường hợp                                Điểm
      Cùng chấp nhận hoặc cùng không có 1,0
      Có thể thỏa thuận                         0,5
      Mâu thuẫn với điều kiện bắt buộc          0 hoặc loại
                   Bảng 33. Quy đổi điểm đối với các tiêu chí đúng/sai
Việc tính điểm được thực hiện theo cả hai chiều để phản ánh yêu cầu của cả hai người.
2.6.2.3. Xây dựng gợi ý bạn ở ghép dựa trên Logistic Regression
a. Xây dựng tập đặc trưng
Thay vì sử dụng trực tiếp toàn bộ thông tin cá nhân, hệ thống xây dựng các đặc trưng
mô tả mối quan hệ giữa hai hồ sơ.
      Nhóm đặc trưng                            Cách biểu diễn
      Ngân sách                                 Mức độ giao nhau giữa hai khoảng
                                                ngân sách
      Khu vực                                   Mức độ tương ứng hoặc khoảng
                                                cách giữa hai khu vực
      Thời điểm                                 Độ chênh lệch giữa hai ngày bắt đầu
                                                ở ghép
      Tình trạng chỗ ở                          Khả năng đáp ứng tình trạng thuê
                                                của hai bên
      Sinh hoạt                                 Mức độ đáp ứng yêu cầu của mỗi
                                                người
      Độ đầy đủ                                 Tỷ lệ tiêu chí có thể đối chiếu
      Điều kiện bắt buộc                        Kết quả kiểm tra các điều kiện loại
                                                trừ
              Bảng 34. Đặc trưng biểu diễn quan hệ giữa hai hồ sơ ghép
Vector đặc trưng của một cặp hồ sơ có thể được biểu diễn như sau:
                             𝑥 (𝑢, 𝑣 ) = [𝐵, 𝐿, 𝑇, 𝐻, 𝐶, 𝑄, 𝑉, 𝐹 ]
```


## Trang in 80 — PDF trang 81

```text
Trong đó:
  •     𝐵: điểm tương đồng ngân sách;
  •     𝐿: điểm tương đồng khu vực;
  •     𝑇: điểm tương đồng thời điểm;
  •     𝐻: điểm tương đồng tình trạng chỗ ở;
  •     𝐶: điểm tương đồng mức độ sạch sẽ;
  •     𝑄: điểm tương đồng mức độ yên tĩnh;
  •     𝑉: điểm tương đồng lối sống;
  •     𝐹: độ đầy đủ của dữ liệu.
Các điều kiện bắt buộc được kiểm tra trước khi tạo vector đặc trưng.
b. Thu thập nhãn
Khi xem một ứng viên trong danh sách gợi ý, người dùng có thể lựa chọn một trong
hai phản hồi: phù hợp hoặc không phù hợp;
Hệ thống lưu phản hồi riêng biệt của từng người trong cặp hồ sơ, đồng thời lưu phiên
bản hồ sơ và bản chụp vector đặc trưng tại thời điểm đánh giá.
Quy tắc gán nhãn được xác định như sau:
        Phản hồi của hai người      Nhãn       Ý nghĩa
        Cả hai cùng đánh giá 1                 Cặp hồ sơ được xem là tương thích
        “Phù hợp”
        Ít nhất một người đánh 0               Cặp hồ sơ không được xem là
        giá “Không phù hợp”                    tương thích
        Chưa đủ phản hồi            Chưa gán Chưa đủ dữ liệu huấn luyện
                                    nhãn
      Bảng 35. Quy tắc gắn nhãn phản hồi của người dùng với kết quả gợi ý ban đầu
Chỉ các cặp hồ sơ đã có nhãn 0 hoặc 1 mới được đưa vào tập dữ liệu huấn luyện. Các
cặp chưa đủ phản hồi tiếp tục được lưu trữ để chờ đánh giá.
Việc yêu cầu phản hồi từ cả hai phía giúp hạn chế trường hợp hệ thống gán nhãn phù
hợp chỉ dựa trên mong muốn của một người.
c. Tiền xử lý và chia dữ liệu
```


## Trang in 81 — PDF trang 82

```text
       Các đặc trưng số được chuẩn hóa về cùng thang đo. Các đặc trưng phân loại được
mã hóa bằng phương pháp phù hợp, chẳng hạn One-Hot Encoding. Giá trị thiếu được
xử lý theo quy tắc thống nhất và đi kèm với biến đánh dấu thiếu dữ liệu.
       Dữ liệu có thể được chia thành ba phần. Tập huấn luyện chiếm 70%, tập xác thực
chiếm 15% và ập kiểm tra là 15%. Do dữ liệu được xây dựng từ các cặp người dùng,
cần hạn chế việc cùng một người xuất hiện ở cả tập huấn luyện và tập kiểm tra. Các
bước học tham số tiền xử lý chỉ được thực hiện trên tập huấn luyện.
d. Huấn luyện Logistic Regression
Với vector đặc trưng 𝑥, mô hình Logistic Regression tính:
                                            𝑚

                                  𝑧 =𝑏+∑          𝑤𝑗 𝑥𝑗
                                           𝑗=1

Xác suất hai hồ sơ tương thích được tính bằng hàm sigmoid:
                                                    1
                                𝑃(𝑦 = 1|𝑥) =
                                                 1 + 𝑒 −𝑧
Trong đó: 𝑥𝑗 là đặc trưng thứ 𝑗; 𝑤𝑗 là hệ số của đặc trưng thứ 𝑗; 𝑏 là hệ số chặn; 𝑦 = 1
biểu thị cặp hồ sơ tương thích; 𝑃(𝑦 = 1|𝑥) là xác suất tương thích do mô hình dự đoán.
Các hệ số 𝑤𝑗 thể hiện mức độ ảnh hưởng của từng đặc trưng đến xác suất tương thích.
Các hệ số chỉ nên được so sánh trực tiếp khi các đặc trưng đã được chuẩn hóa cùng
thang đo. Phương án ban đầu sử dụng Logistic Regression với regularization L2. Một
số giá trị tham số 𝐶 có thể được thử nghiệm:
                                 C = 0,1; C = 1; C = 10
Nếu dữ liệu giữa hai lớp bị mất cân bằng, hệ thống có thể sử dụng thêm cơ chế điều
chỉnh trọng số lớp.
Sau khi lựa chọn cấu hình tốt nhất trên tập xác thực, hệ thống lưu trữ:
  •    Mô hình Logistic Regression;
  •    Bộ tiền xử lý;
  •    Danh sách và thứ tự đặc trưng;
  •    Phiên bản mô hình;
  •    Thời điểm huấn luyện;
  •    Thông tin về tập dữ liệu được sử dụng.
```


## Trang in 82 — PDF trang 83

```text
Hệ thống không huấn luyện lại mô hình sau mỗi yêu cầu gợi ý. Thay vào đó, mô hình
được huấn luyện lại theo chu kỳ hoặc khi số lượng dữ liệu mới đạt một ngưỡng nhất
định. Mô hình mới chỉ được triển khai khi kết quả đánh giá tốt hơn hoặc tương đương
mô hình hiện tại. Kết quả cuối cùng là danh sách các ứng viên đã vượt qua điều kiện bắt
buộc và được sắp xếp theo xác suất tương thích giảm dần. Hệ thống có thể hiển thị thêm
các lý do chính như: phù hợp về ngân sách; cùng thời gian chuyển vào; tương đồng về
giờ ngủ; cùng yêu cầu về mức độ yên tĩnh.
Cách trình bày này giúp kết quả gợi ý dễ hiểu và tăng mức độ tin cậy của người dùng.
2.7. Kết luận chương 2
       Trong chương này, báo cáo tập trung vào phân tích và thiết kế hệ thống quản lý
thuê trọ và tìm kiếm bạn ở ghép tích hợp chức năng gợi ý tìm trọ và ghép bạn. Chương
này đã làm rõ các yêu cầu chức năng, yêu cầu phi chức năng cũng như xác định các tác
nhân tham gia vào hệ thống, bao gồm người thuê, chủ trọ và quản trị viên.
       Bên cạnh đó, các chức năng trong hệ thống được mô hình hóa thông qua các biểu
đồ Use Case tổng quan, Use Case chi tiết cho từng tác nhân và đặc tả các chức năng
quan trọng, các biểu đồ hoạt động và biểu đồ tuần tự. Ngoài ra, chương đã trình bày việc
xác định các bảng dữ liệu, thông tin thuộc tính và sơ đồ thực thể liên kết (ERD), làm cơ
sở cho việc lưu trữ, quản lý và khai thác dữ liệu. Kiến trúc tổng thể của hệ thống cũng
được xác định, bao gồm kiến trúc frontend, eackend và luồng trao đổi dữ liệu giữa các
thành phần, góp phần đảm bảo tính thống nhất, khả năng mở rộng và thuận tiện cho quá
trình triển khai.
       Đặc biệt, chương này đã tập trung thiết kế hai chức năng gợi ý thông minh nhằm
nâng cao hiệu quả tìm kiếm và hỗ trợ người dùng đưa ra lựa chọn phù hợp. Đồng thời,
quy trình xử lý dữ liệu và tích hợp kết quả gợi ý vào hệ thống cũng được xác định nhằm
đảm bảo các chức năng này có thể hoạt động đồng bộ với những nghiệp vụ chính.
       Như vậy, chương 2 đã hoàn thành việc phân tích yêu cầu và xây dựng thiết kế
tổng thể cho hệ thống, từ mô hình chức năng, quy trình nghiệp vụ, cơ sở dữ liệu đến
kiến trúc triển khai và các thuật toán gợi ý thông minh. Đây là cơ sở quan trọng để
chuyển sang chương 3, tập trung vào quá trình xây dựng, cài đặt và triển khai các chức
năng của hệ thống, đồng thời kiểm thử và đánh giá kết quả đạt được so với các yêu cầu
đã đề ra.
```


# 2. Bối cảnh đề tài, nghiệp vụ và công nghệ (trang 13–29)


## Trang in 13 — PDF trang 14

```text
       LỜI MỞ ĐẦU
       Trong bối cảnh kinh tế - xã hội phát triển như hiện nay, cơ hội phát triển tập trung
về các thành phố lớn, nhu cầu học tập, làm việc và sinh sống có xu hướng thay đổi rõ
rệt. Đặc biệt đối với sinh viên, người lao động và những người thường xuyên phải di
chuyển đến những thành phố, khu vực khác nhau, nhu cầu tìm kiếm phòng trọ phù hợp
với điều kiện kinh tế và thói quen sinh hoạt và đang trở thành một vấn đề thiết yếu cần
được quan tâm và giải quyết. Tuy nhiên, quá trình tìm kiếm phòng trọ thực tế hiện nay
vẫn còn gặp nhiều khó khăn như thông tin phòng trọ phân tán, thiếu tính chính xác, khó
kiểm chứng, mất nhiều thời gian tìm kiếm và chưa có sự hỗ trợ hiệu quả trong việc tìm
kiếm người ở ghép phù hợp.
       Bên cạnh nhu cầu thuê phòng riêng, ngày càng nhiều người chọn hình thức ở
ghép để chia sẻ chi phí thuê phòng, tiền điện, tiền nước và các khoản sinh hoạt khác.
Tuy nhiên, việc tìm kiếm bạn ở ghép phù hợp về thói quen sinh hoạt, sở thích, thời gian
biểu, giới tính và khả năng tài chính cũng là một vấn đề thách thức đối với nhiều người.
Các phương thức tìm kiếm truyền thống qua mạng xã hội hoặc những mối quan hệ cá
nhân thường chưa đáp ứng tốt nhu cầu kết nối và quản lý thông tin một cách khoa học,
thuận tiện.
       Xuất phát từ những vấn đề thực tiễn đó, nhóm chúng em lựa chọn đề tài đồ án
“Xây dựng hệ thống quản lý thuê trọ và tìm kiếm bạn ở ghép tích hợp gợi ý phòng trọ
và ghép trọ” nhằm nghiên cứu và phát triển một hệ thống hỗ trợ người dùng tìm kiếm
nhà trọ, đăng tin cho thuê và quản lý thông tin phòng trọ một cách thuận tiện, nhanh
chóng và hiệu quả. Hệ thống không chỉ đóng vai trò là một nền tảng kết nối giữa người
cho thuê trọ và người có nhu cầu thuê trọ, mà đồng thời còn hỗ trợ chức năng gợi ý
phòng trọ và ghép trọ thông minh dựa trên các tiêu chí phù hợp, có tính cá nhân. Hệ
thống tối ưu hóa quá trình tìm kiếm, nâng cao khả năng kết nối và mang lại trải nghiệm
tốt cho người sử dụng.
   ● Mục tiêu và phạm vi của đồ án
       Đồ án này tập trung vào việc xây dựng một hệ thống quản lý thuê trọ và tìm kiếm
bạn ở ghép, cung cấp giải pháp tổng thể cho người thuê trọ, người cho thuê và người
quản lý hệ thống. Mục tiêu chính là tạo ra một nền tảng trực tuyến, giúp người dùng dễ
```


## Trang in 14 — PDF trang 15

```text
dàng tìm kiếm phòng trọ, đăng tải thông tin cho thuê, quản lý tin đăng và kết nối với
những người có cùng nhu cầu ở ghép, kết nối với chủ trọ nhanh chóng, không cần thông
qua các phương thức liên lạc khác.
       Điểm nổi bật của đề tài là việc tích hợp chức năng gợi ý phòng trọ và ghép trọ
dựa trên các tiêu chí, nhu cầu và sở thích cá nhân của người dùng. Thông qua việc phân
tích các thông tin như mức giá thuê, vị trí, diện tích, tiện ích, giới tính, thói quen sinh
hoạt và các yêu cầu cá nhân, hệ thống có thể đưa ra những kết quả gợi ý bạn ghép phù
hợp, góp phần nâng cao trải nghiệm tìm kiếm và tăng khả năng kết nối giữa những người
có nhu cầu tương đồng. Ngoài ra, hệ thống còn cung cấp các chức năng quản lý thông
tin phòng trọ, tài khoản người dùng, tin đăng, và các hoạt động liên quan ,giúp quá trình
sử dụng trở nên đồng bộ và hiệu quả hơn.
          Phạm vi của đồ án bao gồm:
          1. Tổng quan về hệ thống và các công nghệ được sử dụng để phát triển.
          2. Xác định, phân tích yêu cầu, thiết kế hệ thống và CSDL.
          3. Cài đặt, triển khai và kiểm thử các chức năng của hệ thống.
          4. Đánh giá hiệu quả, ưu điểm, hạn chế của hệ thống đã phát triển và đề xuất
              hướng phát triển trong tương lai.
       Đồ án không chỉ nhằm cung cấp giải pháp công nghệ, mà còn tạo nền tảng cho
các ứng dụng thực tiễn, góp phần nâng cao trải nghiệm người dùng trong việc tìm kiếm
thuê trọ và bạn ở ghép.
```


## Trang in 15 — PDF trang 16

```text
                CHƯƠNG 1: GIỚI THIỆU VỀ ĐỒ ÁN VÀ
                      CÁC CÔNG NGHỆ SỬ DỤNG
1.1. Giới thiệu đồ án
1.1.1. Mục tiêu và ý nghĩa của đồ án
       Mục tiêu chính của đồ án là xây dựng một hệ thống hỗ trợ quản lý thuê trọ và tìm
kiếm bạn ở ghép, nhằm hỗ trợ người dùng tiếp cận thông tin phòng trọ một cách nhanh
chóng thuận tiện và hiệu quả. Hệ thống được đặt tên là “TrọDay”. Hệ thống hướng đến
việc kết nối nhóm 3 đối tượng chính bao gồm người thuê trọ, chủ trọ và quản trị viên,
cung cấp các công cụ cần thiết để quản lý thông tin, đăng tải tin cho thuê và tìm kiếm
nơi ở, bạn ở ghép phù hợp.
       Hệ thống mang lại ý nghĩa thiết thực trong việc ứng dụng công nghệ thông tin
vào lĩnh vực bất động sản cho thuê, góp phần giải quyết những khó khăn trong quá trình
tìm kiếm và quản lý phòng trọ. Về mặt thực tiễn, đồ án góp phần xây dựng một giải
pháp công nghệ hỗ trợ người thuê tiết kiệm thời gian tìm kiếm, dễ dàng tiếp cận thông
tin phòng trọ và tìm được người ở ghép. Đồng thời, hệ thống giúp hỗ trợ chủ trọ quản
lý thông tin phòng và tin đăng tập trung, hỗ trợ quản trị viên kiểm soát, quản lý hoạt
động của hệ thống.
1.1.2. Phạm vi của đồ án
       Hệ thống được xây dựng gồm phía người dùng và phía máy chủ. Phía người dùng
cung cấp giao diện ứng dụng trên mobile và website. Hai giao diện trao đổi dữ liệu với
máy chủ, máy chủ xử lý nghiệp vụ và giao diện hiển thị kết quả cho người dùng.
a, Phía người dùng (Frontend)
   ● Ứng dụng Android dành cho người tìm và thuê phòng trọ
   -   Đăng ký, đăng nhập và cập nhật thông tin cá nhân.
   -   Tìm kiếm tin cho thuê theo khu vực, khoảng giá, diện tích và tiện nghi. Xem hình
       ảnh, thông tin chi tiết của phòng và lưu các tin quan tâm.
   -   Nhắn tin với chủ trọ, gửi đề nghị xem phòng và theo dõi phản hồi. Xem thông tin
       hợp đồng và hóa đơn trong quá trình thuê.
   -   Tạo hồ sơ tìm bạn ở ghép, khai báo thói quen và yêu cầu sinh hoạt, xem danh
       sách gợi ý và gửi lời mời kết nối.
```


## Trang in 16 — PDF trang 17

```text
   ● Website dành cho khách truy cập, người thuê, chủ trọ và quản trị viên
   -   Khách truy cập và người thuê có thể tìm kiếm, xem các tin cho thuê công khai.
       Sau khi đăng nhập, người thuê có thể lưu tin, nhắn tin với chủ trọ, theo dõi lịch
       xem phòng, hợp đồng, hóa đơn và sử dụng chức năng tìm bạn ở ghép.
   -   Chủ trọ có thể tạo và cập nhật thông tin nhà, phòng và tin cho thuê. Website hỗ
       trợ phản hồi đề nghị xem phòng, lập và gửi hợp đồng để người thuê xác nhận,
       theo dõi người ở, thiết lập phí dịch vụ, phát hành hóa đơn và ghi nhận khoản tiền
       đã thu.
   -   Quản trị viên có thể xét duyệt hồ sơ xác minh danh tính và quyền cho thuê, kiểm
       duyệt tin đăng, xử lý báo cáo vi phạm và quản lý trạng thái tài khoản.
b, Phía máy chủ (Backend)
   ● Xử lý logic nghiệp vụ
   -   Xác thực tài khoản, quản lý phiên đăng nhập và kiểm tra quyền thực hiện từng
       thao tác theo vai trò và dữ liệu liên quan.
   -   Xử lý việc gửi duyệt và công khai tin cho thuê. Cung cấp chức năng tìm kiếm,
       lọc, sắp xếp và phân trang kết quả.
   -   Tiếp nhận đề nghị xem phòng, ghi nhận phản hồi của chủ trọ và cập nhật trạng
       thái lịch hẹn. Xử lý việc lập, gửi và xác nhận hợp đồng, đồng thời quản lý thông
       tin người ở theo từng hợp đồng.
   -   Đối chiếu các tiêu chí sinh hoạt và yêu cầu bắt buộc của hai bên để đưa ra gợi ý
       bạn ở ghép. Quản lý lời mời và phản hồi kết nối.
   -   Quản lý các khoản thu theo kỳ, gồm tiền thuê và phí dịch vụ. Xử lý việc lập, phát
       hành hóa đơn và cập nhật trạng thái thanh toán khi chủ trọ ghi nhận đã thu tiền.
   ● Lưu trữ và quản lý dữ liệu
   -   Lưu trữ trong MySQL các nhóm dữ liệu về tài khoản, hồ sơ, nhà trọ, phòng, tin
       đăng, tin nhắn, lịch xem phòng, hồ sơ ở ghép, hợp đồng, người ở và hóa đơn.
   -   Liên kết dữ liệu để truy xuất thông tin theo từng phòng và hợp đồng. Chẳng hạn,
       mỗi hóa đơn gắn với một hợp đồng và một kỳ tính phí để hai bên có thể tra cứu
       và đối chiếu.
   -   Lưu thông tin tham chiếu đến các tệp tải lên, như hình ảnh phòng trọ và tài liệu
       minh chứng, để hiển thị hoặc tra cứu theo quyền truy cập.
```


## Trang in 17 — PDF trang 18

```text
1.1.3. Các bài toán cần giải quyết
       Hệ thống được xây dựng dựa trên nhu cầu theo dõi quá trình thuê trọ bắt đầu từ
lúc tìm phòng đến khi kết thúc hợp đồng. Trong thực tế, việc trao đổi thông tin về phòng,
nhà trọ, lịch hẹn xem phòng, thỏa thuận thuê và các khoản chi phí dịch vụ phải trả được
hai bên thực hiện thông qua nhiều kênh liên lạc khác nhau. Chủ trọ phải đối chiếu thủ
công, ghi nhớ nhiều cuộc trò chuyện khác nhau để xác định xem ai đã hẹn xem phòng,
phòng nào còn trống, tình trạng phòng, ai đã xem phòng xong và đồng ý thuê, ai đang
ở, …. Người thuê cũng phải trao đổi với nhiều chủ trọ, tham khảo nhiều phòng trọ, dẫn
đến bất tiện trong việc trao đổi nếu không có một ứng dụng tập trung vào việc tìm kiếm
và thuê trọ. Từ những thực trạng thực tế đó, hệ thống đặt ra các bài toán cần phải giải
quyết dưới đây.
a, Tìm kiếm phòng trọ và xác định tình trạng phòng có thể cho thuê
       Một người thuê phòng thường đánh giá, cân nhắc đồng thời nhiều tiêu chí khác
nhau, ví dụ giá cả, vị trí khu vực, diện tích, tiện ích, v. v. . Một kết quả có vị trí phù hợp
vẫn có thể không đảm bảo với nhu cầu vì nằm ngoài giới hạn giá cả đặt ra hoặc thiếu
tiện ích đi kèm mong muốn.
       Bên cạnh mức độ phù hợp với nhu cầu, kết quả tìm kiếm bài đăng/phòng trọ còn
phụ thuộc mạnh vào tình trạng thực tế của phòng. Chủ trọ có thể tạo nhiều bài đăng cho
một phòng. Khi phòng có người đến xem và đồng ý thuê, phòng đã được giữ lại theo
hợp đồng hoặc quyền cho thuê của nhà đó đã hết hiệu lực, chưa được xác minh lại, các
tin đăng liên quan đến phòng trọ đó phải được loại bỏ khỏi kết quả tìm kiếm. Bài toán
đặt ra là hệ thống cần quản lý riêng nhà, phòng và tin đăng, đồng thời xác định được
trạng thái của 3 đối tượng đó tại thời điểm người dùng tra cứu để đưa ra kết quả tốt nhất.
b, Quản lý lịch xem, hợp đồng, quá trình cư trú và hỗ trợ tạo hóa đơn
       Hệ thống phải đặt ra những quy tắc nghiệp vụ, mốc nghiệp vụ rõ ràng về khi
người thuê trọ đề nghị lịch xem, lịch hẹn đã được xác nhận và khi người thuê đã quyết
định đồng ý thuê và vào ở. Chẳng hạn, một phòng trọ khi đăng tin có thể có nhiều người
quan tâm, muốn đến xem, do đó có thể có nhiều lịch hẹn xem cùng lúc. Khi một kết nối
giữa chủ trọ và người thuê được phát triển tới tới lập hợp đồng, hệ thống cần giữ phòng
cho giao dịch tương ứng và xử lý các đề nghị hoặc lịch hẹn bị ảnh hưởng. Nếu có nhiều
```


## Trang in 18 — PDF trang 19

```text
hơn 1 thao tác diễn ra trên cùng một phòng tại một thời điểm, hệ thống phải kiểm tra lại
trạng thái trước khi ghi nhận các giao dịch để tránh mâu thuẫn.
       Sau khi hợp đồng xác nhận, các thành viên cùng thuê có thể vào ở vào những
thời điểm khác nhau. Trong thời gian thuê, số người ở, người đại diện hợp đồng có thể
thay đổi, hoặc người thuê muốn đổi phòng khác, hệ thống cần lưu được thời điểm, người
thay đổi, để xác định trạng thái cư trú của mọi thành viên trong trọ, đồng thời có thể tra
cứu, rà soát lại khi cần. Ngoài ra, hệ thống cần hỗ trợ lập hóa đơn tiền phòng, điện, nước
và các dịch vụ phát sinh, theo dõi trạng thái thanh toán và công nợ.
c, Kiểm soát quyền truy cập và bảo vệ thông tin cá nhân của người dùng
       Hệ thống phát triển dành cho 4 nhóm tác nhân gồm khách, người thuê, chủ trọ và
quản trị viên. Giới hạn quyền thao tác của tài khoản phụ thuộc vào vai trò, mối quan hệ
với dữ liệu và nghiệp vụ của hệ thống. Ví dụ, chủ trọ chỉ có quyền thay đổi, chỉnh sửa
các dịch vụ, nhà/phòng trọ thuộc phạm vi của mình. Người thuê chỉ có thể xem và gửi
yêu cầu thay đổi đối với những hợp đồng có quan hệ hợp lệ với mình. Trong một hợp
đồng thuê có nhiều thành viên, quyền xác nhận những thay đổi này chỉ thuộc về người
đứng tên đại diện trên hợp đồng hiện tại.
d, Gợi ý phòng trọ và hỗ trợ tìm bạn ở ghép
       Đối với gợi ý phòng, bài toán đặt ra là xây dựng một phương pháp tìm kiếm thông
minh, có khả năng đánh giá mức độ tương đồng giữa nhu cầu của người thuê trọ và mô
tả phòng để đưa ra những đề xuất phòng trọ phù hợp nhất.
       Đối với gợi ý ở ghép, hệ thống cần xây dựng chức năng cho phép người dùng tạo
hồ sơ nhu cầu cá nhân để tìm ở ghép dựa trên tình trạng nhà ở, ngân sách, khu vực và
thói quen sinh hoạt, …. Hệ thống hỗ trợ kết nối những người có nhu cầu tương thích và
xử lý ba tình huống: cùng tìm phòng trọ, một người muốn vào ở tại phòng đã thuê trên
hệ thống và một người muốn tìm bạn ở ghép tại phòng trọ bên ngoài hệ thống. Đối với
trường hợp bổ sung người vào phòng thuộc hệ thống, cần có quy trình gửi yêu cầu, chủ
trọ xét duyệt và xác nhận người mới thực tế chuyển vào trước khi cập nhật danh sách
người đang ở.
1.1.4. Phương hướng giải quyết bài toán
a) Tìm kiếm phòng trọ và xác định tình trạng phòng có thể cho thuê
```


## Trang in 19 — PDF trang 20

```text
      Dữ liệu về phòng trọ được lưu trữ dựa trên ba đối tượng là nhà trọ - phòng trọ và
tin đăng. Nhà trọ lưu thông tin về địa điểm và quyền cho thuê. Phòng trọ lưu trữ thông
tin về giá cả, dịch vụ, sức chứa, tiện ích và trạng thái sử dụng. Tin đăng chứa nội dung
quảng bá, giới thiệu, hình ảnh thực tế của phòng và trạng thái kiểm duyệt bài đăng.
Phương án lưu trữ này cho phép có nhiều tin cùng tham chiếu đến một phòng và sử dụng
chung trạng thái khả dụng của phòng.
      Khi người thuê nhập yêu cầu tìm kiếm, hệ thống chỉ trả về những tin đã duyệt,
còn hiệu lực, phòng có sẵn sàng cho thuê hay không phải xác định chung trên một trạng
thái duy nhất lưu ở phòng trọ thuộc nhà trọ đó. Ngoài ra, hệ thống áp dụng bộ lọc về giá,
diện tích, tiện ích hoặc vị trí theo đầu vào, kết quả được hệ sống sắp xếp ở máy chủ
trước khi trả về hiển thị cho người dùng.
b) Quản lý lịch xem, hợp đồng và quá trình cư trú
      Hệ thống lưu trữ riêng đề nghị xem phòng, lịch xem đã xác nhận, hợp đồng, phiên
bản hợp đồng và bản ghi cư trú. Mỗi thao tác có điều kiện về người thực hiện và trạng
thái hiện tại. Ví dụ, chỉ khi chủ trọ chấp nhận một đề nghị hợp lệ thì hệ thống mới tạo
lịch xem chính thức. Khi người đại diện thuê xác nhận hợp đồng, backend kiểm tra phiên
bản được gửi và phiên bản đang chờ xác nhận. Nếu hợp đồng đã được cập nhật, người
thuê cần xem lại nội dung mới trước khi xác nhận.
      Khi lập hợp đồng từ lịch xem, thao tác tạo hợp đồng, giữ phòng và xử lý lịch hẹn
liên quan cần hoàn tất cùng nhau. Nếu một bước thất bại, giao dịch được hoàn tác để
phòng và các lịch hẹn vẫn ở trạng thái nhất quán. Khi xác nhận vào ở, hệ thống ghi nhận
theo từng thành viên thực tế đã đến. Các nghiệp vụ thêm người, rời phòng, bàn giao đại
diện, gia hạn hoặc kết thúc hợp đồng cũng cập nhật trạng thái và lưu lịch sử tương ứng.
      Về chức năng hỗ trợ tạo hóa đơn, hệ thống lấy giá thuê từ phiên bản hợp đồng áp
dụng cho hóa đơn và xác định phí dịch vụ theo cấu hình của phòng. Dịch vụ của một
phòng được tính theo 3 cách: tính theo phòng, tính theo đầu người và tính theo chỉ số.
Khi lập hóa đơn, hệ thống lưu phiên bản hợp đồng, người trả và các giá trị dùng để tính
từng khoản tại thời điểm đó. Ví dụ, nếu phí vệ sinh được tính cho ba người trong một
kỳ, hóa đơn kỳ đó vẫn thể hiện số lượng ba người khi phòng có thêm thành viên ở kỳ
sau. Chủ trọ phát hành hóa đơn và cập nhật trạng thái đã thu khi nhận đủ tiền. Người
thuê có thể xem chi tiết các khoản, hạn thanh toán và trạng thái ghi nhận.
```


## Trang in 20 — PDF trang 21

```text
c, Kiểm soát quyền truy cập và bảo vệ thông tin cá nhân của người dùng
       Mỗi nhóm đối tượng sử dụng hệ thống được cung cấp các quyền truy cập và thao
tác phù hợp với vai trò của mình như sau:
   -   Người thuê có thể tìm kiếm phòng, quản lý hồ sơ cá nhân, trao đổi với chủ trọ,
       theo dõi lịch hẹn, hợp đồng, hóa đơn và tìm kiếm bạn ở ghép.
   -   Chủ trọ có thể quản lý nhà trọ, phòng, tin đăng, lịch xem phòng, hợp đồng, người
       đang ở, yêu cầu ở ghép và hóa đơn.
   -   Quản trị viên có thể kiểm duyệt hồ sơ, tin đăng, quản lý tài khoản, mẫu hợp đồng,
       báo cáo và thống kê hoạt động.
   -   Các chức năng dùng chung bao gồm quản lý tài khoản, hồ sơ cá nhân, nhắn tin
       và nhận thông báo.
       Việc phân quyền giúp đảm bảo mỗi đối tượng chỉ được thực hiện những thao tác
phù hợp, đồng thời nâng cao tính bảo mật và khả năng kiểm soát dữ liệu.
e, Gợi ý phòng trọ và hỗ trợ tìm bạn ở ghép
   ● Gợi ý phòng trọ
       Nhóm sử dụng mô hình Sentence Transformers với mô hình đa ngôn ngữ
multilingual-e5-base để chuyển đổi thông tin mô tả phòng trọ và nhu cầu tìm kiếm của
người dùng thành các vector biểu diễn ngữ nghĩa. Quá trình gợi ý được thực hiện theo
hướng kết hợp hai phương pháp:
   -   Lọc các điều kiện bắt buộc như khu vực, ngân sách và trạng thái phòng nhằm loại
       bỏ những phòng không đáp ứng yêu cầu cơ bản.
   -   Sử dụng độ tương đồng Cosine Similarity giữa vector nhu cầu và vector thông
       tin phòng để đánh giá mức độ phù hợp, từ đó sắp xếp và đề xuất các phòng có
       mức tương đồng cao.
Nhóm sử dụng trọng số có sẵn của mô hình, không thực hiện huấn luyện lại. Phương
pháp này giúp hệ thống có khả năng khai thác ý nghĩa ngữ cảnh của thông tin mô tả,
thay vì chỉ phụ thuộc vào việc so khớp từ khóa đơn thuần.
   ● Hỗ trợ tìm bạn ở ghép
       Hệ thống cho phép người dùng khai báo hồ sơ ở ghép với các thông tin như tình
trạng nhà ở, ngân sách, khu vực mong muốn và thói quen sinh hoạt. Dựa trên những
```


## Trang in 21 — PDF trang 22

```text
thông tin này, hệ thống hỗ trợ gợi ý các ứng viên phù hợp và cung cấp chức năng gửi
yêu cầu kết nối, nhắn tin trao đổi. Quy trình xử lý được chia thành ba trường hợp:
   -   Cùng tìm phòng: Những người có nhu cầu ở ghép cùng lựa chọn một phòng trọ
       trên hệ thống, sau đó thực hiện quy trình xem phòng và thuê trọ như nghiệp vụ
       thông thường.
   -   Vào phòng trong hệ thống: Người đang thuê phòng gửi yêu cầu bổ sung người ở
       ghép đến chủ trọ sau khi hai bên đã thống nhất. Chủ trọ xem xét và chấp thuận
       hoặc từ chối yêu cầu. Chỉ khi người mới thực tế chuyển vào và được chủ trọ xác
       nhận, hệ thống mới cập nhật thông tin vào danh sách người đang ở.
   -   Vào trọ ngoài hệ thống: Hệ thống chỉ đóng vai trò hỗ trợ gợi ý, kết nối và trao
       đổi giữa hai người. Các bên tự thỏa thuận và xin phép chủ nhà; nền tảng không
       quản lý hợp đồng hoặc trạng thái người ở đối với trường hợp này.
Cách phân chia trên giúp hệ thống đáp ứng nhiều nhu cầu ở ghép khác nhau nhưng vẫn
đảm bảo ranh giới nghiệp vụ và phạm vi quản lý dữ liệu.
1.2. Công nghệ sử dụng
1.2.1. Front-end
a, React Native (Mobile)
       React Native là một framework mã nguồn mở được phát triển bởi Meta, cho phép
phát triển các ứng dụng di động đa nền tảng. Thay vì phải phát triển ứng dụng riêng biệt
cho từng hệ điều hành, ReactNative cho phép tái sử dụng phần lớn mã nguồn giữa các
nền tảng, giúp lập trình viên tiết kiệm về cả thời gian lẫn chi phí phát triển.
   ● Đặc điểm nổi bật:
   -   Phát triển đa nền tảng: với việc viết mã nguồn một lần cho phép triển khai ứng
       dụng chạy trên cả Android và IOS
   -   Kiến trúc Component-based: giao diện được chia thành các thành phần độc lập,
       có khả năng tái sử dụng, giúp mã nguồn dễ quản lý và bảo trì.
   -   Hiệu suất tốt: sử dụng các thành phần giao diện gốc (Native Components) mang
       lại trải nghiệm tương tác gần với ứng dụng di động được phát triển trực tiếp trên
       nền tảng
```


## Trang in 22 — PDF trang 23

```text
   -   Hệ sinh thái phong phú: Hỗ trợ nhiều thư viện và công cụ mở rộng, giúp đơn giản
       hóa quá trình phát triển các chức năng như điều hướng, quản lý trạng thái và giao
       tiếp API.
   -   Hỗ trợ Hot Reloading: Cho phép cập nhật và xem trước những thay đổi trong quá
       trình phát triển mà không cần khởi động lại toàn bộ ứng dụng
   ● Ứng dụng trong hệ thống
   -   Kết hợp với Expo và TypeScript để xây dựng ứng dụng di động Trọ Day. Người
       thuê có thể đăng ký, đăng nhập và cập nhật hồ sơ cá nhân.
   -   Xây dựng các màn hình tìm kiếm, lọc, xem chi tiết và lưu tin cho thuê. Người
       thuê có thể nhắn tin với chủ trọ, đề nghị lịch xem phòng và theo dõi hợp đồng,
       hóa đơn.
   -   Hỗ trợ người dùng tạo hồ sơ tìm bạn ở ghép, thiết lập tiêu chí sinh hoạt, xem danh
       sách gợi ý và gửi lời mời kết nối.
   -   Gửi yêu cầu đến máy chủ để truy xuất dữ liệu và cập nhật thông tin phát sinh từ
       các thao tác trên ứng dụng.
b, ReactJS (Website)
       ReactJS là một thư viện JavaScript mã nguồn mở được phát triển bởi Meta, được
sử dụng để xây dựng giao diện người dùng cho các ứng dụng web theo kiến trúc
Component-Based, mỗi thành phần giao diện được xem như một khối độc lập và có thể
tái sử dụng, giúp quá trình phát triển và bảo trì ứng dụng trở nên thuận tiện hơn.
   ● Các đặc điểm nổi bật:
   -   Kiến trúc Component-Based: Cho phép chia nhỏ giao diện thành các thành phần
       độc lập, giúp mã nguồn có cấu trúc rõ ràng và dễ dàng tái sử dụng.
   -   Virtual DOM: Sử dụng cơ chế Virtual DOM để tối ưu quá trình cập nhật giao
       diện, hạn chế những thao tác không cần thiết trên DOM thực.
   -   Quản lý trạng thái linh hoạt: Cung cấp các công cụ như Hooks để quản lý trạng
       thái và xử lý vòng đời component trong ứng dụng.
   -   Khả năng mở rộng cao: Có thể tích hợp với nhiều thư viện hỗ trợ như React
       Router, Redux và các thư viện giao diện khác.
   -   Cộng đồng phát triển lớn: Có hệ sinh thái phong phú, tài liệu đa dạng và được hỗ
       trợ bởi cộng đồng lập trình viên rộng lớn.
```


## Trang in 23 — PDF trang 24

```text
   ● Ứng dụng trong hệ thống
   -   Xây dựng giao diện web theo ba vai trò. Người thuê tìm phòng và theo dõi quá
       trình thuê. Chủ trọ quản lý nhà, phòng, tin đăng, lịch xem, hợp đồng, người ở và
       hóa đơn. Quản trị viên xét duyệt hồ sơ xác minh, kiểm duyệt tin đăng và xử lý
       báo cáo vi phạm.
   -   Tái sử dụng các thành phần giao diện như biểu mẫu, bảng dữ liệu, bộ lọc và hộp
       thoại xác nhận trên nhiều màn hình. Chẳng hạn, các màn hình quản lý tin đăng
       và hóa đơn dùng chung thành phần điều khiển danh sách để tìm kiếm và phân
       trang.
   -   Kết nối với REST API của hệ thống để tải và cập nhật dữ liệu. Giao diện hiển thị
       kết quả xử lý hoặc thông báo lỗi tương ứng với từng thao tác.
1.2.2. Back-end
a, Java
       Java là một ngôn ngữ lập trình hướng đối tượng, đa nền tảng nhờ cơ chế biên dịch
sang bytecode và thực thi trên Java Virtual Machine (JVM), được phát triển bởi Sun
Microsystems (Nay thuộc Oracle). Điều này đảm bảo tính tương thích và khả năng thực
thi trên nhiều hệ điều hành.
   ● Các đặc điểm nổi bật:
   -   Khả năng tương chạy đa nền tảng: Chương trình Java có thể chạy trên bất kỳ hệ
       điều hành nào có cài đặt JVM mà không cần sửa đổi mã nguồn, giúp tiết kiệm
       thời gian và chi phí phát triển.
   -   Hiệu suất ổn định, quản lý bộ nhớ động: Java được tối ưu hóa để chạy trên JVM,
       với khả năng tự động phát hiện và giải phóng vùng nhớ không còn sử dụng, đảm
       bảo hiệu suất ổn định ngay cả với các ứng dụng lớn.
   -   Tính bảo mật mạnh mẽ và độ tin cậy cao, đặc biệt là khi triển khai các ứng dụng
       web hoặc phân tán qua mạng
   -   Hệ sinh thái phong phú: Java cung cấp hàng ngàn thư viện, framework và công
       cụ mạnh mẽ, hỗ trợ mọi lĩnh vực phát triển phần mềm, các ứng dụng từ cấp độ
       nhỏ đến các hệ thống lớn.
   ● Ứng dụng trong hệ thống
```


## Trang in 24 — PDF trang 25

```text
   -   Sử dụng Java để triển khai các quy tắc nghiệp vụ phía máy chủ, bao gồm xác
       thực tài khoản, quản lý tin đăng, xử lý lịch xem phòng, quản lý hợp đồng và lập
       hóa đơn.
   -   Tổ chức mã nguồn theo các lớp phụ trách tiếp nhận yêu cầu, xử lý nghiệp vụ và
       truy cập dữ liệu.Ví dụ như khi lập hóa đơn, lớp nghiệp vụ kiểm tra quyền của chủ
       trọ, xác định kỳ tính phí và kiểm tra người thanh toán có thuộc hợp đồng tương
       ứng hay không.
b, Spring Framework
       Spring Framework là một framework mã nguồn mở mạnh mẽ, linh hoạt dành cho
ngôn ngữ lập trình Java, được phát triển nhằm hỗ trợ xây dựng các hệ thống với kiến
trúc rõ ràng, dễ mở rộng và dễ bảo trì. Spring cung cấp một hệ sinh thái toàn diện để
phát triển ứng dụng backend
   ● Các đặc điểm nổi bật
   -   Spring giúp quản lý vòng đời và sự phụ thuộc giữa các đối tượng trong ứng dụng
       một cách tự động, giảm sự phụ thuộc cứng nhắc giữa các thành phần, từ đó tăng
       khả năng mở rộng và bảo trì, đặc biệt hữu ích trong các ứng dụng lớn.
   -   Spring cho phép tách biệt các phần như logging, bảo mật, xử lý giao dịch, xử lý
       lỗi ra khỏi logic nghiệp vụ chính, giúp mã nguồn sạch sẽ rõ ràng hơn và việc quản
       lý, bảo trì các chức năng trở nên dễ dàng hơn.
   -   Hỗ trợ tích hợp nhiều công cụ và thư viện phổ biến
   ● Ứng dụng trong hệ thống
   -   Sử dụng để cấu hình và khởi chạy máy chủ, tiếp nhận các yêu cầu từ website và
       ứng dụng di động, sau đó trả về dữ liệu dưới dạng JSON.
   -   Sử dụng Spring Data JPA để ánh xạ các đối tượng Java với dữ liệu trong MySQL
       và thực hiện các thao tác truy vấn, thêm mới hoặc cập nhật dữ liệu.
1.2.3. Công cụ lưu trữ - MySQL
       MySQL là một hệ quản trị cơ sở dữ liệu quan hệ (Relational Database
Management System - RDBMS) mã nguồn mở, sử dụng ngôn ngữ SQL (Structured
Query Language) để thực hiện các thao tác với dữ liệu. Dữ liệu được tổ chức dưới dạng
các bảng có quan hệ với nhau, cho phép lưu trữ, truy vấn và quản lý dữ liệu một cách
có hệ thống.
```


## Trang in 25 — PDF trang 26

```text
   ● Đặc điểm nổi bật
   -   Mô hình dữ liệu quan hệ: Tổ chức dữ liệu thành các bảng với các hàng và cột, hỗ
       trợ thiết lập mối quan hệ thông qua khóa chính và khóa ngoại.
   -   Đảm bảo tính toàn vẹn dữ liệu: Hỗ trợ các ràng buộc dữ liệu và cơ chế giao dịch,
       giúp đảm bảo tính nhất quán trong quá trình lưu trữ và cập nhật thông tin.
   -   Hiệu suất truy vấn tốt: Hỗ trợ các chỉ mục (Index), tối ưu hóa truy vấn và xử lý
       các thao tác trên dữ liệu với hiệu quả cao.
   -   Khả năng tương thích đa nền tảng: Có thể hoạt động ổn định và dễ sử dụng trên
       nhiều hệ điều hành như Windows, Linux và macOS.
   -   Dễ dàng tích hợp: Hỗ trợ kết nối với nhiều ngôn ngữ lập trình và framework,
       trong đó có Java và Spring Framework.
   ● Ứng dụng trong hệ thống
   -   Lưu trữ tập trung dữ liệu nghiệp vụ của Trọday, gồm tài khoản, hồ sơ cá nhân,
       nhà và phòng trọ, tin đăng, lịch xem phòng, hồ sơ ở ghép, hợp đồng và hóa đơn.
   -   Sử dụng khóa ngoại và các ràng buộc dữ liệu để duy trì tính toàn vẹn giữa các
       bảng. Chẳng hạn, mỗi phòng phải thuộc một nhà trọ hợp lệ, số phòng phải duy
       nhất trong cùng một nhà và hợp đồng phải tham chiếu đúng phòng thuê.
   -   Sử dụng chỉ mục để hỗ trợ các truy vấn thường xuyên, chẳng hạn như tra cứu tin
       theo trạng thái công khai, phòng theo trạng thái và nhà trọ theo khu vực.
1.2.4. Docker
       Docker là nền tảng mã nguồn cho phép nhà phát triển xây dựng, đóng gói, triển
khai và vận hành toàn bộ ứng dụng cùng các phụ thuộc vào một container độc lập, đảm
bảo tính di động và dễ dàng quản lý môi trường.
   ● Đặc điểm nổi bật
   -   Đảm bảo môi trường chạy ứng dụng luôn giống nhau giữa các giai đoạn phát
       triển, kiểm thử và sản xuất.
   -   Mỗi ứng dụng chạy trong một container riêng biệt, tránh xung đột phụ thuộc và
       tăng cường bảo mật.
   -   Container nhẹ hơn nhiều so với máy ảo do chia sẻ Kernel của hệ điều hành chủ,
       giúp khởi động nhanh và sử dụng tài nguyên hiệu quả.
   ● Ứng dụng trong hệ thống
```


## Trang in 26 — PDF trang 27

```text
   -   Đóng gói máy chủ Spring Boot, website React và cơ sở dữ liệu MySQL thành
       các dịch vụ chạy trong những container riêng.
   -   Sử dụng Docker Compose để khởi chạy các dịch vụ theo cùng một cấu hình, thiết
       lập kết nối giữa chúng và kiểm tra trạng thái hoạt động. Dự án có cấu hình riêng
       cho môi trường phát triển và môi trường triển khai.
   -   Gắn Docker volume cho dữ liệu MySQL và tệp tải lên để duy trì dữ liệu khi tạo
       lại container. Trong cấu hình triển khai, Caddy phục vụ website qua HTTPS và
       chuyển tiếp các yêu cầu API đến máy chủ Spring Boot.
1.3. Kết luận
       Chương 1 đã trình bày mục tiêu, ý nghĩa thực tiễn và định hướng xây dựng hệ
thống hỗ trợ quản lý thuê trọ và tìm kiếm bạn ở ghép TrọDay. Hệ thống hướng đến ba
nhóm đối tượng chính là người thuê trọ, chủ trọ và quản trị viên, với các chức năng hỗ
trợ tìm kiếm phòng, kết nối bạn ở ghép, quản lý tin đăng, lịch xem phòng, hợp đồng và
hóa đơn.
       Bên cạnh đó, chương đã giới thiệu các công nghệ sử dụng trong quá trình phát
triển hệ thống. Trong đó, React Native được sử dụng để xây dựng ứng dụng trên mobile,
ReactJS phục vụ phát triển giao diện website, Java kết hợp với Spring Boot đảm nhiệm
xử lý nghiệp vụ phía máy chủ, MySQL lưu trữ dữ liệu và Docker hỗ trợ đóng gói, triển
khai. Ứng dụng di động và website trao đổi dữ liệu với máy chủ thông qua REST API,
sử dụng chung các chức năng nghiệp vụ và dữ liệu của hệ thống.
```


## Trang in 27 — PDF trang 28

```text
    CHƯƠNG 2: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG
2.1. Xác định yêu cầu hệ thống
2.1.1. Xác định các tác nhân (Actor)

STT       Tên Actor             Mô tả

1         Người dùng            Người sử dụng hệ thống
          (User)

2         Người thuê trọ        Người có nhu cầu tìm phòng, tìm bạn ở ghép hoặc đang
          (Tenant)              thuê phòng.

3         Chủ trọ               Người đăng tin cho thuê trọ và quản lý nhà, phòng
          (Landlord)

4         Quản trị viên         Người được cấp quyền quản trị hệ thống.
          (Admin)

                             Bảng 1. Các tác nhân của hệ thống
2.1.2. Yêu cầu chức năng

Mã         Nhóm chức năng          Yêu cầu

                                   Hệ thống cho phép đăng ký, đăng nhập, đăng xuất và
           Quản lý tài khoản       cập nhật hồ sơ cá nhân. Người dùng có thể gửi hồ sơ
CN01
           và hồ sơ                xác minh theo nghiệp vụ áp dụng và theo dõi kết quả
                                   xử lý.

                                   Chủ trọ có thể tạo và cập nhật thông tin nhà, phòng,
           Quản lý nhà, phòng giá thuê, diện tích, sức chứa và phí dịch vụ. Chủ trọ có
CN02
           và tin cho thuê         thể lập tin cho thuê và gửi xét duyệt. Hệ thống hiển thị
                                   công khai các tin đáp ứng điều kiện công bố.

           Tìm kiếm và lưu         Khách truy cập và người thuê có thể tìm theo từ khóa,
CN03
           tin                     lọc theo khu vực, khoảng giá, diện tích và tiện nghi.
```


## Trang in 28 — PDF trang 29

```text
                                 Người thuê đã đăng nhập có thể lưu tin và xem lại
                                 danh sách đã lưu.

                                 Người thuê có thể nhắn tin với chủ trọ và gửi đề nghị
          Trao đổi và hẹn
CN04                             xem phòng. Chủ trọ có thể phản hồi đề nghị. Hai bên
          xem phòng
                                 tra cứu được thời gian và trạng thái của lịch hẹn.

                                 Người thuê có thể tạo hồ sơ ở ghép, khai báo thói quen
                                 và thiết lập yêu cầu sinh hoạt. Hệ thống đối chiếu các
CN05      Tìm bạn ở ghép
                                 tiêu chí để hiển thị gợi ý. Người thuê có thể gửi và
                                 phản hồi lời mời kết nối.

                                 Chủ trọ có thể lập và gửi hợp đồng cho người thuê xác
          Quản lý hợp đồng       nhận, ghi nhận việc vào ở và theo dõi danh sách người
CN06
          và người ở             ở theo hợp đồng. Người thuê có thể xem nội dung và
                                 trạng thái hợp đồng của mình.

                                 Chủ trọ có thể thiết lập phí dịch vụ, lập và phát hành
          Quản lý dịch vụ và     hóa đơn theo kỳ, sau đó ghi nhận khoản tiền đã thu.
CN07
          hóa đơn                Người thuê có thể tra cứu các khoản phí, hạn thanh
                                 toán và trạng thái hóa đơn.

                                 Quản trị viên có thể xem xét hồ sơ xác minh, phê duyệt
          Quản trị và kiểm
CN08                             hoặc từ chối tin đăng, xử lý báo cáo vi phạm và cập
          duyệt
                                 nhật trạng thái tài khoản theo quyền được cấp.

                               Bảng 2. Yêu cầu chức năng
2.1.3. Yêu cầu phi chức năng

Mã        Nhóm yêu cầu       Yêu cầu

                             Các thao tác yêu cầu đăng nhập phải được xác thực tại máy
          Bảo mật và
PCN01                        chủ. Hệ thống phải kiểm tra quyền truy cập theo vai trò và
          quyền riêng tư
                             theo từng bản ghi, đặc biệt đối với hồ sơ xác minh, tin
```


## Trang in 29 — PDF trang 30

```text
                             nhắn, hợp đồng và hóa đơn. Dữ liệu truyền qua mạng trong
                             môi trường triển khai phải được bảo vệ bằng HTTPS.



                             Dữ liệu giữa nhà, phòng, hợp đồng, người ở và hóa đơn
                             phải nhất quán. Các thao tác cập nhật nhiều bản ghi liên
          Tính toàn vẹn
PCN02                        quan phải được thực hiện trong cùng một giao dịch khi cần.
          dữ liệu
                             Ví dụ, nếu lưu một khoản phí thất bại, hệ thống phải hoàn
                             tác thao tác lập hóa đơn tương ứng.

                             Các danh sách có thể tăng theo số lượng người dùng, như
                             tin đăng, lịch xem và hóa đơn, cần hỗ trợ phân trang. Việc
PCN03     Hiệu năng
                             tìm kiếm và lọc dữ liệu được thực hiện ở máy chủ để mỗi
                             yêu cầu chỉ trả về phần kết quả cần hiển thị.

                             Giao diện phải hiển thị rõ trạng thái của tin đăng, lịch xem,
          Khả năng sử        hợp đồng và hóa đơn. Khi dữ liệu nhập chưa hợp lệ, biểu
PCN04
          dụng               mẫu cần thông báo trường cần chỉnh sửa để người dùng có
                             thể tiếp tục thao tác.

                             Website cần hiển thị phù hợp trên trình duyệt ở các kích
          Khả năng tương thước màn hình khác nhau. Website và ứng dụng mobile
PCN05
          thích              dùng chung API để người dùng có thể tra cứu dữ liệu
                             nghiệp vụ nhất quán trên cả hai giao diện.

                             Mã nguồn cần được tổ chức theo trách nhiệm của từng
                             thành phần để dễ sửa đổi và kiểm thử. Các dịch vụ được
          Khả năng bảo
PCN06                        triển khai bằng Docker Compose, với dữ liệu MySQL và
          trì và vận hành
                             tệp tải lên được lưu trên volume để duy trì dữ liệu khi tạo
                             lại container.

                            Bảng 3. Yêu cầu phi chức năng
2.2. Mô hình hóa chức năng hệ thống
2.2.1. Biểu đồ Use Case tổng quan của hệ thống
```


# 3. Use case tìm phòng và ở ghép (trang 30, 34, 41–43, 49–51)


## Trang in 30 — PDF trang 31

```text
                        Hình 1. UC tổng quan của hệ thống
2.2.2. Biểu đồ Use Case chi tiết của người thuê
2.2.2.1. UC Khám phá phòng trọ




                          Hình 2. UC khám phá phòng trọ
```


## Trang in 34 — PDF trang 35

```text
2.2.2.8. UC Tra cứu hóa đơn




                              Hình 9. UC tra cứu hóa đơn
2.2.2.9. UC Tìm và kết nối bạn ở ghép




                       Hình 10. UC Tìm và kết nối bạn ở ghép
2.2.3. Biểu đồ Use Case chi tiết của chủ trọ
```


## Trang in 41 — PDF trang 42

```text
                kiểm tra và thử lại. Việc chuyển màn hình chỉ diễn ra khi máy chủ trả
                kết quả thành công.
                5. Nếu email hoặc số điện thoại đã được sử dụng, hệ thống từ chối dữ
                liệu trùng. Màn hình Đăng ký hiển thị lỗi và người dùng có thể nhập
                thông tin khác hoặc chuyển sang Đăng nhập.
                6. Người đã có tài khoản có thể thực hiện trực tiếp thao tác đăng nhập.
                Email hoặc số điện thoại là thông tin đã đăng ký tài khoản trước đó.
                7. Nếu sai thông tin đăng nhập hoặc tài khoản bị khóa, hệ thống báo
                lỗi tại biểu mẫu và từ chối mở phiên.

                  Bảng 4. Kịch bản đăng ký tài khoản và đăng nhập
2.2.5.2. Tìm kiếm và xem chi tiết phòng trọ

 Tên            Tìm kiếm và xem chi tiết phòng trọ

 Tác nhân       Người dùng chưa đăng nhập
                Người thuê

 Tiền điều      Web truy cập được danh sách tin.
 kiện           Tin xuất hiện trong kết quả phải đủ điều kiện công khai và phòng còn
                khả dụng.

 Hậu điều       Người dùng xem được tập kết quả theo bộ lọc và mở đúng tin công
 kiện           khai được chọn.
                Hệ thống giữ điều kiện tìm kiếm khi chuyển trang trong Khám phá.

 Kịch bản       1. Người dùng mở Trọday và chọn Khám phá.
 chính          2. Hệ thống hiển thị ô tìm theo khu vực, tên hoặc mã phòng, danh sách
                Khu vực và Ngân sách, nút Tìm phòng, nút Bộ lọc và khu vực kết quả.
                3. Người dùng nhập từ khóa, chọn bộ lọc. Người dùng nhấn Tìm
                phòng.
                4. Hệ thống hiển thị danh sách tin đăng phù hợp. Mỗi thẻ tin hiển thị
                ảnh nếu có, tiêu đề, tình trạng phòng, diện tích, sức chứa, mã phòng,
```


## Trang in 42 — PDF trang 43

```text
                 một số tiện ích và giá thuê theo tháng, kèm phân trang và sắp xếp.
                 5. Người dùng nhấn tiêu đề hoặc ảnh của tin “Phòng P203 có ban
                 công”.
                 6. Hệ thống hiển thị chi tiết tin đăng với các trường tiêu đề, ảnh, địa
                 chỉ, giá thuê, tiền cọc, diện tích, sức chứa, tiện ích, chủ trọ và đánh
                 giá hiện đang có.
                 7. Nếu đã đăng nhập, người dùng có thể chọn Lưu tin, Nhắn tin với
                 chủ trọ, Đề nghị lịch xem từ chi tiết tin hoặc Chia sẻ tin

 Ngoại lệ        4. Nếu không có tin phù hợp, hệ thống hiện “Chưa tìm thấy căn phòng
                 phù hợp”. Người dùng có thể chọn Xóa bộ lọc và tìm lại.
                 7. Nếu người dùng chưa đăng nhập chọn thao tác cần phiên đăng nhập,
                 hệ thống mở màn hình Đăng nhập để người dùng xác thực tài khoản.

                 Bảng 5. Kịch bản tìm kiếm và xem chi tiết phòng trọ
2.2.5.3. Tạo tin đăng và xét duyệt tin cho thuê

 Tên             Tạo tin đăng và xét duyệt tin cho thuê

 Tác nhân        Chủ trọ, Quản trị viên

 Tiền điều       Chủ trọ và quản trị viên có tài khoản đúng vai trò. Phòng P203 đã
 kiện            được tạo trong nhà thuộc chủ trọ. Để tin được duyệt, quyền cho thuê
                 của nhà phải còn hiệu lực.

 Hậu điều        Tin mới được lưu và xét duyệt theo đúng phòng. Nếu được duyệt, tin
 kiện            có thể xuất hiện trong Khám phá.

 Kịch bản        1. Chủ trọ đăng nhập, mở Tin đăng.
 chính           2. Hệ thống hiện danh sách với tiêu đề, nhà/phòng, ngày tạo, giá thuê,
                 trạng thái và các thao tác tùy trạng thái. Các bộ lọc gồm trạng thái,
                 Nhà trọ, Phòng, Ngày tạo từ và Ngày tạo đến.
                 3. Chủ trọ chủ trọ chọn một nhà
                 4. Hệ thống giới hạn lựa chọn Phòng vào các phòng của nhà đó.
```


## Trang in 43 — PDF trang 44

```text
               5. Chủ trọ nhấn Tạo tin đăng.
               6. Hệ thống hiển thị biểu mẫu tạo tin gồm: Danh sách phòng, Tiêu đề,
               Nội dung, Tiện ích và Ảnh phòng (tối đa 12 ảnh). Hộp thoại có nút
               Hủy và Lưu thay đổi.
               7. Chủ trọ chọn 1 phòng từ danh sách. Chủ trọ nhập tiêu đề, mô tả
               phòng, chọn ảnh phòng và nhập tiện ích, giá thuê và sức chứa.
               8. Chủ trọ nhấn Lưu thay đổi.
               9. Hệ thống tạo tin với trạng thái Chờ duyệt.
               10. Quản trị viên đăng nhập, mở Duyệt tin, chọn Chờ duyệt.
               11. Hệ thống hiển thị danh sách tin chờ, mỗi tin hiện tiêu đề,
               nhà/phòng, giá thuê, trạng thái và các nút Xem tin, Duyệt, Từ chối.
               12. Quản trị viên chọn Xem tin để đối chiếu tiêu đề, mô tả, ảnh và
               thông tin phòng. Sau khi kiểm tra, quản trị viên quay về danh sách,
               nhấn Duyệt ở dòng tương ứng.
               13. Hệ thống mở hộp thoại Duyệt tin đăng.
               14. Quản trị viên nhấn Xác nhận.
               15. Hệ thống chuyển tin sang Đã duyệt, ghi người duyệt, thời điểm và
               nhật ký quyết định. Tin rời danh sách Chờ duyệt và có thể tra trong
               nhóm Đã duyệt.

Ngoại lệ       8. Nếu tiêu đề hoặc nội dung bị bỏ trống, hoặc ảnh sai định dạng hay
               vượt giới hạn, hệ thống báo lỗi. Chủ trọ sửa các trường hoặc chọn lại
               ảnh trước khi gửi.
               9. Nếu phòng đã có 3 tin chờ duyệt, hệ thống từ chối thêm tin chờ.
               Chủ trọ có thể đợi xử lý các tin hiện có rồi gửi lại.
               12. Nếu tin cần sửa, quản trị viên nhấn Từ chối, nhập Lý do / ghi chú
               và nhấn Xác nhận. Hệ thống ghi lý do, đổi tin sang Từ chối và gửi
               thông báo cho chủ trọ. Chủ trọ có thể sửa tin và gửi duyệt lại.
               12. Nếu quyền cho thuê của nhà chưa có hiệu lực, hệ thống từ chối
               duyệt và giữ tin chưa được công khai.

              Bảng 6. Kịch bản tạo tin đăng và xét duyệt tin cho thuê
```


## Trang in 49 — PDF trang 50

```text
               12. Hệ thống khi áp dụng thành công, hệ thống cập nhật ngày kết thúc
               thành 31/10/2027, đặt phiên bản gia hạn làm bản hiện hành và chuyển
               yêu cầu sang “Đã áp dụng”.

 Ngoại lệ      6. Hệ thống từ chối yêu cầu trùng hoặc ngày không hợp lệ. Với yêu
               cầu gia hạn, ngày kết thúc mới phải sau ngày kết thúc cũ và từ ngày
               hiệu lực trở đi. Nếu đang chờ duyệt, chủ trọ có thể chọn “Từ chối” và
               nhập lý do.
               9. Người thuê có hai ngày kể từ lúc chủ trọ gửi phương án để xác nhận.
               Người gửi có thể rút yêu cầu khi còn chờ duyệt, chờ xác nhận hoặc
               chờ áp dụng.

                Bảng 9. Kịch bản điều chỉnh hợp đồng đang hiệu lực
2.2.5.7. Mời người ở ghép vào phòng hiện tại

 Tên           Mời người ở ghép vào phòng hiện tại

 Tác nhân      Người thuê (đại diện hợp đồng hiện tại), người thuê (người được mời
               vào phòng hiện tại), chủ trọ

 Tiền điều     Người gửi là đại diện của hợp đồng HD-P203-2026 đang hiệu lực.
 kiện          Người được mời có tài khoản Người thuê đang hoạt động và chưa có
               lượt ở xung đột hoặc yêu cầu đang mở cho cùng hợp đồng.

 Hậu điều      Khi chủ trọ xác nhận người được mời đã đến trong thời hạn chỗ, hệ
 kiện          thống tạo lượt ở và cập nhật hợp đồng hiện tại. Yêu cầu chuyển sang
               “Đã vào ở”.

 Kịch bản      1. Người thuê đại diện mở “Hợp đồng” từ thanh điều hướng trên giao
 chính         diện, kiểm tra thẻ phòng hiện tại và chọn “Mời người ở ghép vào
               phòng”. Người thuê đại diện có thể mở cùng thao tác từ trang hợp
               đồng, chọn chi tiết hợp đồng, chọn “Mời người ở ghép vào phòng”
               2. Hệ thống mở biểu mẫu mời thêm người ở ghép, hiện mã phòng và
               số hợp đồng. Biểu mẫu có email hoặc số điện thoại đăng nhập của
```


## Trang in 50 — PDF trang 51

```text
            người được mời, ngày dự kiến vào ở, lời nhắn và nút “Đồng ý và gửi
            lời mời”. Nếu có kết nối đã chấp nhận, giao diện có thêm danh sách
            “Bạn đã kết nối”.
            3. Người thuê nhập email đăng nhập của người được mời, ví dụ
            tenant01@troday.example, chọn ngày dự kiến 12/12/2026 và nhập
            “Mời bạn vào ở phòng P203”. Người thuê đại diện để trống danh sách
            kết nối rồi chọn “Đồng ý và gửi lời mời”.
            4. Hệ thống kiểm tra tài khoản Người thuê đang hoạt động theo email
            đã nhập, kiểm tra quyền đại diện, hợp đồng, ngày vào ở và yêu cầu
            trùng. Hệ thống ghi đồng ý của người thuê đại diện, gửi thông báo cho
            người được mời nếu kênh trong ứng dụng được bật và hiện trạng thái
            chờ người được mời.
            5. Người được mời đăng nhập bằng tài khoản đã nhận lời mời, mở
            “Hợp đồng” hoặc “Ở ghép” trên.
            6. Hệ thống hiển thị mục yêu cầu và lời mời vào ở, mỗi yêu cầu hiển
            thị tên người được mời, phòng / hợp đồng, ngày dự kiến, lời nhắn,
            trạng thái và nút “Đồng ý vào ở”, “Từ chối lời mời”
            7. Người được mời đối chiếu mã phòng P203, số hợp đồng và ngày
            12/12/2026, rồi chọn Đồng ý vào ở.
            8. Hệ thống ghi đồng ý của đúng tài khoản và chuyển yêu cầu sang
            “Chờ chủ trọ duyệt”.
            9. Chủ trọ mở “Hợp đồng” hoặc “Người ở”, tìm mục duyệt yêu cầu
            thêm người ở ghép.
            10. Hệ thống hiển thị dòng yêu cầu, gồm tên người được mời, phòng,
            số hợp đồng, ngày dự kiến vào ở, trạng thái và nút duyệt yêu cầu.
            11. Chủ trọ chọn “Duyệt yêu cầu”, xem thông tin nhắc về đồng thuận
            và sức chứa, rồi nhấn Duyệt yêu cầu trong hộp thoại.
            12. Hệ thống kiểm tra lại hai đồng thuận, hợp đồng, người đại diện
            hiện tại và số chỗ còn lại. Khi hợp lệ, hệ thống giữ một chỗ trong 48
            giờ tính từ lúc duyệt, cập nhật “Đã duyệt · Giữ chỗ” và hiện thao tác
```


## Trang in 51 — PDF trang 52

```text
               “Xác nhận đã vào ở” ở phía chủ trọ.
               13. Đến ngày dự kiến, khi người được mời thực tế đã đến và giữ chỗ
               còn hạn, chủ trọ chọn “Xác nhận đã vào ở”. Chủ trọ nhấn “Xác nhận”
               ở hộp thoại hỏi xác nhận lại.
               14. Hệ thống tạo lượt ở thực tế cho người được mời, đính kèm đúng
               hợp đồng, cập nhật danh sách người ở của phòng được yêu cầu và hiển
               thị trạng thái “Đã vào ở”.

 Ngoại lệ      7. Nếu ngày dự kiến ngoài thời hạn hợp đồng, người được mời đã có
               lượt ở hoặc đã có yêu cầu còn mở, hệ thống từ chối gửi và hiển thị lý
               do.
               9. Trong lúc chờ người được mời hoặc chờ chủ trọ duyệt, người được
               mời có thể chọn “Từ chối lời mời” và người thuê đại diện có thể chọn
               “Rút yêu cầu”. Hệ thống chuyển yêu cầu sang “Đã hủy”.
               11. Chủ trọ có thể chọn “Từ chối”, nhập lý do và xác nhận. Hệ thống
               lưu lý do và chuyển yêu cầu sang “Đã từ chối”. Nếu phòng đã hết chỗ,
               hợp đồng không còn hiệu lực hoặc đại diện đã thay đổi, hệ thống từ
               chối duyệt.
               14. Hệ thống từ chối xác nhận nếu chưa đến ngày dự kiến, chỗ giữ đã
               hết hạn hoặc người được mời đã có lượt ở khác. Chủ trọ có thể chọn
               “Hủy giữ chỗ” và nhập lý do. Khi hủy hoặc hết hạn, chỗ được giải
               phóng và người được mời chưa được thêm vào danh sách đang ở.

               Bảng 10. Kịch bản mời người ở ghép vào phòng hiện tại
2.2.5.8. Lập, phát hành và xác nhận đã thu hóa đơn

 Tên           Lập, phát hành và xác nhận đã thu hóa đơn

 Tác nhân      Chủ trọ, Người thuê

 Tiền điều     Phòng được lập hóa đơn phải có hợp đồng đang hiệu lực, có người
 kiện          thuê hiện đang ở. Hợp đồng chưa có hóa đơn chưa bị hủy trong kỳ thu
               đã chọn.
```


# 4. Sơ đồ nghiệp vụ liên quan (trang 55–58, 62–63)


## Trang in 55 — PDF trang 56

```text
           Bảng 14. Biểu đồ hoạt động chức năng tạo và gửi duyệt tin đăng
2.3.1.4. Module tìm kiếm và lưu tin
●      Tìm kiếm phòng trọ theo tiêu chí:
```


## Trang in 56 — PDF trang 57

```text
        Bảng 15. Biểu đồ hoạt động chức năng tìm kiếm phòng trọ theo tiêu chí
2.3.1.5. Module quản lý lịch xem phòng
●      Gửi đề nghị và phản hồi lịch xem phòng:




    Bảng 16. Biểu đồ hoạt động chức năng gửi đề nghị và phản hồi lịch xem phòng
```


## Trang in 57 — PDF trang 58

```text
2.3.1.6. Module tìm kiếm và gợi ý bạn ở ghép
●      Gợi ý bạn ở ghép theo tiêu chí phù hợp:




          Bảng 17. Biểu đồ hoạt động chức năng gợi ý bạn ghép theo tiêu chí
●      Gửi và phản hồi lời mời kết nối:
```


## Trang in 58 — PDF trang 59

```text
        Bảng 18. Biểu đồ hoạt động chức năng gửi và phản hồi lời mời ở ghép
2.3.1.7. Module thống kê và báo cáo
●      Chủ trọ xem thống kê:
```


## Trang in 62 — PDF trang 63

```text
                  Bảng 22. Biểu đồ tuần tự tạo và gửi duyệt tin đăng
2.3.2.4. Module tìm kiếm và lưu tin
●      Tìm kiếm phòng trọ theo tiêu chí
```


## Trang in 63 — PDF trang 64

```text
               Bảng 23. Biểu đồ tuần tự tìm tiếm phòng trọ theo tiêu chí
2.3.2.5. Module quản lý lịch xem phòng
●      Gửi đề nghị và phản hồi lịch xem phòng
```


# 5. Cơ sở dữ liệu và kiến trúc (trang 65–72)


## Trang in 65 — PDF trang 66

```text
             Bảng 24. Biểu đồ tuần tự gửi đề nghị và phản hồi lịch xem phòng
2.3.2.6. Module thống kê và báo cáo
●         Chủ trọ xem thống kê




                    Bảng 25. Biểu đồ tuần tự xem thống kê của chủ trọ
2.4 Thiết kế cơ sở dữ liệu
2.4.1. Thông tin các bảng trong CSDL

Nhóm dữ liệu Các bảng                                  Thông tin lưu trữ

                                                       Thông tin đăng nhập, trạng thái
Tài khoản và
                  users, tenants, landlords, admins    tài khoản và các vai trò người
vai trò
                                                       thuê, chủ trọ, quản trị viên.

                                                       Hồ sơ cá nhân, phiên đăng
Hồ sơ và xác      personal_profiles, auth_sessions,
                                                       nhập và mã xác minh có thời
thực tài khoản verification_tokens
                                                       hạn.
```


## Trang in 66 — PDF trang 67

```text
                                                           Hồ sơ xét duyệt vai trò chủ trọ
Xác minh danh landlord_verifications,
                                                           và xác minh danh tính người
tính              tenant_identity_verifications
                                                           thuê.
                                                           Thông tin nhà trọ, địa chỉ, vị trí,
Nhà và phòng
                  rental_houses, rooms                     diện tích, giá thuê, sức chứa và
trọ
                                                           trạng thái phòng.

                                                           Hồ sơ chứng minh quyền cho
Quyền cho         rental_house_verifications,
                                                           thuê từng nhà, thời hạn hiệu lực
thuê nhà          house_verification_documents
                                                           và tài liệu minh chứng.

                                                           Danh mục dịch vụ, cấu hình
Dịch vụ cho       rental_services, house_services,
                                                           dịch vụ theo nhà và thiết lập áp
thuê              room_services
                                                           dụng cho từng phòng.

                                                           Nội dung tin, ảnh, tiện ích,
                  posts, post_images, post_amenities,
Tin đăng                                                   trạng thái kiểm duyệt và danh
                  favorite_posts
                                                           sách tin được người dùng lưu.

                                                           Đề nghị xem phòng, phản hồi
Lịch xem          room_viewing_proposals,
                                                           của chủ trọ, lịch hẹn và kết quả
phòng             room_viewing_requests
                                                           xem phòng.
                  contract_templates, contracts,           Mẫu hợp đồng, thông tin hợp
Hợp đồng          contract_revisions,                      đồng, các phiên bản nội dung
                  contract_change_requests                 và yêu cầu thay đổi.
                  room_tenants,                            Thành viên theo hợp đồng, yêu
Quản lý cư trú occupant_join_requests,                     cầu thêm người và lịch sử thay
                  contract_representative_history          đổi người đại diện.

                                                           Nhu cầu ở ghép, danh mục tiêu
                  roommate_profiles, lifestyle_criteria,
Kết nối ở ghép                                             chí, đặc điểm sinh hoạt, mong
                  profile_lifestyles, roommate_requests
                                                           muốn và lời mời kết nối.
```


## Trang in 67 — PDF trang 68

```text
                                                   Kỳ thu tiền, người thanh toán,
Hóa đơn        invoices, invoice_items             trạng thái hóa đơn và các khoản
                                                   thu chi tiết.

               conversations,                      Hội thoại, thành viên tham gia,
Hội thoại và
               conversation_participants,          tin nhắn, trạng thái đọc và
thông báo
               chat_messages, notifications        thông báo của người dùng.

                                                   Đánh giá từ người đã cư trú,
Đánh giá và
               reviews, reports, moderation_actions báo cáo vi phạm và nhật ký xử
quản trị
                                                   lý của quản trị viên.
                                                   Chủ sở hữu, đường dẫn lưu trữ,
                                                   loại tệp, kích thước, mục đích,
Tệp đính kèm files                                 mã SHA-256 và trạng thái tệp.
                                                   Nội dung tệp được lưu riêng tại
                                                   kho tệp.
                      Bảng 26. Thông tin các bảng trong CSDL
```


## Trang in 68 — PDF trang 69

```text
2.4.2. Sơ đồ thực thể liên kết (ERD)
```


## Trang in 69 — PDF trang 70

```text
2.5. Thiết kế kiến trúc hệ thống
2.5.1. Kiến trúc tổng thể
      Website và ứng dụng di động tiếp nhận thao tác, kiểm tra sơ bộ dữ liệu nhập và
hiển thị kết quả. Backend xác thực tài khoản, kiểm tra quyền và điều phối nghiệp vụ.
Dữ liệu được lưu tập trung trong MySQL; hình ảnh, tài liệu được lưu tại kho tệp do
backend quản lý.
      Backend gồm các nhóm tài khoản, nhà và phòng trọ, tin đăng, lịch xem phòng,
hợp đồng, cư trú, hóa đơn, ở ghép và quản trị trong cùng một ứng dụng Spring Boot.
Các nhóm dùng chung cơ sở dữ liệu và phối hợp xử lý nghiệp vụ.




        Bảng 27. Sơ đồ kiến trúc theo cấu hình triển khai HTTPS của Trọday
2.5.2. Kiến trúc Frontend và Backend
a) Frontend web và ứng dụng di động
      Website sử dụng React và Vite. Mã nguồn được chia thành các trang nghiệp vụ,
thành phần giao diện dùng chung, quản lý trạng thái và lớp gọi API. Các trang gồm
khám phá phòng trọ, quản lý cho thuê, hợp đồng, hóa đơn, trao đổi ở ghép và quản trị.
Bố cục, biểu mẫu và hộp thoại được tái sử dụng giữa các trang.
      React Context và các hook quản lý phiên đăng nhập, vai trò, màn hình hiện tại và
dữ liệu đã tải. Lớp gọi API bổ sung access token, gửi yêu cầu và xử lý lỗi. Sau thao tác
```


## Trang in 70 — PDF trang 71

```text
cập nhật, giao diện tải lại dữ liệu để phản ánh kết quả từ backend. Website còn tiếp nhận
sự kiện SSE và tải nền định kỳ để cập nhật tin nhắn, thông báo.
       Ứng dụng di động được viết bằng React Native, Expo và TypeScript; sử dụng
React Navigation để chuyển màn hình. Các chức năng được tổ chức theo nhóm màn
hình, biểu mẫu và thao tác nghiệp vụ. Mobile tái sử dụng định nghĩa kiểu dữ liệu, danh
mục endpoint, kiểm tra đầu vào và bộ gọi API trong shared/api. Website có lớp thích
nghi API riêng cho các màn hình hiện có.
b) Backend và truy cập dữ liệu
       Backend Java/Spring Boot cung cấp API với tiền tố /api/v1. Mã nguồn được tổ
chức theo các thành phần sau:

 Thành phần                     Trách nhiệm

 Controller                     Tiếp nhận yêu cầu và gọi service tương ứng.

                                Kiểm tra quyền, điều kiện nghiệp vụ và điều phối xử
 Service
                                lý.

 Repository / Entity            Truy cập và ánh xạ dữ liệu giữa Java với MySQL.

 DTO / chuyển đổi phản hồi Định dạng dữ liệu trao đổi và phản hồi API.

 Thành phần hỗ trợ              Xử lý lỗi, phiên bản, yêu cầu lặp, tệp và sự kiện.

                        Bảng 28. Các thành phần của mã nguồn
       Spring Data JPA hỗ trợ thao tác với các thực thể; JdbcTemplate phục vụ truy vấn
trực tiếp, phân trang, khóa dữ liệu và gọi thủ tục lưu trữ. Một số quy trình như lập hợp
đồng, xác nhận vào ở và thay đổi sức chứa được phối hợp xử lý tại MySQL. Vì vậy, quy
tắc nghiệp vụ nằm ở cả lớp service và các ràng buộc, trigger, thủ tục trong cơ sở dữ liệu.
       Quyền truy cập được kiểm tra theo phiên đăng nhập và quan hệ với tài nguyên.
Chủ trọ thao tác trên nhà thuộc quyền quản lý; thành viên xem hợp đồng liên quan;
người đại diện thực hiện các bước xác nhận được quy định. Backend kiểm tra quyền khi
tiếp nhận thao tác.
2.5.3. Luồng tương tác và trao đổi dữ liệu giữa các thành phần
a) Luồng xử lý yêu cầu chung
```


## Trang in 71 — PDF trang 72

```text
       Frontend gửi yêu cầu HTTP đến API và trao đổi dữ liệu nghiệp vụ dưới dạng
JSON. Với chức năng cần đăng nhập, access token được đính kèm trong header
Authorization. Backend kiểm tra token, thời hạn phiên, trạng thái thu hồi và trạng thái
tài khoản, sau đó kiểm tra quyền đối với tài nguyên được yêu cầu.
       Service đọc hoặc cập nhật dữ liệu thông qua repository, truy vấn SQL hoặc thủ
tục lưu trữ. Backend chuẩn hóa phản hồi và trả về frontend, kèm mã yêu cầu, thời điểm
xử lý và phân trang khi có. Nếu xảy ra lỗi, mã trạng thái HTTP và nội dung lỗi giúp giao
diện thông báo kết quả cho người dùng.
b) Luồng tìm phòng và kết nối ở ghép
       Khi tìm phòng, frontend chuyển từ khóa và bộ lọc thành tham số truy vấn.
Backend chỉ trả các tin đã được duyệt, còn khả dụng, gắn với phòng đang sẵn sàng cho
thuê và nhà có quyền cho thuê còn hiệu lực. Nếu có tọa độ, hệ thống tính khoảng cách
để lọc theo bán kính hoặc sắp xếp. Kết quả được phân trang trước khi hiển thị.
       Đối với ở ghép, frontend gửi hồ sơ và tiêu chí để backend kiểm tra, lưu trữ. Khi
người dùng yêu cầu gợi ý, module đọc hồ sơ, lọc điều kiện bắt buộc, chấm điểm và trả
danh sách. Từ kết quả này, người dùng gửi lời mời kết nối. Backend kiểm tra hồ sơ hai
bên, ngăn tự gửi lời mời và kiểm tra kết nối đang mở. Sau khi người nhận chấp thuận,
hai bên có thể trao đổi trong hội thoại gắn với lời mời.
c) Luồng xem phòng, hợp đồng và cư trú
       Từ tin đăng, người thuê mở hội thoại với chủ trọ và gửi đề nghị xem phòng.
Backend kiểm tra thành viên hội thoại và điều kiện lịch xem; chủ trọ phản hồi để hình
thành lịch hẹn. Kết quả xem phòng và quyết định thuê được ghi nhận làm cơ sở cho các
bước tiếp theo.
       Khi lập hợp đồng, backend kiểm tra lịch xem, quyền cho thuê, trạng thái phòng
và dữ liệu liên quan. Hợp đồng được quản lý cùng các bản nội dung để lưu lại thay đổi.
Người đại diện phía người thuê xác nhận đúng phiên bản đang được gửi; yêu cầu xác
nhận bản cũ bị từ chối nếu phiên bản đã thay đổi.
       Xác nhận hợp đồng và xác nhận thực tế vào ở là hai thao tác riêng. Dữ liệu cư trú
được cập nhật qua quy trình tiếp nhận. Việc thêm thành viên, chuyển người đại diện, lập
hóa đơn và kết thúc cư trú dựa trên quyền thao tác, trạng thái hợp đồng và thông tin
thành viên.
```


## Trang in 72 — PDF trang 73

```text
d) Luồng tin nhắn và thông báo
       Khi gửi tin nhắn, backend kiểm tra thành viên hội thoại, nội dung và khóa nhận
diện tin nhắn từ phía khách. Tin nhắn được lưu vào MySQL trước khi phát sự kiện đến
người nhận. Với các thao tác nằm trong giao dịch do Spring quản lý, RealtimeHub gửi
sự kiện sau khi giao dịch hoàn tất thành công.
       Website kết nối SSE tại /api/v1/events qua reverse proxy trong cấu hình triển
khai. Khi nhận sự kiện tin nhắn hoặc thông báo, website tải lại dữ liệu liên quan.
Website còn tải nền định kỳ để đối chiếu dữ liệu, bao gồm thông báo do các quy trình
MySQL tạo ra. Mobile hiện chủ yếu lấy dữ liệu qua API yêu cầu – phản.
2.6. Thiết kế chức năng gợi ý thông minh
       Chức năng gợi ý thông minh được thiết kế nhằm hỗ trợ người thuê tìm phòng và
lựa chọn bạn ở ghép phù hợp với nhu cầu và sở thích cá nhân cũng như điều kiện tài .
Hệ thống được thiết kế 2 chính năng gợi ý chính:
   -   Gợi ý phòng trọ: Sử dụng phương pháp Vector Embedding kết hợp Cosine
       Similarity để biểu diễn thông tin phòng trọ và nhu cầu tìm kiếm của người thuê
       dưới dạng vector, sau đó tính toán mức độ tương đồng và xếp hạng các phòng trọ
       phù hợp.
   -   Gợi ý bạn ở ghép: Sử dụng thuật toán Logistic Regression để phân tích đặc điểm,
       nhu cầu và thói quen sinh hoạt của người thuê, từ đó dự đoán xác suất tương thích
       giữa hai người và đề xuất những người có khả năng phù hợp cao.
Hai chức năng được thiết kế xử lý độc lập nhưng cùng một mục tiêu chung là nâng cao
trải nghiệm tìm kiếm phòng trọ và kết nối bạn ở ghép của người dùng.
2.6.1. Thiết kế chức năng gợi ý phòng trọ dựa trên Vector Embedding và Cosine
Similarity
a) Xác định dữ liệu đầu vào
       Chức năng sử dụng hai nhóm dữ liệu: thông tin phòng trọ và nhu cầu người thuê.
Thông tin phòng được tổng hợp từ các bảng posts, rooms, rental_houses và
post_amenities, bao gồm tiêu đề, nội dung mô tả, địa chỉ, diện tích, giá thuê và tiện ích.
Nhu cầu người thuê được lấy từ biểu mẫu tìm kiếm hoặc biểu mẫu yêu cầu gợi ý.

Nhóm dữ liệu       Nguồn             Vai trò
```


# 6. Cài đặt, kiểm thử và kết luận (trang 83–99)


## Trang in 83 — PDF trang 84

```text
               CHƯƠNG 3: CÀI ĐẶT CHƯƠNG TRÌNH
3.1. Công cụ hỗ trợ
3.1.1. Một số công cụ sử dụng
3.1.1.1. Visual Studio Code
      Visual Studio Code hỗ trợ xây dựng giao diện website React và ứng dụng di động
React Native/Expo của Trọday. Công cụ phục vụ việc phát triển các màn hình tìm phòng,
xem tin đăng, nhắn tin, đặt lịch xem phòng, theo dõi hợp đồng và hóa đơn, đồng thời hỗ
trợ kết nối giao diện với API của backend.
3.1.1.2. Docker Desktop và Docker Compose
      Docker Desktop và Docker Compose hỗ trợ đóng gói, chạy website, backend và
MySQL theo cấu hình thống nhất. Các công cụ này giúp triển khai môi trường kiểm tra
toàn bộ quy trình từ đăng nhập, đăng tin, xem phòng đến lập hợp đồng và quản lý hóa
đơn, đồng thời duy trì dữ liệu thông qua các volume riêng.
3.1.1.3. MySQL (Quản lý cơ sở dữ liệu)
      MySQL được sử dụng để lưu trữ dữ liệu tài khoản, nhà trọ, phòng, tin đăng, hợp
đồng, cư trú và hóa đơn. Bên cạnh việc truy vấn dữ liệu, MySQL còn hỗ trợ kiểm tra
các điều kiện nghiệp vụ thông qua khóa ngoại, ràng buộc, trigger và thủ tục lưu trữ.
3.1.1.4. Postman (Kiểm tra API)
      Postman hỗ trợ gửi yêu cầu và kiểm tra phản hồi từ backend thông qua bộ
collection của dự án. Công cụ phục vụ kiểm tra các API đăng nhập, quản lý tin đăng,
lịch xem phòng, hợp đồng và hóa đơn, đồng thời hỗ trợ đối chiếu cách xử lý những
trường hợp dữ liệu không hợp lệ hoặc không đủ quyền truy cập.
3.1.1.5. Git (Quản lý mã nguồn)
      Git hỗ trợ quản lý phiên bản và phối hợp phát triển mã nguồn website, ứng dụng
di động và backend. Công cụ giúp theo dõi thay đổi trong từng chức năng nghiệp vụ,
tích hợp mã nguồn giữa các thành viên và khôi phục phiên bản trước khi cần xử lý lỗi.
3.1.2. Thư viện hỗ trợ
3.1.2.1. Thư viện hỗ trợ Backend
   ● Spring Boot và Spring Web: Hỗ trợ xây dựng máy chủ và cung cấp API cho
      website, ứng dụng di động. Các thành phần này phục vụ tiếp nhận yêu cầu đăng
      nhập, tìm phòng, quản lý tin đăng, lịch xem phòng, hợp đồng và hóa đơn.
```


## Trang in 84 — PDF trang 85

```text
   ● Spring Data JPA và Hibernate: Hỗ trợ ánh xạ các đối tượng Java với bảng dữ
      liệu và thực hiện truy vấn. Trong Trọday, các thư viện này phục vụ đọc, ghi thông
      tin tài khoản, nhà trọ, phòng, hồ sơ ở ghép và các dữ liệu nghiệp vụ liên quan.
   ● Spring JDBC: Cung cấp JdbcTemplate để thực hiện truy vấn SQL, phân trang,
      khóa dữ liệu và gọi thủ tục lưu trữ. Thành phần này hỗ trợ các quy trình như lập
      hợp đồng, xác nhận vào ở và thay đổi sức chứa phòng.
   ● Spring Validation: Cung cấp cơ chế khai báo và kiểm tra ràng buộc dữ liệu đầu
      vào. Thư viện hỗ trợ kiểm tra các trường thông tin trong yêu cầu trước khi xử lý;
      hệ thống đồng thời thực hiện các kiểm tra nghiệp vụ riêng tại service.
   ● MySQL Connector/J: Cung cấp trình điều khiển kết nối backend Java với
      MySQL, phục vụ truy vấn và cập nhật dữ liệu của hệ thống.
3.1.2.2. Thư viện hỗ trợ Frontend Web
   ● React và Reactdom: Hỗ trợ xây dựng và hiển thị giao diện website theo các
      thành phần có thể tái sử dụng. Trong Trọday, các thư viện này phục vụ các màn
      hình tìm phòng, quản lý cho thuê, hợp đồng, hóa đơn, ở ghép và quản trị.
   ● React Context và các hook: Là các cơ chế tích hợp trong React, hỗ trợ quản lý
      phiên đăng nhập, vai trò, dữ liệu và trạng thái xử lý. Chúng giúp giao diện cập
      nhật khi người dùng chuyển màn hình, gửi yêu cầu hoặc nhận kết quả từ backend.
3.1.2.3. Thư viện hỗ trợ Frontend Mobile
   ● React Native: Hỗ trợ xây dựng giao diện ứng dụng di động bằng các thành phần
      như danh sách, biểu mẫu và nút thao tác. Thư viện phục vụ triển khai các màn
      hình tìm phòng, trao đổi, lịch xem, hợp đồng, hóa đơn và hồ sơ ở ghép.
   ● React Navigation: Hỗ trợ điều hướng và truyền tham số giữa các màn hình.
      Trong Trọday, thư viện phục vụ chuyển từ danh sách sang chi tiết tin đăng, hợp
      đồng hoặc biểu mẫu thực hiện nghiệp vụ.
   ● Các thư viện Expo: expo-document-picker hỗ trợ chọn tệp; expo-file-system hỗ
      trợ đọc và xử lý tệp; expo-sharing hỗ trợ chia sẻ tài liệu. expo-crypto hỗ trợ tạo
      mã định danh cho các thao tác gửi yêu cầu.
   ● Thư viện giao diện bổ trợ: @expo/vector-icons cung cấp biểu tượng; expo-font
      hỗ trợ nạp phông chữ; react-native-safe-area-context hỗ trợ bố trí nội dung phù
```


## Trang in 85 — PDF trang 86

```text
      hợp với vùng hiển thị của thiết bị. Các thư viện này giúp giao diện di động thống
      nhất và dễ sử dụng.
3.2. Kết quả cài đặt hệ thống
3.2.1. Chức năng dành cho người thuê trọ
a, Giao diện website
      Trọday tổ chức các chức năng của người thuê theo quá trình tìm phòng, trao
đổi với chủ trọ, xem phòng và theo dõi việc thuê. Khách có thể tìm kiếm và xem
tin công khai. Sau khi đăng ký và đăng nhập, người thuê có thể lưu tin, nhắn tin,
gửi đề nghị xem phòng và truy cập dữ liệu của mình. Các mục Khám phá, Đã lưu,
Tin nhắn, Lịch xem, Hợp đồng, Hóa đơn, Ở ghép và Tài khoản được bố trí trên
thanh điều hướng của giao diện Web.




                   Hình 21. Giao diện website dành cho người thuê trọ
```


## Trang in 86 — PDF trang 87

```text
b, Giao diện mobile




              Hình 22. Giao diện trang chủ trên mobile cho người thuê
3.2.2. Chức năng dành cho chủ trọ
a, Giao diện website




                    Hình 23. Giao diện website dành cho chủ trọ
```


## Trang in 87 — PDF trang 88

```text
b, Giao diện mobile




                       Hình 24. Giao diện mobile dành cho chủ trọ
3.2.3. Chức năng dành cho quản trị viên
a, Giao diện website




                   Hình 25. Giao diện website dành cho quản trị viên
```


## Trang in 88 — PDF trang 89

```text
b, Giao diện mobile




                   Hình 26. Giao diện mobile dành cho quản trị viên
3.3. Kiểm thử hệ thống
3.3.1. Phương pháp và phạm vi kiểm thử
      Kiểm thử hệ thống Trọday được thực hiện nhằm đánh giá mức độ đáp ứng
các yêu cầu chức năng đã xác định trong giai đoạn phân tích và thiết kế, đồng thời
kiểm tra tính chính xác của quá trình xử lý nghiệp vụ, tính toàn vẹn dữ liệu, khả
năng kiểm soát quyền truy cập và sự ổn định của hệ thống.
a. Phương pháp kiểm thử
      Quá trình kiểm thử kết hợp các phương pháp và kỹ thuật sau:
   ● Kiểm thử hộp đen (Black-box Testing): Đánh giá chức năng dựa trên dữ
      liệu đầu vào và kết quả đầu ra mà không phụ thuộc vào cấu trúc mã nguồn.
```


## Trang in 89 — PDF trang 90

```text
        Các kỹ thuật được sử dụng bao gồm phân lớp tương đương, phân tích giá
        trị biên, bảng quyết định và kiểm thử chuyển trạng thái.
     ● Kiểm thử hệ thống (System Testing): Đánh giá các luồng nghiệp vụ từ góc
        độ người sử dụng, đối chiếu kết quả thực tế với yêu cầu đã được đặc tả
        trong các Use Case.
b. Phạm vi kiểm thử
       Phạm vi kiểm thử tập trung vào các chức năng dành cho quản trị viên và các chức
năng dùng chung của hệ thống Troday. Nội dung kiểm thử bao gồm đăng ký, đăng nhập,
quản lý phiên, cập nhật hồ sơ và kiểm soát quyền truy cập; xác minh danh tính, hồ sơ
chủ trọ và quyền cho thuê nhà; tra cứu, khóa và mở khóa tài khoản. Các chức năng quản
trị được xem xét gồm xét duyệt bài đăng, quản lý đánh giá, xử lý phản ánh, quản lý mẫu
hợp đồng, danh mục dịch vụ và tiêu chí ở ghép. Ngoài ra, phạm vi kiểm thử còn bao
gồm tin nhắn, thông báo, tải lên và truy cập tệp tin, thống kê tổng quan và tra cứu nhật
ký quản trị.
       Bên cạnh các yêu cầu chức năng, kiểm thử còn xem xét tính bảo mật, tính toàn
vẹn dữ liệu, độ tin cậy, khả năng sử dụng và hiệu năng ở mức cơ bản. Các trường hợp
kiểm thử được xây dựng dựa trên đặc tả Use Case, bao gồm cả kịch bản hợp lệ và không
hợp lệ. Kết quả được đánh giá bằng cách đối chiếu kết quả thực tế với kết quả mong đợi
để xác định mức độ đáp ứng yêu cầu của hệ thống.
3.3.2. Kiểm thử các chức năng chính
a. Kiểm thử tài khoản, xác thực và hồ sơ cá nhân
Mã Nội dung và dữ
                             Các bước thực hiện            Kết quả mong đợi
ca    liệu kiểm thử
                             1. Mở chức năng đăng ký.
      Đăng ký với thông                                    Tạo tài khoản, hồ sơ và vai trò
TC-                          2. Nhập thông tin hợp lệ và
      tin hợp lệ, email và                                 người thuê đúng liên kết; mật
CN-                          gửi yêu cầu.
      số điện thoại chưa                                   khẩu không được lưu dưới dạng
01                           3. Kiểm tra dữ liệu được
      tồn tại.                                             văn bản thuần.
                             tạo.
```


## Trang in 90 — PDF trang 91

```text
      Đăng ký thiếu họ      1. Chuẩn bị từng bộ dữ liệu
TC- tên, thiếu thông tin không hợp lệ.
                                                          Từ chối yêu cầu; không tạo tài
CN- liên hệ hoặc sử         2. Gửi yêu cầu đăng ký.
                                                          khoản hoặc hồ sơ một phần.
02    dụng thông tin liên 3. Kiểm tra phản hồi và dữ
      hệ đã tồn tại.        liệu.
                            1. Chuẩn bị thông tin đăng
TC- Kiểm tra mật khẩu ký hợp lệ.
                                                          Mật khẩu 9 ký tự bị từ chối; 10
CN- đăng ký dài 9, 10       2. Thử lần lượt ba độ dài
                                                          và 11 ký tự được chấp nhận.
03    và 11 ký tự.          mật khẩu.
                            3. Đối chiếu kết quả.

      Đăng nhập đúng        1. Chuẩn bị từng tài khoản Chỉ tài khoản đang hoạt động
TC-
      thông tin, sai mật    và thông tin tương ứng.       với thông tin đúng được cấp
CN-
      khẩu hoặc bằng tài 2. Gửi yêu cầu đăng nhập. phiên; các trường hợp còn lại bị
04
      khoản đã khóa.        3. Kiểm tra phiên được cấp. từ chối.

                            1. Đăng nhập và lưu mã xác
                            thực.
TC- Sử dụng phiên sau                                     Trả mã 401; không cung cấp dữ
                            2. Đăng xuất hoặc chuẩn bị
CN- khi đăng xuất hoặc                                    liệu riêng tư; giao diện yêu cầu
                            phiên hết hạn.
05    hết hạn.                                            đăng nhập lại.
                            3. Dùng mã đó gọi API
                            riêng tư.
                            1. Yêu cầu mã khôi phục.
      Khôi phục mật                                       Chỉ mã hợp lệ được chấp nhận;
TC-                         2. Thử từng trường hợp xác
      khẩu bằng mã hợp                                    mật khẩu mới sử dụng được;
CN-                         minh.
      lệ, sai, hết hạn                                    mật khẩu và các phiên cũ mất
06                          3. Đặt lại mật khẩu và kiểm
      hoặc đã sử dụng.                                    hiệu lực.
                            tra các phiên cũ.

                            1. Cập nhật thông tin cá Thông tin hợp lệ được lưu; yêu
TC- Cập nhật hồ sơ hợp
                            nhân hợp lệ.                  cầu chứa trường không được
CN- lệ và gửi thêm
                            2. Gửi yêu cầu có trường phép bị từ chối; không thay đổi
07    trường vai trò hoặc
                            ngoài danh sách cho phép. quyền hoặc hồ sơ người khác.
```


## Trang in 91 — PDF trang 92

```text
      mã người dùng         3. Đọc lại hồ sơ và quyền.
      khác.




         Bảng 36. Các trường hợp kiểm thị phân hệ tài khoản và hồ sơ cá nhân
b. Nhà, phòng và quyền cho thuê
      Nội dung và
Mã
      dữ liệu kiểm       Các bước thực hiện                     Kết quả mong đợi
ca
      thử

      Tạo nhà với
TC-                      1. Đăng nhập bằng tài khoản chủ trọ. Dữ liệu hợp lệ được lưu
      thông tin đầy
CN-                      2. Tạo nhà với từng bộ dữ liệu.        đúng chủ sở hữu; dữ liệu
      đủ; thiếu tên
08                       3. Kiểm tra danh sách nhà.             bị thiếu hoặc bị từ chối.
      hoặc địa chỉ.

      Thêm phòng có                                             Phòng đầu tiên được tạo;
TC-                      1. Chọn nhà thuộc quyền quản lý.
      mã mới và mã                                              yêu cầu trùng mã bị từ
CN-                      2. Thêm phòng có mã mới.
      đã tồn tại trong                                          chối, không phát sinh
09                       3. Thêm tiếp phòng trùng mã.
      cùng nhà.                                                 phòng trùng.

                         1. Đăng nhập bằng chủ trọ A.
TC- Chủ trọ sửa nhà                                             Máy chủ từ chối yêu cầu;
                         2. Gửi yêu cầu sửa đối tượng của chủ
CN- hoặc phòng của                                              dữ liệu của chủ trọ B
                         trọ B.
10    người khác.                                               không thay đổi.
                         3. Kiểm tra dữ liệu đối tượng.
      Xét duyệt
      quyền cho thuê
                                                                Chỉ hồ sơ đủ điều kiện
TC- với chứng cứ         1. Chuẩn bị từng bộ hồ sơ.
                                                                được duyệt; không cấp
CN- đầy đủ, thiếu        2. Gửi hồ sơ và thực hiện xét duyệt.
                                                                quyền từ chứng cứ thiếu
11    hoặc không         3. Kiểm tra quyền được cấp.
                                                                hoặc không hợp lệ.
      thuộc người
      gửi.
```


## Trang in 92 — PDF trang 93

```text
                                                               Quyền chuyển sang trạng
                        1. Quản trị viên chọn quyền hợp lệ.
TC- Thu hồi quyền                                              thái thu hồi; tin mất điều
                        2. Nhập lý do và thu hồi.
CN- cho thuê đang                                              kiện công khai; hợp đồng
                        3. Kiểm tra tin đăng, hợp đồng và cư
12      có hiệu lực.                                           và dữ liệu cư trú được bảo
                        trú.
                                                               toàn.
  Bảng 37. Các trường hợp kiểm thử phân hệ quản lý nhà, phòng và quyền cho thuê
c. Tin đăng, tìm kiếm và gợi ý phòng
Mã Nội dung và dữ
                           Các bước thực hiện                Kết quả mong đợi
ca    liệu kiểm thử
                           1. Chủ trọ chọn phòng được
TC-                                                          Tin được lưu đúng phòng,
      Tạo tin hợp lệ và    phép đăng.
CN-                                                          đúng chủ trọ và chuyển sang
      gửi xét duyệt.       2. Nhập nội dung và lưu tin.
13                                                           trạng thái chờ duyệt.
                           3. Gửi xét duyệt.

                           1. Mở từng tin đang chờ duyệt.
TC- Phê duyệt tin; từ      2. Thực hiện quyết định tương Quyết định hợp lệ được lưu
CN- chối có lý do và       ứng.                              đầy đủ; từ chối thiếu lý do
14    thiếu lý do.         3. Kiểm tra trạng thái và nhật bắt buộc bị chặn.
                           ký.

                           1. Mở tin và lưu phiên bản hiện
TC- Duyệt tin bằng         tại.
                                                             Trả lỗi xung đột; không phê
CN- phiên bản nội dung 2. Chủ trọ cập nhật nội dung.
                                                             duyệt nội dung đã thay đổi.
15    cũ.                  3. Gửi quyết định bằng phiên
                           bản cũ.

      Tìm phòng theo
                           1. Chuẩn bị dữ liệu tại và ngoài Kết quả đáp ứng điều kiện;
TC- khu vực, khoảng
                           giới hạn lọc.                     giá trị tại biên được xử lý
CN- giá, sức chứa và
                           2. Thực hiện tìm kiếm.            đúng; không có kết quả thì
16    trường hợp không
                           3. Đối chiếu danh sách trả về. hiển thị danh sách rỗng.
      có kết quả.
```


## Trang in 93 — PDF trang 94

```text
      Kiểm tra tin bị ẩn, 1. Chuẩn bị tin ở từng trạng
TC- chưa duyệt hoặc        thái.                             Tin không đủ điều kiện
CN- mất điều kiện công 2. Tìm kiếm và xem gợi ý không xuất hiện trong kết
17    khai trong tìm       phòng.                            quả công khai.
      kiếm và gợi ý.       3. Kiểm tra các tin xuất hiện.

      Bảng 38. Các trường hợp kiểm thử phân hệ tin đăng, tìm kiếm và gợi ý phòng
d. Ở ghép và lịch xem phòng
Mã Nội dung và dữ
                           Các bước thực hiện                Kết quả mong đợi
ca    liệu kiểm thử

      Lưu hồ sơ ở ghép 1. Nhập hồ sơ, tiêu chí hợp lệ
TC-                                                          Dữ liệu hợp lệ được lưu; dữ
      với tiêu chí đúng và lưu.
CN-                                                          liệu sai bị từ chối, không làm
      kiểu và sai kiểu dữ 2. Gửi lại với giá trị sai kiểu.
18                                                           thay đổi thông tin đã lưu.
      liệu.                3. Đọc lại hồ sơ.

                           1. Chuẩn bị hồ sơ phù hợp và Kết quả tuân thủ điều kiện
TC- Gợi ý người ở ghép
                           không phù hợp.                    bắt buộc; không gợi ý chính
CN- theo điều kiện bắt
                           2. Mở danh sách gợi ý.            hồ sơ của người đang sử
19    buộc.
                           3. Đối chiếu điều kiện lọc.       dụng.

                           1. Chọn một người dùng khác
TC- Gửi lời mời cho và gửi lời mời.                          Lời mời hợp lệ được tạo; yêu
CN- người khác và cho 2. Thử gửi đến chính tài khoản cầu gửi cho chính mình bị từ
20    chính mình.          hiện tại.                         chối.
                           3. Kiểm tra dữ liệu.

      Phản hồi lời mời
                           1. Chuẩn bị lời mời đang chờ. Chỉ người nhận được phản
TC- bằng đúng người
                           2. Thử chấp nhận hoặc từ chối hồi khi lời mời còn chờ; sai
CN- nhận, người ngoài
                           bằng từng tài khoản.              quyền hoặc sai trạng thái bị
21    và khi lời mời đã
                           3. Phản hồi lại lời mời đã xử lý. từ chối.
      xử lý.
```


## Trang in 94 — PDF trang 95

```text
                                                             Tạo lịch đúng phòng, đúng
TC- Đề nghị lịch xem 1. Người thuê gửi đề nghị.
                                                             thời điểm và các bên; đề
CN- hợp lệ và được chủ 2. Chủ trọ chấp nhận.
                                                             nghị được cập nhật trạng
22    trọ chấp nhận.        3. Hai bên kiểm tra lịch xem.
                                                             thái tương ứng.

                            1. Gửi đề nghị có thời lượng
      Thời lượng xem                                         Từ chối thời lượng không
TC-                         ngoài tập cho phép.
      không hợp lệ; hủy                                      hợp lệ; ghi nhận hủy đúng
CN-                         2. Hủy một lịch đủ điều kiện.
      lịch và cập nhật                                       điều kiện; chặn thao tác sai
23                          3. Thử cập nhật lịch đã kết
      lịch đã kết thúc.                                      trạng thái.
                            thúc.

               Bảng 39. Các trường hợp kiểm thử ở ghép và lịch xem phòng
3.3.3. Kiểm thử tích hợp và xử lý ngoại lệ
        Tình huống kiểm
Mã ca                        Cách thực hiện               Kết quả mong đợi
        thử
                             Đăng nhập lần lượt bằng Yêu cầu đến máy chủ thực tế;
        Liên thông giao
TC-                          ba vai trò; đọc hồ sơ qua danh tính và vai trò chính xác;
        diện – máy chủ –
IT-01                        API và đối chiếu dữ liệu các phiên thử được thu hồi sau
        cơ sở dữ liệu.
                             lưu trữ.                     kiểm tra.
        Tin đăng thay đổi Cập nhật tin sang phiên
                                                          Quyết định cũ bị từ chối; không
TC-     sau khi quản trị     bản mới rồi gửi quyết
                                                          phê duyệt nội dung chưa được
IT-03 viên mở nội dung định dựa trên phiên bản
                                                          đối chiếu.
        xét duyệt.           cũ.
                             Gửi đồng thời hai quyết
        Hai quản trị viên                                 Chỉ có một quyết định hợp lệ;
TC-                          định phê duyệt và từ chối;
        xử lý cùng một hồ                                 yêu cầu còn lại bị xung đột; dữ
IT-04                        kiểm tra hồ sơ, vai trò và
        sơ.                                               liệu liên quan nhất quán.
                             nhật ký.
                                                          Các thay đổi thuộc cùng giao
        Phát sinh lỗi khi    Chèn lỗi có kiểm soát tại
TC-                                                       dịch được hoàn tác; không trả
        ghi nhật ký quản     bước ghi nhật ký; đọc lại
IT-06                                                     kết quả thành công thiếu nhật ký
        trị.                 dữ liệu sau yêu cầu.
                                                          bắt buộc.
```


## Trang in 95 — PDF trang 96

```text
                            Gửi đồng thời và gửi lại Không thực hiện lại giao dịch đã
        Gửi lặp yêu cầu
TC-                         yêu cầu với cùng khóa hoàn tất; trường hợp chưa xác
        khi phản hồi bị
IT-07                       chống lặp; kiểm tra kết định kết quả được giữ để đối
        gián đoạn.
                            quả lưu trữ.                soát.
                                                        Không tạo liên kết đến tệp
        Kho tệp hoặc cơ     Mô phỏng lỗi ghi nội
TC-                                                     ACTIVE không hợp lệ; ghi
        sở dữ liệu gặp lỗi dung và lỗi cập nhật dữ
IT-08                                                   nhận dữ liệu hoặc tệp cần xử lý
        khi hoàn tất tải.   liệu trên môi trường thử.
                                                        bổ sung.
3.3.4. Tổng hợp kết quả kiểm thử
        Nội dung kiểm thử hệ thống được xây dựng dựa trên các yêu cầu nghiệp vụ, tập
trung vào tính đúng đắn của chức năng, quyền truy cập và tính toàn vẹn dữ liệu. Bộ ca
kiểm thử bao gồm các tình huống hợp lệ, không hợp lệ và chuyển trạng thái nhằm đánh
giá cách hệ thống xử lý trong những điều kiện khác nhau. Các kịch bản tích hợp bổ sung
việc kiểm tra sự phối hợp giữa các thành phần, xử lý đồng thời và ứng phó với sự cố.
Việc thực thi và đối chiếu kết quả với yêu cầu mong đợi là cơ sở để xác định sai lệch,
khắc phục hạn chế và đánh giá mức độ đáp ứng của hệ thống trước khi đưa vào sử dụng.
3.4. Kết luận chương 3
        Chương 3 trình bày quá trình cài đặt và triển khai hệ thống dựa trên cơ sở phân
tích và thiết kế đã thực hiện ở chương 2. Trước tiên là các công cụ phát triển và các thư
viện hỗ trợ được sử dụng để xây dựng giao diện, xử lý nghiệp vụ, xử lý, lưu trữ dữ liệu
và triển khai các chức năng của hệ thống.
        Tiếp theo, chương 3 đã trình bày kết quả cài đặt các chức năng chính theo từng
nhóm đối tượng sử dụng. Các chức năng được xây dựng nhằm hỗ trợ người thuê tìm
kiếm phòng trọ, quản lý thông tin cá nhân, hợp đồng, hóa đơn và tìm kiếm bạn ở ghép;
hỗ trợ chủ trọ quản lý nhà trọ, phòng trọ, dịch vụ, hợp đồng, cư trú và các hoạt động liên
quan; đồng thời cung cấp cho quản trị viên các công cụ quản lý người dùng, tin đăng,
khiếu nại và giám sát hoạt động của hệ thống.
        Ngoài ra, hệ thống đã được tiến hành kiểm thử thông qua việc xác định phương
pháp, phạm vi kiểm thử và thực hiện kiểm thử các chức năng chính, kiểm thử tích hợp
cũng như xử lý các trường hợp ngoại lệ. Kết quả kiểm thử được tổng hợp nhằm đánh
```


## Trang in 96 — PDF trang 97

```text
giá khả năng hoạt động của các chức năng, mức độ đáp ứng yêu cầu đã đề ra và phát
hiện những vấn đề cần tiếp tục hoàn thiện.
       Như vậy, chương 3 đã trình bày quá trình cài đặt, triển khai hệ thống từ việc lựa
chọn công nghệ, cài đặt các chức năng nghiệp vụ, xây dựng và tích hợp các mô hình gợi
ý thông minh đến kiểm thử và đánh giá kết quả hoạt động. Chương 3 là cơ sở để đánh
giá mức độ hoàn thành các mục tiêu của đồ án, đồng thời làm căn cứ xác định những
hạn chế còn tồn tại và đề xuất hướng phát triển hệ thống trong thời gian tới.
```


## Trang in 97 — PDF trang 98

```text
                                   PHẦN KẾT LUẬN
1. Tóm tắt các nội dung đã thực hiện
       Trong quá trình thực hiện đề tài “Xây dựng hệ thống quản lý thuê trọ và tìm kiếm
bạn ở ghép tích hợp gợi ý phòng trọ và ghép trọ”, nhóm đã tiến hành nghiên cứu thực
trạng, đặc tả yêu cầu, phân tích, thiết kế và xây dựng hệ thống nhằm hỗ trợ tối ưu quy
trình thuê trọ từ tìm kiếm, quản lý thuê và kết nối những người có nhu cầu ở ghép.
       Đầu tiên, đề tài nghiên cứu tổng quan về bài toán, xác định mục tiêu, phạm vi
thực hiện cũng như các vấn đề đặt ra và phương hướng giải quyết. Đồng thời, nhóm đã
tìm hiểu và lựa chọn các công nghệ phù hợp để xây dựng hệ thống, bao gồm công nghệ
để phát triển giao diện website, mobile, backend, cơ sở dữ liệu và công cụ phục vụ quá
trình phát triển, triển khai.
       Tiếp theo, nhóm đã tiến hành phân tích và thiết kế hệ thống thông qua việc xác
định các tác nhân sử dụng hệ thống, phân tích và đặc tả yêu cầu, các biểu đồ mô tả chức
năng và quy trình xử lý nghiệp vụ. Bên cạnh đó, nhóm còn xác định các bảng dữ liệu và
biểu đồ thực thể liên kết (ERD) cùng với kiến trúc tổng thể và cơ chế trao đổi dữ liệu
làm cơ sở cho quá trình cài đặt.
       Trên cơ sở thiết kế đã đề ra, nhóm thực hiện cài đặt các chức năng hoàn chỉnh
cho cả 3 đối tượng: chủ trọ, người thuê và quản trị viên với giao diện website và mobile.
Cuối cùng, nhóm tiến hành quy trình kiểm thử toàn bộ hệ thống thông qua các trường
hợp kiểm thử chức năng, kiểm thử tích hợp và xử lý các trường hợp ngoại lệ nhằm đánh
giá khả năng hoạt động có đáp ứng các yêu cầu đã đặt ra cũng như nghiệp vụ đã phân
tích, thiết kế hay không.
2. Những điểm đạt được và hạn chế của hệ thống
   • Những điểm đạt được
   -   Hệ thống đáp ứng các nghiệp vụ chính từ tìm phòng, đặt lịch xem đến quản lý
       hợp đồng và hóa đơn.
   -   Chất lượng gợi ý phòng và gợi ý ở ghép cần đánh giá thêm trên dữ liệu thực tế.
   -   Phạm vi kiểm thử trên thiết bị di động thực tế và khi có nhiều người dùng đồng
       thời còn hạn chế.
   • Hạn chế của hệ thống
```


## Trang in 98 — PDF trang 99

```text
3. Hướng phát triển trong tương lai
Để nâng cao tính ứng dụng và độ hoàn thiện của hệ thống, có thể phát triển theo các
hướng sau:
   -   Thu thập phản hồi người dùng để đánh giá và cải thiện thuật toán gợi ý.
   -   Hoàn thiện ứng dụng di động và mở rộng kiểm thử trên thiết bị thực tế.
   -   Kiểm thử tải, tối ưu truy vấn dữ liệu và hoàn thiện quy trình sao lưu khi vận hành.
```


## Trang in 99 — PDF trang 100

```text
TÀI LIỆU THAM KHẢO
I. Sách/Giáo trình
[1] Giáo trình công nghệ phần mềm PTIT – PGS.TS Nguyễn Mạnh Hùng
II. Website
[1] W3schools: https://www.w3schools.com/nodejs/
```
