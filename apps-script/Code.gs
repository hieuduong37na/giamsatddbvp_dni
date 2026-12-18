// Google Sheet > Tiện ích mở rộng > Apps Script > dán mã này > Triển khai > Ứng dụng web
// (Thực thi bằng: Tôi; Quyền truy cập: Bất kỳ ai). Dán URL vào Cài đặt > Tham số hệ thống.
const KHOA = 'DOI-CHUOI-BI-MAT-NAY'; // nhập đúng chuỗi này vào ô "Khóa sao lưu" trong app
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.khoa !== KHOA) return ContentService.createTextOutput('sai khoa');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(d.bang).forEach((ten) => {
    const rows = d.bang[ten], sh = ss.getSheetByName(ten) || ss.insertSheet(ten);
    sh.clear();
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    const rg = sh.getRange(1, 1, rows.length + 1, cols.length);
    rg.setNumberFormat('@'); // giữ số 0 đầu của số điện thoại
    rg.setValues([cols].concat(rows.map((r) => cols.map((c) => (r[c] == null ? '' : String(r[c]))))));
  });
  return ContentService.createTextOutput('ok');
}
