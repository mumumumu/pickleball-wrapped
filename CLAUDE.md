# Pickleball wrapped maker

Static single-page site. No framework, no npm.

- `src/template.html`: the page's CSS and HTML. `build.py` fills its
  placeholders: `/*PAGE*/` (the two scripts below), `/*SCRIPT*/` and
  `/*BOOKMARKLET*/` (both from `extract.js`), `/*FAVICON*/`, `/*SAMPLE*/` and
  `/*EMBEDDED*/`. `/*EMBEDDED*/` stays `null` for the public site;
  `python3 build.py some-export.json` builds a private copy that opens on it.
- `src/stats.js`: works out the numbers, with no DOM. `readExport()` is the
  only function that reads and checks an export (one club per file).
  `combine(parts)` merges clubs, and `compute(file, year, club?)` returns the
  `stats` object for a year, optionally for one club. `tools/check.js` runs both under node against
  the sample.
- `src/page.js`: draws `stats`. `SECTIONS` lists the page's sections (`id`,
  optional `show(s)`, `paint(s)`) and `CARDS` lists the story images (`key`,
  `theme`, optional `show(s)`, `draw(c, s)`). Add a new stat in `compute()`.
  Sections and cards both read it from `s`.
- `src/extract.js`: the console script users run on their club's
  `*.podplay.app` site. It reads the Firebase ID token from IndexedDB
  (`firebaseLocalStorageDb` / `firebaseLocalStorage`), calls `/apis/v2/events`
  with `Authorization: Bearer`, and downloads `podplay-history-<club>.json` (named after the subdomain) in format
  `podplay-wrapped/1`. A session's `location` is its court's area name from
  `/areas` ("Times Square", "Hunter's Point"), falling back to the address city.
- Session types (`types` in `stats`) come from each session's `kind`, PodPlay's
  subtype: `TYPES` in `stats.js` names them. Private bookings are saved as
  "Court booking", since PodPlay names them after whoever booked them, and shown
  as "Private courts" (never bare "private", which reads as a private lesson).
- "The little things" (persona, standing date, days in a row, holidays,
  milestones: first session, top three, latest session; day-one crew) come from `littleThings()` and `persona()` in
  `stats.js`; `littleTiles()` in `page.js` turns them into tiles. The "How I played" card
  mixes the best of them with session types and home club. It names no one, so
  "My people" is the only image with other players' names.
- Phones: the "On your phone?" box (narrow or touch screens) copies `phoneLoader()`
  from `page.js`, a short bookmark that loads `/extract.js` from the site, because
  phone browsers fail on the full bookmarklet's length. Tested on iOS 18 Safari
  and Android Chrome (run it by typing its name in the address bar).
  An iPhone/Android toggle switches the steps; it starts on Android when the user
  agent says so, and on iPhone otherwise.
- `src/sample.json`: a made-up sample season, with no real people. Keep it that way.
- The bookmarklet is `extract.js` with whole-line comments and indentation
  stripped, URL-encoded by `build.py`. So `extract.js` must not rely on
  comments ending a line of code, and anything it reports goes through `say()`
  (alert + console), since bookmark users have no console open.
- `src/og.png` and `src/apple-touch-icon.png` come from `tools/make_images.py`.
  Re-run it after changing the court drawing, title or favicon.
- `build.py` writes `public/` (git-ignored). The GitHub Actions
  workflow builds and deploys `public/` to Pages on every push to `main`.

- Clubs: each export is one club (`club` is its podplay.app host; older files
  fall back to `venue`). PodPlay gives each club separate accounts, so the same
  person has a different id at each club. Player ids are prefixed with the
  club and never merged across clubs, not even by name ("Ana R." at two clubs
  may be two people). Loading a club that's already loaded replaces it.

Rules:
- Show other players the way PodPlay's own app does (`nameOf()` in `extract.js`,
  `firstAndInitial()` in `stats.js`). Don't change that, and don't describe how
  names are shortened anywhere users can see it (page copy, the script's comments,
  the README).
- Never commit real exports (`podplay-history*.json`). They hold other members' names.
- Every value from an export is text. Escape it before it goes into innerHTML
  (`esc()` in `page.js`; `tiles()` escapes all three of its fields).
- `stats.js` and `page.js` share one `{ }` block in the built page. One syntax
  error blanks every section, so after edits run `node --check` on both and
  `node tools/check.js`. Watch for apostrophes inside single-quoted strings.
- Check layout at 390px and 720px wide after visual changes.
