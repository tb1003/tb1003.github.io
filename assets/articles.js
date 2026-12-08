/* 專題文章總覽：依主題／地區／園區篩選、搜尋、分頁（網址 #t= #r= #p= 可直接帶入條件） */
(function () {
  var A = window.ARTS, $ = function (id) { return document.getElementById(id); };
  var st = { tab: 't', val: '', q: '', page: 1 }, PER = 12;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function parks() { var m = {}; A.forEach(function (a) { a.parks.forEach(function (p) { m[p] = (m[p] || 0) + 1; }); }); return m; }
  function countFor(tab, v) { return A.filter(function (a) { return match(a, tab, v); }).length; }
  function match(a, tab, v) {
    if (!v) return true;
    if (tab === 't') return a.topics.indexOf(v) >= 0;
    if (tab === 'r') return a.scope === 'general' || a.counties.indexOf(v) >= 0 || !!a.local[v];
    return a.parks.indexOf(v) >= 0;
  }
  function view(a) { // 地區篩選時：在地版換標題與網址、案件數換成該縣市
    var r = st.tab === 'r' && st.val, l = r && a.local[st.val];
    return { url: '../' + (l ? l.url : a.url), title: l ? l.title : a.title, n: r ? (a.nby[st.val] || 0) : a.n };
  }
  function card(a, big) {
    var v = view(a), tg = a.topics.slice(0, 2).map(function (t) { return '<span>' + esc(t) + '</span>'; });
    if (a.scope === 'regional') { a.counties.forEach(function (k) { tg.push('<span class="r">' + esc(k) + '</span>'); }); a.parks.forEach(function (p) { tg.unshift('<span class="p">' + esc(p) + '</span>'); }); }
    return '<a class="acard' + (big ? ' big' : '') + '" href="' + v.url + '"><span class="tg">' + tg.join('') + '</span><h3>' + esc(v.title) + '</h3><p>' + esc(a.summary) +
      '</p><span class="mt"><span>閱讀 ' + a.minutes + ' 分鐘・核對 ' + a.checked + '</span>' + (v.n ? '<b>相關案件 ' + v.n + ' 件</b>' : '') + '</span></a>';
  }
  function chips() {
    var list = st.tab === 't' ? window.TOPICS : st.tab === 'r' ? window.COUNTIES : Object.keys(parks());
    var h = '<button type="button" class="chip' + (st.val ? '' : ' on') + '" data-v="">全部<small>' + A.length + '</small></button>';
    list.forEach(function (v) {
      var n = countFor(st.tab, v); if (!n) return;
      h += '<button type="button" class="chip' + (st.val === v ? ' on' : '') + '" data-v="' + esc(v) + '">' + esc(v) + '<small>' + n + '</small></button>';
    });
    $('chips').innerHTML = h;
  }
  function draw() {
    var q = st.q.trim().toLowerCase();
    var rows = A.filter(function (a) { return match(a, st.tab, st.val) && (!q || (a.title + a.summary + a.topics.join('') + a.parks.join('')).toLowerCase().indexOf(q) >= 0); });
    if (st.tab === 'r' && st.val) rows.sort(function (x, y) { return (x.scope === 'general') - (y.scope === 'general'); });
    var plain = !st.val && !q, feat = plain ? A.filter(function (a) { return a.featured; }).slice(0, 3) : [];
    $('featWrap').hidden = !feat.length;
    $('feat').innerHTML = feat.map(function (a, i) { return card(a, i === 0); }).join('');
    if (feat.length) rows = rows.filter(function (a) { return feat.indexOf(a) < 0; });
    $('listT').textContent = plain ? '最新文章' : (st.val ? st.val + '・' : '') + rows.length + ' 篇文章';
    var pages = Math.max(1, Math.ceil(rows.length / PER)); if (st.page > pages) st.page = pages;
    $('list').innerHTML = rows.slice((st.page - 1) * PER, st.page * PER).map(function (a) { return card(a); }).join('');
    $('empty').hidden = rows.length > 0 || feat.length > 0;
    $('listT').hidden = !rows.length && feat.length > 0;
    var p = ''; if (pages > 1) for (var i = 1; i <= pages; i++) p += '<button type="button" data-p="' + i + '"' + (i === st.page ? ' class="on"' : '') + '>' + i + '</button>';
    $('pager').innerHTML = p;
  }
  function setTab(t) { st.tab = t; [].forEach.call(document.querySelectorAll('.ftabs button'), function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === t); }); }
  function fromHash() {
    var m = /^#([trp])=(.+)$/.exec(location.hash);
    if (m) { setTab(m[1]); st.val = decodeURIComponent(m[2]); }
  }
  document.querySelector('.ftabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; setTab(b.getAttribute('data-tab')); st.val = ''; st.page = 1; chips(); draw(); });
  $('chips').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; st.val = b.getAttribute('data-v'); st.page = 1;
    history.replaceState(null, '', st.val ? '#' + st.tab + '=' + encodeURIComponent(st.val) : location.pathname); chips(); draw();
  });
  $('q').addEventListener('input', function () { st.q = this.value; st.page = 1; draw(); });
  $('pager').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.page = +b.getAttribute('data-p'); draw(); window.scrollTo(0, $('listT').offsetTop - 90); });
  fromHash(); chips(); draw();
})();
