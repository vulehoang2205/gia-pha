/* Sơ đồ cây gia phả — SVG tương tác: kéo, zoom, thu gọn/mở rộng từng nhánh */
(function (root) {
  'use strict';

  /* Phong cách "blended family tree": avatar tròn + pill tên, màu theo đời, nền sáng */
  var CARD_W = 180, SPOUSE_GAP = 28, SIB_GAP = 64, GEN_GAP = 100;
  var AVATAR_R = 32, AVATAR_CY = 38;
  var PILL_W = 164, PILL_H = 50, PILL_Y = 78;
  var CARD_H = PILL_Y + PILL_H + 8; // 136
  /* màu pill theo đời: [nền pill, viền/chữ avatar] */
  var GEN_COLORS = [
    ['#b3c6a5', '#5f7a52'], // đời 1 — xanh sage
    ['#eec39b', '#b06a3b'], // đời 2 — đào
    ['#f5e6bd', '#a8842f'], // đời 3 — kem vàng
    ['#c9d8e8', '#4a6b8a'], // đời 4 — xanh dương nhạt
    ['#d9c2d9', '#7a4a7a']  // đời 5+ — tím nhạt
  ];
  function genColor(g) {
    var i = ((g || 1) - 1) % GEN_COLORS.length;
    return GEN_COLORS[i];
  }
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }

  function esc(s) { return String(s == null ? '' : s); }

  var view = {
    svg: null, vp: null, db: null, gen: {},
    rootId: null, collapsed: {}, selectedId: null,
    units: [], unitByPrimary: {},
    tx: 0, ty: 0, k: 1,
    handlers: {}
  };

  function on(evt, fn) { view.handlers[evt] = fn; }
  function fire(evt, arg) { if (view.handlers[evt]) view.handlers[evt](arg); }

  /* ---------- dựng đơn vị gia đình (người + các vợ/chồng) ---------- */
  function buildUnits(db) {
    var parent = {};
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function union(a, b) { parent[find(a)] = find(b); }
    db.members.forEach(function (m) { parent[m.id] = m.id; });
    db.members.forEach(function (m) { (m.spouseIds || []).forEach(function (s) { if (parent[s]) union(m.id, s); }); });
    var groups = {};
    db.members.forEach(function (m) {
      var r = find(m.id);
      (groups[r] = groups[r] || []).push(m);
    });
    var units = [], byMember = {};
    Object.keys(groups).forEach(function (r) {
      var ms = groups[r];
      // primary: người có cha/mẹ trong dữ liệu (người trong họ), vợ/chồng xếp sau theo thứ tự hôn nhân
      ms.sort(function (a, b) {
        var ap = (a.fatherId || a.motherId) ? 0 : 1, bp = (b.fatherId || b.motherId) ? 0 : 1;
        if (ap !== bp) return ap - bp;
        return (a.createdAt || '') < (b.createdAt || '') ? -1 : 1;
      });
      var primary = ms[0];
      var spOrder = primary.spouseIds || [];
      ms = [primary].concat(ms.slice(1).sort(function (a, b) {
        var ia = spOrder.indexOf(a.id), ib = spOrder.indexOf(b.id);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return a.name.localeCompare(b.name, 'vi');
      }));
      var u = { primary: primary, members: ms.slice(), children: [], x: 0, y: 0, w: 0, depth: 0 };
      ms.forEach(function (m) { byMember[m.id] = u; });
      units.push(u);
    });
    // con của unit = unit chứa các con (loại trùng)
    units.forEach(function (u) {
      var seen = {}, kids = [];
      u.members.forEach(function (m) {
        root.Store.childrenOf(db, m.id).forEach(function (c) {
          var cu = byMember[c.id];
          if (cu && cu !== u && !seen[cu.primary.id]) { seen[cu.primary.id] = 1; kids.push(cu); }
        });
      });
      // slot anh em: con cả bên trái -> con út bên phải (thứ tự khai báo, rồi ngày sinh)
      kids.sort(function (a, b) { return root.Store.siblingSort(a.primary, b.primary); });
      u.children = kids;
      kids.forEach(function (k) { k.parentUnit = u; });
    });
    return { units: units, byMember: byMember };
  }

  function unitWidth(u) {
    return u.members.length * CARD_W + (u.members.length - 1) * SPOUSE_GAP;
  }

  function countDesc(u) {
    var n = 0;
    u.children.forEach(function (c) { n += 1 + countDesc(c); });
    return n;
  }

  function layoutUnit(u, depth) {
    u.depth = depth;
    var uw = unitWidth(u);
    if (view.collapsed[u.primary.id]) {
      u.w = Math.max(uw, 120); u.kids = []; u.descCount = countDesc(u);
      return;
    }
    u.kids = u.children;
    var x = 0;
    u.kids.forEach(function (k) {
      layoutUnit(k, depth + 1);
      k._lx = x; x += k.w + SIB_GAP;
    });
    var kidsW = u.kids.length ? x - SIB_GAP : 0;
    u.w = Math.max(uw, kidsW);
    var startX = -u.w / 2;
    var kidStart = startX + (u.w - kidsW) / 2;
    u.kids.forEach(function (k) { k._lx = kidStart + k._lx; });
    u.descCount = countDesc(u);
  }

  function placeUnit(u, absX, absY) {
    u.x = absX; u.y = absY; // x = tâm unit
    var uw = unitWidth(u);
    u.members.forEach(function (m, i) {
      m._cx = absX - uw / 2 + i * (CARD_W + SPOUSE_GAP);
      m._cy = absY;
    });
    (u.kids || []).forEach(function (k) {
      placeUnit(k, absX + k._lx + k.w / 2, absY + CARD_H + GEN_GAP);
    });
  }

  /* ---------- vẽ ---------- */
  function shortName(name, max) {
    max = max || 22;
    return name.length > max ? name.slice(0, max - 1) + '…' : name;
  }

  function years(m) {
    function y(s) { return s ? s.slice(0, 4) : ''; }
    if (m.alive) return y(m.dob) ? 's.' + y(m.dob) : '';
    var a = y(m.dob), b = y(m.dod);
    if (a && b) return a + ' – ' + b;
    if (a) return a + ' –';
    return '';
  }

  var SPOUSE_ORD = ['cả', 'hai', 'ba', 'tư', 'năm', 'sáu', 'bảy', 'tám'];
  function drawCard(g, m, gen, roleLabel, displayGen, isTopUnit) {
    var cx = m._cx + CARD_W / 2, top = m._cy;
    var genNo = displayGen || gen[m.id] || 0;
    var isRoot = !!isTopUnit;
    var grp = el('g', { 'class': 'tnode', 'data-id': m.id }, g);
    // nhãn vai trò phía trên thẻ: Vợ cả / Vợ hai / chi nhánh…
    if (roleLabel) {
      var lw = Math.max(56, roleLabel.length * 8.5 + 18);
      el('rect', { x: cx - lw / 2, y: top - 26, width: lw, height: 20, rx: 4, 'class': 'role-ribbon' }, grp);
      el('text', { x: cx, y: top - 12, 'text-anchor': 'middle', 'class': 'role-ribbon-t', text: roleLabel }, grp);
    }
    /* Thẻ kiểu bài vị: viền đôi đỏ son + vàng, dải đời trên đầu thẻ */
    var cardX = m._cx + 6, cardW = CARD_W - 12;
    el('rect', { x: cardX, y: top, width: cardW, height: CARD_H, rx: 10,
      'class': 'person-card' + (isRoot ? ' person-card-root' : '') }, grp);
    el('rect', { x: cardX + 4, y: top + 4, width: cardW - 8, height: CARD_H - 8, rx: 7,
      'class': 'person-card-inner' + (isRoot ? ' person-card-inner-root' : '') }, grp);
    // dải đời
    el('path', { d: 'M' + (cardX + 4) + ' ' + (top + 26) + ' L' + (cardX + 4) + ' ' + (top + 11) +
      ' Q' + (cardX + 4) + ' ' + (top + 4) + ' ' + (cardX + 11) + ' ' + (top + 4) +
      ' L' + (cardX + cardW - 11) + ' ' + (top + 4) +
      ' Q' + (cardX + cardW - 4) + ' ' + (top + 4) + ' ' + (cardX + cardW - 4) + ' ' + (top + 11) +
      ' L' + (cardX + cardW - 4) + ' ' + (top + 26) + ' Z',
      'class': 'gen-band' + (isRoot ? ' gen-band-root' : '') }, grp);
    el('text', { x: cx, y: top + 19, 'text-anchor': 'middle',
      'class': 'gen-band-t' + (isRoot ? ' gen-band-t-root' : ''),
      text: isRoot && genNo === 1 ? '✦ THỦY TỔ · ĐỜI 1 ✦' : 'ĐỜI ' + (genNo || '?') }, grp);
    // avatar tròn viền vàng
    var acx = cx, acy = top + 58, ar = 25;
    if (m.avatar) {
      var img = el('image', { x: acx - ar, y: acy - ar, width: ar * 2, height: ar * 2, href: m.avatar }, grp);
      el('clipPath', { id: 'clip-' + m.id }, grp).appendChild(el('circle', { cx: acx, cy: acy, r: ar }));
      img.setAttribute('clip-path', 'url(#clip-' + m.id + ')');
      el('circle', { cx: acx, cy: acy, r: ar, fill: 'none', stroke: '#c19a3d', 'stroke-width': 2.5 }, grp);
    } else {
      var fill = !m.alive ? '#8a7a63' : (m.gender === 'female' ? '#a63a2b' : '#20302a');
      el('circle', { cx: acx, cy: acy, r: ar, fill: fill, stroke: '#c19a3d', 'stroke-width': 2 }, grp);
      el('text', { x: acx, y: acy + 8, 'text-anchor': 'middle', 'class': 'avatar-init', text: m.name.trim().charAt(0).toUpperCase() }, grp);
    }
    if (m.id === view.selectedId) el('rect', { x: cardX - 4, y: top - 4, width: cardW + 8, height: CARD_H + 8, rx: 12, 'class': 'card-ring-sel' }, grp);
    else if (m.id === view.rootId) el('rect', { x: cardX - 4, y: top - 4, width: cardW + 8, height: CARD_H + 8, rx: 12, 'class': 'card-ring-root' }, grp);
    // tên + năm
    el('text', { x: cx, y: top + 104, 'text-anchor': 'middle',
      'class': 'person-name' + (isRoot ? ' person-name-root' : ''), text: shortName(m.name, 20) }, grp);
    var yr = years(m);
    el('text', { x: cx, y: top + 122, 'text-anchor': 'middle',
      'class': 'person-sub' + (isRoot ? ' person-sub-root' : ''),
      text: yr || (m.alive ? 'Còn sống' : 'Đã mất') }, grp);
    if (!m.alive) el('text', { x: cardX + cardW - 13, y: top + 44, 'text-anchor': 'middle', 'class': 'deceased-mark', text: '✝' }, grp);
    grp.addEventListener('click', function (ev) { ev.stopPropagation(); fire('select', m.id); });
  }

  function drawUnit(g, u) {
    var i;
    // đường nối vợ/chồng (ngang qua giữa pill)
    for (i = 1; i < u.members.length; i++) {
      var a = u.members[i - 1], b = u.members[i];
      var ly = a._cy + CARD_H / 2;
      el('line', {
        x1: a._cx + CARD_W - 6, y1: ly,
        x2: b._cx + 6, y2: ly, 'class': 'spouse-link'
      }, g);
      var mx = (a._cx + CARD_W - 6 + b._cx + 6) / 2;
      el('path', { d: 'M' + mx + ' ' + (ly - 6) + ' L' + (mx + 6) + ' ' + ly + ' L' + mx + ' ' + (ly + 6) + ' L' + (mx - 6) + ' ' + ly + ' Z', 'class': 'spouse-knot' }, g);
    }
    // đường nối xuống con
    var kids = u.kids || [];
    if (kids.length) {
      var x1 = u.x, yTop = u.y + CARD_H, yMid = yTop + GEN_GAP / 2;
      var xs = kids.map(function (k) { return k.x; });
      var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
      el('line', { x1: x1, y1: yTop, x2: x1, y2: yMid, 'class': 'drop' }, g);
      el('line', { x1: minX, y1: yMid, x2: maxX, y2: yMid, 'class': 'drop' }, g);
      kids.forEach(function (k) {
        el('line', { x1: k.x, y1: yMid, x2: k.x, y2: k.y, 'class': 'drop' }, g);
      });
    }
    // nút thu gọn
    if (u.children.length) {
      var collapsed = !!view.collapsed[u.primary.id];
      var bx = u.x, by = u.y + CARD_H + (kids.length ? 0 : 18);
      var btn = el('g', { 'class': 'collapse-btn', cursor: 'pointer', transform: 'translate(' + bx + ',' + by + ')' }, g);
      el('circle', { r: 13, 'class': 'cb-circle' }, btn);
      el('text', { 'text-anchor': 'middle', y: 5, 'class': 'cb-t', text: collapsed ? '+' : '−' }, btn);
      if (collapsed && u.descCount) {
        el('text', { x: 20, y: 5, 'class': 'cb-count', text: '+' + u.descCount }, btn);
      }
      btn.addEventListener('click', function (ev) { ev.stopPropagation(); fire('toggle', u.primary.id); });
    }
    u.members.forEach(function (m, idx) {
      var label = null;
      if (idx === 0) {
        if (m.branch) label = m.branch;
      } else {
        var base = m.gender === 'female' ? 'Vợ' : 'Chồng';
        label = u.members.length > 2 ? base + ' ' + (SPOUSE_ORD[idx - 1] || (idx)) : base;
        if (m.branch && m.branch !== u.primary.branch) label += ' · ' + m.branch;
      }
      drawCard(g, m, view.gen, label, (view._genBase || 1) + (u.depth || 0), (u.depth || 0) === 0);
    });
    (u.kids || []).forEach(function (k) { drawUnit(g, k); });
  }

  function draw() {
    var svg = view.svg;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var defs = el('defs', {}, svg);
    view.vp = el('g', { id: 'vp' }, svg);
    applyTransform();

    var built = buildUnits(view.db);
    view.units = built.units; view.unitByPrimary = {};
    built.units.forEach(function (u) { view.unitByPrimary[u.primary.id] = built.byMember[u.primary.id]; });

    var roots;
    if (view.rootId && built.byMember[view.rootId]) {
      roots = [built.byMember[view.rootId]];
    } else {
      roots = built.units.filter(function (u) { return !u.parentUnit; });
      // sắp xếp thủy tổ có con trước
      roots.sort(function (a, b) { return b.children.length - a.children.length; });
    }
    if (!roots.length) {
      var t = el('text', { x: 40, y: 80, 'class': 'empty-tree', text: 'Chưa có dữ liệu — hãy thêm thành viên đầu tiên.' }, view.vp);
      return;
    }
    roots.forEach(function (r) { layoutUnit(r, 0); });
    var totalW = 0;
    roots.forEach(function (r) { totalW = Math.max(totalW, r.w); });
    // tiêu đề cây (tên dòng họ) — cũng xuất hiện khi xuất PNG
    var topPad = 60;
    if (view.title) {
      topPad = 96;
      el('text', { x: 0, y: 36, 'text-anchor': 'middle', 'class': 'tree-title', text: view.title }, view.vp);
      var gv = Object.keys(view.gen).map(function (k) { return view.gen[k]; });
      var mg = gv.length ? Math.max.apply(null, gv) : 0;
      el('text', { x: 0, y: 60, 'text-anchor': 'middle', 'class': 'tree-subtitle', text: view.db.members.length + ' thành viên' + (mg ? ' · ' + mg + ' đời' : '') }, view.vp);
      el('text', { x: 0, y: 82, 'text-anchor': 'middle', 'class': 'tree-ornament', text: '— ❦ —' }, view.vp);
    }
    var y = topPad;
    roots.forEach(function (r, i) {
      placeUnit(r, 0, y);
      // dãn các cây rời nhau theo chiều dọc
      var maxY = 0;
      (function scan(u) { maxY = Math.max(maxY, u.y + CARD_H); (u.kids || []).forEach(scan); })(r);
      y = maxY + 140;
    });
    // căn giữa theo cây rộng nhất
    // nhãn đời bên trái
    var genBase = view.rootId ? (view.gen[view.rootId] || 1) : 1;
    var depths = {};
    roots.forEach(function (r) { (function scan(u) { depths[u.depth] = 1; (u.kids || []).forEach(scan); })(r); });
    Object.keys(depths).forEach(function (d) {
      var yy = topPad + (+d) * (CARD_H + GEN_GAP) + CARD_H / 2;
      // vị trí x: lề trái của toàn bộ
      var minX = Infinity;
      roots.forEach(function (r) { (function scan(u) { if (u.depth === +d) u.members.forEach(function (m) { minX = Math.min(minX, m._cx); }); (u.kids || []).forEach(scan); })(r); });
      if (minX !== Infinity) {
        el('text', { x: minX - 90, y: yy + 6, 'class': 'gen-label', text: 'Đời ' + (genBase + (+d)) }, view.vp);
      }
    });
    view._genBase = genBase;
    roots.forEach(function (r) { drawUnit(view.vp, r); });
    view._contentW = totalW;
    /* dữ liệu cho cột đời cố định + bản đồ nhỏ */
    view._genRows = Object.keys(depths).map(function (d) {
      return { gen: genBase + (+d), y: topPad + (+d) * (CARD_H + GEN_GAP) + CARD_H / 2 };
    });
    var bb = { minX: Infinity, maxX: -Infinity, minY: topPad - 40, maxY: 0 };
    roots.forEach(function (r) {
      (function scan(u) {
        u.members.forEach(function (m) {
          bb.minX = Math.min(bb.minX, m._cx); bb.maxX = Math.max(bb.maxX, m._cx + CARD_W);
        });
        bb.maxY = Math.max(bb.maxY, u.y + CARD_H);
        (u.kids || []).forEach(scan);
      })(r);
    });
    view._bbox = bb;
    view._unitsFlat = [];
    roots.forEach(function (r) {
      (function scan(u) { view._unitsFlat.push(u); (u.kids || []).forEach(scan); })(r);
    });
    fire('drawn', view);
  }

  /* ---------- pan / zoom ---------- */
  function applyTransform() {
    if (view.vp) view.vp.setAttribute('transform', 'translate(' + view.tx + ',' + view.ty + ') scale(' + view.k + ')');
    fire('transform', view);
  }
  /* Đưa một điểm nội dung về giữa khung nhìn */
  function centerOn(cx, cy) {
    if (!view.svg) return;
    var r = view.svg.getBoundingClientRect();
    view.tx = r.width / 2 - cx * view.k;
    view.ty = r.height / 2 - cy * view.k;
    applyTransform();
  }

  function zoomAt(cx, cy, factor) {
    var k2 = Math.min(2.5, Math.max(0.2, view.k * factor));
    var f = k2 / view.k;
    view.tx = cx - (cx - view.tx) * f;
    view.ty = cy - (cy - view.ty) * f;
    view.k = k2;
    applyTransform();
  }

  function fit(opts) {
    if (!view.vp) return;
    try {
      var bb = view.vp.getBBox();
      var r = view.svg.getBoundingClientRect();
      if (bb.width === 0) return;
      var k = Math.min((r.width - 80) / bb.width, (r.height - 80) / bb.height, 1.2);
      /* Điện thoại: giữ thẻ đủ lớn để đọc/chạm, người dùng kéo xem các nhánh */
      var minK = (opts && opts.minScale) || 0.2;
      k = Math.max(minK, k);
      view.k = k;
      view.tx = (r.width - bb.width * k) / 2 - bb.x * k;
      view.ty = 40 - bb.y * k;
      applyTransform();
    } catch (e) { /* svg chưa render */ }
  }

  function resetView() {
    var r = view.svg.getBoundingClientRect();
    view.k = 1; view.tx = r.width / 2; view.ty = 40;
    applyTransform();
  }

  function bindPanZoom() {
    var svg = view.svg, dragging = false, lx = 0, ly = 0;
    var pts = {}; // pointerId -> {x,y} (để pinch-zoom 2 ngón trên điện thoại)
    function pinchDist() {
      var ids = Object.keys(pts);
      if (ids.length < 2) return 0;
      var a = pts[ids[0]], b = pts[ids[1]];
      return Math.hypot(a.x - b.x, a.y - b.y);
    }
    var lastPinch = 0;
    svg.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(pts).length === 2) { dragging = false; lastPinch = pinchDist(); svg.classList.remove('grabbing'); return; }
      if (e.target.closest('.tnode') || e.target.closest('.collapse-btn')) return;
      dragging = true; lx = e.clientX; ly = e.clientY;
      try { svg.setPointerCapture(e.pointerId); } catch (err) {}
      svg.classList.add('grabbing');
    });
    svg.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length >= 2) {
        var d = pinchDist();
        if (lastPinch > 0 && d > 0) {
          var r = svg.getBoundingClientRect();
          var mx = (pts[ids[0]].x + pts[ids[1]].x) / 2 - r.left;
          var my = (pts[ids[0]].y + pts[ids[1]].y) / 2 - r.top;
          zoomAt(mx, my, d / lastPinch);
        }
        lastPinch = d;
        return;
      }
      if (!dragging) return;
      view.tx += e.clientX - lx; view.ty += e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      applyTransform();
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      svg.addEventListener(ev, function (e) {
        delete pts[e.pointerId];
        if (Object.keys(pts).length < 2) lastPinch = 0;
        if (Object.keys(pts).length === 0) { dragging = false; svg.classList.remove('grabbing'); }
      });
    });
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = svg.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });
  }

  function exportPNG(filename, hiRes) {
    var svg = view.svg;
    var clone = svg.cloneNode(true);
    clone.querySelector('#vp').setAttribute('transform', '');
    var bb;
    try { bb = view.vp.getBBox(); } catch (e) { return; }
    var pad = 60;
    /* — Tiêu đề chuyên nghiệp cho file in — */
    var clanName = (view.db && view.db.clanName) || 'Dòng họ';
    var nMem = (view.db && view.db.members) ? view.db.members.length : 0;
    var titleH = Math.max(130, Math.min(280, bb.width / 8));
    var footH = Math.round(titleH * 0.5);
    var cx = bb.x + bb.width / 2;
    var vx = bb.x - pad, vy = bb.y - pad - titleH;
    var vw = bb.width + pad * 2, vh = bb.height + pad * 2 + titleH + footH;
    var t1 = Math.round(titleH * 0.40), t2 = Math.round(titleH * 0.19);
    clone.setAttribute('width', vw);
    clone.setAttribute('height', vh);
    clone.setAttribute('viewBox', vx + ' ' + vy + ' ' + vw + ' ' + vh);
    // nền
    var bg = document.createElementNS(NS, 'rect');
    bg.setAttribute('x', vx); bg.setAttribute('y', vy);
    bg.setAttribute('width', vw); bg.setAttribute('height', vh);
    bg.setAttribute('fill', '#fdfcf7');
    clone.insertBefore(bg, clone.firstChild);
    // khối tiêu đề
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('font-family', "'Times New Roman', Georgia, serif");
    g.setAttribute('text-anchor', 'middle');
    var tt = document.createElementNS(NS, 'text');
    tt.setAttribute('x', cx); tt.setAttribute('y', vy + titleH * 0.44);
    tt.setAttribute('font-size', t1); tt.setAttribute('font-weight', 'bold');
    tt.setAttribute('fill', '#9c2b2e'); tt.setAttribute('letter-spacing', '4');
    tt.textContent = 'GIA PHẢ DÒNG HỌ ' + String(clanName).toUpperCase();
    g.appendChild(tt);
    var st = document.createElementNS(NS, 'text');
    st.setAttribute('x', cx); st.setAttribute('y', vy + titleH * 0.68);
    st.setAttribute('font-size', t2); st.setAttribute('fill', '#6a5f47');
    st.textContent = 'Phả đồ các đời · ' + nMem + ' thành viên';
    g.appendChild(st);
    var ln = document.createElementNS(NS, 'rect');
    ln.setAttribute('x', cx - vw * 0.22); ln.setAttribute('y', vy + titleH * 0.80);
    ln.setAttribute('width', vw * 0.44); ln.setAttribute('height', Math.max(2, t2 / 8));
    ln.setAttribute('fill', '#b08d3e');
    g.appendChild(ln);
    var ft = document.createElementNS(NS, 'text');
    ft.setAttribute('x', cx); ft.setAttribute('y', vy + vh - footH * 0.32);
    ft.setAttribute('font-size', Math.round(t2 * 0.85)); ft.setAttribute('fill', '#9a8f76');
    ft.textContent = 'Biên soạn ngày ' + new Date().toLocaleDateString('vi-VN');
    g.appendChild(ft);
    clone.insertBefore(g, bg.nextSibling);
    // nhúng style
    var style = document.createElementNS(NS, 'style');
    style.textContent = document.getElementById('tree-svg-css').textContent;
    clone.insertBefore(style, clone.firstChild);
    var xml = new XMLSerializer().serializeToString(clone);
    var img = new Image();
    img.onload = function () {
      var scale = hiRes || 2;
      var cv = document.createElement('canvas');
      cv.width = vw * scale; cv.height = vh * scale;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#fdfcf7'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      /* Đóng dấu nguồn ở góc dưới ảnh xuất */
      ctx.font = '600 ' + Math.max(13, Math.round(13 * scale)) + 'px sans-serif';
      ctx.fillStyle = 'rgba(166,58,43,.75)';
      ctx.textAlign = 'right';
      ctx.fillText('🏛️ Gia Phả — giaphadongho.io.vn', cv.width - 14 * scale, cv.height - 12 * scale);
      cv.toBlob(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename || 'cay-gia-pha.png';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  }

  /* ---------- In phả đồ khổ lớn 120×240cm treo nhà thờ họ ----------
     PNG đúng khổ 120×240cm @150dpi (7087×14173px) kèm metadata DPI,
     khung viền + tiêu đề trang trọng, cây căn giữa. Máy yếu tự hạ 100dpi. */
  function crc32(bytes) {
    var table = crc32._t;
    if (!table) {
      table = crc32._t = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        table[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) crc = table[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function pngWithDpi(blob, dpi, done) {
    blob.arrayBuffer().then(function (buf) {
      try {
        var src = new Uint8Array(buf);
        var ppm = Math.round(dpi / 0.0254); // pixels per meter
        var data = new Uint8Array(9);
        var dv = new DataView(data.buffer);
        dv.setUint32(0, ppm); dv.setUint32(4, ppm); data[8] = 1;
        var type = new Uint8Array([0x70, 0x48, 0x59, 0x73]); // pHYs
        var chunk = new Uint8Array(4 + 4 + 9 + 4);
        var cdv = new DataView(chunk.buffer);
        cdv.setUint32(0, 9);
        chunk.set(type, 4); chunk.set(data, 8);
        var crcBytes = new Uint8Array(13); crcBytes.set(type, 0); crcBytes.set(data, 4);
        cdv.setUint32(17, crc32(crcBytes));
        // chèn sau IHDR (8 byte chữ ký + 25 byte IHDR)
        var out = new Uint8Array(src.length + chunk.length);
        out.set(src.subarray(0, 33), 0);
        out.set(chunk, 33);
        out.set(src.subarray(33), 33 + chunk.length);
        done(new Blob([out], { type: 'image/png' }));
      } catch (e) { done(blob); }
    }).catch(function () { done(blob); });
  }

  function exportPrint120x240(filename, onDone) {
    var svg = view.svg;
    var clone = svg.cloneNode(true);
    clone.querySelector('#vp').setAttribute('transform', '');
    var bb;
    try { bb = view.vp.getBBox(); } catch (e) { if (onDone) onDone(false); return; }
    var pad = 40;
    var vx = bb.x - pad, vy = bb.y - pad, vw = bb.width + pad * 2, vh = bb.height + pad * 2;
    clone.setAttribute('width', vw);
    clone.setAttribute('height', vh);
    clone.setAttribute('viewBox', vx + ' ' + vy + ' ' + vw + ' ' + vh);
    var style = document.createElementNS(NS, 'style');
    style.textContent = document.getElementById('tree-svg-css').textContent;
    clone.insertBefore(style, clone.firstChild);
    var xml = new XMLSerializer().serializeToString(clone);
    var clanName = (view.db && view.db.clanName) || 'Dòng họ';
    var nMem = (view.db && view.db.members) ? view.db.members.length : 0;
    var img = new Image();
    img.onload = function () {
      function render(dpi) {
        var W = Math.round(120 / 2.54 * dpi), H = Math.round(240 / 2.54 * dpi);
        var cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        var ctx = cv.getContext('2d');
        if (!ctx) return false;
        // nền giấy
        ctx.fillStyle = '#fdf8ec'; ctx.fillRect(0, 0, W, H);
        // khung viền đôi
        var m1 = W * 0.022, m2 = W * 0.034;
        ctx.strokeStyle = '#9c2b2e'; ctx.lineWidth = Math.max(6, W * 0.0016);
        ctx.strokeRect(m1, m1, W - m1 * 2, H - m1 * 2);
        ctx.strokeStyle = '#b08d3e'; ctx.lineWidth = Math.max(3, W * 0.0008);
        ctx.strokeRect(m2, m2, W - m2 * 2, H - m2 * 2);
        // tiêu đề
        var cx = W / 2;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#9c2b2e';
        ctx.font = 'bold ' + Math.round(W * 0.052) + 'px "Times New Roman", Georgia, serif';
        ctx.fillText('PHẢ ĐỒ DÒNG HỌ', cx, H * 0.052);
        ctx.font = 'bold ' + Math.round(W * 0.068) + 'px "Times New Roman", Georgia, serif';
        ctx.fillText(String(clanName).toUpperCase(), cx, H * 0.052 + W * 0.085);
        ctx.fillStyle = '#6a5f47';
        ctx.font = Math.round(W * 0.026) + 'px "Times New Roman", Georgia, serif';
        ctx.fillText('Cây gia phả các đời · ' + nMem + ' thành viên', cx, H * 0.052 + W * 0.128);
        // đường kẻ vàng
        ctx.fillStyle = '#b08d3e';
        ctx.fillRect(cx - W * 0.20, H * 0.052 + W * 0.148, W * 0.40, Math.max(4, W * 0.0012));
        // vùng cây: từ dưới tiêu đề tới trên chân trang, căn giữa giữ tỉ lệ
        var top = H * 0.052 + W * 0.175, bottom = H * 0.965;
        var availW = W - m2 * 2 - W * 0.03, availH = bottom - top;
        var scale = Math.min(availW / vw, availH / vh);
        var dw = vw * scale, dh = vh * scale;
        ctx.drawImage(img, cx - dw / 2, top + (availH - dh) / 2, dw, dh);
        // chân trang
        ctx.fillStyle = '#9a8f76';
        ctx.font = Math.round(W * 0.022) + 'px "Times New Roman", Georgia, serif';
        ctx.fillText('Biên soạn ngày ' + new Date().toLocaleDateString('vi-VN') + ' · Khổ in 120 × 240 cm', cx, H * 0.982);
        return cv;
      }
      var dpi = 150, cv = null;
      try { cv = render(dpi); } catch (e) { cv = null; }
      if (!cv) { dpi = 100; try { cv = render(dpi); } catch (e) { cv = null; } }
      if (!cv) { if (onDone) onDone(false); return; }
      cv.toBlob(function (blob) {
        if (!blob && dpi > 100) { // máy yếu: hạ dpi thử lại
          dpi = 100;
          try { cv = render(dpi); } catch (e) { cv = null; }
          if (!cv) { if (onDone) onDone(false); return; }
          cv.toBlob(function (b2) { finish(b2, dpi); });
          return;
        }
        finish(blob, dpi);
      });
      function finish(blob, usedDpi) {
        if (!blob) { if (onDone) onDone(false); return; }
        pngWithDpi(blob, usedDpi, function (finalBlob) {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(finalBlob);
          a.download = filename || 'pha-do-120x240.png';
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 8000);
          if (onDone) onDone(true, { dpi: usedDpi, w: cv.width, h: cv.height });
        });
      }
    };
    img.onerror = function () { if (onDone) onDone(false); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  }

  function mount(svg) {
    view.svg = svg;
    bindPanZoom();
  }

  function render(db, gen, opts) {
    opts = opts || {};
    view.db = db; view.gen = gen;
    if (opts.rootId !== undefined) view.rootId = opts.rootId;
    if (opts.collapsed !== undefined) view.collapsed = opts.collapsed;
    if (opts.selectedId !== undefined) view.selectedId = opts.selectedId;
    if (opts.title !== undefined) view.title = opts.title;
    draw();
  }

  function refresh() { draw(); }

  root.TreeView = {
    mount: mount, render: render, refresh: refresh,
    on: on, fit: fit, resetView: resetView, zoomAt: zoomAt, exportPNG: exportPNG,
    exportPrint120x240: exportPrint120x240, centerOn: centerOn,
    get state() { return view; }
  };
})(typeof window !== 'undefined' ? window : this);
