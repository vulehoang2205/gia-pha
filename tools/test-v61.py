#!/usr/bin/env python3
# E2E test v61: chống trùng, gộp, nhật ký, duyệt trưởng họ, xác nhận chi,
# in 120x240, xưng hô, nhắc giỗ, cây mobile.
import os, struct, sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8899/app.html"
OUT = os.path.expanduser("~/workspace/gia-pha/marketing/preview-v61")
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, ok, extra=""):
    results.append((name, ok, extra))
    print(("PASS " if ok else "FAIL ") + name + (" | " + extra if extra else ""))

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--ignore-certificate-errors"])
    ctx = browser.new_context(
        viewport={"width": 1280, "height": 900},
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"},
        ignore_https_errors=True, accept_downloads=True)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e) + " @ " + (e.stack or "").split("\n")[1][:120] if e.stack else str(e)))
    page.on("dialog", lambda d: d.accept())
    page.goto(BASE, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_timeout(1500)
    # vào dữ liệu mẫu (bấm bằng JS + ẩn cổng đăng nhập nếu đã hiện)
    page.evaluate("""() => { const b = document.getElementById('wSample'); if (b) b.click();
        const m = document.getElementById('accountModal'); if (m) m.classList.add('hidden'); }""")
    page.wait_for_timeout(1000)
    n0 = page.evaluate("__gp.getDb().members.length")
    check("tải dữ liệu mẫu", n0 > 5, f"{n0} thành viên")

    # --- 1. Chống trùng khi thêm ---
    first = page.evaluate("""() => { const m = __gp.getDb().members.find(x => x.dob);
        const [y,mo,d] = m.dob.split('-'); return {name: m.name, dmy: `${d}/${mo}/${y}`}; }""")
    page.click("[data-tab='members']"); page.wait_for_timeout(400)
    page.click("#btnAddMember"); page.wait_for_timeout(300)
    page.fill("#f_name", first["name"]); page.fill("#f_dob", first["dmy"])
    page.click("#memberForm button[type='submit']"); page.wait_for_timeout(500)
    warn_visible = page.locator("#dupWarn").is_visible()
    check("cảnh báo trùng khi thêm", warn_visible, first["name"])
    page.screenshot(path=f"{OUT}/01-canh-bao-trung.png")
    page.click("#dupSaveAnyway"); page.wait_for_timeout(600)
    n1 = page.evaluate("__gp.getDb().members.length")
    check("vẫn lưu được sau cảnh báo", n1 == n0 + 1, f"{n0}->{n1}")

    # --- 2. Kiểm tra trùng + gộp ---
    page.click("#btnDupCheck"); page.wait_for_timeout(500)
    pair_count = page.locator(".dup-pair").count()
    check("quét thấy cặp nghi trùng", pair_count >= 1, f"{pair_count} cặp")
    page.screenshot(path=f"{OUT}/02-kiem-tra-trung.png")
    page.click("[data-dup-merge='0']"); page.wait_for_timeout(700)
    n2 = page.evaluate("__gp.getDb().members.length")
    check("gộp hồ sơ trùng", n2 == n0, f"{n1}->{n2}")

    # --- 3. Nhật ký thay đổi ---
    page.click("[data-tab='backup']"); page.wait_for_timeout(500)
    audit_text = page.locator("#auditList").inner_text()
    check("nhật ký ai sửa gì", "Gộp hồ sơ trùng" in audit_text and "Thêm thành viên" in audit_text,
          audit_text.split("\n")[0][:60])
    page.screenshot(path=f"{OUT}/03-nhat-ky.png")

    # --- 4. Xác nhận theo chi ---
    page.click("[data-tab='clan']"); page.wait_for_timeout(500)
    has_branch = page.locator("[data-branch-confirm]").count()
    check("mục xác nhận theo chi", has_branch >= 1, f"{has_branch} chi")
    page.click("[data-branch-confirm] >> nth=0"); page.wait_for_timeout(600)
    clan_text = page.locator("#clanContent").inner_text()
    check("xác nhận chi thành công", "Đã xác nhận" in clan_text)
    page.screenshot(path=f"{OUT}/04-xac-nhan-chi.png")

    # --- 5. Trưởng họ duyệt (giả lập biên tập -> đề xuất -> trưởng họ duyệt) ---
    page.evaluate("""() => { __gp.getUi().dataset = {type:'clan', clanId:'test-clan', name:'Họ Test', role:'editor'}; }""")
    page.click("[data-tab='members']"); page.wait_for_timeout(300)
    page.click("#btnAddMember"); page.wait_for_timeout(300)
    page.fill("#f_name", "Nguyễn Văn Đề Xuất")
    page.click("#memberForm button[type='submit']"); page.wait_for_timeout(600)
    state = page.evaluate("""() => ({ members: __gp.getDb().members.length,
        pend: (__gp.getDb().proposals||[]).filter(p=>p.status==='pending').length,
        inTree: __gp.getDb().members.some(m=>m.name==='Nguyễn Văn Đề Xuất') })""")
    check("biên tập sửa -> chờ duyệt, chưa vào phả", state["pend"] == 1 and not state["inTree"], str(state))
    page.evaluate("""() => { __gp.getUi().dataset.role = 'owner'; }""")
    page.click("[data-tab='sharedclan']"); page.wait_for_timeout(600)
    prop_visible = page.locator("#proposalsBox").inner_text()
    check("trưởng họ thấy hộp chờ duyệt", "Chờ Trưởng họ duyệt" in prop_visible)
    page.screenshot(path=f"{OUT}/05-cho-duyet.png")
    page.click("[data-prop-ok]"); page.wait_for_timeout(700)
    state2 = page.evaluate("""() => ({ inTree: __gp.getDb().members.some(m=>m.name==='Nguyễn Văn Đề Xuất'),
        pend: (__gp.getDb().proposals||[]).filter(p=>p.status==='pending').length })""")
    check("duyệt xong mới vào phả chính", state2["inTree"] and state2["pend"] == 0, str(state2))
    page.evaluate("""() => { __gp.getUi().dataset = {type:'personal'}; }""")

    # --- 6. Tra xưng hô 2 người ---
    page.click("[data-tab='kinship']"); page.wait_for_timeout(400)
    ids = page.evaluate("""() => { const ms = __gp.getDb().members;
        const child = ms.find(m => m.fatherId); return {a: child.id, b: child.fatherId}; }""")
    page.select_option("#kinA", ids["a"]); page.select_option("#kinB", ids["b"])
    page.click("#kinCalc"); page.wait_for_timeout(400)
    kin = page.locator("#kinResult").inner_text()
    check("tra xưng hô 2 người", "Bố" in kin, kin.split("\n")[0][:70])

    # --- 7. Nhắc ngày giỗ ---
    page.click("[data-tab='events']"); page.wait_for_timeout(400)
    gio = page.locator("#gioList").inner_text()
    check("danh sách ngày giỗ", len(gio.strip()) > 10, gio.split("\n")[0][:60])

    # --- 8. In phả đồ 120x240 ---
    page.click("[data-tab='tree']"); page.wait_for_timeout(800)
    page.click("[data-tab='backup']"); page.wait_for_timeout(400)
    with page.expect_download(timeout=90000) as dl:
        page.click("#btnPrint120")
    path = f"{OUT}/pha-do-120x240.png"
    dl.value.save_as(path)
    with open(path, "rb") as f:
        head = f.read(200)
    w, h = struct.unpack(">II", head[16:24])
    has_phys = b"pHYs" in head
    size_mb = os.path.getsize(path) / 1e6
    check("file in 120x240cm", w >= 4724 and h >= 9449 and abs(h / w - 2) < 0.01,
          f"{w}x{h}px, {size_mb:.1f}MB, pHYs={has_phys}")

    # --- 9. Cây trên điện thoại ---
    mob = browser.new_context(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"},
        ignore_https_errors=True)
    mp = mob.new_page()
    mp.on("dialog", lambda d: d.accept())
    mp.goto(BASE, wait_until="domcontentloaded", timeout=60000)
    mp.wait_for_timeout(1500)
    mp.evaluate("""() => { const b = document.getElementById('wSample'); if (b) b.click();
        const m = document.getElementById('accountModal'); if (m) m.classList.add('hidden'); }""")
    mp.wait_for_timeout(1000)
    mp.click("[data-tab='tree']"); mp.wait_for_timeout(1000)
    mp.screenshot(path=f"{OUT}/06-cay-dien-thoai.png")
    # chạm vào thẻ thật trong cây (class tnode)
    card = mp.locator("#treeSvg .tnode").first
    box = card.bounding_box()
    if box:
        mp.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        mp.wait_for_timeout(700)
    panel_visible = mp.locator("#memberPanel").is_visible()
    check("chạm thẻ trên điện thoại mở hồ sơ", panel_visible)
    mp.screenshot(path=f"{OUT}/07-ho-so-dien-thoai.png")

    real_errors = [e for e in errors if "favicon" not in e and "127.0.0.1" in e]
    check("không lỗi JS", len(real_errors) == 0, "; ".join(real_errors[:3]))
    browser.close()

fails = [r for r in results if not r[1]]
print(f"\n=== {len(results) - len(fails)}/{len(results)} PASS ===")
sys.exit(1 if fails else 0)
