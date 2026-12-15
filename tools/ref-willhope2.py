#!/usr/bin/env python3
import os
from playwright.sync_api import sync_playwright

BASE = "https://gia-pha.willhope3101.workers.dev/h/dai-toc-mau"
OUT = os.path.expanduser("~/workspace/gia-pha/marketing/ref-willhope")
PAGES = [
    ("cay-gia-pha", "03-cay.png"),
    ("quan-he", "04-quan-he.png"),
    ("danh-sach", "05-danh-sach.png"),
    ("thanh-vien/3688", "06-ho-so-nguoi.png"),
    ("lich-su", "07-lich-su.png"),
    ("tu-lieu", "08-tu-lieu.png"),
    ("tin-tuc", "09-tin-tuc.png"),
    ("quy-khuyen-hoc", "10-quy-khuyen-hoc.png"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--ignore-certificate-errors"])
    ctx = b.new_context(viewport={"width": 1366, "height": 900},
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"},
        ignore_https_errors=True)
    p = ctx.new_page()
    for path, shot in PAGES:
        try:
            p.goto(f"{BASE}/{path}", wait_until="networkidle", timeout=60000)
            p.wait_for_timeout(2500)
            p.screenshot(path=f"{OUT}/{shot}")
            body = p.evaluate("document.body.innerText.slice(0, 1400)")
            print(f"\n===== /{path} | {p.title()} =====")
            print(body.replace("\n\n", "\n")[:1400])
        except Exception as e:
            print(path, "LỖI:", str(e)[:120])
    b.close()
print("done")
