// PodPlay history export. Paste into the browser console while signed in on
// your venue's site (for example https://gotham.podplay.app). Saves a .json
// file of your past sessions and who signed up for them.
//
// Other players are saved as first name + last initial (Ana R.), the way
// PodPlay's own app shows them. Full last names are never saved.
(async () => {
  // 1. Your login token, from the same browser store the site itself uses.
  const auth = await new Promise((ok, fail) => {
    const req = indexedDB.open("firebaseLocalStorageDb");
    req.onerror = () => fail(req.error);
    req.onsuccess = () => {
      const get = req.result.transaction("firebaseLocalStorage").objectStore("firebaseLocalStorage").getAll();
      get.onsuccess = () => ok(get.result.map(r => r.value).find(v => v && v.stsTokenManager));
      get.onerror = () => fail(get.error);
    };
  });
  if (!auth) throw new Error("Not signed in. Sign in on this site, then run this again.");
  if (auth.stsTokenManager.expirationTime < Date.now() + 60000)
    throw new Error("Your login token has expired. Reload this page, then run this again.");
  const opts = { headers: { authorization: "Bearer " + auth.stsTokenManager.accessToken } };
  const api = async path => {
    const res = await fetch("/apis/v2" + path, opts);
    if (!res.ok) throw new Error(`PodPlay answered ${res.status} for ${path}. Reload the page and try again.`);
    return res.json();
  };

  // 2. Names
  const clean = s => (s || "").replace(/\s+/g, " ").trim();
  const nameOf = (first, last, full) => {
    first = clean(first); last = clean(last);
    if (!first && !last) [first, ...last] = clean(full).split(" "), last = last.join(" ");
    const f = first.split(" ")[0] || "";
    const l = last ? last[0].toUpperCase() + "." : "";
    return clean(`${f} ${l}`);
  };

  // 3. Your history, 50 sessions a page
  const me = await api("/users/current");
  const venue = await api("/tenants/current").catch(() => ({}));
  const end = new Date(Date.now() + 864e5).toISOString();
  const q = ["selfOnly=true", "excludeListed=true", "includeSuspended=true", "expand=items._links.pods",
    "expand=items._links.invitations", "expand=items._links.invitations.items._links.inviteeProfile",
    "startTime=1970-01-01T00:00:00.000Z", "endTime=" + end, "sort=-startTime", "ipp=50"].join("&");
  const items = [];
  // Keep paging until PodPlay returns a short page. Stop early only if a page
  // brings nothing new, so a server that ignores `page` can't loop forever.
  const ids = new Set();
  for (let page = 1; ; page++) {
    const got = (await api(`/events?${q}&page=${page}`)).items || [];
    const fresh = got.filter(e => !ids.has(e.id));
    fresh.forEach(e => ids.add(e.id));
    items.push(...fresh);
    console.log(`Page ${page}: ${items.length} sessions so far`);
    if (got.length < 50) break;
    if (!fresh.length) throw new Error(`Page ${page} repeated earlier sessions, so the export stopped at ${items.length}. Please report this.`);
  }

  // 4. Keep what the Wrapped page needs. Leave out you, and invites never accepted.
  const now = Date.now();
  const events = items
    .filter(e => !e.isCanceled && Date.parse(e.endTime) < now)
    .map(e => {
      const pod = e.pods?.items?.[0] || {};
      const players = [];
      const seen = new Set();
      for (const i of e.invitations?.items || []) {
        const p = i.inviteeProfile || {};
        if (i.status === "INVITATION_EXTENDED" || p.id === me.id) continue;
        const key = p.id || clean(i.invitee?.fullName);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        players.push({ id: key, name: nameOf(p.firstName, p.lastName, i.invitee?.fullName),
          role: i.type === "COACH" ? "coach" : i.type === "SERIES_SIGNUP" ? "series" : i.type === "GUEST" ? "guest" : "player" });
      }
      return { id: e.id, name: clean(e.name), kind: e.subtype || e.type, start: e.startTime, end: e.endTime,
        tz: pod.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        location: pod.address?.city || pod.displayName || "", players };
    });

  const out = { format: "podplay-wrapped/1", venue: venue.displayName || location.hostname,
    you: nameOf(me.firstName, me.lastName, "") , names: "short", exported: new Date().toISOString(), events };
  const blob = new Blob([JSON.stringify(out)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "podplay-history.json" });
  document.body.append(a); a.click(); a.remove();
  console.log(`Saved podplay-history.json: ${events.length} sessions. Drop it on the Wrapped page.`);
  return out;
})();
