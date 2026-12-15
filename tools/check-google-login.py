#!/usr/bin/env python3
# Kiểm tra đăng nhập Google trên bản live: bấm nút -> popup chọn tài khoản Google hiện ra?
# KHÔNG nhập mật khẩu, chỉ kiểm chứng cấu hình (provider + domain được phép).
import os
from playwright.sync_api import sync_playwright

OUT = os.path.expanduser("~/workspace/gia-pha/marketing/preview-v61")
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--ignore-certificate-errors"])
    ctx = browser.new_context(
        viewport={"width": 1280, "height": 900},
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"},
        ignore_https_errors=True)
    page = ctx.new_page()
    msgs = []
    page.on("console", lambda m: msgs.append(m.type + ": " + m.text))
    page.goto("https://giaphadongho.io.vn/", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_timeout(3000)
    btn = page.locator("#btnGoogle")
    print("nút Google trang chủ:", btn.count(), btn.first.inner_text() if btn.count() else "")
    btn.first.scroll_into_view_if_needed()
    try:
        with ctx.expect_page(timeout=20000) as popup_info:
            btn.first.click()
        popup = popup_info.value
        popup.wait_for_load_state("domcontentloaded", timeout=30000)
        popup.wait_for_timeout(2500)
        print("popup URL:", popup.url[:120])
        print("popup title:", popup.title())
        popup.screenshot(path=f"{OUT}/08-dang-nhap-google.png")
        body = popup.locator("body").inner_text()[:300].replace("\n", " | ")
        print("popup nội dung:", body)
    except Exception as e:
        print("KHÔNG mở được popup:", str(e)[:200])
        page.screenshot(path=f"{OUT}/08-dang-nhap-google-loi.png")
        print("trang hiện tại:", page.url)
        err = page.locator("#authMsg").inner_text() if page.locator("#authMsg").count() else ""
        print("thông báo lỗi trên trang:", err)
    auth_msgs = [m for m in msgs if "auth" in m.lower() or "firebase" in m.lower()]
    print("console liên quan auth:", auth_msgs[:5])
    browser.close()
