# Pickleball wrapped

A Wrapped-style year-in-review for pickleball players at clubs that book through
[PodPlay](https://podplay.app) (sites ending in `podplay.app`).

**Live at https://dink.lmao.dev**

1. Sign in on your club's PodPlay site in a desktop browser.
2. Open the console and run [`src/extract.js`](src/extract.js). It saves
   `podplay-history.json` with your past sessions and who signed up for them.
3. Drop that file on the page.

The page works everything out in your browser: sessions, hours, months, your
weekly streak, when and where you play, your path through the levels, your most
frequent partners, coaches, private-court crew and season records. Nothing is
uploaded anywhere.

The script saves other players as first name plus last initial by default.
Change `"short"` to `"full"` on its `(async` line for full names.

## Build

```
python3 build.py      # writes public/index.html from src/
```

`src/template.html` is the page. `build.py` inlines `src/extract.js` (shown on
the page with a Copy button) and `src/sample.json` (a made-up sample season the
page opens on). Pushing to `main` deploys `public/` to GitHub Pages with
`.github/workflows/pages.yml`.

## Caveats

- PodPlay doesn't document this API. A change on their side can break the script.
- The script reads your login token from the site's own browser storage to call
  the API as you. It only reads your own history and never sends the token
  anywhere else. Read it before you run it.
- "Sessions together" means you were both signed up for the same session. League
  and series sign-ups list every member for every week.

Not affiliated with PodPlay or any club.
