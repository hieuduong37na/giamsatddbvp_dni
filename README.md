# Điều dưỡng số (bản mới, ưu tiên điện thoại)

Cloudflare Pages + D1. Không cần bước build: giao diện là HTML/JS thuần trong `public/`, API ở `functions/api/`.
CSDL tự tạo bảng ở lần gọi API đầu tiên. Người đầu tiên mở app tạo tài khoản Quản trị.

## Chạy thử trên máy
    npm install
    npm run dev        # http://localhost:8788

## Triển khai
    npx wrangler login
    npx wrangler d1 create dieu-duong-moi      # chép database_id vào wrangler.jsonc
    npx wrangler r2 bucket create dieu-duong-tep   # kho lưu ảnh minh chứng và văn bản
    npx wrangler pages project create dieu-duong-moi
    npm run deploy

## Sao lưu sang Google Sheet
1. Tạo Google Sheet trống > Tiện ích mở rộng > Apps Script, dán `apps-script/Code.gs`, đổi `KHOA`.
2. Triển khai > Ứng dụng web (Thực thi bằng: Tôi; Quyền truy cập: Bất kỳ ai), chép URL.
3. Trong app: Cài đặt > Tham số hệ thống, dán URL và khóa, rồi bấm Sao lưu.
Lưu ý: Sheet chứa họ tên, SĐT, số CCHN. Chỉ chia sẻ cho người có thẩm quyền.

## Còn thiếu so với bản cũ
Quy trình/bảng kiểm chỉ có 2 mẫu (sửa trong `lib/schema.js`, cần đối chiếu quy trình chính thức), chưa có UI soạn bảng kiểm,
ảnh minh chứng và kho văn bản (R2), báo cáo ngày/tháng, đào tạo/NCKH, nhập/xuất Excel, nhật ký thay đổi, PWA offline.
Chưa chống dò mật khẩu: nên đặt Rate Limiting của Cloudflare cho /api/dang_nhap.

## Đợt 2 đã bổ sung
- Cài đặt > Quy trình và bảng kiểm: thêm/sửa/xóa quy trình, thêm/xóa/đổi thứ tự mục, điểm và mục quan trọng (Phòng ĐD và admin). Quy trình đã có phiếu giám sát thì không xóa được.
- Nhân sự: Xuất Excel và Nhập Excel (khớp theo họ tên + đơn vị; chọn bỏ qua hoặc ghi đè). Thư viện SheetJS tải từ cdnjs khi bấm.

## Đợt 3 đã bổ sung
- Giám sát: mỗi mục chấm có tối đa 6 ảnh minh chứng (nút Chụp mở camera sau). Ảnh nén ngay trên máy (cạnh dài 1280 px, JPEG 0,72) rồi tải lên R2. Xem phiếu có ảnh, bấm để phóng to.
- Tab Văn bản: Phòng ĐD và admin tải lên (pdf, doc, docx, xls, xlsx, pptx, jpg, png; tối đa 15 MB), mọi người dùng đã đăng nhập xem và tải về, xóa văn bản thì xóa luôn tệp.
- Mọi tệp phải đăng nhập mới tải được (không công khai theo đường dẫn). Ảnh đã tải lên mà không lưu phiếu thì vẫn nằm trong R2.

## Đợt 4 đã bổ sung: tab Báo cáo
- **Ngày / Tháng:** ĐD trưởng nhập số liệu theo danh sách chỉ số của khoa mình. Báo cáo tháng có Lưu nháp, Nộp; Phòng ĐD Duyệt hoặc Trả lại kèm ghi chú. Báo cáo đã duyệt thì khoa không sửa được.
- **Tổng hợp:** Phòng ĐD, admin, lãnh đạo thấy số đơn vị đã nộp, chưa nộp, tổng từng chỉ số, và trạng thái từng đơn vị (mọi đơn vị đang dùng đều phải nộp).
- **Chỉ số:** có sẵn chỉ số MẪU, Phòng ĐD sửa trong Báo cáo > Sửa danh sách chỉ số. Xóa chỉ số chỉ ẩn đi, số liệu cũ giữ nguyên.
- **Đào tạo liên tục, NCKH, Sáng kiến:** ghi theo năm, theo đơn vị, có phân loại và số liệu.
- Nav dưới đáy còn 5 mục; Kho văn bản và Cài đặt nằm trong mục Thêm.

