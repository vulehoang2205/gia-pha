/* Thủ Từ — chatbot hướng dẫn sử dụng web Gia Phả. Xưng hô lễ phép, không cần backend. */
(function () {
  'use strict';

  var PAGE = location.pathname.indexOf('app.html') >= 0 ? 'app'
    : location.pathname.indexOf('xem-ho.html') >= 0 ? 'public' : 'landing';

  /* Chuẩn hoá để so khớp không dấu */
  function norm(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  }

  /* Kho tri thức: từ khoá (không dấu) -> câu trả lời lễ phép */
  var KB = [
    { k: ['dang ky', 'tao tai khoan', 'lap tai khoan', 'dang ki'],
      a: 'Dạ, để dùng app anh/chị bấm «Đăng ký», nhập email và mật khẩu từ 6 ký tự trở lên là xong ạ — miễn phí. Có tài khoản thì dữ liệu được đồng bộ lên cloud, mở máy nào cũng giống nhau ạ.' },
    { k: ['dang nhap', 'login', 'sign in'],
      a: 'Dạ, anh/chị bấm nút «Đăng nhập / Đăng ký», nhập email và mật khẩu đã tạo là vào được ngay ạ. Quên mật khẩu thì bấm «Quên mật khẩu?» để nhận link đặt lại qua email ạ.' },
    { k: ['quen mat khau', 'mat khau'],
      a: 'Dạ, ở màn hình đăng nhập anh/chị bấm «Quên mật khẩu?», nhập email đã đăng ký, hệ thống sẽ gửi link đặt lại mật khẩu ạ.' },
    { k: ['dong bo', 'cloud', 'nhieu may', 'nhieu thiet bi'],
      a: 'Dạ, chỉ cần đăng nhập cùng một tài khoản trên các máy, dữ liệu sẽ tự đồng bộ lên cloud sau vài giây. Máy nào cũng thấy cây mới nhất, không lo mất ạ.' },
    { k: ['them thanh vien', 'them nguoi', 'them ong', 'them ba', 'them bo', 'them me', 'nhap lieu'],
      a: 'Dạ, anh/chị vào tab «👥 Thành viên», bấm nút «➕ Thêm thành viên», điền họ tên, ngày sinh, rồi chọn quan hệ (con của ai, vợ/chồng của ai) — cây sẽ tự xếp đúng đời ạ. Nếu có danh sách sẵn, tab «💾 Sao lưu» có mục «Nhập từ Excel/CSV» cho nhanh ạ.' },
    { k: ['sua', 'chinh sua', 'cap nhat thong tin'],
      a: 'Dạ, trong tab «👥 Thành viên», anh/chị bấm vào tên người cần sửa, chọn «Sửa» để cập nhật, hoặc «Xóa» nếu muốn gỡ khỏi cây ạ.' },
    { k: ['xoa thanh vien', 'xoa nguoi', 'go ten'],
      a: 'Dạ, trong tab «👥 Thành viên», bấm vào tên người cần xóa rồi chọn «Xóa» ạ. Em nhắc nhẹ: nên sao lưu trước ở tab «💾 Sao lưu» cho chắc ạ.' },
    { k: ['cay gia pha', 'so do cay', 'xem cay', 'pha do'],
      a: 'Dạ, tab «🌳 Cây gia phả» vẽ toàn bộ dòng họ theo từng đời. Anh/chị bấm vào từng người để xem chi tiết, kéo để xem nhánh xa, hoặc bấm «Xuất PNG» để lưu ảnh cây về máy ạ.' },
    { k: ['tim kiem', 'tim ten', 'search'],
      a: 'Dạ, ô tìm kiếm ở đầu trang — anh/chị gõ tên là ra ngay, không cần gõ dấu cũng được ạ.' },
    { k: ['ngay gio', 'lich am', 'gio to', 'dam gio'],
      a: 'Dạ, tab «🕯️ Ngày giỗ & Sự kiện» tự tính ngày giỗ theo lịch âm từ ngày mất đã nhập. Anh/chị còn xuất ra file lịch (.ics) để điện thoại tự nhắc, khỏi lo quên ngày giỗ tổ ạ.' },
    { k: ['xung ho', 'goi the nao', 'cach xung ho', 'vai ve'],
      a: 'Dạ, tab «🧮 Xưng hô» giúp tra cách gọi cho phải phép: chọn 2 người trong họ là biết mình phải xưng hô thế nào ạ.' },
    { k: ['sao luu', 'backup', 'khoi phuc', 'restore', 'doi may'],
      a: 'Dạ, tab «💾 Sao lưu» có nút tải file backup về máy. Đổi máy mới chỉ cần vào đây bấm «Khôi phục», chọn file là cây hiện lại đầy đủ ạ.' },
    { k: ['xuat pdf', 'sach gia pha', 'in sach', 'xuat sach'],
      a: 'Dạ, gói 💎 Platinum có nút «Tạo sách gia phả» trong tab «💾 Sao lưu»: xuất thành quyển sách PDF với 3 mẫu bìa để chọn — 🏮 Cổ Điển (bìa đỏ son, chữ vàng nhũ), 👑 Hoàng Gia (nền huyền đồng sang trọng), ✨ Hiện Đại (tối giản thanh lịch). Anh/chị tải về tự mang ra tiệm in thành sách ạ.' },
    { k: ['dat in', 'in an', 'bao gia in', 'file in', 'in kho lon'],
      a: 'Dạ, trong tab «💾 Sao lưu» có «Tạo sách gia phả» (xuất PDF thiết kế chuyên nghiệp) và «Tải file in» (phả đồ PNG nét gấp 4 lần). Anh/chị tải file về tự mang ra tiệm in, không qua trung gian ạ.' },
    { k: ['goi tai khoan', 'may goi', 'gia goi', 'goi', 'cac goi', 'nang cap', 'gia tien', 'bao nhieu tien', 'classic', 'gold', 'platinum'],
      a: 'Dạ, hiện tại app đang mở miễn phí toàn bộ tính năng cho mọi người dùng ạ — cây gia phả, dòng họ chung, nhắc giỗ, OCR, xuất GEDCOM, sách gia phả PDF, file in khổ lớn... tất cả đều dùng được, không cần nâng cấp gói nào ạ.' },
    { k: ['chu to', 'nguoi cao tuoi', 'nguoi gia', 'mat kem'],
      a: 'Dạ, trên thanh đầu trang có nút «👴 Chữ to» — bấm vào là chữ và nút bự hẳn lên, các bác lớn tuổi nhìn cho dễ ạ. Bấm lại lần nữa để về bình thường ạ.' },
    { k: ['gedcom', '.ged'],
      a: 'Dạ, tab «💾 Sao lưu» có mục «Nhập/xuất GEDCOM» — chuẩn quốc tế để chuyển cây gia phả từ phần mềm khác về, hoặc mang cây của mình đi nơi khác ạ.' },
    { k: ['ocr', 'quet so', 'so giay', 'anh chup so'],
      a: 'Dạ, tab «💾 Sao lưu» có mục «OCR sổ giấy cũ» (bản thử nghiệm): chụp ảnh trang sổ giấy, app sẽ thử đọc chữ giúp anh/chị đối chiếu khi nhập liệu. Lưu ý chữ viết tay thì độ chính xác chưa cao ạ.' },
    { k: ['lich su chinh sua', 'khoi phuc ban cu', 'sua nham'],
      a: 'Dạ, tab «💾 Sao lưu» có mục «Lịch sử chỉnh sửa» — app tự lưu các bản chụp mỗi khi anh/chị sửa đổi (giữ 20 bản gần nhất). Sửa nhầm thì bấm «Khôi phục» là về lại như cũ ạ.' },
    { k: ['toc uoc', 'pha ky', 'huong hoa'],
      a: 'Dạ, tab «🏛️ Dòng họ» có chỗ soạn Phả ký (lịch sử dòng họ), Hương ước/Gia huấn và Tộc ước. Nếu dòng họ đã công khai trang web thì 3 văn bản này cũng hiện trên trang công khai cho con cháu đọc ạ.' },
    { k: ['qr ung ho', 'cong duc', 'quyen gop', 'bang vang'],
      a: 'Dạ, tab «💰 Quỹ họ» có mục «QR ủng hộ công đức»: điền ngân hàng + số tài khoản là có mã QR cho người thân quét chuyển khoản. Trên trang công khai còn hiện «Bảng vàng công đức» vinh danh người đóng góp ạ.' },
    { k: ['xuat png', 'xuat anh', 'luu anh'],
      a: 'Dạ, tab «🌳 Cây gia phả» có nút «Xuất PNG» — lưu ảnh cây về máy, mang ra tiệm in khổ lớn treo nhà thờ họ được ạ.' },
    { k: ['dong ho chung', 'ho chung'],
      a: 'Dạ, tab «🤝 Dòng họ chung» để cả họ cùng dựng một cây: anh/chị bấm «Tạo dòng họ», app cấp mã mời 6 ký tự. Gửi mã cho người thân, họ bấm «Tham gia bằng mã mời» là vào chung. Người tạo là Trưởng họ, có quyền duyệt thành viên mới ạ.' },
    { k: ['ma moi', 'tham gia', 'join'],
      a: 'Dạ, anh/chị xin mã mời 6 ký tự từ Trưởng họ, vào tab «🤝 Dòng họ chung» bấm «Tham gia bằng mã mời», nhập mã là xong ạ.' },
    { k: ['cong khai', 'trang cong khai', 'slug', 'duong dan'],
      a: 'Dạ, Trưởng họ vào tab «🏛️ Dòng họ», bật «Công khai» và đặt đường dẫn riêng là họ mình có trang giới thiệu ai cũng xem được, không cần đăng nhập. Có chế độ «Ẩn thông tin người còn sống» để giữ riêng tư ạ.' },
    { k: ['quy ho', 'quy', 'dong gop', 'cong duc'],
      a: 'Dạ, tab «💰 Quỹ họ» để ghi thu/chi quỹ chung của dòng họ — ai đóng góp, chi việc gì đều rõ ràng, minh bạch ạ.' },
    { k: ['thu vien', 'anh', 'hinh anh', 'tu lieu'],
      a: 'Dạ, tab «🖼️ Thư viện» lưu ảnh tư liệu: nhà thờ họ, văn bia, ảnh cũ... và gắn với từng thành viên được ạ.' },
    { k: ['rieng tu', 'bao mat', 'an toan', 'lo thong tin'],
      a: 'Dạ anh/chị yên tâm: dữ liệu mặc định chỉ lưu trên máy của mình. Chỉ khi đăng nhập mới đồng bộ lên cloud và chỉ mình mình đọc được. Trang công khai thì do Trưởng họ quyết định bật/tắt, lại có chế độ ẩn người còn sống ạ.' },
    { k: ['mien phi', 'gia', 'phi', 'tra phi', 'bao nhieu tien'],
      a: 'Dạ, hiện tại app miễn phí toàn bộ tính năng cho mọi người dùng ạ — không thu phí, không cần nâng cấp gói nào ạ.' },
    { k: ['offline'],
      a: 'Dạ được ạ, app chạy offline hoàn toàn — không mạng vẫn thêm người, xem cây, tra ngày giỗ bình thường. Có mạng và đăng nhập thì mới đồng bộ cloud ạ.' },
    { k: ['nhap excel', 'nhap csv', 'import'],
      a: 'Dạ, tab «💾 Sao lưu» có mục «Nhập từ Excel/CSV» — anh/chị tải file mẫu về, điền danh sách rồi tải lên là có ngay cả họ ạ.' },
    { k: ['danh ba', 'tim dong ho', 'danh ba dong ho'],
      a: 'Dạ, anh/chị đăng nhập vào app, mở tab «🤝 Dòng họ chung» — mục «📇 Danh bạ dòng họ» ở cuối tab, gõ tên họ hoặc tỉnh/thành là tìm được. Chỉ những dòng họ tự nguyện công khai mới có trong danh bạ ạ. Dòng họ nhà mình muốn lên danh bạ thì Trưởng họ vào tab «🏛️ Dòng họ» trong app, bật công khai và tick «📇 Hiện trong Danh bạ dòng họ» ạ.' },
    { k: ['cam on', 'cảm ơn', 'thank'],
      a: 'Dạ, em cảm ơn anh/chị ạ! Chúc dòng họ mình ngày càng hưng thịnh, con cháu đầy đàn. Cần gì anh/chị cứ hỏi em nhé.' },
    { k: ['tam biet', 'bye', 'chao nhe'],
      a: 'Dạ, em chào anh/chị ạ! Hẹn gặp lại.' },
    { k: ['thu tu', 'ban la ai', 'gioi thieu'],
      a: 'Dạ, em là Thủ Từ — người giữ nhà thờ họ số này ạ. Việc trong web em đều rành: đăng ký, thêm thành viên, xem cây, ngày giỗ, dòng họ chung, xuất PDF, sao lưu... Còn việc ngoài web thì em xin phép không trả lời để tránh nói sai ạ. Anh/chị cứ hỏi tự nhiên nhé.' }
  ];

  var FALLBACK = 'Dạ, câu này em chưa hiểu rõ ạ. Em chỉ rành chuyện trong web Gia Phả (đăng ký, thêm thành viên, cây gia phả, ngày giỗ, dòng họ chung, xuất PDF, sao lưu...) — anh/chị hỏi lại theo ý đó giúp em, hoặc bấm gợi ý bên dưới nhé.';

  /* Chủ đề ngoài phạm vi web → từ chối nhẹ nhàng, không trả lời bừa */
  var OOS_KW = ['thoi tiet', 'du bao thoi tiet', 'tin tuc', 'thoi su', 'gia vang', 'gia usd',
    'chung khoan', 'co phieu', 'tien ao', 'bitcoin', 'crypto', 'xo so', 'lo de',
    'bong da', 'bong ro', 'the thao', 'code', 'lap trinh', 'python', 'javascript', 'sql',
    'tieng anh', 'hoc tieng', 'luyen thi', 'nau an', 'cong thuc nau', 'mon ngon',
    'suc khoe', 'benh ', 'thuoc', 'kham benh', 'trieu chung', 'luat su', 'phap luat',
    'bao hiem', 'thue thu nhap', 'mua nha', 'mua xe', 'du lich', 'dat ve', 'dat phong',
    'phim', 'nhac', 'game', 'chinh tri', 'ton giao', 'xem boi', 'tu vi', 'phong thuy', 'boi toan'];
  var OOS_A = 'Dạ, em hiểu câu hỏi rồi ạ, nhưng việc này nằm ngoài web Gia Phả nên em xin phép không trả lời để tránh nói sai ạ. Em chỉ rành hướng dẫn dùng web thôi — thêm thành viên, xem cây, ngày giỗ, dòng họ chung, xuất PDF, sao lưu... Anh/chị cần gì trong web cứ hỏi em nhé.';

  var CHIPS = {
    landing: ['Đăng ký thế nào?', 'App miễn phí không?', 'Dùng offline được không?', 'Dòng họ chung là gì?'],
    app: ['Thêm thành viên', 'Xem cây gia phả', 'Xuất sách PDF', 'Tạo dòng họ chung', 'Sao lưu dữ liệu'],
    public: ['Xin tham gia dòng họ', 'Trang này là gì?', 'Riêng tư thế nào?']
  };

  var PUBLIC_EXTRA = [
    { k: ['trang nay la gi', 'trang nay', 'gioi thieu trang'],
      a: 'Dạ, đây là trang giới thiệu công khai của dòng họ — ai cũng xem được mà không cần đăng nhập. Chỉ hiện những gì Trưởng họ cho phép; thông tin người còn sống có thể đã được ẩn để giữ riêng tư ạ.' }
  ];

  function answer(q) {
    var nq = norm(q), best = null, bestScore = 0;
    var pool = PAGE === 'public' ? KB.concat(PUBLIC_EXTRA) : KB;
    for (var i = 0; i < pool.length; i++) {
      var score = 0, item = pool[i];
      for (var j = 0; j < item.k.length; j++) {
        if (nq.indexOf(item.k[j]) >= 0) score += item.k[j].length;
      }
      if (score > bestScore) { bestScore = score; best = item; }
    }
    if (best && bestScore >= 4) return best.a;
    if (/^(chao|hello|hi|xin chao)\b/.test(nq)) return 'Dạ, em chào anh/chị ạ! Em là Thủ Từ — rành mọi việc trong web Gia Phả này. Anh/chị cần hướng dẫn gì cứ hỏi ạ?';
    for (var k = 0; k < OOS_KW.length; k++) if (nq.indexOf(OOS_KW[k]) >= 0) return OOS_A;
    return FALLBACK;
  }

  /* ---- Giao diện ---- */
  var panel, msgs, chipsBox, input;
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function addMsg(text, who) {
    var m = el('div', 'ttMsg ' + who, '');
    m.textContent = text;
    msgs.appendChild(m);
    msgs.scrollTop = msgs.scrollHeight;
    return m;
  }
  function botSay(text) {
    var t = el('div', 'ttMsg bot typing', 'Thủ Từ đang viết…');
    msgs.appendChild(t); msgs.scrollTop = msgs.scrollHeight;
    setTimeout(function () { t.remove(); addMsg(text, 'bot'); }, 500 + Math.random() * 400);
  }
  function ask(text) {
    addMsg(text, 'user');
    setTimeout(function () { botSay(answer(text)); }, 150);
  }
  function buildChips() {
    chipsBox.innerHTML = '';
    (CHIPS[PAGE] || CHIPS.landing).forEach(function (c) {
      var b = el('button', 'ttChip', ''); b.textContent = c; b.type = 'button';
      b.onclick = function () { ask(c); };
      chipsBox.appendChild(b);
    });
  }
  function init() {
    var fab = el('button', '', '💬'); fab.id = 'ttFab';
    fab.setAttribute('aria-label', 'Hỏi Thủ Từ');
    fab.title = 'Hỏi Thủ Từ';
    panel = el('div', ''); panel.id = 'ttPanel';
    var head = el('div', '', '');
    head.id = 'ttHead';
    head.innerHTML = '<div class="ttAvatar">🏛️</div><div><div class="ttName">Thủ Từ</div><div class="ttSub">Hướng dẫn sử dụng · trực 24/7</div></div>';
    var close = el('button', 'ttClose', '×'); close.setAttribute('aria-label', 'Đóng');
    close.onclick = function () { panel.classList.remove('open'); };
    head.appendChild(close);
    msgs = el('div', ''); msgs.id = 'ttMsgs';
    chipsBox = el('div', ''); chipsBox.id = 'ttChips';
    var form = el('form', ''); form.id = 'ttForm';
    input = el('input', ''); input.id = 'ttInput';
    input.placeholder = 'Hỏi Thủ Từ…'; input.autocomplete = 'off';
    var send = el('button', '', '➤'); send.id = 'ttSend'; send.type = 'submit';
    send.setAttribute('aria-label', 'Gửi');
    form.appendChild(input); form.appendChild(send);
    form.onsubmit = function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) return;
      input.value = '';
      ask(v);
    };
    panel.appendChild(head); panel.appendChild(msgs);
    panel.appendChild(chipsBox); panel.appendChild(form);
    document.body.appendChild(fab); document.body.appendChild(panel);
    var greeted = false;
    fab.onclick = function () {
      panel.classList.toggle('open');
      if (panel.classList.contains('open') && !greeted) {
        greeted = true;
        buildChips();
        botSay('Dạ, em chào anh/chị ạ! Em là Thủ Từ — người giữ nhà thờ họ số này, việc trong web em đều rành. 🏛️\nAnh/chị cần hướng dẫn gì cứ hỏi, hoặc bấm gợi ý bên dưới ạ.');
      }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
