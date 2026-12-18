const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { u: null, tok: localStorage.getItem('tok'), dm: null, tab: 'tq' };
let G = {}, LG = [], LN = [], LD = [];
const VT = { admin: 'Quản trị hệ thống', phong_dd: 'Phòng Điều dưỡng', dd_truong: 'ĐD trưởng khoa', lanh_dao: 'Lãnh đạo' };
const ghi = () => S.u.vai_tro !== 'lanh_dao', ql = () => ['admin', 'phong_dd'].includes(S.u.vai_tro), ad = () => S.u.vai_tro === 'admin', kh = () => S.u.vai_tro === 'dd_truong';
const fmt = (d) => (d ? d.split('-').reverse().join('/') : '');
const hom = () => new Date(Date.now() + 252e5).toISOString().slice(0, 10);
const conLai = (d) => Math.ceil((new Date(d) - new Date(hom())) / 864e5);
const IC = { home: 'M3 11l9-8 9 8M5 10v10h14V10', check: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 14l2 2 4-4', users: 'M16 20v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M9.5 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7M21 20v-2a4 4 0 00-3-3.9M16 3.1a3.5 3.5 0 010 6.8', gear: 'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M14 4v4M8 10v4M16 16v4' };
IC.file = 'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h6';
const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[n]}"/></svg>`;
const ring = (p, s = 120, w = 12) => { const r = (s - w) / 2, c = 2 * Math.PI * r, col = p >= S.dm.cai_dat.nguong ? 'var(--ok)' : p >= 70 ? 'var(--warn)' : 'var(--bad)'; return `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${w}"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c * p) / 100} ${c}" transform="rotate(-90 ${s / 2} ${s / 2})"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="rn">${Math.round(p)}%</text></svg>`; };
const F = (n, l, v = '', t = 'text', o, ph = '', at = '') => `<label class="f"><span>${l}</span>${o ? `<select ${n ? `name="${n}"` : ''} ${at}>${o.map((x) => { const [a, b] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(a)}"${String(a) === String(v) ? ' selected' : ''}>${esc(b)}</option>`; }).join('')}</select>` : `<input ${n ? `name="${n}"` : ''} type="${t}" value="${esc(v)}" placeholder="${esc(ph)}" autocomplete="${t === 'password' ? 'current-password' : 'off'}" ${at}>`}</label>`;
const dvOpt = (ro) => [['', 'Chọn đơn vị'], ...S.dm.don_vi.filter((d) => d.active || ro).map((d) => [d.id, d.ten])];

async function api(fn, b = {}) {
  const r = await fetch('/api/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(S.tok ? { Authorization: 'Bearer ' + S.tok } : {}) }, body: JSON.stringify(b) });
  const j = await r.json().catch(() => ({ loi: 'Lỗi kết nối mạng' }));
  if (r.status === 401 && fn !== 'dang_nhap') { localStorage.removeItem('tok'); location.reload(); }
  if (!r.ok) throw new Error(j.loi || 'Có lỗi xảy ra');
  return j.data;
}
function toast(m, bad) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 3000); }
function sheet(html, full) { closeSheet(); const d = document.createElement('div'); d.className = 'sheet'; d.innerHTML = `<div class="sb${full ? ' full' : ''}"><div class="sh"><button data-a="dong" aria-label="Đóng">✕</button></div><div id="sbody">${html}</div></div>`; document.body.append(d); document.body.classList.add('lock'); }
function closeSheet() { $('.sheet')?.remove(); document.body.classList.remove('lock'); }

/* ---------- Đăng nhập / khởi tạo ---------- */
function loginView(da) {
  $('#app').innerHTML = `<div class="login"><div class="mark">${ic('check', 30)}</div><h1>${da ? 'Đăng nhập' : 'Thiết lập lần đầu'}</h1><p class="mu">${da ? 'Dùng tài khoản do quản trị viên cấp.' : 'Đặt tên bệnh viện và tạo tài khoản quản trị. Người tạo đầu tiên là quản trị hệ thống.'}</p><form data-s="${da ? 'login' : 'setup'}">${da ? '' : F('ten_bv', 'Tên bệnh viện') + F('ho_ten', 'Họ và tên')}${F('ten_dn', 'Tên đăng nhập')}${F('mat_khau', 'Mật khẩu', '', 'password')}<button class="btn pri wide">${da ? 'Đăng nhập' : 'Tạo và bắt đầu'}</button></form></div>`;
}
async function vao(r) { S.tok = r.token; localStorage.setItem('tok', r.token); S.u = r.user; await taiDM(); shell(); }
const taiDM = async () => { S.dm = await api('tai_khoi'); };

/* ---------- Khung chính ---------- */
function shell() {
  const tabs = [['tq', 'home', 'Tổng quan'], ['gs', 'check', 'Giám sát'], ['bc', 'chart', 'Báo cáo'], ['ns', 'users', 'Nhân sự'], ['cd', 'gear', 'Thêm']];
  $('#app').innerHTML = `<header class="top"><h1>${esc(S.dm.cai_dat.ten_bv || 'Điều dưỡng số')}</h1><small>${esc(S.u.ho_ten)}, ${VT[S.u.vai_tro]}</small></header><main id="v"></main><nav class="nav">${tabs.map((t) => `<button data-a="tab" data-t="${t[0]}">${ic(t[1])}${t[2]}</button>`).join('')}</nav>`;
  tab(S.tab);
}
async function tab(t) {
  S.tab = t; document.querySelectorAll('.nav button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  $('#v').innerHTML = '<p class="empty">Đang tải…</p>';
  try { const h = await VIEWS[t](); if (S.tab === t) $('#v').innerHTML = h; } catch (e) { $('#v').innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}
const pill = (k) => `<span class="pill ${k === 'dat' ? 'ok' : 'bad'}">${k === 'dat' ? 'Đạt' : 'Không đạt'}</span>`;
const gsRow = (g) => `<button class="row" data-a="xemgs" data-id="${g.id}"><div><b>${esc(g.qt)}</b><small>${esc(g.dv)}, ${esc(g.doi_tuong_ten)}, ${fmt(g.ngay)}</small></div><div class="rt"><b>${Math.round(g.ti_le)}%</b>${pill(g.ket_qua)}</div></button>`;

/* ---------- Các màn hình ---------- */
const VIEWS = {
  async tq() {
    const d = await api('tong_quan'); LG = d.gan; const p = d.gs.n ? (d.gs.d * 100) / d.gs.n : 0;
    return `<section class="hero">${ring(p, 128, 13)}<div><h2>${d.gs.n ? `${d.gs.d}/${d.gs.n} phiếu đạt` : 'Chưa có phiếu giám sát'}</h2><p class="mu">30 ngày gần nhất. Một phiếu đạt khi từ ${S.dm.cai_dat.nguong}% trở lên và không trượt mục quan trọng.</p>${ghi() ? '<button class="btn pri sm" data-a="moGS">Lập phiếu giám sát</button>' : ''}</div></section>
<div class="stat"><div><b>${d.ns}</b><small>nhân sự đang làm</small></div><div><b>${d.cchn.length}</b><small>CCHN sắp hết hạn</small></div></div>
${d.cchn.length ? '<h3>Cần chú ý</h3>' + d.cchn.map((c) => { const n = conLai(c.cchn_het_han); return `<div class="row"><div><b>${esc(c.ho_ten)}</b><small>${esc(c.dv)}, hạn ${fmt(c.cchn_het_han)}</small></div><span class="pill ${n < 0 ? 'bad' : 'warn'}">${n < 0 ? 'Đã hết hạn' : 'Còn ' + n + ' ngày'}</span></div>`; }).join('') : ''}
${d.chua.length ? '<h3>Chưa nộp báo cáo ngày hôm nay</h3>' + d.chua.map((t) => `<button class="row" data-a="bck" data-k="ngay"><div><b>${esc(t)}</b><small>Bấm để nộp báo cáo ngày</small></div><span class="pill warn">Chưa nộp</span></button>`).join('') : ''}<h3>Theo quy trình</h3>${d.qt.map((q) => `<div class="bar"><div><span>${esc(q.ten)}</span><small>${q.n} phiếu, TB ${Math.round(q.tb)}%</small></div><i style="--w:${Math.round(q.tb)}%"></i></div>`).join('')}
<h3>Phiếu gần đây</h3>${d.gan.length ? d.gan.map(gsRow).join('') : '<p class="empty">Chưa có phiếu nào. Lập phiếu đầu tiên để thấy số liệu tại đây.</p>'}`;
  },
  async gs() { LG = await api('ds_giam_sat'); return `${ghi() ? '<button class="btn pri wide" data-a="moGS">Lập phiếu giám sát mới</button>' : ''}${LG.length ? LG.map(gsRow).join('') : '<p class="empty">Chưa có phiếu giám sát.</p>'}`; },
  async ns() { LN = await api('ds_nhan_su'); return `<div class="tools"><input id="q" type="search" placeholder="Tìm theo tên hoặc số CCHN">${ghi() ? '<button class="btn pri" data-a="moNS" data-id="0">Thêm</button>' : ''}</div><div class="tools"><button class="btn" data-a="xuatNS">Xuất Excel</button>${ghi() ? '<button class="btn" data-a="moNhap">Nhập Excel</button>' : ''}</div><div id="ln">${nsList('')}</div>`; },
  async cd() {
    let h = `<div class="row"><div><b>${esc(S.u.ho_ten)}</b><small>${VT[S.u.vai_tro]}, ${esc(S.u.ten_dn)}</small></div></div><button class="row" data-a="tab" data-t="vb"><div><b>Kho văn bản</b><small>Văn bản pháp quy, quy trình, hướng dẫn</small></div></button>${ql() ? '<button class="row" data-a="moNK" data-dt="" data-id="0"><div><b>Nhật ký thay đổi</b><small>Ai đã sửa gì, vào lúc nào</small></div></button>' : ''}<button class="btn wide" data-a="mMK">Đổi mật khẩu</button><button class="btn wide" data-a="thoat">Đăng xuất</button><p class="mu">Cài lên màn hình chính: Android (Chrome) mở menu ⋮ rồi chọn Cài đặt ứng dụng; iPhone (Safari) bấm Chia sẻ rồi Thêm vào Màn hình chính.</p>`;
    if (ql()) h += `<h3>Đơn vị, khoa</h3>${S.dm.don_vi.map((d) => `<button class="row" data-a="moDV" data-id="${d.id}"><div><b>${esc(d.ten)}</b><small>Mã ${esc(d.ma)}${d.active ? '' : ', đã ẩn'}</small></div></button>`).join('') || '<p class="empty">Chưa có đơn vị. Thêm khoa đầu tiên để bắt đầu.</p>'}<button class="btn wide" data-a="moDV" data-id="0">Thêm đơn vị</button>`;
    if (ql()) h += `<h3>Quy trình và bảng kiểm</h3>${S.dm.quy_trinh.map((q) => `<button class="row" data-a="moQT" data-id="${q.id}"><div><b>${esc(q.ten)}</b><small>${S.dm.muc.filter((m) => m.quy_trinh_id === q.id).length} mục</small></div></button>`).join('')}<button class="btn wide" data-a="moQT" data-id="0">Thêm quy trình</button>`;
    if (ad()) {
      LD = await api('ds_nguoi_dung'); const c = S.dm.cai_dat;
      h += `<h3>Người dùng</h3>${LD.map((x) => `<button class="row" data-a="moND" data-id="${x.id}"><div><b>${esc(x.ho_ten)}</b><small>${esc(x.ten_dn)}, ${VT[x.vai_tro]}${x.active ? '' : ', đã khóa'}</small></div></button>`).join('')}<button class="btn wide" data-a="moND" data-id="0">Thêm người dùng</button>
<h3>Tham số hệ thống</h3><form class="card" data-s="cdat">${F('ten_bv', 'Tên bệnh viện', c.ten_bv)}${F('nguong', 'Ngưỡng đạt của phiếu giám sát (%)', c.nguong, 'number')}${F('sheets_url', 'Liên kết Google Sheet (Apps Script)', c.sheets_url, 'url', 0, 'https://script.google.com/…')}${F('sheets_khoa', 'Khóa sao lưu', '', 'password', 0, 'Để trống nếu giữ nguyên')}<button class="btn pri wide">Lưu tham số</button></form>
<h3>Sao lưu</h3><div class="card"><p class="mu" style="margin-top:0">Gửi toàn bộ đơn vị, nhân sự và phiếu giám sát sang Google Sheet. Bản trước trong Sheet bị ghi đè.${c.sao_luu_cuoi ? ` Lần gần nhất: ${esc(c.sao_luu_cuoi)}.` : ''}</p><button class="btn wide" data-a="saoLuu">Sao lưu sang Google Sheet</button></div>`;
    }
    return h;
  },
};
const nsList = (q) => { q = q.toLowerCase(); const l = LN.filter((n) => (n.ho_ten + n.cchn_so).toLowerCase().includes(q)); return l.length ? l.map((n) => { const c = n.cchn_het_han ? conLai(n.cchn_het_han) : null; return `<button class="row" data-a="moNS" data-id="${n.id}"><div><b>${esc(n.ho_ten)}</b><small>${esc(n.chuc_danh || 'Chưa nhập chức danh')}, ${esc(n.dv)}${n.trang_thai !== 'Đang làm' ? ', đã nghỉ' : ''}</small></div>${c !== null && c <= 60 ? `<span class="pill ${c < 0 ? 'bad' : 'warn'}">${c < 0 ? 'CCHN hết hạn' : 'CCHN còn ' + c + ' ngày'}</span>` : ''}</button>`; }).join('') : '<p class="empty">Không có hồ sơ phù hợp.</p>'; };

/* ---------- Phiếu giám sát ---------- */
const mucQT = () => S.dm.muc.filter((m) => m.quy_trinh_id == G.qt);
function tinh() {
  const l = mucQT(), mx = l.reduce((s, m) => s + m.diem, 0), got = l.reduce((s, m) => s + (G.kq[m.id] === 1 ? m.diem : 0), 0), p = mx ? (got * 100) / mx : 0;
  const hong = l.some((m) => m.quan_trong && G.kq[m.id] !== 1);
  return { l, p, da: l.filter((m) => m.id in G.kq).length, tot: l.length, dat: p >= S.dm.cai_dat.nguong && !hong, hong };
}
const gsHead = () => { const t = tinh(); return t.tot ? `${ring(t.p, 64, 8)}<div><b>${t.da}/${t.tot} mục đã chấm</b><br><small class="${t.da < t.tot ? '' : t.dat ? 'okt' : 'badt'}">${t.da < t.tot ? 'Chấm hết các mục để lưu phiếu' : t.dat ? 'Đạt' : t.hong && t.p >= S.dm.cai_dat.nguong ? 'Không đạt: có mục quan trọng chưa đạt' : 'Không đạt'}</small></div>` : '<small>Chọn quy trình để bắt đầu chấm</small>'; };
const itemH = (m, i) => `<div class="it" id="m${m.id}"><p>${i + 1}. ${esc(m.noi_dung)}${m.quan_trong ? '<em>Mục quan trọng</em>' : ''}</p><div class="yn"><button data-a="kq" data-id="${m.id}" data-v="1" class="${G.kq[m.id] === 1 ? 'on ok' : ''}">Đạt</button><button data-a="kq" data-id="${m.id}" data-v="0" class="${G.kq[m.id] === 0 ? 'on bad' : ''}">Không đạt</button></div>${phH(m)}</div>`;
function gsDraw() {
  $('#sbody').innerHTML = `<div class="gh" id="gh">${gsHead()}</div>${F('', 'Khoa được giám sát', G.dv, 'text', dvOpt(), '', `data-g="dv" ${kh() ? 'disabled' : ''}`)}${F('', 'Quy trình kỹ thuật', G.qt, 'text', [['', 'Chọn quy trình'], ...S.dm.quy_trinh.map((q) => [q.id, q.ten])], '', 'data-g="qt"')}${F('', 'Người được giám sát', G.ten, 'text', 0, 'Họ tên điều dưỡng', 'data-g="ten"')}${F('', 'Ngày giám sát', G.ngay, 'date', 0, '', 'data-g="ngay"')}${tinh().l.map(itemH).join('')}<label class="f"><span>Ghi chú</span><textarea data-g="ghi" rows="2">${esc(G.ghi)}</textarea></label><button class="btn pri wide" data-a="luuGS">Lưu phiếu</button>`; loadImgs($('#sbody'));
}

/* ---------- Hành động ---------- */
const ACT = {
  dong: closeSheet,
  tab: (d) => tab(d.t),
  thoat() { localStorage.removeItem('tok'); location.reload(); },
  moGS() { G = { dv: kh() ? S.u.don_vi_id : '', qt: '', ten: '', ngay: hom(), ghi: '', kq: {}, anh: {} }; sheet('', true); gsDraw(); },
  kq(d) { G.kq[d.id] = +d.v; const m = S.dm.muc.find((x) => x.id == d.id); $('#m' + d.id).outerHTML = itemH(m, mucQT().indexOf(m)); loadImgs($('#m' + d.id)); $('#gh').innerHTML = gsHead(); },
  async luuGS(_, b) {
    const t = tinh();
    if (!G.dv) return toast('Chọn khoa được giám sát', 1); if (!G.qt) return toast('Chọn quy trình', 1);
    if (!G.ten.trim()) return toast('Nhập tên người được giám sát', 1); if (t.da < t.tot) return toast('Còn ' + (t.tot - t.da) + ' mục chưa chấm', 1);
    b.disabled = true;
    try { const r = await api('luu_giam_sat', { don_vi_id: G.dv, quy_trinh_id: G.qt, doi_tuong_ten: G.ten, ngay: G.ngay, ghi_chu: G.ghi, ket_qua_muc: t.l.map((m) => ({ muc_id: m.id, dat: G.kq[m.id], anh: G.anh[m.id] || [] })) }); closeSheet(); toast(`Đã lưu phiếu, đạt ${Math.round(r.ti_le)}%`); tab(S.tab); } catch (e) { toast(e.message, 1); b.disabled = false; }
  },
  xemgs(d) {
    const g = LG.find((x) => x.id == d.id), ct = JSON.parse(g.chi_tiet || '[]');
    sheet(`<div class="gh">${ring(g.ti_le, 64, 8)}<div><b>${esc(g.qt)}</b><br><small>${esc(g.dv)}, ${esc(g.doi_tuong_ten)}, ${fmt(g.ngay)}</small></div></div><p>${pill(g.ket_qua)} <small>${g.cap === 'phong' ? 'Phòng Điều dưỡng giám sát' : 'Khoa tự giám sát'}, người chấm: ${esc(g.nguoi_gs_ten)}</small></p>${ct.map((m) => `<div class="row"><div><b>${m.stt}. ${esc(m.nd)}</b>${m.qt ? '<small>Mục quan trọng</small>' : ''}</div><span class="pill ${m.dat ? 'ok' : 'bad'}">${m.dat ? 'Đạt' : 'Không đạt'}</span></div>${anhH(m)}`).join('')}${g.ghi_chu ? `<p class="mu">Ghi chú: ${esc(g.ghi_chu)}</p>` : ''}<button class="btn wide" data-a="inGS" data-id="${g.id}">In phiếu hoặc lưu PDF</button>`); loadImgs($('#sbody'));
  },
  moNS(d) {
    if (!ghi()) return; const n = LN.find((x) => x.id == d.id) || {};
    sheet(`<h2>${n.id ? 'Hồ sơ nhân sự' : 'Thêm nhân sự'}</h2><form data-s="ns"><input type="hidden" name="id" value="${n.id || ''}">${F('ho_ten', 'Họ và tên', n.ho_ten)}${kh() ? '' : F('don_vi_id', 'Đơn vị', n.don_vi_id, 'text', dvOpt())}${F('chuc_danh', 'Chức danh', n.chuc_danh, 'text', ['', 'Điều dưỡng', 'Hộ sinh', 'Kỹ thuật viên', 'Điều dưỡng trưởng', 'Hộ lý'])}${F('trinh_do', 'Trình độ', n.trinh_do, 'text', ['', 'Trung cấp', 'Cao đẳng', 'Đại học', 'Sau đại học'])}${F('sdt', 'Số điện thoại', n.sdt, 'tel')}${F('cchn_so', 'Số CCHN', n.cchn_so)}${F('cchn_het_han', 'CCHN hết hạn ngày', n.cchn_het_han, 'date')}${F('trang_thai', 'Trạng thái', n.trang_thai || 'Đang làm', 'text', ['Đang làm', 'Đã nghỉ'])}<button class="btn pri wide">Lưu hồ sơ</button>${n.id && ql() ? `<button type="button" class="btn wide" data-a="moNK" data-dt="nhan_su" data-id="${n.id}">Lịch sử thay đổi</button>` : ''}${n.id ? `<button type="button" class="btn bad wide" data-a="xoaNS" data-id="${n.id}">Xóa hồ sơ</button>` : ''}</form>`);
  },
  async xoaNS(d) { if (!confirm('Xóa hồ sơ này? Không hoàn tác được.')) return; try { await api('xoa_nhan_su', { id: d.id }); closeSheet(); toast('Đã xóa hồ sơ'); tab('ns'); } catch (e) { toast(e.message, 1); } },
  moDV(d) { const x = S.dm.don_vi.find((y) => y.id == d.id) || {}; sheet(`<h2>${x.id ? 'Sửa đơn vị' : 'Thêm đơn vị'}</h2><form data-s="dv"><input type="hidden" name="id" value="${x.id || ''}">${F('ma', 'Mã đơn vị', x.ma)}${F('ten', 'Tên đơn vị', x.ten)}${F('active', 'Trạng thái', x.id ? x.active : 1, 'text', [[1, 'Đang dùng'], [0, 'Đã ẩn']])}<button class="btn pri wide">Lưu đơn vị</button></form>`); },
  moND(d) {
    const x = LD.find((y) => y.id == d.id) || {};
    sheet(`<h2>${x.id ? 'Sửa người dùng' : 'Thêm người dùng'}</h2><form data-s="nd"><input type="hidden" name="id" value="${x.id || ''}">${F('ten_dn', 'Tên đăng nhập', x.ten_dn)}${F('ho_ten', 'Họ và tên', x.ho_ten)}${F('vai_tro', 'Vai trò', x.vai_tro || 'dd_truong', 'text', Object.entries(VT))}${F('don_vi_id', 'Đơn vị (bắt buộc với ĐD trưởng)', x.don_vi_id || '', 'text', dvOpt(1))}${F('mat_khau', x.id ? 'Mật khẩu mới' : 'Mật khẩu', '', 'password', 0, x.id ? 'Để trống nếu giữ nguyên' : 'Tối thiểu 6 ký tự')}${F('active', 'Trạng thái', x.id ? x.active : 1, 'text', [[1, 'Đang dùng'], [0, 'Đã khóa']])}<button class="btn pri wide">Lưu người dùng</button></form>`);
  },
  mMK() { sheet(`<h2>Đổi mật khẩu</h2><form data-s="mk">${F('cu', 'Mật khẩu hiện tại', '', 'password')}${F('moi', 'Mật khẩu mới', '', 'password', 0, 'Tối thiểu 6 ký tự')}<button class="btn pri wide">Đổi mật khẩu</button></form>`); },
  async saoLuu(_, b) { b.disabled = true; b.textContent = 'Đang sao lưu…'; try { const r = await api('sao_luu'); S.dm.cai_dat.sao_luu_cuoi = r.thoi_diem; toast('Đã sao lưu sang Google Sheet'); tab('cd'); } catch (e) { toast(e.message, 1); b.disabled = false; b.textContent = 'Sao lưu sang Google Sheet'; } },
};
/* ---------- Soạn bảng kiểm ---------- */
let E = {}, IMP = null;
const eRow = (m, i, n) => `<div class="it"><label class="f"><span>Mục ${i + 1}</span><textarea rows="2" data-e="noi_dung" data-i="${i}">${esc(m.noi_dung)}</textarea></label><div class="tools"><input type="number" min="0.5" step="0.5" value="${esc(m.diem)}" data-e="diem" data-i="${i}" aria-label="Điểm của mục ${i + 1}"><label class="chk"><input type="checkbox" data-e="quan_trong" data-i="${i}" ${m.quan_trong ? 'checked' : ''}>Quan trọng</label></div><div class="tools"><button type="button" class="btn" data-a="eLen" data-i="${i}" ${i ? '' : 'disabled'}>Lên</button><button type="button" class="btn" data-a="eXuong" data-i="${i}" ${i < n - 1 ? '' : 'disabled'}>Xuống</button><button type="button" class="btn bad" data-a="eXoa" data-i="${i}">Xóa</button></div></div>`;
const eDraw = () => { $('#sbody').innerHTML = `<h2>${E.id ? 'Sửa bảng kiểm' : 'Thêm quy trình'}</h2>${F('', 'Tên quy trình', E.ten, 'text', 0, '', 'data-e="ten"')}<p class="mu">Mỗi mục có điểm riêng. Mục quan trọng mà không đạt thì cả phiếu không đạt.</p>${E.muc.map((m, i) => eRow(m, i, E.muc.length)).join('')}<button type="button" class="btn wide" data-a="eThem">Thêm mục</button><button type="button" class="btn pri wide" data-a="luuQT">Lưu bảng kiểm</button>${E.id ? '<button type="button" class="btn bad wide" data-a="xoaQT">Xóa quy trình</button>' : ''}`; };

/* ---------- Excel nhân sự ---------- */
const loadX = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('Không tải được thư viện Excel. Kiểm tra kết nối mạng.')); document.head.append(s); });
const bo = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
const COT = { madonvi: 'ma', makhoa: 'ma', hoten: 'ho_ten', hovaten: 'ho_ten', chucdanh: 'chuc_danh', trinhdo: 'trinh_do', sdt: 'sdt', sodienthoai: 'sdt', socchn: 'cchn_so', cchn: 'cchn_so', cchnhethan: 'cchn_het_han', trangthai: 'trang_thai' };
const ngayISO = (v) => { if (v instanceof Date) return new Date(v.getTime() - v.getTimezoneOffset() * 6e4 + 432e5).toISOString().slice(0, 10); const s = String(v ?? '').trim(); let m; if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/))) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return ''; };
function docDong(r) { const o = {}; for (const k in r) { const f = COT[bo(k)]; if (f) o[f] = r[k]; } o.ho_ten = String(o.ho_ten ?? '').trim(); o.cchn_het_han = ngayISO(o.cchn_het_han); let p = String(o.sdt ?? '').trim(); if (/^\d{9}$/.test(p)) p = '0' + p; o.sdt = p; for (const k of ['ma', 'chuc_danh', 'trinh_do', 'cchn_so', 'trang_thai']) o[k] = String(o[k] ?? '').trim(); return o; }
async function docTep(f) {
  if (!f) return; const x = $('#xem'); x.innerHTML = '<p class="mu">Đang đọc file…</p>';
  try {
    await loadX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
    IMP = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }).map(docDong).filter((r) => r.ho_ten);
    x.innerHTML = IMP.length ? `<div class="card"><b>${IMP.length} dòng hợp lệ</b><br><small>Dòng thiếu họ tên đã bị bỏ qua.</small></div><button class="btn pri wide" data-a="nhapNS">Nhập ${IMP.length} hồ sơ</button>` : '<p class="empty">Không đọc được dòng nào. Hãy dùng đúng tiêu đề cột như file xuất từ app.</p>';
  } catch (e) { x.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}
