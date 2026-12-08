// 共用：案件代碼查詢。LINE 按鈕與 QR 都是一般連結，點了直接開啟加入 LINE 官方帳號（手機、電腦都一樣）
function goCode(f, rel) {
  var q = (f.q.value || '').trim().toUpperCase().replace(/\s+/g, '');
  if (q) location.href = rel + 'case/' + encodeURIComponent(q) + '.html';
  return false;
}
