// 共用：案件代碼查詢、LINE 按鈕（手機直接開 LINE；電腦顯示 QR＋加入連結）
function goCode(f, rel) {
  var q = (f.q.value || '').trim().toUpperCase().replace(/\s+/g, '');
  if (q) location.href = rel + 'case/' + encodeURIComponent(q) + '.html';
  return false;
}
function closeLine() { document.getElementById('lineModal').hidden = true; }
(function () {
  var mobile = window.matchMedia('(pointer:coarse)').matches;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-line]');
    if (!a || mobile) return;
    e.preventDefault();
    var code = a.getAttribute('data-code');
    document.getElementById('lmMsg').textContent = code ? '加入後傳送代碼「' + code + '」，我會回覆確切位置與現場照片。' : '加入後傳送你的需求或案件代碼。';
    document.getElementById('lineModal').hidden = false;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLine(); });
  var m = document.getElementById('lineModal');
  m.addEventListener('click', function (e) { if (e.target === m) closeLine(); });
})();
