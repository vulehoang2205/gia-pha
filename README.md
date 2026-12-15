# Gia Phả — Sổ gia phả điện tử

Ứng dụng web quản lý gia phả cho một dòng họ, chạy trực tiếp tại
**[giaphadongho.io.vn](https://giaphadongho.io.vn)**: cây gia phả phong
cách truyền thống (thẻ bài vị đỏ son viền vàng, câu đối hai bên, thủy tổ
nổi bật), tự tính đời — con thứ mấy — chi nào, vợ cả/vợ hai rõ ràng, tra
quan hệ xưng hô, cả họ cùng cập nhật với đề xuất chờ Trưởng họ duyệt,
nhật ký thay đổi, kho tư liệu ảnh/giấy tờ đồng bộ cloud, nhắc ngày giỗ
theo lịch âm (kể cả lễ Tiên Thường), lịch việc họ và 26 bài văn khấn tự
điền sẵn, nhập thành viên từ file PDF, chống nhập trùng người, và xuất
phả đồ khổ lớn 120×240 cm để mang ra tiệm in treo nhà thờ họ.

App có sẵn dữ liệu mẫu (họ Nguyễn, 4 đời) để xem thử ngay sau khi đăng
ký, trước khi nhập phả của dòng họ mình. Hiện đang **miễn phí toàn bộ
tính năng** cho mọi tài khoản.

## Ảnh chụp màn hình

Cây gia phả truyền thống:

![Cây gia phả](https://giaphadongho.io.vn/img/hero-tree.jpg)

Lịch việc họ & văn khấn, đếm ngược ngày giỗ:

![Lịch việc họ](https://giaphadongho.io.vn/img/lich-viec-ho.jpg)

## Tính năng chính

- **Cây gia phả trực quan**: kéo, phóng to, xem từng nhánh, bản đồ nhỏ,
  toàn màn hình; cột đời cố định; đời vợ/chồng cưới vào tính theo người
  kia, khớp ở mọi màn hình.
- **Hồ sơ thành viên**: quê quán, an táng, căn cứ nguồn, tên tự/hiệu,
  con thứ mấy của ai, vợ/chồng và con kèm ghi chú; tra quan hệ giữa hai
  người bất kỳ (kể cả anh em họ).
- **Cả họ cùng cập nhật**: mời người thân bằng mã mời; vai Trưởng họ /
  Biên tập / Chỉ xem. Biên tập đề xuất thêm/sửa/xóa, Trưởng họ duyệt mới
  vào phả chính. Mọi thay đổi có nhật ký: ai sửa, sửa gì, lúc nào.
- **Chống trùng người**: cảnh báo khi nhập người giống hồ sơ đã có, quét
  và gộp hồ sơ trùng.
- **Kho tư liệu**: phân loại Ảnh / Giấy tờ, đồng bộ cloud hai chiều, tách
  kho cá nhân và kho dòng họ, xem offline nhờ bộ đệm trên máy.
- **Ngày giỗ & sự kiện**: tự tính giỗ theo lịch âm, đếm ngược 120 ngày,
  nhắc Tiên Thường trước chính giỗ một ngày, quản lý quỹ họ.
- **Lịch việc họ & văn khấn**: lịch âm dương, can chi ngày/tháng/năm,
  hoàng đạo — hắc đạo, 6 giờ hoàng đạo, tiết khí; xem ngày đẹp cho giỗ
  Tổ, động thổ nhà thờ họ, khánh thành, cải táng, cưới hỏi, mừng thọ;
  26 bài văn khấn tự điền tên chủ lễ, địa chỉ, người được giỗ, chữ to tự
  cuộn khi hành lễ, in A4.
- **Lịch hôm nay trên trang chủ**: tờ lịch truyền thống xem ngày âm
  dương, ngày lễ/Tết Việt Nam tự đổi tranh theo chủ đề, đếm ngược ngày
  lễ sắp tới — không cần đăng nhập.
- **Nhập liệu nhanh**: nhập thành viên từ PDF (bảng hoặc danh sách, xem
  trước và sửa từng dòng, tự nối quan hệ), OCR ảnh, xuất/nhập sao lưu,
  xuất GEDCOM, mã QR cho từng hồ sơ.
- **In ấn**: xuất PNG cây và phả đồ 120×240 cm ở 150 dpi — app chỉ tạo
  file chuyên nghiệp, người dùng tự mang ra tiệm in.

## Cần chuẩn bị (nếu tự triển khai bản riêng)

- Tài khoản [Firebase](https://firebase.google.com) (gói Spark miễn phí
  đủ dùng cho một họ): Authentication + Cloud Firestore.
- Tài khoản [Vercel](https://vercel.com) để triển khai web tĩnh (gói
  Hobby miễn phí), hoặc bất kỳ máy chủ web tĩnh nào.
- Python 3 nếu dùng script `deploy.py` đi kèm.

## Cài đặt từng bước

### 1. Lấy mã nguồn

Đăng nhập GitHub, bấm **Code → Download ZIP**, hoặc clone repo về máy.
Đây là web tĩnh thuần HTML/CSS/JavaScript, không cần bước build.

### 2. Tạo project Firebase

Tạo project mới, chọn vùng Firestore gần Việt Nam (`asia-southeast1`).
Trong **Authentication → Sign-in method**, bật **Email/Password** và
**Google**. Thêm tên miền web của bạn vào **Authentication → Settings →
Authorized domains** (thiếu bước này đăng nhập Google sẽ báo lỗi).

### 3. Điền cấu hình Firebase

Mở `js/firebase-config.js` và thay bằng cấu hình web app của project
Firebase của bạn (Project settings → Your apps → Web app). Cấu hình này
là thông tin công khai phía trình duyệt; quyền truy cập dữ liệu do
Firestore Rules kiểm soát.

### 4. Publish Firestore Rules

Mở **Firestore Database → Rules**, dán toàn bộ nội dung
`firestore.rules` và bấm **Publish**. Rules quy định: mỗi tài khoản chỉ
đọc/ghi dữ liệu của mình; dòng họ chung chỉ thành viên mới đọc được,
Biên tập trở lên mới ghi được; quản trị viên (email khai trong rules)
chỉ sửa được gói dịch vụ của người dùng.

### 5. Chạy thử và deploy

Chạy thử trên máy:

```bash
python3 -m http.server 8899
# mở http://127.0.0.1:8899
```

Deploy lên Vercel: import thư mục này thành project mới (framework:
Other / static), gắn tên miền của bạn, rồi Deploy. Repo có sẵn
`deploy.py` để đẩy bản mới qua Vercel API và gán alias tên miền chính;
mỗi lần sửa HTML/CSS/JS nhớ tăng số phiên bản `CACHE` trong `sw.js` để
trình duyệt người dùng nhận bản mới.

### 6. Bắt đầu dùng

- Mở web, đăng ký tài khoản bằng email hoặc Google.
- Bấm **Xem thử với dữ liệu mẫu** để làm quen, sau đó xóa mẫu và nhập
  phả của dòng họ mình: thêm thủy tổ trước, rồi thêm con cháu theo từng
  đời; hoặc nhập hàng loạt từ file PDF ở tab **Sao lưu**.
- Muốn cả họ cùng xem/sửa: vào tab **Dòng họ chung**, tạo dòng họ, gửi
  mã mời cho người thân và cấp vai Biên tập hoặc Chỉ xem.

## Đăng nhập và phân quyền

Đăng nhập là bắt buộc để dùng app, dữ liệu lưu theo tài khoản nên mở ở
điện thoại hay máy tính đều thấy giống nhau. Ba vai trong dòng họ chung:

- 👑 **Trưởng họ** — toàn quyền: sửa phả, duyệt đề xuất, cấp quyền.
- ✏️ **Biên tập** — đề xuất sửa phả, Trưởng họ duyệt mới vào phả chính.
- 👁️ **Chỉ xem** — xem cây và hồ sơ, không sửa được.

Quản trị hệ thống ở đường dẫn `/admin` (chỉ email quản trị khai trong
Firestore Rules).

## Giấy phép và bản quyền

© 2026 Vũ Lê Hoàng · Bản quyền đã được đăng ký — nghiêm cấm sao chép
dưới mọi hình thức. Repo này là bản lưu trữ mã nguồn của
[giaphadongho.io.vn](https://giaphadongho.io.vn); vui lòng không sao
chép, bán lại hay triển khai thành dịch vụ cạnh tranh khi chưa được sự
đồng ý của tác giả.

## Ủng hộ dự án

App hiện miễn phí toàn bộ tính năng cho mọi dòng họ. Nếu thấy hữu ích,
bạn có thể mời tác giả một ly cà phê ngay trong app (nút **☕ Mời cà
phê**) — đó là động lực để tiếp tục cập nhật tính năng mới. Cảm ơn bạn
rất nhiều! 💛
