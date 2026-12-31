"""Regenerate the silent, first-party demo loops. Run after npm ci with Python Playwright, Chromium and FFmpeg available."""
from base64 import b64encode,b64decode
from pathlib import Path
import shutil,subprocess,sys
from playwright.sync_api import sync_playwright

folder=Path(__file__).resolve().parent
client=folder.parents[1]
assets=client/"public"/"tours"
assets.mkdir(exist_ok=True)
font=client/"node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-standard-normal.woff2"
image=client/"public/growth/merchant.webp"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium") or shutil.which("google-chrome"))
    page=browser.new_page()
    page.set_content((folder/"frames.html").read_text())
    page.evaluate("([font, photo])=>loadAssets(font,photo)", [b64encode(file.read_bytes()).decode() for file in (font,image)])
    for intent in sys.argv[1:] or ["local","web","team"]:
        assert intent in ("local","web","team")
        fps=24
        cmd=["ffmpeg","-loglevel","error","-y","-f","image2pipe","-vcodec","png","-r",str(fps),"-i","-",
             "-an","-c:v","libx264","-pix_fmt","yuv420p","-crf","22","-preset","medium","-threads","2","-g","48","-movflags","+faststart",str(assets/(intent+".mp4"))]
        poster=page.evaluate("i=>poster(i)",intent)
        (assets/(intent+".webp")).write_bytes(b64decode(poster.split(',')[1]))
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
            for frame in range(fps*12):
                data=page.evaluate("([i,t])=>paint(i,t)",[intent,frame/fps])
                # PNG avoids transferring a large raw canvas over the browser connection.
                encoder.stdin.write(b64decode(data.split(',')[1]))
            encoder.stdin.close()
            if encoder.wait()!=0:raise SystemExit("Video encoding failed")
        print("Rendered",intent,flush=True)
    browser.close()
