#!/usr/bin/env python3
"""Chụp cây truyền thống thật từ app -> img/hero-tree.jpg (1100x733, <80KB)."""
from playwright.sync_api import sync_playwright
from PIL import Image
import io

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--ignore-certificate-errors"],
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"})
    pg = b.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1.5)
    pg.goto("http://127.0.0.1:8899/app.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(1800)
    pg.evaluate("""() => {
      const s = document.getElementById('wSample'); if (s) s.click();
      const m = document.getElementById('accountModal'); if (m) m.style.display='none';
      const c = document.getElementById('chatFab'); if (c) c.style.display='none';
    }""")
    pg.wait_for_timeout(500)
    pg.evaluate("() => window.__gp.switchTab('tree')")
    pg.wait_for_timeout(1300)
    # ẩn toast + minimap/gutter cho ảnh sạch
    pg.evaluate("""() => {
      document.querySelectorAll('.toast,#treeMinimap').forEach(e => e.style.display='none');
    }""")
    pg.wait_for_timeout(300)
    png = pg.locator("#treeWrap").screenshot()
    b.close()

img = Image.open(io.BytesIO(png)).convert("RGB")
print("raw", img.size)
# cắt về tỉ lệ 1100x733 (3:2), giữ phần trên (tiêu đề + thủy tổ)
target_ratio = 1100 / 733
w, h = img.size
if w / h > target_ratio:
    nw = int(h * target_ratio); x = (w - nw) // 2
    img = img.crop((x, 0, x + nw, h))
else:
    nh = int(w / target_ratio)
    img = img.crop((0, 0, w, nh))
img = img.resize((1100, 733), Image.LANCZOS)
for q in (82, 76, 70, 64, 58):
    buf = io.BytesIO(); img.save(buf, "JPEG", quality=q)
    if buf.tell() < 78000:
        break
open("img/hero-tree.jpg", "wb").write(buf.getvalue())
print("saved img/hero-tree.jpg", buf.tell(), "bytes q", q)
