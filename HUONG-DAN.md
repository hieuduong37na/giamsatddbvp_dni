# Hướng dẫn sử dụng Điều dưỡng số

## 1. Vai trò và quyền
| Vai trò | Xem | Ghi, sửa |
|---|---|---|
| Quản trị hệ thống | Tất cả đơn vị | Tất cả, kèm người dùng, tham số, sao lưu Google Sheet |
| Phòng Điều dưỡng | Tất cả đơn vị | Đơn vị, bảng kiểm, chỉ số báo cáo, văn bản, duyệt báo cáo tháng, xem nhật ký |
| ĐD trưởng khoa | Chỉ khoa của mình | Nhân sự, giám sát, vệ sinh tay, báo cáo, đào tạo, NCKH, sáng kiến của khoa mình |
| Lãnh đạo | Tất cả đơn vị | Không (chỉ xem) |

## 2. Thiết lập ban đầu (Quản trị, Phòng ĐD)
1. Mở địa chỉ app, tạo tài khoản quản trị và đặt tên bệnh viện.
2. Thêm đơn vị: Thêm > Đơn vị, khoa > Thêm đơn vị (mã ngắn, ví dụ NOI1).
3. Thêm tài khoản: Thêm > Người dùng. ĐD trưởng phải gắn đúng khoa. Đặt mật khẩu tạm tối thiểu 6 ký tự, bảo người dùng đổi ở Thêm > Đổi mật khẩu.
4. Sửa bảng kiểm theo quy trình chính thức: Thêm > Quy trình và bảng kiểm. Hai bảng kiểm có sẵn chỉ là mẫu.
5. Sửa chỉ số báo cáo: Báo cáo > Ngày hoặc Tháng > Sửa danh sách chỉ số.
6. Nhập nhân sự hàng loạt: Nhân sự > Xuất Excel để lấy file mẫu, điền xong dùng Nhập Excel.
7. Đặt ngưỡng đạt của phiếu giám sát: Thêm > Tham số hệ thống.

## 3. Việc hằng ngày của ĐD trưởng khoa
- **Giám sát bảng kiểm:** Giám sát > Lập phiếu. Chọn quy trình, nhập tên người được giám sát, chấm từng mục Đạt hoặc Không đạt, chụp ảnh nếu cần (tối đa 6 ảnh mỗi mục), rồi Lưu. Phiếu không đạt nếu dưới ngưỡng hoặc có mục quan trọng bị trượt. Mở phiếu để In hoặc lưu PDF.
- **Vệ sinh tay:** Giám sát > Vệ sinh tay > Ghi quan sát. Chọn đối tượng và thời điểm, bấm Có rửa tay hoặc Không rửa. Bấm nhầm thì Hoàn tác lượt vừa ghi.
- **Báo cáo ngày:** Báo cáo > Ngày, mở khoa của mình, nhập số liệu rồi Lưu báo cáo.
- **Báo cáo tháng:** Lưu nháp được nhiều lần, bấm Nộp báo cáo khi xong. Phòng ĐD Duyệt hoặc Trả lại kèm ghi chú. Báo cáo đã duyệt thì khoa không sửa được.
- **Hồ sơ nhân sự:** Nhân sự. Hệ thống nhắc CCHN sắp hết hạn (60 ngày) trên màn Tổng quan.

## 4. Lãnh đạo
Xem Tổng quan, phiếu giám sát, thống kê vệ sinh tay, báo cáo tổng hợp theo kỳ. Không có nút sửa.

## 5. Cài lên điện thoại
Android (Chrome): menu ⋮ > Cài đặt ứng dụng. iPhone (Safari): Chia sẻ > Thêm vào Màn hình chính.

## 6. Sao lưu và khôi phục
- **Tự động:** bật `backup.yml` theo README. Tải tệp `sao-luu-YYYYMMDD.sql.enc` ở tab Actions của GitHub.
- **Giải mã** (dùng Git Bash hoặc Linux, vì Windows thường không có sẵn openssl):
  `openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in sao-luu-20261218.sql.enc -out sao-luu.sql`
- **Khôi phục** vào một CSDL mới (không nhập đè lên CSDL đang có):
  1. `npx wrangler d1 create dieu-duong-khoi-phuc`
  2. `npx wrangler d1 execute dieu-duong-khoi-phuc --remote --file=sao-luu.sql`
  3. Dán `database_id` mới vào `wrangler.jsonc`, đổi `database_name`, rồi triển khai lại.
- Ảnh minh chứng và văn bản nằm trong R2, không có trong bản sao lưu D1. Nên tải định kỳ từ Cloudflare > R2 nếu cần giữ.
- Sao lưu sang Google Sheet (Thêm > Sao lưu) chỉ để xem và lưu thêm, không dùng để khôi phục.

## 7. Sự cố thường gặp
- **Quên mật khẩu:** Quản trị vào Thêm > Người dùng, mở tài khoản, nhập mật khẩu mới.
- **Báo "Đăng nhập sai nhiều lần":** sai 5 lần liên tiếp bị khóa 15 phút, chờ rồi thử lại.
- **Không thấy khoa trong danh sách:** đơn vị đang ở trạng thái Đã ẩn, hoặc tài khoản ĐD trưởng chưa gắn khoa.
- **Ảnh hoặc văn bản báo lỗi R2:** chưa tạo kho R2 hoặc chưa triển khai lại sau khi tạo (xem README).
- **Báo cáo đã duyệt cần sửa:** Phòng ĐD hoặc admin mở báo cáo, sửa trực tiếp (thao tác được ghi vào nhật ký).

## 8. Bảo mật
- Bật xác thực 2 bước cho tài khoản Cloudflare và GitHub. Ai vào được Cloudflare đều xem được toàn bộ dữ liệu.
- Để repo GitHub ở chế độ Private. Không đưa file sao lưu giải mã lên nơi công cộng.
- Không tải tài liệu có thông tin định danh người bệnh lên kho văn bản.
- Mọi thay đổi quan trọng đều có trong Thêm > Nhật ký thay đổi (chỉ Phòng ĐD và admin xem).
