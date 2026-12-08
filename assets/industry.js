// 行業頁：細項＋縣市篩選，結果分三組
(function () {
  var D = window.IND, cat = D.cat;
  var TYPE = { F: '廠房', L: '土地', O: '廠辦' };
  var st = { item: 0, county: '' };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function where(c) { return c.park ? c.park : c.district + (c.zoning ? '・' + c.zoning : c.id === 'park' ? '・工業區' : ''); }
  function mini(c) {
    return '<a class="mini" href="../' + c.url + '"><span>' + esc(c.code + '・' + where(c) + '・' + TYPE[c.type]) + '</span><b>' + esc(c.price_text) + '</b></a>';
  }
  function render() {
    var g = [[], [], []];
    D.cases.forEach(function (c) {
      if (st.county && c.county !== st.county) return;
      var s = c.ind[cat].charAt(st.item);
      if (s === 'X') return;
      if (s === 'C') g[2].push(c); else g[c.id === 'park' ? 0 : 1].push(c);
    });
    g.forEach(function (list, i) {
      document.getElementById('g' + i).innerHTML = list.length ? list.map(mini).join('') : '<div class="none">目前沒有符合的案件</div>';
      document.getElementById('n' + i).textContent = list.length + ' 件';
    });
  }
  document.getElementById('iItem').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); });
    st.item = +b.dataset.v || 0; render();
  });
  document.getElementById('iCounty').addEventListener('change', function () { st.county = this.value; render(); });
  render();
})();