Object.assign(ACT, {
  moQT(d) { const q = S.dm.quy_trinh.find((x) => x.id == d.id); E = q ? { id: q.id, ten: q.ten, muc: S.dm.muc.filter((m) => m.quy_trinh_id == q.id).map((m) => ({ noi_dung: m.noi_dung, diem: m.diem, quan_trong: m.quan_trong })) } : { id: 0, ten: '', muc: [{ noi_dung: '', diem: 1, quan_trong: 0 }] }; sheet('', true); eDraw(); },
  eThem() { E.muc.push({ noi_dung: '', diem: 1, quan_trong: 0 }); eDraw(); },
  eXoa(d) { E.muc.splice(+d.i, 1); eDraw(); },
  eLen(d) { const i = +d.i; [E.muc[i - 1], E.muc[i]] = [E.muc[i], E.muc[i - 1]]; eDraw(); },
  eXuong(d) { const i = +d.i; [E.muc[i + 1], E.muc[i]] = [E.muc[i], E.muc[i + 1]]; eDraw(); },
  async luuQT(_, b) {
    if (!E.ten.trim()) return toast('Nhập tên quy trình', 1);
    if (!E.muc.length || E.muc.some((m) => !String(m.noi_dung).trim())) return toast('Mỗi mục cần có nội dung', 1);
    if (E.muc.some((m) => !(+m.diem > 0))) return toast('Điểm của mỗi mục phải lớn hơn 0', 1);
    b.disabled = true;
    try { await api('luu_quy_trinh', { id: E.id, ten: E.ten, muc: E.muc.map((m) => ({ noi_dung: String(m.noi_dung).trim(), diem: +m.diem, quan_trong: m.quan_trong ? 1 : 0 })) }); await taiDM(); closeSheet(); toast('Đã lưu bảng kiểm'); tab('cd'); } catch (e) { toast(e.message, 1); b.disabled = false; }
  },
  async xoaQT() { if (!confirm('Xóa quy trình này?')) return; try { await api('xoa_quy_trinh', { id: E.id }); await taiDM(); closeSheet(); toast('Đã xóa quy trình'); tab('cd'); } catch (e) { toast(e.message, 1); } },
  async xuatNS() {
    try {
      await loadX(); const ma = Object.fromEntries(S.dm.don_vi.map((d) => [d.id, d.ma]));
      const rows = LN.map((n) => ({ 'Mã đơn vị': ma[n.don_vi_id] || '', 'Họ và tên': n.ho_ten, 'Chức danh': n.chuc_danh, 'Trình độ': n.trinh_do, 'Số điện thoại': n.sdt, 'Số CCHN': n.cchn_so, 'CCHN hết hạn': n.cchn_het_han, 'Trạng thái': n.trang_thai }));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{ 'Mã đơn vị': '', 'Họ và tên': '', 'Chức danh': '', 'Trình độ': '', 'Số điện thoại': '', 'Số CCHN': '', 'CCHN hết hạn': '', 'Trạng thái': 'Đang làm' }]), 'Nhân sự'); XLSX.writeFile(wb, `nhan-su-${hom()}.xlsx`);
    } catch (e) { toast(e.message, 1); }
  },
  moNhap() { IMP = null; sheet(`<h2>Nhập hồ sơ từ Excel</h2><p class="mu">Dùng file xuất từ nút Xuất Excel. Cột bắt buộc: Họ và tên${kh() ? '' : ' và Mã đơn vị'}.</p>${F('', 'Khi trùng họ tên trong cùng đơn vị', 'bo_qua', 'text', [['bo_qua', 'Bỏ qua dòng trùng'], ['ghi_de', 'Ghi đè hồ sơ cũ']], '', 'id="cdo"')}<label class="f"><span>Chọn file (.xlsx, .xls, .csv)</span><input type="file" id="tep" accept=".xlsx,.xls,.csv"></label><div id="xem"></div>`); },
  async nhapNS(_, b) {
    b.disabled = true; const che = $('#cdo').value, t = { them: 0, ghi_de: 0, bo_qua: 0, loi: [] };
    try {
      for (let i = 0; i < IMP.length; i += 100) { b.textContent = `Đang nhập ${Math.min(i + 100, IMP.length)}/${IMP.length}…`; const r = await api('nhap_nhan_su', { rows: IMP.slice(i, i + 100), che_do: che, bat_dau: i }); t.them += r.them; t.ghi_de += r.ghi_de; t.bo_qua += r.bo_qua; t.loi.push(...r.loi); }
      closeSheet(); toast(`Thêm ${t.them}, ghi đè ${t.ghi_de}, bỏ qua ${t.bo_qua}${t.loi.length ? ', lỗi ' + t.loi.length : ''}`); if (t.loi.length) alert(t.loi.slice(0, 10).join('\n')); tab('ns');
    } catch (e) { toast(e.message, 1); b.disabled = false; b.textContent = 'Nhập lại'; }
  },
});

