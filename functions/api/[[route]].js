import { SCHEMA, seed, seedChiSo } from '../../lib/schema.js';
const enc = new TextEncoder();
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const loi = (m, s = 400) => Object.assign(new Error(m), { status: s });
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hmac = async (key, data) => b64(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(data)));
const pbkdf2 = async (pw, salt, iter) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']), 256));
// Số vòng lặp thấp để vừa 10 ms CPU của gói Workers Free. Lên gói Paid thì đặt biến PBKDF2_ITER cao hơn (mỗi hash tự lưu số vòng của nó).
const ITER = (env) => +env.PBKDF2_ITER || 25000;
const bam = async (pw, it) => { const s = crypto.getRandomValues(new Uint8Array(16)); return `p1$${it}$${b64(s)}$${b64(await pbkdf2(pw, s, it))}`; };
const kiem = async (pw, h) => { const [, it, s, d] = h.split('$'); return b64(await pbkdf2(pw, unb64(s), +it)) === d; };
const chuan = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, '');
const VAITRO = ['admin', 'phong_dd', 'dd_truong', 'lanh_dao'];
const dvu = (u) => { if (u.vai_tro !== 'dd_truong') return null; if (!u.don_vi_id) throw loi('Tài khoản chưa gắn đơn vị', 403); return u.don_vi_id; };
const ghiOK = (u) => { if (u.vai_tro === 'lanh_dao') throw loi('Tài khoản chỉ có quyền xem', 403); };
const quan = (u) => { if (!['admin', 'phong_dd'].includes(u.vai_tro)) throw loi('Không đủ quyền', 403); };
const adm = (u) => { if (u.vai_tro !== 'admin') throw loi('Chỉ quản trị hệ thống được thực hiện', 403); };
const homNay = () => new Date(Date.now() + 252e5).toISOString().slice(0, 10);
const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results;
const cd = async (env, k) => (await one(env, 'SELECT gia_tri v FROM cai_dat WHERE khoa=?', k))?.v;

let khoiTao = false;
async function init(env) {
  if (khoiTao) return;
  let moi = false;
  try { await env.DB.prepare('SELECT 1 FROM cai_dat LIMIT 1').first(); } catch { moi = true; }
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  if (moi) await seed(env.DB);
  await seedChiSo(env.DB);
  khoiTao = true;
}
async function khoa(env) {
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  let v = await cd(env, 'secret');
  if (!v) { await env.DB.prepare("INSERT OR IGNORE INTO cai_dat VALUES('secret',?)").bind(b64(crypto.getRandomValues(new Uint8Array(32)))).run(); v = await cd(env, 'secret'); }
  return v;
}
const phien = async (env, u) => { const exp = Date.now() + 30 * 864e5; return `${u.id}.${exp}.${await hmac(await khoa(env), `${u.id}.${exp}`)}`; };
async function xacThuc(req, env) {
  const [id, exp, sig] = (req.headers.get('Authorization') || '').replace('Bearer ', '').split('.');
  if (!sig || +exp < Date.now() || (await hmac(await khoa(env), `${id}.${exp}`)) !== sig) return null;
  return one(env, 'SELECT id,ten_dn,ho_ten,vai_tro,don_vi_id FROM nguoi_dung WHERE id=? AND active=1', +id);
}
async function dsGS(env, u, lim) {
  const dv = dvu(u);
  return all(env, `SELECT g.id,g.ngay,g.cap,g.doi_tuong_ten,g.ti_le,g.ket_qua,g.nguoi_gs_ten,g.ghi_chu,g.chi_tiet,d.ten dv,q.ten qt FROM giam_sat g JOIN don_vi d ON d.id=g.don_vi_id JOIN quy_trinh q ON q.id=g.quy_trinh_id ${dv ? 'WHERE g.don_vi_id=?' : 'WHERE 1=1'} ORDER BY g.id DESC LIMIT ${lim}`, ...(dv ? [dv] : []));
}

