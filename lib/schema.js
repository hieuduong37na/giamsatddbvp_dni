export const SCHEMA = [
`CREATE TABLE IF NOT EXISTS cai_dat(khoa TEXT PRIMARY KEY, gia_tri TEXT)`,
`CREATE TABLE IF NOT EXISTS don_vi(id INTEGER PRIMARY KEY AUTOINCREMENT, ma TEXT UNIQUE NOT NULL, ten TEXT NOT NULL, active INTEGER DEFAULT 1)`,
`CREATE TABLE IF NOT EXISTS nguoi_dung(id INTEGER PRIMARY KEY AUTOINCREMENT, ten_dn TEXT UNIQUE NOT NULL, ho_ten TEXT NOT NULL, vai_tro TEXT NOT NULL, don_vi_id INTEGER, mat_khau TEXT NOT NULL, active INTEGER DEFAULT 1)`,
`CREATE TABLE IF NOT EXISTS nhan_su(id INTEGER PRIMARY KEY AUTOINCREMENT, don_vi_id INTEGER NOT NULL, ho_ten TEXT NOT NULL, chuc_danh TEXT DEFAULT '', trinh_do TEXT DEFAULT '', sdt TEXT DEFAULT '', cchn_so TEXT DEFAULT '', cchn_het_han TEXT DEFAULT '', trang_thai TEXT DEFAULT 'Đang làm')`,
`CREATE TABLE IF NOT EXISTS quy_trinh(id INTEGER PRIMARY KEY AUTOINCREMENT, ten TEXT NOT NULL)`,
`CREATE TABLE IF NOT EXISTS muc(id INTEGER PRIMARY KEY AUTOINCREMENT, quy_trinh_id INTEGER NOT NULL, stt INTEGER, noi_dung TEXT NOT NULL, diem REAL DEFAULT 1, quan_trong INTEGER DEFAULT 0)`,
`CREATE TABLE IF NOT EXISTS giam_sat(id INTEGER PRIMARY KEY AUTOINCREMENT, don_vi_id INTEGER NOT NULL, quy_trinh_id INTEGER NOT NULL, cap TEXT NOT NULL, nguoi_gs_id INTEGER, nguoi_gs_ten TEXT, doi_tuong_ten TEXT NOT NULL, ngay TEXT NOT NULL, tong_diem REAL, ti_le REAL, ket_qua TEXT, ghi_chu TEXT DEFAULT '', chi_tiet TEXT)`,
`CREATE TABLE IF NOT EXISTS van_ban(id INTEGER PRIMARY KEY AUTOINCREMENT, tieu_de TEXT NOT NULL, loai TEXT, co_quan TEXT, so_hieu TEXT, ngay_ban_hanh TEXT, khoa TEXT NOT NULL, ten_tep TEXT, kich_thuoc INTEGER, nguoi_tai_ten TEXT, ngay_tai TEXT)`,
`CREATE TABLE IF NOT EXISTS chi_so(id INTEGER PRIMARY KEY AUTOINCREMENT, loai TEXT NOT NULL, ten TEXT NOT NULL, don_vi_tinh TEXT DEFAULT '', thu_tu INTEGER DEFAULT 0, active INTEGER DEFAULT 1)`,
`CREATE TABLE IF NOT EXISTS bao_cao(id INTEGER PRIMARY KEY AUTOINCREMENT, loai TEXT NOT NULL, don_vi_id INTEGER NOT NULL, ky TEXT NOT NULL, du_lieu TEXT DEFAULT '{}', trang_thai TEXT DEFAULT 'nhap', ghi_chu_duyet TEXT DEFAULT '', nguoi_tao_ten TEXT, cap_nhat TEXT, UNIQUE(loai, don_vi_id, ky))`,
`CREATE TABLE IF NOT EXISTS hoat_dong(id INTEGER PRIMARY KEY AUTOINCREMENT, loai TEXT NOT NULL, don_vi_id INTEGER NOT NULL, tieu_de TEXT NOT NULL, ngay TEXT NOT NULL, phan_loai TEXT DEFAULT '', so_lieu REAL, mo_ta TEXT DEFAULT '', nguoi_tao_ten TEXT)`,
`CREATE INDEX IF NOT EXISTS ix_hd ON hoat_dong(loai, ngay)`,
`CREATE TABLE IF NOT EXISTS nhat_ky(id INTEGER PRIMARY KEY AUTOINCREMENT, thoi_diem TEXT, nguoi_id INTEGER, nguoi_ten TEXT, hanh_dong TEXT, doi_tuong TEXT, doi_tuong_id INTEGER, chi_tiet TEXT)`,
`CREATE INDEX IF NOT EXISTS ix_nk ON nhat_ky(doi_tuong, doi_tuong_id)`,
`CREATE TABLE IF NOT EXISTS ve_sinh_tay(id INTEGER PRIMARY KEY AUTOINCREMENT, don_vi_id INTEGER NOT NULL, ngay TEXT NOT NULL, nghe TEXT, thoi_diem INTEGER, thuc_hien INTEGER, phuong_tien TEXT DEFAULT '', nguoi_gs_id INTEGER, nguoi_gs_ten TEXT)`,
`CREATE INDEX IF NOT EXISTS ix_vst ON ve_sinh_tay(ngay, don_vi_id)`,
`CREATE TABLE IF NOT EXISTS thu_dn(ten_dn TEXT PRIMARY KEY, so_lan INTEGER, khoa_den INTEGER)`,
`CREATE INDEX IF NOT EXISTS ix_gs ON giam_sat(don_vi_id, ngay)`,
`CREATE INDEX IF NOT EXISTS ix_ns ON nhan_su(don_vi_id)`,
];
// Bảng kiểm MẪU: cần đối chiếu với quy trình chính thức của bệnh viện trước khi dùng.
const QT = [
 ['Vệ sinh tay thường quy', [
  ['Tháo trang sức, móng tay ngắn, sạch',1,0],['Làm ướt tay, lấy đủ xà phòng hoặc dung dịch',1,0],
  ['Chà đủ các bước: lòng bàn tay, mu tay, kẽ ngón, đầu ngón, ngón cái, cổ tay',2,1],
  ['Thời gian chà tay đạt yêu cầu',1,1],['Rửa sạch dưới vòi nước',1,0],['Lau khô bằng khăn dùng một lần',1,0],['Đóng vòi bằng khăn, không chạm tay trực tiếp',1,0]]],
 ['Tiêm bắp', [
  ['Vệ sinh tay trước khi chuẩn bị thuốc',1,0],['Đối chiếu đúng người bệnh, đúng thuốc, đúng liều, đúng đường dùng',2,1],
  ['Kiểm tra hạn dùng và chất lượng thuốc, bơm tiêm',1,0],['Chọn vị trí tiêm phù hợp, sát khuẩn đúng cách',1,0],
  ['Tiêm đúng kỹ thuật, theo dõi phản ứng người bệnh',2,0],['Không đậy lại kim, bỏ vật sắc nhọn vào hộp an toàn',2,1],['Ghi chép hồ sơ đầy đủ',1,0]]],
];
export async function seed(db) {
  for (const [ten, ms] of QT) {
    const r = await db.prepare('INSERT INTO quy_trinh(ten) VALUES(?)').bind(ten).run();
    const id = r.meta.last_row_id;
    await db.batch(ms.map((m, i) => db.prepare('INSERT INTO muc(quy_trinh_id,stt,noi_dung,diem,quan_trong) VALUES(?,?,?,?,?)').bind(id, i + 1, m[0], m[1], m[2])));
  }
  await db.prepare("INSERT OR IGNORE INTO cai_dat VALUES('nguong','90')").run();
}

export async function seedChiSo(db) {
  if ((await db.prepare('SELECT COUNT(*) n FROM chi_so').first()).n) return;
  // Chỉ số MẪU: Phòng Điều dưỡng chỉnh lại trong app (Báo cáo > Sửa chỉ số).
  const L = [['ngay', [['Số giường kế hoạch', 'giường'], ['Bệnh nhân hiện có', 'người'], ['Nhập viện trong ngày', 'người'], ['Ra viện trong ngày', 'người'], ['Điều dưỡng có mặt', 'người'], ['Điều dưỡng vắng', 'người']]],
    ['thang', [['Tổng số lượt người bệnh điều trị', 'lượt'], ['Số ngày điều trị', 'ngày'], ['Điều dưỡng đi đào tạo', 'lượt'], ['Sự cố chuyên môn', 'vụ'], ['Phiếu khoa tự giám sát', 'phiếu']]]];
  await db.batch(L.flatMap(([l, a]) => a.map(([t, d], i) => db.prepare('INSERT INTO chi_so(loai,ten,don_vi_tinh,thu_tu) VALUES(?,?,?,?)').bind(l, t, d, i))));
}
