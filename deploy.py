#!/usr/bin/env python3
"""Deploy Gia Phả lên Vercel: upload từng file -> create_deployment -> assign_alias."""
import base64, hashlib, json, os, subprocess, sys, time

ROOT = os.path.dirname(os.path.abspath(__file__))
FILES = [
    "index.html", "app.html", "xem-ho.html", "demo.html", "danh-ba.html", "admin.html",
    "privacy.html", "terms.html",
    "manifest.json", "sw.js", "vercel.json",
    "css/style.css", "css/site.css", "css/chatbot.css",
    "js/lunar.js", "js/store.js", "js/tree.js", "js/sample.js", "js/app.js", "js/app2.js",
    "js/kinship.js", "js/gallery.js", "js/qrcode.min.js", "js/gedcom.js", "js/pdfimport.js", "js/chatbot.js",
    "js/vankhan.js", "js/anticopy.js", "js/firebase-config.js", "js/cloud.js", "js/clan.js",
    "img/hero-tree.jpg", "img/hero-family.jpg", "img/lich-viec-ho.jpg", "img/tong-quan.jpg",
    "icons/icon-192.png", "icons/icon-512.png",
    "icons/maskable-512.png", "icons/apple-touch-icon.png",
]
PROJECT = "giapha"
# giapha.vercel.app đã có người khác dùng — 3 alias thật của app:
ALIASES = [
    "giapha-dongho.vercel.app",   # chính
    "donghogiapha.vercel.app",
    "giapha-dientu.vercel.app",
]

def call_tool(name, args):
    p = subprocess.run(
        ["vercel", "call-tool", "--name", name, "--arguments-json", json.dumps(args)],
        capture_output=True, text=True, timeout=120,
    )
    if p.returncode != 0:
        print("TOOL FAILED:", name, p.stderr[-2000:], file=sys.stderr)
        sys.exit(1)
    out = json.loads(p.stdout)
    # envelope: {"content":[{"text":"<json>"}]} hoặc {"result":{"content":[...]}}
    content = out.get("content") or out.get("result", {}).get("content") or []
    if content and isinstance(content[0], dict) and "text" in content[0]:
        if out.get("isError") or out.get("result", {}).get("isError"):
            print("API ERROR:", name, content[0]["text"][:500], file=sys.stderr)
            sys.exit(1)
        try:
            return json.loads(content[0]["text"])
        except Exception:
            return out
    return out

def sha1_of(path):
    h = hashlib.sha1()
    with open(path, "rb") as f:
        h.update(f.read())
    return h.hexdigest()

refs = []
TERSER = os.path.expanduser("~/.node-tools/node_modules/.bin/terser") if os.path.exists(os.path.expanduser("~/.node-tools/node_modules/.bin/terser")) else os.path.expanduser("~/workspace/.node-tools/node_modules/.bin/terser")

def maybe_minify(path, rel):
    # file JS > 75KB: minify trước khi upload (giới hạn argv ~128KB)
    if not rel.endswith(".js") or os.path.getsize(path) <= 75 * 1024:
        with open(path, "rb") as f:
            return f.read()
    out = path + ".min.tmp"
    p = subprocess.run([TERSER, path, "-c", "-m", "-o", out], capture_output=True, text=True, timeout=60)
    if p.returncode != 0 or not os.path.exists(out):
        print(f"terser thất bại cho {rel}, dùng file gốc", file=sys.stderr)
        with open(path, "rb") as f:
            return f.read()
    with open(out, "rb") as f:
        raw = f.read()
    os.remove(out)
    print(f"  minify {rel}: {os.path.getsize(path)}B -> {len(raw)}B", flush=True)
    return raw

for rel in FILES:
    path = os.path.join(ROOT, rel)
    raw = maybe_minify(path, rel)
    sha = hashlib.sha1(raw).hexdigest()
    size = len(raw)
    print(f"upload {rel} ({size}B, sha {sha[:8]}...)", flush=True)
    r = call_tool("upload_file", {
        "requestBody": base64.b64encode(raw).decode(),
        "xVercelDigest": sha,
        "contentLength": size,
    })
    # upload_file thành công trả body rỗng -> dùng sha local
    refs.append({"file": rel, "sha": sha, "size": size})

print("create_deployment...", flush=True)
dep = call_tool("create_deployment", {
    "requestBody": {
        "name": PROJECT,
        "project": PROJECT,
        "projectSettings": {"framework": None},
        "target": "production",
        "files": refs,
    }
})
dep_obj = dep.get("result", {}).get("deployment", dep)
dep_id = dep_obj.get("id")
dep_url = dep_obj.get("url")
if not dep_id:
    print("KHÔNG lấy được deployment id:", json.dumps(dep)[:500], file=sys.stderr)
    sys.exit(1)
print("deployment:", dep_id, dep_url)

# chờ READY
for _ in range(40):
    time.sleep(6)
    st = call_tool("get_deployment", {"idOrUrl": dep_id})
    dep_st = st.get("result", {}).get("deployment", st)
    state = dep_st.get("readyState") or dep_st.get("state")
    print("state:", state, flush=True)
    if state in ("READY", "ERROR", "CANCELED"):
        break

for alias in ALIASES:
    print("assign_alias", alias, flush=True)
    al = call_tool("assign_alias", {"id": dep_id, "requestBody": {"alias": alias}})
    print("alias result:", json.dumps(al)[:500])
print("DONE -> " + ", ".join("https://" + a for a in ALIASES))
