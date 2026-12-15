"""Local CONNECT forwarder: injects Proxy-Authorization, forwards to egress proxy."""
import asyncio, base64, os, sys
from urllib.parse import urlparse

u = urlparse(os.environ["https_proxy"])
UPSTREAM = (u.hostname, u.port or 3128)
AUTH = base64.b64encode(f"{u.username}:{u.password}".encode()).decode()
LISTEN_PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 18888

async def pipe(r, w):
    try:
        while True:
            chunk = await r.read(65536)
            if not chunk:
                break
            w.write(chunk)
            await w.drain()
    except Exception:
        pass
    try:
        w.close()
    except Exception:
        pass

async def handle(reader, writer):
    uw = None
    try:
        data = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 20)
        req_line = data.decode(errors="replace").split("\r\n")[0]
        parts = req_line.split()
        if len(parts) < 2 or parts[0] != "CONNECT":
            writer.write(b"HTTP/1.1 400 Bad Request\r\n\r\n")
            await writer.drain()
            writer.close()
            return
        host_port = parts[1]
        ur, uw = await asyncio.open_connection(*UPSTREAM)
        uw.write(f"CONNECT {host_port} HTTP/1.1\r\nHost: {host_port}\r\n"
                 f"Proxy-Authorization: Basic {AUTH}\r\n\r\n".encode())
        await uw.drain()
        resp = await asyncio.wait_for(ur.readuntil(b"\r\n\r\n"), 20)
        if b" 200 " not in resp.split(b"\r\n")[0]:
            writer.write(b"HTTP/1.1 502 Bad Gateway\r\n\r\n")
            await writer.drain()
            writer.close()
            uw.close()
            return
        writer.write(b"HTTP/1.1 200 Connection Established\r\n\r\n")
        await writer.drain()
        await asyncio.gather(pipe(reader, uw), pipe(ur, writer))
    except Exception:
        try:
            writer.close()
        except Exception:
            pass
        if uw:
            try:
                uw.close()
            except Exception:
                pass

async def main():
    srv = await asyncio.start_server(handle, "127.0.0.1", LISTEN_PORT)
    print(f"forward proxy on 127.0.0.1:{LISTEN_PORT}", flush=True)
    await srv.serve_forever()

asyncio.run(main())
