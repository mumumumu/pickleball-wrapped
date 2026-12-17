"""Render src/og.png (1200x630 link preview) and src/apple-touch-icon.png (180x180).

  pip install playwright && playwright install chromium
  python3 tools/make_images.py
"""
import asyncio, pathlib, re, sys
from playwright.async_api import async_playwright

root = pathlib.Path(__file__).resolve().parent.parent
src = root / "src"
tpl = (src / "template.html").read_text()
court = re.search(r'(<svg viewBox="0 0 520 330".*?</svg>)', tpl, re.S).group(1)
palette = re.search(r":root\{.*?\}", tpl).group(0)
fav = (src / "favicon.svg").read_text()

OG = f"""<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@800;900&family=Inter:wght@600&display=block" rel="stylesheet">
<style>
{palette}
body{{margin:0;width:1200px;height:630px;background:var(--court);color:#fff;font-family:Inter,sans-serif;display:grid;grid-template-columns:520px 1fr;align-items:center;gap:56px;padding:0 64px;box-sizing:border-box;overflow:hidden}}
h1{{font:900 92px/1 Archivo,sans-serif;margin:0;letter-spacing:-.01em}} h1 b{{color:var(--ball);display:block}}
p{{font-size:30px;line-height:1.35;margin:24px 0 0;opacity:.92}} .u{{font:800 30px Archivo,sans-serif;color:var(--ball);margin-top:34px}}
svg{{width:100%;filter:drop-shadow(0 18px 30px rgba(0,0,0,.3))}}
</style></head><body>
<div><h1>Pickleball <b>Wrapped</b></h1><p>Your year on court: sessions, streaks and the people you played with.</p><div class="u">dink.lmao.dev</div></div>
{court}</body></html>"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv) > 1 else None)
        pg = await b.new_page(viewport={"width": 1200, "height": 630})
        await pg.set_content(OG, wait_until="networkidle")
        await pg.evaluate("document.fonts.ready")
        print("Archivo loaded:", await pg.evaluate("document.fonts.check('900 92px Archivo')"))
        await pg.screenshot(path=str(src / "og.png"))
        pg = await b.new_page(viewport={"width": 180, "height": 180})
        await pg.set_content(f"<body style='margin:0'>{fav.replace('<svg ', '<svg width=180 height=180 ')}</body>")
        await pg.screenshot(path=str(src / "apple-touch-icon.png"), omit_background=True)
        await b.close()

asyncio.run(main())
