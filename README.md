# Điều dưỡng số

Quản lý giám sát điều dưỡng, ưu tiên điện thoại. Chạy trên Cloudflare: Worker (API) + tệp tĩnh `public/` + D1 (CSDL) + R2 (ảnh, văn bản). Không cần bước build.

## Cấu trúc
- `public/`: giao diện (HTML, JS, CSS, PWA)
- `worker.js`: điểm vào, đưa `/api/*` vào `functions/api/[[route]].js`, còn lại trả tệp tĩnh
- `lib/schema.js`: cấu trúc CSDL (tự tạo bảng ở lần gọi API đầu tiên) và dữ liệu mẫu
- `wrangler.jsonc`: cấu hình Cloudflare (tên, D1, R2)
- `apps-script/Code.gs`: nhận dữ liệu sao lưu sang Google Sheet
- `.github/workflows/`: `deploy.yml` (triển khai), `backup.yml` (sao lưu D1 mã hóa hằng ngày), `ci.yml` (kiểm tra cú pháp)
- `HUONG-DAN.md`: hướng dẫn sử dụng theo vai trò, sao lưu, khôi phục

## Chuẩn bị chung (làm trên trang Cloudflare)
1. **D1**: Storage & databases > D1 > Create database, tên `dieu-duong-moi`. Chép **Database ID**.
2. **R2** (tùy chọn, có thể cần thẻ thanh toán): Storage & databases > R2 > Create bucket, tên `dieu-duong-tep`. Không dùng thì xóa dòng `r2_buckets` trong `wrangler.jsonc`.
3. Sửa `wrangler.jsonc`: thay `DAN-ID-D1-VAO-DAY` bằng Database ID; `name` phải **trùng tên dự án** trên Cloudflare.

## Cách A: Cloudflare nối GitHub (không dùng dòng lệnh)
Workers & Pages > Create application > Import a repository, chọn repo. Build command: để trống. Deploy command: `npx wrangler deploy`. Mỗi lần đẩy mã lên `main`, Cloudflare tự triển khai. Địa chỉ app dạng `https://<tên>.<tài-khoản>.workers.dev`. Khi dùng cách này hãy vô hiệu hóa workflow `deploy.yml` trong tab Actions.

## Cách B: GitHub Actions
Tạo API Token (quyền Account > Workers Scripts > Edit; thêm Account > D1 > Edit nếu dùng sao lưu), chép Account ID, rồi thêm secret `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID` trong GitHub repo > Settings > Secrets and variables > Actions. Mỗi lần đẩy lên `main`, `deploy.yml` tự triển khai.

## Cách C: Windows, một cú bấm
Bấm đúp `thiet-lap.bat` (cần Node.js): cài thư viện, đăng nhập Cloudflare, tạo D1 và tự điền `database_id`, tạo R2 nếu bạn chọn, triển khai. `chay-thu.bat` chạy thử trên máy tại http://localhost:8788.

## Sao lưu
- **GitHub (mã hóa, hằng ngày):** thêm secret `BACKUP_PASSPHRASE` (chuỗi dài, cất kỹ) và quyền D1 Edit cho token. Tải bản sao lưu ở Actions > lần chạy > Artifacts. Không gồm R2.
- **Google Sheet:** dán `apps-script/Code.gs` vào Apps Script (Triển khai > Ứng dụng web), nhập URL và khóa ở Thêm > Tham số hệ thống, rồi bấm Sao lưu. Chỉ để xem và lưu thêm.
- Giải mã và khôi phục: xem `HUONG-DAN.md`.

## Chức năng
Giám sát bảng kiểm (chấm điểm, ảnh minh chứng, in PDF), giám sát vệ sinh tay (5 thời điểm WHO), nhân sự và CCHN (Excel vào/ra), báo cáo ngày/tháng (nộp, duyệt, tổng hợp), đào tạo liên tục, NCKH, sáng kiến, kho văn bản, nhật ký thay đổi, phân quyền 4 vai trò, cài lên màn hình chính (PWA).

## Lưu ý
- Bảng kiểm và chỉ số báo cáo có sẵn chỉ là mẫu, cần chỉnh theo quy trình thật.
- Mật khẩu băm mức vừa với gói Free (10 ms CPU). Lên gói trả phí thì đặt biến `PBKDF2_ITER` cao hơn.
- Chống dò mật khẩu: khóa 15 phút sau 5 lần sai; nên đặt thêm Rate Limiting theo IP cho `/api/dang_nhap`.
- Ảnh và văn bản chỉ tải được khi đã đăng nhập, nhưng mọi tài khoản đều xem được (chưa giới hạn theo khoa).
