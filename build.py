"""Build public/ (the Pickleball Wrapped site) from src/.

  python3 build.py                       the public site, which opens on the sample season
  python3 build.py club-a.json [club-b.json ...]
                                         a private copy that opens on those exports instead
"""
import html, json, pathlib, re, shutil, sys, urllib.parse

root = pathlib.Path(__file__).resolve().parent
src, out = root / "src", root / "public"
read = lambda name: (src / name).read_text()
pack = lambda text: json.dumps(json.loads(text), separators=(",", ":")).replace("</", "<\\/")

SCRIPTS_SHARING_ONE_SCOPE = ("stats.js", "page.js")


def without_comment_lines_or_indentation(script):
    lines = [l.strip() for l in script.splitlines()]
    return "\n".join(l for l in lines if l and not l.startswith("//"))


def fill_placeholders_in_one_pass(template, fills):
    return re.sub(r"/\*([A-Z]+)\*/", lambda m: fills[m[1]], template)


script = read("extract.js")
bookmarklet = "javascript:" + urllib.parse.quote(without_comment_lines_or_indentation(script), safe="(){}[];,=+-*/<>!?:.'\"`$&|^~@")

fills = {
    "SCRIPT": html.escape(script, quote=False),
    "BOOKMARKLET": html.escape(bookmarklet, quote=True),
    "FAVICON": urllib.parse.quote(re.sub(r"\s+", " ", read("favicon.svg").strip()), safe=" =:/'."),
    "PAGE": "".join(read(name) for name in SCRIPTS_SHARING_ONE_SCOPE),
    "SAMPLE": pack(read("sample.json")),
    "EMBEDDED": pack(json.dumps([json.loads(pathlib.Path(f).read_text()) for f in sys.argv[1:]])) if len(sys.argv) > 1 else "null",
}
page = fill_placeholders_in_one_pass(read("template.html"), fills)

out.mkdir(exist_ok=True)
(out / "index.html").write_text(page)
(out / "extract.js").write_text(script)
for f in ("favicon.svg", "og.png", "apple-touch-icon.png"):
    shutil.copy(src / f, out / f)
print(f"public/index.html: {len(page):,} bytes, bookmarklet {len(bookmarklet):,} chars")
