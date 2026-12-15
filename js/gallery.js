/* Thư viện ảnh/tư liệu dòng họ — lưu IndexedDB (không tốn localStorage 5MB) */
(function (root) {
  'use strict';
  var DB_NAME = 'giapha_gallery', STORE = 'photos', dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbp;
  }

  function tx(mode) { return open().then(function (d) { return d.transaction(STORE, mode).objectStore(STORE); }); }
  function req2pr(req) {
    return new Promise(function (res, rej) { req.onsuccess = function () { res(req.result); }; req.onerror = function () { rej(req.error); }; });
  }

  function uid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* Nén ảnh về JPEG tối đa maxPx */
  function compressImage(file, maxPx, quality) {
    maxPx = maxPx || 1200;
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', quality || 0.82));
        URL.revokeObjectURL(img.src);
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  var Gallery = {
    add: function (item) {
      item.id = item.id || uid();
      item.createdAt = item.createdAt || new Date().toISOString();
      return tx('readwrite').then(function (s) { return req2pr(s.put(item)); }).then(function () { return item; });
    },
    list: function () {
      return tx('readonly').then(function (s) { return req2pr(s.getAll()); }).then(function (arr) {
        return (arr || []).sort(function (a, b) { return (b.createdAt || '') < (a.createdAt || '') ? -1 : 1; });
      });
    },
    remove: function (id) { return tx('readwrite').then(function (s) { return req2pr(s.delete(id)); }); },
    clear: function () { return tx('readwrite').then(function (s) { return req2pr(s.clear()); }); },
    count: function () { return tx('readonly').then(function (s) { return req2pr(s.count()); }); },
    compressImage: compressImage
  };

  root.Gallery = Gallery;
})(typeof window !== 'undefined' ? window : this);
