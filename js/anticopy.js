/* Chống sao chép cơ bản — Gia Phả (giaphadongho.io.vn)
   Chặn chuột phải, bôi đen/copy ngoài ô nhập, kéo thả ảnh, phím xem nguồn.
   Ô nhập liệu vẫn gõ/copy bình thường để không cản người dùng thật. */
(function () {
  'use strict';
  function inField(e) {
    var t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  }
  document.addEventListener('contextmenu', function (e) { if (!inField(e)) e.preventDefault(); });
  document.addEventListener('copy', function (e) { if (!inField(e)) e.preventDefault(); });
  document.addEventListener('cut', function (e) { if (!inField(e)) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) {
    if (e.target && e.target.tagName === 'IMG') e.preventDefault();
  });
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ['u', 's'].indexOf(k) >= 0) e.preventDefault();
    if (e.key === 'F12') e.preventDefault();
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].indexOf(k) >= 0) e.preventDefault();
  });
  var st = document.createElement('style');
  st.textContent = 'body{-webkit-touch-callout:none}img{-webkit-user-drag:none}';
  document.head.appendChild(st);
  console.log('%c🏛️ Gia Phả — giaphadongho.io.vn\n© 2026 Vũ Lê Hoàng. Mã nguồn thuộc bản quyền, nghiêm cấm sao chép.',
    'color:#a63a2b;font-size:14px;font-weight:bold');
})();
