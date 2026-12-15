#!/usr/bin/env python3
"""Chụp ảnh thật từ web app Gia Phả cho series bài FB 8h sáng.
- Dùng Playwright + Chromium headless, viewport desktop 1920x1000.
- Qua forward proxy nội bộ 127.0.0.1:18888 (tự khởi động nếu chưa chạy).
- Bấm "Xem thử với dữ liệu mẫu" (KHÔNG đăng nhập, KHÔNG tạo tài khoản).
- Chỉ chụp màn hình; không sửa/xóa dữ liệu trên site.
- Chạy: python3 tools/shot-fb.py [NN ...] (không tham số = chụp tất cả đã khai báo)
"""
import os, sys, time, socket, subprocess

BASE_LIVE = "https://giaphadongho.io.vn"
BASE_LOCAL = "http://127.0.0.1:18923"  # serve thư mục gia-pha: python3 -m http.server 18923
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "marketing")
PROXY_PORT = 18888
VW, VH = 1920, 1000

# (nn, tab data-tab | None, heading text để cuộn tới trong tab | None)
SHOTS = [
    ("01", "tree", None),
    ("02", "members", None),
    ("03", "events", None),
    ("04", "sharedclan", None),
    ("05", "backup", "Xuất sách gia phả"),
    ("06", "backup", "File in khổ lớn"),
    ("07", "backup", "OCR sổ giấy cũ"),
    ("08", "backup", "Nhập/xuất GEDCOM"),
    ("09", "events", None),
    ("10", "dashboard", None),
    ("11", "members", None),
    ("12", "backup", "Trang công khai"),
    ("13", "backup", "Sao lưu dữ liệu"),
    ("14", "dashboard", None),
]

LOCAL_PORT = 18923
LOCAL_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

def ensure_proxy():
    s = socket.socket()
    try:
        s.connect(("127.0.0.1", PROXY_PORT))
        s.close()
        return None
    except OSError:
        pass
    fw = "/home/hatch/workspace/moi-gioi-pro/tools/fwd-proxy.py"
    p = subprocess.Popen([sys.executable, fw, str(PROXY_PORT)],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(20):
        time.sleep(0.5)
        s = socket.socket()
        try:
            s.connect(("127.0.0.1", PROXY_PORT))
            s.close()
            print("forward proxy started", flush=True)
            return p
        except OSError:
            pass
    raise RuntimeError("không khởi động được forward proxy")

def shot(page, nn, tab, scroll_text, base):
    page.goto(base + "/app.html", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_timeout(2500)
    # Bấm nút xem thử với dữ liệu mẫu nếu hiện (màn hình chào)
    try:
        btn = page.locator("#wSample")
        if btn.count() and btn.first.is_visible(timeout=4000):
            btn.first.click()
            page.wait_for_timeout(2500)
        else:
            t = page.get_by_text("Xem thử với dữ liệu mẫu")
            if t.count() and t.first.is_visible(timeout=4000):
                t.first.click()
                page.wait_for_timeout(2500)
    except Exception as e:
        print(f"[{nn}] lưu ý nút xem thử: {e}", flush=True)
    if tab:
        tb = page.locator(f'.tab[data-tab="{tab}"]')
        if tb.count():
            tb.first.click()
            page.wait_for_timeout(1500)
    # Cuộn tới thẻ có tiêu đề chứa scroll_text (nếu có)
    if scroll_text:
        try:
            page.evaluate("""(txt) => {
                const hs = [...document.querySelectorAll('.card-box h3')];
                const h = hs.find(e => e.textContent.includes(txt));
                if (h) h.scrollIntoView({block: 'center'});
            }""", scroll_text)
            page.wait_for_timeout(1200)
        except Exception as e:
            print(f"[{nn}] lưu ý cuộn '{scroll_text}': {e}", flush=True)
    out = os.path.join(OUT, f"fb-autopost-img-{nn}.png")
    page.screenshot(path=out)
    print(f"[{nn}] đã lưu {out}", flush=True)

def ensure_local_server():
    """Khởi động http.server phục vụ thư mục gia-pha nếu chưa chạy."""
    s = socket.socket()
    try:
        s.connect(("127.0.0.1", LOCAL_PORT))
        s.close()
        return None
    except OSError:
        pass
    p = subprocess.Popen([sys.executable, "-m", "http.server", str(LOCAL_PORT)],
                         cwd=LOCAL_DIR,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(20):
        time.sleep(0.5)
        s = socket.socket()
        try:
            s.connect(("127.0.0.1", LOCAL_PORT))
            s.close()
            print(f"local server started :{LOCAL_PORT}", flush=True)
            return p
        except OSError:
            pass
    raise RuntimeError("không khởi động được local server")

def main():
    wants = sys.argv[1:] or [n for n, _, _ in SHOTS]
    ensure_proxy()
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        # 1) Thử bản live qua proxy nội bộ
        try:
            browser = pw.chromium.launch(
                headless=True,
                proxy={"server": f"http://127.0.0.1:{PROXY_PORT}"},
                args=["--ignore-certificate-errors", "--disable-blink-features=AutomationControlled"],
            )
            ctx = browser.new_context(viewport={"width": VW, "height": VH}, locale="vi-VN")
            page = ctx.new_page()
            try:
                page.goto(BASE_LIVE, wait_until="domcontentloaded", timeout=45000)
                print("dùng bản live " + BASE_LIVE, flush=True)
                for nn, tab, ocr in SHOTS:
                    if nn in wants:
                        shot(page, nn, tab, ocr, BASE_LIVE)
                return
            finally:
                browser.close()
        except Exception as e:
            print(f"bản live không truy cập được ({e}); chuyển sang serve local (cùng mã nguồn)", flush=True)
        # 2) Fallback: serve local — cùng code, không qua proxy
        ensure_local_server()
        browser = pw.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={"width": VW, "height": VH}, locale="vi-VN")
        page = ctx.new_page()
        try:
            for nn, tab, ocr in SHOTS:
                if nn in wants:
                    shot(page, nn, tab, ocr, BASE_LOCAL)
        finally:
            browser.close()

if __name__ == "__main__":
    main()
