#!/usr/bin/env python3
"""Frame-accurate renderer: drives harness.html in headless Chromium (SwiftShader WebGL2),
grabs each frame as JPEG, optionally crossfades the loop seam, and encodes MP4 with ffmpeg.

Usage:
  render.py SCENE --w 1280 --h 720 [--frames N] [--still T] [--seam K] [--out DIR] [--fps 24]
"""
import argparse, asyncio, base64, os, shutil, subprocess, sys, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial

ROOT = os.path.dirname(os.path.abspath(__file__))


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = partial(QuietHandler, directory=ROOT)
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    th = threading.Thread(target=httpd.serve_forever, daemon=True)
    th.start()
    return httpd


async def run(args):
    from playwright.async_api import async_playwright
    httpd = serve()
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/harness.html?scene={args.scene}&w={args.w}&h={args.h}"
    for kv in args.param or []:
        url += "&" + kv
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": args.w, "height": args.h})
        msgs = []
        pg.on("console", lambda m: msgs.append(m.text))
        await pg.goto(url)
        await pg.wait_for_function("window.__ready === true", timeout=120000)
        err = await pg.evaluate("window.__error")
        if err:
            print("SCENE ERROR:\n" + err[:6000])
            for m in msgs[-20:]:
                print("console:", m)
            await b.close()
            sys.exit(2)
        dur = await pg.evaluate("window.__dur")
        fps = args.fps or await pg.evaluate("window.__fps")
        if args.still is not None:
            stills = [float(s) for s in str(args.still).split(",")]
            os.makedirs(args.out, exist_ok=True)
            for s in stills:
                t0 = time.time()
                await pg.evaluate(f"window.__render({s})")
                data = await pg.evaluate("window.__grab(0.93)")
                fn = os.path.join(args.out, f"{args.scene}_still_{s:05.2f}.jpg")
                with open(fn, "wb") as f:
                    f.write(base64.b64decode(data.split(",", 1)[1]))
                print(f"still t={s} -> {fn} ({time.time()-t0:.2f}s)")
            await b.close()
            return
        n = args.frames or int(round(dur * fps))
        k = args.seam
        total = n + k
        fdir = os.path.join(args.out, f"{args.scene}_frames")
        if os.path.isdir(fdir):
            shutil.rmtree(fdir)
        os.makedirs(fdir)
        t_start = time.time()
        for i in range(total):
            t = i / fps
            await pg.evaluate(f"window.__render({t})")
            data = await pg.evaluate("window.__grab(0.95)")
            with open(os.path.join(fdir, f"f{i:05d}.jpg"), "wb") as f:
                f.write(base64.b64decode(data.split(",", 1)[1]))
            if i % 24 == 0:
                el = time.time() - t_start
                print(f"{args.scene}: frame {i}/{total} ({el/(i+1):.2f}s/frame)", flush=True)
        await b.close()
    httpd.shutdown()
    # seam crossfade: out[j] = mix(frame[n+j], frame[j], j/k) for j<k
    if k > 0:
        from PIL import Image
        for j in range(k):
            a = j / k
            A = Image.open(os.path.join(fdir, f"f{n+j:05d}.jpg")).convert("RGB")
            B = Image.open(os.path.join(fdir, f"f{j:05d}.jpg")).convert("RGB")
            Image.blend(A, B, a).save(os.path.join(fdir, f"f{j:05d}.jpg"), quality=95)
        for j in range(n, total):
            os.remove(os.path.join(fdir, f"f{j:05d}.jpg"))
    print(f"rendered {n} frames in {time.time()-t_start:.1f}s")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("scene")
    ap.add_argument("--w", type=int, default=1280)
    ap.add_argument("--h", type=int, default=720)
    ap.add_argument("--frames", type=int, default=0)
    ap.add_argument("--fps", type=int, default=0)
    ap.add_argument("--seam", type=int, default=0)
    ap.add_argument("--still", default=None)
    ap.add_argument("--out", default=os.path.join(ROOT, "out"))
    ap.add_argument("--param", action="append")
    args = ap.parse_args()
    asyncio.run(run(args))
