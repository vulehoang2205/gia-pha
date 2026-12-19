/* Gia Phả — service worker: offline-first, chỉ cache file của app */
var CACHE = 'giapha-v89';
var FILES = [
  './', 'index.html', 'app.html', 'xem-ho.html', 'demo.html', 'danh-ba.html', 'admin.html', 'privacy.html', 'terms.html', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  'img/hero-tree.jpg', 'img/hero-family.jpg', 'img/lich-viec-ho.jpg', 'img/tong-quan.jpg',
  'css/style.css', 'css/site.css', 'css/chatbot.css',
  'js/lunar.js', 'js/store.js', 'js/kinship.js', 'js/gallery.js', 'js/qrcode.min.js',
  'js/firebase-config.js', 'js/cloud.js', 'js/clan.js',
  'js/tree.js', 'js/sample.js', 'js/gedcom.js', 'js/pdfimport.js', 'js/chatbot.js', 'js/vankhan.js', 'js/anticopy.js', 'js/app.js', 'js/app2.js'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // không cache Google Fonts v.v.
  e.respondWith(
    caches.match(e.request).then(function (hit) { return hit || fetch(e.request); })
  );
});
