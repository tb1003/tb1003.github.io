// 共用：案件代碼查詢。LINE 按鈕與 QR 都是一般連結，點了直接開啟加入 LINE 官方帳號（手機、電腦都一樣）
function goCode(f, rel) {
  var q = (f.q.value || '').trim().toUpperCase().replace(/\s+/g, '');
  if (q) location.href = rel + 'case/' + encodeURIComponent(q) + '.html';
  return false;
}

// 「LINE 問這間」用的預填訊息連結（oaMessage）只有手機 LINE 能開；電腦瀏覽器會被導到 LINE 官網，
// 所以電腦上改成加好友連結，案件代碼另外寫在按鈕下方。
(function () {
  if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
  [].forEach.call(document.querySelectorAll('a[data-line="msg"][data-add]'), function (a) { a.href = a.getAttribute('data-add'); });
})();

// 複製需求清單
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-copy]'); if (!b) return;
  var t = document.getElementById(b.getAttribute('data-copy')).innerText;
  var done = function () { b.textContent = '已複製，貼到 LINE 傳給我'; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { fallback(); });
  else fallback();
  function fallback() { var r = document.createRange(); r.selectNodeContents(document.getElementById(b.getAttribute('data-copy'))); var s = getSelection(); s.removeAllRanges(); s.addRange(r); try { document.execCommand('copy'); done(); } catch (x) { b.textContent = '請長按選取後複製'; } }
});
