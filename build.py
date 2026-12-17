"""Build public/index.html (the Pickleball wrapped maker) from src/.

  python3 build.py
"""
import html, json, pathlib

root = pathlib.Path(__file__).resolve().parent
src = root / "src"
pack = lambda obj: json.dumps(obj, separators=(",", ":")).replace("</", "<\\/")
page = ((src / "template.html").read_text()
        .replace("/*SCRIPT*/", html.escape((src / "extract.js").read_text(), quote=False))
        .replace("/*SAMPLE*/", pack(json.loads((src / "sample.json").read_text())))
        .replace("/*EMBEDDED*/", "null"))
(root / "public").mkdir(exist_ok=True)
(root / "public" / "index.html").write_text(page)
(root / "public" / "extract.js").write_text((src / "extract.js").read_text())
print(f"public/index.html: {len(page):,} bytes")