/* ---------- Ảnh minh chứng và kho văn bản ---------- */
IC.file = 'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h6';
let LV = [];
const IMG = new Map(), auth = () => ({ Authorization: 'Bearer ' + S.tok });
async function tepBlob(k) { if (IMG.has(k)) return IMG.get(k); const r = await fetch('/api/tep/' + k, { headers: auth() }); if (!r.ok) throw new Error('Không tải được tệp'); const u = URL.createObjectURL(await r.blob()); IMG.set(k, u); return u; }
function loadImgs(root) { root.querySelectorAll('img[data-k]:not([src])').forEach(async (i) => { try { i.src = await tepBlob(i.dataset.k); } catch { i.alt = 'Không tải được ảnh'; } }); }
async function nen(f) { let bm; try { bm = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { bm = await createImageBitmap(f); } const s = Math.min(1, 1280 / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.72)); }
const phH = (m) => { const l = G.anh[m.id] || []; return `<div class="ph">${l.map((k) => `<span class="th"><img data-k="${k}" alt="Ảnh minh chứng"><button type="button" data-a="xoaAnh" data-id="${m.id}" data-k="${k}" aria-label="Bỏ ảnh">✕</button></span>`).join('')}${l.length < 6 ? `<label class="btn">Chụp<input type="file" accept="image/*" capture="environment" data-up="${m.id}" hidden></label><label class="btn">Chọn ảnh<input type="file" accept="image/*" multiple data-up="${m.id}" hidden></label>` : ''}</div>`; };
const anhH = (m) => (m.anh || []).length ? `<div class="ph">${m.anh.map((k) => `<button class="th" data-a="phong" data-k="${k}"><img data-k="${k}" alt="Ảnh minh chứng"></button>`).join('')}</div>` : '';
async function themAnh(id, files) {
  const l = (G.anh[id] = G.anh[id] || []); toast('Đang tải ảnh lên…');
  for (const f of [...files].slice(0, 6 - l.length)) {
    try { const b = await nen(f), r = await fetch('/api/tep/anh', { method: 'PUT', headers: { 'Content-Type': 'image/jpeg', ...auth() }, body: b }), j = await r.json(); if (!r.ok) throw new Error(j.loi || 'Không tải được ảnh lên'); IMG.set(j.data.khoa, URL.createObjectURL(b)); l.push(j.data.khoa); } catch (e) { toast(e.message, 1); }
  }
  const m = S.dm.muc.find((x) => x.id == id); $('#m' + id).outerHTML = itemH(m, mucQT().indexOf(m)); loadImgs($('#m' + id));
}
async function taiTep(k, ten) { const a = document.createElement('a'); a.href = await tepBlob(k); a.download = ten; a.target = '_blank'; document.body.append(a); a.click(); a.remove(); }
const kb = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');
const vbList = (q) => { q = q.toLowerCase(); const l = LV.filter((v) => (v.tieu_de + v.so_hieu + v.co_quan).toLowerCase().includes(q)); return l.length ? l.map((v) => `<button class="row" data-a="xemVB" data-id="${v.id}"><div><b>${esc(v.tieu_de)}</b><small>${esc(v.loai)}${v.so_hieu ? ', ' + esc(v.so_hieu) : ''}${v.ngay_ban_hanh ? ', ' + fmt(v.ngay_ban_hanh) : ''}</small></div><small>${kb(v.kich_thuoc)}</small></button>`).join('') : `<p class="empty">Chưa có văn bản nào.${ql() ? ' Bấm Tải lên để thêm văn bản đầu tiên.' : ''}</p>`; };
Object.assign(VIEWS, { async vb() { LV = await api('ds_van_ban'); return `<div class="tools"><input id="qv" type="search" placeholder="Tìm văn bản">${ql() ? '<button class="btn pri" data-a="moVB">Tải lên</button>' : ''}</div><div id="lv">${vbList('')}</div>`; } });
Object.assign(ACT, {
  xoaAnh(d) { G.anh[d.id] = G.anh[d.id].filter((k) => k !== d.k); const m = S.dm.muc.find((x) => x.id == d.id); $('#m' + d.id).outerHTML = itemH(m, mucQT().indexOf(m)); loadImgs($('#m' + d.id)); },
  phong(d) { const l = document.createElement('div'); l.className = 'lb'; l.dataset.a = 'dongLb'; l.innerHTML = `<img data-k="${d.k}" alt="Ảnh minh chứng">`; document.body.append(l); loadImgs(l); },
  dongLb: (_, el) => el.remove(),
  moVB() { sheet(`<h2>Tải văn bản lên</h2><form data-s="vbup">${F('tieu_de', 'Tiêu đề')}${F('loai', 'Loại văn bản', 'Quyết định', 'text', ['Luật, nghị định', 'Thông tư', 'Quyết định', 'Quy trình, hướng dẫn', 'Công văn', 'Khác'])}${F('co_quan', 'Cơ quan ban hành')}${F('so_hieu', 'Số hiệu')}${F('ngay_ban_hanh', 'Ngày ban hành', '', 'date')}<label class="f"><span>Tệp (PDF, Word, Excel, PowerPoint, ảnh; tối đa 15 MB)</span><input type="file" name="tep" accept=".pdf,.doc,.docx,.xls,.xlsx,.pptx,.jpg,.jpeg,.png"></label><p class="mu">Không tải tài liệu có thông tin định danh người bệnh.</p><button class="btn pri wide">Tải lên</button></form>`); },
  xemVB(d) { const v = LV.find((x) => x.id == d.id); sheet(`<h2>${esc(v.tieu_de)}</h2><p class="mu">${esc(v.loai)}${v.so_hieu ? ', số ' + esc(v.so_hieu) : ''}${v.co_quan ? ', ' + esc(v.co_quan) : ''}${v.ngay_ban_hanh ? ', ngày ' + fmt(v.ngay_ban_hanh) : ''}.<br>Tệp ${esc(v.ten_tep)} (${kb(v.kich_thuoc)}), do ${esc(v.nguoi_tai_ten)} tải lên ngày ${fmt(v.ngay_tai)}.</p><button class="btn pri wide" data-a="taiVB" data-id="${v.id}">Mở hoặc tải về</button>${ql() ? `<button class="btn bad wide" data-a="xoaVB" data-id="${v.id}">Xóa văn bản</button>` : ''}`); },
  async taiVB(d) { const v = LV.find((x) => x.id == d.id); try { toast('Đang tải tệp…'); await taiTep(v.khoa, v.ten_tep); } catch (e) { toast(e.message, 1); } },
  async xoaVB(d) { if (!confirm('Xóa văn bản này? Tệp cũng bị xóa khỏi kho lưu trữ.')) return; try { await api('xoa_van_ban', { id: d.id }); closeSheet(); toast('Đã xóa văn bản'); tab('vb'); } catch (e) { toast(e.message, 1); } },
});
/* ---------- Nhóm báo cáo ---------- */
IC.chart = 'M5 20V11M12 20V4M19 20v-6';
const BK = [['ngay', 'Ngày'], ['thang', 'Tháng'], ['dtlt', 'Đào tạo'], ['nckh', 'NCKH'], ['sang_kien', 'Sáng kiến']];
const BC = { k: 'ngay', ky: '', nam: '', d: null, l: [] };
const ST = { chua: ['Chưa nộp', 'warn'], nhap: ['Bản nháp', 'warn'], da_nop: ['Đã nộp', 'ok'], da_duyet: ['Đã duyệt', 'ok'], tra_lai: ['Bị trả lại', 'bad'] };
const HD = {
  dtlt: { ten: 'Đào tạo liên tục', pl: ['Lớp tại khoa', 'Lớp của bệnh viện', 'Hội thảo, hội nghị', 'Đào tạo bên ngoài'], plN: 'Hình thức', sl: 'Số người tham dự', mt: 'Nội dung, số tiết' },
  nckh: { ten: 'Nghiên cứu khoa học', pl: ['Cấp cơ sở', 'Cấp thành phố, tỉnh', 'Cấp bộ', 'Cấp quốc gia'], plN: 'Cấp thực hiện', sl: 'Số thành viên', mt: 'Tình trạng, kết quả' },
  sang_kien: { ten: 'Sáng kiến', pl: ['Cấp khoa', 'Cấp cơ sở', 'Cấp cao hơn'], plN: 'Cấp công nhận', sl: 'Số tác giả', mt: 'Nội dung, hiệu quả' },
};
const so = (n) => (+n || 0).toLocaleString('vi-VN');
async function bcChiSo() {
  const th = BC.k === 'thang'; BC.ky = BC.ky || (th ? hom().slice(0, 7) : hom());
  const d = (BC.d = await api('ds_bao_cao', { loai: BC.k, ky: BC.ky })), nop = d.don_vi.filter((x) => ['da_nop', 'da_duyet'].includes(x.trang_thai));
  let h = `<label class="f"><span>${th ? 'Tháng báo cáo' : 'Ngày báo cáo'}</span><input type="${th ? 'month' : 'date'}" id="kybc" value="${BC.ky}"></label>`;
  if (!kh()) h += `<div class="stat"><div><b>${nop.length}/${d.don_vi.length}</b><small>đơn vị đã nộp</small></div><div><b>${d.don_vi.length - nop.length}</b><small>chưa nộp</small></div></div><h3>Tổng cộng các đơn vị đã nộp</h3>${d.chi_so.map((c) => `<div class="row"><div><b>${esc(c.ten)}</b><small>${esc(c.don_vi_tinh)}</small></div><b>${so(nop.reduce((s, x) => s + (+x.du_lieu[c.id] || 0), 0))}</b></div>`).join('') || '<p class="empty">Chưa có chỉ số nào.</p>'}`;
  h += `<h3>${kh() ? 'Báo cáo của khoa' : 'Theo đơn vị'}</h3>${d.don_vi.map((x) => `<button class="row" data-a="moBC" data-id="${x.id}"><div><b>${esc(x.ten)}</b><small>Mã ${esc(x.ma)}</small></div><span class="pill ${ST[x.trang_thai][1]}">${ST[x.trang_thai][0]}</span></button>`).join('') || '<p class="empty">Chưa có đơn vị. Thêm đơn vị trong mục Thêm.</p>'}`;
  return h + (ql() ? '<button class="btn wide" data-a="moCS">Sửa danh sách chỉ số</button>' : '');
}
async function bcHD() {
  const c = HD[BC.k]; BC.nam = BC.nam || hom().slice(0, 4); BC.l = await api('ds_hoat_dong', { loai: BC.k, nam: BC.nam });
  const tong = BC.l.reduce((s, x) => s + (+x.so_lieu || 0), 0);
  return `<div class="tools"><input type="number" id="nambc" value="${BC.nam}" aria-label="Năm" style="max-width:110px">${ghi() ? '<button class="btn pri" data-a="moHD" data-id="0">Thêm</button>' : ''}</div><p class="mu">${c.ten} năm ${BC.nam}: ${BC.l.length} mục, ${so(tong)} ${c.sl.toLowerCase()}.</p>${BC.l.map((x) => `<button class="row" data-a="moHD" data-id="${x.id}"><div><b>${esc(x.tieu_de)}</b><small>${esc(x.phan_loai)}, ${esc(x.dv)}, ${fmt(x.ngay)}</small>${x.mo_ta ? `<small>${esc(x.mo_ta.slice(0, 80))}</small>` : ''}</div>${x.so_lieu != null ? `<small>${so(x.so_lieu)}</small>` : ''}</button>`).join('') || `<p class="empty">Chưa có mục nào trong năm ${BC.nam}.${ghi() ? ' Bấm Thêm để ghi mục đầu tiên.' : ''}</p>`}`;
}
Object.assign(VIEWS, { async bc() { return `<div class="chips">${BK.map(([k, t]) => `<button class="chip${BC.k === k ? ' on' : ''}" data-a="bck" data-k="${k}">${t}</button>`).join('')}</div>` + (BC.k === 'ngay' || BC.k === 'thang' ? await bcChiSo() : await bcHD()); } });
Object.assign(ACT, {
  bck(d) { BC.k = d.k; BC.ky = ''; tab('bc'); },
  moBC(d) {
    const x = BC.d.don_vi.find((y) => y.id == d.id), th = BC.k === 'thang', sua = ghi() && !(kh() && x.trang_thai === 'da_duyet'), ro = sua ? '' : 'disabled';
    sheet(`<h2>${esc(x.ten)}</h2><p class="mu">${th ? 'Tháng ' + BC.ky.split('-').reverse().join('/') : 'Ngày ' + fmt(BC.ky)}, <span class="pill ${ST[x.trang_thai][1]}">${ST[x.trang_thai][0]}</span></p>${x.trang_thai === 'tra_lai' ? `<p class="badt">Phòng ĐD trả lại: ${esc(x.ghi_chu_duyet) || 'chưa có ghi chú'}</p>` : ''}<form data-s="bc">${BC.d.chi_so.map((c) => F('c' + c.id, `${esc(c.ten)} (${esc(c.don_vi_tinh)})`, x.du_lieu[c.id] ?? '', 'number', 0, '', `min="0" step="any" inputmode="decimal" ${ro}`)).join('')}</form>${sua ? (th ? `<button class="btn wide" data-a="luuBC" data-id="${x.id}" data-nop="0">Lưu nháp</button><button class="btn pri wide" data-a="luuBC" data-id="${x.id}" data-nop="1">Nộp báo cáo</button>` : `<button class="btn pri wide" data-a="luuBC" data-id="${x.id}" data-nop="1">Lưu báo cáo</button>`) : ''}${ql() && th && ['da_nop', 'da_duyet'].includes(x.trang_thai) ? `${F('', 'Ghi chú khi trả lại', x.ghi_chu_duyet, 'text', 0, '', 'id="gcd"')}<button class="btn pri wide" data-a="duyetBC" data-id="${x.bc_id}" data-t="da_duyet">Duyệt</button><button class="btn bad wide" data-a="duyetBC" data-id="${x.bc_id}" data-t="tra_lai">Trả lại để sửa</button>` : ''}`);
  },
  async luuBC(d, b) {
    const f = $('#sbody form'), dl = {}; BC.d.chi_so.forEach((c) => { dl[c.id] = f.elements['c' + c.id].value; }); b.disabled = true;
    try { await api('luu_bao_cao', { loai: BC.k, ky: BC.ky, don_vi_id: d.id, du_lieu: dl, nop: +d.nop }); closeSheet(); toast(+d.nop || BC.k === 'ngay' ? 'Đã nộp báo cáo' : 'Đã lưu bản nháp'); tab('bc'); } catch (e) { toast(e.message, 1); b.disabled = false; }
  },
  async duyetBC(d, b) {
    if (d.t === 'tra_lai' && !$('#gcd').value.trim()) return toast('Nhập ghi chú để khoa biết cần sửa gì', 1);
    b.disabled = true; try { await api('duyet_bao_cao', { id: d.id, trang_thai: d.t, ghi_chu: $('#gcd').value }); closeSheet(); toast(d.t === 'da_duyet' ? 'Đã duyệt báo cáo' : 'Đã trả lại báo cáo'); tab('bc'); } catch (e) { toast(e.message, 1); b.disabled = false; }
  },
  moCS() { sheet(`<h2>Chỉ số báo cáo ${BC.k === 'thang' ? 'tháng' : 'ngày'}</h2><p class="mu">Mỗi dòng một chỉ số, dạng: Tên chỉ số | đơn vị tính. Đổi thứ tự thì sắp lại dòng. Xóa dòng là ẩn chỉ số, dữ liệu cũ vẫn giữ.</p><label class="f"><textarea id="csl" rows="9">${esc(BC.d.chi_so.map((c) => `${c.ten} | ${c.don_vi_tinh}`).join('\n'))}</textarea></label><button class="btn pri wide" data-a="luuCS">Lưu chỉ số</button>`); },
  async luuCS(_, b) { b.disabled = true; try { await api('luu_chi_so', { loai: BC.k, dong: $('#csl').value.split('\n') }); closeSheet(); toast('Đã lưu chỉ số'); tab('bc'); } catch (e) { toast(e.message, 1); b.disabled = false; } },
  moHD(d) {
    if (!ghi()) return; const c = HD[BC.k], x = BC.l.find((y) => y.id == d.id) || {};
    sheet(`<h2>${x.id ? 'Sửa' : 'Thêm'}: ${c.ten.toLowerCase()}</h2><form data-s="hd"><input type="hidden" name="id" value="${x.id || ''}"><input type="hidden" name="loai" value="${BC.k}">${F('tieu_de', 'Tên nội dung', x.tieu_de)}${kh() ? '' : F('don_vi_id', 'Đơn vị', x.don_vi_id, 'text', dvOpt())}${F('ngay', 'Ngày', x.ngay || hom(), 'date')}${F('phan_loai', c.plN, x.phan_loai, 'text', c.pl)}${F('so_lieu', c.sl, x.so_lieu ?? '', 'number', 0, '', 'min="0" step="any" inputmode="decimal"')}${F('mo_ta', c.mt, x.mo_ta)}<button class="btn pri wide">Lưu</button>${x.id ? `<button type="button" class="btn bad wide" data-a="xoaHD" data-id="${x.id}">Xóa mục này</button>` : ''}</form>`);
  },
  async xoaHD(d) { if (!confirm('Xóa mục này?')) return; try { await api('xoa_hoat_dong', { id: d.id }); closeSheet(); toast('Đã xóa'); tab('bc'); } catch (e) { toast(e.message, 1); } },
});

