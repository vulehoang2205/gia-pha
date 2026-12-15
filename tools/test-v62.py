#!/usr/bin/env python3
"""Test v62: kho tư liệu phân loại Ảnh/Giấy tờ + đồng bộ cloud (giả lập)."""
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8899/app.html"
results = []
def check(name, ok, extra=""):
    results.append((name, ok))
    print(("PASS" if ok else "FAIL"), name, extra)

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--ignore-certificate-errors"],
        proxy={"server": "http://127.0.0.1:18888", "bypass": "localhost,127.0.0.1"})
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(1800)
    pg.evaluate("""() => {
      const s = document.getElementById('wSample'); if (s) s.click();
      const m = document.getElementById('accountModal'); if (m) m.style.display='none';
    }""")
    pg.wait_for_timeout(600)

    # Thêm 1 ảnh + 1 giấy tờ + 1 item cũ không có kind/scope (tương thích ngược)
    pg.evaluate("""async () => {
      const px = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';
      await Gallery.clear();
      await Gallery.add({kind:'photo', title:'Nhà thờ họ', dataUrl:px, scope:'personal', by:'test@x.vn'});
      await Gallery.add({kind:'doc', title:'Sắc phong 1902', dataUrl:px, scope:'personal'});
      await Gallery.add({title:'Ảnh cũ chưa phân loại', dataUrl:px});
      window.__gp.switchTab('gallery');
    }""")
    pg.wait_for_timeout(1200)

    txt = pg.evaluate("() => document.getElementById('view-gallery').innerText")
    check("Tiêu đề kho tư liệu", "Kho tư liệu dòng họ" in txt)
    check("Đếm 3 tư liệu (2 ảnh, 1 giấy tờ)", "3 tư liệu (2 ảnh, 1 giấy tờ)" in txt, txt[:200].replace("\n"," | "))
    check("Nhãn 📄 Giấy tờ trên thẻ", "📄 Giấy tờ" in txt)
    check("Chưa đăng nhập -> báo lưu trên máy", "chỉ lưu trên máy" in txt)
    n_all = pg.evaluate("() => document.querySelectorAll('#galleryGrid .g-item').length")
    check("Hiện đủ 3 thẻ", n_all == 3, str(n_all))

    # Lọc giấy tờ
    pg.evaluate("() => document.querySelector('[data-gfilter=doc]').click()")
    pg.wait_for_timeout(900)
    n_doc = pg.evaluate("() => document.querySelectorAll('#galleryGrid .g-item').length")
    cap = pg.evaluate("() => document.getElementById('galleryGrid').innerText")
    check("Lọc giấy tờ còn 1", n_doc == 1 and "Sắc phong" in cap, cap[:120])

    # Lọc ảnh
    pg.evaluate("() => document.querySelector('[data-gfilter=photo]').click()")
    pg.wait_for_timeout(900)
    n_photo = pg.evaluate("() => document.querySelectorAll('#galleryGrid .g-item').length")
    check("Lọc ảnh còn 2 (gồm ảnh cũ)", n_photo == 2, str(n_photo))

    # Giả lập cloud: đăng nhập nhưng rules chưa publish -> permission-denied
    pg.evaluate("""() => {
      window.Cloud.supported = true;
      window.Cloud.user = {uid: 'test-uid'};
      const denied = () => { const e = new Error('denied'); e.code = 'permission-denied'; return Promise.reject(e); };
      window.Cloud.db = { collection: () => ({ doc: () => ({ collection: () => ({ get: denied, doc: () => ({set: denied, delete: denied}) }) }) }) };
      window.__gp.switchTab('dashboard');
      window.__gp.switchTab('gallery');
    }""")
    pg.wait_for_timeout(1200)
    sync_txt = pg.evaluate("() => document.getElementById('gallerySync').textContent")
    check("Rules chưa publish -> cảnh báo rõ", "chưa được bật" in sync_txt, sync_txt)

    # Giả lập cloud OK: 1 tư liệu trên cloud tải về máy + 3 local tải lên
    pg.evaluate("""() => {
      window.__cloudStore = {
        'cloud1': {kind:'doc', title:'Gia phả bản gốc 1935', memberId:null,
                   dataUrl: document.querySelector('#galleryGrid img').src,
                   name:'gp.jpg', createdAt:new Date().toISOString(), by:'truongho@x.vn'}
      };
      const coll = {
        get: () => Promise.resolve({ forEach: cb => Object.keys(window.__cloudStore).forEach(id =>
          cb({id, data: () => window.__cloudStore[id]})) }),
        doc: id => ({
          set: d => { window.__cloudStore[id] = d; return Promise.resolve(); },
          delete: () => { delete window.__cloudStore[id]; return Promise.resolve(); }
        })
      };
      window.Cloud.db = { collection: () => ({ doc: () => ({ collection: () => coll }) }) };
      window.__gp.switchTab('dashboard');
      window.__gp.switchTab('gallery');
    }""")
    pg.wait_for_timeout(1500)
    sync_txt = pg.evaluate("() => document.getElementById('gallerySync').textContent")
    check("Đồng bộ cloud OK", "Đã đồng bộ cloud" in sync_txt, sync_txt)
    cloud_n = pg.evaluate("() => Object.keys(window.__cloudStore).length")
    check("3 local đã tải lên cloud (tổng 4)", cloud_n == 4, str(cloud_n))
    pg.evaluate("() => document.querySelector('[data-gfilter=all]').click()")
    pg.wait_for_timeout(900)
    n_after = pg.evaluate("() => document.querySelectorAll('#galleryGrid .g-item').length")
    cap = pg.evaluate("() => document.getElementById('galleryGrid').innerText")
    check("Tư liệu cloud hiện trên máy (4 thẻ)", n_after == 4 and "Gia phả bản gốc" in cap, str(n_after))

    pg.screenshot(path="marketing/preview-v62-gallery.png")
    real_errs = [e for e in errs if "donghogiapha" not in e]
    check("Không lỗi JS", not real_errs, "; ".join(real_errs[:3]))
    b.close()

ok = sum(1 for _, v in results if v)
print(f"\n{ok}/{len(results)} PASS")
sys.exit(0 if ok == len(results) else 1)
