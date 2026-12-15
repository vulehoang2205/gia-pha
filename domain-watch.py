#!/usr/bin/env python3
"""Săn tên miền giaphadongho.vn cho app Gia Phả.
Chạy mỗi ngày 1 lần (cron). In ra EVENT: ... khi có thay đổi cần báo user.
"""
import json, os, subprocess, urllib.request

STATE_FILE = os.path.expanduser("~/workspace/goals/gia-ph-ph-n-m-m-qu-n-l-gia-ph-offline/hidden_files/domain-watch-state.json")
DOMAIN = "giaphadongho.vn"
FALLBACK = "giapha-dongho.vn"
VERCEL_IP_PREFIX = "76.76.21."
WWW = "www.giaphadongho.io.vn"  # CNAME www -> cname.vercel-dns.com (user thêm ở Tenten 2026-10-09); check 1 lần rồi thôi

def doh(name, rtype="A"):
    url = f"https://dns.google/resolve?name={name}&type={rtype}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.load(r)

def check_domain(name):
    """Trả về: available | held | pointed (đã trỏ về Vercel)"""
    try:
        d = doh(name)
    except Exception as e:
        return f"error:{e}"
    if d.get("Status") == 3:
        return "available"
    answers = [a["data"] for a in d.get("Answer", []) if a.get("type") == 1]
    if any(a.startswith(VERCEL_IP_PREFIX) for a in answers):
        return "pointed"
    return "held"


def check_cname(name):
    """Kiểm tra bản ghi CNAME đã tồn tại chưa. Trả về: missing | set:<target>"""
    try:
        d = doh(name, "CNAME")
    except Exception as e:
        return f"error:{e}"
    if d.get("Status") == 3:
        return "missing"
    for a in d.get("Answer", []):
        if a.get("type") == 5:
            return "set:" + a.get("data", "")
    return "missing"

def load_state():
    try:
        with open(STATE_FILE) as f:
            return json.load(f)
    except Exception:
        return {}

def save_state(s):
    os.makedirs(os.path.dirname(STATE_FILE), exist_ok=True)
    with open(STATE_FILE, "w") as f:
        json.dump(s, f)

def main():
    prev = load_state()
    cur_main = check_domain(DOMAIN)
    cur_fb = check_domain(FALLBACK)
    cur_www = check_cname(WWW)
    events = []
    if cur_main == "available" and prev.get(DOMAIN) != "available":
        events.append(f"EVENT: {DOMAIN} ĐÃ ĐƯỢC NHẢ RA — có thể mua ngay trên tenten.vn/matbao.net!")
    if cur_main == "pointed" and prev.get(DOMAIN) != "pointed":
        events.append(f"EVENT: {DOMAIN} đã được trỏ DNS về Vercel — cần gắn domain vào project giapha và báo user.")
    if cur_main.startswith("error"):
        events.append(f"NOTE: kiểm tra {DOMAIN} lỗi: {cur_main}")
    # www.giaphadongho.io.vn: báo 1 lần duy nhất khi CNAME xuất hiện
    if cur_www.startswith("set") and not str(prev.get(WWW, "")).startswith("set"):
        events.append(f"EVENT: {WWW} đã có bản ghi CNAME ({cur_www}) — kiểm tra https://{WWW} trả 200 rồi báo user là www đã chạy được.")
    print(f"{DOMAIN}={cur_main} {FALLBACK}={cur_fb} {WWW}={cur_www}")
    save_state({DOMAIN: cur_main, FALLBACK: cur_fb, WWW: cur_www})
    for e in events:
        print(e)

if __name__ == "__main__":
    main()