/* ---------- Nhật ký thay đổi ---------- */
let NK = { dt: '', id: 0, l: [] };
const nkH = (l) => l.map((x) => `<div class="row"><div><b>${esc(x.hanh_dong)}</b>${x.chi_tiet ? `<small>${esc(x.chi_tiet)}</small>` : ''}<small>${esc(x.nguoi_ten)}, ${fmt(x.thoi_diem.slice(0, 10))} ${esc(x.thoi_diem.slice(11))}</small></div></div>`).join('');
async function nkTai(them) {
  const l = await api('ds_nhat_ky', { doi_tuong: NK.dt, doi_tuong_id: NK.id, truoc: them && NK.l.length ? NK.l[NK.l.length - 1].id : 0 });
  NK.l = them ? NK.l.concat(l) : l;
  $('#nkl').innerHTML = (nkH(NK.l) || '<p class="empty">Chưa có thay đổi nào được ghi.</p>') + (l.length === 100 ? '<button class="btn wide" data-a="nkThem">Xem thêm</button>' : '');
}
Object.assign(ACT, {
  async moNK(d) { NK = { dt: d.dt || '', id: +d.id || 0, l: [] }; sheet('<h2>Nhật ký thay đổi</h2><div id="nkl"><p class="empty">Đang tải…</p></div>', true); try { await nkTai(false); } catch (e) { $('#nkl').innerHTML = `<p class="empty">${esc(e.message)}</p>`; } },
  async nkThem() { try { await nkTai(true); } catch (e) { toast(e.message, 1); } },
});

