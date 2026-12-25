# Trọday
#BE
cd BE
java -jar .\target\troday-api-0.0.1-SNAPSHOT.jar

#Web
npm.cmd --prefix FE_Web ci
npm.cmd --prefix FE_Web run dev
#Mobile


Spring Boot/MySQL backend, web React/Vite và mobile Expo/React Native. Nhánh chính: `main`.

## Chạy local bằng Docker

Mở Docker Desktop ở chế độ Linux containers. Từ thư mục gốc repository:

```powershell
Copy-Item .env.example .env
docker compose config --quiet
docker compose up --build -d --wait --wait-timeout 300
docker compose ps
```

Chỉ sao chép `.env.example` nếu chưa có `.env`; giữ nguyên cấu hình cá nhân hiện có. Web: `http://localhost:5173`; API: `http://localhost:8081/api/v1`. Stack local dùng `compose.yaml`, project mặc định `troday-dev`, DB `troday`, volume riêng cho DB và upload. SQL/demo account chỉ được tạo ở volume mới. Đây là môi trường demo local.

```powershell
docker compose logs --tail 100 db api web
docker compose down
```

`down` giữ dữ liệu; không xóa volume khi cập nhật. Xem [môi trường dùng chung](docs/ENVIRONMENT.md) để đổi port, LAN IP và cấu hình IDE.

## Chạy BE/web trực tiếp

Cần JDK 17+, Maven và Node.js 22.13+. Node 24 được gợi ý trong `.nvmrc`. Tạo `BE/.env` từ `BE/.env.example`, nhập schema vào MySQL mới theo [BE/README.md](BE/README.md), rồi chạy trong `BE`:

```powershell
mvn spring-boot:run
```

Trong terminal khác tại gốc repository:

```powershell
npm.cmd --prefix FE_Web ci
npm.cmd --prefix FE_Web run dev
```

Web dùng API proxy mặc định tới `127.0.0.1:8081`. Xem [FE_Web/README.md](FE_Web/README.md).

### Chat và thông báo

Web và Mobile dùng chung [ChatSocket](shared/api/chatSocket.ts). Kết nối STOMP qua `/api/v1/ws`, truyền Bearer token trong khung CONNECT và đăng ký kênh riêng `/user/queue/chat`. Client gửi các lệnh `send`, `read`, `watch`, `unwatch`, `typing` đến `/app/chat`. Backend xác định tài khoản từ phiên đăng nhập và kiểm tra quyền trong hội thoại.

Tin nhắn và mốc đã xem được lưu trong MySQL. Trạng thái trực tuyến và đang nhập chỉ tồn tại khi kết nối. Khi mất WebSocket hoặc chờ xác nhận quá 5 giây, ứng dụng thử REST với cùng `clientMessageKey`. Lỗi nghiệp vụ được trả về trực tiếp. Lịch sử và đồng bộ sau khi kết nối lại dùng REST.

Kênh SSE `GET /api/v1/events` chuyển thông báo đến chuông, bao gồm `NEW_MESSAGE` khi người nhận bật thông báo. Nội dung chat đi qua WebSocket. Thông báo được ghi trực tiếp bằng SQL vẫn cần đồng bộ qua API.

Simple Broker chạy trong một tiến trình Spring Boot. Cần hỗ trợ WebSocket Upgrade tại proxy. Không cần migration hoặc container mới. Để kiểm thử hai tài khoản với MySQL demo cục bộ tách biệt, đặt `TRODAY_TEST_API` trỏ đến `http://127.0.0.1:<port>/api/v1`, đặt `TRODAY_ALLOW_TEST_WRITES=1` và chạy `node --experimental-strip-types FE_Web/tests/chat-live.mts`.

## Mobile

```powershell
npm.cmd run setup
npm.cmd run mobile:web
```

`npm run mobile` dùng địa chỉ LAN cho điện thoại; `mobile:android` dùng Android Emulator. Launcher hỗ trợ cấu hình URL qua biến môi trường, `FE_Mobile/.env` và `.env` gốc. API URL gồm `/api/v1`. Mobile tái sử dụng adapter trong `shared/api`; adapter hỗ trợ phân trang BE hiện tại và dữ liệu từ server cũ.