const MIME = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', jpg: 'image/jpeg', png: 'image/png' };
const KEY = /^(anh|vb)\/[0-9a-f-]{36}\.[a-z]{3,4}$/;
const kho = (env) => { if (!env.TEP) throw loi('Chưa gắn kho lưu tệp R2 (binding TEP). Xem README.', 503); return env.TEP; };
const KYRE = { ngay: /^\d{4}-\d\d-\d\d$/, thang: /^\d{4}-\d\d$/ };
const HDL = ['dtlt', 'nckh', 'sang_kien'];
const NKMAP = {
  luu_don_vi: ['Lưu đơn vị', 'don_vi'], luu_nguoi_dung: ['Lưu người dùng', 'nguoi_dung'], doi_mat_khau: ['Đổi mật khẩu', 'nguoi_dung', () => ''],
  nhap_nhan_su: ['Nhập Excel nhân sự', 'nhan_su', (b, d) => `thêm ${d.them}, ghi đè ${d.ghi_de}, bỏ qua ${d.bo_qua}, lỗi ${d.loi.length}`],
  luu_giam_sat: ['Lập phiếu giám sát', 'giam_sat', (b, d) => `${b.doi_tuong_ten}, ${Math.round(d.ti_le)}%`],
  luu_quy_trinh: ['Lưu quy trình, bảng kiểm', 'quy_trinh'], xoa_quy_trinh: ['Xóa quy trình', 'quy_trinh'],
  luu_bao_cao: ['Lưu báo cáo', 'bao_cao', (b) => `${b.loai} ${b.ky}, ${b.nop || b.loai === 'ngay' ? 'đã nộp' : 'nháp'}`],
  duyet_bao_cao: ['Duyệt báo cáo', 'bao_cao', (b) => `${b.trang_thai === 'da_duyet' ? 'duyệt' : 'trả lại'}${b.ghi_chu ? ': ' + b.ghi_chu : ''}`],
  luu_chi_so: ['Sửa chỉ số báo cáo', 'chi_so', (b) => b.loai],
  luu_hoat_dong: ['Lưu mục đào tạo, NCKH, sáng kiến', 'hoat_dong'], xoa_hoat_dong: ['Xóa mục đào tạo, NCKH, sáng kiến', 'hoat_dong'],
  luu_van_ban: ['Tải văn bản lên', 'van_ban'], xoa_van_ban: ['Xóa văn bản', 'van_ban'],
  luu_cai_dat: ['Đổi tham số hệ thống', 'cai_dat', () => ''], sao_luu: ['Sao lưu Google Sheet', 'he_thong', (b, d) => d.thoi_diem],
};
const tomTat = (b) => [b.ho_ten, b.ten, b.tieu_de, b.ten_dn, b.ma, b.loai, b.ky].filter(Boolean).join(', ').slice(0, 200);
async function nk(env, u, hd, dt, id, ct) {
  try { await env.DB.prepare('INSERT INTO nhat_ky(thoi_diem,nguoi_id,nguoi_ten,hanh_dong,doi_tuong,doi_tuong_id,chi_tiet) VALUES(?,?,?,?,?,?,?)').bind(new Date(Date.now() + 252e5).toISOString().slice(0, 16).replace('T', ' '), u.id, u.ho_ten, hd, dt, id || null, String(ct || '').slice(0, 500)).run(); } catch {}
}
const NGHE = ['Bác sĩ', 'Điều dưỡng', 'Hộ sinh', 'Kỹ thuật viên', 'Hộ lý', 'Học viên, sinh viên', 'Khác'];
const PUBLIC = new Set(['trang_thai', 'khoi_tao', 'dang_nhap']);
const H = {
  async trang_thai({ env }) { return { da_khoi_tao: (await one(env, 'SELECT COUNT(*) n FROM nguoi_dung')).n > 0 }; },
  async khoi_tao({ env, b }) {
    if ((await one(env, 'SELECT COUNT(*) n FROM nguoi_dung')).n > 0) throw loi('Hệ thống đã được khởi tạo', 403);
    const ten = chuan(b.ten_dn);
    if (!ten || !b.ho_ten || !b.ten_bv) throw loi('Nhập đủ tên bệnh viện, họ tên và tên đăng nhập');
    if (!b.mat_khau || b.mat_khau.length < 6) throw loi('Mật khẩu tối thiểu 6 ký tự');
    await env.DB.prepare('INSERT INTO nguoi_dung(ten_dn,ho_ten,vai_tro,mat_khau) VALUES(?,?,?,?)').bind(ten, b.ho_ten.trim(), 'admin', await bam(b.mat_khau, ITER(env))).run();
    await env.DB.prepare("INSERT OR REPLACE INTO cai_dat VALUES('ten_bv',?)").bind(b.ten_bv.trim()).run();
    const u = await one(env, 'SELECT id,ten_dn,ho_ten,vai_tro,don_vi_id FROM nguoi_dung WHERE ten_dn=?', ten);
    return { token: await phien(env, u), user: u };
  },
  async dang_nhap({ env, b }) {
    // Khóa 15 phút sau 5 lần sai liên tiếp của cùng một tên đăng nhập.
    const ten = chuan(b.ten_dn).slice(0, 60), t = await one(env, 'SELECT so_lan,khoa_den FROM thu_dn WHERE ten_dn=?', ten);
    if (t && t.khoa_den > Date.now()) throw loi(`Đăng nhập sai nhiều lần. Thử lại sau ${Math.ceil((t.khoa_den - Date.now()) / 6e4)} phút`, 429);
    const r = await one(env, 'SELECT * FROM nguoi_dung WHERE ten_dn=? AND active=1', ten);
    if (!r || !(await kiem(String(b.mat_khau || ''), r.mat_khau))) {
      const n = (t?.so_lan || 0) + 1;
      await env.DB.prepare('INSERT OR REPLACE INTO thu_dn VALUES(?,?,?)').bind(ten, n >= 5 ? 0 : n, n >= 5 ? Date.now() + 9e5 : 0).run();
      throw loi('Sai tên đăng nhập hoặc mật khẩu', 401);
    }
    if (t) await env.DB.prepare('DELETE FROM thu_dn WHERE ten_dn=?').bind(ten).run();
    const { mat_khau, ...u } = r;
    return { token: await phien(env, u), user: u };
  },
  async toi({ u }) { return u; },
  async doi_mat_khau({ env, u, b }) {
    const r = await one(env, 'SELECT mat_khau FROM nguoi_dung WHERE id=?', u.id);
    if (!(await kiem(String(b.cu || ''), r.mat_khau))) throw loi('Mật khẩu hiện tại không đúng');
    if (!b.moi || b.moi.length < 6) throw loi('Mật khẩu mới tối thiểu 6 ký tự');
    await env.DB.prepare('UPDATE nguoi_dung SET mat_khau=? WHERE id=?').bind(await bam(b.moi, ITER(env)), u.id).run();
    return true;
  },
  async tai_khoi({ env, u }) {
    const cdt = Object.fromEntries((await all(env, "SELECT khoa,gia_tri FROM cai_dat WHERE khoa IN ('ten_bv','nguong','sao_luu_cuoi')")).map((r) => [r.khoa, r.gia_tri]));
    cdt.nguong = +cdt.nguong || 90;
    if (u.vai_tro === 'admin') cdt.sheets_url = (await cd(env, 'sheets_url')) || '';
    return { don_vi: await all(env, 'SELECT id,ma,ten,active FROM don_vi ORDER BY ma'), quy_trinh: await all(env, 'SELECT id,ten FROM quy_trinh ORDER BY id'), muc: await all(env, 'SELECT id,quy_trinh_id,stt,noi_dung,diem,quan_trong FROM muc ORDER BY quy_trinh_id,stt'), cai_dat: cdt };
  },
  async luu_cai_dat({ env, u, b }) {
    adm(u);
    const n = +b.nguong; if (!(n >= 1 && n <= 100)) throw loi('Ngưỡng đạt phải từ 1 đến 100');
    const set = (k, v) => env.DB.prepare('INSERT OR REPLACE INTO cai_dat VALUES(?,?)').bind(k, String(v));
    const l = [set('ten_bv', (b.ten_bv || '').trim() || 'Điều dưỡng số'), set('nguong', n), set('sheets_url', (b.sheets_url || '').trim())];
    if (b.sheets_khoa) l.push(set('sheets_khoa', b.sheets_khoa));
    await env.DB.batch(l); return true;
  },
  async luu_don_vi({ env, u, b }) {
    quan(u);
    const ma = String(b.ma || '').trim().toUpperCase(), ten = String(b.ten || '').trim();
    if (!ma || !ten) throw loi('Nhập mã và tên đơn vị');
    const act = String(b.active) === '0' ? 0 : 1;
    try {
      if (b.id) await env.DB.prepare('UPDATE don_vi SET ma=?,ten=?,active=? WHERE id=?').bind(ma, ten, act, +b.id).run();
      else await env.DB.prepare('INSERT INTO don_vi(ma,ten,active) VALUES(?,?,?)').bind(ma, ten, act).run();
    } catch { throw loi('Mã đơn vị đã tồn tại'); }
    return true;
  },
  async ds_nguoi_dung({ env, u }) { adm(u); return all(env, 'SELECT id,ten_dn,ho_ten,vai_tro,don_vi_id,active FROM nguoi_dung ORDER BY id'); },
  async luu_nguoi_dung({ env, u, b }) {
    adm(u);
    const ten = chuan(b.ten_dn);
    if (!ten || !b.ho_ten) throw loi('Thiếu tên đăng nhập hoặc họ tên');
    if (!VAITRO.includes(b.vai_tro)) throw loi('Vai trò không hợp lệ');
    if (b.vai_tro === 'dd_truong' && !b.don_vi_id) throw loi('ĐD trưởng cần gắn một đơn vị');
    const dv = b.don_vi_id ? +b.don_vi_id : null, act = String(b.active) === '0' ? 0 : 1;
    if (+b.id === u.id && (act === 0 || b.vai_tro !== 'admin')) throw loi('Không thể tự khóa hoặc hạ quyền chính mình');
    try {
      if (b.id) {
        let sql = 'UPDATE nguoi_dung SET ten_dn=?,ho_ten=?,vai_tro=?,don_vi_id=?,active=?'; const a = [ten, b.ho_ten.trim(), b.vai_tro, dv, act];
        if (b.mat_khau) { if (b.mat_khau.length < 6) throw loi('Mật khẩu tối thiểu 6 ký tự'); sql += ',mat_khau=?'; a.push(await bam(b.mat_khau, ITER(env))); }
        await env.DB.prepare(sql + ' WHERE id=?').bind(...a, +b.id).run();
      } else {
        if (!b.mat_khau || b.mat_khau.length < 6) throw loi('Mật khẩu tối thiểu 6 ký tự');
        await env.DB.prepare('INSERT INTO nguoi_dung(ten_dn,ho_ten,vai_tro,don_vi_id,mat_khau,active) VALUES(?,?,?,?,?,?)').bind(ten, b.ho_ten.trim(), b.vai_tro, dv, await bam(b.mat_khau, ITER(env)), act).run();
      }
    } catch (e) { throw e.status ? e : loi('Tên đăng nhập đã tồn tại'); }
    return true;
  },
  async ds_nhan_su({ env, u }) {
    const dv = dvu(u);
    return all(env, `SELECT n.*,d.ten dv FROM nhan_su n JOIN don_vi d ON d.id=n.don_vi_id ${dv ? 'WHERE n.don_vi_id=?' : ''} ORDER BY n.ho_ten`, ...(dv ? [dv] : []));
  },
  async luu_nhan_su({ env, u, b }) {
    ghiOK(u);
    const dv = dvu(u) ?? +b.don_vi_id, ten = String(b.ho_ten || '').trim();
    if (!dv) throw loi('Chọn đơn vị'); if (!ten) throw loi('Nhập họ tên');
    const a = [dv, ten, b.chuc_danh || '', b.trinh_do || '', String(b.sdt || '').trim(), String(b.cchn_so || '').trim(), b.cchn_het_han || '', b.trang_thai === 'Đã nghỉ' ? 'Đã nghỉ' : 'Đang làm'];
    if (b.id) {
      const cu = await one(env, 'SELECT * FROM nhan_su WHERE id=?', +b.id);
      if (!cu) throw loi('Không tìm thấy hồ sơ', 404);
      if (dvu(u) && cu.don_vi_id !== dvu(u)) throw loi('Không có quyền với hồ sơ này', 403);
      const K = ['don_vi_id', 'ho_ten', 'chuc_danh', 'trinh_do', 'sdt', 'cchn_so', 'cchn_het_han', 'trang_thai'], NH = { ho_ten: 'Họ tên', chuc_danh: 'Chức danh', trinh_do: 'Trình độ', cchn_so: 'Số CCHN', cchn_het_han: 'CCHN hết hạn', trang_thai: 'Trạng thái' };
      const dd = K.map((k, i) => [k, i]).filter(([k, i]) => String(cu[k] ?? '') !== String(a[i])).map(([k, i]) => (k === 'don_vi_id' ? 'chuyển đơn vị' : k === 'sdt' ? 'đổi SĐT' : `${NH[k]}: ${cu[k] || '(trống)'} → ${a[i] || '(trống)'}`));
      await env.DB.prepare('UPDATE nhan_su SET don_vi_id=?,ho_ten=?,chuc_danh=?,trinh_do=?,sdt=?,cchn_so=?,cchn_het_han=?,trang_thai=? WHERE id=?').bind(...a, +b.id).run();
      if (dd.length) await nk(env, u, 'Sửa hồ sơ nhân sự', 'nhan_su', +b.id, `${ten}: ${dd.join('; ')}`);
    } else {
      const r = await env.DB.prepare('INSERT INTO nhan_su(don_vi_id,ho_ten,chuc_danh,trinh_do,sdt,cchn_so,cchn_het_han,trang_thai) VALUES(?,?,?,?,?,?,?,?)').bind(...a).run();
      await nk(env, u, 'Thêm hồ sơ nhân sự', 'nhan_su', r.meta.last_row_id, ten);
    }
    return true;
  },
  async xoa_nhan_su({ env, u, b }) {
    ghiOK(u);
    const cu = await one(env, 'SELECT don_vi_id,ho_ten FROM nhan_su WHERE id=?', +b.id);
    if (!cu) throw loi('Không tìm thấy hồ sơ', 404);
    if (dvu(u) && cu.don_vi_id !== dvu(u)) throw loi('Không có quyền với hồ sơ này', 403);
    await env.DB.prepare('DELETE FROM nhan_su WHERE id=?').bind(+b.id).run();
    await nk(env, u, 'Xóa hồ sơ nhân sự', 'nhan_su', +b.id, cu.ho_ten); return true;
  },
  async ds_giam_sat({ env, u }) { return dsGS(env, u, 100); },
  async luu_giam_sat({ env, u, b }) {
    ghiOK(u);
    const dv = dvu(u) ?? +b.don_vi_id, ten = String(b.doi_tuong_ten || '').trim(), ngay = /^\d{4}-\d\d-\d\d$/.test(b.ngay) ? b.ngay : homNay();
    if (!dv || !(await one(env, 'SELECT 1 x FROM don_vi WHERE id=?', dv))) throw loi('Chọn đơn vị được giám sát');
    if (!ten) throw loi('Nhập tên người được giám sát');
    const muc = await all(env, 'SELECT id,stt,noi_dung,diem,quan_trong FROM muc WHERE quy_trinh_id=? ORDER BY stt', +b.quy_trinh_id);
    if (!muc.length) throw loi('Quy trình không có bảng kiểm');
    const kq = new Map((b.ket_qua_muc || []).map((x) => [+x.muc_id, +x.dat === 1]));
    const anh = new Map((b.ket_qua_muc || []).map((x) => [+x.muc_id, (Array.isArray(x.anh) ? x.anh : []).filter((k) => /^anh\/[0-9a-f-]{36}\.jpg$/.test(k)).slice(0, 6)]));
    if (muc.some((m) => !kq.has(m.id))) throw loi('Chưa chấm hết các mục');
    const mx = muc.reduce((s, m) => s + m.diem, 0), got = muc.reduce((s, m) => s + (kq.get(m.id) ? m.diem : 0), 0), p = mx ? (got * 100) / mx : 0;
    const ng = +(await cd(env, 'nguong')) || 90, hong = muc.some((m) => m.quan_trong && !kq.get(m.id));
    const ct = muc.map((m) => ({ stt: m.stt, nd: m.noi_dung, diem: m.diem, qt: m.quan_trong, dat: kq.get(m.id) ? 1 : 0, anh: anh.get(m.id) || [] }));
    const r = await env.DB.prepare('INSERT INTO giam_sat(don_vi_id,quy_trinh_id,cap,nguoi_gs_id,nguoi_gs_ten,doi_tuong_ten,ngay,tong_diem,ti_le,ket_qua,ghi_chu,chi_tiet) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(dv, +b.quy_trinh_id, dvu(u) ? 'don_vi' : 'phong', u.id, u.ho_ten, ten, ngay, got, p, p >= ng && !hong ? 'dat' : 'khong_dat', String(b.ghi_chu || '').slice(0, 500), JSON.stringify(ct)).run();
    return { id: r.meta.last_row_id, ti_le: p };
  },
  async tong_quan({ env, u }) {
    const dv = dvu(u), a = dv ? [dv] : [], T = "date('now','-30 days')";
    const gs = await one(env, `SELECT COUNT(*) n,COALESCE(SUM(g.ket_qua='dat'),0) d FROM giam_sat g WHERE g.ngay>=${T}${dv ? ' AND g.don_vi_id=?' : ''}`, ...a);
    const qt = await all(env, `SELECT q.ten,COUNT(g.id) n,COALESCE(AVG(g.ti_le),0) tb FROM quy_trinh q LEFT JOIN giam_sat g ON g.quy_trinh_id=q.id AND g.ngay>=${T}${dv ? ' AND g.don_vi_id=?' : ''} GROUP BY q.id ORDER BY q.id`, ...a);
    const ns = (await one(env, `SELECT COUNT(*) n FROM nhan_su WHERE trang_thai='Đang làm'${dv ? ' AND don_vi_id=?' : ''}`, ...a)).n;
    const cchn = await all(env, `SELECT n.id,n.ho_ten,n.cchn_het_han,d.ten dv FROM nhan_su n JOIN don_vi d ON d.id=n.don_vi_id WHERE n.trang_thai='Đang làm' AND n.cchn_het_han!='' AND n.cchn_het_han<=date('now','+60 days')${dv ? ' AND n.don_vi_id=?' : ''} ORDER BY n.cchn_het_han LIMIT 8`, ...a);
    const chua = (await all(env, `SELECT d.ten FROM don_vi d WHERE d.active=1${dv ? ' AND d.id=?' : ''} AND NOT EXISTS (SELECT 1 FROM bao_cao b WHERE b.loai='ngay' AND b.ky=? AND b.don_vi_id=d.id) ORDER BY d.ma LIMIT 8`, ...a, homNay())).map((x) => x.ten);
    return { gs, qt, ns, cchn, chua, gan: await dsGS(env, u, 5) };
  },
  async luu_quy_trinh({ env, u, b }) {
    quan(u);
    const ten = String(b.ten || '').trim(), ms = Array.isArray(b.muc) ? b.muc : [];
    if (!ten) throw loi('Nhập tên quy trình');
    if (!ms.length || ms.length > 60) throw loi('Bảng kiểm cần từ 1 đến 60 mục');
    if (ms.some((m) => !String(m.noi_dung || '').trim() || !(+m.diem > 0 && +m.diem <= 100))) throw loi('Mỗi mục cần nội dung và điểm lớn hơn 0');
    let id = +b.id;
    if (id) await env.DB.prepare('UPDATE quy_trinh SET ten=? WHERE id=?').bind(ten, id).run();
    else id = (await env.DB.prepare('INSERT INTO quy_trinh(ten) VALUES(?)').bind(ten).run()).meta.last_row_id;
    await env.DB.batch([env.DB.prepare('DELETE FROM muc WHERE quy_trinh_id=?').bind(id), ...ms.map((m, i) => env.DB.prepare('INSERT INTO muc(quy_trinh_id,stt,noi_dung,diem,quan_trong) VALUES(?,?,?,?,?)').bind(id, i + 1, String(m.noi_dung).trim().slice(0, 500), +m.diem, m.quan_trong ? 1 : 0))]);
    return { id };
  },
  async xoa_quy_trinh({ env, u, b }) {
    quan(u);
    const n = (await one(env, 'SELECT COUNT(*) n FROM giam_sat WHERE quy_trinh_id=?', +b.id)).n;
    if (n) throw loi(`Quy trình đã có ${n} phiếu giám sát nên không xóa được`);
    await env.DB.batch([env.DB.prepare('DELETE FROM muc WHERE quy_trinh_id=?').bind(+b.id), env.DB.prepare('DELETE FROM quy_trinh WHERE id=?').bind(+b.id)]);
    return true;
  },
  async nhap_nhan_su({ env, u, b }) {
    ghiOK(u);
    const rows = Array.isArray(b.rows) ? b.rows.slice(0, 100) : [], ghide = b.che_do === 'ghi_de', off = +b.bat_dau || 0, own = dvu(u);
    const dvs = new Map((await all(env, 'SELECT id,ma FROM don_vi')).map((d) => [d.ma, d.id]));
    const key = (d, t) => `${d}|${String(t).trim().toLowerCase().replace(/\s+/g, ' ')}`;
    const co = new Map((await all(env, own ? 'SELECT id,don_vi_id,ho_ten FROM nhan_su WHERE don_vi_id=?' : 'SELECT id,don_vi_id,ho_ten FROM nhan_su', ...(own ? [own] : []))).map((n) => [key(n.don_vi_id, n.ho_ten), n.id]));
    const st = [], r = { them: 0, ghi_de: 0, bo_qua: 0, loi: [] };
    rows.forEach((x, i) => {
      const ten = String(x.ho_ten || '').trim(), dong = `Dòng ${off + i + 2}`, dv = own ?? dvs.get(String(x.ma || '').trim().toUpperCase());
      if (!ten) return r.loi.push(`${dong}: thiếu họ tên`);
      if (!dv) return r.loi.push(`${dong}: không có mã đơn vị "${x.ma || ''}"`);
      const a = [dv, ten, String(x.chuc_danh || '').trim(), String(x.trinh_do || '').trim(), String(x.sdt || '').trim(), String(x.cchn_so || '').trim(), /^\d{4}-\d\d-\d\d$/.test(x.cchn_het_han) ? x.cchn_het_han : '', /^(đã nghỉ|da nghi)$/i.test(String(x.trang_thai || '').trim()) ? 'Đã nghỉ' : 'Đang làm'];
      const k = key(dv, ten), id = co.get(k);
      if (id === -1) return r.bo_qua++;
      if (id) {
        if (!ghide) return r.bo_qua++;
        st.push(env.DB.prepare('UPDATE nhan_su SET don_vi_id=?,ho_ten=?,chuc_danh=?,trinh_do=?,sdt=?,cchn_so=?,cchn_het_han=?,trang_thai=? WHERE id=?').bind(...a, id)); r.ghi_de++;
      } else {
        st.push(env.DB.prepare('INSERT INTO nhan_su(don_vi_id,ho_ten,chuc_danh,trinh_do,sdt,cchn_so,cchn_het_han,trang_thai) VALUES(?,?,?,?,?,?,?,?)').bind(...a)); co.set(k, -1); r.them++;
      }
    });
    if (st.length) await env.DB.batch(st);
    return r;
  },
  async ds_van_ban({ env }) { return all(env, 'SELECT * FROM van_ban ORDER BY id DESC LIMIT 300'); },
  async luu_van_ban({ env, u, b }) {
    quan(u);
    const tieu = String(b.tieu_de || '').trim();
    if (!tieu) throw loi('Nhập tiêu đề văn bản');
    if (!/^vb\/[0-9a-f-]{36}\.(pdf|docx?|xlsx?|pptx|jpg|png)$/.test(b.khoa || '') || !(await kho(env).head(b.khoa))) throw loi('Không thấy tệp đã tải lên');
    const ngay = /^\d{4}-\d\d-\d\d$/.test(b.ngay_ban_hanh) ? b.ngay_ban_hanh : '';
    await env.DB.prepare('INSERT INTO van_ban(tieu_de,loai,co_quan,so_hieu,ngay_ban_hanh,khoa,ten_tep,kich_thuoc,nguoi_tai_ten,ngay_tai) VALUES(?,?,?,?,?,?,?,?,?,?)')
      .bind(tieu.slice(0, 300), String(b.loai || 'Khác').slice(0, 60), String(b.co_quan || '').trim().slice(0, 200), String(b.so_hieu || '').trim().slice(0, 100), ngay, b.khoa, String(b.ten_tep || '').slice(0, 200), +b.kich_thuoc || 0, u.ho_ten, homNay()).run();
    return true;
  },
  async xoa_van_ban({ env, u, b }) {
    quan(u);
    const v = await one(env, 'SELECT khoa FROM van_ban WHERE id=?', +b.id);
    if (!v) throw loi('Không tìm thấy văn bản', 404);
    await env.DB.prepare('DELETE FROM van_ban WHERE id=?').bind(+b.id).run();
    try { await env.TEP?.delete(v.khoa); } catch {}
    return true;
  },
  async ds_bao_cao({ env, u, b }) {
    if (!KYRE[b.loai]?.test(b.ky)) throw loi('Kỳ báo cáo không hợp lệ');
    const dv = dvu(u);
    const chi_so = await all(env, 'SELECT id,ten,don_vi_tinh FROM chi_so WHERE loai=? AND active=1 ORDER BY thu_tu,id', b.loai);
    const dvs = await all(env, `SELECT id,ma,ten FROM don_vi WHERE active=1${dv ? ' AND id=?' : ''} ORDER BY ma`, ...(dv ? [dv] : []));
    const m = new Map((await all(env, 'SELECT id,don_vi_id,du_lieu,trang_thai,ghi_chu_duyet FROM bao_cao WHERE loai=? AND ky=?', b.loai, b.ky)).map((x) => [x.don_vi_id, x]));
    return { chi_so, don_vi: dvs.map((d) => { const x = m.get(d.id); return { ...d, bc_id: x?.id || 0, trang_thai: x?.trang_thai || 'chua', du_lieu: x ? JSON.parse(x.du_lieu || '{}') : {}, ghi_chu_duyet: x?.ghi_chu_duyet || '' }; }) };
  },
  async luu_bao_cao({ env, u, b }) {
    ghiOK(u);
    if (!KYRE[b.loai]?.test(b.ky)) throw loi('Kỳ báo cáo không hợp lệ');
    const dv = dvu(u) ?? +b.don_vi_id;
    if (!dv) throw loi('Chọn đơn vị');
    const dl = {};
    for (const c of await all(env, 'SELECT id FROM chi_so WHERE loai=? AND active=1', b.loai)) {
      const v = b.du_lieu?.[c.id]; if (v === '' || v == null) continue;
      const n = +v; if (!Number.isFinite(n) || n < 0) throw loi('Số liệu phải là số không âm');
      dl[c.id] = n;
    }
    const cu = await one(env, 'SELECT id,trang_thai FROM bao_cao WHERE loai=? AND don_vi_id=? AND ky=?', b.loai, dv, b.ky);
    if (cu?.trang_thai === 'da_duyet' && dvu(u)) throw loi('Báo cáo đã được duyệt, không sửa được');
    const ts = cu?.trang_thai === 'da_duyet' ? 'da_duyet' : b.loai === 'ngay' || b.nop ? 'da_nop' : 'nhap', tg = new Date(Date.now() + 252e5).toISOString().slice(0, 16).replace('T', ' ');
    if (cu) await env.DB.prepare("UPDATE bao_cao SET du_lieu=?,trang_thai=?,ghi_chu_duyet=CASE WHEN ?='da_duyet' THEN ghi_chu_duyet ELSE '' END,nguoi_tao_ten=?,cap_nhat=? WHERE id=?").bind(JSON.stringify(dl), ts, ts, u.ho_ten, tg, cu.id).run();
    else await env.DB.prepare('INSERT INTO bao_cao(loai,don_vi_id,ky,du_lieu,trang_thai,nguoi_tao_ten,cap_nhat) VALUES(?,?,?,?,?,?,?)').bind(b.loai, dv, b.ky, JSON.stringify(dl), ts, u.ho_ten, tg).run();
    return true;
  },
  async duyet_bao_cao({ env, u, b }) {
    quan(u);
    if (!['da_duyet', 'tra_lai'].includes(b.trang_thai)) throw loi('Trạng thái không hợp lệ');
    const r = await one(env, 'SELECT trang_thai FROM bao_cao WHERE id=?', +b.id);
    if (!r) throw loi('Không tìm thấy báo cáo', 404);
    if (r.trang_thai === 'nhap') throw loi('Báo cáo chưa được nộp');
    await env.DB.prepare('UPDATE bao_cao SET trang_thai=?,ghi_chu_duyet=? WHERE id=?').bind(b.trang_thai, String(b.ghi_chu || '').slice(0, 300), +b.id).run();
    return true;
  },
  async luu_chi_so({ env, u, b }) {
    quan(u);
    if (!KYRE[b.loai]) throw loi('Loại báo cáo không hợp lệ');
    const seen = new Set(), ds = (Array.isArray(b.dong) ? b.dong : []).map((s) => String(s).split('|')).map(([t, d]) => [String(t || '').trim().slice(0, 150), String(d || '').trim().slice(0, 30)]).filter(([t]) => t && !seen.has(t) && seen.add(t)).slice(0, 40);
    if (!ds.length) throw loi('Cần ít nhất một chỉ số');
    const cu = await all(env, 'SELECT id,ten FROM chi_so WHERE loai=?', b.loai), theoTen = new Map(cu.map((c) => [c.ten, c.id])), giu = new Set(), st = [];
    ds.forEach(([t, d], i) => { const id = theoTen.get(t); if (id) { giu.add(id); st.push(env.DB.prepare('UPDATE chi_so SET don_vi_tinh=?,thu_tu=?,active=1 WHERE id=?').bind(d, i, id)); } else st.push(env.DB.prepare('INSERT INTO chi_so(loai,ten,don_vi_tinh,thu_tu) VALUES(?,?,?,?)').bind(b.loai, t, d, i)); });
    cu.filter((c) => !giu.has(c.id)).forEach((c) => st.push(env.DB.prepare('UPDATE chi_so SET active=0 WHERE id=?').bind(c.id)));
    await env.DB.batch(st); return true;
  },
  async ds_hoat_dong({ env, u, b }) {
    if (!HDL.includes(b.loai)) throw loi('Loại báo cáo không hợp lệ');
    const dv = dvu(u), nam = /^\d{4}$/.test(b.nam) ? b.nam : homNay().slice(0, 4);
    return all(env, `SELECT h.*,d.ten dv FROM hoat_dong h JOIN don_vi d ON d.id=h.don_vi_id WHERE h.loai=? AND substr(h.ngay,1,4)=?${dv ? ' AND h.don_vi_id=?' : ''} ORDER BY h.ngay DESC,h.id DESC LIMIT 300`, b.loai, nam, ...(dv ? [dv] : []));
  },
  async luu_hoat_dong({ env, u, b }) {
    ghiOK(u);
    if (!HDL.includes(b.loai)) throw loi('Loại báo cáo không hợp lệ');
    const dv = dvu(u) ?? +b.don_vi_id, tieu = String(b.tieu_de || '').trim();
    if (!dv) throw loi('Chọn đơn vị'); if (!tieu) throw loi('Nhập tên nội dung');
    if (!/^\d{4}-\d\d-\d\d$/.test(b.ngay || '')) throw loi('Chọn ngày');
    const a = [dv, tieu.slice(0, 300), b.ngay, String(b.phan_loai || '').slice(0, 100), b.so_lieu === '' || b.so_lieu == null ? null : +b.so_lieu || 0, String(b.mo_ta || '').slice(0, 500)];
    if (b.id) {
      const cu = await one(env, 'SELECT don_vi_id FROM hoat_dong WHERE id=?', +b.id);
      if (!cu) throw loi('Không tìm thấy mục', 404);
      if (dvu(u) && cu.don_vi_id !== dvu(u)) throw loi('Không có quyền', 403);
      await env.DB.prepare('UPDATE hoat_dong SET don_vi_id=?,tieu_de=?,ngay=?,phan_loai=?,so_lieu=?,mo_ta=? WHERE id=?').bind(...a, +b.id).run();
    } else await env.DB.prepare('INSERT INTO hoat_dong(loai,don_vi_id,tieu_de,ngay,phan_loai,so_lieu,mo_ta,nguoi_tao_ten) VALUES(?,?,?,?,?,?,?,?)').bind(b.loai, ...a, u.ho_ten).run();
    return true;
  },
  async xoa_hoat_dong({ env, u, b }) {
    ghiOK(u);
    const cu = await one(env, 'SELECT don_vi_id FROM hoat_dong WHERE id=?', +b.id);
    if (!cu) throw loi('Không tìm thấy mục', 404);
    if (dvu(u) && cu.don_vi_id !== dvu(u)) throw loi('Không có quyền', 403);
    await env.DB.prepare('DELETE FROM hoat_dong WHERE id=?').bind(+b.id).run(); return true;
  },
  async ds_nhat_ky({ env, u, b }) {
    quan(u);
    const w = ['id<?'], a = [+b.truoc || 9e15];
    if (b.doi_tuong) { w.push('doi_tuong=?'); a.push(String(b.doi_tuong)); if (+b.doi_tuong_id) { w.push('doi_tuong_id=?'); a.push(+b.doi_tuong_id); } }
    return all(env, `SELECT id,thoi_diem,nguoi_ten,hanh_dong,doi_tuong,doi_tuong_id,chi_tiet FROM nhat_ky WHERE ${w.join(' AND ')} ORDER BY id DESC LIMIT 100`, ...a);
  },
  async ghi_vst({ env, u, b }) {
    ghiOK(u);
    const dv = dvu(u) ?? +b.don_vi_id, td = +b.thoi_diem, th = +b.thuc_hien === 1 ? 1 : 0;
    if (!dv || !(await one(env, 'SELECT 1 x FROM don_vi WHERE id=?', dv))) throw loi('Chọn khoa được quan sát');
    if (!NGHE.includes(b.nghe)) throw loi('Chọn đối tượng quan sát');
    if (!(td >= 1 && td <= 5)) throw loi('Chọn thời điểm từ 1 đến 5');
    const r = await env.DB.prepare('INSERT INTO ve_sinh_tay(don_vi_id,ngay,nghe,thoi_diem,thuc_hien,phuong_tien,nguoi_gs_id,nguoi_gs_ten) VALUES(?,?,?,?,?,?,?,?)').bind(dv, homNay(), b.nghe, td, th, th ? (b.phuong_tien === 'con' ? 'con' : 'xa_phong') : '', u.id, u.ho_ten).run();
    return { id: r.meta.last_row_id };
  },
  async huy_vst({ env, u, b }) { ghiOK(u); await env.DB.prepare('DELETE FROM ve_sinh_tay WHERE id=? AND nguoi_gs_id=?').bind(+b.id, u.id).run(); return true; },
  async tk_vst({ env, u }) {
    const dv = dvu(u), w = ` WHERE ngay>=date('now','-30 days')${dv ? ' AND don_vi_id=?' : ''}`, a = dv ? [dv] : [];
    const g = (c) => all(env, `SELECT ${c} k,COUNT(*) n,SUM(thuc_hien) d FROM ve_sinh_tay${w} GROUP BY ${c} ORDER BY ${c}`, ...a);
    return {
      tong: await one(env, `SELECT COUNT(*) n,COALESCE(SUM(thuc_hien),0) d FROM ve_sinh_tay${w}`, ...a), td: await g('thoi_diem'), nghe: await g('nghe'),
      dv: dv ? [] : await all(env, "SELECT d.ten k,COUNT(*) n,SUM(v.thuc_hien) d FROM ve_sinh_tay v JOIN don_vi d ON d.id=v.don_vi_id WHERE v.ngay>=date('now','-30 days') GROUP BY v.don_vi_id ORDER BY d.ma"),
      hom: (await one(env, 'SELECT COUNT(*) n FROM ve_sinh_tay WHERE ngay=? AND nguoi_gs_id=?', homNay(), u.id)).n,
    };
  },
  async sao_luu({ env, u }) {
    adm(u);
    const url = await cd(env, 'sheets_url');
    if (!url) throw loi('Chưa nhập liên kết Google Sheet trong Tham số hệ thống');
    const bang = {
      don_vi: await all(env, 'SELECT id,ma,ten,active FROM don_vi'),
      nhan_su: await all(env, 'SELECT n.id,d.ma don_vi,n.ho_ten,n.chuc_danh,n.trinh_do,n.sdt,n.cchn_so,n.cchn_het_han,n.trang_thai FROM nhan_su n JOIN don_vi d ON d.id=n.don_vi_id'),
      giam_sat: await all(env, 'SELECT g.id,g.ngay,d.ma don_vi,q.ten quy_trinh,g.cap,g.doi_tuong_ten,g.nguoi_gs_ten,g.tong_diem,g.ti_le,g.ket_qua,g.ghi_chu FROM giam_sat g JOIN don_vi d ON d.id=g.don_vi_id JOIN quy_trinh q ON q.id=g.quy_trinh_id ORDER BY g.id'),
    };
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ khoa: (await cd(env, 'sheets_khoa')) || '', bang }) });
    const t = (await r.text()).trim();
    if (!r.ok || t !== 'ok') throw loi('Google Sheet từ chối: ' + t.slice(0, 80));
    const tg = new Date(Date.now() + 252e5).toISOString().slice(0, 16).replace('T', ' ');
    await env.DB.prepare("INSERT OR REPLACE INTO cai_dat VALUES('sao_luu_cuoi',?)").bind(tg).run();
    return { thoi_diem: tg };
  },
};

