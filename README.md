# Pickleball wrapped

A Wrapped-style year-in-review for pickleball players at clubs that book through
[PodPlay](https://podplay.app) (sites ending in `podplay.app`).

**Live at https://dink.lmao.dev**

1. On a computer, drag the **Pickleball Wrapped** button from the site to your
   bookmarks bar. On a phone, the site has a button that copies a short bookmark
   address, with steps for saving it.
2. Sign in on your club's PodPlay site and click the bookmark. It saves
   `podplay-history-<club>.json` with your past sessions and who signed up for them.
   (Or paste [`src/extract.js`](src/extract.js) into the browser console. The
   bookmark runs the same code.)
3. Drop that file on the page. Played at more than one PodPlay club? Run the
   bookmark on each club's site and drop all the files. The page combines them,
   with a picker to look at one club at a time.

The page works everything out in your browser: sessions, hours, months, your
weekly streak, when and where you play, the kinds of session you played, your
path through the levels, your most frequent partners, coaches, private-court
crew and season records. It also gives you a pickleball persona, your standing
date, the holidays you played on and a timeline of milestones, and it makes
story-sized images to share. It uploads nothing.

## Build

```
python3 build.py              # writes public/ from src/
python3 tools/make_images.py  # re-renders src/og.png and src/apple-touch-icon.png
```

`src/template.html` is the page's HTML and CSS. `build.py` fills in the rest:
the page script, the bookmarklet, the script shown for console use, the favicon
and the sample season. It also copies the preview image and icons.

`src/stats.js` works out the numbers and `src/page.js` draws them. The
bookmarklet comes from `src/extract.js`. `src/sample.json` is the made-up season
the page opens on. `node tools/check.js` checks the numbers against the sample.
Pushing to `main` deploys `public/` to GitHub Pages with
`.github/workflows/pages.yml`.

## Caveats

- PodPlay doesn't document this API. A change on their side can break the script.
- The script reads your login token from the site's own browser storage to call
  the API as you. It only reads your own history and never sends the token
  anywhere else. Read it before you run it.
- "Sessions together" means you were both signed up for the same session. League
  and series sign-ups list every member for every week.

Not affiliated with PodPlay or any club. Built with help from Claude.

## License

MIT. See [LICENSE](LICENSE).