## Kiểm tra

```powershell
npm.cmd run test:env
npm.cmd --prefix FE_Web run build
npm.cmd --prefix FE_Web run test:shared
npm.cmd --prefix FE_Web test
npm.cmd --prefix FE_Mobile run typecheck
npm.cmd --prefix FE_Mobile test
```

Kiểm tra browser cần Chrome. Xem [các thay đổi BE/FE](docs/BE_FE_2026-11-17.md) và [ghi chú gộp hai nhánh](docs/MERGE_2026-11-19.md).

## Deploy BE, web và APK Android

### Chia sẻ app từ máy Windows bằng Nginx và QR

Chạy backend và MySQL hiện tại trước, API mặc định ở `http://127.0.0.1:8081/api/v1`. Cần Node.js theo phiên bản dự án, thư viện `FE_Mobile` đã cài và tài khoản ngrok đã thiết lập bằng `ngrok config add-authtoken` theo [hướng dẫn chính thức](https://ngrok.com/download/windows).

Từ thư mục gốc repository:

```powershell
npm run share
```

Lệnh này build bản mobile dành cho trình duyệt, chạy Nginx riêng trên `127.0.0.1:8088`, mở tunnel HTTPS ngrok và xuất QR. Người nhận dùng camera điện thoại quét QR để mở app, không cần Expo Go và không cần cùng Wi-Fi. App tự gọi `/api/v1` trên cùng địa chỉ công khai, không dùng `localhost` của điện thoại.

- Link công khai: `.cache/share/public-url.txt`.
- Ảnh QR: `.cache/share/troday-qr.png` và `.cache/share/troday-qr.svg`.
- Trang hiển thị QR trên máy tính: `.cache/share/share.html`.
- Kiểm tra bằng Chrome headless đã cài: `npm run share:check`.
- Dừng chia sẻ: `npm run share:stop`.
- Nếu backend dùng cổng khác: `npm run share -- -ApiPort 18081`.

Giữ máy tính, backend và MySQL hoạt động trong lúc chia sẻ. Chạy lại `npm run share` khi cần build bản mới; QR được tạo lại theo địa chỉ tunnel trả về. Ngrok có thể hiện trang xác nhận **Visit Site** khi truy cập lần đầu.

Các công cụ được tải từ Nginx/ngrok chính thức và lưu trong `.cache/share`; ngrok được kiểm tra chữ ký số. Nginx Windows chạy trong thư mục TEMP riêng theo repository để hỗ trợ đường dẫn dự án có dấu. Chỉ bản web đã export được phục vụ; mã nguồn, `.env` và MySQL không được Nginx public. API giữ streaming/SSE và upload qua cùng gateway. Bản tự host dùng `EXPO_PUBLIC_API_BASE_URL=/api/v1`; native Android/iOS tiếp tục dùng URL API tuyệt đối.

### Máy chủ riêng và APK

Để tự động triển khai sau khi merge PR vào `main`, xem [CI/CD với GitHub Actions và VPS](deploy/CI-CD.md). Nhánh `dev` chỉ chạy kiểm thử.

Xem [triển khai Docker trên VPS Ubuntu](deploy/VPS.md) hoặc [hướng dẫn Oracle và APK Android](deploy/README.md). Stack HTTPS nằm trong `compose.production.yaml`, đọc `deploy/.env`, được chạy qua `deploy/dc.sh`. File `compose.yaml` dành cho local.

```bash
python3 deploy/configure.py --domain YOUR-NAME.duckdns.org
sudo bash deploy/dc.sh build
sudo bash deploy/dc.sh up -d --wait --wait-timeout 900
```

Hai stack có cấu hình và volume riêng. Không nạp tài khoản demo lên môi trường công khai. Không commit `.env`, access token, private key, dữ liệu cá nhân hoặc output kiểm tra.