## Đợt 5 đã bổ sung
- **Nhật ký thay đổi** (Thêm > Nhật ký thay đổi; Phòng ĐD và admin xem): ghi tự động ai làm gì, lúc nào cho hồ sơ nhân sự (có cả nội dung đã đổi, riêng SĐT chỉ ghi "đổi SĐT"), người dùng, đơn vị, bảng kiểm, báo cáo, văn bản, tham số, sao lưu. Không ghi mật khẩu. Trong hồ sơ nhân sự có nút Lịch sử thay đổi riêng của người đó.
- **Cài như ứng dụng (PWA):** có manifest, biểu tượng và service worker. Mở bằng HTTPS rồi Thêm vào Màn hình chính. App vẫn cần mạng để dùng dữ liệu; service worker chỉ giữ khung giao diện.

## Đợt 6 đã bổ sung
- **Chống dò mật khẩu:** sai 5 lần liên tiếp thì khóa tên đăng nhập đó 15 phút. Nên đặt thêm Rate Limiting theo IP của Cloudflare cho `/api/dang_nhap`.
- **Giám sát vệ sinh tay (tab Giám sát > Vệ sinh tay):** ghi quan sát nhanh theo 5 thời điểm của WHO, chọn đối tượng, bấm Có rửa tay hoặc Không rửa, có Hoàn tác lượt vừa ghi. Thống kê 30 ngày theo thời điểm, đối tượng, đơn vị.
- **In phiếu giám sát:** mở phiếu > In phiếu hoặc lưu PDF (có ảnh minh chứng, chỗ ký). Trên điện thoại chọn Lưu thành PDF trong hộp thoại in.
- **Tổng quan:** nhắc các đơn vị chưa nộp báo cáo ngày hôm nay.

## Triển khai bằng GitHub (tự động mỗi lần đẩy mã)
**Làm một lần trên máy Windows:** bấm đúp `thiet-lap.bat`. Tệp này cài thư viện, đăng nhập Cloudflare, tạo D1 và tự điền `database_id` vào `wrangler.jsonc`, tạo R2 (nếu bạn chọn), tạo dự án Pages và triển khai bản đầu tiên.
`chay-thu.bat` chạy thử trên máy (http://localhost:8788).

**Nối GitHub:**
1. Tạo repo trên GitHub (nên để Private), rồi trong thư mục dự án chạy:
   `git init`, `git add .`, `git commit -m "Ban dau"`, `git branch -M main`, `git remote add origin <địa-chỉ-repo>`, `git push -u origin main`
   (`wrangler.jsonc` có `database_id` thật, không phải bí mật, cứ đưa lên repo.)
2. Cloudflare > My Profile > API Tokens > Create Token > Create Custom Token, quyền: Account, Cloudflare Pages, Edit; thêm Account, D1, Edit nếu dùng sao lưu tự động. Chép token.
3. Account ID: Cloudflare > Workers & Pages, cột bên phải (Account ID).
4. GitHub repo > Settings > Secrets and variables > Actions > New repository secret, tạo 2 secret: `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID`.
5. Từ giờ mỗi lần `git push` lên nhánh `main`, tab Actions tự triển khai (`.github/workflows/deploy.yml`). Bấm Run workflow để triển khai tay.

## Sao lưu tự động bằng GitHub, hướng dẫn sử dụng
- `.github/workflows/backup.yml`: mỗi ngày 02:00 (giờ VN) xuất toàn bộ D1, **mã hóa AES-256**, lưu thành artifact 30 ngày (tab Actions > lần chạy > Artifacts). Cần thêm secret `BACKUP_PASSPHRASE` (tự đặt chuỗi dài, cất kỹ, mất là không giải mã được) và token phải có quyền D1 Edit. Bản sao lưu không gồm ảnh và văn bản trong R2.
- `.github/workflows/ci.yml`: kiểm tra cú pháp mỗi khi có Pull Request hoặc đẩy lên nhánh khác `main`.
- `HUONG-DAN.md`: hướng dẫn dùng theo vai trò, sao lưu, khôi phục, xử lý sự cố.
