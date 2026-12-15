#!/usr/bin/env python3
"""Chụp xem trước cây phong cách truyền thống (local, chưa deploy)."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--ignore-certificate-errors"],
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"})
    for name, vp in [("desktop", {"width": 1440, "height": 950}),
                     ("mobile", {"width": 390, "height": 780})]:
        pg = b.new_page(viewport=vp)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("http://127.0.0.1:8899/app.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate("""() => {
          const s = document.getElementById('wSample'); if (s) s.click();
          const m = document.getElementById('accountModal'); if (m) m.style.display='none';
        }""")
        pg.wait_for_timeout(500)
        pg.evaluate("() => window.__gp.switchTab('tree')")
        pg.wait_for_timeout(1200)
        cards = pg.evaluate("() => document.querySelectorAll('#treeSvg .person-card').length")
        root = pg.evaluate("() => document.querySelectorAll('#treeSvg .person-card-root').length")
        print(name, "cards:", cards, "root-cards:", root,
              "errors:", [e for e in errs if "donghogiapha" not in e][:2])
        pg.screenshot(path=f"marketing/preview-tree-trad-{name}.png")
        pg.close()
    b.close()
print("done")
