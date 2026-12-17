// PodPlay history export for Pickleball Wrapped (https://dink.lmao.dev).
// Run it on your club's PodPlay site while signed in, as a bookmark or pasted
// into the browser console. It saves podplay-history-<club>.json with your past
// sessions and who signed up for them.
(async () => {
  const say = msg => { console.log(msg); alert(msg); };
  try {
    if (!/(^|\.)podplay\.app$/.test(location.hostname))
      throw new Error("Open your club's PodPlay site (an address ending in podplay.app), sign in, then run this again.");

    // 1. Your login token, from the same browser store the site itself uses.
    const auth = await new Promise((ok, fail) => {
      const req = indexedDB.open("firebaseLocalStorageDb");
      req.onerror = () => fail(req.error);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("firebaseLocalStorage")) return ok(null);
        const get = db.transaction("firebaseLocalStorage").objectStore("firebaseLocalStorage").getAll();
        get.onsuccess = () => ok(get.result.map(r => r.value).find(v => v && v.stsTokenManager));
        get.onerror = () => fail(get.error);
      };
    });
    if (!auth) throw new Error("You're not signed in. Sign in on this site, then run this again.");
    if (auth.stsTokenManager.expirationTime < Date.now() + 60000)
      throw new Error("Your login has expired. Reload this page, then run this again.");
    const opts = { headers: { authorization: "Bearer " + auth.stsTokenManager.accessToken } };
    const api = async path => {
      const res = await fetch("/apis/v2" + path, opts);
      if (!res.ok) throw new Error(`PodPlay answered ${res.status}. Reload the page and run this again.`);
      return res.json();
    };

    // 2. Names
    const clean = s => (s || "").replace(/\s+/g, " ").trim();
    const nameOf = (first, last, full) => {
      first = clean(first); last = clean(last);
      if (!first && !last) {
        const words = clean(full).split(" ");
        first = words[0]; last = words.slice(1).join(" ");
      }
      const f = first.split(" ")[0] || "";
      const l = last ? last[0].toUpperCase() + "." : "";
      return clean(`${f} ${l}`);
    };

    // 3. Your history, a page at a time, until PodPlay returns a short page.
    const [me, venue, areas] = await Promise.all([api("/users/current"), api("/tenants/current").catch(() => ({})),
      api("/areas").catch(() => ({}))]);
    // A club's locations ("Times Square", "Hunter's Point") are its areas. Very long
    // names ("CityPicklePalooza presented by ...") use the area's short name instead.
    const areaName = new Map((areas.items || []).map(a => [a.id, clean((a.displayName || "").length > 24 ? a.displayNameShort : a.displayName)]));
    const perPage = 50;
    const end = new Date(Date.now() + 864e5).toISOString();
    const q = ["selfOnly=true", "excludeListed=true", "includeSuspended=true", "expand=items._links.pods",
      "expand=items._links.invitations", "expand=items._links.invitations.items._links.inviteeProfile",
      "startTime=1970-01-01T00:00:00.000Z", "endTime=" + end, "sort=-startTime", "ipp=" + perPage].join("&");
    const items = [], ids = new Set();
    for (let page = 1; ; page++) {
      const got = (await api(`/events?${q}&page=${page}`)).items || [];
      const fresh = got.filter(e => !ids.has(e.id));
      fresh.forEach(e => ids.add(e.id));
      items.push(...fresh);
      console.log(`Page ${page}: ${items.length} sessions so far`);
      if (got.length < perPage) break;
      if (!fresh.length) throw new Error(`PodPlay repeated a page, so the export stopped at ${items.length} sessions. Please report this at github.com/mumumumu/pickleball-wrapped/issues`);
    }

    // 4. Keep what the Wrapped page needs. Leave out you, and invites never accepted.
    const now = Date.now();
    const roles = { COACH: "coach", SERIES_SIGNUP: "series", GUEST: "guest" };
    const events = items
      .filter(e => !e.isCanceled && Date.parse(e.endTime) < now)
      .map(e => {
        const pod = e.pods?.items?.[0] || {};
        const players = [], seen = new Set();
        for (const i of e.invitations?.items || []) {
          const p = i.inviteeProfile || {};
          if (i.status === "INVITATION_EXTENDED" || p.id === me.id) continue;
          const key = p.id || clean(i.invitee?.fullName);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          players.push({ id: key, name: nameOf(p.firstName, p.lastName, i.invitee?.fullName),
            role: roles[i.type] || "player" });
        }
        // PodPlay names a private booking after whoever booked it, so it isn't kept.
        const kind = e.subtype || e.type;
        return { id: e.id, name: /PRIVATE|BOOKING/.test(kind) ? "Court booking" : clean(e.name), kind, start: e.startTime, end: e.endTime,
          tz: pod.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
          location: areaName.get(pod.area?.id) || pod.address?.city || pod.displayName || "", players };
      });
    if (!events.length) throw new Error("No past sessions found on this account.");

    const out = { format: "podplay-wrapped/1", club: location.hostname, venue: venue.displayName || location.hostname,
      you: nameOf(me.firstName, me.lastName, ""), exported: new Date().toISOString(), events };
    // Named after the club's site (yourclub.podplay.app -> podplay-history-yourclub.json),
    // so files from different clubs don't overwrite each other.
    const name = `podplay-history-${location.hostname.split(".")[0].replace(/[^a-z0-9-]/gi, "")}.json`;
    const blob = new Blob([JSON.stringify(out)], { type: "application/octet-stream" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    say(`Saved ${name} with ${events.length} sessions. Go back to dink.lmao.dev and drop it in.`);
    return out;
  } catch (err) {
    say("Pickleball Wrapped: " + (err && err.message || err));
  }
})();
