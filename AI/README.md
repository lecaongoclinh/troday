# Dịch vụ gợi ý TroDay

`room_recommendation/` tạo embedding của tin phòng và nhu cầu tìm phòng. `roommate_recommendation/` huấn luyện và chạy Logistic Regression trên đặc trưng cặp hồ sơ. `service.py` phục vụ hai chức năng qua HTTP nội bộ. Spring Boot lọc ứng viên, chuẩn hóa văn bản hoặc tạo đặc trưng, rồi xếp hạng và trả kết quả cho ứng dụng.

## Chạy tại máy phát triển

Từ thư mục gốc repo, dùng Python 3.12 có pip. Lần đầu chạy cần tải trọng số E5 từ Hugging Face. Sau khi tải đủ tệp mô hình, có thể dùng `HF_HUB_OFFLINE=1` để chạy từ cache.

```powershell
python -m pip install -r AI/requirements.txt
python -m uvicorn AI.service:app --host 127.0.0.1 --port 8083
```

Kiểm tra `GET http://127.0.0.1:8083/ready` để xác nhận E5 đã nạp; `/health` hiển thị phiên bản embedding và phiên bản mô hình ở ghép nếu có. Để Spring Boot gọi dịch vụ đang chạy cục bộ, đặt `AI_SERVICE_URL=http://127.0.0.1:8083` trong `BE/.env` trước khi khởi động backend.

### Chạy toàn bộ stack local bằng Docker Compose

Từ thư mục gốc repo, tạo `.env` theo `.env.example`. Muốn mở Expo trên điện thoại, đặt `LAN_IP` thành IPv4 của máy tính trong Wi-Fi hiện tại, ví dụ `LAN_IP=192.168.52.100`. Sau đó chạy stack đầy đủ:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose --profile mobile up --build db ai api web mobile
```

Lệnh này chạy foreground để giữ QR và menu Expo trong terminal. Mở Expo Go trên điện thoại cùng Wi-Fi rồi quét QR. Cần cho phép Windows Firewall nhận TCP 8081 (API) và 8082 (Metro) trên mạng Private; không dùng Guest Wi-Fi có client isolation. Bản mobile trong Docker chỉ là Metro dev server, chưa phải APK độc lập.

Compose giữ cache Hugging Face trong volume `ai-model-cache`. Lần đầu tải model có thể mất vài phút; BE khởi động độc lập và tự dùng nhánh dự phòng nếu AI chưa sẵn sàng. AI health endpoint là `http://127.0.0.1:8083/ready`. Dừng stack bằng `Ctrl+C` hoặc `docker compose --profile mobile down`; không thêm `-v` nếu muốn giữ CSDL và cache model.

Muốn chạy stack nền rồi mở log Expo riêng:

```powershell
docker compose --profile mobile up -d --build db ai api web mobile
docker compose logs -f mobile
```

Nếu chạy Spring Boot trực tiếp trên máy và AI bằng Docker Compose, đặt `AI_SERVICE_URL=http://127.0.0.1:8083` trong `BE/.env`. Nếu chạy cả BE trong Compose, service `api` đã được cấu hình gọi `http://ai:8083` qua mạng nội bộ. Service mobile chỉ bật khi dùng `--profile mobile` và đọc `LAN_IP` từ `.env` để QR/ứng dụng trỏ về máy host thay vì IP nội bộ Docker.

| Endpoint | Đầu vào | Kết quả |
| --- | --- | --- |
| `GET /health` | — | `embeddingVersion`, `roommateModelVersion`, `roommateFeatureVersion`. Các trường của mô hình chưa nạp có giá trị `null`. |
| `GET /ready` | — | HTTP 200 khi embedding E5 đã nạp; HTTP 503 nếu chưa sẵn sàng |
| `POST /embed` | `texts` chứa từ 1 đến 17 văn bản có tiền tố `query: ` hoặc `passage: ` | `modelVersion` và `vectors`, mỗi vector có 384 chiều và chuẩn L2 bằng 1 |
| `POST /roommates/score` | `featureVersion` là `roommate-pair-v2` và `features` chứa từ 1 đến 256 cặp, mỗi cặp có 11 đặc trưng | `modelVersion` và `scores` trong khoảng 0–1, giữ nguyên thứ tự đầu vào |

### Gợi ý ở ghép

1. Backend chỉ giữ các cặp có ít nhất một người đang tìm chỗ ở và đáp ứng yêu cầu về giới tính, nếp sinh hoạt của cả hai bên. Lượt cư trú đang hoạt động được ưu tiên so với trạng thái đã lưu. Khi một bên yêu cầu giới tính cụ thể, bên kia phải có giới tính phù hợp trong hồ sơ cá nhân. Sau bước lọc, hệ thống lấy trung bình cosine giữa vector mong muốn của mỗi người và vector hồ sơ của đối phương. Dịch vụ AI dùng multilingual E5. Backend có vector đặc trưng cục bộ dựa trên khu vực, ngân sách, thời điểm, chỗ ở và thói quen để vẫn dùng cosine khi E5 chưa sẵn sàng. Web và Mobile hiển thị từng hồ sơ với thao tác quẹt và hai nút đánh giá tương ứng.
2. Backend xếp hạng theo điểm kết hợp `hybridScore`. Khi bằng điểm, ưu tiên độ bao phủ trung bình cao hơn, sau đó đến cosine cao hơn và mã hồ sơ nhỏ hơn. Mục **Bạn quan tâm** cũng dùng thứ tự này và giữ tất cả hồ sơ đã thích còn hợp lệ.
3. Với gợi ý mới, backend chọn tối đa 100 ứng viên có điểm kết hợp cao nhất. Khi `/health` báo đã nạp mô hình Logistic Regression dùng `roommate-pair-v2`, backend gửi 11 đặc trưng của mỗi cặp tới `/roommates/score`. Nếu phiên bản mô hình thay đổi hoặc điểm dự đoán không hợp lệ, backend giữ thứ tự theo điểm kết hợp. Thứ tự và ý nghĩa 11 đặc trưng huấn luyện vẫn giữ nguyên.
4. Vuốt trái ghi phản hồi không phù hợp. Vuốt phải ghi phản hồi phù hợp, đưa hồ sơ vào mục **Bạn quan tâm** và gửi lời mời ở ghép trong cùng giao dịch. Hai bên đánh giá độc lập trên đúng phiên bản hồ sơ đã xem. Phản hồi từ thao tác vuốt được dùng để gán nhãn huấn luyện. Người nhận xử lý lời mời trong mục **Lời mời**.