/* ---------- Vệ sinh tay, in phiếu ---------- */
const TD = ['Trước khi chạm vào người bệnh', 'Trước khi làm thủ thuật sạch, vô khuẩn', 'Sau khi phơi nhiễm với dịch cơ thể', 'Sau khi chạm vào người bệnh', 'Sau khi chạm vào đồ vật xung quanh người bệnh'];
const NGHE = ['Bác sĩ', 'Điều dưỡng', 'Hộ sinh', 'Kỹ thuật viên', 'Hộ lý', 'Học viên, sinh viên', 'Khác'];
let V = {}, GSK = 'bk';
const pc = (d, n) => (n ? Math.round((d * 100) / n) : 0);
const vbar = (t, x) => `<div class="bar"><div><span>${esc(t)}</span><small>${x.d}/${x.n}, ${pc(x.d, x.n)}%</small></div><i style="--w:${pc(x.d, x.n)}%"></i></div>`;
const seg = (k, o, cur) => `<div class="seg">${o.map(([v, t]) => `<button type="button" data-a="vsel" data-k="${k}" data-v="${esc(v)}" class="${String(cur) === String(v) ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>`;
async function gsVST() {
  const d = await api('tk_vst'), p = pc(d.tong.d, d.tong.n);
  return `${ghi() ? '<button class="btn pri wide" data-a="moVST">Ghi quan sát vệ sinh tay</button>' : ''}<section class="card" style="display:flex;gap:16px;align-items:center">${d.tong.n ? ring(p, 96, 10) : ''}<div><b>${d.tong.n ? `${d.tong.d}/${d.tong.n} cơ hội có rửa tay` : 'Chưa có lượt quan sát'}</b><p class="mu" style="margin:2px 0 0">30 ngày gần nhất. Tuân thủ = số lượt có rửa tay trên số cơ hội quan sát.${ghi() ? ` Hôm nay bạn đã ghi ${d.hom} lượt.` : ''}</p></div></section>${d.td.length ? '<h3>Theo thời điểm</h3>' + d.td.map((x) => vbar(`${x.k}. ${TD[x.k - 1]}`, x)).join('') : ''}${d.nghe.length ? '<h3>Theo đối tượng</h3>' + d.nghe.map((x) => vbar(x.k, x)).join('') : ''}${d.dv.length ? '<h3>Theo đơn vị</h3>' + d.dv.map((x) => vbar(x.k, x)).join('') : ''}`;
}
const gsBK0 = VIEWS.gs;
VIEWS.gs = async () => `<div class="chips">${[['bk', 'Phiếu bảng kiểm'], ['vst', 'Vệ sinh tay']].map(([k, t]) => `<button class="chip${GSK === k ? ' on' : ''}" data-a="gsk" data-k="${k}">${t}</button>`).join('')}</div>` + (GSK === 'vst' ? await gsVST() : await gsBK0());
function vstDraw() {
  $('#sbody').innerHTML = `<h2>Quan sát vệ sinh tay</h2>${kh() ? '' : F('', 'Khoa quan sát', V.dv, 'text', dvOpt(), '', 'data-vdv')}<span class="lbl">Đối tượng</span>${seg('nghe', NGHE.map((x) => [x, x]), V.nghe)}<span class="lbl">Thời điểm (5 thời điểm của WHO)</span>${seg('td', [1, 2, 3, 4, 5].map((i) => [i, i]), V.td)}<p class="mu">${V.td ? `${V.td}. ${TD[V.td - 1]}` : 'Chọn thời điểm đang quan sát'}</p><span class="lbl">Phương tiện nếu có rửa</span>${seg('pt', [['xa_phong', 'Xà phòng, nước'], ['con', 'Dung dịch cồn']], V.pt)}<div class="yn"><button class="vb ok" data-a="vghi" data-t="1">Có rửa tay</button><button class="vb bad" data-a="vghi" data-t="0">Không rửa</button></div><p class="mu">Đã ghi ${V.n} lượt, ${V.dat} lượt có rửa. ${V.last ? '<button class="link" data-a="vhuy">Hoàn tác lượt vừa ghi</button>' : ''}</p><button class="btn wide" data-a="vxong">Xong</button>`;
}
Object.assign(ACT, {
  gsk(d) { GSK = d.k; tab('gs'); },
  moVST() { V = { dv: kh() ? S.u.don_vi_id : '', nghe: '', td: 0, pt: 'xa_phong', n: 0, dat: 0, last: 0, lastD: 0 }; sheet('', true); vstDraw(); },
  vsel(d) { V[d.k] = d.k === 'td' ? +d.v : d.v; vstDraw(); },
  async vghi(d, b) {
    if (!V.dv) return toast('Chọn khoa được quan sát', 1); if (!V.nghe) return toast('Chọn đối tượng', 1); if (!V.td) return toast('Chọn thời điểm', 1);
    const th = +d.t; b.disabled = true;
    try { const r = await api('ghi_vst', { don_vi_id: V.dv, nghe: V.nghe, thoi_diem: V.td, thuc_hien: th, phuong_tien: V.pt }); V.n++; V.dat += th; V.last = r.id; V.lastD = th; navigator.vibrate?.(25); vstDraw(); } catch (e) { toast(e.message, 1); b.disabled = false; }
  },
  async vhuy() { try { await api('huy_vst', { id: V.last }); V.n--; V.dat -= V.lastD; V.last = 0; vstDraw(); } catch (e) { toast(e.message, 1); } },
  vxong() { closeSheet(); tab('gs'); },
  async inGS(d) {
    const g = LG.find((x) => x.id == d.id), ct = JSON.parse(g.chi_tiet || '[]'); $('#in')?.remove();
    const el = document.createElement('div'); el.id = 'in';
    el.innerHTML = `<h2 style="text-align:center;margin:0">${esc(S.dm.cai_dat.ten_bv)}</h2><h3 style="text-align:center">PHIẾU GIÁM SÁT ${esc(g.qt).toUpperCase()}</h3><p>Khoa: <b>${esc(g.dv)}</b>. Người được giám sát: <b>${esc(g.doi_tuong_ten)}</b>. Ngày: <b>${fmt(g.ngay)}</b>. Người giám sát: <b>${esc(g.nguoi_gs_ten)}</b>.</p><table><tr><th>STT</th><th>Nội dung</th><th>Điểm</th><th>Kết quả</th></tr>${ct.map((m) => `<tr><td>${m.stt}</td><td>${esc(m.nd)}${m.qt ? ' <i>(mục quan trọng)</i>' : ''}${(m.anh || []).length ? `<div class="pi">${m.anh.map((k) => `<img data-k="${k}" alt="Ảnh minh chứng">`).join('')}</div>` : ''}</td><td>${m.dat ? m.diem : 0}/${m.diem}</td><td>${m.dat ? 'Đạt' : 'Không đạt'}</td></tr>`).join('')}</table><p><b>Kết quả: ${Math.round(g.ti_le)}%, ${g.ket_qua === 'dat' ? 'ĐẠT' : 'KHÔNG ĐẠT'}</b> (ngưỡng đạt ${S.dm.cai_dat.nguong}%)</p>${g.ghi_chu ? `<p>Ghi chú: ${esc(g.ghi_chu)}</p>` : ''}<div class="sig"><div>Người giám sát<br><br><br></div><div>Người được giám sát<br><br><br></div><div>Điều dưỡng trưởng khoa<br><br><br></div></div>`;
    document.body.append(el);
    await Promise.all([...el.querySelectorAll('img')].map((i) => Promise.race([tepBlob(i.dataset.k).then((u) => new Promise((r) => { i.onload = i.onerror = r; i.src = u; })).catch(() => {}), new Promise((r) => setTimeout(r, 5000))])));
    document.body.classList.add('printing');
    addEventListener('afterprint', () => { document.body.classList.remove('printing'); el.remove(); }, { once: true });
    print();
  },
});

