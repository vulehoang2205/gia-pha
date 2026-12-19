/* Gia Phả — logic giao diện (phần 1/2: dữ liệu, tài khoản, dòng họ, cây, thành viên) */
'use strict';
  var S = window.Store, Lunar = window.Lunar, TreeView = window.TreeView;

  var db = S.load();
  var gen = S.computeGenerations(db);
  var ui = { tab: 'dashboard', treeRootId: null, collapsed: {}, selectedId: null, pendingSpouse: null };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ================= GÓI TÀI KHOẢN ================= */
  /* FREE_MODE: true = tạm mở toàn bộ tính năng miễn phí (thu thập user), tắt mọi paywall.
     Muốn thu phí lại: đổi thành false. */
  var FREE_MODE = true;
  var PLAN_INFO = {
    classic: { name: 'Classic', icon: '🥉', price: 'Miễn phí' },
    gold: { name: 'Gold', icon: '🥇', price: '49K/tháng · 499K/năm' },
    platinum: { name: 'Platinum', icon: '💎', price: '149K/tháng · 1.499K/năm' }
  };
  /* Chu kỳ thanh toán cho gói trả phí */
  var PLAN_CYCLES = {
    gold: [
      { c: 'thang', price: '49K', amount: 49000 },
      { c: 'nam', price: '499K', amount: 499000, save: 'Tiết kiệm 89K/năm' }
    ],
    platinum: [
      { c: 'thang', price: '149K', amount: 149000 },
      { c: 'nam', price: '1.499K', amount: 1499000, save: 'Tiết kiệm 289K/năm' }
    ]
  };
  function planCycle(t, c) {
    var arr = PLAN_CYCLES[t] || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].c === c) return arr[i];
    return arr[1] || arr[0];
  }
  function myPlan() {
    if (FREE_MODE) return 'platinum';
    if (window.Cloud && Cloud.planTier) return Cloud.planTier();
    return 'classic';
  }
  function planRank(t) { return t === 'platinum' ? 2 : t === 'gold' ? 1 : 0; }
  function planLabel(t) {
    var p = PLAN_INFO[t] || PLAN_INFO.classic;
    return p.icon + ' ' + p.name;
  }
  /* Chặn tính năng theo gói — trả về true nếu được phép, false nếu đã mở modal nâng cấp */
  function needPlan(minTier, featureName) {
    if (planRank(myPlan()) >= planRank(minTier)) return true;
    openUpgrade(featureName, minTier);
    return false;
  }
  function openUpgrade(featureName, minTier) {
    var cur = myPlan();
    var need = PLAN_INFO[minTier] || PLAN_INFO.gold;
    $('upgTitle').textContent = '🔒 ' + (featureName || 'Tính năng này') + ' cần gói ' + need.name;
    $('upgCur').innerHTML = 'Gói hiện tại của bạn: <b>' + planLabel(cur) + '</b>';
    var rows = [
      { t: 'classic', feats: ['Cây cá nhân không giới hạn', 'Đồng bộ cloud', 'Nhắc giỗ, chữ to', 'Nhập GEDCOM, OCR 20 trang/tháng'] },
      { t: 'gold', feats: ['Mọi thứ của Classic', 'Dòng họ chung', 'Trang công khai + Danh bạ', 'Xuất GEDCOM', 'OCR không giới hạn, QR công đức'] },
      { t: 'platinum', feats: ['Mọi thứ của Gold', 'In ấn: sách gia phả PDF + file in khổ lớn', 'Tên miền riêng', 'Quản lý nhiều dòng họ', 'Ưu tiên hỗ trợ'] }
    ];
    $('upgTable').innerHTML = rows.map(function (r) {
      var p = PLAN_INFO[r.t];
      var isCur = r.t === cur;
      var cycHtml = '';
      if (r.t !== 'classic' && !isCur) {
        cycHtml = '<div class="upg-cycles">' + PLAN_CYCLES[r.t].map(function (cy) {
          return '<button class="btn primary sm" data-upg="' + r.t + '" data-cycle="' + cy.c + '">Nâng cấp ' +
            (cy.c === 'thang' ? 'tháng' : 'năm') + ' — ' + cy.price +
            (cy.save ? '<span class="upg-save">' + cy.save + '</span>' : '') + '</button>';
        }).join('') + '</div>';
      }
      return '<div class="upg-card' + (r.t === minTier ? ' upg-need' : '') + (isCur ? ' upg-cur' : '') + '">' +
        '<div class="upg-name">' + p.icon + ' ' + p.name + (isCur ? ' <span class="muted-sm">(đang dùng)</span>' : '') + '</div>' +
        '<div class="upg-price">' + p.price + '</div>' +
        '<ul>' + r.feats.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' +
        cycHtml +
        '</div>';
    }).join('');
    $('upgPay').classList.add('hidden');
    $('upgradeModal').classList.remove('hidden');
    $('upgTable').querySelectorAll('[data-upg]').forEach(function (b) {
      b.onclick = function () { showUpgPay(b.dataset.upg, b.dataset.cycle); };
    });
  }
  /* ==== VietQR: tự sinh chuỗi EMV + vẽ QR bằng thư viện nội bộ (không phụ thuộc img.vietqr.io) ==== */
  var VIETQR_BANK_BIN = {
    VIB: '970441', VCB: '970436', VIETCOMBANK: '970436', BIDV: '970418', VIETINBANK: '970415',
    AGRIBANK: '970405', TECHCOMBANK: '970407', MB: '970422', MBBANK: '970422', ACB: '970416',
    VPBANK: '970432', TPBANK: '970423', SACOMBANK: '970403', HDBANK: '970437', SHB: '970443',
    MSB: '970426', OCB: '970448', EXIMBANK: '970431', SEABANK: '970440', LPBANK: '970449',
    NCB: '970428', ABBANK: '970425', SCB: '970429', KIENLONGBANK: '970452', DONGABANK: '970406',
    PGBANK: '970430', BVBANK: '970438', VIETBANK: '970454', OCEANBANK: '970442', GPBANK: '970408'
  };
  function utf8len(s) {
    var n = 0;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); n += c < 128 ? 1 : (c < 2048 ? 2 : 3); }
    return n;
  }
  function vietqrCRC16(s) {
    var crc = 0xFFFF;
    for (var i = 0; i < s.length; i++) {
      crc ^= s.charCodeAt(i) << 8;
      for (var b = 0; b < 8; b++) crc = (crc & 0x8000) ? (((crc << 1) ^ 0x1021) & 0xFFFF) : ((crc << 1) & 0xFFFF);
    }
    return ('000' + crc.toString(16).toUpperCase()).slice(-4);
  }
  function vietqrPayload(bankBin, accountNo, amount, addInfo) {
    function tlv(id, v) {
      v = String(v);
      var L = utf8len(v);
      return id + (L < 10 ? '0' + L : '' + L) + v;
    }
    var s = tlv('00', '01') + tlv('01', '12') +
      tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', bankBin) + tlv('01', accountNo)) + tlv('02', 'QRIBFTTA')) +
      tlv('53', '704') +
      (amount ? tlv('54', amount) : '') +
      tlv('58', 'VN') +
      (addInfo ? tlv('62', tlv('08', addInfo)) : '') +
      '6304';
    return s + vietqrCRC16(s);
  }
  function renderVietQR(el, payload, size) {
    try {
      var qr = qrcode(0, 'M'); qr.addData(payload); qr.make();
      el.innerHTML = qr.createSvgTag({ scalable: true });
      var svg = el.querySelector('svg');
      if (svg) { svg.setAttribute('width', size || 220); svg.setAttribute('height', size || 220); svg.style.maxWidth = '100%'; }
      return true;
    } catch (e) { el.innerHTML = '<p class="muted">Không tạo được mã QR.</p>'; return false; }
  }
  function showUpgPay(tier, cycle) {
    var p = PLAN_INFO[tier];
    var cy = planCycle(tier, cycle);
    var email = (window.Cloud && Cloud.user && Cloud.user.email) || '';
    var content = 'GIAPHA ' + tier.toUpperCase() + ' ' + (cy.c === 'thang' ? 'THANG' : 'NAM') + ' ' + email;
    var cycLabel = cy.c === 'thang' ? 'theo tháng' : 'theo năm';
    $('upgPay').innerHTML =
      '<h4>💳 Thanh toán ' + p.icon + ' ' + p.name + ' ' + cycLabel + ' — ' + cy.price + '</h4>' +
      '<div class="center" id="upgPayQR"></div>' +
      '<p class="muted-sm">VIB · 973512520 · VU LE HOANG<br>Nội dung: <b>' + esc(content) + '</b></p>' +
      '<p>Chuyển khoản xong, nhắn Zalo <b>0973.512.520</b> để được kích hoạt gói (thường trong vài giờ).</p>';
    renderVietQR($('upgPayQR'), vietqrPayload('970441', '973512520', cy.amount, content), 220);
    $('upgPay').classList.remove('hidden');
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; // DD/MM/YYYY
  }
  /* Chuyển đổi ISO (YYYY-MM-DD) <-> DD/MM/YYYY cho ô nhập liệu */
  function isoToDMY(iso) {
    if (!iso) return '';
    var p = iso.split('-'); if (p.length < 3) return '';
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function dmyToISO(s) {
    s = (s || '').trim();
    if (!s) return null;
    var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return 'INVALID';
    var d = +m[1], mo = +m[2], y = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1800 || y > 2100) return 'INVALID';
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return 'INVALID';
    return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  /* Mặt nạ tự thêm dấu / khi gõ ngày DD/MM/YYYY */
  function bindDMYMask(input) {
    input.addEventListener('input', function () {
      var v = input.value.replace(/\D/g, '').slice(0, 8);
      var out = v;
      if (v.length > 4) out = v.slice(0, 2) + '/' + v.slice(2, 4) + '/' + v.slice(4);
      else if (v.length > 2) out = v.slice(0, 2) + '/' + v.slice(2);
      input.value = out;
    });
  }
  function lunarOf(iso) {
    var l = Lunar.solarToLunarISO(iso);
    return l ? Lunar.fmtLunar(l) : '—';
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 2600);
  }

  function persist() {
    db.updatedAt = Date.now();
    var ds = (typeof currentDs === 'function') ? currentDs() : { type: 'personal' };
    if (ds.type === 'clan') {
      if (ds.role === 'viewer') {
        // quyền chỉ xem: hoàn lại mọi sửa đổi
        try { if (lastClanJson) db = JSON.parse(lastClanJson); } catch (e) {}
        gen = S.computeGenerations(db);
        toast('👁️ Bạn chỉ có quyền xem — liên hệ Trưởng họ để được cấp quyền sửa.');
        switchTab(ui.tab || 'dashboard');
        return;
      }
      try { localStorage.setItem('giapha_clan_' + ds.clanId, JSON.stringify(db)); } catch (e) {}
      try { lastClanJson = JSON.stringify(db); } catch (e) {}
      gen = S.computeGenerations(db);
      if (window.Clan && Clan.ready) Clan.pushSoon(ds.clanId, function () { return db; });
      return;
    }
    S.save(db); gen = S.computeGenerations(db);
    if (window.Cloud && Cloud.supported) Cloud.pushSoon();
    snapshotHistory();
  }

  /* ---------- Nhật ký thay đổi + duyệt của Trưởng họ ---------- */
  function whoAmI() {
    if (window.Cloud && Cloud.user && Cloud.user.email) return Cloud.user.email;
    if (window.Clan && Clan.user && Clan.user() && Clan.user().email) return Clan.user().email;
    return 'Bạn (trên máy này)';
  }
  function auditLog(action, name, detail, branch) {
    S.auditPush(db, { by: whoAmI(), action: action, name: name || '', detail: detail || '', branch: (branch || '').trim() });
  }
  /* Biên tập trong dòng họ chung: sửa đổi phải chờ Trưởng họ duyệt mới vào phả chính */
  function needsApproval() {
    var ds = currentDs();
    return ds.type === 'clan' && ds.role === 'editor';
  }
  function isClanOwner() {
    var ds = currentDs();
    return ds.type === 'clan' && ds.role === 'owner';
  }
  function pendingProposals() {
    return (db.proposals || []).filter(function (p) { return p.status === 'pending'; });
  }
  function proposeChange(type, memberId, name, data, spouseIds) {
    db.proposals = db.proposals || [];
    db.proposals.push({
      id: S.uid(), at: Date.now(), by: whoAmI(), type: type,
      memberId: memberId || null, name: name, data: data || null,
      spouseIds: spouseIds || [], status: 'pending'
    });
    auditLog('propose', name, type === 'add' ? 'Đề xuất thêm thành viên' : (type === 'edit' ? 'Đề xuất sửa thông tin' : 'Đề xuất xóa khỏi phả'),
      data && data.branch);
    persist();
  }

  /* Lịch sử chỉnh sửa: snapshot mỗi lần lưu (tối đa 20 bản, cách nhau ≥ 5 phút) */
  function snapshotHistory() {
    try {
      var KEY = 'giapha_history_v1';
      var now = Date.now();
      var arr = JSON.parse(localStorage.getItem(KEY) || '[]');
      var last = arr[arr.length - 1];
      if (last && now - last.at < 5 * 60 * 1000) return;
      arr.push({ at: now, n: db.members.length, json: JSON.stringify(db) });
      while (arr.length > 20) arr.shift();
      localStorage.setItem(KEY, JSON.stringify(arr));
    } catch (e) { /* bộ nhớ đầy: bỏ qua */ }
  }
  function renderHistory() {
    var box = $('historyList');
    var arr = [];
    try { arr = JSON.parse(localStorage.getItem('giapha_history_v1') || '[]'); } catch (e) {}
    if (!arr.length) { box.innerHTML = '<p class="muted">Chưa có bản lưu nào.</p>'; return; }
    box.innerHTML = arr.slice().reverse().map(function (h, i) {
      var d = new Date(h.at);
      var label = d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      return '<div class="event-item"><div><b>' + label + '</b><div class="muted-sm">' + h.n + ' thành viên</div></div>' +
        '<button class="btn ghost sm" data-hist="' + (arr.length - 1 - i) + '">↩ Khôi phục</button></div>';
    }).join('');
    box.querySelectorAll('[data-hist]').forEach(function (b) {
      b.onclick = function () {
        var h = arr[+b.dataset.hist];
        if (!h) return;
        if (!confirm('Khôi phục bản lưu lúc ' + new Date(h.at).toLocaleString('vi-VN') + ' (' + h.n + ' thành viên)?\nDữ liệu hiện tại sẽ bị THAY THẾ.')) return;
        try {
          db = JSON.parse(h.json);
          persist();
          ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
          toast('Đã khôi phục bản lưu ✅'); switchTab('dashboard');
        } catch (e) { toast('❌ Bản lưu bị lỗi'); }
      };
    });
  }

  /* ================= TÀI KHOẢN & ĐỒNG BỘ CLOUD ================= */
  function refreshAccountBtn() {
    var btn = $('accountBtn');
    if (!window.Cloud || !Cloud.supported) { btn.textContent = '👤 Tài khoản'; btn.title = 'Chưa cấu hình đồng bộ cloud'; return; }
    btn.textContent = Cloud.user ? '👤 ' + Cloud.user.email.split('@')[0] : '👤 Đăng nhập';
    btn.title = Cloud.user ? ('Đã đăng nhập: ' + Cloud.user.email + ' — dữ liệu đồng bộ theo tài khoản') : 'Đăng nhập hoặc tạo tài khoản để sử dụng app';
  }
  function roleLine() {
    var ds = (typeof currentDs === 'function') ? currentDs() : { type: 'personal' };
    if (ds.type === 'clan') {
      var map = {
        owner: '👑 <b>Trưởng họ</b> — ' + esc(ds.name || 'dòng họ chung') + '<br><span class="muted-sm">Toàn quyền quản lý dòng họ: sửa phả, duyệt đề xuất, cấp quyền thành viên.</span>',
        editor: '✏️ <b>Biên tập</b> — ' + esc(ds.name || 'dòng họ chung') + '<br><span class="muted-sm">Được đề xuất sửa phả, Trưởng họ duyệt mới vào phả chính.</span>',
        viewer: '👁️ <b>Chỉ xem</b> — ' + esc(ds.name || 'dòng họ chung') + '<br><span class="muted-sm">Xem cây và hồ sơ, không sửa được. Cần sửa thì liên hệ Trưởng họ.</span>'
      };
      return map[ds.role] || map.viewer;
    }
    return '👑 <b>Trưởng họ</b> — dữ liệu cá nhân của bạn<br><span class="muted-sm">Toàn quyền với cây gia phả của mình. Muốn cả họ cùng xem/sửa, vào tab Dòng họ chung để tạo hoặc tham gia.</span>';
  }
  function renderAccountModal() {
    var ok = window.Cloud && Cloud.supported;
    var st = $('accountStatus'), msg = $('accountMsg');
    msg.textContent = '';
    if (!ok) {
      st.innerHTML = '<p class="muted">⚠️ Chưa cấu hình Firebase — app đang chạy offline hoàn toàn trên máy này.</p>';
      $('accountForm').style.display = 'none';
      return;
    }
    if (Cloud.user) {
      $('acLoginBox').hidden = true;
      $('acUserBox').hidden = false;
      var tp = myPlan(), until = (Cloud._plan && Cloud._plan.until) || null;
      var untilTxt = until ? ' · hết hạn ' + fmtDate(String(until).slice(0, 10)) : '';
      var initial = (Cloud.user.email || '?').charAt(0).toUpperCase();
      st.innerHTML =
        '<div class="ac-card">' +
        '<div class="ac-ava">' + esc(initial) + '</div>' +
        '<div class="ac-info"><div class="ac-email">' + esc(Cloud.user.email) + '</div>' +
        '<div class="ac-plan">🎫 ' + planLabel(tp) + untilTxt + '</div>' +
        '<div class="ac-role">' + roleLine() + '</div></div>' +
        '<span class="ac-sync">☁️ Đã đồng bộ</span></div>' +
        (FREE_MODE ? '<p class="ac-free">🎉 Đang mở <b>miễn phí toàn bộ tính năng</b> cho mọi tài khoản.</p>' : '') +
        '<p class="muted-sm ac-note">Dữ liệu gia phả lưu theo tài khoản này — đăng nhập ở điện thoại hay máy tính khác sẽ thấy giống nhau.' +
        (FREE_MODE ? '' : ' <button class="btn ghost sm" id="acUpgrade">⬆️ Nâng cấp gói</button>') + '</p>';
      if (!FREE_MODE) $('acUpgrade').onclick = function () { $('accountModal').classList.add('hidden'); openUpgrade('', tp === 'classic' ? 'gold' : 'platinum'); };
    } else {
      $('acLoginBox').hidden = false;
      $('acUserBox').hidden = true;
      st.innerHTML = '<p class="muted">Vui lòng đăng nhập hoặc tạo tài khoản miễn phí để sử dụng app.</p>';
    }
  }
  $('accountBtn').onclick = function () { renderAccountModal(); $('accountModal').classList.remove('hidden'); };

  /* ==== CỔNG BẮT BUỘC ĐĂNG NHẬP: chưa có tài khoản thì khóa toàn bộ app ==== */
  var authChecked = false;
  function enforceAuthGate() {
    var m = $('accountModal');
    if (!m || !window.Cloud || !Cloud.supported || location.protocol === 'file:') return;
    var locked = !Cloud.user;
    m.classList.toggle('locked', locked);
    var x = $('acClose'); if (x) x.style.display = locked ? 'none' : '';
    var note = $('accountGateNote');
    if (note) {
      note.hidden = false;
      note.innerHTML = authChecked
        ? '🔒 Vui lòng <b>đăng nhập</b> hoặc <b>tạo tài khoản miễn phí</b> để sử dụng app Gia Phả.'
        : '⏳ Đang kiểm tra đăng nhập…';
      if (!locked) note.hidden = true;
    }
    renderAccountModal();
    if (locked) m.classList.remove('hidden');
    else m.classList.add('hidden');
  }
  /* Cỡ chữ 3 mức: thường / to / rất to — bấm nút xoay vòng, nhớ lựa chọn.
     Điện thoại chưa chọn lần nào thì mặc định mức To. */
  var FONT_LABELS = ['👴 Chữ thường', '👴 Chữ to', '👴 Chữ rất to'];
  function fontLevel() {
    var v = null;
    try { v = localStorage.getItem('giapha_font'); } catch (e) {}
    if (v === null) {
      var old = null;
      try { old = localStorage.getItem('giapha_senior'); } catch (e) {}
      if (old !== null) return old === '1' ? 1 : 0;
      return window.innerWidth <= 640 ? 1 : 0;
    }
    return Math.max(0, Math.min(2, parseInt(v, 10) || 0));
  }
  function applySenior() {
    var lv = fontLevel();
    document.body.classList.toggle('senior-mode', lv >= 1);
    document.body.classList.toggle('senior-xl', lv >= 2);
    var b = $('seniorBtn');
    if (b) b.innerHTML = FONT_LABELS[lv];
  }
  $('seniorBtn').onclick = function () {
    var lv = (fontLevel() + 1) % 3;
    try { localStorage.setItem('giapha_font', String(lv)); } catch (e) {}
    applySenior();
    toast('Cỡ chữ: ' + FONT_LABELS[lv].replace('👴 ', '') + ' 👴');
  };
  applySenior();
  $('accountForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('accountMsg');
    if (!window.Cloud || !Cloud.supported) { msg.textContent = 'Chưa cấu hình Firebase.'; return; }
    var email = $('ac_email').value.trim(), pw = $('ac_pass').value;
    msg.textContent = 'Đang đăng nhập…';
    Cloud.login(email, pw).then(function () {
      msg.textContent = '';
      closeModals();
      toast('Đăng nhập thành công ☁️');
    }).catch(function (err) {
      msg.textContent = '❌ ' + (err && err.code === 'auth/invalid-credential' ? 'Sai email hoặc mật khẩu.' : 'Không đăng nhập được. Kiểm tra mạng và thử lại.');
    });
  });
  $('acGoogle').onclick = function () {
    var msg = $('accountMsg');
    if (!window.Cloud || !Cloud.supported) { msg.textContent = 'Chưa cấu hình Firebase.'; return; }
    msg.textContent = 'Đang mở đăng nhập Google…';
    Cloud.loginWithGoogle().then(function (res) {
      msg.textContent = '';
      closeModals();
      toast('Đăng nhập Google thành công ☁️');
      if (res && res.additionalUserInfo && res.additionalUserInfo.isNewUser) Cloud.bumpUserCount();
    }).catch(function (err) {
      var t = 'Không đăng nhập được bằng Google. Thử lại.';
      if (err && err.code === 'auth/popup-closed-by-user') t = 'Bạn đã đóng cửa sổ đăng nhập Google.';
      else if (err && err.code === 'auth/popup-blocked') t = 'Trình duyệt đã chặn cửa sổ đăng nhập — hãy cho phép popup rồi thử lại.';
      else if (err && err.code === 'auth/operation-not-allowed') t = 'Đăng nhập Google chưa được bật — liên hệ quản trị viên.';
      else if (err && err.code === 'auth/account-exists-with-different-credential') t = 'Email này đã đăng ký bằng mật khẩu — hãy đăng nhập bằng email/mật khẩu.';
      else if (err && err.code === 'auth/unauthorized-domain') t = 'Tên miền này chưa được cho phép đăng nhập Google.';
      msg.textContent = '❌ ' + t;
    });
  };
  $('acRegister').onclick = function () {
    var msg = $('accountMsg');
    if (!window.Cloud || !Cloud.supported) { msg.textContent = 'Chưa cấu hình Firebase.'; return; }
    var email = $('ac_email').value.trim(), pw = $('ac_pass').value;
    if (!email || pw.length < 6) { msg.textContent = 'Nhập email và mật khẩu tối thiểu 6 ký tự.'; return; }
    msg.textContent = 'Đang tạo tài khoản…';
    Cloud.register(email, pw).then(function () {
      msg.textContent = '';
      closeModals();
      toast('Tạo tài khoản thành công ☁️');
      Cloud.bumpUserCount();
    }).catch(function (err) {
      var t = 'Không tạo được tài khoản.';
      if (err && err.code === 'auth/email-already-in-use') t = 'Email này đã được đăng ký — hãy đăng nhập.';
      if (err && err.code === 'auth/weak-password') t = 'Mật khẩu quá yếu (tối thiểu 6 ký tự).';
      msg.textContent = '❌ ' + t;
    });
  };
  $('acLogout').onclick = function () {
    if (currentDs().type === 'clan') backToPersonal();
    if (window.Cloud && Cloud.supported) Cloud.logout().then(function () { closeModals(); toast('Đã đăng xuất'); });
  };
  var forgotCooldown = 0, forgotTimer = null;
  function setForgotCooldown(sec) {
    forgotCooldown = sec;
    var b = $('acForgot');
    if (forgotTimer) { clearInterval(forgotTimer); forgotTimer = null; }
    if (sec <= 0) { b.disabled = false; b.textContent = 'Quên mật khẩu?'; return; }
    b.disabled = true;
    b.textContent = 'Gửi lại (' + sec + 's)';
    forgotTimer = setInterval(function () {
      sec--;
      if (sec <= 0) { clearInterval(forgotTimer); forgotTimer = null; forgotCooldown = 0; b.disabled = false; b.textContent = 'Quên mật khẩu?'; }
      else b.textContent = 'Gửi lại (' + sec + 's)';
    }, 1000);
  }
  $('acForgot').onclick = function () {
    var msg = $('accountMsg');
    if (!window.Cloud || !Cloud.supported) { msg.textContent = 'Chưa cấu hình Firebase.'; return; }
    if (forgotCooldown > 0) return;
    var email = $('ac_email').value.trim();
    if (!email) { msg.textContent = 'Nhập email của tài khoản vào ô Email trước, rồi bấm "Quên mật khẩu?".'; return; }
    msg.textContent = 'Đang gửi email…';
    Cloud.resetPassword(email).then(function () {
      msg.innerHTML = '✅ Đã gửi email đặt lại mật khẩu tới <b>' + esc(email) + '</b>.<br>' +
        '<span class="muted-sm">Email gửi từ <b>noreply@gia-pha-f72d6.firebaseapp.com</b> — kiểm tra cả mục <b>Spam/Thư rác</b>, chờ khoảng 5 phút rồi bấm gửi lại nếu chưa thấy.</span>';
      setForgotCooldown(60);
    }).catch(function (err) {
      var t = 'Không gửi được email. Kiểm tra lại địa chỉ email.';
      if (err && err.code === 'auth/invalid-email') t = 'Địa chỉ email không hợp lệ.';
      /* Firebase cố tình không báo email có tồn tại hay không (chống dò tài khoản),
         nên luôn hiện "đã gửi" kể cả khi email chưa đăng ký. */
      msg.textContent = '❌ ' + t;
    });
  };
  if (window.Cloud) {
    Cloud.init({
      getDb: function () { return db; },
      setDb: function (newDb) {
        db = newDb; persist();
        ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
      },
      toast: toast,
      rerender: function () { switchTab(ui.tab || 'dashboard'); },
      onAuthChange: function () {
        authChecked = true;
        enforceAuthGate();
        refreshAccountBtn(); renderAccountModal();
        if (pendingJoinCode && window.Cloud && Cloud.user && window.Clan && Clan.ready) {
          switchTab('sharedclan');
        }
      }
    });
  }
  if (window.Clan) Clan.init();
  $('dsBadge').onclick = function () { switchTab('sharedclan'); };
  refreshDsBadge();
  refreshAccountBtn();
  enforceAuthGate(); // khóa app ngay khi mở nếu chưa đăng nhập (đợi Firebase xác nhận phiên)

  /* ================= DÒNG HỌ CHUNG (Giai đoạn 1) ================= */
  var lastClanJson = null;
  var scState = { clans: [], requests: {} };
  var reviewState = null;
  var pendingJoinCode = null;
  try { pendingJoinCode = new URLSearchParams(location.search).get('join'); } catch (e) {}

  function currentDs() { return ui.dataset || (ui.dataset = { type: 'personal' }); }
  function roleLabel(r) { return r === 'owner' ? 'Trưởng họ' : (r === 'editor' ? 'Biên tập' : 'Xem'); }
  function copyText(t, msg) {
    function done() { toast(msg || 'Đã sao chép 📋'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done);
    else { var i = document.createElement('input'); i.value = t; document.body.appendChild(i); i.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(i); done(); }
  }
  function refreshDsBadge() {
    var b = $('dsBadge'), ds = currentDs();
    if (ds.type === 'clan') { b.hidden = false; b.textContent = '🏛️ ' + ds.name; }
    else b.hidden = true;
  }

  function openClanDataset(clan) {
    persist();
    if (window.Clan) Clan.unsubscribeTree();
    return Promise.all([Clan.getClan(clan.clanId), Clan.getClanTree(clan.clanId)]).then(function (rs) {
      var info = rs[0], t = rs[1];
      if (!info || !t || !t.data) throw new Error('no-tree');
      var role = (info.members || {})[(Clan.user() || {}).uid] || clan.role;
      db = t.data;
      db.updatedAt = t.updatedAt || db.updatedAt || Date.now();
      try { lastClanJson = JSON.stringify(db); } catch (e) {}
      gen = S.computeGenerations(db);
      ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
      ui.dataset = { type: 'clan', clanId: clan.clanId, name: info.name, role: role };
      refreshDsBadge();
      Clan.subscribeTree(clan.clanId, function (nt) {
        var ru = nt.updatedAt || 0;
        var ds = currentDs();
        if (ds.type === 'clan' && ds.clanId === clan.clanId && ru > (db.updatedAt || 0) + 2000) {
          db = nt.data; db.updatedAt = ru;
          try { lastClanJson = JSON.stringify(db); } catch (e) {}
          gen = S.computeGenerations(db);
          toast('☁️ Cây dòng họ vừa được cập nhật từ thành viên khác');
          switchTab(ui.tab || 'dashboard');
        }
      });
      switchTab('dashboard');
      toast('Đã mở dòng họ ' + info.name + ' 🏛️');
    }).catch(function () {
      try {
        var raw = localStorage.getItem('giapha_clan_' + clan.clanId);
        if (raw) {
          db = JSON.parse(raw);
          try { lastClanJson = JSON.stringify(db); } catch (e) {}
          gen = S.computeGenerations(db);
          ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
          ui.dataset = { type: 'clan', clanId: clan.clanId, name: clan.name, role: clan.role };
          refreshDsBadge();
          switchTab('dashboard');
          toast('📴 Ngoại tuyến — đang xem bản lưu trên máy');
          return;
        }
      } catch (e) {}
      toast('❌ Không tải được cây dòng họ. Kiểm tra mạng.');
    });
  }

  function backToPersonal() {
    persist();
    if (window.Clan) Clan.unsubscribeTree();
    ui.dataset = { type: 'personal' };
    db = S.load();
    lastClanJson = null;
    gen = S.computeGenerations(db);
    ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
    refreshDsBadge();
    switchTab('dashboard');
  }

  function renderSharedClan() {
    renderProposals();
    var box = $('sharedClanContent');
    if (!window.Clan || !Clan.ready) {
      box.innerHTML = '<div class="card-box"><p class="muted">⚠️ Chưa cấu hình Firebase — tính năng Dòng họ chung cần đăng nhập tài khoản.</p></div>';
      return;
    }
    if (!Clan.needLogin()) {
      box.innerHTML = '<div class="card-box center"><h3>🤝 Dòng họ chung</h3>' +
        '<p class="muted">Tạo dòng họ, mời người thân cùng ghép cây gia phả thành một cây tổng.<br>Đăng nhập để bắt đầu.</p>' +
        '<button class="btn primary" id="scLoginBtn">👤 Đăng nhập</button></div>';
      $('scLoginBtn').onclick = function () { $('accountBtn').click(); };
      return;
    }
    box.innerHTML = '<p class="muted">Đang tải…</p>';
    Clan.myClans().then(function (clans) {
      scState.clans = clans;
      var owners = clans.filter(function (c) { return c.role === 'owner'; });
      return Promise.all(owners.map(function (c) {
        return Clan.listRequests(c.clanId).then(function (rs) { scState.requests[c.clanId] = rs; })
          .catch(function () { scState.requests[c.clanId] = []; });
      }));
    }).then(function () { renderSharedClanBox(box); renderClanDirectory(); })
    .catch(function () {
      box.innerHTML = '<div class="card-box"><p class="muted">❌ Không tải được. Kiểm tra mạng và thử lại.</p></div>';
    });
  }


  /* Danh bạ dòng họ — chỉ hiện trong app sau đăng nhập */
  var dirCache = null;
  function renderClanDirectory() {
    var box = $('clanDirectory');
    if (!box || !window.Clan || !Clan.ready || !Clan.needLogin()) { if (box) box.innerHTML = ''; return; }
    function draw(list, q) {
      var items = list.filter(function (c) {
        return !q || (c.name + ' ' + c.province).toLowerCase().indexOf(q) >= 0;
      });
      box.innerHTML = '<div class="card-box"><h3>📇 Danh bạ dòng họ</h3>' +
        '<p class="muted-sm">Các dòng họ đã công khai trên Gia Phả — tìm họ nhà mình hoặc xem phả công khai của họ khác. Muốn dòng họ của bạn có mặt ở đây: vào tab <b>🏛️ Dòng họ</b>, bật <b>Công khai</b> và tick <b>📇 Hiện trong Danh bạ dòng họ</b>.</p>' +
        '<input id="dirSearch" type="search" placeholder="🔍 Tìm theo tên họ hoặc tỉnh/thành…" value="' + esc(q || '') + '" style="width:100%;margin:8px 0 12px">' +
        (items.length ? items.map(function (c) {
          return '<div class="dir-row"><div class="dir-main"><b>' + esc(c.name) + '</b>' +
            '<span class="muted-sm">' + (c.province ? ' · ' + esc(c.province) : '') +
            (c.memberCount ? ' · ' + c.memberCount + ' thành viên' : '') + '</span></div>' +
            (c.slug ? '<a class="btn ghost sm" href="xem-ho.html?h=' + encodeURIComponent(c.slug) + '" target="_blank" rel="noopener">Xem phả</a>' : '') +
            '</div>';
        }).join('') : '<p class="muted">Chưa có dòng họ nào khớp — danh bạ sẽ đông dần khi các họ bật công khai.</p>') +
        '</div>';
      var inp = $('dirSearch');
      inp.oninput = function () {
        var v = inp.value.trim().toLowerCase(), pos = inp.selectionStart;
        draw(list, v);
        var n = $('dirSearch'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {}
      };
    }
    if (dirCache) { draw(dirCache, ''); return; }
    box.innerHTML = '<div class="card-box"><h3>📇 Danh bạ dòng họ</h3><p class="muted">Đang tải danh bạ…</p></div>';
    Clan.listDirectory().then(function (list) { dirCache = list; draw(list, ''); })
      .catch(function () { box.innerHTML = '<div class="card-box"><h3>📇 Danh bạ dòng họ</h3><p class="muted">❌ Không tải được danh bạ. Kiểm tra mạng và thử lại.</p></div>'; });
  }
  function renderSharedClanBox(box) {
    var ds = currentDs();
    var html = '';
    if (ds.type === 'clan') {
      html += '<div class="card-box ds-banner">🏛️ Đang xem cây dòng họ: <b>' + esc(ds.name) + '</b> ' +
        '<span class="role-badge">' + roleLabel(ds.role) + '</span>' +
        (ds.role === 'viewer' ? '<span class="muted-sm">Bạn chỉ có quyền xem</span>' : '') +
        '<button class="btn ghost sm" id="scBackPersonal">← Về cây cá nhân</button></div>';
    }
    html += '<div class="card-box"><h3>🏛️ Dòng họ của tôi</h3><div id="scClanList"></div></div>';
    html += '<div class="card-box"><h3>＋ Tạo dòng họ mới</h3>' +
      '<p class="muted-sm">Tạo từ cây gia phả <b>cá nhân</b> hiện tại — bạn sẽ là <b>Trưởng họ</b>, duyệt người tham gia và ghép cây.</p>' +
      '<div class="row-flex"><input id="scNewName" maxlength="60" placeholder="Tên dòng họ, ví dụ: Họ Nguyễn Văn">' +
      '<button class="btn primary" id="scCreateBtn">Tạo dòng họ</button></div>' +
      '<p class="muted-sm" id="scCreateMsg"></p></div>';
    html += '<div class="card-box"><h3>🔗 Tham gia bằng mã mời</h3>' +
      '<p class="muted-sm">Nhập mã mời 6 ký tự do Trưởng họ chia sẻ. Cây cá nhân của bạn sẽ được gửi để Trưởng họ xét duyệt ghép.</p>' +
      '<div class="row-flex"><input id="scCode" maxlength="6" placeholder="ABC123" style="text-transform:uppercase;width:130px">' +
      '<button class="btn ghost" id="scFindBtn">Tìm</button></div><div id="scJoinBox"></div></div>';
    box.innerHTML = html;

    renderClanList();
    if (ds.type === 'clan') $('scBackPersonal').onclick = backToPersonal;

    $('scCreateBtn').onclick = function () {
      if (!needPlan('gold', 'Tạo dòng họ chung')) return;
      var name = $('scNewName').value.trim(), msg = $('scCreateMsg');
      if (currentDs().type !== 'personal') { msg.textContent = 'Về cây cá nhân rồi hãy tạo dòng họ mới.'; return; }
      if (!name) { msg.textContent = 'Nhập tên dòng họ.'; return; }
      msg.textContent = 'Đang tạo…';
      Clan.createClan(name, S.load()).then(function (res) {
        msg.innerHTML = '✅ Đã tạo dòng họ <b>' + esc(name) + '</b> — mã mời: <b>' + esc(res.code) + '</b> ' +
          '<button class="btn ghost sm" id="scCopyNew">📋 Sao chép mã</button>';
        $('scCopyNew').onclick = function () { copyText(res.code, 'Đã sao chép mã mời 📋'); };
        renderSharedClan();
      }).catch(function () { msg.textContent = '❌ Không tạo được. Thử lại.'; });
    };

    $('scFindBtn').onclick = function () {
      var code = $('scCode').value.trim(), jb = $('scJoinBox');
      if (!code) { jb.innerHTML = '<p class="muted">Nhập mã mời.</p>'; return; }
      jb.innerHTML = '<p class="muted">Đang tìm…</p>';
      Clan.findByCode(code).then(function (inv) {
        if (!inv) { jb.innerHTML = '<p class="muted">❌ Không tìm thấy dòng họ với mã này.</p>'; return; }
        var mine = scState.clans.filter(function (c) { return c.clanId === inv.clanId; })[0];
        if (mine) { jb.innerHTML = '<p class="muted">Bạn đã là thành viên của <b>' + esc(inv.name) + '</b>.</p>'; return; }
        jb.innerHTML = '<div class="join-preview"><b>' + esc(inv.name) + '</b>' +
          '<p class="muted-sm">Gửi cây gia phả cá nhân của bạn để Trưởng họ xét duyệt ghép.</p>' +
          '<button class="btn primary sm" id="scSendReq">Gửi yêu cầu tham gia</button> <span class="muted-sm" id="scJoinMsg"></span></div>';
        $('scSendReq').onclick = function () {
          var msg = $('scJoinMsg'); msg.textContent = 'Đang gửi…';
          Clan.myRequest(inv.clanId).then(function (r) {
            if (r && r.status === 'pending') { msg.textContent = 'Bạn đã gửi yêu cầu rồi — chờ Trưởng họ duyệt.'; return null; }
            return Clan.requestJoin(inv.clanId, S.load());
          }).then(function (sent) {
            if (sent !== null) msg.textContent = '✅ Đã gửi yêu cầu — chờ Trưởng họ xét duyệt.';
          }).catch(function () { msg.textContent = '❌ Không gửi được. Thử lại.'; });
        };
      }).catch(function () { jb.innerHTML = '<p class="muted">❌ Lỗi mạng.</p>'; });
    };

    box.onclick = function (e) {
      var t = e.target;
      var openId = t.getAttribute && t.getAttribute('data-open');
      if (openId) {
        var c = scState.clans.filter(function (x) { return x.clanId === openId; })[0];
        if (c) openClanDataset(c);
        return;
      }
      var cp = t.getAttribute && t.getAttribute('data-copy');
      if (cp) { copyText(cp, 'Đã sao chép mã mời 📋'); return; }
      var rv = t.getAttribute && t.getAttribute('data-review');
      if (rv) { var p = rv.split('|'); openMergeReview(p[0], p[1]); return; }
      var rj = t.getAttribute && t.getAttribute('data-reject');
      if (rj) {
        var q = rj.split('|');
        if (!confirm('Từ chối yêu cầu này?')) return;
        Clan.rejectRequest(q[0], q[1]).then(function () { toast('Đã từ chối'); renderSharedClan(); })
          .catch(function () { toast('❌ Lỗi, thử lại.'); });
        return;
      }
      var pb = t.getAttribute && t.getAttribute('data-public');
      if (pb) { openPublicSettings(pb); return; }
    };

    if (pendingJoinCode && $('scCode')) {
      $('scCode').value = pendingJoinCode;
      pendingJoinCode = null;
      setTimeout(function () { var b = $('scFindBtn'); if (b) b.click(); }, 300);
    }
  }

  /* ---------- Đề xuất chờ Trưởng họ duyệt ---------- */
  function proposalLabel(p) {
    return p.type === 'add' ? '➕ Thêm thành viên' : (p.type === 'edit' ? '✏️ Sửa thông tin' : '🗑️ Xóa khỏi phả');
  }
  function renderProposals() {
    var box = $('proposalsBox');
    if (!box) return;
    var ds = currentDs();
    var pend = pendingProposals();
    if (ds.type !== 'clan' || !pend.length) { box.innerHTML = ''; return; }
    var mine = whoAmI();
    var html = '<div class="card-box proposals-box"><h3>📥 Chờ Trưởng họ duyệt (' + pend.length + ')</h3>' +
      '<p class="muted-sm">' + (ds.role === 'owner'
        ? 'Các thay đổi dưới đây do thành viên đề xuất. Duyệt xong mới chính thức vào phả chính.'
        : 'Đề xuất của thành viên đang chờ Trưởng họ duyệt. Chưa duyệt thì chưa vào phả chính.') + '</p>';
    html += pend.slice().sort(function (a, b) { return a.at - b.at; }).map(function (p) {
      var d = p.data || {};
      var detail = [d.dob ? 'sinh ' + fmtDate(d.dob) : '', d.branch || '',
        d.fatherId && S.byId(db, d.fatherId) ? 'bố: ' + S.byId(db, d.fatherId).name : '',
        d.motherId && S.byId(db, d.motherId) ? 'mẹ: ' + S.byId(db, d.motherId).name : ''
      ].filter(Boolean).join(' · ');
      var dupNote = '';
      if (p.type === 'add') {
        var dups = S.dupCandidates(db, d, null);
        if (dups.length) dupNote = '<div class="dup-note">⚠️ Nghi trùng với: ' +
          dups.map(function (c) { return esc(c.member.name) + ' (Đời ' + (gen[c.member.id] || '?') + ', giống ' + c.score + '%)'; }).join('; ') + '</div>';
      }
      var actions = '';
      if (ds.role === 'owner') {
        actions = '<button class="btn primary sm" data-prop-ok="' + p.id + '">✅ Duyệt vào phả</button>' +
          '<button class="btn ghost sm" data-prop-no="' + p.id + '">❌ Từ chối</button>';
      } else if (p.by === mine) {
        actions = '<button class="btn ghost sm" data-prop-withdraw="' + p.id + '">↩ Thu hồi đề xuất</button>';
      }
      return '<div class="proposal-row"><div><b>' + proposalLabel(p) + ': ' + esc(p.name) + '</b>' +
        (detail ? '<div class="muted-sm">' + esc(detail) + '</div>' : '') + dupNote +
        '<div class="muted-sm">Đề xuất bởi ' + esc(p.by) + ' · ' +
        new Date(p.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</div></div>' +
        '<div class="row-flex">' + actions + '</div></div>';
    }).join('') + '</div>';
    box.innerHTML = html;
    box.querySelectorAll('[data-prop-ok]').forEach(function (b) {
      b.onclick = function () { decideProposal(b.dataset.propOk, true); };
    });
    box.querySelectorAll('[data-prop-no]').forEach(function (b) {
      b.onclick = function () { decideProposal(b.dataset.propNo, false); };
    });
    box.querySelectorAll('[data-prop-withdraw]').forEach(function (b) {
      b.onclick = function () {
        db.proposals = (db.proposals || []).filter(function (p) { return p.id !== b.dataset.propWithdraw; });
        persist(); renderProposals(); toast('Đã thu hồi đề xuất');
      };
    });
  }
  function decideProposal(pid, approve) {
    var p = (db.proposals || []).filter(function (x) { return x.id === pid; })[0];
    if (!p) return;
    if (!approve) {
      if (!confirm('Từ chối đề xuất "' + proposalLabel(p) + ': ' + p.name + '" của ' + p.by + '?')) return;
      db.proposals = db.proposals.filter(function (x) { return x.id !== pid; });
      auditLog('reject', p.name, 'Trưởng họ từ chối đề xuất của ' + p.by, p.data && p.data.branch);
      persist(); renderProposals(); toast('Đã từ chối đề xuất');
      return;
    }
    if (p.type === 'add') {
      var dups = S.dupCandidates(db, p.data || {}, null);
      if (dups.length && !confirm('⚠️ "' + p.name + '" nghi trùng với ' +
        dups.map(function (c) { return c.member.name + ' (giống ' + c.score + '%)'; }).join(', ') +
        '.\nVẫn duyệt thêm vào phả chính?')) return;
      var m = S.addMember(db, p.data || {});
      (p.spouseIds || []).forEach(function (sid) { if (S.byId(db, sid)) S.linkSpouses(db, m.id, sid); });
      auditLog('approve', p.name, 'Trưởng họ duyệt thêm thành viên (đề xuất của ' + p.by + ')', p.data && p.data.branch);
    } else if (p.type === 'edit') {
      var cur = S.byId(db, p.memberId);
      if (!cur) { toast('❌ Thành viên không còn tồn tại'); return; }
      S.updateMember(db, p.memberId, p.data || {});
      var want = (p.spouseIds || []).filter(function (sid) { return S.byId(db, sid); });
      (cur.spouseIds || []).slice().forEach(function (sid) { if (want.indexOf(sid) < 0) S.unlinkSpouses(db, cur.id, sid); });
      want.forEach(function (sid) { S.linkSpouses(db, cur.id, sid); });
      cur.spouseIds = want;
      auditLog('approve', p.name, 'Trưởng họ duyệt sửa thông tin (đề xuất của ' + p.by + ')', p.data && p.data.branch);
    } else if (p.type === 'delete') {
      var victim = S.byId(db, p.memberId);
      if (!confirm('Duyệt XÓA "' + p.name + '" khỏi phả chính?')) return;
      auditLog('approve', p.name, 'Trưởng họ duyệt xóa khỏi phả (đề xuất của ' + p.by + ')', victim && victim.branch);
      if (victim) S.deleteMember(db, p.memberId);
    }
    db.proposals = db.proposals.filter(function (x) { return x.id !== pid; });
    persist();
    renderProposals();
    toast('✅ Đã duyệt — thay đổi đã vào phả chính');
  }

  function renderClanList() {
    var listBox = $('scClanList');
    if (!listBox) return;
    var ds = currentDs();
    var clans = scState.clans;
    if (!clans.length) { listBox.innerHTML = '<p class="muted">Chưa tham gia dòng họ nào.</p>'; return; }
    listBox.innerHTML = clans.map(function (c) {
      var isCur = ds.type === 'clan' && ds.clanId === c.clanId;
      var reqs = scState.requests[c.clanId] || [];
      var h = '<div class="clan-row"><div><b>' + esc(c.name) + '</b> <span class="role-badge">' + roleLabel(c.role) + '</span>' +
        (c.isPublic ? ' <span class="role-badge pub-badge">🌐 Công khai</span>' : '') +
        '<div class="muted-sm">' + (c.memberCount || 0) + ' thành viên' +
        (c.role === 'owner' && c.inviteCode ? ' · mã mời: <b>' + esc(c.inviteCode) + '</b>' : '') + '</div></div>' +
        '<div class="row-flex">' +
        (isCur ? '<span class="muted-sm">Đang xem</span>' : '<button class="btn ghost sm" data-open="' + c.clanId + '">Mở</button>') +
        (c.role === 'owner' ? ' <button class="btn ghost sm" data-public="' + c.clanId + '" title="Cài đặt trang công khai">🌐</button>' : '') +
        (c.role === 'owner' && c.inviteCode ? ' <button class="btn ghost sm" data-copy="' + esc(c.inviteCode) + '">📋</button>' : '') +
        '</div></div>';
      if (reqs.length) {
        h += '<div class="req-box"><b>📥 Yêu cầu tham gia (' + reqs.length + '):</b>' + reqs.map(function (r) {
          var n = (r.treeData && r.treeData.members) ? r.treeData.members.length : 0;
          return '<div class="req-row"><span>' + esc(r.email) + ' · ' + n + ' người</span><span class="row-flex">' +
            '<button class="btn primary sm" data-review="' + c.clanId + '|' + r.uid + '">Xét duyệt</button>' +
            '<button class="btn ghost sm" data-reject="' + c.clanId + '|' + r.uid + '">Từ chối</button></span></div>';
        }).join('') + '</div>';
      }
      return h;
    }).join('');
  }

  /* ---------- Trang công khai (Giai đoạn 2) ---------- */
  function publicUrl(slug) { return location.origin + '/xem-ho.html?h=' + slug; }
  function slugify(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'dong-ho';
  }

  function openPublicSettings(clanId) {
    var box = $('publicBody');
    box.innerHTML = '<p class="muted">Đang tải…</p>';
    $('publicModal').classList.remove('hidden');
    Clan.getClan(clanId).then(function (c) {
      if (!c) { box.innerHTML = '<p class="muted">❌ Không tải được.</p>'; return; }
      var isPub = !!c.isPublic;
      var slugVal = c.slug || slugify(c.name);
      box.innerHTML =
        '<label class="chk"><input type="checkbox" id="pubEnabled"' + (isPub ? ' checked' : '') + '> <b>Công khai dòng họ này</b> — ai cũng xem được cây phả (chỉ đọc)</label>' +
        '<label>Đường dẫn (slug)<input id="pubSlug" maxlength="40" value="' + esc(slugVal) + '"></label>' +
        '<p class="muted-sm">Chỉ chữ thường, số, dấu gạch ngang. Link: <span id="pubLinkPreview"></span></p>' +
        '<label>Chế độ riêng tư<select id="pubPrivacy">' +
        '<option value="full"' + (c.privacyMode !== 'hide-living' ? ' selected' : '') + '>Hiện đầy đủ thông tin</option>' +
        '<option value="hide-living"' + (c.privacyMode === 'hide-living' ? ' selected' : '') + '>🔒 Ẩn thông tin người còn sống (khuyên dùng)</option>' +
        '</select></label>' +
        '<hr style="border:none;border-top:1px dashed #e4d9c3;margin:10px 0">' +
        '<label class="chk"><input type="checkbox" id="pubListed"' + (c.listed ? ' checked' : '') + '> <b>📇 Hiện trong Danh bạ dòng họ</b> — để người khác tìm thấy và xin tham gia</label>' +
        '<label>Tỉnh/Thành<input id="pubProvince" maxlength="60" value="' + esc(c.province || '') + '" placeholder="VD: Hà Nội"></label>' +
        '<hr style="border:none;border-top:1px dashed #e4d9c3;margin:10px 0">' +
        '<p class="muted-sm">🌐 <b>Tên miền riêng</b> (gói Platinum): trỏ tên miền của dòng họ về trang công khai — VD: <i>honguyen.vn</i>. Liên hệ Zalo <b>0973.512.520</b> để được hỗ trợ cài đặt.</p>' +
        (isPub && c.slug ? '<p>🔗 Link chia sẻ:<br><b>' + esc(publicUrl(c.slug)) + '</b> <button class="btn ghost sm" id="pubCopyOld">📋 Sao chép</button></p>' : '') +
        '<div class="modal-foot"><span style="flex:1"></span><button class="btn primary" id="pubSave">💾 Lưu</button></div>' +
        '<p class="muted-sm" id="pubMsg"></p>';
      var updPreview = function () {
        var s = $('pubSlug').value.toLowerCase().trim();
        $('pubLinkPreview').textContent = Clan.validSlug(s) ? publicUrl(s) : '(slug chưa hợp lệ)';
      };
      $('pubSlug').oninput = updPreview; updPreview();
      var cp = $('pubCopyOld');
      if (cp) cp.onclick = function () { copyText(publicUrl(c.slug), 'Đã sao chép link 📋'); };
      $('pubSave').onclick = function () {
        var msg = $('pubMsg');
        var en = $('pubEnabled').checked;
        var s = $('pubSlug').value.toLowerCase().trim();
        var pm = $('pubPrivacy').value;
        var li = $('pubListed').checked;
        var pr = $('pubProvince').value.trim();
        // Bật công khai / hiện danh bạ cần Gold; tắt thì luôn cho phép
        if (en && !needPlan('gold', 'Công khai trang dòng họ')) return;
        if (en && !Clan.validSlug(s)) { msg.textContent = '❌ Slug chưa hợp lệ (chữ thường, số, gạch ngang).'; return; }
        msg.textContent = 'Đang lưu…';
        Clan.setPublic(clanId, { isPublic: en, slug: s, privacyMode: pm, listed: li, province: pr }).then(function () {
          msg.innerHTML = en ? '✅ Đã công khai! Link: <b>' + esc(publicUrl(s)) + '</b> <button class="btn ghost sm" id="pubCopyNew">📋 Sao chép</button>'
                            : '✅ Đã tắt công khai.';
          var cn = $('pubCopyNew');
          if (cn) cn.onclick = function () { copyText(publicUrl(s), 'Đã sao chép link 📋'); };
          renderSharedClan();
        }).catch(function (err) {
          msg.textContent = '❌ ' + ((err && err.message === 'slug-taken') ? 'Slug này đã có dòng họ khác dùng — đổi tên khác.' : 'Không lưu được. Thử lại.');
        });
      };
    }).catch(function () { box.innerHTML = '<p class="muted">❌ Không tải được.</p>'; });
  }

  /* ---------- Xét duyệt ghép cây ---------- */
  function openMergeReview(clanId, reqUid) {
    var reqs = scState.requests[clanId] || [];
    var req = reqs.filter(function (r) { return r.uid === reqUid; })[0];
    if (!req) { toast('Không tìm thấy yêu cầu.'); return; }
    toast('Đang tải cây dòng họ…');
    Clan.getClanTree(clanId).then(function (t) {
      if (!t || !t.data) { toast('❌ Không tải được cây dòng họ.'); return; }
      var clanMembers = t.data.members || [];
      var extMembers = (req.treeData && req.treeData.members) || [];
      if (!extMembers.length) { toast('Cây gửi đến không có thành viên nào.'); return; }
      var rows = extMembers.map(function (em) {
        return { em: em, cands: Clan._matchCandidates(clanMembers, em, 8) };
      });
      reviewState = { clanId: clanId, clanTree: t.data, req: req, rows: rows, decisions: {} };
      rows.forEach(function (r) {
        var best = r.cands[0];
        reviewState.decisions[r.em.id] = (best && best.score >= 75) ? { action: 'merge', clanId: best.id } : { action: 'new' };
      });
      renderMergeModal();
      $('mergeModal').classList.remove('hidden');
    }).catch(function () { toast('❌ Không tải được cây dòng họ.'); });
  }

  function fmtDob(d) { return d || '—'; }
  function renderMergeModal() {
    var st = reviewState, box = $('mergeBody');
    var html = '<p class="muted">Yêu cầu từ <b>' + esc(st.req.email) + '</b> — ' + st.rows.length + ' người. ' +
      'Hệ thống tự gợi ý trùng khớp (theo tên + ngày sinh); Trưởng họ chốt từng người rồi bấm Ghép.</p>';
    html += st.rows.map(function (r, i) {
      var em = r.em, d = st.decisions[em.id];
      var opts = '<option value="new"' + (d.action === 'new' ? ' selected' : '') + '>➕ Thêm mới</option>' +
        r.cands.map(function (c) {
          return '<option value="' + c.id + '"' + (d.action === 'merge' && d.clanId === c.id ? ' selected' : '') + '>' +
            esc(c.name) + ' (' + fmtDob(c.dob) + ') · khớp ' + c.score + '%</option>';
        }).join('');
      return '<div class="merge-row"><div><b>' + esc(em.name) + '</b> <span class="muted-sm">' + fmtDob(em.dob) + '</span></div>' +
        '<label class="muted-sm">Ghép với:<select data-mrow="' + i + '">' + opts + '</select></label></div>';
    }).join('');
    html += '<div class="modal-foot"><label class="muted-sm">Quyền cho người tham gia: <select id="mergeRole">' +
      '<option value="viewer">👁️ Chỉ xem</option><option value="editor">✏️ Được sửa</option></select></label>' +
      '<span style="flex:1"></span>' +
      '<button class="btn primary" id="mergeConfirm">🔀 Thực hiện ghép</button></div>' +
      '<p class="muted-sm" id="mergeMsg"></p>';
    box.innerHTML = html;
    box.querySelectorAll('select[data-mrow]').forEach(function (sel) {
      sel.onchange = function () {
        var r = st.rows[+sel.getAttribute('data-mrow')];
        st.decisions[r.em.id] = sel.value === 'new' ? { action: 'new' } : { action: 'merge', clanId: sel.value };
      };
    });
    $('mergeConfirm').onclick = confirmMerge;
  }

  function confirmMerge() {
    var st = reviewState;
    if (!st) return;
    var msg = $('mergeMsg');
    var btn = $('mergeConfirm');
    var plan = st.rows.map(function (r) {
      var d = st.decisions[r.em.id];
      return { extId: r.em.id, action: d.action, clanId: d.clanId };
    });
    var role = ($('mergeRole') || {}).value || 'viewer';
    var nNew = plan.filter(function (p) { return p.action === 'new'; }).length;
    var nMerge = plan.length - nNew;
    if (!btn.dataset.armed) {
      btn.dataset.armed = '1';
      btn.textContent = '⚠️ Bấm lần nữa để xác nhận ghép';
      msg.textContent = 'Sẽ ghép ' + plan.length + ' người (' + nMerge + ' trùng khớp, ' + nNew + ' người mới) vào dòng họ.';
      return;
    }
    msg.textContent = 'Đang ghép…';
    var res;
    try { res = Clan._executeMerge(st.clanTree, st.req.treeData, plan); }
    catch (e) { msg.textContent = '❌ Lỗi khi ghép.'; return; }
    msg.textContent = 'Đang lưu…';
    Clan.approveRequest(st.clanId, st.req.uid, res.db, role).then(function () {
      closeModals();
      reviewState = null;
      var ds = currentDs();
      var c = scState.clans.filter(function (x) { return x.clanId === st.clanId; })[0];
      var doneMsg = '✅ Đã ghép: ' + res.mergedCount + ' trùng khớp, ' + res.addedCount + ' người mới';
      if (c && ds.type === 'clan' && ds.clanId === st.clanId) {
        openClanDataset(c).then(function () { toast(doneMsg); }, function () { toast(doneMsg); });
      } else {
        toast(doneMsg);
        renderSharedClan();
      }
    }).catch(function () { msg.textContent = '❌ Không lưu được. Kiểm tra mạng.'; });
  }

  /* ================= TABS ================= */
  document.querySelectorAll('.tab').forEach(function (b) {
    b.addEventListener('click', function () { switchTab(b.dataset.tab); });
  });
  function switchTab(name) {
    ui.tab = name;
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === name); });
    document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + name); });
    if (name === 'dashboard') renderDashboard();
    if (name === 'clan') renderClan();
    if (name === 'sharedclan') renderSharedClan();
    if (name === 'tree') renderTree();
    if (name === 'members') renderMembers();
    if (name === 'events') renderEvents();
    if (name === 'calendar') renderCalendar();
    if (name === 'kinship') renderKinship();
    if (name === 'gallery') renderGallery();
    if (name === 'fund') renderFund();
    if (name === 'backup') renderBackup();
  }

  /* ================= DASHBOARD ================= */
  function upcomingGio(limitDays) {
    var today = new Date(), out = [];
    S.deathAnniversaries(db).forEach(function (g) {
      var nx = Lunar.nextLunarAnniversary(g.lunarM, g.lunarD, today);
      if (!nx) return;
      var d = Lunar.daysUntil(nx.date, today);
      if (d <= limitDays) out.push({ name: g.name, dod: g.dod, lunarM: g.lunarM, lunarD: g.lunarD, date: nx.date, days: d });
    });
    out.sort(function (a, b) { return a.days - b.days; });
    return out;
  }

  function upcomingEvents(limitDays) {
    var today = new Date(), out = [];
    db.events.forEach(function (e) {
      var nx = null;
      if (e.lunar) nx = Lunar.nextLunarAnniversary(e.month, e.day, today);
      else {
        var y = today.getFullYear();
        nx = new Date(y, e.month - 1, e.day);
        if (nx < new Date(y, today.getMonth(), today.getDate())) nx = new Date(y + 1, e.month - 1, e.day);
      }
      if (!nx) return;
      var d = Lunar.daysUntil(nx.date || nx, today);
      if (d <= limitDays) out.push({ id: e.id, title: e.title, note: e.note, lunar: e.lunar, month: e.month, day: e.day, date: nx.date || nx, days: d });
    });
    // Giỗ Tổ từ hồ sơ dòng họ — tự động nhắc
    var ci = db.clanInfo || {};
    if (ci.gioToDay && ci.gioToMonth) {
      var gnx = Lunar.nextLunarAnniversary(+ci.gioToMonth, +ci.gioToDay, today);
      if (gnx) {
        var gdd = Lunar.daysUntil(gnx.date, today);
        if (gdd <= limitDays) out.push({ id: 'gioto', fixed: true, title: 'Giỗ Tổ ' + (db.clanName || 'dòng họ'), note: 'Ngày giỗ Tổ hằng năm của dòng họ', lunar: true, month: +ci.gioToMonth, day: +ci.gioToDay, date: gnx.date, days: gdd });
      }
    }
    out.sort(function (a, b) { return a.days - b.days; });
    return out;
  }

  function countText(d) {
    if (d === 0) return '<b class="due-today">Hôm nay</b>';
    if (d === 1) return 'Ngày mai';
    return 'còn <b>' + d + '</b> ngày';
  }


  /* Tờ lịch hôm nay ở Tổng quan (luôn hiện khi đăng nhập) */
  function todayCalHtml() {
    if (!window.Lunar) return '';
    var now = new Date();
    var l = Lunar.solarToLunar(now.getDate(), now.getMonth() + 1, now.getFullYear());
    var cc = Lunar.canChiDay(now), cm = Lunar.canChiMonth(l), star = Lunar.dayStar(now);
    var wd = ['CHỦ NHẬT', 'THỨ HAI', 'THỨ BA', 'THỨ TƯ', 'THỨ NĂM', 'THỨ SÁU', 'THỨ BẢY'][now.getDay()];
    var hh = ('0' + now.getHours()).slice(-2), mm = ('0' + now.getMinutes()).slice(-2);
    var hours = Lunar.gioHoangDao(now).map(function (g) {
      return '<span class="dc-hour"><b>' + esc(g.name) + '</b> ' + esc(g.range) + '</span>';
    }).join('');
    return '<div class="dash-cal">' +
      '<div class="dc-top"><span>Tiết ' + esc(Lunar.tietKhi(now)) + '</span><span>📅 Lịch hôm nay</span></div>' +
      '<div class="dc-wrap">' +
      '<div class="dc-art"><img src="img/hero-family.jpg" alt="Gia đình Việt ba thế hệ sum họp" loading="lazy" onerror="this.parentNode.style.display=\'none\'"></div>' +
      '<div class="dc-main">' +
        '<div class="dc-day"><div class="dc-num">' + now.getDate() + '</div>' +
        '<div class="dc-wd">' + wd + '</div>' +
        '<div class="dc-sub">Tháng ' + (now.getMonth() + 1) + ' · ' + now.getFullYear() + ' · ' + hh + ':' + mm + '</div></div>' +
        '<div class="dc-info">' +
          '<div class="dc-lunar">Ngày <b>' + l.d + '</b> tháng <b>' + l.m + '</b> ÂL' + (l.leap ? ' (nhuận)' : '') + '</div>' +
          '<div class="dc-sub">Ngày ' + esc(cc.text) + ' · Tháng ' + esc(cm.text) + ' · Năm ' + esc(Lunar.canChi(l.y)) + '</div>' +
          '<span class="dc-seal' + (star.good ? ' good' : '') + '">' + (star.good ? 'HOÀNG ĐẠO' : 'HẮC ĐẠO') + ' · ' + esc(star.star) + '</span>' +
          '<div class="dc-hours"><span class="dc-hours-label">🌟 Giờ hoàng đạo:</span>' + hours + '</div>' +
        '</div>' +
        '<button class="btn ghost sm dc-btn" id="dcGoCal">Xem lịch &amp; văn khấn →</button>' +
      '</div></div></div>';
  }
  function wireTodayCal(box) {
    var b = box.querySelector('#dcGoCal');
    if (b) b.onclick = function () { switchTab('calendar'); };
  }

  function renderDashboard() {
    var box = $('dashboardContent');
    $('clanNameLabel').textContent = db.clanName || 'Dòng họ';
    if (!db.members.length) {
      box.innerHTML = todayCalHtml() +
        '<div class="welcome">' +
        '<div class="welcome-mark">🌳</div>' +
        '<h2>Chào mừng đến với ' + esc(db.clanName || 'Gia Phả') + '</h2>' +
        '<p class="muted">Bắt đầu ghi chép cây gia phả của dòng họ. Dữ liệu lưu trên máy của bạn — đăng nhập để đồng bộ lên mọi thiết bị.</p>' +
        '<div class="row-flex center">' +
        '<button class="btn primary big" id="wAdd">＋ Thêm thành viên đầu tiên</button>' +
        '<button class="btn ghost big" id="wSample">🌱 Xem thử với dữ liệu mẫu</button>' +
        '</div></div>';
      $('wAdd').onclick = function () { openMemberModal(); };
      $('wSample').onclick = function () {
        db = window.Sample.build(); persist(); toast('Đã tải dữ liệu mẫu 🌱'); renderDashboard();
      };
      wireTodayCal(box);
      return;
    }
    var gens = Object.keys(gen).map(function (k) { return gen[k]; });
    var maxGen = gens.length ? Math.max.apply(null, gens) : 0;
    var alive = db.members.filter(function (m) { return m.alive; }).length;
    var branches = {};
    db.members.forEach(function (m) { if (m.branch) branches[m.branch] = 1; });
    var gio30 = upcomingGio(30), ev30 = upcomingEvents(30);
    var recent = db.members.slice().sort(function (a, b) { return (b.createdAt || '') < (a.createdAt || '') ? -1 : 1; }).slice(0, 5);

    var cs = S.clanStats(db);
    var html = todayCalHtml();
    /* Banner đề xuất chờ Trưởng họ duyệt */
    var pend = pendingProposals();
    if (currentDs().type === 'clan' && pend.length) {
      html += '<div class="gio-banner prop-banner">' +
        '<div class="gio-banner-title">📥 ' + pend.length + ' đề xuất đang chờ Trưởng họ duyệt</div>' +
        '<div class="gio-banner-item">' + (isClanOwner()
          ? 'Duyệt xong thay đổi mới chính thức vào phả chính.'
          : 'Chưa được duyệt thì thay đổi chưa vào phả chính.') + '</div>' +
        '<button class="btn primary sm" id="propBannerBtn">Xem &amp; xử lý</button></div>';
    }
    /* Banner nhắc giỗ sắp tới (7 ngày) */
    var gio7 = gio30.filter(function (g) { return g.days <= 7; });
    if (gio7.length) {
      html += '<div class="gio-banner">' +
        '<div class="gio-banner-title">🕯️ Sắp đến ngày giỗ (' + gio7.length + ')</div>' +
        gio7.map(function (g) {
          return '<div class="gio-banner-item">• <b>' + esc(g.name) + '</b> — giỗ ngày ' + g.lunarD + '/' + g.lunarM + ' ÂL (' +
            (g.days === 0 ? '<b class="due-today">HÔM NAY</b>' : (g.days === 1 ? 'ngày mai' : 'còn ' + g.days + ' ngày')) + ')</div>';
        }).join('') +
        '<button class="btn ghost sm" id="gioBannerBtn">🔔 Bật nhắc tự động</button></div>';
    }
    html += '<div class="stat-grid">' +
      stat('👥', db.members.length, 'thành viên') +
      stat('🌿', maxGen, 'đời') +
      stat('👨', cs.male, 'đinh nam') +
      stat('👩', cs.female, 'đinh nữ') +
      stat('💚', alive, 'còn sống') +
      stat('🕯️', db.members.length - alive, 'đã mất') +
      stat('❤️', cs.conDau, 'con dâu') +
      stat('🤝', cs.conRe, 'con rể') +
      stat('🧒', cs.chauNgoai, 'cháu ngoại') +
      stat('🏷️', Object.keys(branches).length, 'chi nhánh') +
      stat('📅', ev30.length, 'sự kiện ≤ 30 ngày') +
      '</div>';

    html += '<div class="dash-cols"><div class="card-box"><h3>🕯️ Ngày giỗ trong 30 ngày tới</h3>';
    html += gio30.length ? '<div class="event-list">' + gio30.map(function (g) {
      return '<div class="event-item"><div><b>' + esc(g.name) + '</b><div class="muted-sm">Giỗ ngày ' + g.lunarD + '/' + g.lunarM + ' ÂL · ' + fmtDate(g.dod) + ' DL</div></div><div class="count">' + countText(g.days) + '</div></div>';
    }).join('') + '</div>' : '<div class="empty-state"><div class="empty-icon">🕯️</div><p>Không có ngày giỗ nào trong 30 ngày tới.</p><p class="muted-sm">Ngày giỗ được tính tự động từ ngày mất của thành viên.</p></div>';
    html += '</div><div class="card-box"><h3>⭐ Mới thêm gần đây</h3>';
    html += '<div class="event-list">' + recent.map(function (m) {
      return '<div class="event-item"><div><b>' + esc(m.name) + '</b><div class="muted-sm">Đời ' + (gen[m.id] || '?') + (m.branch ? ' · ' + esc(m.branch) : '') + '</div></div>' +
        '<button class="btn ghost sm" data-view-member="' + m.id + '">Xem</button></div>';
    }).join('') + '</div></div></div>';

    html += '<div class="quick-actions">' +
      '<button class="btn primary" id="qAdd">＋ Thêm thành viên</button>' +
      '<button class="btn ghost" id="qTree">🌳 Xem cây gia phả</button>' +
      '<button class="btn ghost" id="qClan">🏛️ Thông tin dòng họ</button>' +
      '<button class="btn ghost" id="qEvent">📅 Thêm sự kiện</button>' +
      '<button class="btn ghost" id="qBackup">💾 Sao lưu dữ liệu</button></div>';

    box.innerHTML = html;
    wireTodayCal(box);
    var gbb = $('gioBannerBtn');
    if (gbb) gbb.onclick = function () { $('btnNotify').click(); };
    var pbb = $('propBannerBtn');
    if (pbb) pbb.onclick = function () { switchTab('sharedclan'); };
    $('qAdd').onclick = function () { openMemberModal(); };
    $('qTree').onclick = function () { switchTab('tree'); };
    $('qClan').onclick = function () { switchTab('clan'); };
    $('qEvent').onclick = function () { openEventModal(); };
    $('qBackup').onclick = function () { switchTab('backup'); };
    box.querySelectorAll('[data-view-member]').forEach(function (b) {
      b.onclick = function () { gotoMember(b.dataset.viewMember); };
    });
  }

  function stat(icon, n, label) {
    return '<div class="stat-card"><div class="stat-icon">' + icon + '</div><div class="stat-num">' + n + '</div><div class="stat-label">' + label + '</div></div>';
  }

  function gotoMember(id) {
    ui.selectedId = id; ui.treeRootId = null; ui.collapsed = {};
    switchTab('tree');
  }

  /* ================= THÔNG TIN DÒNG HỌ ================= */
  var CLAN_FIELDS = [
    { k: 'ancestor', label: '🌳 Thủy tổ / người khai cơ', ph: 'VD: Cụ Nguyễn Văn Tổ' },
    { k: 'origin', label: '🏡 Nguồn gốc / quê quán', ph: 'VD: Làng Kỷ Các, Thạch Lâm, Hà Tĩnh' },
    { k: 'church', label: '⛩️ Nhà thờ họ (địa chỉ)', ph: 'VD: Xóm 3, xã…' },
    { k: 'patriarch', label: '👴 Tộc trưởng đương nhiệm', ph: 'VD: Nguyễn Văn Hai — Chi hai' }
  ];
  var clanEditing = false;

  function renderClan() {
    var box = $('clanContent');
    var ci = db.clanInfo || {};
    if (clanEditing) { renderClanForm(box, ci); return; }
    var filled = CLAN_FIELDS.some(function (f) { return ci[f.k]; }) || ci.history || ci.huongUoc || ci.tocUoc || (ci.gioToDay && ci.gioToMonth);
    var html = '<div class="clan-hero"><div class="clan-hero-mark">🏛️</div>' +
      '<h2>' + esc(db.clanName || 'Dòng họ') + '</h2>' +
      '<p class="muted">Hồ sơ dòng họ — lưu giữ cội nguồn cho con cháu</p></div>';
    if (!filled) {
      html += '<div class="card-box center"><p class="muted">Chưa có thông tin dòng họ. Hãy điền để con cháu đời sau biết về cội nguồn.</p>' +
        '<button class="btn primary" id="clanEditBtn">✏️ Điền thông tin dòng họ</button></div>';
    } else {
      html += '<div class="clan-grid">';
      CLAN_FIELDS.forEach(function (f) {
        if (ci[f.k]) html += '<div class="card-box"><h3>' + f.label + '</h3><p>' + esc(ci[f.k]) + '</p></div>';
      });
      if (ci.gioToDay && ci.gioToMonth) {
        html += '<div class="card-box"><h3>🕯️ Ngày giỗ Tổ (âm lịch)</h3><p><b>' + (+ci.gioToDay) + '/' + (+ci.gioToMonth) + ' ÂL</b> hằng năm <span class="muted-sm">— tự động nhắc trong mục Ngày giỗ &amp; Sự kiện</span></p></div>';
      }
      html += '</div>';
      if (ci.history) html += '<div class="card-box clan-long"><h3>📜 Lịch sử dòng họ / Phả ký</h3><p class="pre">' + esc(ci.history) + '</p></div>';
      if (ci.huongUoc) html += '<div class="card-box clan-long"><h3>📖 Hương ước / Gia huấn</h3><p class="pre">' + esc(ci.huongUoc) + '</p></div>';
      if (ci.tocUoc) html += '<div class="card-box clan-long"><h3>🤝 Tộc ước</h3><p class="pre">' + esc(ci.tocUoc) + '</p></div>';
      html += '<div class="center" style="margin-top:14px"><button class="btn ghost" id="clanEditBtn">✏️ Cập nhật thông tin</button> ' +
        '<button class="btn ghost" id="clanQRBtn">🔳 QR gia phả</button></div>';
    }
    box.innerHTML = html;
    $('clanEditBtn').onclick = function () { clanEditing = true; renderClan(); };
    var qrb = $('clanQRBtn');
    if (qrb) qrb.onclick = function () { window.__showClanQR(); };
    renderBranchConfirm(box);
  }

  /* Xác nhận thông tin theo từng chi */
  function renderBranchConfirm(box) {
    var list = S.branchList(db);
    var sec = document.createElement('div');
    sec.className = 'card-box branch-confirm';
    if (!list.length) {
      sec.innerHTML = '<h3>🏷️ Xác nhận thông tin theo chi</h3>' +
        '<p class="muted">Chưa thành viên nào ghi chi nhánh. Điền trường "Chi nhánh" cho từng người (VD: Chi cả, Chi hai…), mỗi chi sẽ có nút xác nhận thông tin riêng.</p>';
      box.appendChild(sec);
      return;
    }
    var canConfirm = !needsApproval() && currentDs().role !== 'viewer';
    sec.innerHTML = '<h3>🏷️ Xác nhận thông tin theo chi</h3>' +
      '<p class="muted-sm">Trưởng chi / Trưởng họ rà soát xong bấm xác nhận. Sau xác nhận mà có sửa đổi trong chi, trạng thái sẽ báo "có thay đổi" để rà lại.</p>' +
      list.map(function (b) {
        var st = S.branchStatus(db, b.branch);
        var badge, when = st.at ? new Date(st.at).toLocaleDateString('vi-VN') : '';
        if (st.state === 'ok') badge = '<span class="branch-badge ok">✅ Đã xác nhận</span><div class="muted-sm">bởi ' + esc(st.by) + ' · ' + when + '</div>';
        else if (st.state === 'stale') badge = '<span class="branch-badge stale">⚠️ Có thay đổi sau xác nhận</span><div class="muted-sm">xác nhận lần cuối bởi ' + esc(st.by) + ' · ' + when + ' — cần rà lại</div>';
        else badge = '<span class="branch-badge none">⏳ Chưa xác nhận</span>';
        return '<div class="branch-row"><div><b>' + esc(b.branch) + '</b> <span class="muted-sm">· ' + b.count + ' thành viên</span>' +
          '<div>' + badge + '</div></div>' +
          (canConfirm ? '<button class="btn ' + (st.state === 'ok' ? 'ghost' : 'primary') + ' sm" data-branch-confirm="' + esc(b.branch) + '">' +
            (st.state === 'ok' ? 'Xác nhận lại' : '✅ Xác nhận chi này') + '</button>' : '') +
          '</div>';
      }).join('');
    box.appendChild(sec);
    sec.querySelectorAll('[data-branch-confirm]').forEach(function (btn) {
      btn.onclick = function () {
        var branch = btn.dataset.branchConfirm;
        if (!confirm('Xác nhận thông tin của "' + branch + '" đã đúng và đầy đủ?')) return;
        db.branchConfirm = db.branchConfirm || {};
        db.branchConfirm[branch] = { by: whoAmI(), at: Date.now() };
        auditLog('confirm', branch, 'Xác nhận thông tin chi', branch);
        persist();
        toast('✅ Đã xác nhận ' + branch);
        renderClan();
      };
    });
  }

  function renderClanForm(box, ci) {
    var html = '<div class="card-box"><h3>✏️ Thông tin dòng họ</h3><div class="form-grid">';
    html += '<label class="span2">Tên dòng họ<input id="c_clanName" maxlength="80" value="' + esc(db.clanName || '') + '"></label>';
    CLAN_FIELDS.forEach(function (f) {
      html += '<label>' + f.label + '<input id="c_' + f.k + '" maxlength="120" placeholder="' + esc(f.ph) + '" value="' + esc(ci[f.k] || '') + '"></label>';
    });
    html += '<label>Ngày giỗ Tổ (âm lịch)<div class="row-flex"><input id="c_gioToDay" type="number" min="1" max="30" placeholder="Ngày" value="' + esc(ci.gioToDay || '') + '" style="width:90px"><input id="c_gioToMonth" type="number" min="1" max="12" placeholder="Tháng" value="' + esc(ci.gioToMonth || '') + '" style="width:90px"></div></label>';
    html += '<label class="span2">📜 Lịch sử dòng họ / Phả ký<textarea id="c_history" rows="4" maxlength="3000" placeholder="Kể về nguồn gốc, các đời, những dấu mốc đáng nhớ…">' + esc(ci.history || '') + '</textarea></label>';
    html += '<label class="span2">📖 Hương ước / Gia huấn<textarea id="c_huongUoc" rows="4" maxlength="3000" placeholder="Lời dặn của tổ tiên, quy ước dòng họ…">' + esc(ci.huongUoc || '') + '</textarea></label>';
    html += '<label class="span2">🤝 Tộc ước<textarea id="c_tocUoc" rows="4" maxlength="3000" placeholder="Quy ước chung của dòng họ: việc họ, đóng góp, ứng xử…">' + esc(ci.tocUoc || '') + '</textarea></label>';
    html += '</div><div class="modal-foot"><button class="btn ghost" id="clanCancel">Hủy</button>' +
      '<button class="btn primary" id="clanSave">💾 Lưu thông tin</button></div></div>';
    box.innerHTML = html;
    $('clanCancel').onclick = function () { clanEditing = false; renderClan(); };
    $('clanSave').onclick = function () {
      db.clanName = $('c_clanName').value.trim() || 'Dòng họ';
      var ni = {};
      CLAN_FIELDS.forEach(function (f) { ni[f.k] = $('c_' + f.k).value.trim(); });
      ni.history = $('c_history').value.trim();
      ni.huongUoc = $('c_huongUoc').value.trim();
      ni.tocUoc = $('c_tocUoc').value.trim();
      var gd = Math.max(1, Math.min(30, +$('c_gioToDay').value || 0));
      var gm = Math.max(1, Math.min(12, +$('c_gioToMonth').value || 0));
      ni.gioToDay = gd || null; ni.gioToMonth = gm || null;
      if (!ni.gioToDay || !ni.gioToMonth) { ni.gioToDay = null; ni.gioToMonth = null; }
      db.clanInfo = ni;
      persist();
      clanEditing = false;
      $('clanNameLabel').textContent = db.clanName;
      toast('Đã lưu thông tin dòng họ ✅');
      renderClan();
    };
  }
  var treeMounted = false;
  function renderTree() {
    if (!treeMounted) { TreeView.mount($('treeSvg')); treeMounted = true; bindTreeEvents(); }
    // dropdown gốc xem
    var sel = $('rootSelect');
    var cur = ui.treeRootId;
    sel.innerHTML = '<option value="">— Toàn bộ dòng họ —</option>' + db.members
      .slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'vi'); })
      .map(function (m) { return '<option value="' + m.id + '"' + (m.id === cur ? ' selected' : '') + '>Đời ' + (gen[m.id] || '?') + ' · ' + esc(m.name) + '</option>'; }).join('');
    TreeView.render(db, gen, { rootId: ui.treeRootId, collapsed: ui.collapsed, selectedId: ui.selectedId, title: db.clanName || 'Gia Phả' });
    setTimeout(function () { TreeView.fit({ minScale: window.innerWidth < 640 ? 0.55 : 0 }); }, 60);
    renderMemberPanel();
  }

  function bindTreeEvents() {
    TreeView.on('select', function (id) { ui.selectedId = id; TreeView.refresh(); renderMemberPanel(); });
    TreeView.on('toggle', function (id) {
      if (ui.collapsed[id]) delete ui.collapsed[id]; else ui.collapsed[id] = 1;
      TreeView.render(db, gen, { rootId: ui.treeRootId, collapsed: ui.collapsed, selectedId: ui.selectedId, title: db.clanName || 'Gia Phả' });
    });
    $('rootSelect').addEventListener('change', function () {
      ui.treeRootId = this.value || null; ui.selectedId = null; ui.collapsed = {};
      renderTree();
    });
    $('btnWholeTree').onclick = function () { ui.treeRootId = null; ui.collapsed = {}; renderTree(); };
    $('btnFit').onclick = function () { TreeView.fit(); };
    $('btnZoomIn').onclick = function () { var r = $('treeSvg').getBoundingClientRect(); TreeView.zoomAt(r.width / 2, r.height / 2, 1.25); };
    $('btnZoomOut').onclick = function () { var r = $('treeSvg').getBoundingClientRect(); TreeView.zoomAt(r.width / 2, r.height / 2, 1 / 1.25); };
    $('btnExportPng').onclick = function () {
      if (!needPlan('platinum', 'Xuất ảnh cây gia phả')) return;
      TreeView.exportPNG('cay-gia-pha-' + Date.now() + '.png');
      toast('Đang xuất ảnh PNG…');
    };
    $('btnAddFromTree').onclick = function () { openMemberModal(); };
    /* Cột đời cố định + bản đồ nhỏ + toàn màn hình */
    TreeView.on('transform', function () { updateTreeGutter(); drawTreeMinimap(); });
    TreeView.on('drawn', function () { updateTreeGutter(); drawTreeMinimap(); });
    $('btnTreeFull').onclick = function () {
      var w = $('treeWrap');
      if (document.fullscreenElement) document.exitFullscreen();
      else if (w.requestFullscreen) w.requestFullscreen();
      else toast('Trình duyệt không hỗ trợ toàn màn hình');
    };
    $('btnTreeMap').onclick = function () {
      $('treeMinimap').classList.toggle('hidden');
      drawTreeMinimap();
    };
    $('treeMinimapCv').addEventListener('pointerdown', function (e) {
      var st = TreeView.state, bb = st._bbox;
      if (!bb) return;
      var r = this.getBoundingClientRect();
      var s = minimapScale(this, bb);
      var cx = bb.minX + (e.clientX - r.left - s.ox) / s.k;
      var cy = bb.minY + (e.clientY - r.top - s.oy) / s.k;
      TreeView.centerOn(cx, cy);
    });
  }
  function updateTreeGutter() {
    var g = $('treeGutter');
    if (!g) return;
    var st = TreeView.state;
    if (!st._genRows) { g.innerHTML = ''; return; }
    var h = $('treeWrap').clientHeight;
    var html = '<div class="g-head">ĐỜI</div>';
    st._genRows.forEach(function (row) {
      var y = row.y * st.k + st.ty;
      if (y > 24 && y < h - 8) html += '<div class="g-row" style="top:' + y + 'px">' + row.gen + '</div>';
    });
    g.innerHTML = html;
  }
  function minimapScale(cv, bb) {
    var pad = 6;
    var k = Math.min((cv.width - pad * 2) / Math.max(1, bb.maxX - bb.minX),
                     (cv.height - pad * 2) / Math.max(1, bb.maxY - bb.minY));
    return { k: k, ox: pad + ((cv.width - pad * 2) - (bb.maxX - bb.minX) * k) / 2,
             oy: pad + ((cv.height - pad * 2) - (bb.maxY - bb.minY) * k) / 2 };
  }
  function drawTreeMinimap() {
    var box = $('treeMinimap');
    if (!box || box.classList.contains('hidden')) return;
    var cv = $('treeMinimapCv'), ctx = cv.getContext('2d');
    var st = TreeView.state, bb = st._bbox;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!bb || !st._unitsFlat) return;
    var s = minimapScale(cv, bb);
    ctx.fillStyle = '#c9b98a';
    st._unitsFlat.forEach(function (u) {
      u.members.forEach(function (m) {
        ctx.fillRect(s.ox + (m._cx - bb.minX) * s.k, s.oy + (m._cy - bb.minY) * s.k,
          Math.max(2, 180 * s.k), Math.max(2, 136 * s.k));
      });
    });
    var r = $('treeSvg').getBoundingClientRect();
    var vx = (-st.tx) / st.k, vy = (-st.ty) / st.k;
    var vw = r.width / st.k, vh = r.height / st.k;
    ctx.strokeStyle = '#a63a2b'; ctx.lineWidth = 1.6;
    ctx.strokeRect(s.ox + (vx - bb.minX) * s.k, s.oy + (vy - bb.minY) * s.k, vw * s.k, vh * s.k);
  }

  function relLine(label, list, makeLink) {
    if (!list.length) return '';
    return '<div class="rel-row"><span class="rel-label">' + label + ':</span> ' +
      list.map(function (m, i) {
        var extra = makeLink ? makeLink(m, i) : '';
        return '<a href="#" data-goto="' + m.id + '">' + esc(m.name) + '</a>' + extra;
      }).join(', ') + '</div>';
  }

  function renderMemberPanel() {
    var p = $('memberPanel');
    var m = ui.selectedId ? S.byId(db, ui.selectedId) : null;
    if (!m) { p.classList.add('hidden'); p.innerHTML = ''; return; }
    p.classList.remove('hidden');
    var spouses = S.spousesOf(db, m);
    var parents = S.parentsOf(db, m);
    var children = S.childrenOf(db, m.id);
    var siblings = S.siblingsOf(db, m);
    var html = '<div class="panel-head"><h3>' + esc(m.name) + '</h3><button class="x" id="panelClose">✕</button></div>';
    html += '<div class="panel-sub">' + (m.gender === 'female' ? '👩' : '👨') + ' Đời ' + (gen[m.id] || '?') +
      (m.branch ? ' · ' + esc(m.branch) : '') + ' · ' + (m.alive ? '💚 Còn sống' : '🕯️ Đã mất') + '</div>';
    // dòng "Con thứ N của ..." như mẫu
    var ord = S.birthOrder(db, m);
    if (parents.length && ord) {
      var pn = parents.map(function (x) { return 'ông/bà ' + esc(x.name); }).join(' và ');
      html += '<div class="panel-sub2">Con thứ ' + ord + ' của ' + pn + '</div>';
    }
    if (m.nickname) html += '<div class="panel-sub2">Tên tự/Hiệu: <b>' + esc(m.nickname) + '</b></div>';
    html += '<div class="panel-dates">';
    if (m.dob) html += '<div>🎂 Sinh: <b>' + fmtDate(m.dob) + '</b><div class="muted-sm">' + lunarOf(m.dob) + ' · ' + Lunar.canChi(+m.dob.slice(0, 4)) + '</div></div>';
    if (!m.alive && m.dod) {
      var gl = Lunar.solarToLunarISO(m.dod);
      var nx = Lunar.nextLunarAnniversary(gl.m, gl.d, new Date());
      var nextTxt = nx ? ' · sắp tới ' + fmtDateD(nx.date) + ' dương lịch (còn ' + Lunar.daysUntil(nx.date, new Date()) + ' ngày)' : '';
      html += '<div>🕯️ Mất: <b>' + fmtDate(m.dod) + '</b><div class="muted-sm">Giỗ ' + gl.d + '/' + gl.m +
        ' ÂL hằng năm' + nextTxt + '</div></div>';
    }
    if (m.hometown) html += '<div>🏡 Quê quán: ' + esc(m.hometown) + '</div>';
    if (m.burial) html += '<div>⚰️ An táng: ' + esc(m.burial) + '</div>';
    if (m.phone) html += '<div>📞 ' + esc(m.phone) + '</div>';
    if (m.job) html += '<div>💼 ' + esc(m.job) + '</div>';
    if (m.address) html += '<div>📍 ' + esc(m.address) + '</div>';
    if (m.note) html += '<div class="panel-note">📝 ' + esc(m.note) + '</div>';
    if (m.bio) html += '<div class="panel-bio"><b>📜 Tiểu sử &amp; sự nghiệp</b><div>' + esc(m.bio).replace(/\n/g, '<br>') + '</div></div>';
    if (m.source) html += '<div class="panel-bio"><b>▤ Căn cứ hồ sơ / nguồn đối chiếu</b><div>' + esc(m.source).replace(/\n/g, '<br>') + '</div></div>';
    html += '</div>';
    html += '<div class="panel-rels">';
    html += relLine('Cha mẹ', parents);
    html += relLine('Vợ/chồng', spouses, function (s, i) {
      if (spouses.length < 2) return '';
      var base = s.gender === 'female' ? 'Vợ' : 'Chồng';
      return ' <span class="muted-sm">(' + base + ' ' + (['cả', 'hai', 'ba', 'tư', 'năm'][i] || (i + 1)) + ')</span>';
    });
    html += relLine('Con', children, function (c) {
      var otherId = m.gender === 'male' ? c.motherId : c.fatherId;
      var other = otherId ? S.byId(db, otherId) : null;
      return other && spouses.length > 1
        ? ' <span class="muted-sm">(con ' + (other.gender === 'female' ? 'bà ' : 'ông ') + esc(other.name) + ')</span>' : '';
    });
    html += relLine('Anh chị em', siblings);
    html += '</div>';
    html += '<div class="panel-actions">' +
      '<button class="btn primary sm" id="pEdit">✏️ Sửa</button>' +
      '<button class="btn ghost sm" id="pAddChild">👶 Thêm con</button>' +
      '<button class="btn ghost sm" id="pAddSpouse">💍 Thêm vợ/chồng</button>' +
      '<button class="btn ghost sm" id="pRoot">🎯 Xem từ đây</button>' +
      '<button class="btn ghost sm" id="pKin">🧮 Tra quan hệ</button>' +
      '<button class="btn ghost sm" id="pQR">🔳 QR</button>' +
      '<button class="btn danger sm" id="pDel">🗑 Xóa</button></div>';
    p.innerHTML = html;
    $('panelClose').onclick = function () { ui.selectedId = null; TreeView.refresh(); renderMemberPanel(); };
    p.querySelectorAll('[data-goto]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); ui.selectedId = a.dataset.goto; TreeView.refresh(); renderMemberPanel(); };
    });
    $('pEdit').onclick = function () { openMemberModal(m.id); };
    $('pKin').onclick = function () {
      switchTab('kinship');
      setTimeout(function () { $('kinA').value = m.id; $('kinB').focus(); }, 60);
    };
    $('pQR').onclick = function () { window.__showMemberQR(m.id); };
    $('pAddChild').onclick = function () {
      var preset = {};
      if (m.gender === 'male') preset.fatherId = m.id; else preset.motherId = m.id;
      // nếu có vợ/chồng, gợi ý người còn lại
      var sp = S.spousesOf(db, m)[0];
      if (sp) { if (m.gender === 'male') preset.motherId = sp.id; else preset.fatherId = sp.id; }
      openMemberModal(null, preset);
    };
    $('pAddSpouse').onclick = function () { ui.pendingSpouse = m.id; openMemberModal(); };
    $('pRoot').onclick = function () { ui.treeRootId = m.id; ui.collapsed = {}; renderTree(); };
    $('pDel').onclick = function () {
      if (needsApproval()) {
        if (confirm('Gửi đề xuất xóa "' + m.name + '" để Trưởng họ duyệt?')) {
          proposeChange('delete', m.id, m.name, { branch: m.branch || '' }, []);
          toast('📥 Đã gửi đề xuất xóa — chờ Trưởng họ duyệt');
        }
        return;
      }
      if (confirm('Xóa "' + m.name + '" khỏi gia phả?\nLiên hệ cha/mẹ/con của người này sẽ được gỡ bỏ.')) {
        auditLog('delete', m.name, 'Xóa khỏi gia phả', m.branch);
        S.deleteMember(db, m.id); persist();
        ui.selectedId = null;
        toast('Đã xóa ' + m.name);
        renderTree();
      }
    };
  }

  /* ================= THÀNH VIÊN ================= */
  function renderMembers() {
    var q = ($('memberSearch').value || '').toLowerCase();
    var fg = $('filterGen').value, fb = $('filterBranch').value, fa = $('filterAlive').value;
    // nạp options đời + chi nhánh
    var gens = {}, branches = {};
    db.members.forEach(function (m) { gens[gen[m.id] || 1] = 1; if (m.branch) branches[m.branch] = 1; });
    fillSelect($('filterGen'), 'Mọi đời', Object.keys(gens).sort(function (a, b) { return a - b; }).map(function (g) { return { v: g, t: 'Đời ' + g }; }), fg);
    fillSelect($('filterBranch'), 'Mọi chi nhánh', Object.keys(branches).sort().map(function (b) { return { v: b, t: b }; }), fb);

    var list = db.members.filter(function (m) {
      if (q && m.name.toLowerCase().indexOf(q) < 0) return false;
      if (fg && String(gen[m.id] || 1) !== fg) return false;
      if (fb && m.branch !== fb) return false;
      if (fa === 'alive' && !m.alive) return false;
      if (fa === 'deceased' && m.alive) return false;
      return true;
    }).sort(function (a, b) {
      return (gen[a.id] - gen[b.id]) || a.name.localeCompare(b.name, 'vi');
    });

    $('memberList').innerHTML = list.length ? list.map(memberCard).join('') :
      '<p class="muted center">Không tìm thấy thành viên nào.</p>';
    $('memberList').querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { openMemberModal(b.dataset.edit); }; });
    $('memberList').querySelectorAll('[data-tree]').forEach(function (b) { b.onclick = function () { gotoMember(b.dataset.tree); }; });
    $('memberList').querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        var m = S.byId(db, b.dataset.del);
        if (needsApproval()) {
          if (confirm('Gửi đề xuất xóa "' + m.name + '" để Trưởng họ duyệt?')) {
            proposeChange('delete', m.id, m.name, { branch: m.branch || '' }, []);
            toast('📥 Đã gửi đề xuất xóa — chờ Trưởng họ duyệt');
          }
          return;
        }
        if (confirm('Xóa "' + m.name + '" khỏi gia phả?')) {
          auditLog('delete', m.name, 'Xóa khỏi gia phả', m.branch);
          S.deleteMember(db, m.id); persist(); toast('Đã xóa ' + m.name); renderMembers();
        }
      };
    });
  }

  function memberCard(m) {
    return '<div class="member-card' + (m.alive ? '' : ' deceased') + '">' +
      '<div class="mc-avatar ' + (m.gender === 'female' ? 'f' : 'm') + '">' + (m.avatar ? '<img src="' + m.avatar + '">' : esc(m.name.trim().charAt(0).toUpperCase())) + '</div>' +
      '<div class="mc-info"><b>' + esc(m.name) + '</b>' +
      '<div class="muted-sm">Đời ' + (gen[m.id] || '?') +
      (function () { var o = S.birthOrder(db, m); return (m.fatherId || m.motherId) && o ? ' · Con thứ ' + o : ''; })() +
      (m.branch ? ' · ' + esc(m.branch) : '') + ' · ' + (m.alive ? '💚' : '🕯️') + '</div>' +
      (m.dob || m.dod ? '<div class="muted-sm">' + fmtDate(m.dob) + (m.alive ? '' : ' – ' + fmtDate(m.dod)) + '</div>' : '') +
      '</div>' +
      '<div class="mc-actions"><button class="btn ghost sm" data-tree="' + m.id + '">🌳</button>' +
      '<button class="btn ghost sm" data-edit="' + m.id + '">✏️</button>' +
      '<button class="btn danger sm" data-del="' + m.id + '">🗑</button></div></div>';
  }

  function fillSelect(sel, placeholder, items, curVal) {
    var v = curVal != null ? curVal : sel.value;
    sel.innerHTML = '<option value="">' + placeholder + '</option>' +
      items.map(function (it) { return '<option value="' + esc(it.v) + '"' + (String(it.v) === String(v) ? ' selected' : '') + '>' + esc(it.t) + '</option>'; }).join('');
  }

  ['memberSearch', 'filterGen', 'filterBranch', 'filterAlive'].forEach(function (id) {
    $(id).addEventListener('input', renderMembers);
    $(id).addEventListener('change', renderMembers);
  });
  $('btnAddMember').onclick = function () { openMemberModal(); };

  /* ---------- Kiểm tra trùng người + gộp hồ sơ ---------- */
  function dupInfoLine(m) {
    return '<b>' + esc(m.name) + '</b> · Đời ' + (gen[m.id] || '?') +
      (m.dob ? ' · sinh ' + fmtDate(m.dob) : '') + (m.branch ? ' · ' + esc(m.branch) : '') +
      (m.phone ? ' · ' + esc(m.phone) : '');
  }
  $('btnDupCheck').onclick = function () {
    var box = $('dupBox');
    var pairs = S.dupPairs(db);
    if (!pairs.length) {
      box.innerHTML = '<div class="card-box dup-ok">✅ Không phát hiện cặp nào nghi trùng người trong phả (' + db.members.length + ' thành viên).</div>';
      return;
    }
    box.innerHTML = '<div class="card-box"><h3>⚠️ ' + pairs.length + ' cặp nghi trùng người</h3>' +
      '<p class="muted-sm">Gộp sẽ giữ hồ sơ thứ nhất, chuyển toàn bộ quan hệ (cha/mẹ/con/vợ chồng) của hồ sơ thứ hai sang và xóa hồ sơ thứ hai. Kiểm tra kỹ trước khi gộp.</p>' +
      pairs.map(function (p, i) {
        return '<div class="dup-pair"><div>' + dupInfoLine(p.a) + '<br>' + dupInfoLine(p.b) +
          ' <span class="dup-score">giống ' + p.score + '%</span></div>' +
          '<div class="row-flex"><button class="btn ghost sm" data-dup-swap="' + i + '">⇄ Đổi hồ sơ giữ</button>' +
          '<button class="btn primary sm" data-dup-merge="' + i + '">Gộp thành một</button></div></div>';
      }).join('') + '</div>';
    box.querySelectorAll('[data-dup-swap]').forEach(function (b) {
      b.onclick = function () {
        var p = pairs[+b.dataset.dupSwap], t = p.a; p.a = p.b; p.b = t;
        box.querySelectorAll('.dup-pair')[+b.dataset.dupSwap].firstChild.innerHTML =
          dupInfoLine(p.a) + '<br>' + dupInfoLine(p.b) + ' <span class="dup-score">giống ' + p.score + '%</span>';
      };
    });
    box.querySelectorAll('[data-dup-merge]').forEach(function (b) {
      b.onclick = function () {
        var p = pairs[+b.dataset.dupMerge];
        if (needsApproval()) { toast('👑 Gộp hồ sơ cần Trưởng họ thực hiện trực tiếp'); return; }
        if (!confirm('Gộp "' + p.b.name + '" vào "' + p.a.name + '"?\nToàn bộ quan hệ của hồ sơ thứ hai sẽ chuyển sang hồ sơ thứ nhất, hồ sơ thứ hai bị xóa.')) return;
        auditLog('merge', p.a.name, 'Gộp hồ sơ trùng: "' + p.b.name + '" → "' + p.a.name + '"', p.a.branch);
        S.mergeMembers(db, p.a.id, p.b.id);
        persist();
        toast('Đã gộp thành một hồ sơ ✅');
        renderMembers();
        $('btnDupCheck').click();
      };
    });
  };

  /* ---------- modal thành viên ---------- */
  function personOptions(excludeId, placeholder) {
    return '<option value="">' + (placeholder || '— Chưa rõ —') + '</option>' + db.members
      .filter(function (m) { return m.id !== excludeId; })
      .slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'vi'); })
      .map(function (m) { return '<option value="' + m.id + '">Đời ' + (gen[m.id] || '?') + ' · ' + esc(m.name) + '</option>'; }).join('');
  }

  function openMemberModal(editId, preset) {
    preset = preset || {};
    var m = editId ? S.byId(db, editId) : null;
    $('memberModalTitle').textContent = m ? 'Sửa thành viên' : 'Thêm thành viên';
    $('f_id').value = m ? m.id : '';
    $('f_name').value = m ? m.name : '';
    $('f_nickname').value = m ? (m.nickname || '') : '';
    $('f_gender').value = m ? m.gender : 'male';
    $('f_alive').checked = m ? m.alive : true;
    $('f_dob').value = isoToDMY(m && m.dob);
    $('f_dod').value = isoToDMY(m && m.dod);
    $('f_phone').value = m ? (m.phone || '') : '';
    $('f_job').value = m ? (m.job || '') : '';
    $('f_branch').value = m ? (m.branch || '') : '';
    $('f_address').value = m ? (m.address || '') : '';
    $('f_note').value = m ? (m.note || '') : '';
    $('f_bio').value = m ? (m.bio || '') : '';
    $('f_hometown').value = m ? (m.hometown || '') : '';
    $('f_burial').value = m ? (m.burial || '') : '';
    $('f_source').value = m ? (m.source || '') : '';
    $('f_order').value = m && m.siblingOrder ? m.siblingOrder : '';
    $('dupWarn').classList.add('hidden');
    dupConfirmedFor = null;
    $('f_avatar').value = '';
    var fSel = $('f_father'), moSel = $('f_mother');
    fSel.innerHTML = personOptions(m ? m.id : null);
    moSel.innerHTML = personOptions(m ? m.id : null);
    fSel.value = m ? (m.fatherId || '') : (preset.fatherId || '');
    moSel.value = m ? (m.motherId || '') : (preset.motherId || '');
    // vợ/chồng hiện tại (giữ thứ tự)
    var spBox = $('f_spouses');
    var current = m ? (m.spouseIds || []).slice() : [];
    var others = db.members.filter(function (x) { return !m || x.id !== m.id; })
      .slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'vi'); });
    spBox.innerHTML = others.length ? others.map(function (x) {
      var checked = current.indexOf(x.id) >= 0;
      var ord = checked ? (current.indexOf(x.id) + 1) : '';
      return '<label class="sp-item"><input type="checkbox" value="' + x.id + '"' + (checked ? ' checked' : '') + '> ' +
        esc(x.name) + ' <span class="muted-sm">Đời ' + (gen[x.id] || '?') + '</span>' +
        (ord ? ' <b class="ord">#' + ord + '</b>' : '') + '</label>';
    }).join('') : '<p class="muted-sm">Chưa có thành viên khác để liên kết.</p>';
    toggleDod();
    $('memberModal').classList.remove('hidden');
    setTimeout(function () { $('f_name').focus(); }, 50);
  }

  function toggleDod() {
    var alive = $('f_alive').checked;
    $('dodWrap').classList.toggle('hidden', alive);
    if (alive) $('f_dod').value = '';
  }
  $('f_alive').addEventListener('change', toggleDod);

  // nén ảnh đại diện
  var pendingAvatar = null;
  $('f_avatar').addEventListener('change', function () {
    var f = this.files[0]; pendingAvatar = null;
    if (!f) return;
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas'), sz = 96;
      cv.width = sz; cv.height = sz;
      var ctx = cv.getContext('2d');
      var s = Math.min(img.width, img.height), sx = (img.width - s) / 2, sy = (img.height - s) / 2;
      ctx.drawImage(img, sx, sy, s, s, 0, 0, sz, sz);
      pendingAvatar = cv.toDataURL('image/jpeg', 0.75);
      toast('Đã chọn ảnh đại diện 📷');
    };
    img.src = URL.createObjectURL(f);
  });

  var dupConfirmedFor = null; // chữ ký dữ liệu đã được xác nhận "vẫn lưu" dù nghi trùng
  $('memberForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = $('f_id').value || null;
    var name = $('f_name').value.trim();
    if (!name) { toast('Vui lòng nhập họ tên'); return; }
    var fatherId = $('f_father').value || null;
    var motherId = $('f_mother').value || null;
    var alive = $('f_alive').checked;
    var dob = dmyToISO($('f_dob').value);
    var dod = dmyToISO($('f_dod').value);
    if (dob === 'INVALID') { toast('❌ Ngày sinh chưa đúng định dạng DD/MM/YYYY'); $('f_dob').focus(); return; }
    if (!alive && $('f_dod').value.trim() && dod === 'INVALID') { toast('❌ Ngày mất chưa đúng định dạng DD/MM/YYYY'); $('f_dod').focus(); return; }
    // chống vòng lặp quan hệ
    if (id) {
      if (fatherId && !S.canBeParent(db, id, fatherId)) { toast('❌ Bố không hợp lệ (trùng hoặc là hậu duệ)'); return; }
      if (motherId && !S.canBeParent(db, id, motherId)) { toast('❌ Mẹ không hợp lệ (trùng hoặc là hậu duệ)'); return; }
    }
    var orderVal = parseInt($('f_order').value, 10);
    var data = {
      name: name, nickname: $('f_nickname').value.trim(),
      gender: $('f_gender').value, alive: alive,
      dob: dob, dod: alive ? null : dod,
      fatherId: fatherId, motherId: motherId,
      phone: $('f_phone').value.trim(), job: $('f_job').value.trim(),
      branch: $('f_branch').value.trim(), address: $('f_address').value.trim(),
      note: $('f_note').value.trim(), bio: $('f_bio').value.trim(),
      hometown: $('f_hometown').value.trim(), burial: $('f_burial').value.trim(),
      source: $('f_source').value.trim(),
      siblingOrder: (orderVal >= 1 && orderVal <= 30) ? orderVal : null
    };
    if (pendingAvatar) data.avatar = pendingAvatar;
    var want = [];
    $('f_spouses').querySelectorAll('input:checked').forEach(function (c) { want.push(c.value); });

    /* Chống trùng người: cảnh báo trước khi lưu */
    var sig = [id || 'new', name, dob || '', fatherId || '', motherId || ''].join('|');
    var dups = S.dupCandidates(db, data, id);
    if (dups.length && dupConfirmedFor !== sig) {
      var warn = $('dupWarn');
      warn.innerHTML = '<b>⚠️ Có thể trùng với người đã có trong phả:</b>' +
        dups.map(function (c) {
          var m = c.member;
          return '<div class="dup-row"><span><b>' + esc(m.name) + '</b> · Đời ' + (gen[m.id] || '?') +
            (m.dob ? ' · sinh ' + fmtDate(m.dob) : '') + (m.branch ? ' · ' + esc(m.branch) : '') +
            ' <span class="dup-score">giống ' + c.score + '%</span></span>' +
            '<button type="button" class="btn ghost sm" data-dup-open="' + m.id + '">Mở hồ sơ này</button></div>';
        }).join('') +
        '<div class="dup-actions"><span class="muted-sm">Nếu là cùng một người, hãy mở hồ sơ đã có để sửa, tránh nhập trùng.</span>' +
        '<button type="button" class="btn primary sm" id="dupSaveAnyway">Đây là người khác — vẫn lưu</button></div>';
      warn.classList.remove('hidden');
      warn.querySelectorAll('[data-dup-open]').forEach(function (b) {
        b.onclick = function () { dupConfirmedFor = null; openMemberModal(b.dataset.dupOpen); };
      });
      $('dupSaveAnyway').onclick = function () {
        dupConfirmedFor = sig;
        warn.classList.add('hidden');
        $('memberForm').requestSubmit();
      };
      warn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    dupConfirmedFor = null;
    $('dupWarn').classList.add('hidden');

    /* Biên tập dòng họ chung: gửi đề xuất chờ Trưởng họ duyệt */
    if (needsApproval()) {
      proposeChange(id ? 'edit' : 'add', id, name, data, want);
      pendingAvatar = null; ui.pendingSpouse = null;
      closeModals();
      toast('📥 Đã gửi đề xuất — chờ Trưởng họ duyệt mới vào phả chính');
      return;
    }

    var m;
    if (id) { m = S.updateMember(db, id, data); }
    else {
      m = S.addMember(db, data);
      if (ui.pendingSpouse) { S.linkSpouses(db, m.id, ui.pendingSpouse); ui.pendingSpouse = null; }
    }
    // đồng bộ vợ/chồng theo thứ tự checkbox
    var cur = (m.spouseIds || []).slice();
    cur.forEach(function (sid) { if (want.indexOf(sid) < 0) S.unlinkSpouses(db, m.id, sid); });
    want.forEach(function (sid) { S.linkSpouses(db, m.id, sid); });
    m.spouseIds = want.filter(function (sid) { return S.byId(db, sid); });

    auditLog(id ? 'edit' : 'add', name, id ? 'Sửa thông tin thành viên' : 'Thêm thành viên mới', data.branch);
    pendingAvatar = null;
    persist();
    closeModals();
    toast(id ? 'Đã lưu thay đổi ✅' : 'Đã thêm ' + name + ' ✅');
    if (ui.tab === 'members') renderMembers();
    else if (ui.tab === 'tree') { ui.selectedId = m.id; renderTree(); }
    else renderDashboard();
  });
