# Trọday · Tự động kiểm thử và triển khai lên VPS

Mục tiêu của nhóm là **làm việc trên `dev`, phát hành bằng cách merge pull request (PR) vào `main`**. Ví dụ dưới đây dùng GitHub `lecaongoclinh/troday`, Ubuntu 24.04, tài khoản `ubuntu` và thư mục `~/apps/troday`.

| Sự kiện | GitHub Actions | VPS |
| --- | --- | --- |
| Push `dev` hoặc mở/cập nhật PR vào `dev`, `main` | Chạy `Troday CI` | Giữ nguyên |
| Push thẳng vào `main`, không có PR khớp | Chạy CI và bỏ qua bước phát hành | Giữ nguyên |
| Merge PR vào `main` | Kiểm thử lại đúng commit vừa merge. Nếu đạt, xuất ZIP | Kiểm tra khoảng 2 phút một lần rồi tải, build, sao lưu và chuyển phiên bản |
| CI lỗi, ZIP hết hạn hoặc có commit mới hơn | VPS chỉ xét commit đầu nhánh `main` | Giữ nguyên cho đến khi có bản đủ điều kiện |
| Thay đổi cấu trúc CSDL, lịch sử migration hoặc cấu hình hạ tầng được bảo vệ | CI vẫn kiểm tra gói | Dừng để người quản trị xem xét |
| Bản mới không qua kiểm tra dịch vụ hoặc HTTPS | Xem nhật ký trên máy chủ | Thử khởi động lại bộ image trước đó và chặn bản lỗi |

