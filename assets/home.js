// 首頁：篩選＋熱點地圖＋案件清單
(function () {
  var S = window.SITE, CASES = S.cases, HS = S.hotspots;
  var TYPE = { F: '廠房', L: '土地', O: '廠辦' }, DEAL = { sale: '出售', rent: '出租' };
  var MAIN = [[119.95, 21.85], [122.05, 25.35]];  // 台灣本島範圍（排除東沙、南沙等遠方島嶼）
  var st = { deal: '', types: {}, county: '', land: '', bldg: '', budget: '', ids: { park: 1, nonpark: 1 }, spot: '' };
  var BUDGET = {
    sale: [['', '預算'], ['0-5000', '5000 萬以下'], ['5000-10000', '5000 萬–1 億'], ['10000-20000', '1–2 億'], ['20000-', '2 億以上']],
    rent: [['', '月租預算'], ['0-10', '10 萬以下'], ['10-20', '10–20 萬'], ['20-', '20 萬以上']]
  };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function inRange(v, r) {
    if (!r) return true;
    if (v == null) return false;
    var p = r.split('-'), lo = +p[0], hi = p[1] === '' ? Infinity : +p[1];
    return v >= lo && v < hi;
  }
  function base(c) {   // 不含地圖點選的篩選
    var anyType = Object.keys(st.types).length;
    return (!st.deal || c.deal === st.deal) && (!anyType || st.types[c.type]) && st.ids[c.id] &&
      (!st.county || c.county === st.county) && inRange(c.land, st.land) && inRange(c.bldg, st.bldg) &&
      (!st.budget || inRange(c.price, st.budget));
  }
  function badge(c) { return c.park ? c.park : c.id === 'park' ? '工業區' : c.zoning ? '非園區・' + c.zoning : '非園區'; }
  function sizes(c) {
    var s = [];
    if (c.land) s.push('土地 約' + c.land + '坪');
    if (c.bldg) s.push('建物 約' + c.bldg + '坪');
    return s.join('　');
  }
  function card(c) {
    var t = c.county + c.district + '・' + TYPE[c.type] + DEAL[c.deal];
    var cs = (c.cs || []).map(function (x) { return '<span><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></span>'; }).join('');
    var zone = (c.id === 'park' && c.cs && c.cs.length && c.cs[0][0] === '使用分區') ? '<b class="badge b-zone">' + esc(c.cs[0][1]) + '</b>' : '';
    return '<a class="card card2" href="' + c.url + '"><span class="thumb"><img src="' + c.img + '" alt="" loading="lazy"><i>' + (c.illust ? '示意插畫' : '示意圖') + '</i></span>' +
      '<span class="card-b"><span class="card-top"><b class="badge b-' + c.deal + '">' + (c.deal === 'sale' ? '售' : '租') + '</b>' +
      '<b class="badge ' + (c.id === 'park' ? 'b-park' : 'b-np') + '">' + esc(badge(c)) + '</b>' + zone + '<span class="code">' + esc(c.code) + '</span></span>' +
      '<span class="card-t">' + esc(c.headline || t) + '</span>' +
      (c.headline ? '<span class="card-k">' + esc(t) + '</span>' : '') +
      '<span class="card-row"><span class="price">' + esc(c.price_text) + '</span></span>' +
      '<span class="feats">' + c.features.slice(0, 2).map(function (f) { return '<span class="feat">' + esc(f) + '</span>'; }).join('') + '</span></span>' +
      '<span class="card-s">' + cs + '</span></a>';
  }

  function renderList() {
    var rows = CASES.filter(function (c) { return base(c) && (!st.spot || c.hs === st.spot); });
    var where = st.spot ? (HS[st.spot].kind === 'park' ? HS[st.spot].label : HS[st.spot].county + HS[st.spot].town) : st.county || '全台';
    $('listTitle').textContent = where + '・' + rows.length + ' 件案件';
    $('list').innerHTML = rows.map(card).join('');
    $('empty').hidden = rows.length > 0;
    $('spotClear').hidden = !st.spot;
  }

  // ── 地圖 ──
  var topo, counties, towns, svg = $('map');
  var NS = 'http://www.w3.org/2000/svg';
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function inMain(pt) { return pt[0] > MAIN[0][0] && pt[0] < MAIN[1][0] && pt[1] > MAIN[0][1] && pt[1] < MAIN[1][1]; }
  function mainPart(f) {   // 只保留本島範圍內的多邊形，避免遠方島嶼把地圖縮得很小
    if (f.geometry.type !== 'MultiPolygon') return f;
    var keep = f.geometry.coordinates.filter(function (poly) { return inMain(poly[0][0]); });
    return keep.length ? { type: 'Feature', properties: f.properties, geometry: { type: 'MultiPolygon', coordinates: keep } } : f;
  }
  function drawMap() {
    if (!topo) return;
    var w = svg.clientWidth, h = svg.clientHeight;
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var cf = st.county && counties.find(function (f) { return f.properties.COUNTYNAME === st.county; });
    var proj = d3.geoMercator();
    if (cf) {   // 縣市層級：對準有案件的熱點範圍（不被大片山區拉遠），點太少時看整個縣市
      var ll = {};
      CASES.filter(base).forEach(function (c) { ll[c.hs] = 1; });
      var pts = Object.keys(ll).map(function (k) {
        var s = HS[k];
        if (s.kind === 'park') return [s.lng, s.lat];
        var t = towns.find(function (x) { return x.properties.COUNTYNAME === s.county && x.properties.TOWNNAME === s.town; });
        return d3.geoCentroid(t);
      });
      if (pts.length >= 2) {
        var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
        var cx = (Math.min.apply(0, xs) + Math.max.apply(0, xs)) / 2, cy = (Math.min.apply(0, ys) + Math.max.apply(0, ys)) / 2;
        var hw = Math.max((Math.max.apply(0, xs) - Math.min.apply(0, xs)) / 2 + .05, .12), hh = Math.max((Math.max.apply(0, ys) - Math.min.apply(0, ys)) / 2 + .05, .12);
        proj.fitExtent([[50, 60], [w - 170, h - 50]], { type: 'MultiPoint', coordinates: [[cx - hw, cy - hh], [cx + hw, cy + hh]] });
      } else proj.fitExtent([[40, 56], [w - 40, h - 40]], mainPart(cf));
    }
    else proj.fitExtent([[20, 50], [w - 20, h - 20]], { type: 'MultiPoint', coordinates: MAIN });
    var path = d3.geoPath(proj);
    var g = el('g', {}, svg);
    counties.forEach(function (f) {
      var p = el('path', { d: path(f), 'class': 'cty' + (cf && f !== cf ? ' dim' : '') }, g);
      el('title', {}, p).textContent = f.properties.COUNTYNAME;
      p.addEventListener('click', function () { if (!cf || f !== cf) setCounty(f.properties.COUNTYNAME); });
    });
    if (cf) towns.filter(function (t) { return t.properties.COUNTYNAME === st.county; })
      .forEach(function (t) { el('path', { d: path(t), 'class': 'twn' }, g); });

    var rows = CASES.filter(base), agg = {};
    rows.forEach(function (c) {
      var k = cf ? c.hs : c.county;
      (agg[k] = agg[k] || { n: 0 }).n++;
    });
    var pts = Object.keys(agg).map(function (k) {
      var xy, label, kind;
      if (!cf) {
        var f = counties.find(function (x) { return x.properties.COUNTYNAME === k; });
        xy = path.centroid(mainPart(f)); label = k; kind = 'county';
      } else {
        var s = HS[k]; kind = s.kind; label = s.kind === 'park' ? s.label : s.town;
        if (s.kind === 'park') xy = proj([s.lng, s.lat]);
        else {
          var t = towns.find(function (x) { return x.properties.COUNTYNAME === s.county && x.properties.TOWNNAME === s.town; });
          xy = path.centroid(t);
        }
      }
      return { k: k, n: agg[k].n, xy: xy, label: label, kind: kind };
    }).sort(function (a, b) { return b.n - a.n; });

    var gb = el('g', {}, svg), placed = [];
    pts.forEach(function (p) {   // 先登記所有泡泡的位置，標籤才不會蓋到泡泡
      var rr = (cf ? 12 : 11) + Math.sqrt(p.n) * 4.5;
      placed.push([p.xy[0] - rr, p.xy[1] - rr, rr * 2, rr * 2]);
    });
    pts.forEach(function (p) {
      var r = (cf ? 12 : 11) + Math.sqrt(p.n) * 4.5;
      var col = p.kind === 'park' ? 'var(--navy)' : p.kind === 'county' ? 'var(--navy2)' : 'var(--gold)';
      var b = el('g', { 'class': 'bub' + (st.spot === p.k ? ' sel' : ''), transform: 'translate(' + p.xy[0] + ',' + p.xy[1] + ')' }, gb);
      el('circle', { r: r * 1.6, fill: col, 'fill-opacity': .12 }, b);
      el('circle', { 'class': 'c', r: r, fill: col, 'fill-opacity': .92, stroke: '#fff', 'stroke-width': 1.5 }, b);
      el('text', { y: 5, 'font-size': 13 }, b).textContent = p.n;
      // 標籤避開已放好的泡泡與標籤：依序試右、左、下、上，都擋到就不顯示（滑鼠移上去仍看得到名稱）
      var t = el('text', { 'class': 'lb', 'font-size': 12.5 }, b);
      t.textContent = p.label;
      var tw = t.getComputedTextLength() + 12, th = 21, x0 = p.xy[0], y0 = p.xy[1];
      var tries = [[r + 2, -11], [-r - 2 - tw, -11], [-tw / 2, r + 4], [-tw / 2, -r - 4 - th]], spot = null;
      for (var i = 0; i < tries.length && !spot; i++) {
        var box = [x0 + tries[i][0], y0 + tries[i][1], tw, th];
        if (!placed.some(function (q) { return box[0] < q[0] + q[2] && q[0] < box[0] + box[2] && box[1] < q[1] + q[3] && q[1] < box[1] + box[3]; })) spot = tries[i];
      }
      if (spot) {
        var bg = el('rect', { 'class': 'lbg', x: spot[0], y: spot[1], width: tw, height: th, rx: 4 }, b);
        b.insertBefore(bg, t);
        t.setAttribute('x', spot[0] + 6); t.setAttribute('y', spot[1] + 15);
        placed.push([x0 + spot[0], y0 + spot[1], tw, th]);
      } else { b.removeChild(t); el('title', {}, b).textContent = p.label + ' ' + p.n + ' 件'; }
      b.addEventListener('click', function () {
        if (!cf) setCounty(p.k);
        else { st.spot = st.spot === p.k ? '' : p.k; renderList(); drawMap(); }
      });
    });
    $('mapBack').hidden = !cf;
  }

  function setCounty(c) { st.county = c; st.spot = ''; $('fCounty').value = c; update(); }
  function update() { renderList(); drawMap(); }

  // ── 篩選事件 ──
  function fillBudget() {
    var b = $('fBudget'), opts = BUDGET[st.deal];
    st.budget = '';
    b.innerHTML = opts ? opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') : '<option value="">預算（先選售或租）</option>';
    b.disabled = !opts;
  }
  $('fDeal').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); });
    st.deal = b.dataset.v; fillBudget(); st.spot = ''; update();
  });
  $('fType').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    b.classList.toggle('on');
    if (b.classList.contains('on')) st.types[b.dataset.v] = 1; else delete st.types[b.dataset.v];
    st.spot = ''; update();
  });
  $('fId').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var v = b.dataset.v, other = v === 'park' ? 'nonpark' : 'park';
    if (st.ids[v] && !st.ids[other]) return;   // 至少保留一種
    b.classList.toggle('on');
    if (st.ids[v]) delete st.ids[v]; else st.ids[v] = 1;
    st.spot = ''; update();
  });
  $('fCounty').addEventListener('change', function () { setCounty(this.value); });
  ['fLand', 'fBldg', 'fBudget'].forEach(function (id) {
    $(id).addEventListener('change', function () { st[{ fLand: 'land', fBldg: 'bldg', fBudget: 'budget' }[id]] = this.value; st.spot = ''; update(); });
  });
  $('fReset').addEventListener('click', function () {
    st = { deal: '', types: {}, county: '', land: '', bldg: '', budget: '', ids: { park: 1, nonpark: 1 }, spot: '' };
    [].forEach.call($('fDeal').children, function (x, i) { x.classList.toggle('on', i === 0); });
    [].forEach.call($('fType').children, function (x) { x.classList.remove('on'); });
    [].forEach.call($('fId').children, function (x) { x.classList.add('on'); });
    $('fCounty').value = $('fLand').value = $('fBldg').value = '';
    fillBudget(); update();
  });
  $('mapBack').addEventListener('click', function () { setCounty(''); });
  $('spotClear').addEventListener('click', function () { st.spot = ''; update(); });

  fillBudget();
  renderList();
  (window.TW_TOPO ? Promise.resolve(window.TW_TOPO) : fetch('assets/taiwan.json').then(function (r) { return r.json(); })).then(function (t) {
    topo = t;
    counties = topojson.feature(t, t.objects.counties).features;
    towns = topojson.feature(t, t.objects.towns).features;
    drawMap();
    document.body.dataset.ready = '1';
  });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(drawMap, 150); });
})();
