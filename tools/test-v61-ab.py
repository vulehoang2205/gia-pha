#!/usr/bin/env python3
# Test A+B: nhãn vợ cả/vợ hai, cột đời, minimap, hồ sơ quê quán/an táng/nguồn, tra quan hệ
import os, sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8899/app.html"
OUT = os.path.expanduser("~/workspace/gia-pha/marketing/preview-v61")
results = []
def check(name, ok, extra=""):
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + (" | " + extra if extra else ""))

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--ignore-certificate-errors"])
    ctx = b.new_context(viewport={"width": 1280, "height": 900},
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"},
        ignore_https_errors=True)
    p = ctx.new_page()
    p.on("dialog", lambda d: d.accept())
    p.goto(BASE, wait_until="domcontentloaded", timeout=60000)
    p.wait_for_timeout(1500)
    p.evaluate("""() => { const b = document.getElementById('wSample'); if (b) b.click();
        const m = document.getElementById('accountModal'); if (m) m.classList.add('hidden'); }""")
    p.wait_for_timeout(800)
    # thêm vợ hai cho thủy tổ để kiểm nhãn Vợ cả/Vợ hai + con kèm mẹ
    p.evaluate("""() => {
      const db = __gp.getDb();
      const to = db.members.find(m => m.name === 'Nguyễn Văn Tổ');
      const vo2 = { id: 'test-vo2', name: 'Vũ Thị Hai', gender: 'female', alive: false,
        dob: '1928-01-01', dod: '2010-01-01', fatherId: null, motherId: null,
        spouseIds: [to.id], branch: 'Thủy tổ', createdAt: new Date().toISOString() };
      db.members.push(vo2);
      to.spouseIds = (to.spouseIds || []).concat(['test-vo2']);
      const con = db.members.find(m => m.name === 'Nguyễn Văn Cả');
      __gp.persist();
    }""")
    p.click("[data-tab='tree']"); p.wait_for_timeout(1200)
    ribbons = p.evaluate("[...document.querySelectorAll('.role-ribbon-t')].map(e => e.textContent)")
    check("nhãn trên thẻ cây", "Vợ cả" in ribbons and "Vợ hai" in ribbons and "Thủy tổ" in ribbons, ", ".join(ribbons[:8]))
    gutter = p.locator("#treeGutter").inner_text()
    check("cột đời cố định", "ĐỜI" in gutter and "1" in gutter, gutter.replace("\n", " "))
    p.click("#btnTreeMap"); p.wait_for_timeout(500)
    check("bản đồ nhỏ hiện", p.locator("#treeMinimap").is_visible())
    p.screenshot(path=f"{OUT}/09-cay-nhan-minimap.png")
    # mở hồ sơ thủy tổ
    p.evaluate("""() => { const db = __gp.getDb();
      const to = db.members.find(m => m.name === 'Nguyễn Văn Tổ');
      document.querySelector(`.tnode[data-id="${to.id}"]`).dispatchEvent(new MouseEvent('click', {bubbles: true})); }""")
    p.wait_for_timeout(700)
    panel = p.locator("#memberPanel").text_content()
    check("hồ sơ: quê quán/an táng/nguồn", "Quê quán" in panel and "An táng" in panel and "Căn cứ hồ sơ" in panel)
    check("hồ sơ: giỗ âm + dương sắp tới", "ÂL hằng năm" in panel and "dương lịch" in panel)
    check("hồ sơ: Vợ cả/Vợ hai + con kèm mẹ", "Vợ cả" in panel and "Vợ hai" in panel and "(con bà" in panel,
          [l for l in panel.split("\n") if "Vợ" in l or "Con:" in l][:2].__str__()[:110])
    p.screenshot(path=f"{OUT}/10-ho-so-day-du.png")
    p.click("#pKin"); p.wait_for_timeout(600)
    kin_a = p.evaluate("document.getElementById('kinA').value")
    to_id = p.evaluate("__gp.getDb().members.find(m => m.name === 'Nguyễn Văn Tổ').id")
    check("nút Tra quan hệ với người này", kin_a == to_id)
    b.close()

print(f"\n=== {sum(results)}/{len(results)} PASS ===")
sys.exit(0 if all(results) else 1)