**Phạm vi** gồm Web/Caddy, Spring Boot và AI. MySQL, dữ liệu upload, chứng chỉ, cache AI, `deploy/models` và `deploy/.env` ở lại VPS. Ứng dụng di động dùng chung API. Nếu sửa giao diện hoặc mã native trên điện thoại, xem [cách build APK](README.md#9-build-apk-android-bằng-expo).

VPS chủ động kết nối ra GitHub qua HTTPS. Giữ SSH chỉ cho IP quản trị như [hướng dẫn VPS](VPS.md). Không cần self-hosted runner, webhook, mở cổng mới hay đặt khóa SSH và mật khẩu CSDL trong GitHub Secrets. CI dùng `GITHUB_TOKEN` do GitHub cấp. VPS dùng một token chỉ đọc.

## 1. Đưa workflow và mã ứng dụng lên GitHub

Trong **PowerShell** ở máy lập trình, kiểm tra nhánh và các tệp đang sửa.

```powershell
Set-Location 'D:\Đồ án tốt nghiệp\troday'
git branch --show-current
git status --short
git diff --stat
```

Nếu đang ở `dev`, thêm các tệp triển khai sau. Nếu nhánh hiện tại khác `dev` và đang có thay đổi của bạn, lưu thay đổi trên nhánh đó và mở PR vào `dev` trước.

```powershell
git add -- .github/workflows/troday.yml .dockerignore BE/Dockerfile README.md
git add -- deploy/README.md deploy/VPS.md deploy/CI-CD.md deploy/package.py deploy/be.Dockerfile
git add -- deploy/ci.sh deploy/install-cd.sh deploy/update.py deploy/tests/test_update.py
git add -- deploy/dc.sh deploy/backup.sh deploy/lifestyle-criteria.sql
git status --short
git diff --cached --name-only
git diff --cached --check
```

**Kiểm tra mã ứng dụng trước khi commit.** Các lệnh trên mới chọn phần CI/CD. GitHub chỉ thấy tệp đã push. Đưa kèm các thay đổi ứng dụng đã rà soát trong cùng PR hoặc một PR trước đó. Chú ý các tệp mới ở `shared/editor`, `shared/api`, `shared/tests`, component Web, `ContractPricing.java`, `ContractPricingQueries.java`, hai schema và migration V008/V009. Dùng `git add -- tên-tệp` cho từng nhóm đã kiểm tra. Loại trừ `.env`, token, khóa, tệp tải lên, backup và dữ liệu cá nhân.

Sau khi đã kiểm tra toàn bộ danh sách sẽ commit, chạy từ `dev`.

```powershell
git diff --cached --name-only
git commit -m "Add CI checks and automatic VPS releases from merged main PRs"
git push origin dev
```

Nếu nhóm chặn push vào `dev`, đẩy nhánh tính năng và tạo PR vào `dev`. Nếu GitHub từ chối cập nhật `.github/workflows`, kiểm tra quyền của tài khoản đẩy code. Token chỉ đọc của VPS chỉ phục vụ tải gói.

## 2. Bật kiểm thử và bảo vệ main

1. Mở [repository](https://github.com/lecaongoclinh/troday) → **Settings → Actions → General**. Cho phép GitHub Actions và các action chính thức `actions/checkout`, `actions/setup-node`, `actions/upload-artifact`. Giữ quyền mặc định ở mức đọc. Workflow khai báo `contents: read` và `pull-requests: read`.
2. Vào **Actions → Troday CI and release**, chọn lần chạy của `dev`. Xem job **Troday CI**. Việc bỏ qua hai bước phát hành trên `dev` là đúng.
3. Khi check đã xuất hiện, vào **Settings → Rules → Rulesets → New branch ruleset**. Đặt tên `Protect main`, chọn **Active** và đưa `main` vào danh sách nhánh áp dụng. Bật **Require a pull request before merging**, **Require status checks to pass** với check `Troday CI`, **Block force pushes** và chặn xóa nhánh. Chọn một người duyệt nếu có thành viên khác. Khi làm một mình có thể để số lần duyệt bằng 0. Hạn chế quyền bỏ qua quy tắc.
4. Nếu giao diện chỉ có **Settings → Branches**, dùng branch protection tương đương. Khả năng bảo vệ nhánh phụ thuộc gói GitHub và loại repo. Nếu không có tính năng này, thống nhất chỉ merge qua PR và rà soát kỹ người có quyền ghi, đặc biệt mọi chỉnh sửa workflow và tệp deploy.
5. Mở **Pull requests → New pull request**, chọn **base: main** và **compare: dev**. Kiểm tra *Files changed*, đợi CI đạt rồi chọn **Merge pull request**. Vào **Actions** xem lần chạy **push trên main**. Bản merge được kiểm thử lại. Bước phát hành kiểm tra PR đã merge và SHA trùng commit đầu vào.

Workflow [troday.yml](../.github/workflows/troday.yml) chạy kiểm thử TypeScript dùng chung, kiểm thử bộ cập nhật, so sánh hai schema, đóng gói và thử chính ZIP vừa tạo. [ci.sh](ci.sh) kiểm tra cú pháp Python, build Docker cho MySQL, Backend và Web, chạy Maven test khi build, khởi tạo MySQL tạm, kiểm tra 49 bảng, 36 trigger, 36 procedure, 8 tiêu chí ở ghép, thử API và xác thực Caddy. AI được build và kiểm tra `/ready` trên VPS. CI không tải mô hình E5.

Tham khảo [bảo vệ nhánh](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches), [tra cứu PR theo commit](https://docs.github.com/en/rest/commits/commits#list-pull-requests-associated-with-a-commit) và [giá trị merge_commit_sha](https://docs.github.com/en/rest/pulls/pulls#get-a-pull-request).

## 3. Chuẩn bị VPS lần đầu

Trong lần chạy thành công của `main`, tìm **Artifacts** → tải `troday-<SHA>-<lần chạy>`. Đây là gói mã nguồn có giới hạn tệp. Bên trong có `troday-deploy.zip`. Gói trên GitHub được lưu 14 ngày, có thể ngắn hơn nếu chính sách repo giới hạn. Người có quyền đọc repo có thể [tải artifact](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts).

**VPS mới** — làm bước 1 và 2 của [VPS.md](VPS.md). Ở bước 3, thay phần chạy `package.py` bằng việc gửi đúng ZIP nằm trong artifact. Trong PowerShell, điền IP và tên file vừa tải.

```powershell
$Key = "$HOME\.ssh\id_ed25519"
$Vps = 'ubuntu@IP_CUA_VPS'
$Artifact = "$HOME\Downloads\troday-THAY_SHA-1.zip"
$Out = Join-Path $env:TEMP ("troday-" + [guid]::NewGuid())
Expand-Archive -LiteralPath $Artifact -DestinationPath $Out
scp -i $Key "$Out\troday-deploy.zip" "${Vps}:~/troday-deploy.zip"
ssh -i $Key $Vps
```

Tiếp tục bước 4–7 của [VPS.md](VPS.md). Cần Docker Compose, Python 3, curl, unzip, DNS đúng, HTTPS hoạt động và bốn dịch vụ đã chạy. Khởi tạo `deploy/.env` đúng một lần. Không nạp `BE/insert_data.sql` lên máy chủ công khai.

**VPS đã chạy bản cũ chưa có CI/CD** — nếu chưa có `deploy/install-cd.sh` hoặc `deploy/migrations.sha256`, gửi ZIP bằng khối PowerShell trên. Trong SSH, sao lưu và so sánh trước khi thêm bộ cập nhật.

```bash
cd ~/apps/troday
sudo bash deploy/backup.sh
review="$(mktemp -d)"
unzip -q ~/troday-deploy.zip -d "$review"
for file in BE/schema.sql BE/src/main/resources/api-support.sql compose.production.yaml .dockerignore deploy/Caddyfile deploy/*.Dockerfile
do
  diff --strip-trailing-cr -q "$file" "$review/troday/$file"
done
cat "$review/troday/deploy/migrations.sha256"
```

Nếu có khác biệt, hoặc chưa xác nhận lịch sử nâng cấp của MySQL đang chạy, dừng ở đây và xử lý theo mục 8. So sánh file giúp phát hiện thay đổi trong gói, không xác định trạng thái thực tế của MySQL. Sau khi xác nhận VPS đang dùng đúng cấu trúc, kiểm tra nội dung các script và chép riêng bộ cập nhật.

```bash
cp "$review"/troday/deploy/{dc.sh,backup.sh,update.py,install-cd.sh,migrations.sha256} deploy/
```

**Cả hai trường hợp** — trong SSH, xác nhận mọi dịch vụ sẵn sàng và ổ đĩa còn chỗ cho image mới, dữ liệu sao lưu và build cache.

```bash
cd ~/apps/troday
sudo bash deploy/dc.sh ps
df -h /
sudo docker system df
```

## 4. Tạo token chỉ đọc cho VPS

1. Từ ảnh đại diện GitHub của bạn, vào **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Đặt tên `troday-vps-read`, chọn thời hạn phù hợp, ví dụ 90 ngày. Đặt lịch thay trước khi hết hạn. Chọn **Resource owner** sở hữu repo. Chọn **Only select repositories → troday**.
3. Trong **Repository permissions**, cấp **Actions → Read-only** và **Contents → Read-only**. Giữ **Metadata → Read-only** mặc định. VPS không cần quyền ghi hoặc quyền quản trị.
4. Tạo token, lưu bằng trình quản lý mật khẩu và dán trực tiếp khi script trên VPS hỏi. Với tổ chức có quy trình duyệt token, chờ token được duyệt.

Quyền [Contents](https://docs.github.com/en/rest/branches/branches#get-a-branch) dùng đọc SHA của `main`. Quyền Actions dùng xem [workflow runs](https://docs.github.com/en/rest/actions/workflow-runs#list-workflow-runs-for-a-workflow) và [tải artifact](https://docs.github.com/en/rest/actions/artifacts#download-an-artifact). Xem thêm [quản lý token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens).

## 5. Cài bộ cập nhật và kiểm tra trước khi bật

Trong **SSH Ubuntu**, chạy bằng tài khoản quản trị đã cài ứng dụng. Chạy lệnh `bash` dưới đây bằng tài khoản thường có quyền `sudo`, để script tự gọi `sudo` ở nơi cần thiết.

```bash
cd ~/apps/troday
bash deploy/install-cd.sh lecaongoclinh/troday
```

Nhập mật khẩu sudo nếu hệ thống hỏi, sau đó dán token ở dòng `Fine-grained GitHub token`. Khi dán, terminal sẽ ẩn ký tự. [install-cd.sh](install-cd.sh) tạo file `/etc/troday/github_token` chỉ root đọc, cấp token cho dịch vụ qua [LoadCredential](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#LoadCredential=) và tạo bộ hẹn giờ systemd. Dịch vụ chạy dưới tài khoản cài đặt với nhóm bổ sung `docker`. Chỉ dùng tài khoản quản trị tin cậy vì [quyền Docker tương đương quyền root](https://docs.docker.com/engine/install/linux-postinstall/).

Lần cài chỉ chạy `@check` để kiểm tra GitHub, gói phát hành và HTTPS. Kiểm tra nhật ký.

```bash
sudo journalctl -u troday-deploy@check.service -n 30 --no-pager
```

Mong đợi `Verified bundle troday-...` và `HTTPS web and API healthy`. Nếu hiện `No eligible bundle for main yet`, xem mục 9. Khi sẵn sàng, chọn thời điểm ít người dùng để bật. Lần đầu bộ cập nhật chuyển từ các image ban đầu (`bootstrap`) sang tag theo SHA, kể cả khi bạn vừa cài từ cùng ZIP.

```bash
sudo systemctl enable --now troday-deploy.timer
sudo systemctl list-timers --all troday-deploy.timer
sudo journalctl -fu troday-deploy@update.service
```

Nhấn `Ctrl+C` để thoát xem log. Lệnh này giữ bộ hẹn giờ hoạt động. Bạn có thể yêu cầu kiểm tra ngay và chờ hoàn tất bằng lệnh dưới đây.

```bash
sudo systemctl start troday-deploy@update.service
```

Sau mỗi lần chạy xong, [systemd timer](https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html) chờ khoảng hai phút để kiểm tra lại. Thời gian chờ CI, build, backup và tải model tính riêng. VPS vẫn cập nhật khi máy tính lập trình đã tắt.

## 6. Kiểm chứng một lần phát hành

1. Sửa một dòng chữ dễ nhận ra trên Web. Commit và push `dev`. Kiểm tra CI thành công, website và SHA đang chạy trên VPS vẫn giữ nguyên.
2. Mở PR `dev → main`, chờ `Troday CI`, merge và xem artifact mới của lần chạy trên `main`.
3. Xem log VPS. Khi có `Healthy release`, so sánh SHA với commit mới trên GitHub rồi mở website trên trình duyệt. Thử cả API từ một máy khác.

```bash
cd ~/apps/troday
sudo journalctl -u troday-deploy@update.service -n 50 --no-pager
cat .cache/cd/current
sudo bash deploy/dc.sh ps
sudo bash deploy/dc.sh config --images
```

Trên PowerShell, thay bằng tên miền thật.

```powershell
$Domain = 'troday.example.com'
curl.exe -I "https://$Domain/"
curl.exe -fsS "https://$Domain/api/v1/posts?pageSize=1"
```

**Dấu xanh trên GitHub xác nhận phần CI.** Xem `Healthy release`, SHA trên VPS và kết quả HTTPS để xác nhận triển khai. Token của VPS chỉ đọc nên trạng thái phát hành thực tế nằm trong nhật ký VPS.

### Khi VPS nhận gói mới

[update.py](update.py) chọn lần chạy `push` của đúng workflow, repo, nhánh và SHA hiện tại. Bộ cập nhật xác minh SHA-256 của ZIP trước khi giải nén vào `.cache/cd/releases/<SHA>`. Cấu hình [Compose bổ sung](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/) chỉ thay đường dẫn build và tag của `ai`, `be`, `web`. Luôn dùng `deploy/dc.sh` để chọn bản đang phục vụ.

VPS build lần lượt khi phiên bản cũ vẫn chạy. Nếu `main` đã đổi trong lúc build hoặc sao lưu, VPS bỏ qua bản cũ. Mỗi lần phát hành, [backup.sh](backup.sh) tạm dừng Backend, sao lưu SQL, tệp upload, cấu hình và model riêng nếu có, kiểm tra tệp nén rồi khởi động lại Backend. **API có thể trả 502 trong khoảng này**. Sau đó Compose [chờ container sẵn sàng](https://docs.docker.com/reference/cli/docker/compose/up/) và bộ cập nhật gọi Web cùng API qua HTTPS tại máy chủ. Chỉ khi đạt mới ghi SHA vào `.cache/cd/current`.

Gói là mã nguồn. VPS tự build lại nên phiên bản thư viện hoặc image nền chưa khóa có thể thay đổi giữa hai lần build. Thư mục gốc giữ bản cài đầu và cấu hình chung. Mã của phiên bản đang chạy sau lần triển khai đầu nằm trong `.cache/cd/releases/<SHA>`.

## 7. Tạm dừng, thử lại hoặc quay về bản trước

Dừng timer trước khi bảo trì. Nếu một lần phát hành đang chạy, để nó kết thúc rồi kiểm tra lại trạng thái.

```bash
sudo systemctl disable --now troday-deploy.timer
sudo systemctl status troday-deploy@update.service --no-pager
```

Nếu build hoặc sao lưu thất bại, bản mới chưa được chuyển sang phục vụ. Nếu khởi động hoặc kiểm tra HTTPS lỗi, dịch vụ thử khôi phục bản trước và đánh dấu SHA lỗi trong `.cache/cd/blocked` để tránh lặp lại. Kiểm tra log, tình trạng container và bản sao lưu. Khi sửa được nguyên nhân, có thể merge PR mới hoặc **thử lại đúng đầu nhánh main hiện tại**.

```bash
sudo systemctl start troday-deploy@check.service
sudo journalctl -u troday-deploy@check.service -n 20 --no-pager
sudo systemctl start troday-deploy@retry.service
sudo journalctl -u troday-deploy@retry.service -n 40 --no-pager
```

Nếu bản mới đã đạt kiểm tra nhưng có lỗi nghiệp vụ, dùng khối sau **thay cho thao tác thử lại**. Đảm bảo còn image cũ và CSDL tương thích.

```bash
cd ~/apps/troday
cat .cache/cd/previous
sudo systemctl start troday-deploy@rollback.service
sudo journalctl -u troday-deploy@rollback.service -n 40 --no-pager
cat .cache/cd/current
sudo bash deploy/dc.sh ps
```

Rollback chuyển bộ image ứng dụng và đánh dấu bản vừa rút. Dữ liệu MySQL và tệp đã ghi vẫn giữ nguyên. Nếu còn file `pending` sau lần chạy bị gián đoạn, lần cập nhật tiếp theo ưu tiên khôi phục phiên bản trước. Sau khi kiểm tra xong, bật lại timer.

```bash
sudo systemctl enable --now troday-deploy.timer
```

## 8. Khi có migration hoặc thay đổi hạ tầng

Mã cập nhật so sánh `BE/schema.sql`, `api-support.sql`, danh sách mã băm migration, Compose, Dockerfile production, Caddyfile, `.dockerignore` và các script quản lý phiên bản cốt lõi. Nếu có khác biệt, sẽ thấy `Review server or database changes first`. Việc này còn quan trọng vì Spring Boot chạy `api-support.sql` khi khởi động.

1. Tạm dừng timer theo mục 7. Sao lưu bằng `sudo bash deploy/backup.sh`, lưu thêm một bản được bảo vệ ngoài VPS và kiểm thử phục hồi trên máy riêng.
2. Tải gói mới đúng SHA và giải nén vào thư mục kiểm tra như mục 3. Lấy migration tương ứng trong `database/migrations` tại đúng commit trên GitHub. Gói phát hành chỉ chứa mã băm migration. Xem [tài liệu CSDL](../database/README.md) trong repository.
3. Xác định migration nào thực sự còn thiếu, kiểm thử trên bản sao trước, lên lịch bảo trì và áp dụng theo hướng dẫn của từng migration. Không nạp lại toàn bộ schema, bộ dữ liệu mẫu hay các migration đã thực hiện. Khi thay đổi số lượng đối tượng CSDL có chủ đích, cập nhật cả phép kiểm tra trong `deploy/ci.sh`.
4. Xác minh CSDL, quyền, cấu hình và khả năng tương thích với phiên bản cũ. Sau khi đã xử lý thay đổi, đồng bộ riêng các tệp cơ sở đã duyệt từ gói mới vào `~/apps/troday`, bao gồm `deploy/migrations.sha256` khi thích hợp. Giữ `deploy/.env`, `deploy/models`, `.cache` và volume. Nếu sửa bộ cài, chạy lại `bash deploy/install-cd.sh lecaongoclinh/troday`.
5. Chạy `@check`, `@retry`, kiểm tra dịch vụ và bật timer như mục 7. Với schema không tương thích ngược, cần kế hoạch riêng để phục hồi CSDL và ứng dụng đồng bộ trước khi nâng cấp.

## 9. Chẩn đoán và vận hành

| Hiện tượng | Cách xử lý |
| --- | --- |
| Không có workflow | Kiểm tra đã push `.github/workflows/troday.yml` và repo cho phép Actions. |
| CI thiếu module hoặc lớp Java | Kiểm tra `git status --short`, tệp mới chưa commit, chữ hoa/thường của đường dẫn trên Linux và nội dung `deploy/package.py`. |
| CI xanh nhưng không có ZIP | Chọn lần chạy `push` của `main`, kiểm tra đã merge PR, xem bước xác nhận PR. Nếu artifact hết hạn, dùng **Re-run all jobs** trên lần chạy merge mới nhất còn ở đầu `main`. |
| GitHub 401, 403 hoặc 404 | Kiểm tra tên repo, workflow đã có trên `main`, quyền Actions và Contents, phê duyệt của tổ chức và hạn token. Đổi token bằng `bash deploy/install-cd.sh lecaongoclinh/troday --rotate`, kiểm tra thành công rồi thu hồi token cũ. |
| Có ZIP nhưng chưa cập nhật | Xem `sudo systemctl list-timers --all troday-deploy.timer`, `journalctl`, file `blocked`, SHA và tên artifact. |
| Web/API lỗi hoặc AI tải lâu | Chạy `sudo bash deploy/dc.sh logs --tail 100 be web ai`, kiểm tra DNS, TLS, cổng 443, RAM, ổ đĩa và kết nối tới Hugging Face. |
| Lỗi khôi phục | Tạm dừng timer. Kiểm tra `pending`, các image cũ, cấu hình chung và kết nối MySQL. Sửa nguyên nhân rồi chạy `@update` để thử khôi phục lại. |

Theo dõi `df -h /`, `sudo docker system df` và `sudo du -sh .cache/backups .cache/cd`. Bản sao lưu chứa dữ liệu và bí mật. Gói, backup và image lưu trên VPS không tự xóa. Sau khi kiểm tra bản lưu ngoài VPS, chỉ dọn các phiên bản đã xác định không còn dùng. Giữ bản đang chạy, bản ngay trước và mọi bản được tham chiếu trong `pending`. Tránh `down -v`, xóa toàn bộ cache hay dọn tất cả image vì có thể mất dữ liệu hoặc mất đường quay về bản cũ.
