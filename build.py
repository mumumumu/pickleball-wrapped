"""Build public/ (the Pickleball Wrapped site) from src/.

  python3 build.py
"""
import html, json, pathlib, re, shutil, urllib.parse

root = pathlib.Path(__file__).resolve().parent
src, out = root / "src", root / "public"
pack = lambda obj: json.dumps(obj, separators=(",", ":")).replace("</", "<\\/")

script = (src / "extract.js").read_text()
# Bookmarklet: the same script, minus whole-line comments and indentation.
lines = [l.strip() for l in script.splitlines() if l.strip() and not l.strip().startswith("//")]
bookmarklet = "javascript:" + urllib.parse.quote("\n".join(lines), safe="(){}[];,=+-*/<>!?:.'\"`$&|^~@")
favicon = urllib.parse.quote(re.sub(r"\s+", " ", (src / "favicon.svg").read_text().strip()), safe=" =:/'.")

page = ((src / "template.html").read_text()
        .replace("/*SCRIPT*/", html.escape(script, quote=False))
        .replace("/*BOOKMARKLET*/", html.escape(bookmarklet, quote=True))
        .replace("/*FAVICON*/", favicon)
        .replace("/*SAMPLE*/", pack(json.loads((src / "sample.json").read_text())))
        .replace("/*EMBEDDED*/", "null"))
out.mkdir(exist_ok=True)
(out / "index.html").write_text(page)
(out / "extract.js").write_text(script)
for f in ("favicon.svg", "og.png", "apple-touch-icon.png"):
    if (src / f).exists():
        shutil.copy(src / f, out / f)
print(f"public/index.html: {len(page):,} bytes, bookmarklet {len(bookmarklet):,} chars")
