/* Máy tính xưng hô dòng họ — 100% local, BFS trên đồ thị quan hệ */
(function (root) {
  'use strict';

  function byId(db, id) {
    for (var i = 0; i < db.members.length; i++) if (db.members[i].id === id) return db.members[i];
    return null;
  }

  /* Các bước kề: rel F=bố, M=mẹ, S=con trai, D=con gái, H=chồng, W=vợ */
  function neighbors(db, id) {
    var m = byId(db, id); if (!m) return [];
    var out = [];
    if (m.fatherId) out.push({ id: m.fatherId, rel: 'F' });
    if (m.motherId) out.push({ id: m.motherId, rel: 'M' });
    (m.spouseIds || []).forEach(function (sid) {
      var s = byId(db, sid); if (s) out.push({ id: sid, rel: s.gender === 'female' ? 'W' : 'H' });
    });
    db.members.forEach(function (c) {
      if (c.fatherId === id || c.motherId === id) out.push({ id: c.id, rel: c.gender === 'female' ? 'D' : 'S' });
    });
    return out;
  }

  /* Đường đi ngắn nhất từ fromId tới toId: mảng {rel, id} */
  function findPath(db, fromId, toId) {
    if (fromId === toId) return [];
    var prev = {}, q = [fromId], seen = {};
    seen[fromId] = 1;
    while (q.length) {
      var cur = q.shift();
      var nbs = neighbors(db, cur);
      for (var i = 0; i < nbs.length; i++) {
        var nb = nbs[i];
        if (seen[nb.id]) continue;
        seen[nb.id] = 1;
        prev[nb.id] = { from: cur, rel: nb.rel };
        if (nb.id === toId) {
          var path = [], at = toId;
          while (at !== fromId) { var p = prev[at]; path.unshift({ rel: p.rel, id: at }); at = p.from; }
          return path;
        }
        q.push(nb.id);
      }
    }
    return null;
  }

  function olderThan(db, xId, yId) {
    var x = byId(db, xId), y = byId(db, yId);
    if (x && y && x.dob && y.dob && x.dob !== y.dob) return x.dob < y.dob;
    return null;
  }

  var REL_WORD = { F: 'bố', M: 'mẹ', S: 'con trai', D: 'con gái', H: 'chồng', W: 'vợ' };

  /* Xưng hô: A gọi B là gì — steps là đường từ A tới B */
  function termFor(db, aId, steps) {
    var a = byId(db, aId);
    var b = steps.length ? byId(db, steps[steps.length - 1].id) : a;
    var r = steps.map(function (s) { return s.rel; }).join('');
    var sib = function (male) {
      var o = olderThan(db, b.id, aId);
      if (male) return o === null ? 'Anh/Em trai' : (o ? 'Anh trai' : 'Em trai');
      return o === null ? 'Chị/Em gái' : (o ? 'Chị gái' : 'Em gái');
    };
    var sibLaw = function (male, refId, side) {
      var o = olderThan(db, b.id, refId);
      var base = male ? (o === null ? 'Anh/Em' : (o ? 'Anh' : 'Em')) : (o === null ? 'Chị/Em' : (o ? 'Chị' : 'Em'));
      return base + ' ' + side;
    };
    var uncle = function () { // steps[1] là bố/mẹ của A, b là anh em của bố/mẹ
      var parent = byId(db, steps[1].id);
      var o = olderThan(db, b.id, parent.id);
      if (b.gender === 'female') return 'Cô';
      return o === null ? 'Bác/Chú' : (o ? 'Bác trai' : 'Chú');
    };
    var uncleWife = function () { // vợ của bác/chú
      var uncleNode = byId(db, steps[1].id), parent = byId(db, steps[0].id);
      var o = olderThan(db, uncleNode.id, parent.id);
      return o === null ? 'Bác gái/Thím' : (o ? 'Bác gái' : 'Thím');
    };
    var sisterHusband = function () { // steps = [F|M, D, H]: chồng của chị/em gái hay chồng của cô/dì?
      var dNode = byId(db, steps[1].id);
      var shared = dNode && ((a.fatherId && dNode.fatherId === a.fatherId) || (a.motherId && dNode.motherId === a.motherId));
      if (shared) return sibLaw(true, dNode.id, 'rể'); // chồng của chị/em gái
      return 'Chú'; // chồng của cô/dì
    };
    // anh chị em họ: con của bác/chú/cô/cậu/dì (đi lên 2 đời rồi xuống 2 đời)
    if (/^[FM]{2}[SD][SD]$/.test(r)) {
      var o = olderThan(db, b.id, aId);
      if (b.gender === 'female') return o === null ? 'Chị/Em họ' : (o ? 'Chị họ' : 'Em họ');
      return o === null ? 'Anh/Em họ' : (o ? 'Anh họ' : 'Em họ');
    }
    // anh em của ông bà -> gọi ông/bà
    if (/^[FM]{3}[SD]$/.test(r)) return b.gender === 'female' ? 'Bà' : 'Ông';
    switch (r) {
      case 'F': return 'Bố';
      case 'M': return 'Mẹ';
      case 'S': return 'Con trai';
      case 'D': return 'Con gái';
      case 'H': return 'Chồng';
      case 'W': return 'Vợ';
      case 'FF': return 'Ông nội';
      case 'FM': return 'Bà nội';
      case 'MF': return 'Ông ngoại';
      case 'MM': return 'Bà ngoại';
      case 'FS': return sib(true);
      case 'FD': return sib(false);
      case 'MS': return sib(true);
      case 'MD': return sib(false);
      case 'SS': return 'Cháu trai';
      case 'SD': return 'Cháu gái';
      case 'DS': return 'Cháu ngoại (trai)';
      case 'DD': return 'Cháu ngoại (gái)';
      case 'SH': return 'Con rể';
      case 'SW': return 'Con dâu';
      case 'DH': return 'Con rể';
      case 'DW': return 'Con dâu';
      case 'HF': return 'Bố vợ';
      case 'HM': return 'Mẹ vợ';
      case 'WF': return 'Bố chồng';
      case 'WM': return 'Mẹ chồng';
      case 'FW': return 'Mẹ kế';
      case 'MH': return 'Bố dượng';
      case 'FFF': return 'Cụ ông (bên nội)';
      case 'FFM': return 'Cụ bà (bên nội)';
      case 'MMF': return 'Cụ ông (bên ngoại)';
      case 'MMM': return 'Cụ bà (bên ngoại)';
      case 'FFS': case 'FMS': return uncle();
      case 'FFD': case 'FMD': return 'Cô';
      case 'MMS': case 'MFS': return 'Cậu';
      case 'MMD': case 'MFD': return 'Dì';
      case 'FSS': return 'Cháu trai';
      case 'FSD': return 'Cháu gái';
      case 'FDS': return 'Cháu ngoại (trai)';
      case 'FDD': return 'Cháu ngoại (gái)';
      case 'SSS': return 'Chắt trai';
      case 'SSD': return 'Chắt gái';
      case 'SSSS': case 'SSSD': return b.gender === 'female' ? 'Chút gái' : 'Chút trai';
      case 'SWS': case 'DHS': return 'Cháu trai';
      case 'SWD': case 'DHD': return 'Cháu gái';
      case 'SF': return a.gender === 'female' ? 'Chồng' : null;
      case 'DM': return a.gender === 'male' ? 'Vợ' : null;
      case 'SM': return 'Mẹ chồng';
      case 'DF': return 'Bố vợ';
      case 'FDH': case 'MDH': return sisterHusband();
      case 'FFDH': case 'MFDH': case 'MMDH': case 'FMDH': return 'Chú'; // chồng của cô/dì
      case 'FSW': case 'MSW': return r[0] === 'F' ? uncleWife() : 'Mợ'; // vợ của bác/chú, vợ của cậu
      case 'HFS': case 'WFS': return sibLaw(true, steps[0].id, r[0] === 'H' ? 'vợ' : 'chồng');
      case 'HFD': case 'WFD': return sibLaw(false, steps[0].id, r[0] === 'H' ? 'vợ' : 'chồng');
      case 'WS': case 'WD': return 'Con riêng của vợ';
      case 'HS': case 'HD': return 'Con riêng của chồng';
      default: return null;
    }
  }

  function describePath(steps) {
    return steps.map(function (s) { return REL_WORD[s.rel]; }).join(' của ');
  }

  /* Tổ tiên chung gần nhất (chỉ đi lên qua cha/mẹ) */
  function commonAncestor(db, aId, bId) {
    function upMap(start) {
      var dist = {}, q = [{ id: start, d: 0 }];
      dist[start] = 0;
      while (q.length) {
        var cur = q.shift(), m = byId(db, cur.id);
        if (!m) continue;
        [m.fatherId, m.motherId].forEach(function (pid) {
          if (pid && !(pid in dist)) { dist[pid] = cur.d + 1; q.push({ id: pid, d: cur.d + 1 }); }
        });
      }
      return dist;
    }
    var da = upMap(aId), dbb = upMap(bId), best = null, bestSum = 1e9;
    Object.keys(da).forEach(function (id) {
      if (id in dbb && da[id] + dbb[id] < bestSum && !(da[id] === 0 && dbb[id] === 0)) {
        bestSum = da[id] + dbb[id]; best = { id: id, distA: da[id], distB: dbb[id] };
      }
    });
    if (!best) return null;
    best.person = byId(db, best.id);
    return best;
  }

  function relationLabel(n) {
    if (n === 1) return 'trực hệ';
    if (n === 2) return 'cách 2 đời';
    return 'cách ' + n + ' đời';
  }

  root.Kinship = {
    findPath: findPath, termFor: termFor, describePath: describePath,
    commonAncestor: commonAncestor, relationLabel: relationLabel
  };
})(typeof window !== 'undefined' ? window : this);
