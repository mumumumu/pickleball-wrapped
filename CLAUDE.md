# Pickleball wrapped maker

Static single-page site. No framework, no npm.

- `src/template.html`: the whole page (CSS, HTML, and the script that computes
  every stat from an export). Placeholders `/*SCRIPT*/`, `/*SAMPLE*/` and
  `/*EMBEDDED*/` are filled by `build.py`. `/*EMBEDDED*/` stays `null` for the
  public site.
- `src/extract.js`: the console script users run on their club's
  `*.podplay.app` site. It reads the Firebase ID token from IndexedDB
  (`firebaseLocalStorageDb` / `firebaseLocalStorage`), calls `/apis/v2/events`
  with `Authorization: Bearer`, and downloads `podplay-history.json` in format
  `podplay-wrapped/1`.
- `src/sample.json`: a made-up sample season, with no real people. Keep it that way.
- The bookmarklet is `extract.js` with whole-line comments and indentation
  stripped, URL-encoded by `build.py`. So `extract.js` must not rely on
  comments ending a line of code, and anything it reports goes through `say()`
  (alert + console), since bookmark users have no console open.
- Story cards (share section) are drawn on canvas by the `CARDS` list in the
  template from the `stats` object that `render()` fills.
- `src/og.png` and `src/apple-touch-icon.png` come from `tools/make_images.py`.
  Re-run it after changing the court drawing, title or favicon.
- `build.py` writes `public/` (git-ignored). The GitHub Actions
  workflow builds and deploys `public/` to Pages on every push to `main`.

Rules:
- Other players are always first name + last initial (`extract.js` saves them
  that way and the page shortens anything longer). Don't add a full-name option.
- Never commit real exports (`podplay-history*.json`). They hold other members' names.
- Every value from an export is text. Escape it before it goes into innerHTML
  (`esc()` in the template).
- The page script is plain JS in one `{ }` block. One syntax error blanks every
  section, so run `node --check` on the extracted script after edits. Watch for
  apostrophes inside single-quoted strings.
- Check layout at 390px and 720px wide after visual changes.
