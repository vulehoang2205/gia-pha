/* Tầng dữ liệu Gia Phả — 100% localStorage, không mạng, không máy chủ */
(function (root) {
  'use strict';
  var KEY = 'giapha_db_v1';

  function uid() {
    return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function eid() {
    return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function blankDB() {
    return { version: 1, clanName: 'Dòng họ', members: [], events: [], funds: [], audit: [], proposals: [], createdAt: new Date().toISOString() };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blankDB();
      var db = JSON.parse(raw);
      if (!db || !Array.isArray(db.members)) return blankDB();
      db.events = db.events || [];
      db.funds = db.funds || [];
      db.audit = db.audit || [];
      db.proposals = db.proposals || [];
      db.branchConfirm = db.branchConfirm || {};
      db.clanName = db.clanName || 'Dòng họ';
      db.clanInfo = db.clanInfo || {};
      return db;
    } catch (e) { return blankDB(); }
  }

  function save(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (e) { return false; }
  }

  function storageSize() {
    try { return (localStorage.getItem(KEY) || '').length; } catch (e) { return 0; }
  }

  /* ---------- truy vấn ---------- */
  function byId(db, id) {
    for (var i = 0; i < db.members.length; i++) if (db.members[i].id === id) return db.members[i];
    return null;
  }

  function childrenOf(db, id) {
    return db.members.filter(function (m) { return m.fatherId === id || m.motherId === id; });
  }

  function spousesOf(db, person) {
    if (!person || !person.spouseIds) return [];
    return person.spouseIds.map(function (sid) { return byId(db, sid); }).filter(Boolean);
  }

  function parentsOf(db, person) {
    var out = [];
    if (person.fatherId) { var f = byId(db, person.fatherId); if (f) out.push(f); }
    if (person.motherId) { var m = byId(db, person.motherId); if (m) out.push(m); }
    return out;
  }

  function siblingsOf(db, person) {
    if (!person) return [];
    return db.members.filter(function (m) {
      return m.id !== person.id &&
        ((m.fatherId && m.fatherId === person.fatherId) || (m.motherId && m.motherId === person.motherId));
    });
  }

  /* Con thứ mấy trong anh chị em: ưu tiên thứ tự khai báo (siblingOrder),
     chưa khai thì xếp theo ngày sinh */
  function siblingSort(a, b) {
    var oa = a.siblingOrder || 0, ob = b.siblingOrder || 0;
    if (oa && ob && oa !== ob) return oa - ob;
    if (oa && !ob) return -1;
    if (!oa && ob) return 1;
    var da = a.dob || '9999', db2 = b.dob || '9999';
    if (da !== db2) return da < db2 ? -1 : 1;
    return a.name.localeCompare(b.name, 'vi');
  }
  function birthOrder(db, person) {
    if (!person) return null;
    if (person.siblingOrder) return person.siblingOrder;
    var sibs = siblingsOf(db, person).concat([person]);
    sibs.sort(siblingSort);
    var idx = sibs.findIndex(function (x) { return x.id === person.id; });
    return idx >= 0 ? idx + 1 : null;
  }
  /* Thứ tự trống tiếp theo trong anh chị em (khi thêm con mới) */
  function nextSiblingOrder(db, fatherId, motherId) {
    if (!fatherId && !motherId) return null;
    var sibs = db.members.filter(function (m) {
      return (fatherId && m.fatherId === fatherId) || (motherId && m.motherId === motherId);
    });
    var max = 0;
    sibs.forEach(function (m) { if (m.siblingOrder && m.siblingOrder > max) max = m.siblingOrder; });
    return Math.max(max, sibs.length) + 1;
  }
  function computeGenerations(db) {
    var gen = {}, byId = {};
    db.members.forEach(function (x) { gen[x.id] = 0; byId[x.id] = x; });
    /* Gốc dòng họ: không cha mẹ, và không phải vợ/chồng cưới vào
       (vợ/chồng của người có cha mẹ thì theo đời của người kia) */
    db.members.forEach(function (x) {
      if (x.fatherId || x.motherId) return;
      var marriedIn = (x.spouseIds || []).some(function (sid) {
        var s = byId[sid];
        return s && (s.fatherId || s.motherId);
      });
      if (!marriedIn) gen[x.id] = 1;
    });
    var changed = true, pass = 0;
    while (changed && pass < 50) {
      changed = false; pass++;
      db.members.forEach(function (x) {
        /* con theo cha/mẹ */
        var pg = Math.max(gen[x.fatherId] || 0, gen[x.motherId] || 0);
        if (pg && gen[x.id] < pg + 1) { gen[x.id] = pg + 1; changed = true; }
        /* vợ/chồng cưới vào (không cha mẹ trong phả) theo đời người kia */
        if (!x.fatherId && !x.motherId) {
          (x.spouseIds || []).forEach(function (sid) {
            if (gen[sid] && gen[x.id] !== gen[sid]) { gen[x.id] = gen[sid]; changed = true; }
          });
        }
      });
    }
    db.members.forEach(function (x) { if (!gen[x.id]) gen[x.id] = 1; });
    return gen;
  }

  function isDescendant(db, ancestorId, personId) {
    // personId có phải hậu duệ của ancestorId?
    var seen = {}, stack = [ancestorId];
    while (stack.length) {
      var cur = stack.pop();
      if (cur === personId) return true;
      if (seen[cur]) continue; seen[cur] = 1;
      childrenOf(db, cur).forEach(function (c) { stack.push(c.id); });
    }
    return false;
  }

  function canBeParent(db, childId, parentId) {
    if (!parentId || !childId || parentId === childId) return false;
    var p = byId(db, parentId); if (!p) return false;
    if (isDescendant(db, childId, parentId)) return false; // chống vòng lặp
    return true;
  }

  /* ---------- ghi ---------- */
  function addMember(db, data) {
    var m = {
      id: uid(), name: (data.name || '').trim(), gender: data.gender || 'male',
      alive: data.alive !== false, dob: data.dob || null, dod: data.dod || null,
      fatherId: data.fatherId || null, motherId: data.motherId || null,
      spouseIds: [], phone: data.phone || '', address: data.address || '',
      job: data.job || '', note: data.note || '', branch: data.branch || '',
      hometown: data.hometown || '', burial: data.burial || '', source: data.source || '',
      nickname: data.nickname || '', bio: data.bio || '',
      siblingOrder: data.siblingOrder || nextSiblingOrder(db, data.fatherId, data.motherId),
      avatar: data.avatar || null, createdAt: new Date().toISOString()
    };
    db.members.push(m);
    return m;
  }

  function updateMember(db, id, data) {
    var m = byId(db, id); if (!m) return null;
    ['name', 'gender', 'dob', 'dod', 'phone', 'address', 'job', 'note', 'branch', 'avatar', 'nickname', 'bio', 'siblingOrder', 'hometown', 'burial', 'source'].forEach(function (k) {
      if (data[k] !== undefined) m[k] = data[k];
    });
    if (data.alive !== undefined) m.alive = !!data.alive;
    if (data.fatherId !== undefined) m.fatherId = data.fatherId || null;
    if (data.motherId !== undefined) m.motherId = data.motherId || null;
    if (!m.alive && !m.dod) { /* giữ nguyên */ }
    if (m.alive) m.dod = null;
    return m;
  }

  function linkSpouses(db, idA, idB) {
    if (!idA || !idB || idA === idB) return;
    var a = byId(db, idA), b = byId(db, idB);
    if (!a || !b) return;
    a.spouseIds = a.spouseIds || []; b.spouseIds = b.spouseIds || [];
    if (a.spouseIds.indexOf(idB) < 0) a.spouseIds.push(idB);
    if (b.spouseIds.indexOf(idA) < 0) b.spouseIds.push(idA);
  }

  function unlinkSpouses(db, idA, idB) {
    var a = byId(db, idA), b = byId(db, idB);
    if (a && a.spouseIds) a.spouseIds = a.spouseIds.filter(function (x) { return x !== idB; });
    if (b && b.spouseIds) b.spouseIds = b.spouseIds.filter(function (x) { return x !== idA; });
  }

  function deleteMember(db, id) {
    var m = byId(db, id); if (!m) return false;
    (m.spouseIds || []).slice().forEach(function (sid) { unlinkSpouses(db, id, sid); });
    db.members.forEach(function (x) {
      if (x.fatherId === id) x.fatherId = null;
      if (x.motherId === id) x.motherId = null;
    });
    db.events = db.events.filter(function (e) { return e.memberId !== id; });
    db.members = db.members.filter(function (x) { return x.id !== id; });
    return true;
  }

  function addEvent(db, data) {
    var e = {
      id: eid(), title: (data.title || '').trim(), lunar: !!data.lunar,
      month: +data.month || 1, day: +data.day || 1, year: data.year || null,
      note: data.note || '', memberId: data.memberId || null
    };
    db.events.push(e); return e;
  }

  function updateEvent(db, id, data) {
    var e = null;
    db.events.forEach(function (x) { if (x.id === id) e = x; });
    if (!e) return null;
    ['title', 'month', 'day', 'year', 'note', 'memberId'].forEach(function (k) {
      if (data[k] !== undefined) e[k] = data[k];
    });
    if (data.lunar !== undefined) e.lunar = !!data.lunar;
    return e;
  }

  function deleteEvent(db, id) {
    db.events = db.events.filter(function (e) { return e.id !== id; });
  }

  /* Ngày giỗ tự sinh từ thành viên đã mất (tính theo âm lịch ngày mất) */
  function deathAnniversaries(db) {
    var out = [];
    db.members.forEach(function (m) {
      if (!m.alive && m.dod) {
        var l = root.Lunar.solarToLunarISO(m.dod);
        if (l) out.push({ memberId: m.id, name: m.name, dod: m.dod, lunarM: l.m, lunarD: l.d, lunarLeap: l.leap });
      }
    });
    return out;
  }

  function exportJSON(db) {
    return JSON.stringify({ app: 'giapha', version: 1, exportedAt: new Date().toISOString(), data: db }, null, 2);
  }

  /* Thống kê tiện ích: đinh nam/nữ, con dâu, con rể, cháu ngoại
     - con dâu/rể: không có cha mẹ trong cây, nhưng vợ/chồng là người trong họ
       (cặp thủy tổ cùng không cha mẹ thì không tính là dâu/rể)
     - cháu ngoại: con của con gái trong họ mà cha không phải người trong họ */
  function clanStats(db) {
    var byId = {};
    db.members.forEach(function (m) { byId[m.id] = m; });
    function hasParents(m) { return !!(m.fatherId || m.motherId); }
    function married(m) { return (m.spouseIds || []).length > 0; }
    function marriedIn(m) {
      if (!married(m) || hasParents(m)) return false;
      return (m.spouseIds || []).some(function (sid) { var s = byId[sid]; return s && hasParents(s); });
    }
    var male = 0, female = 0, conDau = 0, conRe = 0, chauNgoai = 0;
    var conReIds = {};
    db.members.forEach(function (m) {
      if (m.gender === 'female') female++; else male++;
      if (marriedIn(m)) {
        if (m.gender === 'female') conDau++;
        else { conRe++; conReIds[m.id] = 1; }
      }
    });
    db.members.forEach(function (m) {
      var mo = m.motherId && byId[m.motherId];
      if (!mo) return;
      var moBlood = hasParents(mo) || !married(mo); // mẹ là người trong họ
      var fa = m.fatherId && byId[m.fatherId];
      var faOutsider = !fa || conReIds[fa.id];
      if (moBlood && faOutsider) chauNgoai++;
    });
    return { male: male, female: female, conDau: conDau, conRe: conRe, chauNgoai: chauNgoai };
  }

  function importJSON(text) {
    var obj = JSON.parse(text);
    var db = obj && obj.data ? obj.data : obj;
    if (!db || !Array.isArray(db.members)) throw new Error('Tệp không đúng định dạng dữ liệu Gia Phả.');
    db.events = db.events || [];
    db.funds = db.funds || [];
    db.audit = db.audit || [];
    db.proposals = db.proposals || [];
    db.branchConfirm = db.branchConfirm || {};
    db.clanName = db.clanName || 'Dòng họ';
    db.clanInfo = db.clanInfo || {};
    db.version = 1;
    return db;
  }

  /* ---------- Chống trùng người ---------- */
  function normName(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function yearOf(d) { var m = /(\d{4})/.exec(d || ''); return m ? m[1] : ''; }

  /* Điểm giống nhau 0–100 giữa 2 hồ sơ (a: người đã có, b: dữ liệu sắp nhập) */
  function dupScore(a, b) {
    var na = normName(a.name), nb = normName(b.name);
    if (!na || !nb) return 0;
    var s = 0;
    if (na === nb) s += 50;
    else if (na.length >= 3 && nb.length >= 3 && (na.indexOf(nb) >= 0 || nb.indexOf(na) >= 0)) s += 25;
    else {
      // tên tự/hiệu trùng tên chính của người kia cũng đáng ngờ
      var ka = normName(a.nickname), kb = normName(b.nickname);
      if ((ka && ka === nb) || (kb && kb === na)) s += 30;
      else return 0;
    }
    if (a.dob && b.dob && a.dob === b.dob) s += 30;
    else { var ya = yearOf(a.dob), yb = yearOf(b.dob); if (ya && yb && ya === yb) s += 15; }
    if (a.gender && b.gender && a.gender === b.gender) s += 5;
    var da = yearOf(a.dod), db2 = yearOf(b.dod);
    if (da && db2 && da === db2) s += 5;
    // cùng bố hoặc cùng mẹ -> rất dễ là một người nhập 2 lần
    if (b.fatherId && a.fatherId === b.fatherId) s += 15;
    if (b.motherId && a.motherId === b.motherId) s += 15;
    if (a.phone && b.phone && a.phone.replace(/\D/g, '') === b.phone.replace(/\D/g, '')) s += 20;
    return Math.min(s, 100);
  }
  /* Ứng viên trùng với dữ liệu sắp nhập (bỏ qua chính người đang sửa) */
  function dupCandidates(db, data, excludeId) {
    return db.members.filter(function (m) { return m.id !== excludeId; })
      .map(function (m) { return { member: m, score: dupScore(m, data) }; })
      .filter(function (c) { return c.score >= 50; })
      .sort(function (x, y) { return y.score - x.score; })
      .slice(0, 5);
  }
  /* Quét toàn cây: các cặp nghi trùng */
  function dupPairs(db) {
    var out = [], ms = db.members;
    for (var i = 0; i < ms.length; i++) {
      for (var j = i + 1; j < ms.length; j++) {
        var s = dupScore(ms[i], ms[j]);
        if (s >= 55) out.push({ a: ms[i], b: ms[j], score: s });
      }
    }
    return out.sort(function (x, y) { return y.score - x.score; }).slice(0, 30);
  }

  /* Gộp 2 hồ sơ thành 1: giữ keep, lấy thông tin còn thiếu từ drop,
     chuyển toàn bộ quan hệ (con, vợ/chồng, sự kiện) sang keep */
  function mergeMembers(db, keepId, dropId) {
    var keep = byId(db, keepId), drop = byId(db, dropId);
    if (!keep || !drop || keepId === dropId) return null;
    ['gender', 'dob', 'dod', 'phone', 'address', 'job', 'note', 'branch', 'nickname', 'bio', 'avatar', 'siblingOrder', 'fatherId', 'motherId', 'hometown', 'burial', 'source'].forEach(function (k) {
      if ((keep[k] === '' || keep[k] === null || keep[k] === undefined) && drop[k]) keep[k] = drop[k];
    });
    if (keep.alive && !drop.alive) { keep.alive = false; keep.dod = keep.dod || drop.dod; }
    db.members.forEach(function (x) {
      if (x.fatherId === dropId) x.fatherId = keepId;
      if (x.motherId === dropId) x.motherId = keepId;
      if (x.id === keepId && (x.fatherId === keepId || x.motherId === keepId)) { x.fatherId = null; x.motherId = null; }
    });
    var sp = {};
    (keep.spouseIds || []).concat(drop.spouseIds || []).forEach(function (sid) {
      if (sid && sid !== keepId && sid !== dropId) sp[sid] = 1;
    });
    keep.spouseIds = Object.keys(sp);
    db.members.forEach(function (x) {
      x.spouseIds = (x.spouseIds || []).map(function (sid) { return sid === dropId ? keepId : sid; })
        .filter(function (sid, i, arr) { return sid !== x.id && arr.indexOf(sid) === i; });
    });
    db.events.forEach(function (e) { if (e.memberId === dropId) e.memberId = keepId; });
    db.members = db.members.filter(function (x) { return x.id !== dropId; });
    return keep;
  }

  /* ---------- Nhật ký thay đổi (ai sửa gì) ---------- */
  function auditPush(db, entry) {
    db.audit = db.audit || [];
    entry.id = uid();
    entry.at = Date.now();
    db.audit.push(entry);
    while (db.audit.length > 500) db.audit.shift();
    return entry;
  }

  /* ---------- Xác nhận thông tin theo chi ---------- */
  function branchList(db) {
    var map = {};
    db.members.forEach(function (m) {
      var b = (m.branch || '').trim();
      if (!b) return;
      if (!map[b]) map[b] = { branch: b, count: 0 };
      map[b].count++;
    });
    return Object.keys(map).sort(function (a, b) { return a.localeCompare(b, 'vi'); })
      .map(function (b) { return map[b]; });
  }
  /* Trạng thái xác nhận 1 chi: chưa xác nhận / đã xác nhận / có sửa sau xác nhận */
  function branchStatus(db, branch) {
    var conf = (db.branchConfirm || {})[branch];
    if (!conf) return { state: 'none' };
    var changed = (db.audit || []).some(function (e) {
      return e.at > conf.at && e.branch === branch &&
        ['add', 'edit', 'delete', 'merge', 'approve'].indexOf(e.action) >= 0;
    });
    return { state: changed ? 'stale' : 'ok', by: conf.by, at: conf.at };
  }

  root.Store = {
    load: load, save: save, storageSize: storageSize,
    byId: byId, childrenOf: childrenOf, spousesOf: spousesOf, parentsOf: parentsOf, siblingsOf: siblingsOf,
    birthOrder: birthOrder, clanStats: clanStats, siblingSort: siblingSort, nextSiblingOrder: nextSiblingOrder,
    dupScore: dupScore, dupCandidates: dupCandidates, dupPairs: dupPairs, mergeMembers: mergeMembers,
    auditPush: auditPush, branchList: branchList, branchStatus: branchStatus,
    computeGenerations: computeGenerations, isDescendant: isDescendant, canBeParent: canBeParent,
    addMember: addMember, updateMember: updateMember, deleteMember: deleteMember,
    linkSpouses: linkSpouses, unlinkSpouses: unlinkSpouses,
    addEvent: addEvent, updateEvent: updateEvent, deleteEvent: deleteEvent,
    deathAnniversaries: deathAnniversaries, exportJSON: exportJSON, importJSON: importJSON,
    uid: uid
  };
})(typeof window !== 'undefined' ? window : this);