API bổ sung tối đa hai lý do về sinh hoạt trong `explanations`. Backend chọn các tiêu chí được đáp ứng hoàn toàn, ưu tiên mức quan trọng cao nhất của người xem. Điểm và độ bao phủ riêng của chiều ngược lại chỉ dùng trong backend.

#### Điểm kết hợp

Backend dùng `ROOMMATE_LIFESTYLE_WEIGHT` trong khoảng 0–1, mặc định `0.30`. Gọi hệ số này là w và S là cosine hai chiều giới hạn trong [0, 1]. Riêng trường `similarity` vẫn giữ cosine gốc. Trong mỗi chiều, D là trung bình điểm đáp ứng theo trọng số 1–5 trên các tiêu chí có dữ liệu. F là phần tổng trọng số có thể đối chiếu, bằng 0 khi không có tiêu chí để so sánh.

```text
adjustedAB = F_AB × D_AB + (1 − F_AB) × S
adjustedBA = F_BA × D_BA + (1 − F_BA) × S
hybridScore = (1 − w) × S + w × (adjustedAB + adjustedBA) / 2
```

Với cấu hình mặc định, độ bao phủ đầy đủ cho tỷ trọng cosine và sinh hoạt lần lượt là 70% và 30%. Nếu độ bao phủ trung bình là 50%, hai tỷ trọng là 85% và 15%. Nếu cả hai chiều thiếu dữ liệu sinh hoạt thì `hybridScore = S`. Trường `score` bằng `hybridScore` khi `method` là `hybrid-cosine-lifestyle`, hoặc bằng xác suất dự đoán khi dùng `logistic-regression`.

Web và Mobile chỉ hiển thị hồ sơ cùng các thao tác ở ghép. Điểm cosine, xác suất dự đoán, mức đáp ứng, độ bao phủ và lý do gợi ý được giữ trong kết quả API để phục vụ kiểm tra. Khi đủ dữ liệu để đối chiếu ít nhất một tiêu chí, `lifestyleFit` là điểm đáp ứng có trọng số theo mong muốn của người xem và `viewerLifestyleCoverage` là tỷ lệ tổng trọng số có thể đối chiếu. Hai giá trị này thuộc khoảng 0–1. Trọng số 0 bỏ qua mong muốn khi tính điểm nhưng vẫn kiểm tra nếu tiêu chí là bắt buộc.

## Huấn luyện và nạp mô hình ở ghép

Xuất phản hồi bằng `roommate_recommendation/export_feedback.sql` với tài khoản MySQL có quyền đọc tương ứng. `-B -r -N` cho kết quả JSONL gồm một đối tượng trên mỗi dòng. Dùng đường dẫn `.cache` để giữ tệp phản hồi và mô hình cục bộ.

```powershell
New-Item -ItemType Directory -Force .cache | Out-Null
Get-Content AI/roommate_recommendation/export_feedback.sql -Raw |
  mysql -B -r -N -u YOUR_USER -p troday |
  Set-Content -Encoding utf8 .cache/roommate-feedback.jsonl

python -m AI.roommate_recommendation.train .cache/roommate-feedback.jsonl .cache/roommate-model.json
$env:AI_ROOMMATE_MODEL = (Resolve-Path .cache/roommate-model.json).Path
python -m uvicorn AI.service:app --host 127.0.0.1 --port 8083
```

Hai phản hồi phù hợp tạo nhãn 1. Một phản hồi không phù hợp tạo nhãn 0. Cặp chỉ có một phản hồi phù hợp tiếp tục chờ. Tệp xuất chỉ lấy các cặp đủ nhãn và đặc trưng v2, theo đúng phiên bản hồ sơ. Dữ liệu v1 vẫn có thể tra cứu trong bảng phản hồi.

Chương trình chia hồ sơ theo tỷ lệ 70/15/15, chỉ giữ các cặp thuộc cùng một tập và yêu cầu cả hai lớp ở mỗi tập. Chuẩn hóa học trên tập huấn luyện và được lưu cùng mô hình để tái sử dụng khi dự đoán. Huấn luyện dùng L2, thử `C` là `0.1`, `1`, `10` và so sánh trọng số lớp trên tập xác thực. Tập kiểm tra báo Average Precision, F1 và đối chứng cosine cục bộ. Đặt `AI_ROOMMATE_MODEL` trỏ đến tệp JSON trước khi khởi động dịch vụ.

Với Compose, đặt tệp đã huấn luyện tại `deploy/models/roommate-model.json` (thư mục này bị loại khỏi Git và gói deploy), rồi đặt `AI_ROOMMATE_MODEL=/models/custom/roommate-model.json` trong `.env` local hoặc `deploy/.env` trên VM. Tạo lại service AI để nạp phiên bản mới:

```powershell
docker compose up -d --force-recreate ai
```

Trên VM production, dùng `sudo bash deploy/dc.sh up -d --force-recreate ai`.
