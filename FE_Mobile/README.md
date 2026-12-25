# Trọday Mobile

Expo SDK 58 + React Native. API controller/service trong `../BE` là chuẩn; Mobile và Web dùng chung `../shared/api`.

Cần Node.js 22.13 trở lên; dùng Node 24 theo `.nvmrc` của repo. Giữ các phiên bản đã khóa trong package-lock. Expo Go/development build trên thiết bị cần tương thích SDK 58. Cách dựng BE + DB tự động: xem [README gốc](../README.md).

### Cài bản demo trên điện thoại khi máy tính đã tắt

Profile `demo` trong `eas.json` dùng API `https://troday.duckdns.org/api/v1` và kế thừa kiểu phân phối nội bộ của `preview`. Sau khi cài bản build, điện thoại chỉ cần Internet và VPS hoạt động. Dùng [Expo Build](https://docs.expo.dev/build/setup/) sẽ tải mã nguồn dự án lên Expo. Giữ thư mục `shared` ở cạnh `FE_Mobile`.

Trong PowerShell ở `FE_Mobile`, đăng nhập tài khoản Expo của nhóm. Chạy `init` để liên kết với dự án đúng nếu chưa có `extra.eas.projectId` trong `app.json`.

```powershell
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest init
```

**Android** — Tạo [APK cài trực tiếp](https://docs.expo.dev/build-reference/apk/) bằng lệnh sau. Nếu đây là lần phát hành đầu tiên và chưa có khóa ký, cho Expo tạo khóa. Giữ cùng khóa cho lần sau. Khi build xong, mở liên kết từ Expo trên Android và cài APK.

```powershell
npx.cmd eas-cli@latest build --platform android --profile demo
```

**iPhone** — Để [cài nội bộ qua Expo](https://docs.expo.dev/build/internal-distribution/), nhóm cần Apple Developer Program trả phí. Chạy lệnh đầu tiên, mở liên kết đăng ký thiết bị bằng Safari trên iPhone và hoàn thành đăng ký. Sau đó chạy lệnh thứ hai, chọn đúng thiết bị khi ký và mở liên kết cài đặt trên iPhone đó.

```powershell
npx.cmd eas-cli@latest device:create
npx.cmd eas-cli@latest build --platform ios --profile demo
```

Nếu cần demo ngay trên iPhone, mở [web Trọday](https://troday.duckdns.org) bằng Safari rồi chọn Chia sẻ → Thêm vào Màn hình chính → Mở dưới dạng ứng dụng web → Thêm. Cách này dùng giao diện của `FE_Web`. Xem [hướng dẫn của Apple](https://support.apple.com/vi-vn/guide/iphone/iphea86e5236/ios).

**Kiểm tra** — Tắt Metro, mở lại ứng dụng qua 4G và thử xem danh sách tin. Khi mã nguồn Mobile thay đổi, tạo và cài bản build mới. Quy trình CD trên VPS chỉ cập nhật các dịch vụ máy chủ và web.

### Chạy bằng Docker và quét QR bằng Expo Go

Compose local có service `mobile` trong profile `mobile`. Nó chạy Metro trong container, publish cổng 8082 và giữ `node_modules` trong Docker volume. Từ thư mục gốc repo, chép `.env.example` thành `.env`, đặt `LAN_IP` thành IPv4 Wi-Fi của máy tính, rồi chạy:

```powershell
docker compose --profile mobile up --build db ai api web mobile
```

Expo in QR trong terminal. Điện thoại và máy tính cần ở cùng Wi-Fi; mở Expo Go rồi quét mã. API của app gọi `http://<LAN_IP>:8081/api/v1`, còn Metro dùng cổng 8082. Cho phép cổng TCP 8081 và 8082 trên Windows Firewall ở mạng Private. Nếu QR không kết nối, kiểm tra IP LAN, firewall và thiết lập client isolation của router. Compose production không chạy Metro.

Để chạy stack trong nền: `docker compose --profile mobile up -d --build db ai api web mobile`, sau đó xem QR/log bằng `docker compose logs -f mobile`. Dừng bằng `docker compose --profile mobile down`; không thêm `-v` nếu cần giữ DB và cache E5.

### Chạy Expo Go trực tiếp từ thư mục FE_Mobile

```powershell
npm.cmd ci
npm.cmd start
```

Để trống `LAN_IP` trong `.env` gốc để tự nhận IP Wi-Fi của máy tính. Trên iPhone, bật quyền **Mạng cục bộ** cho Expo Go. Thử mở `http://<IP-máy-tính>:8082/status` trong Safari. Khi Metro sẵn sàng, trang trả về `packager-status:running`. Nếu đổi cổng Metro, dùng cổng hiện trong QR.

Nếu BE chỉ lắng nghe trên `127.0.0.1:8081`, chạy lệnh dưới đây trên Wi-Fi tin cậy. Thay IP ví dụ bằng IPv4 của điện thoại trong phần thông tin Wi-Fi.

```powershell
npm.cmd start -- --phone-ip 192.168.1.50
```

Trong phiên này, launcher chỉ chuyển tiếp kết nối đến cổng API trên IP LAN của máy tính từ IP điện thoại đã nhập. Metro có thể nén bundle iOS khi trả về một lần thay vì gửi kèm tiến độ tải. Nhấn `Ctrl+C` để dừng phiên và đóng đường chuyển tiếp. Khi IP điện thoại thay đổi, khởi động lại với IP mới. Bỏ `--phone-ip` nếu BE đã mở cổng LAN, dùng Docker hoặc đã đặt `EXPO_PUBLIC_API_BASE_URL`.

Nếu điện thoại báo `Failed to download remote update` khi mở qua LAN, có thể chạy ngrok tunnel:

```powershell
npm.cmd start -- --tunnel ngrok
```

Dự án đã khai báo `@expo/ngrok` trong devDependencies để Expo tìm được gói ngay trong project, tránh lỗi cài global xong vẫn báo `Install @expo/ngrok and try again` trên Windows. Chế độ tunnel mặc định không có `ngrok` có thể yêu cầu đăng nhập Expo. Giữ terminal chạy và quét QR mới.

Các lệnh `npm start`, `npm run web`, `npm run android` dùng launcher tự cấu hình API: Web dùng localhost, Android Emulator dùng `10.0.2.2`, điện thoại dùng IP LAN. Launcher đọc `API_PORT` từ `.env` gốc. Nếu cần ghi đè, đặt `EXPO_PUBLIC_API_BASE_URL` trong `.env` gốc hoặc Mobile, rồi khởi động lại Expo. Nếu có nhiều card mạng, đặt `LAN_IP` trong `.env` gốc.

- Expo Web cùng máy: `http://127.0.0.1:8081/api/v1`.
- Android Emulator: `http://10.0.2.2:8081/api/v1`.
- Điện thoại thật: `http://<IP-LAN-may-chay-BE>:8081/api/v1`; cần truy cập được cổng BE qua mạng.

Chạy Expo CLI trực tiếp sẽ bỏ qua launcher: khi đó cần cấu hình URL hoặc nhập trong **Tài khoản → Kết nối máy chủ**. App không tự tạo dữ liệu hay tài khoản mẫu; DB Docker mới có ba tài khoản được mô tả ở README gốc. Phiên giữ trong bộ nhớ; đóng hẳn app cần đăng nhập lại. Vai trò lấy từ BE, không có chuyển vai trò demo.

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build:web
npm.cmd run test:api-browser
npm.cmd run build:native
```

`test:api-browser` chạy bản Expo Web thật trong Chrome với HTTP fixture cục bộ, kiểm tra đăng nhập và lưu phòng; không ghi dữ liệu vào BE thật. `test:browser` kiểm tra trạng thái chưa cấu hình và điều hướng an toàn. `build:native` xuất bundle Android/iOS, không phải APK/IPA hay kiểm thử thiết bị.

Metro đã cấu hình đọc `../shared`; cần giữ thư mục này khi checkout/build. Catalogue đang chạy là `../shared/api/contract.json`, không phải các tài liệu draft cũ. Script `prepare-reference.cjs` chỉ tạo tài liệu tham khảo, không ghi đè catalogue dùng chung.

Một số thao tác tệp, reset mật khẩu và nghiệp vụ chưa đủ ở BE được hiển thị chưa khả dụng. Xem danh sách và cách chạy BE tại [API-CONNECTION.md](../docs/API-CONNECTION.md).
