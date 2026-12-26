/* SAVE AS: sw.js · LOCATION: C:/MarvelApps/cmmgsite/app/sw.js
 * CMMG app service worker (scope /app/). Caches ONLY this site's own files (pages, css, js, images) so the app opens
 * fast and shows its frame offline. Picks, sign-in and My Tracker always go live to the CMMG relay (another origin,
 * POST) and are never cached - a member never sees an old board from the cache. Only successful responses are stored.
 * Bump VERSION on every release of the frame. */
const VERSION = "cmmg-app-v91";   // v91 12/26: light screen, follows the phone's light / dark setting; Settings > Display & Theme > SCREEN changes it (js/screen.js, Scott 12/25 "All apps must have light and dark mode ability", 12/26 "Yes, both");   // v90 12/22 night: Legacy, Tool, Savings, Emergency + Repair Hub on the list of our apps to send (js/appsend.js);   // v89 12/22: Google Play app - no sportsbook names, DK / PrizePicks boards, Kalshi / Better Numbers pages or parlay slip; v88 12/22: Google Play app (?src=play) - no plans, prices, buy or Whop links anywhere (Settings plans box, front page, Send an app, books, unlock words); v87 12/22: Grant Hub on the list of our apps to send (js/appsend.js); v86 12/21: Senior Hub on the list of our apps to send (js/appsend.js); v85 12/16: js/appsend.js, the list of all our apps to send; v84 12/15: the green update button (js/updbar.js + app/version.json: bump all three numbers together); v83 12/13: the Marvel Bar (js/marvelbar.js, js/cmmgbar.js, js/voicefill.js); v81 11/20: js/livescore.js (ICE board live scores); v82: My Games on it (scores refresh)
const CORE = ["/app/", "/app/welcome/", "/app/dashboard/", "/app/results/", "/app/scores/", "/app/game/", "/app/schedule/", "/app/lives/", "/app/tennis/", "/app/ufc/", "/app/golf/", "/app/horses/", "/app/f1/", "/app/nascar/", "/app/team/", "/app/standings/", "/app/player/", "/app/alerts/", "/app/learn/", "/app/sport/", "/app/mygames/", "/app/tracker/", "/app/account/", "/app/tools/", "/app/community/", "/app/soon/",
  "/css/app.css", "/css/motor.css", "/css/sportbg.css", "/js/cmmg.js", "/js/motor.js", "/js/shell.js", "/js/screen.js", "/js/icons.js", "/js/icons-color.js", "/js/livescore.js", "/js/marvelbar.js", "/js/cmmgbar.js", "/js/voicefill.js", "/js/appsend.js", "/js/updbar.js", "/img/splash.jpg", "/img/lion_64.png", "/img/icon_192.png", "/img/crest.jpg"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => fetch(u).then(r => r.ok && c.put(u, r)).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;          // relay / Discord / anything else: untouched
  if (u.pathname === "/app/version.json") return;                                  // the update check is always live, never from the cache
  if (e.request.cache === "reload" && e.request.destination === "") return;        // the update button's fresh fetch: a failure must really fail
  // pages, scripts and styles: NETWORK FIRST so members always run the newest release; the cache is only the offline
  // fallback. Images: cache first (they don't change between releases).
  const page = e.request.mode === "navigate", img = /\.(png|jpe?g|webp|svg)$/i.test(u.pathname);
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: page });
    const net = fetch(e.request, img ? {} : { cache: "no-cache" }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });   // no-cache = ask the server (ETag), never a stale 10-min copy
    if (img && hit) { net.catch(() => {}); return hit; }
    return net.catch(() => hit || (page ? c.match("/app/") : Response.error()));
  }));
});
