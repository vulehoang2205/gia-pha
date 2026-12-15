#!/usr/bin/env python3
# Khảo sát trang gia phả tham khảo: chụp màn hình + trích cấu trúc
import os
from playwright.sync_api import sync_playwright

URL = "https://gia-pha.willhope3101.workers.dev/h/dai-toc-mau"
OUT = os.path.expanduser("~/workspace/gia-pha/marketing/ref-willhope")
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--ignore-certificate-errors"])
    ctx = b.new_context(viewport={"width": 1366, "height": 900},
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"},
        ignore_https_errors=True)
    p = ctx.new_page()
    p.goto(URL, wait_until="networkidle", timeout=60000)
    p.wait_for_timeout(3000)
    print("URL cuối:", p.url)
    print("Title:", p.title())
    p.screenshot(path=f"{OUT}/01-trang-chinh.png")
    p.screenshot(path=f"{OUT}/01-full.png", full_page=True)
    info = p.evaluate("""() => {
      const txt = s => [...document.querySelectorAll(s)].map(e => e.innerText.trim()).filter(Boolean);
      return {
        h: txt('h1,h2,h3').slice(0, 30),
        links: [...document.querySelectorAll('a')].map(a => [a.innerText.trim().slice(0,40), a.getAttribute('href')]).filter(x => x[0]).slice(0, 40),
        buttons: txt('button').slice(0, 40),
        bodyStart: document.body.innerText.slice(0, 2500)
      };
    }""")
    print("HEADINGS:", info["h"])
    print("BUTTONS:", info["buttons"])
    print("LINKS:")
    for t, h in info["links"]: print(" -", t, "->", h)
    print("BODY:\n", info["bodyStart"])
    # mobile
    mob = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"},
        ignore_https_errors=True)
    mp = mob.new_page()
    mp.goto(URL, wait_until="networkidle", timeout=60000)
    mp.wait_for_timeout(3000)
    mp.screenshot(path=f"{OUT}/02-mobile.png")
    b.close()
print("done")
