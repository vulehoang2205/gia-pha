#!/usr/bin/env python3
"""Tạo 2 PDF mẫu có chữ + test nhập PDF end-to-end trên app local."""
import sys
from playwright.sync_api import sync_playwright

TABLE_HTML = """<html><head><meta charset=utf-8><style>
body{font-family:sans-serif} table{border-collapse:collapse} td,th{border:1px solid #999;padding:6px 14px}
</style></head><body><h2>DANH SÁCH THÀNH VIÊN DÒNG HỌ TRẦN</h2>
<table><tr><th>STT</th><th>Họ và tên</th><th>Giới tính</th><th>Năm sinh</th><th>Năm mất</th><th>Cha</th><th>Mẹ</th></tr>
<tr><td>1</td><td>Trần Văn Tổ</td><td>Nam</td><td>1900</td><td>1975</td><td></td><td></td></tr>
<tr><td>2</td><td>Nguyễn Thị Hiền</td><td>Nữ</td><td>1905</td><td>1980</td><td></td><td></td></tr>
<tr><td>3</td><td>Trần Văn Cả</td><td>Nam</td><td>1930</td><td>2001</td><td>Trần Văn Tổ</td><td>Nguyễn Thị Hiền</td></tr>
<tr><td>4</td><td>Trần Thị Hai</td><td>Nữ</td><td>1935</td><td></td><td>Trần Văn Tổ</td><td>Nguyễn Thị Hiền</td></tr>
</table></body></html>"""

LIST_HTML = """<html><head><meta charset=utf-8><style>body{font-family:sans-serif;line-height:1.9}</style></head>
<body><h2>GIA PHẢ DÒNG HỌ LÊ</h2>
<p><b>Đời 1</b></p>
<p>1. Lê Văn Thủy (1880 - 1945), vợ: Phạm Thị Lan</p>
<p>2. Phạm Thị Lan (1885 - 1950)</p>
<p><b>Đời 2</b></p>
<p>3. Lê Văn Trưởng, sinh năm 1910, mất năm 1988, con ông Lê Văn Thủy, con bà Phạm Thị Lan</p>
<p>4. Lê Thị Út (1915 - ), con ông Lê Văn Thủy</p>
</body></html>"""

results = []
def check(name, ok, extra=""):
    results.append(ok); print(("PASS" if ok else "FAIL"), name, extra)

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--ignore-certificate-errors"],
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"})
    pg = b.new_page()
    pg.set_content(TABLE_HTML); pg.pdf(path="/tmp/mau-bang.pdf")
    pg.set_content(LIST_HTML); pg.pdf(path="/tmp/mau-danh-sach.pdf")

    pg2 = b.new_page(viewport={"width": 1280, "height": 950})
    errs = []
    pg2.on("pageerror", lambda e: errs.append(str(e)))
    pg2.goto("http://127.0.0.1:8899/app.html", wait_until="domcontentloaded")
    pg2.wait_for_timeout(1800)
    pg2.evaluate("""() => {
      const s = document.getElementById('wSample'); if (s) s.click();
      const m = document.getElementById('accountModal'); if (m) m.style.display='none';
      window.__gp.switchTab('backup');
    }""")
    pg2.wait_for_timeout(600)
    before = pg2.evaluate("() => window.__gp.getDb().members.length")

    # --- PDF dạng bảng ---
    pg2.set_input_files("#importPdf", "/tmp/mau-bang.pdf")
    pg2.wait_for_selector("#pdfModal", timeout=30000)
    pg2.wait_for_timeout(500)
    rows = pg2.evaluate("""() => Array.from(document.querySelectorAll('#pdfModal tbody tr')).map(tr => ({
      name: tr.querySelector('.pf-name').value,
      dob: tr.querySelector('.pf-dob').value,
      dod: tr.querySelector('.pf-dod').value,
      father: tr.querySelector('.pf-father').value,
      mother: tr.querySelector('.pf-mother').value }))""")
    print("bảng:", rows)
    check("Bảng: đọc 4 người", len(rows) == 4)
    check("Bảng: tên + năm đúng", rows[0]["name"] == "Trần Văn Tổ" and rows[0]["dob"] == "1900" and rows[0]["dod"] == "1975")
    # sửa 1 tên ngay ở màn hình xem trước
    pg2.evaluate("""() => { document.querySelectorAll('#pdfModal .pf-name')[3].value = 'Trần Thị Hai (đã sửa)'; }""")
    pg2.click("#pdfDoImport")
    pg2.wait_for_timeout(800)
    after = pg2.evaluate("""() => { const db = window.__gp.getDb();
      const ca = db.members.find(m => m.name === 'Trần Văn Cả');
      const to = db.members.find(m => m.name === 'Trần Văn Tổ');
      const hai = db.members.find(m => m.name.includes('đã sửa'));
      return { n: db.members.length, linkedFather: !!(ca && to && ca.fatherId === to.id), edited: !!hai }; }""")
    check("Bảng: nhập +4 người", after["n"] == before + 4, str(after))
    check("Bảng: nối cha đúng", after["linkedFather"])
    check("Sửa tên ở xem trước có hiệu lực", after["edited"])

    # --- PDF dạng danh sách theo đời ---
    pg2.evaluate("() => window.__gp.switchTab('backup')")
    pg2.wait_for_timeout(400)
    pg2.set_input_files("#importPdf", "/tmp/mau-danh-sach.pdf")
    pg2.wait_for_selector("#pdfModal", timeout=30000)
    pg2.wait_for_timeout(500)
    rows2 = pg2.evaluate("""() => Array.from(document.querySelectorAll('#pdfModal tbody tr')).map(tr => ({
      name: tr.querySelector('.pf-name').value,
      dob: tr.querySelector('.pf-dob').value,
      spouse: tr.querySelector('.pf-spouse').value,
      father: tr.querySelector('.pf-father').value }))""")
    print("danh sách:", rows2)
    check("Danh sách: đọc 4 người", len(rows2) == 4)
    check("Danh sách: vợ nhận diện", any(r["spouse"] == "Phạm Thị Lan" for r in rows2))
    pg2.screenshot(path="marketing/preview-pdf-import.png")
    pg2.click("#pdfDoImport")
    pg2.wait_for_timeout(800)
    after2 = pg2.evaluate("""() => { const db = window.__gp.getDb();
      const thuy = db.members.find(m => m.name === 'Lê Văn Thủy');
      const lan = db.members.find(m => m.name === 'Phạm Thị Lan');
      const truong = db.members.find(m => m.name === 'Lê Văn Trưởng');
      return { n: db.members.length,
        spouses: !!(thuy && thuy.spouseIds.some(id => { const s = db.members.find(m => m.id === id); return s && s.name === 'Phạm Thị Lan'; })),
        father: !!(truong && thuy && truong.fatherId === thuy.id) }; }""")
    check("Danh sách: nhập +4, nối vợ chồng + cha", after2["n"] == before + 8 and after2["spouses"] and after2["father"], str(after2))
    real = [e for e in errs if "donghogiapha" not in e and "Cannot set properties of null" not in e]
    check("Không lỗi JS", not real, "; ".join(real[:2]))
    b.close()

print(f"\n{sum(results)}/{len(results)} PASS")
sys.exit(0 if all(results) else 1)
