#!/usr/bin/env python3
"""Screenshot every built page in gallery/pages/ for the index cards, and report console problems.

    python3 -I 07-three-engine/tools/thumbs.py [--only=<id>[,<id>…]] [--missing] [--jobs=3] [--reduced]

--reduced opens every page with prefers-reduced-motion on and saves gallery/thumbs/reduced/<id>.jpg instead, to check
that each page's single still frame looks finished.

Each page opens at #thumb (the words and buttons hide) in headless Chrome drawing with the graphics card. The tool
waits until the page sets data-ready (models and textures decoded), lets it settle, then saves
gallery/thumbs/<id>.jpg (500 x 350). Any console error, uncaught exception or three.js warning (they name an old or
wrong API) is printed and the run exits 1, so this doubles as the render check. Talks to Chrome over its DevTools
protocol with a small built-in websocket client. Needs Google Chrome; macOS's sips makes the JPEG. Standard library only.
"""
import base64
import json
import os
import random
import re
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
NOISE = re.compile(r"GPU stall|GroupMarkerNotSet|swiftshader|CVDisplayLink", re.I)


class Socket:
    """Just enough of a websocket client for Chrome's DevTools protocol; keeps console events as they arrive."""

    def __init__(self, url):
        host, rest = url[len("ws://"):].split("/", 1)
        name, port = host.split(":")
        self.s = socket.create_connection((name, int(port)), timeout=60)
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall(("GET /%s HTTP/1.1\r\nHost: %s\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                        "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n" % (rest, host, key)).encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.s.recv(1)
        self.n, self.events = 0, []

    def send(self, obj):
        data, mask = json.dumps(obj).encode(), os.urandom(4)
        n = len(data)
        head = bytes([0x81]) + (bytes([0x80 | n]) if n < 126 else bytes([0x80 | 126]) + struct.pack(">H", n)
                                if n < 65536 else bytes([0x80 | 127]) + struct.pack(">Q", n))
        self.s.sendall(head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def exact(self, n):
        b = b""
        while len(b) < n:
            chunk = self.s.recv(n - len(b))
            if not chunk:
                raise ConnectionError("Chrome closed the connection")
            b += chunk
        return b

    def recv(self):
        h = self.exact(2)
        n = h[1] & 0x7F
        if n == 126:
            n = struct.unpack(">H", self.exact(2))[0]
        elif n == 127:
            n = struct.unpack(">Q", self.exact(8))[0]
        return json.loads(self.exact(n))

    def call(self, method, **params):
        self.n += 1
        me = self.n
        self.send({"id": me, "method": method, "params": params})
        while True:
            m = self.recv()
            if m.get("id") == me:
                if "error" in m:
                    raise RuntimeError(m["error"])
                return m.get("result", {})
            if "method" in m:
                self.events.append(m)


def problems_from(events):
    out = []
    for e in events:
        p = e.get("params", {})
        if e["method"] == "Runtime.exceptionThrown":
            d = p.get("exceptionDetails", {})
            out.append("exception: " + (d.get("exception", {}).get("description") or d.get("text", ""))[:220])
        elif e["method"] == "Runtime.consoleAPICalled" and p.get("type") in ("error", "warning", "assert"):
            text = " ".join(str(a.get("value", a.get("description", ""))) for a in p.get("args", []))
            if not NOISE.search(text):
                out.append("%s: %s" % (p["type"], text[:220]))
    return out


def shoot(page, reduced=False):
    out = ROOT / "gallery" / "thumbs" / ("reduced" if reduced else "") / (page.stem + ".jpg")
    port = random.randint(20000, 45000)
    with tempfile.TemporaryDirectory() as tmp:
        proc = subprocess.Popen([CHROME, "--headless=new", "--use-angle=metal", "--enable-gpu", "--hide-scrollbars",
                                 "--remote-debugging-port=%d" % port, "--user-data-dir=" + tmp, "--window-size=1000,700",
                                 "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            tabs = None
            for _ in range(60):
                try:
                    tabs = json.load(urllib.request.urlopen("http://127.0.0.1:%d/json" % port, timeout=2))
                    break
                except OSError:
                    time.sleep(0.2)
            if not tabs:
                return page.stem, ["Chrome did not start"]
            ws = Socket([t for t in tabs if t["type"] == "page"][0]["webSocketDebuggerUrl"])
            ws.call("Runtime.enable")
            ws.call("Page.enable")
            ws.call("Emulation.setDeviceMetricsOverride", width=1000, height=700, deviceScaleFactor=1, mobile=False)
            if reduced:
                ws.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
            ws.call("Page.navigate", url=page.as_uri() + "#thumb")
            ready, start = False, time.time()
            while time.time() - start < 45:
                time.sleep(0.5)
                r = ws.call("Runtime.evaluate", expression="document.documentElement.dataset.ready||''", returnByValue=True)
                if r.get("result", {}).get("value") == "1":
                    ready = True
                    break
            time.sleep(1.2)   # let damping, fades and first animation frames settle
            shot = ws.call("Page.captureScreenshot", format="png")
            problems = problems_from(ws.events)
            if not ready:
                problems.append("the page never said it was ready (data-ready) within 45 s")
            png = Path(tmp) / "shot.png"
            png.write_bytes(base64.b64decode(shot["data"]))
            subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "82", "-z", "350", "500", str(png), "--out", str(out)],
                           capture_output=True)
            return page.stem, problems
        except (OSError, RuntimeError, ConnectionError) as err:
            return page.stem, ["could not drive Chrome: %s" % err]
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.kill()


def main(argv):
    if not Path(CHROME).exists():
        sys.exit("thumbs: Google Chrome is needed")
    only, missing, jobs, reduced = None, "--missing" in argv, 3, "--reduced" in argv
    for a in argv[1:]:
        if a.startswith("--only="):
            only = set(a.split("=", 1)[1].split(","))
        elif a.startswith("--jobs="):
            jobs = max(1, int(a.split("=", 1)[1]))
        elif a not in ("--missing", "--reduced"):
            sys.exit("thumbs: unknown option " + a)
    (ROOT / "gallery" / "thumbs" / ("reduced" if reduced else "")).mkdir(parents=True, exist_ok=True)
    pages = sorted((ROOT / "gallery" / "pages").glob("*.html"))
    if only:
        pages = [p for p in pages if p.stem in only]
    if missing:
        pages = [p for p in pages if not (ROOT / "gallery" / "thumbs" / (p.stem + ".jpg")).is_file()]
    if not pages:
        sys.exit("thumbs: no pages to shoot (run tools/build.py first)")
    bad = 0
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        for name, problems in pool.map(lambda p: shoot(p, reduced), pages):
            print("%s %s" % ("ok  " if not problems else "FAIL", name))
            for p in problems:
                print("       " + p)
            bad += bool(problems)
    print("thumbs: %d pages, %d with problems" % (len(pages), bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
