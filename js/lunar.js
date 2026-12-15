/* Lịch âm Việt Nam — thuật toán Ho Ngoc Duc, múi giờ Asia/Ho_Chi_Minh (UTC+7) */
(function (root) {
  'use strict';
  var PI = Math.PI;
  var TZ = 7;

  function INT(d) { return Math.floor(d); }

  function jdFromDate(dd, mm, yy) {
    var a = INT((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3;
    var jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    return jd;
  }

  function jdToDate(jd) {
    var a, b, c, d, e, m, day, month, year;
    if (jd > 2299160) { a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT(b * 146097 / 4); }
    else { b = 0; c = jd + 32082; }
    d = INT((4 * c + 3) / 1461); e = c - INT(1461 * d / 4); m = INT((5 * e + 2) / 153);
    day = e - INT((153 * m + 2) / 5) + 1; month = m + 3 - 12 * INT(m / 10); year = b * 100 + d - 4800 + INT(m / 10);
    return [day, month, year];
  }

  function getNewMoonDay(k, timeZone) {
    var T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
    var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    var Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * M * dr);
    C1 -= 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(2 * Mpr * dr) - 0.0004 * Math.sin(3 * Mpr * dr);
    C1 += 0.0104 * Math.sin(2 * F * dr) - 0.0051 * Math.sin((M + Mpr) * dr) - 0.0074 * Math.sin((M - Mpr) * dr);
    C1 += 0.0004 * Math.sin((2 * F + M) * dr) - 0.0004 * Math.sin((2 * F - M) * dr);
    C1 -= 0.0006 * Math.sin((2 * F + Mpr) * dr) + 0.0005 * Math.sin((2 * F - Mpr) * dr);
    var deltat = T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return INT(Jd1 + C1 - deltat + 0.5 + timeZone / 24);
  }

  function getSunLongitude(jdn, timeZone) {
    var T = (jdn - 2451545.5 - timeZone / 24) / 36525, T2 = T * T, dr = PI / 180;
    var M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T2 * T;
    var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    var L = (L0 + DL) * dr;
    L -= 2 * PI * INT(L / (2 * PI));
    return INT(L / PI * 6);
  }

  function getLunarMonth11(yy, timeZone) {
    var off = jdFromDate(31, 12, yy) - 2415021;
    var k = INT(off / 29.530588853);
    var nm = getNewMoonDay(k, timeZone);
    if (getSunLongitude(nm, timeZone) >= 9) nm = getNewMoonDay(k - 1, timeZone);
    return nm;
  }

  function getLeapMonthOffset(a11, timeZone) {
    var k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5), last = 0, i = 1;
    var arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    do { last = arc; i++; arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone); }
    while (arc !== last && i < 14);
    return i - 1;
  }

  function solarToLunar(dd, mm, yy, timeZone) {
    timeZone = timeZone == null ? TZ : timeZone;
    var k, dayNumber = jdFromDate(dd, mm, yy);
    k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    var monthStart = getNewMoonDay(k + 1, timeZone);
    if (monthStart > dayNumber) monthStart = getNewMoonDay(k, timeZone);
    var a11 = getLunarMonth11(yy, timeZone), b11 = a11, lunarYear;
    if (a11 >= monthStart) { lunarYear = yy; a11 = getLunarMonth11(yy - 1, timeZone); }
    else { lunarYear = yy + 1; b11 = getLunarMonth11(yy + 1, timeZone); }
    var lunarDay = dayNumber - monthStart + 1;
    var diff = INT((monthStart - a11) / 29), lunarLeap = 0, lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      var leapDiff = getLeapMonthOffset(a11, timeZone);
      if (diff >= leapDiff) { lunarMonth = diff + 10; if (diff === leapDiff) lunarLeap = 1; }
    }
    if (lunarMonth > 12) lunarMonth -= 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
    return { d: lunarDay, m: lunarMonth, y: lunarYear, leap: lunarLeap === 1 };
  }

  var CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  var CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  function canChi(year) { return CAN[(year + 6) % 10] + ' ' + CHI[(year + 8) % 12]; }

  function parseISO(s) {
    if (!s) return null;
    var p = s.split('-'); if (p.length < 3) return null;
    return { d: +p[2], m: +p[1], y: +p[0] };
  }

  function toISO(d, m, y) {
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  function solarToLunarISO(iso) {
    var p = parseISO(iso); if (!p) return null;
    return solarToLunar(p.d, p.m, p.y, TZ);
  }

  /* Ngày giỗ: tìm lần xuất hiện dương lịch tiếp theo của (ngày, tháng âm lịch) kể từ fromDate */
  function nextLunarAnniversary(lunarM, lunarD, fromDate) {
    var cur = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    for (var i = 0; i < 420; i++) {
      var l = solarToLunar(cur.getDate(), cur.getMonth() + 1, cur.getFullYear(), TZ);
      if (l.m === lunarM && l.d === lunarD && !l.leap) {
        return { date: new Date(cur), lunarYear: l.y };
      }
      cur.setDate(cur.getDate() + 1);
    }
    return null;
  }

  function daysUntil(date, fromDate) {
    var a = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    var b = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.round((b - a) / 86400000);
  }

  function fmtLunar(l) {
    if (!l) return '';
    return (l.leap ? 'nhuận ' : '') + l.d + '/' + l.m + '/' + l.y + ' ÂL';
  }


  /* ---------- Lịch vạn niên: can chi, thần trực, giờ hoàng đạo ---------- */
  var THAN = ['Thanh Long', 'Minh Đường', 'Thiên Hình', 'Chu Tước', 'Kim Quỹ', 'Bảo Quang',
    'Bạch Hổ', 'Ngọc Đường', 'Thiên Lao', 'Huyền Vũ', 'Tư Mệnh', 'Câu Trần'];
  var THAN_GOOD = [1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0];
  /* Chi khởi Thanh Long theo nhóm tháng âm: 1-7 Tý, 2-8 Dần, 3-9 Thìn, 4-10 Ngọ, 5-11 Thân, 6-12 Tuất */
  function thanhLongStartByMonth(lunarMonth) { return ((lunarMonth - 1) % 6) * 2; }
  /* Chi khởi Thanh Long (giờ) theo chi ngày: Dần/Thân Tý, Mão/Dậu Dần, Thìn/Tuất Thìn,
     Tỵ/Hợi Ngọ, Tý/Ngọ Thân, Sửu/Mùi Tuất */
  function thanhLongStartByDayChi(dayChiIdx) { return ((dayChiIdx + 4) % 6) * 2; }

  function canChiDay(date) {
    var jd = jdFromDate(date.getDate(), date.getMonth() + 1, date.getFullYear());
    var can = (jd + 9) % 10, chi = (jd + 1) % 12;
    return { can: CAN[can], chi: CHI[chi], canIdx: can, chiIdx: chi, text: CAN[can] + ' ' + CHI[chi] };
  }
  function canChiMonth(lunar) {
    var canYear = (lunar.y + 6) % 10;
    var can = (canYear * 2 + lunar.m + 1) % 10;
    var chi = (lunar.m + 1) % 12; /* tháng Giêng = Dần */
    return { can: CAN[can], chi: CHI[chi], text: CAN[can] + ' ' + CHI[chi] };
  }
  /* Thần trực ngày + hoàng đạo/hắc đạo */
  function dayStar(date) {
    var l = solarToLunar(date.getDate(), date.getMonth() + 1, date.getFullYear(), TZ);
    var start = thanhLongStartByMonth(l.m);
    var chiIdx = canChiDay(date).chiIdx;
    var idx = ((chiIdx - start) % 12 + 12) % 12;
    return { star: THAN[idx], good: !!THAN_GOOD[idx], lunar: l };
  }
  var HOUR_RANGES = ['23h–1h', '1h–3h', '3h–5h', '5h–7h', '7h–9h', '9h–11h',
    '11h–13h', '13h–15h', '15h–17h', '17h–19h', '19h–21h', '21h–23h'];
  function gioHoangDao(date) {
    var start = thanhLongStartByDayChi(canChiDay(date).chiIdx);
    var out = [];
    for (var chi = 0; chi < 12; chi++) {
      var idx = ((chi - start) % 12 + 12) % 12;
      if (THAN_GOOD[idx]) out.push({ chi: CHI[chi], range: HOUR_RANGES[chi], star: THAN[idx] });
    }
    return out;
  }
  /* Tiết khí (ngày dương lịch xấp xỉ hằng năm) */
  var TIET_KHI = [
    [1, 5, 'Tiểu Hàn'], [1, 20, 'Đại Hàn'], [2, 4, 'Lập Xuân'], [2, 19, 'Vũ Thủy'],
    [3, 6, 'Kinh Trập'], [3, 21, 'Xuân Phân'], [4, 5, 'Thanh Minh'], [4, 20, 'Cốc Vũ'],
    [5, 6, 'Lập Hạ'], [5, 21, 'Tiểu Mãn'], [6, 6, 'Mang Chủng'], [6, 21, 'Hạ Chí'],
    [7, 7, 'Tiểu Thử'], [7, 23, 'Đại Thử'], [8, 8, 'Lập Thu'], [8, 23, 'Xử Thử'],
    [9, 8, 'Bạch Lộ'], [9, 23, 'Thu Phân'], [10, 8, 'Hàn Lộ'], [10, 24, 'Sương Giáng'],
    [11, 8, 'Lập Đông'], [11, 22, 'Tiểu Tuyết'], [12, 7, 'Đại Tuyết'], [12, 22, 'Đông Chí']
  ];
  function tietKhi(date) {
    var m = date.getMonth() + 1, d = date.getDate(), cur = 'Đông Chí';
    TIET_KHI.forEach(function (t) { if (m > t[0] || (m === t[0] && d >= t[1])) cur = t[2]; });
    return cur;
  }
  /* Chi tuổi theo năm sinh */
  function chiOfYear(year) { return CHI[(year + 8) % 12]; }
  function chiIdxOfYear(year) { return (year + 8) % 12; }

  root.Lunar = {
    solarToLunar: solarToLunar, solarToLunarISO: solarToLunarISO,
    nextLunarAnniversary: nextLunarAnniversary, daysUntil: daysUntil,
    canChi: canChi, parseISO: parseISO, toISO: toISO, fmtLunar: fmtLunar, TZ: TZ,
    canChiDay: canChiDay, canChiMonth: canChiMonth, dayStar: dayStar,
    gioHoangDao: gioHoangDao, tietKhi: tietKhi, chiOfYear: chiOfYear, chiIdxOfYear: chiIdxOfYear
  };
})(typeof window !== 'undefined' ? window : this);
