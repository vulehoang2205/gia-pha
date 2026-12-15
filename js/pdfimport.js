/* Nhập danh sách thành viên từ PDF (PDF có chữ) — trích chữ bằng pdf.js (CDN, tải khi cần),
   phân tích họ tên/năm sinh/năm mất/đời/quan hệ, người dùng xem trước rồi mới nhập. */
(function (root) {
  'use strict';
  var CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';

  function loadPdfJs(cb, onErr) {
    if (root.pdfjsLib) return cb();
    var s = document.createElement('script');
    s.src = CDN + 'pdf.min.js';
    s.onload = function () {
      try { root.pdfjsLib.GlobalWorkerOptions.workerSrc = CDN + 'pdf.worker.min.js'; } catch (e) {}
      cb();
    };
    s.onerror = function () { if (onErr) onErr(); };
    document.head.appendChild(s);
  }

  /* Trích các dòng chữ theo vị trí: mỗi dòng là mảng đoạn (cell) tách theo khoảng cách ngang */
  function extractLines(file) {
    return file.arrayBuffer().then(function (buf) {
      return root.pdfjsLib.getDocument({ data: buf }).promise;
    }).then(function (pdf) {
      var lines = [], chain = Promise.resolve();
      var totalChars = 0;
      for (var p = 1; p <= pdf.numPages; p++) {
        (function (pageNo) {
          chain = chain.then(function () { return pdf.getPage(pageNo); }).then(function (page) {
            return page.getTextContent();
          }).then(function (tc) {
            var rows = {};
            tc.items.forEach(function (it) {
              if (!it.str || !it.str.trim()) return;
              totalChars += it.str.length;
              var y = Math.round(it.transform[5] / 3) * 3;
              (rows[y] = rows[y] || []).push({ x: it.transform[4], w: it.width || 0, str: it.str });
            });
            Object.keys(rows).map(Number).sort(function (a, b) { return b - a; }).forEach(function (y) {
              var items = rows[y].sort(function (a, b) { return a.x - b.x; });
              var cells = [], cellXs = [], cur = '', curX = null, lastEnd = null;
              items.forEach(function (it) {
                if (lastEnd !== null && it.x - lastEnd > 18) { cells.push(cur.trim()); cellXs.push(curX); cur = ''; curX = null; }
                else if (cur && !cur.endsWith(' ') && !it.str.startsWith(' ')) cur += ' ';
                if (curX === null) curX = it.x;
                cur += it.str;
                lastEnd = it.x + it.w;
              });
              if (cur.trim()) { cells.push(cur.trim()); cellXs.push(curX); }
              if (cells.length) lines.push({ page: pageNo, cells: cells, cellXs: cellXs, text: cells.join(' | ') });
            });
          });
        })(p);
      }
      return chain.then(function () { return { lines: lines, totalChars: totalChars, pages: pdf.numPages }; });
    });
  }

  /* ---------- phân tích ---------- */
  function isNameWord(w) {
    if (!w || /\d/.test(w)) return false;
    var first = w.charAt(0), rest = w.slice(1);
    return first === first.toUpperCase() && first !== first.toLowerCase() &&
      rest === rest.toLowerCase();
  }
  var STOP_WORDS = { 'Đời': 1, 'Chi': 1, 'Nhánh': 1, 'Trang': 1, 'Gia': 1, 'Phả': 1, 'Danh': 1, 'Sách': 1,
    'Họ': 1, 'Tên': 1, 'Sinh': 1, 'Mất': 1, 'Năm': 1, 'Ông': 1, 'Bà': 1, 'Cụ': 1, 'Con': 1, 'Vợ': 1,
    'Chồng': 1, 'Cha': 1, 'Mẹ': 1, 'Giới': 1, 'Tính': 1, 'Ghi': 1, 'Chú': 1, 'STT': 1, 'Thứ': 1 };

  function findName(text) {
    var words = text.replace(/[|,;:()]/g, ' ').split(/\s+/).filter(Boolean);
    var best = null;
    for (var i = 0; i < words.length; i++) {
      if (!isNameWord(words[i]) || STOP_WORDS[words[i]]) continue;
      var j = i;
      while (j < words.length && isNameWord(words[j]) && !STOP_WORDS[words[j]] && j - i < 5) j++;
      if (j - i >= 2 && (!best || j - i > best.len)) best = { name: words.slice(i, j).join(' '), len: j - i, at: i };
      i = j - 1;
    }
    return best ? best.name : null;
  }
  function yearsIn(text) {
    var out = {}, m;
    if ((m = /\((\d{4})\s*[-–—]\s*(\d{4})\)/.exec(text)) || (m = /\b(\d{4})\s*[-–—]\s*(\d{4})\b/.exec(text))) {
      out.dob = m[1]; out.dod = m[2]; return out;
    }
    if ((m = /sinh[^0-9]{0,12}(\d{4})/i.exec(text))) out.dob = m[1];
    if ((m = /(?:mất|mât|†|tạ thế|qua đời)[^0-9]{0,12}(\d{4})/i.exec(text))) out.dod = m[1];
    if (!out.dob && (m = /\((\d{4})\s*[-–—]\s*\)/.exec(text))) out.dob = m[1];
    if (!out.dob && !out.dod) {
      var all = text.match(/\b(1[5-9]\d\d|20\d\d)\b/g);
      if (all && all.length === 1) out.dob = all[0];
      else if (all && all.length >= 2) { out.dob = all[0]; out.dod = all[1]; }
    }
    return out;
  }
  function relName(text, labels) {
    for (var i = 0; i < labels.length; i++) {
      var idx = text.toLowerCase().indexOf(labels[i]);
      if (idx >= 0) {
        var rest = text.slice(idx + labels[i].length).replace(/^[\s:：\-–—]+/, '');
        var n = findName(rest.split(/[|;,()]/)[0]);
        if (n) return n;
      }
    }
    return null;
  }
  function guessGender(name, text) {
    var t = ' ' + text.toLowerCase() + ' ';
    if (/\b(vợ|bà|cụ bà|nữ|con gái)\b/.test(t)) return 'female';
    if (/\b(chồng|ông|cụ ông|nam|con trai)\b/.test(t)) return 'male';
    if (/\bThị\b/.test(name)) return 'female';
    if (/\bVăn\b/.test(name)) return 'male';
    return 'male';
  }

  var COL_LABELS = [
    ['fatherName', /^(cha|bố|phụ thân|tên cha|họ tên cha)$/i],
    ['motherName', /^(mẹ|mẫu thân|tên mẹ|họ tên mẹ)$/i],
    ['spouseName', /^(vợ|chồng|vợ\/chồng|phối ngẫu)$/i],
    ['dobYear', /^(năm sinh|sinh năm|sinh)$/i],
    ['dodYear', /^(năm mất|mất năm|mất|năm tạ thế)$/i],
    ['gender', /^(giới tính|phái)$/i],
    ['gen', /^(đời|thế hệ)$/i]
  ];
  function headerMap(ln) {
    var cols = [], hits = 0;
    ln.cells.forEach(function (cell, idx) {
      var c = cell.trim().toLowerCase(), field = null;
      COL_LABELS.forEach(function (pair) { if (pair[1].test(c)) field = pair[0]; });
      if (/họ (và )?tên|^tên$/.test(c)) field = 'name';
      if (field) { cols.push({ x: ln.cellXs[idx], field: field }); hits++; }
    });
    return hits >= 2 ? cols : null;
  }
  function fieldAtX(cols, x) {
    var best = null, bestD = 60;
    cols.forEach(function (col) {
      var d = Math.abs(col.x - x);
      if (d < bestD) { bestD = d; best = col.field; }
    });
    return best;
  }

  function parseLines(lines) {
    var people = [], curGen = null, colMap = null;
    lines.forEach(function (ln) {
      var hm = headerMap(ln);
      if (hm) { colMap = hm; return; }
      var text = ln.text;
      var gm = /đời\s*(?:thứ\s*)?(\d{1,2})\b/i.exec(text);
      var name = null;
      /* ưu tiên cell đầu tiên chứa tên (bảng) */
      for (var c = 0; c < ln.cells.length && !name; c++) {
        var cellName = findName(ln.cells[c].replace(/^\d+[.)]\s*/, ''));
        if (cellName && ln.cells[c].length < 60) name = cellName;
      }
      if (!name) name = findName(text.replace(/^\d+[.)]\s*/, ''));
      var isHeading = gm && (!name || text.length < 40);
      if (isHeading) { curGen = +gm[1]; if (!name) return; }
      if (!name) return;
      /* bỏ dòng tiêu đề cột / mục lục */
      if (/họ (và )?tên|danh sách|mục lục/i.test(text) && !yearsIn(text).dob) return;
      var yr = yearsIn(text);
      var p = {
        name: name,
        gender: guessGender(name, text),
        dobYear: yr.dob || '', dodYear: yr.dod || '',
        gen: gm ? +gm[1] : curGen,
        fatherName: relName(text, ['con ông', 'cha:', 'cha :', 'bố:', 'bố :', 'phụ thân']),
        motherName: relName(text, ['con bà', 'mẹ:', 'mẹ :', 'mẫu thân']),
        spouseName: relName(text, ['vợ:', 'vợ :', 'chồng:', 'chồng :', 'phối ngẫu', 'vợ là', 'chồng là']),
        note: '', raw: text, page: ln.page
      };
      if (colMap) {
        ln.cells.forEach(function (cell, idx) {
          var field = fieldAtX(colMap, ln.cellXs[idx]);
          if (!field || field === 'name' || !cell.trim()) return;
          if (field === 'gender') p.gender = /nữ|female/i.test(cell) ? 'female' : 'male';
          else if (field === 'gen') { var gv = parseInt(cell, 10); if (gv) p.gen = gv; }
          else if (field === 'dobYear' || field === 'dodYear') {
            var yv = /(\d{4})/.exec(cell); if (yv) p[field] = yv[1];
          } else if (!p[field]) p[field] = findName(cell) || cell.trim();
        });
      }
      if (p.fatherName === name) p.fatherName = null;
      if (p.motherName === name) p.motherName = null;
      if (p.spouseName === name) p.spouseName = null;
      people.push(p);
    });
    return people;
  }

  root.PdfImport = { loadPdfJs: loadPdfJs, extractLines: extractLines, parseLines: parseLines };
})(typeof window !== 'undefined' ? window : this);
