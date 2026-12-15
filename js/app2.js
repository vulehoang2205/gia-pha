/* Gia Phả — logic giao diện (phần 2/2: sự kiện, lịch, sao lưu, xưng hô, sách, khởi động) */
'use strict';
  /* ================= SỰ KIỆN ================= */
  function fmtDateD(dt) {
    return String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0') + '/' + dt.getFullYear();
  }

  function renderEvents() {
    var gio = upcomingGio(365);
    $('gioList').innerHTML = gio.length ? gio.map(function (g) {
      return '<div class="event-item"><div><b>🕯️ ' + esc(g.name) + '</b>' +
        '<div class="muted-sm">Giỗ ' + g.lunarD + '/' + g.lunarM + ' ÂL · mất ' + fmtDate(g.dod) + ' DL · nhằm ' + fmtDateD(g.date) + '</div></div>' +
        '<div class="count">' + countText(g.days) + '</div></div>';
    }).join('') : '<p class="muted">Chưa có ngày giỗ nào (thêm ngày mất cho thành viên đã khuất).</p>';

    var evs = upcomingEvents(365);
    $('eventList').innerHTML = evs.length ? evs.map(function (e) {
      return '<div class="event-item"><div><b>' + esc(e.title) + '</b>' +
        '<div class="muted-sm">' + (e.lunar ? 'Âm lịch' : 'Dương lịch') + ' ' + e.day + '/' + e.month +
        (e.note ? ' · ' + esc(e.note) : '') + '</div></div>' +
        '<div class="count">' + countText(e.days) + '</div>' +
        (e.fixed ? '' : '<div class="ev-actions"><button class="btn ghost sm" data-ev-edit="' + e.id + '">✏️</button>' +
        '<button class="btn danger sm" data-ev-del="' + e.id + '">🗑</button></div>') + '</div>';
    }).join('') : '<p class="muted">Chưa có sự kiện nào. Bấm "Thêm sự kiện" để tạo.</p>';

    $('eventList').querySelectorAll('[data-ev-edit]').forEach(function (b) {
      b.onclick = function () { openEventModal(b.dataset.evEdit); };
    });
    $('eventList').querySelectorAll('[data-ev-del]').forEach(function (b) {
      b.onclick = function () {
        var ev = db.events.filter(function (x) { return x.id === b.dataset.evDel; })[0];
        if (ev && confirm('Xóa sự kiện "' + ev.title + '"?')) { S.deleteEvent(db, ev.id); persist(); renderEvents(); toast('Đã xóa sự kiện'); }
      };
    });
  }
  /* ================= LỊCH & VĂN KHẤN ================= */
  var calState = { y: 0, m: 0, sel: null, vkCat: 'gio', vkRegion: 'bac', goodWork: 'gioTo', goodMonth: null, goodBirthYear: '', vkFill: true, vkChu: '', vkNguoi: '' };
  var CAL_WEEKDAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];

  /* Giỗ/sự kiện rơi vào 1 ngày dương lịch (so theo âm lịch bằng lunar.js) */
  function calDayMarks(date) {
    var l = Lunar.solarToLunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
    var gio = [], ev = [];
    S.deathAnniversaries(db).forEach(function (g) {
      if (g.lunarM === l.m && g.lunarD === l.d && !l.leap) gio.push(g.name);
    });
    (db.events || []).forEach(function (e) {
      if (e.lunar) { if (e.month === l.m && e.day === l.d && !l.leap) ev.push(e.title); }
      else if (e.month === date.getMonth() + 1 && e.day === date.getDate()) ev.push(e.title);
    });
    var ci = db.clanInfo || {};
    if (ci.gioToDay && ci.gioToMonth && +ci.gioToMonth === l.m && +ci.gioToDay === l.d && !l.leap) {
      ev.push('Giỗ Tổ ' + (db.clanName || 'dòng họ'));
    }
    return { lunar: l, gio: gio, ev: ev };
  }

  function renderCalendar() {
    var today = new Date();
    if (!calState.y) { calState.y = today.getFullYear(); calState.m = today.getMonth(); }
    if (!calState.sel) calState.sel = Lunar.toISO(today.getDate(), today.getMonth() + 1, today.getFullYear());
    var box = $('view-calendar');

    /* --- 1. Đếm ngược ngày trọng đại --- */
    var items = [];
    upcomingGio(120).forEach(function (g) {
      items.push({ kind: 'gio', icon: '🕯️', label: 'Giỗ', name: g.name, date: g.date, days: g.days, sub: 'Giỗ ' + g.lunarD + '/' + g.lunarM + ' ÂL · mất ' + fmtDate(g.dod) + ' DL' });
      if (g.days >= 1) {
        var tt = new Date(g.date); tt.setDate(tt.getDate() - 1);
        items.push({ kind: 'tienthuong', icon: '🌙', label: 'Tiên Thường', name: 'Cáo giỗ ' + g.name, date: tt, days: g.days - 1, sub: 'Cúng cáo giỗ trước chính giỗ ' + g.lunarD + '/' + g.lunarM + ' ÂL một ngày' });
      }
    });
    upcomingEvents(120).forEach(function (e) {
      items.push({ kind: 'ev', icon: e.fixed ? '🎉' : '📅', label: e.fixed ? 'Giỗ Tổ' : 'Sự kiện', name: e.title, date: e.date, days: e.days, sub: (e.lunar ? 'Âm lịch ' : 'Dương lịch ') + e.day + '/' + e.month + (e.note ? ' · ' + e.note : '') });
    });
    items.sort(function (a, b) { return a.days - b.days; });
    items = items.slice(0, 6);
    var cdHtml = '<h3>⏳ Ngày trọng đại sắp tới</h3>' + (items.length
      ? '<div class="cd-grid">' + items.map(function (it) {
        return '<div class="cd-card"><div class="cd-kind">' + it.icon + ' ' + it.label + '</div>' +
          '<div class="cd-name">' + esc(it.name) + '</div>' +
          '<div class="cd-days">' + (it.days === 0 ? 'Hôm nay!' : it.days === 1 ? 'Ngày mai' : 'còn <b>' + it.days + '</b> ngày') + '</div>' +
          '<div class="muted-sm">' + fmtDateD(it.date) + ' · ' + esc(it.sub) + '</div></div>';
      }).join('') + '</div>'
      : '<div class="empty-state"><div class="empty-icon">🕯️</div><p>Chưa có ngày trọng đại nào trong 120 ngày tới.</p><p class="muted-sm">Thêm ngày mất cho thành viên đã khuất hoặc tạo sự kiện để xem đếm ngược tại đây.</p></div>');

    /* --- 2. Lịch tháng (dương + âm) --- */
    var y = calState.y, m = calState.m; // m: 0-11
    var first = new Date(y, m, 1);
    var startOff = (first.getDay() + 6) % 7; // Thứ Hai = 0
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var cells = '';
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach(function (d) { cells += '<div class="cal-dow">' + d + '</div>'; });
    for (var i = 0; i < startOff; i++) cells += '<div class="cal-cell empty"></div>';
    for (var d = 1; d <= daysInMonth; d++) {
      var dt = new Date(y, m, d);
      var mk = calDayMarks(dt);
      var iso = Lunar.toISO(d, m + 1, y);
      var isToday = dt.toDateString() === today.toDateString();
      var isSel = iso === calState.sel;
      var cls = 'cal-cell' + (isToday ? ' today' : '') + (isSel ? ' sel' : '');
      var lunarCls = (mk.lunar.d === 1 || mk.lunar.d === 15) ? ' lunar-special' : '';
      var star = Lunar.dayStar(dt);
      var dots = (star.good ? '<span class="dot dot-hoang" title="Ngày hoàng đạo · ' + star.star + '"></span>' : '') +
        (mk.gio.length ? '<span class="dot dot-gio" title="Ngày giỗ"></span>' : '') +
        (mk.ev.length ? '<span class="dot dot-ev" title="Sự kiện"></span>' : '');
      cells += '<button type="button" class="' + cls + '" data-cal-day="' + iso + '">' +
        '<span class="cal-solar">' + d + '</span>' +
        '<span class="cal-lunar' + lunarCls + '">' + mk.lunar.d + (mk.lunar.leap ? 'n' : '') + '</span>' +
        '<span class="cal-dots">' + dots + '</span></button>';
    }
    var calHtml = '<h3>📅 Lịch tháng ' + (m + 1) + '/' + y + '</h3>' +
      '<div class="cal-nav"><button class="btn ghost sm" id="calPrev">‹ Tháng trước</button>' +
      '<button class="btn ghost sm" id="calToday">Hôm nay</button>' +
      '<button class="btn ghost sm" id="calNext">Tháng sau ›</button></div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      '<p class="muted-sm cal-legend"><span class="dot dot-hoang"></span> Ngày hoàng đạo &nbsp; <span class="dot dot-gio"></span> Ngày giỗ &nbsp; <span class="dot dot-ev"></span> Sự kiện &nbsp;·&nbsp; Số nhỏ là ngày âm lịch (số đỏ: mùng 1 / rằm)</p>' +
      '<div id="calDetail" class="card-box"></div>';

    /* --- 3. Văn khấn 3 miền --- */
    var vk = (window.VAN_KHAN || { categories: [], regions: [], texts: {} });
    var vkHtml = '<h3>📜 Văn khấn 3 miền</h3>' +
      '<p class="muted">Văn khấn cổ truyền chép nguyên văn theo sách “Văn khấn cổ truyền Việt Nam”. Bản văn dùng chung cả 3 miền — khác biệt nằm ở cách xưng hô, mâm lễ và phong tục, xem “Lưu ý theo vùng miền” bên dưới mỗi bài. Chỗ “…” là chỗ điền tên, địa chỉ, ngày tháng của nhà mình.</p>' +
      '<div class="vk-cats">' + vk.categories.map(function (c) {
        return '<button type="button" class="btn sm' + (calState.vkCat === c.id ? ' primary' : ' ghost') + '" data-vk-cat="' + c.id + '">' + c.title + '</button>';
      }).join('') + '</div>' +
      '<div id="vkBody"></div>';

    box.innerHTML = '<h2>📅 Lịch &amp; Văn khấn</h2>' +
      '<div class="card-box cal-sec">' + cdHtml + '</div>' +
      '<div class="card-box cal-sec">' + calHtml + '</div>' +
      '<div class="card-box cal-sec" id="goodDayBox"></div>' +
      '<div class="card-box cal-sec">' + vkHtml + '</div>';
    renderGoodDays();

    renderCalDetail();
    renderVkBody();
    $('calPrev').onclick = function () { calState.m--; if (calState.m < 0) { calState.m = 11; calState.y--; } renderCalendar(); };
    $('calNext').onclick = function () { calState.m++; if (calState.m > 11) { calState.m = 0; calState.y++; } renderCalendar(); };
    $('calToday').onclick = function () { calState.y = today.getFullYear(); calState.m = today.getMonth(); calState.sel = Lunar.toISO(today.getDate(), today.getMonth() + 1, today.getFullYear()); renderCalendar(); };
    box.querySelectorAll('[data-cal-day]').forEach(function (b) {
      b.onclick = function () { calState.sel = b.dataset.calDay; renderCalendar(); };
    });
    box.querySelectorAll('[data-vk-cat]').forEach(function (b) {
      b.onclick = function () { calState.vkCat = b.dataset.vkCat; calState.vkVariant = null; renderCalendar(); };
    });
  }

  function renderCalDetail() {
    var el = $('calDetail');
    if (!el) return;
    var p = Lunar.parseISO(calState.sel);
    if (!p) { el.innerHTML = ''; return; }
    var dt = new Date(p.y, p.m - 1, p.d);
    var mk = calDayMarks(dt);
    var wd = CAL_WEEKDAYS[(dt.getDay() + 6) % 7];
    var lunarTxt = (mk.lunar.leap ? 'nhuận ' : '') + mk.lunar.d + '/' + mk.lunar.m + '/' + mk.lunar.y + ' ÂL';
    var rows = '';
    mk.gio.forEach(function (n) { rows += '<div class="event-item"><div><b>🕯️ Giỗ ' + esc(n) + '</b><div class="muted-sm">Giỗ ' + mk.lunar.d + '/' + mk.lunar.m + ' ÂL</div></div></div>'; });
    mk.ev.forEach(function (t) { rows += '<div class="event-item"><div><b>📅 ' + esc(t) + '</b></div></div>'; });
    var ccDay = Lunar.canChiDay(dt), ccMonth = Lunar.canChiMonth(mk.lunar), star = Lunar.dayStar(dt);
    var gioHd = Lunar.gioHoangDao(dt).map(function (g) { return g.chi + ' (' + g.range + ')'; }).join(' · ');
    el.innerHTML = '<h3>' + wd + ', ' + fmtDateD(dt) + '</h3>' +
      '<p>Âm lịch: <b>' + lunarTxt + '</b>' +
      (mk.lunar.d === 1 ? ' · <b>Mùng 1</b>' : '') + (mk.lunar.d === 15 ? ' · <b>Rằm</b>' : '') + '</p>' +
      '<p>Ngày <b>' + ccDay.text + '</b> · Tháng <b>' + ccMonth.text + '</b> · Năm <b>' + Lunar.canChi(mk.lunar.y) + '</b> · Tiết <b>' + Lunar.tietKhi(dt) + '</b></p>' +
      '<p>' + (star.good
        ? '🌟 <b>Ngày hoàng đạo</b> — thần ' + star.star + ' trực'
        : '🌑 <b>Ngày hắc đạo</b> — thần ' + star.star + ' trực') + '</p>' +
      '<p>Giờ hoàng đạo: <b>' + gioHd + '</b></p>' +
      (rows ? '<div class="event-list">' + rows + '</div>' : '<p class="muted">Không có giỗ hay sự kiện nào trong ngày này.</p>');
  }

  /* ================= XEM NGÀY ĐẸP VIỆC HỌ ================= */
  var GOOD_WORKS = [
    { id: 'gioTo', label: '🏛️ Giỗ Tổ / chạp họ', weekend: true },
    { id: 'nhaTho', label: '🔨 Động thổ / sửa nhà thờ họ, sửa mộ', avoidGio: true },
    { id: 'khanhThanh', label: '🎉 Khánh thành nhà thờ họ / nhập trạch', weekend: true, avoidGio: true },
    { id: 'caiTang', label: '⚱️ Cải táng / sang cát', avoidGio: true },
    { id: 'cuoiHoi', label: '💒 Cưới hỏi con cháu', weekend: true, avoidGio: true, avoidMonth7: true },
    { id: 'mungTho', label: '🎂 Mừng thọ', weekend: true }
  ];
  function scoreGoodDay(date, work, birthYear) {
    var star = Lunar.dayStar(date), l = star.lunar, cc = Lunar.canChiDay(date);
    var score = 0, reasons = [];
    if (star.good) { score += 3; reasons.push('Ngày hoàng đạo (' + star.star + ')'); }
    else { score -= 2; reasons.push('Ngày hắc đạo (' + star.star + ')'); }
    if (birthYear) {
      var ageChi = Lunar.chiIdxOfYear(birthYear);
      if ((cc.chiIdx - ageChi + 12) % 12 === 6) { score -= 4; reasons.push('Xung tuổi ' + Lunar.chiOfYear(birthYear) + ' (ngày ' + cc.chi + ')'); }
      else if (cc.chiIdx === ageChi) { score += 1; reasons.push('Ngày cùng chi tuổi ' + cc.chi); }
    }
    if ([5, 14, 23].indexOf(l.d) >= 0) { score -= 1; reasons.push('Ngày ' + l.d + ' ÂL (dân gian kiêng việc lớn)'); }
    if (work.avoidMonth7 && l.m === 7) { score -= 2; reasons.push('Tháng 7 ÂL (dân gian kiêng cưới hỏi)'); }
    var dow = date.getDay();
    if (work.weekend && (dow === 0 || dow === 6)) { score += 1; reasons.push('Cuối tuần, con cháu dễ tụ họp'); }
    var mk = calDayMarks(date);
    if (work.avoidGio && mk.gio.length) { score -= 2; reasons.push('Trùng ngày giỗ: ' + mk.gio.join(', ')); }
    if (l.d === 1 || l.d === 15) { score += 1; reasons.push(l.d === 1 ? 'Mùng 1 ÂL' : 'Rằm ÂL'); }
    return { date: date, lunar: l, cc: cc, star: star, score: score, reasons: reasons };
  }
  function renderGoodDays() {
    var el = $('goodDayBox');
    if (!el) return;
    var today = new Date();
    if (!calState.goodMonth) calState.goodMonth = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0');
    var work = GOOD_WORKS.filter(function (w) { return w.id === calState.goodWork; })[0] || GOOD_WORKS[0];
    /* gợi ý năm sinh trưởng họ: người sống lớn tuổi nhất đời thấp nhất có năm sinh */
    var suggestYear = '';
    var alive = db.members.filter(function (m) { return m.alive && m.dob; })
      .sort(function (a, b) { return (gen[a.id] || 99) - (gen[b.id] || 99) || a.dob.localeCompare(b.dob); });
    if (alive.length) suggestYear = alive[0].dob.slice(0, 4);
    var birthYear = parseInt(calState.goodBirthYear || suggestYear, 10) || null;

    var parts = calState.goodMonth.split('-'), gy = +parts[0], gm = +parts[1];
    var daysInMonth = new Date(gy, gm, 0).getDate(), scored = [];
    for (var d = 1; d <= daysInMonth; d++) {
      var dt = new Date(gy, gm - 1, d);
      if (dt < new Date(today.getFullYear(), today.getMonth(), today.getDate())) continue;
      scored.push(scoreGoodDay(dt, work, birthYear));
    }
    scored.sort(function (a, b) { return b.score - a.score || a.date - b.date; });
    var top = scored.slice(0, 6);
    el.innerHTML = '<h3>🌟 Xem ngày đẹp việc họ</h3>' +
      '<p class="muted">Chọn việc của họ và tháng dự kiến, app gợi ý ngày đẹp theo lịch vạn niên (hoàng đạo, xung tuổi, ngày kiêng) kèm giờ hoàng đạo. Mang tính tham khảo văn hóa.</p>' +
      '<div class="row-flex" style="flex-wrap:wrap;gap:8px">' +
      '<label>Việc <select id="goodWork">' + GOOD_WORKS.map(function (w) {
        return '<option value="' + w.id + '"' + (w.id === work.id ? ' selected' : '') + '>' + w.label + '</option>';
      }).join('') + '</select></label>' +
      '<label>Tháng <input type="month" id="goodMonth" value="' + calState.goodMonth + '"></label>' +
      '<label>Năm sinh trưởng họ <input type="number" id="goodBirthYear" value="' + (calState.goodBirthYear || suggestYear) + '" placeholder="VD 1960" style="width:100px"></label>' +
      (birthYear ? '<span class="muted-sm">Tuổi ' + Lunar.canChi(birthYear) + '</span>' : '') +
      '</div>' +
      (top.length ? '<div class="cd-grid" style="margin-top:12px">' + top.map(function (s, i) {
        var gio = Lunar.gioHoangDao(s.date).slice(0, 3).map(function (g) { return g.chi + ' ' + g.range; }).join(' · ');
        return '<div class="cd-card"><div class="cd-kind">' + (i === 0 ? '🥇 Đẹp nhất' : '🌟 Ngày đẹp') + ' · điểm ' + s.score + '</div>' +
          '<div class="cd-name">' + fmtDateD(s.date) + '</div>' +
          '<div class="muted-sm">' + s.lunar.d + '/' + s.lunar.m + ' ÂL · ngày ' + s.cc.text + '</div>' +
          '<div class="muted-sm">' + s.reasons.map(esc).join(' · ') + '</div>' +
          '<div class="muted-sm">Giờ đẹp: ' + gio + '…</div></div>';
      }).join('') + '</div>' : '<p class="muted">Tháng này đã qua, chọn tháng khác nhé.</p>');
    $('goodWork').onchange = function () { calState.goodWork = this.value; renderGoodDays(); };
    $('goodMonth').onchange = function () { calState.goodMonth = this.value; renderGoodDays(); };
    $('goodBirthYear').onchange = function () { calState.goodBirthYear = this.value; renderGoodDays(); };
  }

  /* Tự điền sớ: thay chỗ trống bằng dữ liệu dòng họ */
  function fillVanKhan(body) {
    if (!calState.vkFill) return body;
    var ci = db.clanInfo || {};
    var chu = db.members.filter(function (m) { return m.id === calState.vkChu; })[0];
    if (!chu) {
      var alive = db.members.filter(function (m) { return m.alive; })
        .sort(function (a, b) { return (gen[a.id] || 99) - (gen[b.id] || 99) || String(a.dob || '9999').localeCompare(String(b.dob || '9999')); });
      chu = alive[0];
    }
    var nguoi = db.members.filter(function (m) { return m.id === calState.vkNguoi; })[0];
    var today = new Date();
    var l = Lunar.solarToLunar(today.getDate(), today.getMonth() + 1, today.getFullYear());
    var ngayAm = 'ngày ' + l.d + ' tháng ' + l.m + ' năm ' + Lunar.canChi(l.y);
    var ngayMatAm = '…';
    if (nguoi && nguoi.dod) {
      var dl = Lunar.solarToLunarISO(nguoi.dod);
      if (dl) ngayMatAm = 'ngày ' + dl.d + ' tháng ' + dl.m + ' năm ' + Lunar.canChi(dl.y);
    }
    var roots = db.members.filter(function (m) { return (gen[m.id] || 99) === 1 && !m.fatherId && !m.motherId; });
    var thuyTo = ci.ancestor || (roots.length ? roots.slice(0, 2).map(function (r) { return r.name; }).join(' và ') : '…');
    var map = {
      '{tenChu}': chu ? chu.name : '…',
      '{diaChi}': ci.church || ci.address || (chu && chu.address) || '…',
      '{dongHo}': db.clanName || '…',
      '{nguoiGio}': nguoi ? nguoi.name : '…',
      '{ngayAm}': ngayAm,
      '{ngayMatAm}': ngayMatAm,
      '{thuyTo}': thuyTo
    };
    var out = body;
    Object.keys(map).forEach(function (k) { out = out.split(k).join(map[k]); });
    /* bài cũ dùng … / [...]: điền các mẫu nhận diện được */
    out = out.replace(/\[Họ và tên[^\]]*\]/g, map['{tenChu}'])
      .replace(/\[Địa chỉ[^\]]*\]/g, map['{diaChi}'])
      .replace(/\[Họ của gia chủ\]/g, map['{dongHo}'])
      .replace(/họ …/g, 'họ ' + map['{dongHo}'])
      .replace(/Tín chủ \(chúng\) con là: …/g, 'Tín chủ (chúng) con là: ' + map['{tenChu}'])
      .replace(/Tín chủ con là …/g, 'Tín chủ con là ' + map['{tenChu}'])
      .replace(/Ngụ tại: …/g, 'Ngụ tại: ' + map['{diaChi}'])
      .replace(/Ngụ tại …/g, 'Ngụ tại ' + map['{diaChi}'])
      .replace(/Hôm nay là ngày … tháng … năm …/g, 'Hôm nay là ' + ngayAm)
      .replace(/Chính ngày giỗ của: …/g, 'Chính ngày giỗ của: ' + map['{nguoiGio}'])
      .replace(/Thành khẩn kính mời: …/g, 'Thành khẩn kính mời: ' + map['{nguoiGio}']);
    return out;
  }

  function renderVkBody() {
    var el = $('vkBody');
    if (!el) return;
    var vk = (window.VAN_KHAN || { categories: [], regions: [], texts: {} });
    var cat = (vk.categories || []).filter(function (c) { return c.id === calState.vkCat; })[0];
    var entry = vk.texts && vk.texts[calState.vkCat];
    if (!cat || !entry) { el.innerHTML = ''; return; }
    var variants = entry.variants || [];
    if (!calState.vkVariant || !variants.some(function (v) { return v.id === calState.vkVariant; })) {
      calState.vkVariant = variants.length ? variants[0].id : null;
    }
    var t = variants.filter(function (v) { return v.id === calState.vkVariant; })[0];
    var html = '';
    if (entry.note) html += '<p class="muted-sm">' + esc(entry.note) + '</p>';
    if (variants.length > 1) {
      html += '<div class="vk-regions">' + variants.map(function (v) {
        return '<button type="button" class="btn sm' + (calState.vkVariant === v.id ? ' primary' : ' ghost') + '" data-vk-variant="' + v.id + '">' + v.label + '</button>';
      }).join('') + '</div>';
    }
    if (!t) {
      html += '<div class="empty-state"><div class="empty-icon">📜</div><p>Nội dung văn khấn này đang được biên soạn từ các nguồn truyền thống.</p></div>';
    } else {
      var aliveOpts = db.members.filter(function (m) { return m.alive; })
        .sort(function (a, b) { return (gen[a.id] || 99) - (gen[b.id] || 99); })
        .map(function (m) { return '<option value="' + m.id + '"' + (m.id === calState.vkChu ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('');
      var deadOpts = '<option value="">— Chọn người —</option>' + db.members.filter(function (m) { return !m.alive; })
        .map(function (m) { return '<option value="' + m.id + '"' + (m.id === calState.vkNguoi ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('');
      html += '<div class="vk-fill card-box" style="margin:10px 0">' +
        '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="vkFill"' + (calState.vkFill ? ' checked' : '') + '> <b>✍️ Tự điền sớ từ dữ liệu dòng họ</b></label>' +
        '<div class="row-flex" style="flex-wrap:wrap;gap:8px;margin-top:8px">' +
        '<label>Chủ lễ <select id="vkChu">' + aliveOpts + '</select></label>' +
        '<label>Người được giỗ / nhân vật lễ <select id="vkNguoi">' + deadOpts + '</select></label>' +
        '</div><p class="muted-sm">Tên dòng họ, địa chỉ nhà thờ họ, thủy tổ, ngày âm hôm nay tự lấy từ gia phả. Chỗ còn “…” là thông tin chưa có trong hồ sơ.</p></div>';
      var filledBody = fillVanKhan(t.body);
      html += '<h4>' + esc(t.title) + '</h4>' +
        '<div class="vk-text" id="vkText">' + esc(filledBody) + '</div>' +
        '<div class="row-flex" style="margin-top:10px;flex-wrap:wrap;gap:8px"><button class="btn primary sm" id="vkCopy">📋 Sao chép toàn văn</button>' +
        '<button class="btn ghost sm" id="vkBig">🔠 Chữ to tự cuộn khi khấn</button>' +
        '<button class="btn ghost sm" id="vkPrint">🖨️ In A4</button></div>';
      if (entry.extra) html += '<p class="muted-sm" style="margin-top:10px">' + esc(entry.extra) + '</p>';
    }
    /* Lưu ý theo vùng miền: bản văn dùng chung, khác biệt ở phong tục */
    var rn = vk.regionNotes || {};
    html += '<div class="vk-region-box"><h4>📍 Lưu ý theo vùng miền</h4>' +
      '<p class="muted-sm">Bản văn khấn cổ truyền dùng chung cả 3 miền; khác biệt nằm ở cách xưng hô, mâm lễ và phong tục thờ cúng.</p>' +
      '<div class="vk-regions">' + (vk.regions || []).map(function (r) {
        return '<button type="button" class="btn sm' + (calState.vkRegion === r.id ? ' primary' : ' ghost') + '" data-vk-region="' + r.id + '">' + r.label + '</button>';
      }).join('') + '</div>' +
      '<p>' + esc(rn[calState.vkRegion] || '') + '</p></div>';
    el.innerHTML = html;
    el.querySelectorAll('[data-vk-variant]').forEach(function (b) {
      b.onclick = function () { calState.vkVariant = b.dataset.vkVariant; renderVkBody(); };
    });
    el.querySelectorAll('[data-vk-region]').forEach(function (b) {
      b.onclick = function () { calState.vkRegion = b.dataset.vkRegion; renderVkBody(); };
    });
    var vf = $('vkFill');
    if (vf) vf.onchange = function () { calState.vkFill = vf.checked; renderVkBody(); };
    var vc = $('vkChu');
    if (vc) vc.onchange = function () { calState.vkChu = vc.value; renderVkBody(); };
    var vn = $('vkNguoi');
    if (vn) vn.onchange = function () { calState.vkNguoi = vn.value; renderVkBody(); };
    var vb = $('vkBig');
    if (vb && t) vb.onclick = function () { openVkBig(t.title, fillVanKhan(t.body)); };
    var vp = $('vkPrint');
    if (vp && t) vp.onclick = function () { printVanKhan(t.title, fillVanKhan(t.body)); };
    var cp = $('vkCopy');
    if (cp && t) cp.onclick = function () {
      var txt = t.title + '\n\n' + fillVanKhan(t.body);
      function done() { toast('Đã sao chép văn khấn 📋'); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done, function () { toast('Không sao chép được — hãy bôi đen văn bản để copy tay'); });
      } else { toast('Trình duyệt không hỗ trợ sao chép nhanh — hãy bôi đen văn bản để copy tay'); }
    };
  }
  /* Chữ to tự cuộn khi đứng khấn + in A4 */
  function openVkBig(title, body) {
    var ov = document.createElement('div');
    ov.className = 'vk-big-ov';
    ov.innerHTML = '<div class="vk-big-head"><b>' + esc(title) + '</b>' +
      '<span><button class="btn ghost sm" id="vkBigPause">⏸️ Dừng cuộn</button> ' +
      '<button class="btn primary sm" id="vkBigClose">✕ Đóng</button></span></div>' +
      '<div class="vk-big-body" id="vkBigBody">' + esc(body) + '</div>';
    document.body.appendChild(ov);
    var scroller = ov.querySelector('#vkBigBody'), timer = null, paused = false;
    function start() {
      timer = setInterval(function () {
        if (paused) return;
        scroller.scrollTop += 1;
        if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) clearInterval(timer);
      }, 60);
    }
    start();
    ov.querySelector('#vkBigPause').onclick = function () {
      paused = !paused;
      this.textContent = paused ? '▶️ Cuộn tiếp' : '⏸️ Dừng cuộn';
    };
    ov.querySelector('#vkBigClose').onclick = function () { clearInterval(timer); ov.remove(); };
  }
  function printVanKhan(title, body) {
    var w = window.open('', '_blank');
    if (!w) { toast('Trình duyệt chặn cửa sổ in — hãy cho phép popup rồi thử lại'); return; }
    w.document.write('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      '<style>@page{size:A4;margin:2cm}body{font-family:"Times New Roman",serif;font-size:15pt;line-height:1.7;color:#000}' +
      'h1{text-align:center;font-size:19pt;text-transform:uppercase}.body{white-space:pre-wrap;text-align:justify}</style></head>' +
      '<body><h1>' + esc(title) + '</h1><div class="body">' + esc(body) + '</div>' +
      '<script>window.onload=function(){window.print()}<\/script></body></html>');
    w.document.close();
  }

  $('btnAddEvent').onclick = function () { openEventModal(); };

  function openEventModal(editId) {
    var e = editId ? db.events.filter(function (x) { return x.id === editId; })[0] : null;
    $('eventModalTitle').textContent = e ? 'Sửa sự kiện' : 'Thêm sự kiện';
    $('e_id').value = e ? e.id : '';
    $('e_title').value = e ? e.title : '';
    $('e_lunar').value = e ? (e.lunar ? '1' : '0') : '1';
    $('e_day').value = e ? e.day : 1;
    $('e_month').value = e ? e.month : 1;
    $('e_note').value = e ? (e.note || '') : '';
    $('eventModal').classList.remove('hidden');
  }

  $('eventForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = $('e_id').value || null;
    var data = {
      title: $('e_title').value.trim(), lunar: $('e_lunar').value === '1',
      day: Math.max(1, Math.min(30, +$('e_day').value || 1)),
      month: Math.max(1, Math.min(12, +$('e_month').value || 1)),
      note: $('e_note').value.trim()
    };
    if (!data.title) { toast('Vui lòng nhập tên sự kiện'); return; }
    if (id) S.updateEvent(db, id, data); else S.addEvent(db, data);
    persist(); closeModals(); renderEvents();
    toast('Đã lưu sự kiện ✅');
  });

  /* ================= SAO LƯU ================= */
  function renderBackup() {
    $('clanNameInput').value = db.clanName || '';
    var kb = (S.storageSize() / 1024).toFixed(1);
    $('storageInfo').textContent = 'đang dùng ~' + kb + ' KB cho ' + db.members.length + ' thành viên';
    renderHistory();
    renderAudit();
  }
  var AUDIT_ICON = { add: '➕', edit: '✏️', delete: '🗑️', merge: '🧩', propose: '📥', approve: '✅', reject: '❌', confirm: '🏷️' };
  function renderAudit() {
    var box = $('auditList');
    if (!box) return;
    var arr = (db.audit || []).slice().reverse().slice(0, 100);
    if (!arr.length) { box.innerHTML = '<p class="muted">Chưa có thay đổi nào được ghi lại.</p>'; return; }
    box.innerHTML = arr.map(function (e) {
      var when = new Date(e.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      return '<div class="event-item audit-item"><div>' + (AUDIT_ICON[e.action] || '•') + ' <b>' + esc(e.name) + '</b>' +
        '<div class="muted-sm">' + esc(e.detail || '') + (e.branch ? ' · ' + esc(e.branch) : '') + '</div>' +
        '<div class="muted-sm">👤 ' + esc(e.by) + ' · ' + when + '</div></div></div>';
    }).join('');
  }
  $('btnSaveClan').onclick = function () {
    db.clanName = $('clanNameInput').value.trim() || 'Dòng họ';
    persist(); $('clanNameLabel').textContent = db.clanName;
    toast('Đã lưu tên dòng họ ✅');
  };
  $('btnExport').onclick = function () {
    var blob = new Blob([S.exportJSON(db)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'gia-pha-sao-luu-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    toast('Đã tải tệp sao lưu ⬇');
  };
  $('importFile').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var newDb = S.importJSON(rd.result);
        if (confirm('Khôi phục ' + newDb.members.length + ' thành viên từ tệp sao lưu?\nDữ liệu hiện tại (' + db.members.length + ' thành viên) sẽ bị THAY THẾ.')) {
          db = newDb; persist();
          ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
          toast('Khôi phục thành công ✅'); switchTab('dashboard');
        }
      } catch (err) { toast('❌ ' + err.message); }
    };
    rd.readAsText(f);
    this.value = '';
  });
  $('btnLoadSample').onclick = function () {
    if (confirm('Tải dữ liệu mẫu? Dữ liệu hiện tại sẽ bị thay thế.')) {
      db = window.Sample.build(); persist();
      ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
      toast('Đã tải dữ liệu mẫu 🌱'); switchTab('dashboard');
    }
  };
  /* OCR beta: đọc chữ từ ảnh sổ giấy */
  function loadTesseract(cb) {
    if (window.Tesseract) return cb();
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = cb;
    s.onerror = function () { toast('❌ Không tải được thư viện OCR (cần mạng)'); };
    document.head.appendChild(s);
  }
  $('ocrFile').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    /* Classic: 20 trang/tháng; Gold+ không giới hạn */
    if (myPlan() === 'classic') {
      var mk = 'giapha_ocr_' + new Date().toISOString().slice(0, 7);
      var used = 0;
      try { used = +localStorage.getItem(mk) || 0; } catch (e) {}
      if (used >= 20) {
        toast('Hết 20 trang OCR miễn phí tháng này');
        openUpgrade('OCR không giới hạn', 'gold');
        this.value = '';
        return;
      }
      try { localStorage.setItem(mk, String(used + 1)); } catch (e) {}
    }
    var st = $('ocrStatus'), ta = $('ocrResult');
    st.textContent = 'Đang tải thư viện OCR…'; ta.style.display = 'none'; ta.value = '';
    loadTesseract(function () {
      st.textContent = '🔍 Đang nhận diện chữ (có thể mất 30–60 giây)…';
      Tesseract.recognize(f, 'vie').then(function (res) {
        var t = (res.data && res.data.text || '').trim();
        st.textContent = t ? '✅ Xong! Đối chiếu và copy sang khi nhập liệu nhé.' : '😌 Không đọc được chữ trong ảnh này.';
        ta.style.display = ''; ta.value = t;
      }).catch(function () { st.textContent = '❌ Lỗi khi nhận diện. Thử ảnh khác rõ hơn.'; });
    });
    this.value = '';
  });
  /* File in khổ lớn (Platinum): phả đồ PNG độ phân giải cao, tự mang ra tiệm in */
  $('btnPrintFile').onclick = function () {
    if (!needPlan('platinum', 'Tải file in khổ lớn')) return;
    if (!db.members.length) { toast('Chưa có dữ liệu để xuất file in'); return; }
    TreeView.exportPNG('pha-do-in-' + new Date().toISOString().slice(0, 10) + '.png', 4);
    toast('Đang xuất file in nét cao… 🖨️');
  };
  /* Phả đồ khổ lớn 120×240cm treo nhà thờ họ */
  $('btnPrint120').onclick = function () {
    if (!needPlan('platinum', 'In phả đồ 120×240cm')) return;
    if (!db.members.length) { toast('Chưa có dữ liệu để xuất phả đồ'); return; }
    toast('Đang dựng phả đồ 120×240cm… 🏛️ (mất ít giây)');
    // đảm bảo cây đã vẽ với dữ liệu hiện tại trước khi xuất
    TreeView.render(db, gen, {});
    setTimeout(function () {
      TreeView.exportPrint120x240('pha-do-120x240-' + new Date().toISOString().slice(0, 10) + '.png', function (ok, info) {
        if (ok) toast('✅ Đã tải phả đồ 120×240cm (' + info.w + '×' + info.h + 'px, ' + info.dpi + 'dpi) — mang ra tiệm in là treo được');
        else toast('❌ Máy không dựng được file khổ lớn. Thử trên máy tính hoặc thu gọn bớt nhánh rồi xuất lại.');
      });
    }, 60);
  };
  /* GEDCOM nhập/xuất */
  $('btnGedExport').onclick = function () {
    if (!needPlan('gold', 'Xuất GEDCOM')) return;
    if (!window.Gedcom) { toast('Chưa tải được module GEDCOM'); return; }
    var blob = new Blob([Gedcom.export(db)], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'gia-pha-' + new Date().toISOString().slice(0, 10) + '.ged';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    toast('Đã xuất GEDCOM 🧬 (' + db.members.length + ' người)');
  };
  $('importGed').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var parsed = Gedcom.parse(rd.result);
        if (!parsed.length) { toast('❌ Không đọc được dữ liệu GEDCOM'); return; }
        if (!confirm('Nhập ' + parsed.length + ' người từ tệp GEDCOM?\nDữ liệu sẽ được THÊM vào cây hiện tại (' + db.members.length + ' người).')) return;
        var created = parsed.map(function (pm) {
          return S.addMember(db, { name: pm.name, gender: pm.gender, alive: pm.alive, dob: pm.dob, dod: pm.dod, nickname: pm.nickname, job: pm.job, note: pm.note });
        });
        var byKey = {};
        parsed.forEach(function (pm, i) { byKey[pm._key] = created[i]; });
        parsed.forEach(function (pm, i) {
          var cm = created[i];
          if (pm._fatherKey && byKey[pm._fatherKey]) cm.fatherId = byKey[pm._fatherKey].id;
          if (pm._motherKey && byKey[pm._motherKey]) cm.motherId = byKey[pm._motherKey].id;
        });
        parsed.forEach(function (pm, i) {
          var cm = created[i];
          (pm._spouseKeys || []).forEach(function (sk) {
            if (byKey[sk]) S.linkSpouses(db, cm.id, byKey[sk].id);
          });
        });
        persist();
        ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
        toast('Đã nhập ' + parsed.length + ' người từ GEDCOM ✅'); switchTab('members');
      } catch (err) { toast('❌ ' + err.message); }
    };
    rd.readAsText(f);
    this.value = '';
  });
  /* ================= NHẬP TỪ PDF ================= */
  var pdfPeople = [];
  function normNameKey(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
  }
  $('importPdf').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    this.value = '';
    var st = $('pdfImportStatus');
    st.textContent = '⏳ Đang tải bộ đọc PDF…';
    PdfImport.loadPdfJs(function () {
      st.textContent = '⏳ Đang đọc ' + f.name + '…';
      PdfImport.extractLines(f).then(function (res) {
        if (res.totalChars < 30) {
          st.textContent = '';
          toast('📷 PDF này là bản scan ảnh, chưa có chữ để đọc. Hãy dùng mục OCR ở dưới hoặc gửi file để hỗ trợ thêm.');
          return;
        }
        pdfPeople = PdfImport.parseLines(res.lines);
        st.textContent = '';
        if (!pdfPeople.length) { toast('❌ Không tìm thấy danh sách thành viên trong PDF này'); return; }
        openPdfPreview(f.name, res.pages);
      }).catch(function (err) {
        st.textContent = '';
        toast('❌ Không đọc được PDF: ' + (err && err.message || err));
      });
    }, function () { st.textContent = ''; toast('❌ Không tải được bộ đọc PDF (cần mạng)'); });
  });

  function openPdfPreview(fileName, pages) {
    var old = document.getElementById('pdfModal'); if (old) old.remove();
    var rows = pdfPeople.map(function (p, i) {
      var dup = S.dupCandidates(db, { name: p.name, dob: p.dobYear ? p.dobYear + '-01-01' : null });
      return '<tr data-i="' + i + '">' +
        '<td><input type="checkbox" class="pf-use" checked></td>' +
        '<td><input class="pf-name" value="' + esc(p.name) + '" style="min-width:150px">' +
        (dup.length ? '<div class="muted-sm" style="color:#a63a2b">⚠️ Có thể trùng: ' + esc(dup[0].member.name) + ' (' + dup[0].score + '%)</div>' : '') +
        '<div class="muted-sm">' + esc(p.raw.slice(0, 90)) + '</div></td>' +
        '<td><select class="pf-gender"><option value="male"' + (p.gender === 'male' ? ' selected' : '') + '>Nam</option>' +
        '<option value="female"' + (p.gender === 'female' ? ' selected' : '') + '>Nữ</option></select></td>' +
        '<td><input class="pf-dob" value="' + esc(p.dobYear) + '" placeholder="Năm sinh" style="width:76px"></td>' +
        '<td><input class="pf-dod" value="' + esc(p.dodYear) + '" placeholder="Năm mất" style="width:76px"></td>' +
        '<td>' + (p.gen ? 'Đời ' + p.gen : '—') + '</td>' +
        '<td><input class="pf-father" value="' + esc(p.fatherName || '') + '" placeholder="Tên cha" style="min-width:120px">' +
        '<input class="pf-mother" value="' + esc(p.motherName || '') + '" placeholder="Tên mẹ" style="min-width:120px">' +
        '<input class="pf-spouse" value="' + esc(p.spouseName || '') + '" placeholder="Vợ/Chồng" style="min-width:120px"></td></tr>';
    }).join('');
    var ov = document.createElement('div');
    ov.className = 'modal'; ov.id = 'pdfModal';
    ov.innerHTML = '<div class="modal-box large">' +
      '<div class="modal-head"><h3>📄 Xem trước nhập PDF</h3><button class="btn ghost sm" id="pdfClose">✕</button></div>' +
      '<p class="muted">Đọc được <b>' + pdfPeople.length + ' người</b> từ ' + esc(fileName) + ' (' + pages + ' trang). ' +
      'Chỉnh sửa trực tiếp từng dòng, bỏ tick người không muốn nhập, rồi bấm Nhập vào cây. Nhập xong vẫn sửa được như thành viên thường.</p>' +
      '<div style="overflow:auto;max-height:55vh"><table class="pf-table"><thead><tr>' +
      '<th></th><th>Họ tên</th><th>Giới tính</th><th>Sinh</th><th>Mất</th><th>Đời</th><th>Cha / Mẹ / Vợ-Chồng</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="modal-foot"><button class="btn ghost" id="pdfCancel">Hủy</button>' +
      '<button class="btn primary" id="pdfDoImport">📥 Nhập vào cây</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#pdfClose').onclick = ov.querySelector('#pdfCancel').onclick = function () { ov.remove(); };
    ov.querySelector('#pdfDoImport').onclick = function () { doPdfImport(ov); };
  }

  function doPdfImport(ov) {
    var picked = [];
    ov.querySelectorAll('tbody tr').forEach(function (tr) {
      if (!tr.querySelector('.pf-use').checked) return;
      var name = tr.querySelector('.pf-name').value.trim();
      if (!name) return;
      picked.push({
        name: name,
        gender: tr.querySelector('.pf-gender').value,
        dobYear: tr.querySelector('.pf-dob').value.trim(),
        dodYear: tr.querySelector('.pf-dod').value.trim(),
        fatherName: tr.querySelector('.pf-father').value.trim(),
        motherName: tr.querySelector('.pf-mother').value.trim(),
        spouseName: tr.querySelector('.pf-spouse').value.trim()
      });
    });
    if (!picked.length) { toast('Chưa chọn người nào để nhập'); return; }
    var created = picked.map(function (p) {
      return S.addMember(db, {
        name: p.name, gender: p.gender,
        alive: !p.dodYear,
        dob: /^\d{4}$/.test(p.dobYear) ? p.dobYear + '-01-01' : null,
        dod: /^\d{4}$/.test(p.dodYear) ? p.dodYear + '-01-01' : null,
        note: 'Nhập từ PDF'
      });
    });
    /* nối quan hệ theo tên: ưu tiên người vừa nhập, rồi tới người đã có trong cây */
    function findByName(name, selfId) {
      var key = normNameKey(name);
      if (!key) return null;
      var hit = created.filter(function (m) { return m.id !== selfId && normNameKey(m.name) === key; })[0];
      if (hit) return hit;
      return db.members.filter(function (m) { return m.id !== selfId && normNameKey(m.name) === key; })[0] || null;
    }
    var linked = 0;
    picked.forEach(function (p, i) {
      var cm = created[i], fa = findByName(p.fatherName, cm.id), mo = findByName(p.motherName, cm.id), sp = findByName(p.spouseName, cm.id);
      if (fa) { cm.fatherId = fa.id; linked++; }
      if (mo) { cm.motherId = mo.id; linked++; }
      if (sp) { S.linkSpouses(db, cm.id, sp.id); linked++; }
    });
    auditLog('add', 'Nhập PDF', 'Nhập ' + created.length + ' người từ PDF, nối ' + linked + ' quan hệ');
    persist();
    ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
    ov.remove();
    toast('Đã nhập ' + created.length + ' người từ PDF ✅ (nối ' + linked + ' quan hệ) — sửa thêm trong tab Thành viên');
    switchTab('members');
  }

  $('btnWipe').onclick = function () {
    if (confirm('XÓA TOÀN BỘ dữ liệu gia phả trên máy này?\nHãy chắc chắn bạn đã sao lưu!')) {
      if (confirm('Xác nhận lần cuối: xóa hết ' + db.members.length + ' thành viên?')) {
        db = S.load(); db.members = []; db.events = []; persist();
        ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
        toast('Đã xóa toàn bộ dữ liệu'); switchTab('dashboard');
      }
    }
  };

  /* ================= 1. MÁY TÍNH XƯNG HÔ ================= */
  function kinOptions(selId) {
    var sel = $(selId);
    sel.innerHTML = db.members.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'vi'); })
      .map(function (m) { return '<option value="' + m.id + '">' + esc(m.name) + ' (Đời ' + (gen[m.id] || '?') + ')</option>'; }).join('');
  }
  function renderKinship() { kinOptions('kinA'); kinOptions('kinB'); $('kinResult').innerHTML = ''; }
  $('kinSwap').onclick = function () {
    var a = $('kinA').value; $('kinA').value = $('kinB').value; $('kinB').value = a;
    if ($('kinResult').innerHTML) $('kinCalc').click();
  };
  $('kinCalc').onclick = function () {
    var aId = $('kinA').value, bId = $('kinB').value;
    var box = $('kinResult');
    if (!aId || !bId) { box.innerHTML = '<p class="muted">Chưa có thành viên.</p>'; return; }
    if (aId === bId) { box.innerHTML = '<p class="muted">Hai người trùng nhau — hãy chọn hai người khác nhau.</p>'; return; }
    var a = S.byId(db, aId), b = S.byId(db, bId);
    var pAB = Kinship.findPath(db, aId, bId);
    var html = '';
    if (!pAB) {
      html = '<p>⚠️ <b>' + esc(a.name) + '</b> và <b>' + esc(b.name) + '</b> chưa có đường liên kết quan hệ trong dữ liệu hiện tại.</p>';
    } else {
      var pBA = Kinship.findPath(db, bId, aId) || [];
      var tAB = Kinship.termFor(db, aId, pAB);
      var tBA = Kinship.termFor(db, bId, pBA);
      var descAB = Kinship.describePath(pAB);
      html = '<div class="kin-line">👤 <b>' + esc(a.name) + '</b> gọi <b>' + esc(b.name) + '</b> là: <b class="kin-term">' +
        (tAB ? esc(tAB) : 'họ hàng (' + esc(descAB) + ')') + '</b></div>';
      html += '<div class="kin-line">👤 <b>' + esc(b.name) + '</b> gọi <b>' + esc(a.name) + '</b> là: <b class="kin-term">' +
        (tBA ? esc(tBA) : 'họ hàng (' + esc(Kinship.describePath(pBA)) + ')') + '</b></div>';
      html += '<p class="muted-sm">Mối quan hệ: ' + esc(a.name) + ' là <i>' + esc(descAB) + '</i> của ' + esc(b.name) +
        ' · khoảng cách ' + pAB.length + ' bước</p>';
    }
    var ca = Kinship.commonAncestor(db, aId, bId);
    if (ca && ca.person) {
      html += '<div class="kin-line">🌳 Tổ tiên chung gần nhất: <b>' + esc(ca.person.name) + '</b> ' +
        '<span class="muted-sm">(' + esc(a.name) + ' ' + Kinship.relationLabel(ca.distA) + (ca.distA ? ' · ' + ca.distA + ' đời' : '') +
        ' · ' + esc(b.name) + ' ' + Kinship.relationLabel(ca.distB) + (ca.distB ? ' · ' + ca.distB + ' đời' : '') + ')</span></div>';
    } else if (pAB) {
      html += '<p class="muted-sm">Không tìm thấy tổ tiên chung (liên kết qua hôn nhân).</p>';
    }
    box.innerHTML = html;
  };

  /* ================= 2. XUẤT LỊCH .ICS ================= */
  function icsEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function icsDate(d) { return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  $('btnExportICS').onclick = function () {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GiaPha//VN', 'CALSCALE:GREGORIAN'];
    var stamp = icsDate(new Date()) + 'T000000Z';
    var n = 0;
    function addEv(date, summary, desc) {
      n++;
      L.push('BEGIN:VEVENT', 'UID:giapha-' + n + '-' + icsDate(date) + '@local', 'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + icsDate(date), 'SUMMARY:' + icsEsc(summary),
        'DESCRIPTION:' + icsEsc(desc || ''), 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY',
        'DESCRIPTION:' + icsEsc(summary), 'END:VALARM', 'END:VEVENT');
    }
    var today = new Date(), YEARS = 5;
    function eachLunarAnniv(lm, ld, cb) {
      var from = new Date(today), guard = 0;
      while (guard++ < YEARS + 2) {
        var nx = Lunar.nextLunarAnniversary(lm, ld, from);
        if (!nx) break;
        if (nx.date.getFullYear() - today.getFullYear() > YEARS) break;
        cb(nx.date);
        from = new Date(nx.date); from.setDate(from.getDate() + 1);
      }
    }
    S.deathAnniversaries(db).forEach(function (g) {
      eachLunarAnniv(g.lunarM, g.lunarD, function (d) {
        addEv(d, '🕯️ Giỗ ' + g.name, 'Giỗ ngày ' + g.lunarD + '/' + g.lunarM + ' âm lịch · ' + (db.clanName || ''));
      });
    });
    var ci = db.clanInfo || {};
    if (ci.gioToDay && ci.gioToMonth) {
      eachLunarAnniv(+ci.gioToMonth, +ci.gioToDay, function (d) {
        addEv(d, '🕯️ Giỗ Tổ ' + (db.clanName || 'dòng họ'), 'Ngày giỗ Tổ hằng năm');
      });
    }
    db.events.forEach(function (e) {
      if (e.lunar) {
        eachLunarAnniv(e.month, e.day, function (d) { addEv(d, '📅 ' + e.title, e.note || ''); });
      } else {
        for (var y = today.getFullYear(); y <= today.getFullYear() + YEARS; y++) {
          var d = new Date(y, e.month - 1, e.day);
          if (d >= new Date(today.getFullYear(), today.getMonth(), today.getDate())) addEv(d, '📅 ' + e.title, e.note || '');
        }
      }
    });
    if (!n) { toast('Chưa có ngày giỗ/sự kiện nào để xuất'); return; }
    var blob = new Blob([L.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'lich-gio-' + new Date().toISOString().slice(0, 10) + '.ics';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    toast('Đã xuất ' + n + ' nhắc lịch (.ics) 📥');
  };

  /* ================= 3. THÔNG BÁO NHẮC GIỖ ================= */
  $('btnNotify').onclick = function () {
    if (!('Notification' in window)) { toast('Trình duyệt này không hỗ trợ thông báo'); return; }
    Notification.requestPermission().then(function (p) {
      if (p === 'granted') {
        try { localStorage.setItem('giapha_notify', '1'); } catch (e) {}
        toast('Đã bật nhắc giỗ 🔔'); checkAnniversaryNotify();
      } else toast('Bạn đã từ chối quyền thông báo');
    });
  };
  function checkAnniversaryNotify() {
    try {
      if (localStorage.getItem('giapha_notify') !== '1') return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      var todayStr = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem('giapha_notify_date') === todayStr) return;
      var list = upcomingGio(3);
      if (!list.length) return;
      localStorage.setItem('giapha_notify_date', todayStr);
      var body = list.map(function (g) {
        return '• ' + g.name + (g.days === 0 ? ' — hôm nay' : (g.days === 1 ? ' — ngày mai' : ' — còn ' + g.days + ' ngày'));
      }).join('\n');
      new Notification('🕯️ Nhắc ngày giỗ (' + (db.clanName || 'gia phả') + ')', { body: body });
    } catch (e) { /* bỏ qua */ }
  }

  /* ================= 4. MÃ QR ================= */
  function showQR(text, title, note) {
    $('qrTitle').textContent = title || 'Mã QR';
    $('qrNote').textContent = note || '';
    var box = $('qrBox'); box.innerHTML = '';
    try {
      var qr = qrcode(0, 'M'); qr.addData(text); qr.make();
      box.innerHTML = qr.createSvgTag({ scalable: true });
      var svg = box.querySelector('svg');
      if (svg) { svg.setAttribute('width', '220'); svg.setAttribute('height', '220'); svg.style.maxWidth = '100%'; }
    } catch (e) { box.innerHTML = '<p class="muted">Nội dung quá dài để tạo mã QR.</p>'; }
    $('qrModal').classList.remove('hidden');
  }
  function memberQRText(m) {
    var L = [m.name, (db.clanName || 'Gia phả') + ' · Đời ' + (gen[m.id] || '?')];
    if (m.nickname) L.push('Tên tự/Hiệu: ' + m.nickname);
    if (m.dob) L.push('Sinh: ' + fmtDate(m.dob));
    if (!m.alive && m.dod) L.push('Mất: ' + fmtDate(m.dod));
    var ps = S.parentsOf(db, m);
    if (ps.length) L.push('Con của ' + ps.map(function (p) { return p.name; }).join(' & '));
    return L.join('\n');
  }
  /* Móc kiểm thử/hỗ trợ: xem dữ liệu hiện tại trong console */
  window.__gp = {
    getDb: function () { return db; },
    getUi: function () { return ui; },
    switchTab: switchTab,
    renderProposals: renderProposals,
    persist: persist
  };
  window.__showMemberQR = function (id) {
    var m = S.byId(db, id); if (!m) return;
    showQR(memberQRText(m), 'QR — ' + m.name, 'Quét để xem thông tin tóm tắt thành viên');
  };
  window.__showClanQR = function () {
    showQR(location.origin + location.pathname + '\n' + (db.clanName || 'Gia phả') + ' · ' + db.members.length + ' thành viên',
      'QR — ' + (db.clanName || 'Gia phả'), 'Dán ở nhà thờ họ: quét để mở app gia phả');
  };

  /* ================= 5. NHẬP CSV ================= */
  function parseCSV(text) {
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQ) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
        else cur += c;
      } else if (c === '"') inQ = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else cur += c;
    }
    row.push(cur);
    if (row.length > 1 || row[0] !== '') rows.push(row);
    return rows;
  }
  $('btnCsvTemplate').onclick = function () {
    var csv = 'Họ tên,Giới tính,Ngày sinh,Ngày mất,Bố,Mẹ,Vợ/Chồng,SĐT,Địa chỉ,Nghề nghiệp,Ghi chú\n' +
      'Nguyễn Văn A,Nam,01/01/1950,,,,0912345678,Hà Nội,Nông dân,\n' +
      'Nguyễn Thị B,Nữ,02/02/1955,,Nguyễn Văn A,,,Hà Nội,,Vợ của Nguyễn Văn A\n';
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mau-nhap-gia-pha.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    toast('Đã tải file mẫu CSV 📄');
  };
  $('importCsv').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var rows = parseCSV(rd.result.replace(/^\ufeff/, ''));
        if (rows.length < 2) throw new Error('Tệp CSV trống.');
        var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
        function col(names) {
          for (var i = 0; i < names.length; i++) { var ix = head.indexOf(names[i]); if (ix >= 0) return ix; }
          return -1;
        }
        var cName = col(['họ tên', 'ho ten', 'name']), cGen = col(['giới tính', 'gioi tinh', 'gender']),
          cDob = col(['ngày sinh', 'ngay sinh', 'dob']), cDod = col(['ngày mất', 'ngay mat', 'dod']),
          cFa = col(['bố', 'bo', 'father']), cMo = col(['mẹ', 'me', 'mother']),
          cSp = col(['vợ/chồng', 'vo/chong', 'spouse']), cPh = col(['sđt', 'sdt', 'điện thoại', 'phone']),
          cAd = col(['địa chỉ', 'dia chi', 'address']), cJob = col(['nghề nghiệp', 'nghe nghiep', 'job']),
          cNote = col(['ghi chú', 'ghi chu', 'note']);
        if (cName < 0) throw new Error('Thiếu cột "Họ tên".');
        var nameToId = {};
        db.members.forEach(function (m) { if (!(m.name in nameToId)) nameToId[m.name] = m.id; });
        var created = [], links = [];
        for (var r = 1; r < rows.length; r++) {
          var name = (rows[r][cName] || '').trim();
          if (!name) continue;
          var g = (rows[r][cGen] || '').trim().toLowerCase();
          var dob = dmyToISO((rows[r][cDob] || '').trim());
          var dod = dmyToISO((rows[r][cDod] || '').trim());
          var m = S.addMember(db, {
            name: name, gender: (g === 'nữ' || g === 'nu' || g === 'female' || g === 'f') ? 'female' : 'male',
            alive: !(rows[r][cDod] || '').trim(),
            dob: dob === 'INVALID' ? null : dob, dod: dod === 'INVALID' ? null : dod,
            phone: cPh >= 0 ? (rows[r][cPh] || '').trim() : '',
            address: cAd >= 0 ? (rows[r][cAd] || '').trim() : '',
            job: cJob >= 0 ? (rows[r][cJob] || '').trim() : '',
            note: cNote >= 0 ? (rows[r][cNote] || '').trim() : ''
          });
          created.push(m);
          if (!(name in nameToId)) nameToId[name] = m.id;
          links.push({
            id: m.id,
            fa: cFa >= 0 ? (rows[r][cFa] || '').trim() : '',
            mo: cMo >= 0 ? (rows[r][cMo] || '').trim() : '',
            sp: cSp >= 0 ? (rows[r][cSp] || '').trim() : ''
          });
        }
        var linked = 0, missed = 0;
        links.forEach(function (lk) {
          var up = {};
          if (lk.fa && nameToId[lk.fa]) { up.fatherId = nameToId[lk.fa]; linked++; } else if (lk.fa) missed++;
          if (lk.mo && nameToId[lk.mo]) { up.motherId = nameToId[lk.mo]; linked++; } else if (lk.mo) missed++;
          if (Object.keys(up).length) S.updateMember(db, lk.id, up);
          if (lk.sp && nameToId[lk.sp]) { S.linkSpouses(db, lk.id, nameToId[lk.sp]); linked++; }
          else if (lk.sp) missed++;
        });
        persist();
        ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
        toast('Đã nhập ' + created.length + ' thành viên ✅ (' + linked + ' liên kết' + (missed ? ', ' + missed + ' tên không khớp' : '') + ')');
        switchTab('members');
      } catch (err) { toast('❌ ' + err.message); }
    };
    rd.readAsText(f, 'utf-8');
    this.value = '';
  });

  /* ================= 6. KHO TƯ LIỆU (Ảnh / Giấy tờ + đồng bộ cloud) ================= */
  var galFilter = 'all';
  function galleryScope() {
    var ds = currentDs();
    return ds.type === 'clan' ? 'clan:' + ds.clanId : 'personal';
  }
  function galleryReadOnly() {
    var ds = currentDs();
    return ds.type === 'clan' && ds.role === 'viewer';
  }
  /* Tham chiếu Firestore của kho tư liệu theo bộ dữ liệu đang mở */
  function galleryCloudRef() {
    if (!window.Cloud || !Cloud.supported || !Cloud.db || !Cloud.user) return null;
    var ds = currentDs();
    if (ds.type === 'clan') return Cloud.db.collection('clans').doc(ds.clanId).collection('gallery');
    return Cloud.db.collection('giapha_users').doc(Cloud.user.uid).collection('gallery');
  }
  function galleryCloudDoc(item) {
    return {
      kind: item.kind || 'photo', title: item.title || '', memberId: item.memberId || null,
      dataUrl: item.dataUrl, name: item.name || '', createdAt: item.createdAt,
      by: item.by || whoAmI()
    };
  }
  function setGallerySync(msg) { var el = $('gallerySync'); if (el) el.textContent = msg; }

  /* Đồng bộ 2 chiều: cloud -> máy (IndexedDB), máy -> cloud (tư liệu chưa lên) */
  var galSyncing = false;
  function syncGallery() {
    var ref = galleryCloudRef();
    if (!ref) {
      setGallerySync('💾 Chưa đăng nhập — tư liệu chỉ lưu trên máy này. Đăng nhập để đồng bộ cloud.');
      return Promise.resolve();
    }
    if (galSyncing) return Promise.resolve();
    galSyncing = true;
    setGallerySync('☁️ Đang đồng bộ kho tư liệu…');
    var scope = galleryScope();
    return ref.get().then(function (snap) {
      var cloudItems = [];
      snap.forEach(function (doc) {
        var d = doc.data();
        cloudItems.push({
          id: doc.id, kind: d.kind || 'photo', title: d.title || '', memberId: d.memberId || null,
          dataUrl: d.dataUrl, name: d.name || '', createdAt: d.createdAt, by: d.by || '', scope: scope
        });
      });
      return Gallery.list().then(function (local) {
        var localScoped = local.filter(function (p) { return (p.scope || 'personal') === scope; });
        var cloudIds = {};
        cloudItems.forEach(function (p) { cloudIds[p.id] = 1; });
        var jobs = [];
        // cloud -> máy
        cloudItems.forEach(function (p) { jobs.push(Gallery.add(p)); });
        // máy -> cloud (chưa có trên cloud, đủ nhỏ, có quyền ghi)
        var tooBig = 0;
        if (!galleryReadOnly()) {
          localScoped.forEach(function (p) {
            if (cloudIds[p.id]) return;
            if ((p.dataUrl || '').length > 950000) { tooBig++; return; }
            jobs.push(ref.doc(p.id).set(galleryCloudDoc(p)).catch(function () {}));
          });
        }
        return Promise.all(jobs).then(function () {
          var union = {};
          cloudItems.forEach(function (p) { union[p.id] = 1; });
          localScoped.forEach(function (p) { union[p.id] = 1; });
          setGallerySync('☁️ Đã đồng bộ cloud · ' + Object.keys(union).length + ' tư liệu' +
            (currentDs().type === 'clan' ? ' của dòng họ' : ' của tài khoản') +
            (tooBig ? ' · ' + tooBig + ' file quá lớn chỉ lưu trên máy' : ''));
        });
      });
    }).catch(function (err) {
      if (err && err.code === 'permission-denied') {
        setGallerySync('⚠️ Đồng bộ cloud chưa được bật (quản trị viên cần cập nhật Firestore Rules) — tư liệu vẫn lưu trên máy này.');
      } else {
        setGallerySync('⚠️ Chưa đồng bộ được (mạng?) — tư liệu vẫn lưu trên máy này.');
      }
    }).then(function () { galSyncing = false; });
  }

  function galleryMemberOptions() {
    $('galleryMember').innerHTML = '<option value="">— Không gắn thành viên —</option>' +
      db.members.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'vi'); })
        .map(function (m) { return '<option value="' + m.id + '">' + esc(m.name) + '</option>'; }).join('');
  }
  function renderGallery() {
    galleryMemberOptions();
    var ro = galleryReadOnly();
    $('galleryAddBtn').style.display = ro ? 'none' : '';
    syncGallery().then(function () { return Gallery.list(); }).then(function (items) {
      var scope = galleryScope();
      items = items.filter(function (p) { return (p.scope || 'personal') === scope; });
      var nPhoto = items.filter(function (p) { return (p.kind || 'photo') === 'photo'; }).length;
      var nDoc = items.length - nPhoto;
      $('galleryCount').textContent = items.length
        ? '· ' + items.length + ' tư liệu (' + nPhoto + ' ảnh, ' + nDoc + ' giấy tờ)' : '';
      document.querySelectorAll('#galleryFilters [data-gfilter]').forEach(function (b) {
        var f = b.dataset.gfilter;
        b.classList.toggle('primary', f === galFilter);
        b.classList.toggle('ghost', f !== galFilter);
        b.textContent = f === 'all' ? 'Tất cả (' + items.length + ')'
          : (f === 'photo' ? '🖼️ Ảnh (' + nPhoto + ')' : '📄 Giấy tờ (' + nDoc + ')');
      });
      var shown = items.filter(function (p) { return galFilter === 'all' || (p.kind || 'photo') === galFilter; });
      $('galleryGrid').innerHTML = shown.length ? shown.map(function (p) {
        var mn = p.memberId && S.byId(db, p.memberId);
        var kind = p.kind || 'photo';
        return '<div class="g-item" data-id="' + p.id + '">' +
          '<img src="' + p.dataUrl + '" alt="' + esc(p.title || '') + '" loading="lazy">' +
          '<span class="g-kind">' + (kind === 'doc' ? '📄 Giấy tờ' : '🖼️ Ảnh') + '</span>' +
          '<div class="g-cap">' + (p.title ? esc(p.title) : '<span class="muted-sm">Không chú thích</span>') +
          (mn ? '<div class="muted-sm">👤 ' + esc(mn.name) + '</div>' : '') +
          (p.by ? '<div class="muted-sm">⬆ ' + esc(p.by) + '</div>' : '') + '</div>' +
          (ro ? '' : '<button class="btn danger sm g-del" data-del="' + p.id + '">🗑</button>') + '</div>';
      }).join('') : '<p class="muted">Chưa có tư liệu nào' + (galFilter === 'doc' ? ' dạng giấy tờ' : galFilter === 'photo' ? ' dạng ảnh' : '') +
        '. Bấm "＋ Thêm tư liệu" để lưu ảnh thờ, nhà thờ họ, bằng khen, sắc phong, giấy tờ dòng họ.</p>';
      $('galleryGrid').querySelectorAll('.g-item img').forEach(function (img) {
        img.onclick = function () {
          var ov = document.createElement('div');
          ov.className = 'g-lightbox';
          ov.innerHTML = '<img src="' + img.src + '">';
          ov.onclick = function () { ov.remove(); };
          document.body.appendChild(ov);
        };
      });
      $('galleryGrid').querySelectorAll('[data-del]').forEach(function (b) {
        b.onclick = function (e) {
          e.stopPropagation();
          if (!confirm('Xóa tư liệu này khỏi kho?')) return;
          var ref = galleryCloudRef();
          var jobs = [Gallery.remove(b.dataset.del)];
          if (ref) jobs.push(ref.doc(b.dataset.del).delete().catch(function () {}));
          Promise.all(jobs).then(function () { toast('Đã xóa tư liệu'); renderGallery(); });
        };
      });
    }).catch(function () { $('galleryGrid').innerHTML = '<p class="muted">Trình duyệt không hỗ trợ IndexedDB.</p>'; });
  }
  document.querySelectorAll('#galleryFilters [data-gfilter]').forEach(function (b) {
    b.onclick = function () { galFilter = b.dataset.gfilter; renderGallery(); };
  });
  $('galleryFile').addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    if (!files.length) return;
    if (galleryReadOnly()) { toast('👁️ Bạn chỉ có quyền xem kho tư liệu'); this.value = ''; return; }
    var title = $('galleryTitle').value.trim(), memberId = $('galleryMember').value || null;
    var kind = $('galleryKind').value === 'doc' ? 'doc' : 'photo';
    var scope = galleryScope(), ref = galleryCloudRef();
    var done = 0, cloudOk = 0;
    files.forEach(function (f) {
      // giấy tờ nén khổ lớn hơn để đọc rõ chữ
      Gallery.compressImage(f, kind === 'doc' ? 1600 : 1200, 0.82).then(function (dataUrl) {
        return Gallery.add({
          kind: kind, title: title, memberId: memberId, dataUrl: dataUrl,
          name: f.name, scope: scope, by: whoAmI()
        });
      }).then(function (item) {
        if (ref && item.dataUrl.length <= 950000) {
          return ref.doc(item.id).set(galleryCloudDoc(item)).then(function () { cloudOk++; }).catch(function () {});
        }
      }).then(function () {
        done++;
        if (done === files.length) {
          $('galleryTitle').value = '';
          toast('Đã thêm ' + done + ' tư liệu ' + (kind === 'doc' ? '📄' : '🖼️') +
            (ref ? ' · đồng bộ cloud ' + cloudOk + '/' + done : ' · lưu trên máy'));
          renderGallery();
        }
      }).catch(function () { toast('❌ Không đọc được file'); });
    });
    this.value = '';
  });


  /* ================= 7. SỔ QUỸ HỌ ================= */
  function fundFmt(n) { return (+n || 0).toLocaleString('vi-VN') + 'đ'; }
  function renderFund() {
    db.funds = db.funds || [];
    /* QR ủng hộ công đức */
    var q = (db.clanInfo || {}).qr || {};
    $('qrBank').value = q.bank || ''; $('qrAccount').value = q.account || ''; $('qrName').value = q.name || '';
    $('qrPreview').innerHTML = (q.bank && q.account)
      ? '<div class="center" id="qrDonateQR"></div>' +
        '<p class="muted-sm">' + esc(q.bank) + ' · ' + esc(q.account) + (q.name ? ' · ' + esc(q.name) : '') + '</p>'
      : '<p class="muted-sm">Chưa cấu hình — điền thông tin rồi bấm Lưu.</p>';
    if (q.bank && q.account) {
      var _bin = VIETQR_BANK_BIN[String(q.bank).toUpperCase().replace(/[\s.]+/g, '')];
      if (_bin) renderVietQR($('qrDonateQR'), vietqrPayload(_bin, String(q.account).replace(/\s/g, ''), 0, ''), 180);
      else $('qrDonateQR').innerHTML = '<p class="muted">Không nhận diện được mã ngân hàng "' + esc(q.bank) + '" — kiểm tra lại.</p>';
    }
    var sums = {};
    db.funds.forEach(function (t) {
      sums[t.fund] = sums[t.fund] || { thu: 0, chi: 0 };
      sums[t.fund][t.kind === 'chi' ? 'chi' : 'thu'] += +t.amount || 0;
    });
    var names = ['Quỹ chung', 'Công đức', 'Khuyến học'];
    var totT = 0, totC = 0;
    $('fundSummary').innerHTML = names.map(function (nm) {
      var s = sums[nm] || { thu: 0, chi: 0 }, bal = s.thu - s.chi;
      totT += s.thu; totC += s.chi;
      return '<div class="stat-card"><div class="stat-icon">' + (nm === 'Công đức' ? '🙏' : nm === 'Khuyến học' ? '🎓' : '💰') + '</div>' +
        '<div class="stat-num" style="font-size:20px">' + fundFmt(bal) + '</div>' +
        '<div class="stat-label">' + nm + ' <span class="muted-sm">(thu ' + fundFmt(s.thu) + ' · chi ' + fundFmt(s.chi) + ')</span></div></div>';
    }).join('') + '<div class="stat-card"><div class="stat-icon">📊</div>' +
      '<div class="stat-num" style="font-size:20px">' + fundFmt(totT - totC) + '</div>' +
      '<div class="stat-label">Tổng tồn <span class="muted-sm">(thu ' + fundFmt(totT) + ' · chi ' + fundFmt(totC) + ')</span></div></div>';

    var filter = $('fundFilter').value;
    var list = db.funds.slice().sort(function (a, b) { return (b.date || '') < (a.date || '') ? -1 : 1; });
    if (filter) list = list.filter(function (t) { return t.fund === filter; });
    $('fundList').innerHTML = list.length ? list.map(function (t) {
      return '<div class="event-item"><div><b class="' + (t.kind === 'chi' ? 'fund-chi' : 'fund-thu') + '">' +
        (t.kind === 'chi' ? '−' : '+') + fundFmt(t.amount) + '</b> <span class="muted-sm">' + esc(t.fund) + '</span>' +
        '<div class="muted-sm">' + (t.person ? esc(t.person) + ' · ' : '') + (t.date ? fmtDate(t.date) : '') +
        (t.note ? ' · ' + esc(t.note) : '') + '</div></div>' +
        '<div class="ev-actions"><button class="btn ghost sm" data-fd-edit="' + t.id + '">✏️</button>' +
        '<button class="btn danger sm" data-fd-del="' + t.id + '">🗑</button></div></div>';
    }).join('') : '<p class="muted">Chưa có khoản thu/chi nào.</p>';
    $('fundList').querySelectorAll('[data-fd-edit]').forEach(function (b) {
      b.onclick = function () { openFundModal(b.dataset.fdEdit); };
    });
    $('fundList').querySelectorAll('[data-fd-del]').forEach(function (b) {
      b.onclick = function () {
        if (confirm('Xóa khoản này khỏi sổ quỹ?')) {
          db.funds = db.funds.filter(function (t) { return t.id !== b.dataset.fdDel; });
          persist(); renderFund(); toast('Đã xóa');
        }
      };
    });
  }
  $('fundFilter').onchange = renderFund;
  function openFundModal(editId) {
    var t = editId ? (db.funds || []).filter(function (x) { return x.id === editId; })[0] : null;
    $('fundModalTitle').textContent = t ? 'Sửa khoản thu/chi' : 'Thêm khoản thu/chi';
    $('fd_id').value = t ? t.id : '';
    $('fd_kind').value = t ? t.kind : 'thu';
    $('fd_fund').value = t ? t.fund : 'Quỹ chung';
    $('fd_amount').value = t ? t.amount : '';
    $('fd_date').value = t && t.date ? isoToDMY(t.date) : '';
    $('fd_person').value = t ? (t.person || '') : '';
    $('fd_note').value = t ? (t.note || '') : '';
    $('fundModal').classList.remove('hidden');
  }
  $('btnAddFund').onclick = function () { openFundModal(); };
  $('btnSaveQR').onclick = function () {
    db.clanInfo = db.clanInfo || {};
    db.clanInfo.qr = {
      bank: $('qrBank').value.trim().toUpperCase(),
      account: $('qrAccount').value.trim(),
      name: $('qrName').value.trim()
    };
    persist(); renderFund();
    toast('Đã lưu QR ủng hộ 🙏');
  };
  $('fundForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var amount = +$('fd_amount').value || 0;
    if (amount <= 0) { toast('Vui lòng nhập số tiền'); return; }
    var d = dmyToISO($('fd_date').value);
    var data = {
      kind: $('fd_kind').value, fund: $('fd_fund').value, amount: amount,
      date: (d === 'INVALID' || !d) ? new Date().toISOString().slice(0, 10) : d,
      person: $('fd_person').value.trim(), note: $('fd_note').value.trim()
    };
    db.funds = db.funds || [];
    var id = $('fd_id').value;
    if (id) {
      db.funds = db.funds.map(function (t) { return t.id === id ? Object.assign({}, t, data) : t; });
    } else {
      data.id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      data.createdAt = new Date().toISOString();
      db.funds.push(data);
    }
    persist(); closeModals(); renderFund();
    toast('Đã lưu vào sổ quỹ ✅');
  });

  /* ================= 8. SÁCH GIA PHẢ (IN PDF) ================= */
  $('btnPrintBook').onclick = function () {
    if (!needPlan('platinum', 'Xuất sách gia phả (PDF)')) return;
    if (!db.members.length) { toast('Chưa có dữ liệu để tạo sách'); return; }
    var themeKey = (document.querySelector('input[name="bookTheme"]:checked') || {}).value || 'classic';
    try { localStorage.setItem('giapha_book_theme', themeKey); } catch (e) {}
    var w = window.open('', '_blank');
    if (!w) { toast('Trình duyệt chặn popup — hãy cho phép rồi thử lại'); return; }
    w.document.write(buildBookHTML(themeKey));
    w.document.close(); w.focus();
    setTimeout(function () { w.print(); }, 600);
  };
  // khôi phục mẫu sách đã chọn trước đó
  try {
    var savedTheme = localStorage.getItem('giapha_book_theme');
    if (savedTheme && document.querySelector('input[name="bookTheme"][value="' + savedTheme + '"]'))
      document.querySelector('input[name="bookTheme"][value="' + savedTheme + '"]').checked = true;
  } catch (e) {}
  /* == BOOK-THEMES-START == */
  /* 3 mẫu thiết kế sách gia phả — tham khảo cách trình bày của các nhà sách gia phả */
  var BOOK_BASE_CSS =
    '@page{size:A4;margin:18mm 15mm 20mm 15mm}' +
    'body{margin:0;padding:24px;line-height:1.55}' +
    '.cover{min-height:92vh;display:flex;page-break-after:always}' +
    '.cover-frame{flex:1;margin:14px;padding:44px 30px;text-align:center;display:flex;flex-direction:column;justify-content:center}' +
    '.cover-kicker{letter-spacing:8px;font-size:15px;margin-bottom:10px}' +
    '.cover-title{font-size:64px;margin:6px 0;letter-spacing:6px;font-weight:bold}' +
    '.cover-clan{font-size:30px;margin:8px 0 4px;letter-spacing:3px}' +
    '.cover-hanzi{font-size:26px;margin:8px 0;letter-spacing:14px}' +
    '.cover-orn{font-size:20px;margin:14px 0;letter-spacing:10px}' +
    '.cover-meta{font-size:15px;margin-top:10px}' +
    '.cover-motto{margin-top:34px;font-style:italic;font-size:16px}' +
    'h2.sec{font-size:21px;padding-bottom:6px;margin:38px 0 14px;letter-spacing:1px}' +
    'h3.gen{font-size:17px;margin:22px 0 8px}' +
    'h3.bio{font-size:16px;margin:18px 0 4px;padding-left:10px}' +
    '.preface{font-size:15px;text-align:justify}' +
    '.preface p{text-indent:2em;margin:8px 0}' +
    'table{width:100%;border-collapse:collapse;font-size:13.5px;margin:10px 0 16px}' +
    'th{padding:7px 9px;text-align:left;font-weight:bold}' +
    'td{padding:6px 9px;vertical-align:top}' +
    '.rel{font-size:12.5px}' +
    '.bio-text{font-size:14px;white-space:pre-wrap;margin:2px 0 6px 13px}' +
    '.note{font-size:13px;margin:0 0 10px 13px;font-style:italic}' +
    '.info-grid{font-size:15px;margin:6px 0}' +
    '.endmark{text-align:center;margin:50px 0 20px;letter-spacing:6px;font-size:18px}' +
    '.endtext{text-align:center;font-style:italic}' +
    '.pagebreak{page-break-before:always}' +
    '.pfoot{position:fixed;bottom:0;left:0;right:0;text-align:center;font-size:11px;padding-top:6px}' +
    '.pfoot .pg:after{content:counter(page)}' +
    '@media screen{.pfoot{display:none}body{max-width:760px;margin:0 auto;box-shadow:0 0 24px rgba(0,0,0,.12)}}' +
    '@media print{.noprint{display:none}body{padding:0;box-shadow:none}}';
  var BOOK_THEMES = {
    classic: {
      name: 'Cổ Điển', desc: 'Bìa đỏ son, chữ vàng nhũ — theo mẫu sách gia phả truyền thống',
      hanzi: '族譜', orn: '❦',
      css: 'body{font-family:"Times New Roman",Georgia,serif;color:#2b2b2b;background:#f6efdc}' +
      '.cover-frame{border:3px double #d9b64a;outline:1px solid #d9b64a;outline-offset:7px;background-color:#8c0e18;' +
      'background-image:radial-gradient(circle at 12% 18%, rgba(255,220,140,.10) 0 70px, rgba(255,220,140,0) 71px),' +
      'radial-gradient(circle at 88% 82%, rgba(255,220,140,.08) 0 90px, rgba(255,220,140,0) 91px),' +
      'radial-gradient(circle at 82% 12%, rgba(255,220,140,.07) 0 55px, rgba(255,220,140,0) 56px),' +
      'linear-gradient(160deg,#b3121f 0%,#8c0e18 55%,#6b090f 100%)}' +
      '.cover-kicker{color:#f0d48a}' +
      '.cover-title{color:#f8dc7e;text-shadow:0 2px 0 #6e5200,0 5px 14px rgba(0,0,0,.45)}' +
      '.cover-clan{color:#fff7e2}' +
      '.cover-hanzi{color:#f0d48a}' +
      '.cover-orn{color:#f0d48a}' +
      '.cover-meta{color:#f6e6bd}' +
      '.cover-motto{color:#f0d48a}' +
      'h2.sec{color:#a3121f;border-bottom:2px solid #c39a2e}' +
      'h3.gen{color:#3d2f17}' +
      'h3.bio{color:#3d2f17;border-left:3px solid #c39a2e}' +
      'th{background:#a3121f;color:#fff}' +
      'td{border:1px solid #d8cba8}' +
      'tr:nth-child(even) td{background:#faf3dd}' +
      '.rel{color:#6a5f47}' +
      '.note{color:#6a5f47}' +
      '.info-grid b{color:#3d2f17}' +
      '.endmark{color:#c39a2e}' +
      '.endtext{color:#7a6a4a}' +
      '.pfoot{color:#9a8f76;border-top:1px solid #d8cba8}'
    },
    royal: {
      name: 'Hoàng Gia', desc: 'Nền huyền đồng, chữ vàng kim — sang trọng như phả đồ treo tường',
      hanzi: '族譜', orn: '✦',
      css: 'body{font-family:"Times New Roman",Georgia,serif;color:#2e2418;background:#f4eedd}' +
      '.cover-frame{border:2px solid #d4af37;outline:4px double #d4af37;outline-offset:9px;background-color:#241a0d;' +
      'background-image:radial-gradient(circle at 50% 8%, rgba(212,175,55,.14) 0 120px, rgba(212,175,55,0) 121px),' +
      'linear-gradient(165deg,#3b2b15 0%,#241a0d 60%,#120c04 100%)}' +
      '.cover-kicker{color:#d4af37}' +
      '.cover-title{color:#f4d87e;text-shadow:0 2px 10px rgba(0,0,0,.65);border:2px solid #d4af37;display:inline-block;padding:10px 34px;margin:10px auto}' +
      '.cover-clan{color:#f8eed4}' +
      '.cover-hanzi{color:#d4af37}' +
      '.cover-orn{color:#d4af37}' +
      '.cover-meta{color:#e9dab2}' +
      '.cover-motto{color:#d4af37}' +
      'h2.sec{color:#3d2a12;border-bottom:2px solid #d4af37}' +
      'h3.gen{color:#3d2a12}' +
      'h3.bio{color:#3d2a12;border-left:3px solid #d4af37}' +
      'th{background:#3d2a12;color:#f4d87e}' +
      'td{border:1px solid #d9c89a}' +
      'tr:nth-child(even) td{background:#faf4e2}' +
      '.rel{color:#6a5a3a}' +
      '.note{color:#6a5a3a}' +
      '.info-grid b{color:#3d2a12}' +
      '.endmark{color:#b8912f}' +
      '.endtext{color:#7a6a4a}' +
      '.pfoot{color:#9a8f76;border-top:1px solid #d9c89a}'
    },
    modern: {
      name: 'Hiện Đại', desc: 'Tối giản, thanh lịch — khoảng trắng rộng, dễ đọc',
      hanzi: '族譜', orn: '—',
      css: 'body{font-family:Georgia,"Times New Roman",serif;color:#262626;background:#ffffff}' +
      '.cover-frame{border:1px solid #cfcfcf;outline:1px solid #e4e4e4;outline-offset:12px;background:#fff}' +
      '.cover-kicker{color:#a8842c;letter-spacing:12px}' +
      '.cover-title{color:#1e1e1e;font-weight:normal;letter-spacing:12px}' +
      '.cover-clan{color:#555}' +
      '.cover-hanzi{color:#a8842c}' +
      '.cover-orn{color:#c9a227}' +
      '.cover-meta{color:#777}' +
      '.cover-motto{color:#999}' +
      'h2.sec{color:#1e1e1e;border-bottom:2px solid #1e1e1e}' +
      'h3.gen{color:#1e1e1e}' +
      'h3.bio{color:#1e1e1e;border-left:3px solid #c9a227}' +
      'th{background:#1e1e1e;color:#fff}' +
      'td{border:1px solid #e2e2e2}' +
      'tr:nth-child(even) td{background:#fafafa}' +
      '.rel{color:#777}' +
      '.note{color:#777}' +
      '.info-grid b{color:#1e1e1e}' +
      '.endmark{color:#c9a227}' +
      '.endtext{color:#999}' +
      '.pfoot{color:#aaa;border-top:1px solid #e2e2e2}'
    }
  };
  function bookTheme(key) { return BOOK_THEMES[key] || BOOK_THEMES.classic; }
  function bookThemeName(key) { return bookTheme(key).name; }
  function buildBookHTML(themeKey) {
    var T = bookTheme(themeKey);
    var clan = esc(db.clanName || 'Dòng họ');
    var clanUp = esc((db.clanName || 'Dòng họ').toUpperCase());
    var ci = db.clanInfo || {};
    var dateStr = new Date().toLocaleDateString('vi-VN');
    var css = '<style>' + BOOK_BASE_CSS + T.css + '</style>';
    var h = '<html><head><meta charset="utf-8"><title>Sách gia phả — ' + clan + '</title>' + css + '</head><body>';
    h += '<div class="pfoot">' + clan + ' · Sách gia phả &nbsp;—&nbsp; trang <span class="pg"></span></div>';
    h += '<div class="noprint" style="text-align:center;margin:6px 0 18px">' +
      '<button onclick="window.print()" style="font-size:16px;padding:10px 28px;cursor:pointer">🖨 In / Lưu PDF</button></div>';
    // BÌA
    var nGen = Object.keys(byGenOf()).length;
    h += '<div class="cover"><div class="cover-frame">' +
      '<div class="cover-kicker">DÒNG HỌ</div>' +
      '<div class="cover-title">GIA PHẢ</div>' +
      '<div class="cover-clan">' + clanUp + '</div>' +
      '<div class="cover-hanzi">' + T.hanzi + '</div>' +
      '<div class="cover-orn">' + T.orn + ' ' + T.orn + ' ' + T.orn + '</div>' +
      '<div class="cover-meta">' + db.members.length + ' thành viên · ' + nGen + ' đời<br>Biên soạn ngày ' + dateStr + '</div>' +
      '<div class="cover-motto">“Uống nước nhớ nguồn”<br>Lưu giữ cho con cháu muôn đời sau.</div>' +
      '</div></div>';
    // I. Lời nói đầu
    h += '<h2 class="sec">I. Lời nói đầu</h2><div class="preface">' +
      '<p>Cây có cội, nước có nguồn. Mỗi dòng họ là một mạch nguồn thiêng liêng, nơi bao thế hệ ông cha đã gây dựng, gìn giữ và truyền lại cho con cháu. Quyển gia phả này được biên soạn nhằm ghi chép lại phả hệ, tiểu sử và những dấu mốc của dòng họ ' + clan + ', để con cháu đời sau biết mình từ đâu mà ra, nhớ công đức tổ tiên mà sống cho xứng đáng.</p>' +
      '<p>Gia phả được lập từ dữ liệu do con cháu trong họ cung cấp và hiệu đính. Nếu có sai sót, mong các bậc cao niên và anh em trong họ lượng thứ, góp ý để bổ sung cho các lần tái bản sau được đầy đủ hơn.</p>' +
      '<p style="text-align:right;font-style:italic">Người biên soạn, ngày ' + dateStr + '</p></div>';
    // II. Thông tin dòng họ
    h += '<h2 class="sec">II. Thông tin dòng họ</h2><div class="info-grid">';
    if (ci.founder) h += '<p><b>Thủy tổ:</b> ' + esc(ci.founder) + '</p>';
    if (ci.origin) h += '<p><b>Nguồn gốc:</b> ' + esc(ci.origin) + '</p>';
    if (ci.address) h += '<p><b>Nhà thờ họ / Từ đường:</b> ' + esc(ci.address) + '</p>';
    if (ci.leader) h += '<p><b>Tộc trưởng:</b> ' + esc(ci.leader) + '</p>';
    if (ci.gioToDay && ci.gioToMonth) h += '<p><b>Giỗ Tổ:</b> ngày ' + (+ci.gioToDay) + ' tháng ' + (+ci.gioToMonth) + ' âm lịch hằng năm</p>';
    h += '<p><b>Tổng số thành viên ghi trong phả:</b> ' + db.members.length + ' người · <b>Số đời:</b> ' + nGen + '</p></div>';
    if (ci.history) h += '<h3 class="gen">Lịch sử dòng họ</h3><p class="bio-text">' + esc(ci.history) + '</p>';
    if (ci.huongUoc) h += '<h3 class="gen">Hương ước / Gia huấn</h3><p class="bio-text">' + esc(ci.huongUoc) + '</p>';
    // III. Phả đồ các đời (dạng bảng)
    h += '<div class="pagebreak"></div><h2 class="sec">III. Phả đồ các đời</h2>';
    var byGen = byGenOf();
    Object.keys(byGen).sort(function (a, b) { return a - b; }).forEach(function (g) {
      h += '<h3 class="gen">Đời thứ ' + g + '</h3><table><tr><th style="width:36px">STT</th><th>Họ và tên</th><th style="width:120px">Năm sinh – Năm mất</th><th>Quan hệ</th></tr>';
      byGen[g].slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'vi'); }).forEach(function (m, i) {
        var ps = S.parentsOf(db, m), sps = S.spousesOf(db, m);
        var yrs = (m.dob ? fmtYear(m.dob) : '?') + ' – ' + (!m.alive && m.dod ? fmtYear(m.dod) : (m.alive ? 'nay' : '?'));
        var rel = [];
        if (ps.length) rel.push('Con của ' + esc(ps.map(function (p) { return p.name; }).join(' & ')));
        if (sps.length) rel.push('Vợ/chồng: ' + esc(sps.map(function (p) { return p.name; }).join(', ')));
        h += '<tr><td>' + (i + 1) + '</td><td><b>' + esc(m.name) + '</b>' + (m.nickname ? ' (' + esc(m.nickname) + ')' : '') +
          ' <span class="rel">' + (m.gender === 'female' ? '· nữ' : '· nam') + '</span></td><td>' + yrs + '</td><td class="rel">' + rel.join('<br>') + '</td></tr>';
      });
      h += '</table>';
    });
    // IV. Tiểu sử
    var withBio = db.members.filter(function (m) { return m.bio || m.note; });
    if (withBio.length) {
      h += '<div class="pagebreak"></div><h2 class="sec">IV. Tiểu sử thành viên</h2>';
      withBio.forEach(function (m) {
        h += '<h3 class="bio">' + esc(m.name) + ' <span style="font-weight:normal;font-size:13px;opacity:.75">(Đời ' + (gen[m.id] || '?') + ')</span></h3>';
        if (m.bio) h += '<p class="bio-text">' + esc(m.bio) + '</p>';
        if (m.note) h += '<p class="note">Ghi chú: ' + esc(m.note) + '</p>';
      });
    }
    // V. Ngày giỗ
    var allGio = S.deathAnniversaries(db);
    if (allGio.length) {
      h += '<div class="pagebreak"></div><h2 class="sec">V. Ngày giỗ hằng năm (âm lịch)</h2>';
      h += '<table><tr><th style="width:36px">STT</th><th>Người mất</th><th>Ngày giỗ (ÂL)</th><th>Ngày mất (DL)</th></tr>';
      allGio.forEach(function (g, i) {
        h += '<tr><td>' + (i + 1) + '</td><td><b>' + esc(g.name) + '</b></td><td>' + g.lunarD + '/' + g.lunarM + '</td><td>' + fmtDate(g.dod) + '</td></tr>';
      });
      h += '</table>';
    }
    // VI. Sự kiện
    if (db.events.length) {
      h += '<h2 class="sec">VI. Sự kiện dòng họ</h2><table><tr><th style="width:36px">STT</th><th>Sự kiện</th><th>Ngày</th><th>Ghi chú</th></tr>';
      db.events.forEach(function (e, i) {
        h += '<tr><td>' + (i + 1) + '</td><td><b>' + esc(e.title) + '</b></td><td>' + e.day + '/' + e.month + (e.lunar ? ' ÂL' : ' DL') + '</td><td class="rel">' + esc(e.note || '') + '</td></tr>';
      });
      h += '</table>';
    }
    h += '<div class="endmark">' + T.orn + ' ' + T.orn + ' ' + T.orn + '</div><p class="endtext">— Hết —<br>Nguyện cho dòng họ đời đời bền vững,<br>con cháu sum vầy, phúc lộc đầy nhà.</p>';
    h += '</body></html>';
    return h;
  }
  function byGenOf() {
    var byGen = {};
    db.members.forEach(function (m) { var g = gen[m.id] || 0; (byGen[g] = byGen[g] || []).push(m); });
    return byGen;
  }
  function fmtYear(d) { try { return String(d).slice(0, 4); } catch (e) { return '?'; } }
  /* == BOOK-THEMES-END == */


  /* ================= KHỞI ĐỘNG (bổ sung) ================= */
  bindDMYMask($('fd_date'));
  checkAnniversaryNotify();

  /* ================= TÌM KIẾM ================= */
  var searchBox = $('globalSearch'), searchRes = $('searchResults');
  searchBox.addEventListener('input', function () {
    var q = searchBox.value.trim().toLowerCase();
    if (q.length < 1) { searchRes.classList.add('hidden'); return; }
    var hits = db.members.filter(function (m) { return m.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 8);
    if (!hits.length) { searchRes.innerHTML = '<div class="sr-empty">Không tìm thấy</div>'; }
    else {
      searchRes.innerHTML = hits.map(function (m) {
        return '<div class="sr-item" data-id="' + m.id + '"><b>' + esc(m.name) + '</b><span class="muted-sm">Đời ' + (gen[m.id] || '?') + (m.branch ? ' · ' + esc(m.branch) : '') + '</span></div>';
      }).join('');
    }
    searchRes.classList.remove('hidden');
    searchRes.querySelectorAll('.sr-item').forEach(function (it) {
      it.onclick = function () {
        searchRes.classList.add('hidden'); searchBox.value = '';
        gotoMember(it.dataset.id);
      };
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.search-wrap')) searchRes.classList.add('hidden');
  });

  /* ================= MODAL CHUNG ================= */
  function closeModals() {
    document.querySelectorAll('.modal').forEach(function (m) {
      if (m.id === 'accountModal' && m.classList.contains('locked')) return; // đang bắt đăng nhập: không cho đóng
      m.classList.add('hidden');
    });
    ui.pendingSpouse = null; pendingAvatar = null;
  }
  document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', closeModals); });
  document.querySelectorAll('.modal').forEach(function (m) {
    m.addEventListener('click', function (e) { if (e.target === m) closeModals(); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModals(); });

  /* ================= MODAL MỜI CÀ PHÊ ================= */
  var COFFEE_QR = 'https://img.vietqr.io/image/VIB-973512520-compact2.jpg?addInfo=CAFE%20GIA%20PHA&accountName=VU%20LE%20HOANG';
  function setCoffeeAmount(a) {
    document.querySelectorAll('.coffee-amt').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-amount') === a); });
    var img = $('coffeeQrImg');
    if (img) img.src = a ? COFFEE_QR.replace('?', '?amount=' + a + '&') : COFFEE_QR;
  }
  function openCoffeeModal() { setCoffeeAmount('20000'); $('coffeeModal').classList.remove('hidden'); }
  document.querySelectorAll('.coffee-amt').forEach(function (b) {
    b.addEventListener('click', function () { setCoffeeAmount(b.getAttribute('data-amount')); });
  });
  var cb = $('coffeeBtn'); if (cb) cb.addEventListener('click', openCoffeeModal);

  /* ================= CHUYỂN DỮ LIỆU TỪ WEB CŨ (postMessage cross-origin) ================= */
  var MIGRATE_ORIGINS = [
    'https://giapha-dientu.vercel.app',
    'https://giapha-dongho.vercel.app',
    'https://donghogiapha.vercel.app'
  ];
  var migrateWin = null;

  // Chế độ gửi: ?migrate=send&origin=... → đọc localStorage và post về cửa sổ mở
  (function migrateSender() {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('migrate') !== 'send') return;
      var origin = q.get('origin') || '';
      if (MIGRATE_ORIGINS.indexOf(origin) < 0) origin = '*';
      var payload = null;
      try {
        var raw = localStorage.getItem('giapha_db_v1');
        payload = raw ? JSON.parse(raw) : null;
      } catch (e) { /* bỏ qua */ }
      document.body.innerHTML = '<p style="font-family:sans-serif;padding:48px;text-align:center;color:#6b5c44">🔄 Đang chuyển dữ liệu gia phả…</p>';
      setTimeout(function () {
        try {
          var target = window.opener || (window.parent !== window ? window.parent : null);
          if (target) target.postMessage({ type: 'giapha-migrate', db: payload }, origin);
        } catch (e) { /* bỏ qua */ }
        try { window.close(); } catch (e) { /* bỏ qua (iframe) */ }
      }, 700);
    } catch (e) { /* bỏ qua */ }
  })();

  window.addEventListener('message', function (ev) {
    if (window.__gpAutoDone) return; // đã tự động lấy xong
    if (MIGRATE_ORIGINS.indexOf(ev.origin) < 0) return;
    var d = ev.data;
    if (!d || d.type !== 'giapha-migrate') return;
    if (migrateWin) { try { migrateWin.close(); } catch (e) {} migrateWin = null; }
    if (!d.db || !Array.isArray(d.db.members) || !d.db.members.length) {
      toast('Web cũ chưa có dữ liệu để chuyển');
      return;
    }
    if (confirm('Tìm thấy ' + d.db.members.length + ' thành viên từ web cũ.\nChuyển toàn bộ về đây? Dữ liệu hiện tại (' + db.members.length + ' thành viên) sẽ bị THAY THẾ.')) {
      try {
        db = S.importJSON(JSON.stringify(d.db));
        persist();
        ui.treeRootId = null; ui.selectedId = null; ui.collapsed = {};
        toast('Đã chuyển dữ liệu thành công ✅');
        switchTab('dashboard');
      } catch (err) { toast('❌ Dữ liệu web cũ không hợp lệ'); }
    }
  });

  $('btnMigrate').onclick = function () {
    var src = $('migrateSource').value;
    migrateWin = window.open(src + '/app.html?migrate=send&origin=' + encodeURIComponent(location.origin), '_blank', 'width=480,height=360');
    if (!migrateWin) toast('Trình duyệt đã chặn popup — hãy cho phép popup cho trang này rồi thử lại');
    else toast('Đang kết nối tới web cũ…');
  };

  /* ================= KHỞI ĐỘNG ================= */
  bindDMYMask($('f_dob'));
  bindDMYMask($('f_dod'));
  autoPullFromOldWeb();
  renderDashboard();

  /* Tự động lấy dữ liệu từ web cũ khi web này chưa có gì */
  function autoPullFromOldWeb() {
    if (db.members.length) return;
    try {
      if (new URLSearchParams(location.search).get('migrate') === 'send') return;
    } catch (e) {}
    var others = MIGRATE_ORIGINS.filter(function (o) { return o !== location.origin; });
    if (!others.length) return;
    var done = false;
    function cleanup() {
      document.querySelectorAll('iframe.gp-migrate').forEach(function (f) { f.remove(); });
    }
    window.addEventListener('message', function handler(ev) {
      if (done) return;
      if (MIGRATE_ORIGINS.indexOf(ev.origin) < 0) return;
      var d = ev.data;
      if (!d || d.type !== 'giapha-migrate' || !d.db || !Array.isArray(d.db.members) || !d.db.members.length) return;
      done = true; window.__gpAutoDone = true; cleanup();
      try {
        db = S.importJSON(JSON.stringify(d.db));
        persist();
        toast('Đã tự động lấy ' + db.members.length + ' thành viên từ web cũ ✅');
        switchTab('dashboard');
      } catch (e) { /* bỏ qua */ }
    });
    others.forEach(function (o) {
      var f = document.createElement('iframe');
      f.className = 'gp-migrate';
      f.setAttribute('aria-hidden', 'true');
      f.style.cssText = 'position:absolute;width:1px;height:1px;left:-9999px;top:0;visibility:hidden;border:0';
      f.src = o + '/app.html?migrate=send&origin=' + encodeURIComponent(location.origin);
      document.body.appendChild(f);
    });
    setTimeout(function () { if (!done) { done = true; cleanup(); } }, 9000);
  }
