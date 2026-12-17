# Pickleball wrapped

A Wrapped-style year-in-review for pickleball players at clubs that book through
[PodPlay](https://podplay.app) (sites ending in `podplay.app`).

**Live at https://dink.lmao.dev**

1. On a computer, drag the **Pickleball Wrapped** button from the site to your
   bookmarks bar.
2. Sign in on your club's PodPlay site and click the bookmark. It saves
   `podplay-history.json` with your past sessions and who signed up for them.
   (Or paste [`src/extract.js`](src/extract.js) into the browser console. The
   bookmark runs the same code.)
3. Drop that file on the page.

The page works everything out in your browser: sessions, hours, months, your
weekly streak, when and where you play, your path through the levels, your most
frequent partners, coaches, private-court crew and season records. It also
makes story-sized images to share, with or without other players' names.
Nothing is uploaded anywhere.

The script saves other players as first name plus last initial, the way
PodPlay's own app shows them. Full last names are never saved.

## Build

```
python3 build.py              # writes public/ from src/
python3 tools/make_images.py  # re-renders src/og.png and src/apple-touch-icon.png
```

`src/template.html` is the page. `build.py` fills in the bookmarklet (built from
`src/extract.js`), the script shown for console use, the favicon and
`src/sample.json` (a made-up sample season the page opens on), and copies the
preview image and icons. Pushing to `main` deploys `public/` to GitHub Pages with
`.github/workflows/pages.yml`.

## Caveats

- PodPlay doesn't document this API. A change on their side can break the script.
- The script reads your login token from the site's own browser storage to call
  the API as you. It only reads your own history and never sends the token
  anywhere else. Read it before you run it.
- "Sessions together" means you were both signed up for the same session. League
  and series sign-ups list every member for every week.

Not affiliated with PodPlay or any club.
