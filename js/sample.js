/* Dữ liệu mẫu: dòng họ Nguyễn 4 đời — người dùng có thể xóa sau khi nhập liệu thật */
(function (root) {
  'use strict';

  function buildSample() {
    var S = root.Store;
    var db = { version: 1, clanName: 'Dòng họ Nguyễn (mẫu)', members: [], events: [], createdAt: new Date().toISOString() };

    function add(d) {
      var m = S.addMember(db, d);
      if (d._sp) { /* liên kết sau */ }
      return m;
    }

    // Đời 1 — thủy tổ
    var cuTo = add({ name: 'Nguyễn Văn Tổ', gender: 'male', alive: false, dob: '1920-02-14', dod: '1995-08-21', branch: 'Thủy tổ', note: 'Người khai cơ lập nghiệp của dòng họ.', hometown: 'Làng Đông, xã Đông Sơn', burial: 'Khu mộ gia đình, làng Đông', source: 'Gia phả chép tay đời 3; bia mộ tại khu mộ gia đình.' });
    var cuBa = add({ name: 'Trần Thị Hiền', gender: 'female', alive: false, dob: '1925-11-03', dod: '2008-04-12', branch: 'Thủy tổ' });
    S.linkSpouses(db, cuTo.id, cuBa.id);

    // Đời 2 — 3 người con
    var bacCa = add({ name: 'Nguyễn Văn Cả', gender: 'male', alive: false, dob: '1948-05-20', dod: '2019-12-02', fatherId: cuTo.id, motherId: cuBa.id, branch: 'Chi cả', job: 'Giáo viên' });
    var voCa = add({ name: 'Lê Thị Mai', gender: 'female', alive: true, dob: '1952-09-15', fatherId: null, motherId: null, branch: 'Chi cả' });
    S.linkSpouses(db, bacCa.id, voCa.id);

    var chuHai = add({ name: 'Nguyễn Văn Hai', gender: 'male', alive: true, dob: '1955-03-08', fatherId: cuTo.id, motherId: cuBa.id, branch: 'Chi hai', job: 'Kỹ sư', phone: '0912345678' });
    var voHai = add({ name: 'Phạm Thị Lan', gender: 'female', alive: true, dob: '1958-07-25', branch: 'Chi hai' });
    S.linkSpouses(db, chuHai.id, voHai.id);

    var coBa = add({ name: 'Nguyễn Thị Ba', gender: 'female', alive: true, dob: '1960-12-01', fatherId: cuTo.id, motherId: cuBa.id, branch: 'Chi ba' });
    var chongBa = add({ name: 'Đỗ Văn Minh', gender: 'male', alive: true, dob: '1957-04-17', branch: 'Chi ba' });
    S.linkSpouses(db, coBa.id, chongBa.id);

    // Đời 3 — con của chi cả (tái hôn: bác Cả có 2 đời vợ)
    var voCa2 = add({ name: 'Hoàng Thị Thu', gender: 'female', alive: true, dob: '1960-06-30', branch: 'Chi cả' });
    S.linkSpouses(db, bacCa.id, voCa2.id); // tái hôn
    var conCa1 = add({ name: 'Nguyễn Văn Đức', gender: 'male', alive: true, dob: '1978-01-10', fatherId: bacCa.id, motherId: voCa.id, branch: 'Chi cả', job: 'Bác sĩ' });
    var conCa2 = add({ name: 'Nguyễn Thị Hạnh', gender: 'female', alive: true, dob: '1982-10-22', fatherId: bacCa.id, motherId: voCa.id, branch: 'Chi cả', job: 'Kế toán' });
    var conCa3 = add({ name: 'Nguyễn Văn Phúc', gender: 'male', alive: true, dob: '1990-08-05', fatherId: bacCa.id, motherId: voCa2.id, branch: 'Chi cả' });

    // Đời 3 — chi hai
    var conHai1 = add({ name: 'Nguyễn Thị Linh', gender: 'female', alive: true, dob: '1985-02-14', fatherId: chuHai.id, motherId: voHai.id, branch: 'Chi hai', job: 'Kiến trúc sư' });
    var conHai2 = add({ name: 'Nguyễn Văn Sơn', gender: 'male', alive: true, dob: '1988-06-19', fatherId: chuHai.id, motherId: voHai.id, branch: 'Chi hai' });

    // Đời 3 — chi ba
    var conBa1 = add({ name: 'Đỗ Thị Ngọc', gender: 'female', alive: true, dob: '1986-09-09', fatherId: chongBa.id, motherId: coBa.id, branch: 'Chi ba' });

    // Đời 4 — cháu
    var voDuc = add({ name: 'Vũ Thị An', gender: 'female', alive: true, dob: '1980-04-04', branch: 'Chi cả' });
    S.linkSpouses(db, conCa1.id, voDuc.id);
    add({ name: 'Nguyễn Văn Khang', gender: 'male', alive: true, dob: '2008-03-12', fatherId: conCa1.id, motherId: voDuc.id, branch: 'Chi cả' });
    add({ name: 'Nguyễn Thị Bảo', gender: 'female', alive: true, dob: '2012-07-28', fatherId: conCa1.id, motherId: voDuc.id, branch: 'Chi cả' });

    var chongHanh = add({ name: 'Trần Quốc Bảo', gender: 'male', alive: true, dob: '1980-12-25', branch: 'Chi cả' });
    S.linkSpouses(db, conCa2.id, chongHanh.id);
    add({ name: 'Trần Gia Hân', gender: 'female', alive: true, dob: '2010-05-16', fatherId: chongHanh.id, motherId: conCa2.id, branch: 'Chi cả' });

    // Sự kiện mẫu
    S.addEvent(db, { title: 'Giỗ Tổ dòng họ', lunar: true, month: 3, day: 10, note: 'Lễ giỗ Tổ hàng năm của toàn dòng họ.' });
    S.addEvent(db, { title: 'Họp mặt đầu xuân', lunar: true, month: 1, day: 6, note: 'Gặp mặt con cháu đầu năm.' });

    return db;
  }

  root.Sample = { build: buildSample };
})(typeof window !== 'undefined' ? window : this);