export async function onRequestPost({ request, env, params }) {
  try {
    await init(env);
    const fn = params.route?.[0], h = H[fn];
    if (!h) return J({ loi: 'Không tìm thấy chức năng' }, 404);
    let u = null;
    if (!PUBLIC.has(fn)) { u = await xacThuc(request, env); if (!u) return J({ loi: 'Phiên đăng nhập hết hạn' }, 401); }
    const b = await request.json().catch(() => ({})), data = await h({ env, u, b }), m = NKMAP[fn];
    if (m) await nk(env, u, m[0], m[1], +b.id || data?.id, m[2] ? m[2](b, data) : tomTat(b));
    return J({ data });
  } catch (e) { return J({ loi: e.status ? e.message : 'Lỗi máy chủ' }, e.status || 500); }
}

const loiJ = (e) => J({ loi: e.status ? e.message : 'Lỗi máy chủ' }, e.status || 500);
export async function onRequestGet({ request, env, params }) {
  try {
    await init(env);
    const r = params.route || [];
    if (r[0] !== 'tep' || r.length !== 3) return J({ loi: 'Không tìm thấy' }, 404);
    if (!(await xacThuc(request, env))) return J({ loi: 'Phiên đăng nhập hết hạn' }, 401);
    const k = `${r[1]}/${r[2]}`;
    if (!KEY.test(k)) return J({ loi: 'Khóa tệp không hợp lệ' }, 400);
    const o = await kho(env).get(k);
    if (!o) return J({ loi: 'Không thấy tệp' }, 404);
    return new Response(o.body, { headers: { 'Content-Type': o.httpMetadata?.contentType || 'application/octet-stream', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': 'sandbox' } });
  } catch (e) { return loiJ(e); }
}
export async function onRequestPut({ request, env, params }) {
  try {
    await init(env);
    const r = params.route || [];
    if (r[0] !== 'tep' || r.length !== 2) return J({ loi: 'Không tìm thấy' }, 404);
    const u = await xacThuc(request, env);
    if (!u) return J({ loi: 'Phiên đăng nhập hết hạn' }, 401);
    const R = kho(env), len = +request.headers.get('Content-Length') || 0;
    if (r[1] === 'anh') {
      ghiOK(u);
      if (!len || len > 2.5e6) throw loi('Ảnh rỗng hoặc lớn hơn 2,5 MB');
      if (!(request.headers.get('Content-Type') || '').startsWith('image/jpeg')) throw loi('Chỉ nhận ảnh JPEG');
      const k = `anh/${crypto.randomUUID()}.jpg`;
      await R.put(k, request.body, { httpMetadata: { contentType: 'image/jpeg' } });
      return J({ data: { khoa: k } });
    }
    if (r[1] === 'van-ban') {
      quan(u);
      let ext = (new URL(request.url).searchParams.get('ten') || '').split('.').pop().toLowerCase();
      if (ext === 'jpeg') ext = 'jpg';
      if (!MIME[ext]) throw loi('Định dạng chưa hỗ trợ (pdf, doc, docx, xls, xlsx, pptx, jpg, png)');
      if (!len || len > 15e6) throw loi('Tệp rỗng hoặc lớn hơn 15 MB');
      const k = `vb/${crypto.randomUUID()}.${ext}`;
      await R.put(k, request.body, { httpMetadata: { contentType: MIME[ext] } });
      return J({ data: { khoa: k } });
    }
    return J({ loi: 'Không tìm thấy' }, 404);
  } catch (e) { return loiJ(e); }
}