const luu = (fn, ok, after) => async (v) => { await api(fn, v); closeSheet(); toast(ok); after ? await after() : tab(S.tab); };
const SUB = {
  login: async (v) => vao(await api('dang_nhap', v)),
  setup: async (v) => vao(await api('khoi_tao', v)),
  ns: luu('luu_nhan_su', 'Đã lưu hồ sơ'),
  dv: luu('luu_don_vi', 'Đã lưu đơn vị', async () => { await taiDM(); tab('cd'); }),
  nd: luu('luu_nguoi_dung', 'Đã lưu người dùng'),
  mk: async (v) => { await api('doi_mat_khau', v); closeSheet(); toast('Đã đổi mật khẩu'); },
  cdat: async (v) => { await api('luu_cai_dat', v); await taiDM(); toast('Đã lưu tham số'); shell(); },
};

SUB.hd = luu('luu_hoat_dong', 'Đã lưu mục báo cáo');
SUB.bc = async () => {};
SUB.vbup = async (v) => {
  const f = v.tep;
  if (!f || !f.name) throw new Error('Chọn tệp cần tải lên'); if (!v.tieu_de.trim()) throw new Error('Nhập tiêu đề văn bản'); if (f.size > 15e6) throw new Error('Tệp lớn hơn 15 MB');
  const r = await fetch('/api/tep/van-ban?ten=' + encodeURIComponent(f.name), { method: 'PUT', headers: auth(), body: f }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.loi || 'Không tải được tệp lên');
  await api('luu_van_ban', { ...v, tep: undefined, khoa: j.data.khoa, ten_tep: f.name, kich_thuoc: f.size });
  closeSheet(); toast('Đã tải văn bản lên'); tab('vb');
};
document.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (a && ACT[a.dataset.a]) ACT[a.dataset.a](a.dataset, a); });
document.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target, h = SUB[f.dataset.s]; if (!h) return; const b = f.querySelector('button:not([type=button])'); b && (b.disabled = true); try { await h(Object.fromEntries(new FormData(f))); } catch (x) { toast(x.message, 1); } finally { b && (b.disabled = false); } });
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'qv') $('#lv').innerHTML = vbList(t.value); else if (t.id === 'q') $('#ln').innerHTML = nsList(t.value); else if (t.dataset.g) G[t.dataset.g] = t.value; else if (t.dataset.e) { const v = t.type === 'checkbox' ? +t.checked : t.value; if (t.dataset.i === undefined) E.ten = v; else E.muc[+t.dataset.i][t.dataset.e] = v; } });
document.addEventListener('change', (e) => { const t = e.target; if (t.id === 'tep') return docTep(t.files[0]); if (t.dataset.vdv !== undefined) { V.dv = t.value; return; } if (t.id === 'kybc') { if (t.value) { BC.ky = t.value; tab('bc'); } return; } if (t.id === 'nambc') { if (/^\d{4}$/.test(t.value)) { BC.nam = t.value; tab('bc'); } return; } if (t.dataset.up) return themAnh(t.dataset.up, t.files); if (t.dataset.g === 'qt') { G.qt = t.value; G.kq = {}; G.anh = {}; gsDraw(); } });

(async function boot() {
  if (S.tok) { try { S.u = await api('toi'); await taiDM(); return shell(); } catch {} }
  try { loginView((await api('trang_thai')).da_khoi_tao); } catch (e) { $('#app').innerHTML = `<p class="empty">Không kết nối được máy chủ. ${esc(e.message)}</p>`; }
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
