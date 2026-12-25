# Đưa Trọday lên một VPS Ubuntu bằng Docker Compose

Hướng dẫn dành cho lần triển khai đầu tiên từ Windows lên VPS Ubuntu 24.04 LTS mới. Máy chủ chạy bốn dịch vụ trong [compose.production.yaml](../compose.production.yaml). Web và ứng dụng di động dùng chung API.

Nếu muốn tự động deploy, làm theo [CI/CD với GitHub Actions](CI-CD.md). Dùng ZIP đã kiểm thử trên `main` cho lần cài đầu ở bước 3, sau đó bật bộ hẹn giờ trên VPS.

| Thành phần | Địa chỉ | Lưu trữ |
| --- | --- | --- |
| React và Caddy | `https://troday.example.com` | Chứng chỉ trong `caddy_data` |
| Spring Boot | `https://troday.example.com/api/v1` qua Caddy | Tệp tải lên trong `uploads` |
| MySQL 8.4 | `db:3306` trong Docker | `mysql_data` |
| FastAPI và mô hình E5 | `ai:8083` trong Docker | `ai_model_cache` |

## 1. Chuẩn bị VPS, tên miền và SSH

- Đề xuất cho bản demo có AI là 4 vCPU, 8 GB RAM, SSD 60 GB, Ubuntu 24.04 LTS x86-64. Đây là cấu hình khởi điểm, chưa đo tải đồng thời. Bốn container có tổng giới hạn RAM mặc định khoảng 5,75 GiB. Cần thêm bộ nhớ cho hệ điều hành và lúc build.
- Trỏ bản ghi **A** của tên miền hoặc tên miền con về IPv4 công khai của VPS. Chỉ giữ bản ghi **AAAA** khi IPv6 cũng trỏ đúng máy và truy cập được. Có thể dùng tên miền con do DuckDNS cấp.
- Trong firewall của nhà cung cấp, cho phép TCP **22** từ IP quản trị của bạn và TCP **80, 443** từ Internet. Giữ kết nối ra Internet để tải image, thư viện, mô hình và chứng chỉ. Nếu có firewall trên VPS, kiểm tra cả lớp này. Docker có thể chuyển tiếp cổng trước khi UFW xử lý, theo [tài liệu Docker](https://docs.docker.com/engine/network/packet-filtering-firewalls/). Giữ 3306, 8081 và 8083 nội bộ.
- Máy chủ cần tài khoản có quyền `sudo`. Ví dụ dùng `ubuntu`. Nếu nhà cung cấp dùng tài khoản hay khóa khác, thay giá trị tương ứng. Kiểm tra dấu vân tay SSH lần đầu với thông tin do nhà cung cấp cung cấp.

Trên **PowerShell Windows**, thay IP, tên miền và đường dẫn khóa. Giữ cửa sổ này để chạy các lệnh Windows tiếp theo.

```powershell
$Vps = 'ubuntu@203.0.113.10'
$Domain = 'troday.example.com'
$Key = "$HOME\.ssh\id_ed25519"
Resolve-DnsName $Domain -Type A
ssh -i $Key $Vps
```

Chỉ tiếp tục khi DNS trả về đúng IP. Trong **SSH Ubuntu**, kiểm tra bộ nhớ, ổ đĩa và cổng.

```bash
free -h
df -h /
sudo ss -ltnp '( sport = :80 or sport = :443 )'
```

Nếu cổng 80 hoặc 443 đã có Nginx, Apache hay ứng dụng khác, cần tích hợp với reverse proxy đang dùng hoặc chọn VPS riêng. Không dừng dịch vụ của dự án khác.

## 2. Cài Docker trên VPS

Nếu đã có Docker Engine và Compose plugin, kiểm tra bằng `sudo docker version` và `sudo docker compose version`, sau đó cài thêm `unzip`, `curl` và `python3` nếu thiếu. Với Ubuntu mới, chạy trong **SSH** theo [tài liệu Docker Engine](https://docs.docker.com/engine/install/ubuntu/).

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl unzip python3
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker run --rm hello-world
sudo docker compose version
exit
```

Lệnh `exit` đưa bạn về PowerShell. Nếu máy đã có Docker và bỏ qua khối trên, dùng `exit` để quay lại Windows.

## 3. Chuyển mã nguồn từ Windows

Chạy trên **PowerShell**. Nếu đã có gói ZIP mới nhất, bỏ qua lệnh tạo ZIP.

```powershell
Set-Location 'D:\Đồ án tốt nghiệp\troday'
python deploy/package.py
scp -i $Key '.cache\deploy\troday-deploy.zip' "${Vps}:~/troday-deploy.zip"
ssh -i $Key $Vps
```

Gói lấy cả mã nguồn đang sửa chưa commit. Nó bỏ qua cấu hình bí mật, môi trường Python, tệp upload, dữ liệu MySQL trên máy và mô hình huấn luyện riêng. Không gửi khóa SSH, `BE/.env`, `troday-backups` hay bộ SQL demo cùng ZIP.

## 4. Cấu hình và chạy lần đầu

Trên **SSH Ubuntu**, thay `troday.example.com` bằng đúng tên miền đã trỏ. Không thêm `https://`, cổng hoặc đường dẫn. Chỉ chạy `configure.py` ở lần đầu để tạo mật khẩu MySQL và khóa ký tệp.

```bash
mkdir -p ~/apps
unzip ~/troday-deploy.zip -d ~/apps
cd ~/apps/troday
mkdir -p deploy/models
python3 deploy/configure.py --domain troday.example.com
chmod 600 deploy/.env
sudo bash deploy/dc.sh config --quiet
```

Nếu một lệnh báo lỗi, xử lý trước khi tiếp tục. Dùng `deploy/dc.sh` để luôn chọn đúng cấu hình VPS. Lệnh `docker compose up` trần sẽ chọn cấu hình local ở thư mục gốc.

Build lần lượt để giảm tải RAM, sau đó [chờ các dịch vụ sẵn sàng](https://docs.docker.com/reference/cli/docker/compose/up/).

```bash
sudo bash deploy/dc.sh build db &&
sudo bash deploy/dc.sh build ai &&
sudo bash deploy/dc.sh build be &&
sudo bash deploy/dc.sh build web &&
sudo bash deploy/dc.sh up -d --wait --wait-timeout 900
sudo bash deploy/dc.sh ps
```

Mong đợi `db`, `be`, `ai` có trạng thái `healthy` và `web` đang chạy. Lần đầu E5 tải mô hình từ Hugging Face. [Caddy](https://caddyserver.com/docs/automatic-https) tự cấp và gia hạn HTTPS khi DNS, cổng 80/443 và volume chứng chỉ hoạt động.

## 5. Khởi tạo dữ liệu dùng trên VPS

[Image MySQL](https://github.com/docker-library/docs/blob/master/mysql/README.md#initializing-a-fresh-instance) chạy bản sao của `BE/schema.sql` khi volume trống. Không chạy lại schema. Trên VPS công khai, **không nạp `BE/insert_data.sql`** vì có tài khoản admin dùng mật khẩu mẫu đã biết. Các tài khoản và phòng đã thử trên máy của nhóm không tự xuất hiện trên VPS.

Trong **SSH**, kiểm tra đủ 49 bảng, 36 trigger và 36 procedure. Sau đó thêm tám tiêu chí ở ghép và tạo tài khoản quản trị riêng. Lệnh thêm tiêu chí giữ nguyên các mã đã có, kể cả khi admin đã tắt tiêu chí.

```bash
cd ~/apps/troday
sudo bash deploy/dc.sh exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -u root troday' <<'SQL'
SELECT COUNT(*) AS tables_count FROM information_schema.tables WHERE table_schema=DATABASE() AND table_type='BASE TABLE';
SELECT COUNT(*) AS triggers_count FROM information_schema.triggers WHERE trigger_schema=DATABASE();
SELECT COUNT(*) AS procedures_count FROM information_schema.routines WHERE routine_schema=DATABASE() AND routine_type='PROCEDURE';
SQL
sudo bash deploy/dc.sh exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql --default-character-set=utf8mb4 -u "$MYSQL_USER" "$MYSQL_DATABASE"' < deploy/lifestyle-criteria.sql
sudo python3 deploy/create-admin.py
```

Nhập email, họ tên và mật khẩu riêng ít nhất 12 ký tự. Đăng nhập web bằng admin, mở **Mẫu hợp đồng** để thêm mẫu phù hợp. Dùng tài khoản thử riêng để đăng ký người thuê, đăng ký chủ trọ, xét duyệt nhà và đăng tin. Trang tìm phòng ban đầu sẽ trống.

**Trước khi dùng dữ liệu thật**, cần nâng cấp cơ chế lưu mật khẩu ở `AccountService` và `deploy/create-admin.py` đồng bộ với nhau, có lộ trình chuyển tài khoản cũ. Hiện cả hai dùng SHA-256 trực tiếp. [OWASP khuyến nghị Argon2id](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Với bản bảo vệ đồ án, dùng thông tin giả lập và mật khẩu riêng, tránh tải giấy tờ tùy thân thật.

## 6. Kiểm tra từ ngoài VPS và kết nối mobile

Trong SSH, kiểm tra dịch vụ AI nội bộ.

```bash
sudo bash deploy/dc.sh exec -T ai python -c "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8083/ready').read().decode())"
exit
```

Trên **PowerShell** đã khai báo `$Domain`, kiểm tra web trả HTTP 200 và API trả JSON.

```powershell
curl.exe -I "https://$Domain/"
curl.exe -fsS "https://$Domain/api/v1/posts?page=1&pageSize=5"
```

Thử trên điện thoại qua 4G. Ứng dụng đã cài có thể chọn **Tài khoản → Kết nối máy chủ** và nhập `https://troday.example.com/api/v1`. Khi build APK, đặt `EXPO_PUBLIC_API_BASE_URL` bằng URL này trong môi trường Expo `preview`. Xem [hướng dẫn APK](README.md#9-build-apk-android-bằng-expo). Không cần chạy Metro trên VPS.

## 7. Các tính năng cần cấu hình riêng

Trong SSH, mở `nano ~/apps/troday/deploy/.env`. Giữ nguyên mật khẩu và khóa đã sinh.

| Biến | Khi cần |
| --- | --- |
| `VERIFICATION_DELIVERY_URL`, `VERIFICATION_DELIVERY_TOKEN` | Webhook HTTPS để chuyển OTP qua email/SMS. Khi thiếu nhà cung cấp, gửi mã hoặc đặt lại mật khẩu có thể trả 503. |
| `PAPER_IMPORT_USER_IDS` | Danh sách ID chủ trọ được phép nhập hợp đồng giấy, cách nhau bằng dấu phẩy. |
| `AI_ROOMMATE_MODEL` | Nếu có mô hình Logistic Regression đã huấn luyện, chép tệp vào `deploy/models/roommate-model.json` và đặt giá trị `/models/custom/roommate-model.json`. Để trống vẫn có E5 và cách xếp hạng dự phòng. |
| `AI_MEMORY_LIMIT` | Mặc định `2g`. Chỉ tăng sau khi kiểm tra bộ nhớ trống và log nếu AI thiếu RAM. |

Sau khi cập nhật cấu hình, chạy `cd ~/apps/troday` và `sudo bash deploy/dc.sh up -d --wait --wait-timeout 900`.

## 8. Sao lưu và cập nhật

Khi đã bật [CI/CD](CI-CD.md), chỉ dùng phần sao lưu thủ công dưới đây khi cần. Để thay đổi mã, tạo PR vào `main`. Không giải nén ZIP mới đè lên thư mục đang chạy hoặc build lại tag đang phục vụ.

Trước khi cập nhật, chạy trên VPS. Sao lưu tạm dừng backend, nên chọn lúc ít người dùng.

```bash
cd ~/apps/troday
sudo bash deploy/backup.sh
```

Kiểm tra thư mục `.cache/backups/<thời điểm UTC>/` có `database.sql.gz`, `uploads.tar.gz`, `deploy.env` và bản sao mô hình tùy chọn. Lưu thêm một bản được bảo vệ ngoài VPS. File `deploy.env` chứa bí mật. Xem [quy trình sao lưu](README.md#12-sao-lưu).

Khi chỉ thay đổi mã ứng dụng, tạo và gửi ZIP mới như bước 3. Trong SSH, chạy các lệnh sau.

```bash
unzip -o ~/troday-deploy.zip -d ~/apps
cd ~/apps/troday
sudo bash deploy/dc.sh config --quiet
sudo bash deploy/dc.sh build be &&
sudo bash deploy/dc.sh build web &&
sudo bash deploy/dc.sh build ai &&
sudo bash deploy/dc.sh up -d --wait --wait-timeout 900
sudo bash deploy/dc.sh ps
```

Không chạy lại `configure.py` hay `down -v`. Nếu có thay đổi cấu trúc CSDL, sao lưu, tạm ngừng ghi và áp dụng riêng các migration còn thiếu từ thư mục `database/migrations` trong repo trước khi chạy phiên bản mới. Gói ZIP khởi tạo không tự chạy migration trên volume cũ.

## 9. Chẩn đoán nhanh

```bash
cd ~/apps/troday
sudo bash deploy/dc.sh ps -a
sudo bash deploy/dc.sh logs --tail=100 db be ai web
sudo docker stats --no-stream
df -h /
```

| Hiện tượng | Việc kiểm tra |
| --- | --- |
| HTTPS lỗi | Bản ghi A/AAAA, firewall nhà cung cấp, cổng 80/443, log `web`. |
| Web trả 502 | Trạng thái `be`, log kết nối `db` và cấu hình mật khẩu trên volume đã có. |
| API trả HTML | Đúng domain và đường dẫn `/api/v1/...`, đúng image Caddy dùng `deploy/Caddyfile`. |
| AI chưa sẵn sàng | Kiểm tra log tải E5, Internet outbound, RAM và dung lượng SSD. |
| Web thiếu trình soạn tin hoặc Maven thiếu fixture | Tạo ZIP mới bằng `deploy/package.py`, kiểm tra `shared/editor/post-editor.ts` và `BE/tests/fixtures/constraint-policy.json`. |
| Phòng trống dù đã có trên máy cá nhân | Kiểm tra đang dùng đúng CSDL trên VPS. Kịch bản mẫu chỉ dùng trên môi trường thử nghiệm riêng. |
