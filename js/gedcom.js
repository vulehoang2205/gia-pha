/* GEDCOM 5.5.1 nhập/xuất — chuẩn trao đổi dữ liệu gia phả quốc tế */
(function (root) {
  'use strict';

  var MONTHS = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
  var MONTHS_R = { '01': 'JAN', '02': 'FEB', '03': 'MAR', '04': 'APR', '05': 'MAY', '06': 'JUN', '07': 'JUL', '08': 'AUG', '09': 'SEP', '10': 'OCT', '11': 'NOV', '12': 'DEC' };

  function isoToGed(iso) {
    if (!iso) return null;
    var p = String(iso).slice(0, 10).split('-');
    if (p.length < 3 || !MONTHS_R[p[1]]) return null;
    return (+p[2]) + ' ' + MONTHS_R[p[1]] + ' ' + p[0];
  }
  function gedToIso(s) {
    if (!s) return null;
    var p = String(s).trim().toUpperCase().split(/\s+/);
    if (p.length < 3 || !MONTHS[p[1]]) return null;
    return p[2] + '-' + MONTHS[p[1]] + '-' + ('0' + parseInt(p[0], 10)).slice(-2);
  }

  /* ---------- XUẤT ---------- */
  function exp(db) {
    var L = [], idx = {}, n = 0;
    var byId = {};
    db.members.forEach(function (m) { idx[m.id] = ++n; byId[m.id] = m; });
    function ref(id) { return '@I' + idx[id] + '@'; }

    L.push('0 HEAD', '1 SOUR GiaPha', '2 VERS 1.0', '2 NAME Gia Pha - So gia pha dien tu',
      '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8');

    var famOfChild = {};
    /* Gom con theo cặp (cha, mẹ) */
    var groups = {};
    db.members.forEach(function (c) {
      var f = c.fatherId || '', m = c.motherId || '';
      if (!f && !m) return;
      var key = f + '|' + m;
      (groups[key] = groups[key] || []).push(c.id);
    });
    var famN = 0, famLines = [], famChild = {};
    Object.keys(groups).forEach(function (key) {
      var ps = key.split('|'), kids = groups[key];
      famN++;
      var fr = '@F' + famN + '@', fl = ['0 ' + fr + ' FAM'];
      var husb = null, wife = null;
      ps.forEach(function (pid) {
        var p = pid && byId[pid];
        if (!p) return;
        if (p.gender === 'female') wife = p; else if (!husb) husb = p;
      });
      if (husb) fl.push('1 HUSB ' + ref(husb.id));
      if (wife) fl.push('1 WIFE ' + ref(wife.id));
      kids.forEach(function (cid) { fl.push('1 CHIL ' + ref(cid)); famChild[cid] = fr; });
      famLines.push(fl.join('\n'));
    });

    db.members.forEach(function (m) {
      L.push('0 ' + ref(m.id) + ' INDI');
      L.push('1 NAME ' + String(m.name || '').replace(/\//g, '').trim());
      L.push('1 SEX ' + (m.gender === 'female' ? 'F' : 'M'));
      if (m.nickname) L.push('1 NICK ' + String(m.nickname).slice(0, 60));
      var bd = isoToGed(m.dob);
      if (bd) { L.push('1 BIRT'); L.push('2 DATE ' + bd); }
      if (!m.alive) {
        L.push('1 DEAT');
        var dd = isoToGed(m.dod);
        if (dd) L.push('2 DATE ' + dd);
      }
      if (m.job) L.push('1 OCCU ' + String(m.job).slice(0, 90));
      if (m.note) L.push('1 NOTE ' + String(m.note).slice(0, 200).replace(/\n/g, ' '));
      if (famChild[m.id]) L.push('1 FAMC ' + famChild[m.id]);
    });
    famLines.forEach(function (fl) { L.push(fl); });
    L.push('0 TRLR');
    return L.join('\n');
  }

  /* ---------- NHẬP ---------- */
  function parse(text) {
    var lines = String(text).split(/\r?\n/);
    var indis = {}, fams = {}, cur = null, curFam = null, pendingDate = null;
    lines.forEach(function (raw) {
      var m = raw.match(/^(\d+)\s+(?:(@[^@]+@)\s+)?(\S+)(?:\s+(.*))?$/);
      if (!m) return;
      var lv = +m[1], ptr = m[2], tag = m[3], val = (m[4] || '').trim();
      if (lv === 0) {
        pendingDate = null;
        if (ptr && tag === 'INDI') { cur = { _key: ptr }; indis[ptr] = cur; curFam = null; }
        else if (ptr && tag === 'FAM') { curFam = { _key: ptr, chil: [] }; fams[ptr] = curFam; cur = null; }
        else { cur = null; curFam = null; }
        return;
      }
      if (cur && lv === 1) {
        pendingDate = null;
        if (tag === 'NAME') cur.name = val.replace(/\//g, ' ').replace(/\s+/g, ' ').trim();
        else if (tag === 'SEX') cur.gender = (val.toUpperCase() === 'F' ? 'female' : 'male');
        else if (tag === 'NICK') cur.nickname = val;
        else if (tag === 'OCCU') cur.job = val;
        else if (tag === 'NOTE') cur.note = (cur.note ? cur.note + ' ' : '') + val;
        else if (tag === 'BIRT') pendingDate = 'dob';
        else if (tag === 'DEAT') { cur.alive = false; pendingDate = 'dod'; }
      } else if (cur && lv === 2 && tag === 'DATE' && pendingDate) {
        cur[pendingDate] = gedToIso(val); pendingDate = null;
      } else if (curFam && lv === 1) {
        if (tag === 'HUSB') curFam.husb = val;
        else if (tag === 'WIFE') curFam.wife = val;
        else if (tag === 'CHIL') curFam.chil.push(val);
      }
    });
    var members = [];
    Object.keys(indis).forEach(function (k) {
      var s = indis[k];
      members.push({
        _key: k, name: s.name || 'Không tên', gender: s.gender || 'male',
        alive: s.alive !== false, dob: s.dob || null, dod: s.dod || null,
        _fatherKey: null, _motherKey: null, _spouseKeys: [],
        nickname: s.nickname || '', job: s.job || '', note: s.note || ''
      });
    });
    var byKey = {};
    members.forEach(function (m) { byKey[m._key] = m; });
    Object.keys(fams).forEach(function (k) {
      var f = fams[k];
      var h = f.husb && byKey[f.husb], w = f.wife && byKey[f.wife];
      if (h && w) { h._spouseKeys.push(w._key); w._spouseKeys.push(h._key); }
      f.chil.forEach(function (ck) {
        var c = byKey[ck]; if (!c) return;
        if (h) { if (h.gender === 'female') c._motherKey = c._motherKey || h._key; else c._fatherKey = c._fatherKey || h._key; }
        if (w) { if (w.gender === 'female') c._motherKey = c._motherKey || w._key; else c._fatherKey = c._fatherKey || w._key; }
      });
    });
    return members;
  }

  root.Gedcom = { export: exp, parse: parse };
})(typeof window !== 'undefined' ? window : global);
