/* SAVE AS: shell.js · LOCATION: C:/MarvelApps/cmmgsite/js/shell.js
 * The member-area frame shared by every page (storyboard #4): top bar with the Discord sign-in, the left menu in its
 * three groups (MAIN / MY CMMG / COMMUNITY & ACCOUNT), the membership box and the 21+ footer.
 * A page calls SHELL.mount("<page key>") and puts its own content in <main id="main">. Needs js/cmmg.js first. */
const SHELL = (() => {
  const UPGRADE = "https://winible.com/cmmgsports", DISCORD = "https://smarvel1963-ops.github.io/join/";
  const MENU = [
    // Scott 11/03: Pro Track (the site's FIRE 10 slot), Top 5, Football Lives, BBall Lives come first
    ["MAIN", [["picks", "target", "Pro Track", "/app/"], ["top5", "star", "Top 5", "/app/board/?b=top5"], ["lives", "clock", "Football Lives", "/app/lives/?g=football"], ["lives", "clock", "BBall Lives", "/app/lives/"],
              ["dashboard", "home", "Dashboard", "/app/dashboard/"], ["scores", "clock", "Live Scores", "/app/scores/"], ["sport", "stadium", "Sport Hubs", "/app/sport/"],
              ["board", "chart", "More Boards", "/app/board/?b=prizepicks"],
              ["game", "stadium", "My Game Center", "/app/game/"]]],
    ["MY CMMG", [["mygames", "target", "My Games", "/app/mygames/"], ["tracker", "chart", "My Tracker", "/app/tracker/"], ["results", "shield", "Verified Results", "/app/results/"],  ["weekly", "chart", "Weekly Report", "/app/weekly/"],
                 ["teams", "star", "Schedules & My Teams", "/app/schedule/"], ["standings", "chart", "Standings", "/app/standings/"]]],
    ["COMMUNITY & ACCOUNT", [["alerts", "bell", "Alerts", "/app/alerts/"], ["community", "chat", "Discord Community", "/app/community/"], ["tools", "calc", "Strategy & Tools", "/app/tools/"], ["learn", "star", "Learn & Improve", "/app/learn/"], ["ask", "chat", "Ask CMMG", "/app/ask/"],
                             ["account", "gear", "Settings & Membership", "/app/account/"]]],
  ];
  const SOON = {};
  // STORE MODE (Google Play payments rule): when the app was opened from the Play Store build (start URL ?src=play, or
  // launched by the Android app), every link to the paid plans is hidden - members who pay elsewhere just sign in.
  // Remembered for the browser session so it holds on every page.
  let STORE = false;
  try {
    if (/[?&]src=(play|twa)\b/.test(location.search) || String(document.referrer).startsWith("android-app://")) sessionStorage.setItem("cmmg.store", "play");
    STORE = sessionStorage.getItem("cmmg.store") === "play";
  } catch (e) { STORE = /[?&]src=(play|twa)\b/.test(location.search); }
  if (STORE) document.documentElement.classList.add("store-play");
  // 12/22 Play (Scott: "Yes, hide them in Play"): "More Boards" opens on PrizePicks on the web; in the Play app (no DK / PrizePicks boards) it opens on Prime 4+
  const MOREB = STORE ? "/app/board/?b=prime4" : "/app/board/?b=prizepicks";
  if (STORE) MENU.forEach(([, items]) => items.forEach(x => { if (x[3] === "/app/board/?b=prizepicks") x[3] = MOREB; }));
  // 12/22 Play review: the site's front page (/) lists the paid plans with prices and buy links, so in the Play app the logo goes to the
  // app's own first page; and "Send an app to someone" (js/appsend.js) is told it is inside a Play app (data-store) on every page, not
  // only the first one (it read only ?src=play / the Hubs' flag, so from the 2nd page on it shared Whop links)
  const HOME = STORE ? "/app/" : "/", SENDSTORE = STORE ? ' data-store="1"' : "";
  const E = CMMG.esc;
  function plan(s) {
    if (!s) return { key: "out", name: "SIGNED OUT", paid: false };
    const has = a => s.me.access.indexOf(a) >= 0;
    if (has("elite")) return { key: "elite", name: "ELITE MEMBER", paid: true };
    if (has("pro")) return { key: "vip", name: "VIP MEMBER", paid: true };
    if (has("top5")) return { key: "top5", name: "TOP 5 PASS", paid: true };
    return { key: "free", name: "FREE MEMBER", paid: false };
  }
  function who() {
    const s = CMMG.session(), el = document.getElementById("who"); if (!el) return;
    if (!s) { el.innerHTML = `<button class="btn disc" data-signin>Continue with Discord</button>`; return; }
    const p = plan(s);
    el.innerHTML = `<a class="me" href="/app/account/" style="text-decoration:none">${s.me.avatar ? `<img src="${E(s.me.avatar)}" alt="">` : ""}<div><b>${E(s.me.name)}</b><br><span class="pill ${p.paid ? "pro" : ""}">${p.name}</span></div></a>`;
  }
  function membershipBox(el) {
    if (!el) return;
    const s = CMMG.session(), p = plan(s);
    // STORE (Google Play payments rule, 12/22): no buy / price words and no plan link in the Play app
    if (!s) { el.innerHTML = `<h3>MEMBERSHIP</h3><p style="color:var(--dim);font-size:13px;margin:0 0 10px">Sign in with the Discord account you use in the CMMG server. Your access matches your Discord membership${STORE ? "." : ", so you never buy twice."}</p><button class="btn disc" data-signin>Continue with Discord</button>`; return; }
    el.innerHTML = `<h3>MEMBERSHIP</h3>
      <div class="row"><span>Discord</span><span>✅ Connected${s.me.inServer ? "" : " (not in the CMMG server yet)"}</span></div>
      <div class="row"><span>Plan</span><span>${p.name}</span></div>
      ${p.paid || STORE ? "" : `<a class="btn" style="background:var(--gold);color:#241a00;text-decoration:none;display:inline-block;margin-top:10px" href="${UPGRADE}">See plans · VIP $30 · Elite $45</a>`}
      <p style="margin:10px 0 0"><a href="/app/account/" style="color:var(--ice);font-size:13px">Manage membership →</a></p>`;
  }
  function splash() {
    let seen = false; try { seen = sessionStorage.getItem("cmmg.splash") === "1" || localStorage.getItem("cmmg.nosplash") === "1"; sessionStorage.setItem("cmmg.splash", "1"); } catch (e) {}
    if (seen) return;
    document.body.insertAdjacentHTML("beforeend", `<div class="splash" aria-label="CMMG Sports Edge loading"><div class="art"><div class="track"><div class="fill"></div></div></div></div>`);
    const el = document.querySelector(".splash"), fill = el.querySelector(".fill"), t0 = Date.now();
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = "85%"; }));
    const done = () => { fill.style.width = "100%"; setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 500); }, 350); };
    const ready = () => setTimeout(done, Math.max(0, 1500 - (Date.now() - t0)));
    if (document.readyState === "complete") ready(); else addEventListener("load", ready);
    setTimeout(done, 5000);                                   // never hold the page longer than this
    el.addEventListener("click", done);
  }
  // SIGNED OUT -> the welcome / sign-in screen, Continue with Discord first (design list #1). Scott 11/09: "the app and pc for
  // cmmg are not always giving customer the discord login button first" - this used to fire only on the FIRST visit ever
  // (localStorage cmmg.welcomed, set forever by one tap on sign-in or preview), so a member whose sign-in expired, or who backed
  // out of Discord once, landed on the dashboard with the button buried in the menu. Now EVERY signed-out visit gets it; "Browse
  // Free Preview" skips it for this browser session only (sessionStorage cmmg.preview). The page they wanted is kept in
  // cmmg.next so they land back on it after signing in.
  // CHANGED 11/11 (Scott: "load front page then ask for discord let them look around on free part"): the wall is gone - a
  // signed-out visitor lands on the page they opened and browses the free part; discordAsk() puts a "Continue with Discord"
  // bar on every page and asks once per browser session with a sheet. (A sign-in lasts 24 h - relay SESSION_HOURS - so the
  // wall hit members every day.) /app/welcome/ stays for links that point at it.
  function welcomeGate() { return false; }
  function discordAsk() {
    try {
      if (CMMG.session() || /^\/app\/welcome\//.test(location.pathname)) return;
      const ownBar = !!document.querySelector(".signbar, #signbar, #gate");     // a page with its own sign-in bar (Lives) gets no second one
      if (!document.getElementById("daskCss")) document.head.insertAdjacentHTML("beforeend", `<style id="daskCss">
        .dask { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin:10px 0 14px; padding:12px 14px; border-radius:14px;
          border:1px solid rgba(88,101,242,.55); background:linear-gradient(90deg, rgba(88,101,242,.28), rgba(88,101,242,.08)); font-size:14px; font-weight:700; }
        .dask span { min-width:0; } .dask b { color:#fff; }
        .dbtn { display:inline-flex; align-items:center; gap:8px; border:0; border-radius:10px; padding:10px 16px; background:#5865f2; color:#fff; font-weight:800; font-size:14px; cursor:pointer; white-space:nowrap; }
        .dbtn:hover { background:#4752c4; }
        .dsheet { position:fixed; left:50%; transform:translateX(-50%); bottom:calc(84px + env(safe-area-inset-bottom)); width:min(440px, calc(100vw - 32px)); z-index:35;
          padding:18px; border-radius:18px; border:1px solid rgba(88,101,242,.6); background:linear-gradient(180deg, #1b2347, #0b1224); box-shadow:0 18px 50px rgba(0,0,0,.55);
          animation:dsUp .35s ease-out; }
        @media (min-width:900px) { .dsheet { bottom:24px; } }
        .dsheet h3 { margin:0 0 6px; font-size:18px; } .dsheet p { margin:0 0 14px; color:#b9c6dc; font-size:14px; line-height:1.45; }
        .dsheet .drow { display:flex; gap:10px; flex-wrap:wrap; } .dsheet .later { border:1px solid rgba(255,255,255,.25); background:transparent; color:#dbe4f3; border-radius:10px; padding:10px 14px; font-weight:700; cursor:pointer; }
        @keyframes dsUp { from { opacity:0; transform:translate(-50%, 20px); } to { opacity:1; transform:translate(-50%, 0); } }
      </style>`);
      const bar = `<div class="dask" role="region" aria-label="Sign in"><span>You're looking at the free part. <b>Sign in with Discord</b> for live plays, your own tracker and the picks your plan includes.</span>
        <button class="dbtn" data-signin>Continue with Discord</button></div>`;
      const main = document.querySelector("main");
      if (ownBar) { /* the page asks already */ }
      else if (main) main.insertAdjacentHTML("afterbegin", bar);
      else document.querySelector(".mnav, header.top")?.insertAdjacentHTML("afterend", bar);
      let asked = false; try { asked = sessionStorage.getItem("cmmg.asked") === "1"; } catch (e) {}
      if (asked) return;
      setTimeout(() => {
        if (CMMG.session() || document.getElementById("dsheet")) return;
        try { sessionStorage.setItem("cmmg.asked", "1"); } catch (e) {}
        document.body.insertAdjacentHTML("beforeend", `<div class="dsheet" id="dsheet" role="dialog" aria-label="Sign in with Discord">
          <h3>Welcome to CMMG Sports Edge</h3><p>Look around the free picks as long as you like. Sign in with Discord to see live plays, keep your own tracker and open the picks your membership includes.</p>
          <div class="drow"><button class="dbtn" data-signin>Continue with Discord</button><button class="later" data-dlater>Look around first</button></div></div>`);
        document.querySelector("[data-dlater]")?.addEventListener("click", () => document.getElementById("dsheet")?.remove());
      }, 2200);                                               // after the splash, once the page is up
    } catch (e) {}
  }
  // SPORT THEME (Scott 10/11: "stick to sports themes no team or person themes"): the member picks a sport and the app
  // background becomes that sport's playing surface, drawn in CSS (css/app.css .theme-*). Never a team or a player.
  const THEMES = { fb: "Football field", bb: "Basketball court", base: "Baseball diamond", hk: "Hockey rink", soc: "Soccer pitch", ten: "Tennis court" };
  function theme() { try { const t = localStorage.getItem("cmmg.sporttheme"); return THEMES[t] ? t : null; } catch (e) { return null; } }
  function applyTheme() {
    try { localStorage.removeItem("cmmg.theme"); } catch (e) {}          // retired team-colour theme (10/11)
    Object.keys(THEMES).forEach(k => document.body.classList.remove("theme-" + k));
    const t = theme(); if (t) document.body.classList.add("theme-" + t);
  }
  function setTheme(t) { try { t ? localStorage.setItem("cmmg.sporttheme", t) : localStorage.removeItem("cmmg.sporttheme"); } catch (e) {} applyTheme(); }
  async function bell(active) {   // unseen alerts count: new picks + results not yet seen on the Alerts page (cached 5 min)
    const el = document.getElementById("bellN"); if (!el || active === "alerts") return;
    let ids;
    try { const c = JSON.parse(sessionStorage.getItem("cmmg.bellc") || "null"); if (c && Date.now() - c.t < 300000) ids = c.ids; } catch (e) {}
    if (!ids) { try { const j = await CMMG.relay({ task: "picks", session: CMMG.session()?.token });
      ids = (j.picks || []).flatMap(p => p.result && !p.locked ? ["pick:" + p.id, "res:" + p.id] : ["pick:" + p.id]);
      sessionStorage.setItem("cmmg.bellc", JSON.stringify({ t: Date.now(), ids })); } catch (e) { return; } }
    let seen = {}; try { seen = JSON.parse(localStorage.getItem("cmmg.alertseen") || "{}") || {}; } catch (e) {}
    const n = ids.filter(i => !seen[i]).length; if (n) { el.hidden = false; el.textContent = n > 9 ? "9+" : n; }
  }
  function cine() {   // turn the page's hero (or its first h1 + .sub) into the cinematic banner from Scott's designs
    let h = document.querySelector("main .vhero, main .phero, main .hero, main .thero, main .shero");
    if (!h) { const h1 = document.querySelector("main h1"); if (!h1) return;
      const sub = h1.nextElementSibling && h1.nextElementSibling.classList.contains("sub") ? h1.nextElementSibling : null;
      h = document.createElement("div"); h.className = "vhero"; h1.replaceWith(h); h.appendChild(h1); if (sub) { const p = document.createElement("p"); p.textContent = sub.textContent; sub.remove(); h.appendChild(p); } }
    if (h.classList.contains("cine")) return;
    h.classList.add("cine");
    const body = document.createElement("div"); body.className = "cine-t"; while (h.firstChild) body.appendChild(h.firstChild);
    h.innerHTML = `<div class="cine-wm" aria-hidden="true"><b>CMMG</b><i>SPORTS EDGE</i></div>`; h.appendChild(body);
  }
  // PULL-OUTS (Scott 10/11 "i like left side pull out ... right side pull out which would be live texts from discord or site")
  let LPT = "site", lpTimer = null;
  function openDrawer(which) {
    document.body.classList.toggle("dl-open", which === "left"); document.body.classList.toggle("dr-open", which === "right");
    if (which === "right") livefeed(); else { clearTimeout(lpTimer); }
  }
  function pullouts() {
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-drawer]"); if (b) { const w = b.dataset.drawer; openDrawer(w === "close" || document.body.classList.contains(w === "left" ? "dl-open" : "dr-open") ? null : w); return; }
      const t = e.target.closest("[data-lpt]"); if (t) { LPT = t.dataset.lpt; document.querySelectorAll("[data-lpt]").forEach(x => x.classList.toggle("on", x === t)); livefeed(); }
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") openDrawer(null); });
  }
  const ago = ms => { const m = Math.round((Date.now() - ms) / 6e4); return m < 1 ? "now" : m < 60 ? m + "m" : m < 1440 ? Math.round(m / 60) + "h" : Math.round(m / 1440) + "d"; };
  // LIVE FEED, CMMG tab (Scott 10/17 "live feeds side panal neds to be in correct order of game tiems and have live score
  // there as well"): one row per pick on today's card in GAME-TIME order (earliest first), with the game's live score +
  // clock once it starts and the W / L once graded. Scores = ESPN's public scoreboard read in the browser, the same read
  // and team matching as Live Scores (/app/scores/; same non-commercial-terms note there). A members-only pick shows its
  // time, sport and tier only - never its game or score (that would give the pick away).
  const LF_LEAGUES = { NFL: "football/nfl", NCAAF: "football/college-football", NBA: "basketball/nba", NCAAB: "basketball/mens-college-basketball",
    WNBA: "basketball/wnba", MLB: "baseball/mlb", NHL: "hockey/nhl", MLS: "soccer/usa.1" };
  let LFG = { day: "", games: {}, at: {} };
  const lfDay = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" }).replace(/-/g, "");
  const lfCT = ms => new Date(ms).toLocaleTimeString("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" });
  const lfNorm = s => String(s || "").toLowerCase();
  async function lfScores(leagues) {        // today's scoreboard per league, re-read at most every 30 s
    const day = lfDay();
    if (LFG.day !== day) LFG = { day, games: {}, at: {} };
    await Promise.all(leagues.map(async k => {
      if (Date.now() - (LFG.at[k] || 0) < 30000) return;
      const extra = k === "NCAAF" ? "&groups=80&limit=300" : k === "NCAAB" ? "&groups=50&limit=400" : "";
      try {
        const j = await (await fetch(`https://site.api.espn.com/apis/site/v2/sports/${LF_LEAGUES[k]}/scoreboard?dates=${day}${extra}`)).json();
        LFG.games[k] = (j.events || []).map(e => { const c = (e.competitions || [{}])[0], st = (e.status || c.status || {}).type || {};
          return { state: st.state || "pre", detail: st.shortDetail || "", date: e.date,
            teams: (c.competitors || []).map(t => ({ side: t.homeAway, abbr: t.team?.abbreviation || "", name: t.team?.displayName || "", short: t.team?.shortDisplayName || "", score: t.score }))
              .sort((a, b) => (a.side === "away" ? 0 : 1) - (b.side === "away" ? 0 : 1)) }; });
        LFG.at[k] = Date.now();
      } catch (e) { /* keep the last copy */ }
    }));
  }
  function lfGame(p) {                      // the pick's game: both teams named in it; a doubleheader -> the start nearest the pick's time
    if (p.locked || !p.game) return null;
    const pt = Date.parse(p.time), hits = (LFG.games[p.sport] || []).filter(g => g.teams.length === 2
      && g.teams.every(t => (t.short && lfNorm(p.game).includes(lfNorm(t.short))) || (t.name && lfNorm(p.game).includes(lfNorm(t.name)))));
    return hits.sort((a, b) => Math.abs(Date.parse(a.date) - pt) - Math.abs(Date.parse(b.date) - pt))[0] || null;
  }
  function lfRow({ p, g, t }, now) {
    const what = p.locked ? `${E(p.sport)} · members-only pick` : `${E(p.bet)} <span class="lp-t">${E(p.sport)}</span>`;
    const tier = p.tier ? `<span class="tag ${E(p.tier)}" style="font-size:10px;padding:1px 6px">${E(p.tier)}</span> ` : "";
    const st = p.result ? "post" : g ? g.state : isNaN(t) ? "pre" : t <= now ? "in" : "pre";
    const chip = st === "in" ? (g ? "LIVE" : "STARTED") : st === "post" ? "FINAL" : "UP";
    const [a, h] = g ? g.teams : [];
    const score = g && g.state !== "pre" && a && h ? `<div class="lp-sc"><b>${E(a.abbr)} ${E(a.score)} - ${E(h.score)} ${E(h.abbr)}</b> · ${E(g.detail)}</div>`
      : st === "in" && !g && !p.locked ? `<div class="lp-sc lp-t">no live score for this game</div>` : "";
    const res = p.result ? `<b class="rb ${E(p.result)}">${E(String(p.result)[0])}</b>` : "";
    return `<div class="lp-g ${st}"><div class="lp-tm">${isNaN(t) ? "—" : lfCT(t)}<span class="lp-st ${st}">${chip}</span></div><div>${tier}${what}${score}</div><div>${res}</div></div>`;
  }
  async function livefeed() {
    const el = document.getElementById("lpBody"); if (!el) return; clearTimeout(lpTimer);
    let live = false;
    if (LPT === "discord") {
      let j; try { j = await CMMG.relay({ task: "community", session: CMMG.session()?.token }); } catch (e) { j = null; }
      const msgs = j && j.live ? (j.channels || []).flatMap(c => (c.messages || []).map(m => ({ ...m, ch: c.name }))).sort((a, b) => String(b.ts).localeCompare(String(a.ts))).slice(0, 40) : [];
      el.innerHTML = msgs.length ? msgs.map(m => `<div class="lp-m"><div class="lp-a">${E((m.author || "?").slice(0, 1).toUpperCase())}</div><div><b>${E(m.author)}</b> <span class="lp-t">#${E(m.ch)} · ${ago(Date.parse(m.ts))}</span>
          ${m.text ? `<p>${E(m.text)}</p>` : ""}${m.embed ? `<p class="lp-e">${E(m.embed)}</p>` : ""}</div></div>`).join("") + `<a class="btn disc lp-open" href="${DISCORD}">Open in Discord</a>`
        : `<p class="lp-empty">Live Discord messages show here once the CMMG feed is connected.</p><a class="btn disc lp-open" href="${DISCORD}">Open the CMMG Discord</a>`;
    } else {
      let j; try { j = await CMMG.relay({ task: "picks", session: CMMG.session()?.token }); } catch (e) { j = null; }
      const ps = j && j.ok ? j.picks || [] : [];
      await lfScores([...new Set(ps.filter(p => !p.locked && LF_LEAGUES[p.sport]).map(p => p.sport))]);
      if (LPT !== "site") return;                         // the Discord tab was picked while the scores loaded
      const now = Date.now(), rows = ps.map(p => { const g = lfGame(p), pt = Date.parse(p.time); return { p, g, t: isNaN(pt) && g ? Date.parse(g.date) : pt }; })
        .sort((a, b) => (isNaN(a.t) - isNaN(b.t)) || a.t - b.t || String(a.p.sport).localeCompare(String(b.p.sport)));
      live = rows.some(r => r.g && r.g.state === "in");
      el.innerHTML = rows.length ? `<p class="lp-t" style="margin:6px 0 2px">Today's card in game-time order (CT)${live ? " · live scores update every 30 s" : ""}</p>`
        + rows.slice(0, 60).map(r => lfRow(r, now)).join("") : `<p class="lp-empty">No picks on today's card yet.</p>`;
    }
    if (document.body.classList.contains("dr-open")) lpTimer = setTimeout(livefeed, live ? 30000 : 60000);
  }
  // STAT TILES (Scott 10/11 mockups): big glowing colour icon picked from the tile's label + matching glow
  const KMAP = [[/LIVE/, "live", "red"], [/WIN ?%|WIN RATE|RECORD/, "trophy", "gold"], [/UNIT/, "coins", "green"], [/ROI/, "bars", "green"], [/ODDS/, "target", "red"],
    [/STREAK/, "flame", "orange"], [/FINAL|GRADED|RESULT/, "check", "green"], [/UPCOMING|NEXT|START|STILL OPEN|PENDING/, "clock", "blue"], [/ALERT/, "bell", "gold"],
    [/ACCESS|PLAN/, "crown", "gold"], [/PICK|GAMES|TOTAL|TRACKED/, "clip", "blue"]];
  function tiles() {
    document.querySelectorAll(".kpi:not(.kdeco), .tile:not(.kdeco)").forEach(k => {
      k.classList.add("kdeco"); if (k.querySelector("svg") && !k.closest(".tiles")) return;
      const l = (k.querySelector(".l") || k).textContent.toUpperCase(), t = ["ICE", "EDGE", "FIRE"].find(x => k.classList.contains(x.toLowerCase()));
      if (t) { const old = k.querySelector(".l svg"); if (old) old.remove(); k.insertAdjacentHTML("afterbegin", `<span class="kic">${ICON.tier(t)}</span>`); k.classList.add("kx", "k-" + t.toLowerCase()); return; }
      const m = KMAP.find(([re]) => re.test(l)); if (!m || typeof ICON.color !== "function") return;
      k.insertAdjacentHTML("afterbegin", `<span class="kic">${ICON.color(m[1])}</span>`); k.classList.add("kx", "k-" + m[2]);
    });
  }
  // SPORT SCENES (Scott 10/12 "on individual sport pages try to interject some of that sport in back ground"): a
  // sport page gets its own playing surface in the banner + faintly behind the page (css/sportbg.css, line art only).
  const SCENE_PAGES = ["lives", "horses", "f1", "nascar", "tennis", "ufc", "golf"];
  function sportScene(active) {
    const key = active === "sport" ? (new URLSearchParams(location.search).get("l") || "NFL").toUpperCase() : SCENE_PAGES.includes(active) ? active : "";
    if (!key) return;
    if (!document.querySelector('link[href="/css/sportbg.css"]')) {
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/css/sportbg.css"; document.head.appendChild(l); }
    document.body.dataset.sport = key;
  }
  // I TOOK THIS PICK on every pick card (Scott 10/12 "the took this pick isnt on every pic either for customer and it
  // should be"): SHELL.took(p) renders the button; one shared dialog saves it through the relay "track" task, the same as
  // Pro Track. Shown only for a pick the viewer can see that hasn't graded yet.
  const TOOKS = {};
  function took(p) {
    if (!p || p.locked || !p.id || p.result || p.past) return "";   // past: the last-day rows on an empty board (10/21)
    TOOKS[p.id] = p;
    return `<button class="btn go tookbtn" data-took2="${E(p.id)}">✓ I Took This Pick</button>`;
  }
  let TOOKP = null;
  function tookDialog() {
    let d = document.getElementById("took2"); if (d) return d;
    document.body.insertAdjacentHTML("beforeend", `<dialog id="took2" class="tookdlg"><form method="dialog" id="took2Form">
      <h3 style="margin-top:0">I took this pick</h3><p id="took2What" style="color:var(--dim);margin:0 0 6px"></p>
      <label>My odds (what I actually got)<input name="odds" inputmode="numeric"></label>
      <label>My line (optional)<input name="line" maxlength="20"></label>
      <label>Units<input name="units" inputmode="decimal" value="1" required></label>
      <label>Sportsbook (optional)<input name="book" maxlength="30"></label>
      <label>Note (optional)<input name="note" maxlength="200"></label>
      <div style="display:flex;gap:8px;margin-top:12px"><button class="btn go" value="save">Save to my tracker</button><button class="btn ghost" value="cancel" formnovalidate>Cancel</button></div>
    </form></dialog><div class="toast" id="took2Toast"></div>`);
    d = document.getElementById("took2");
    d.addEventListener("close", async () => {
      if (d.returnValue !== "save" || !TOOKP) return;
      const f = document.getElementById("took2Form"), s = CMMG.session(), t = document.getElementById("took2Toast");
      let j; try { j = await CMMG.relay({ task: "track", session: s.token, pick: TOOKP.id, odds: f.odds.value === "" ? null : Number(f.odds.value), line: f.line.value,
        units: Number(f.units.value), book: f.book.value, note: f.note.value }); } catch (e) { j = { ok: false }; }
      t.textContent = j.ok ? "Added to My Tracker ✓" : (j.error || "Couldn't save — try again"); t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 2600);
      if (j.ok) {
        const dec = o => { o = Number(o); return o > 0 ? 1 + o / 100 : o < 0 ? 1 + 100 / -o : 0; }, mine = dec(f.odds.value), posted = dec(TOOKP.odds);
        tip(mine && posted && mine < posted - 1e-9 ? "worse_price" : "took", TOOKP.sport);
      }
    });
    return d;
  }
  function openTook(id) {
    if (!CMMG.session()) { CMMG.signIn(); return; }
    const p = TOOKS[id]; if (!p) return; TOOKP = p;
    const d = tookDialog(), f = document.getElementById("took2Form");
    document.getElementById("took2What").textContent = [p.bet, p.game].filter(Boolean).join(" · ");
    f.odds.value = p.odds != null ? p.odds : ""; f.line.value = p.line || ""; f.units.value = p.units || 1; f.book.value = p.book || ""; f.note.value = "";
    d.showModal();
  }
  // SPORT ROW SCROLL (Scott 10/12 "there isnt away to scroll across them on web like you can on app"): arrows + mouse wheel
  function sportScroll() {
    const row = document.querySelector("nav.sportrow"); if (!row || row.dataset.scroll) return;
    row.dataset.scroll = "1";
    const wrap = document.createElement("div"); wrap.className = "sportwrap"; row.parentNode.insertBefore(wrap, row); wrap.appendChild(row);
    wrap.insertAdjacentHTML("afterbegin", `<button class="sr-arrow l" aria-label="Scroll sports left">‹</button>`);
    wrap.insertAdjacentHTML("beforeend", `<button class="sr-arrow r" aria-label="Scroll sports right">›</button>`);
    const upd = () => { wrap.classList.toggle("can-l", row.scrollLeft > 4); wrap.classList.toggle("can-r", row.scrollLeft + row.clientWidth < row.scrollWidth - 4); };
    wrap.querySelector(".l").onclick = () => row.scrollBy({ left: -row.clientWidth * .7, behavior: "smooth" });
    wrap.querySelector(".r").onclick = () => row.scrollBy({ left: row.clientWidth * .7, behavior: "smooth" });
    row.addEventListener("wheel", e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && row.scrollWidth > row.clientWidth) { e.preventDefault(); row.scrollBy({ left: e.deltaY }); } }, { passive: false });
    row.addEventListener("scroll", upd, { passive: true }); window.addEventListener("resize", upd);
    const on = row.querySelector("a.on"); if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
    // ★ PICKS chip (site evaluation item 8, Scott 10/17 "next"): the CMMG pick pages sit at the far end of the strip - one
    // tap slides the row so they start at the left edge (no page change)
    const jump = row.querySelector(".pickjump"), first = document.getElementById("sr-picks");
    if (jump && first) jump.addEventListener("click", e => { e.preventDefault();
      row.scrollBy({ left: first.getBoundingClientRect().left - row.getBoundingClientRect().left - 12, behavior: "smooth" }); });
    upd();
  }
  // 💡 TIP side tab (Scott 10/17) - js/tips.js. OFF until Scott's go; the owner previews it on his own browser with
  // ?tips=1 on any page (?tips=0 stops). Pages raise situations with SHELL.tip(moment, sport) - a no-op while off.
  const TIPS_ON = true;                // Scott 10/17 "tips on"
  let TIPQ = [], TIPSTATE = 0;          // 0 off / not loaded, 1 loading, 2 ready
  function tipsWanted() {
    try { const q = new URLSearchParams(location.search).get("tips"); if (q === "1" || q === "0") localStorage.setItem("cmmg.tips.preview", q); } catch (e) {}
    try { return TIPS_ON || localStorage.getItem("cmmg.tips.preview") === "1"; } catch (e) { return TIPS_ON; }
  }
  function tipsInit(active) {
    if (!tipsWanted() || TIPSTATE) return;
    TIPSTATE = 1;
    const sc = document.createElement("script"); sc.src = "/js/tips.js";
    sc.onload = () => { TIPSTATE = 2; try { CMMGTIPS.page(active); TIPQ.forEach(a => CMMGTIPS.raise(a[0], a[1])); } catch (e) {} TIPQ = []; };
    document.head.appendChild(sc);
  }
  function tip(moment, sport) {
    if (TIPSTATE === 2) { try { CMMGTIPS.raise(moment, sport); } catch (e) {} } else if (TIPSTATE === 1) TIPQ.push([moment, sport]);
  }
  // a live game's situation: "close_late" | "blowout" | "" - league-aware: [last period, close margin, blowout margin]
  function tipGame(league, period, margin) {
    const R = { NBA: [4, 5, 18], WNBA: [4, 5, 18], NCAAB: [2, 5, 18], NFL: [4, 7, 21], NCAAF: [4, 7, 21], NHL: [3, 1, 3], MLB: [8, 1, 5], MLS: [2, 1, 3] }[String(league || "").toUpperCase()];
    const m = Math.abs(Number(margin) || 0), p = Number(period) || 0;
    return !R ? "" : m >= R[2] ? "blowout" : p >= R[0] && m <= R[1] ? "close_late" : "";
  }

  // BIG DAY pop-up (Scott 10/17) - js/bigday.js. OFF until Scott's go; owner preview ?bigday=1 (?bigday=0 stops,
  // ?bigday=demo shows a sample card). Fires on picks pages only: Pro Track, the board pages, the sport hubs.
  const BIGDAY_ON = true;              // Scott 10/17 "pop-ups on" (Perfect Day = 3+ graded, all won)
  function bigdayInit(active) {
    let mode = "";
    try { const q = new URLSearchParams(location.search).get("bigday"); if (q === "1" || q === "0") localStorage.setItem("cmmg.bigday.preview", q); if (q === "demo" || q === "perfect" || q === "streak" || q === "edge" || q === "platinum" || q === "winrate" || q === "momentum" || q === "model") mode = q; } catch (e) {}
    let on = BIGDAY_ON; try { on = on || localStorage.getItem("cmmg.bigday.preview") === "1"; } catch (e) {}
    if (!on && !mode) return;
    const qs = new URLSearchParams(location.search);
    const key = active === "picks" ? "pro" : active === "board" ? (qs.get("b") || "") : active === "sport" ? "sport:" + (qs.get("l") || "NFL").toUpperCase()
      : ["tennis", "ufc", "horses", "lives", "golf", "f1", "nascar"].includes(active) ? active : "";
    BIGON = true;
    if (!key && !mode && active !== "game") return;
    loadBig(() => { try { setTimeout(() => CMMGBIG.check(key, mode), 1200); } catch (e) {} });
  }
  let BIGON = false, BIGQ = null;
  function loadBig(cb) {
    if (typeof CMMGBIG !== "undefined") { cb(); return; }
    if (BIGQ) { BIGQ.push(cb); return; }
    BIGQ = [cb]; const sc = document.createElement("script"); sc.src = "/js/bigday.js";
    sc.onload = () => { const q = BIGQ; BIGQ = []; q.forEach(f => { try { f(); } catch (e) {} }); };
    document.head.appendChild(sc);
  }
  // MOMENTUM EXPLOSION research alert (Game Center, live game) - only while the pop-ups are on / previewed
  function momentum(d) { if (BIGON) loadBig(() => CMMGBIG.momentum(d)); }

  // KALSHI PAPER BUTTON (Scott 11/10: "i went straight to page but never found button for it"). Once per browser
  // session a signed-in visitor asks the relay (task "kalshi") whether the page is open to them, kept in sessionStorage
  // cmmg.kalshi.see ("1" / "0"). Relay v1.21 (Scott 11/11 "All CMMG members", "free as well") opens it read only to
  // anyone signed in; an older relay says "denied" to everyone but the owner. The data stays behind the relay either way.
  // (The key was cmmg.kalshi.owner under v1.20 - renamed so a member's cached "0" from then never hides the chip.)
  function ownerKalshi(active) {
    const s = CMMG.session(); if (!s || STORE) return;       // 12/22 Play (Scott: "Yes, hide them in Play"): no Kalshi / Better Numbers links in the Play app
    // + BETTER NUMBERS (relay v1.22, same access as "kalshi"; Scott 11/11 "should show on the web app liek all other info")
    const show = () => {
      const on = active === "kalshi" ? "on" : "", ic = typeof ICON !== "undefined" ? ICON.ui("chart") : "";
      const onN = active === "numbers" ? "on" : "";
      document.querySelector("nav.sportrow .pickjump")?.insertAdjacentHTML("afterend", `<a class="${on}" href="/app/kalshi/">${ic}KALSHI PAPER</a><a class="${onN}" href="/app/numbers/">${ic}BETTER NUMBERS</a>`);
      const rail = document.getElementById("leftDrawer");
      if (rail) rail.insertAdjacentHTML("afterbegin", `<h4>Live edges</h4><a class="${onN}" href="/app/numbers/">${ic}Better Numbers</a><a class="${on}" href="/app/kalshi/">${ic}Kalshi Paper Run</a>`);
      document.querySelector("nav.mnav")?.insertAdjacentHTML("afterbegin", `<a class="${onN}" href="/app/numbers/">${ic}Better #s</a><a class="${on}" href="/app/kalshi/">${ic}Kalshi Paper</a>`);
    };
    let known = null; try { known = sessionStorage.getItem("cmmg.kalshi.see"); } catch (e) {}
    if (known === "1") return show();
    if (known === "0" || active === "kalshi") return;          // the page sets the flag itself when its data loads
    CMMG.relay({ task: "kalshi", session: s.token }).then(j => {
      if (!j || !j.ok) return;                                  // an expired session / error decides nothing
      const yes = j.denied === false;
      try { sessionStorage.setItem("cmmg.kalshi.see", yes ? "1" : "0"); } catch (e) {}
      if (yes) show();
    }).catch(() => {});
  }

  function mount(active) {
    // 12/22 Play (Scott: "Yes, hide them in Play"): the Kalshi Paper Run and Better Numbers pages are not in the Play app; a saved link opens Pro Track
    if (STORE && (active === "kalshi" || active === "numbers")) { location.replace("/app/"); return; }
    if (welcomeGate()) return;
    tipsInit(active);
    bigdayInit(active);
    applyTheme();
    sportScene(active);
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/app/sw.js", { scope: "/app/" }).catch(() => {});
    // "Install app" only when the browser offers it (Android / desktop Chrome / Edge); iPhone uses Share -> Add to
    // Home Screen (steps on the Settings page). Hidden once installed.
    addEventListener("beforeinstallprompt", ev => {
      ev.preventDefault(); const prompt = ev;
      if (document.getElementById("installBtn")) return;
      document.getElementById("who")?.insertAdjacentHTML("beforebegin", `<button class="btn ghost" id="installBtn" style="margin-right:8px">Install app</button>`);
      document.getElementById("installBtn").addEventListener("click", async () => { prompt.prompt(); await prompt.userChoice.catch(() => {}); document.getElementById("installBtn")?.remove(); });
    });
    addEventListener("appinstalled", () => document.getElementById("installBtn")?.remove());
    splash();
    // DESIGN FRAME (Scott's designs): top icon nav + search + bell + member, a sport chip row, cinematic page banner.
    const ic = n => typeof ICON !== "undefined" ? ICON.ui(n) : "";
    const NAV = [["picks", "target", "Pro Track", "/app/"], ["dashboard", "home", "Dashboard", "/app/dashboard/"], ["scores", "clock", "Live Scores", "/app/scores/"],
      ["mygames", "star", "My Games", "/app/mygames/"], ["teams", "stadium", "Teams", "/app/schedule/"], ["results", "shield", "Results", "/app/results/"],
      ["tracker", "chart", "Tracker", "/app/tracker/"], ["alerts", "bell", "Alerts", "/app/alerts/"], ["tools", "calc", "Tools", "/app/tools/"],
      ["learn", "star", "Learn", "/app/learn/"], ["community", "chat", "Community", "/app/community/"]];
    // first the sports in season now, so the row follows the calendar (Scott 11/03: "then top sport in session")
    const SEASON = { NFL: [9, 2], NCAAF: [8, 1], NBA: [10, 6], NCAAB: [11, 4], WNBA: [5, 10], MLB: [3, 10], NHL: [10, 6], MLS: [2, 12] };
    const inSeason = k => { const m = new Date().getMonth() + 1, [a, b] = SEASON[k]; return a <= b ? m >= a && m <= b : m >= a || m <= b; };
    const ALLSPORTS = ["NFL", "NCAAF", "NBA", "NCAAB", "NHL", "MLB", "WNBA", "MLS"];
    const SPORTCHIPS = ALLSPORTS.filter(inSeason).concat(ALLSPORTS.filter(k => !inSeason(k)));
    const footballPage = active === "lives" && new URLSearchParams(location.search).get("g") === "football";
    const LEAD = [[active === "picks", typeof ICON !== "undefined" ? ICON.ui("target") : "", "PRO TRACK", "/app/"],
      [active === "board" && new URLSearchParams(location.search).get("b") === "top5", typeof ICON !== "undefined" ? ICON.sport("TOP5") : "", "TOP 5", "/app/board/?b=top5"],
      [footballPage, typeof ICON !== "undefined" ? ICON.sport("NFL") : "", "FOOTBALL LIVES", "/app/lives/?g=football"],
      [active === "lives" && !footballPage, typeof ICON !== "undefined" ? ICON.sport("NBA") : "", "BBALL LIVES", "/app/lives/"]];
    // extra boards (Scott 10/11) - their own page, not an ESPN sport hub
    const BOARDCHIPS = [["tennis", "TENNIS", "TENNIS"], ["ufc", "UFC", "UFC"], ["horses", "HORSES", "HORSES"], ["f1", "F1", "F1"], ["nascar", "NASCAR", "NASCAR"], ["golf", "GOLF", "GOLF"], ["dk", "DK", "DK"], ["prizepicks", "PRIZEPICKS", "PRIZEPICKS"],
      // CMMG pick pages (Scott 10/17 "midnite madness prime 4+ parlay free edge ice top 5" + "KBO and NPB")
      ["mm", "TENNIS", "MIDNIGHT MADNESS"], ["prime4", "PRIME4", "PRIME 4+"], ["parlay", "PARLAY", "PARLAY"], ["freepick", "FREE", "FREE"],
      ["edge", "EDGE", "EDGE"], ["ice", "ICE", "ICE"], ["kbo", "KBO", "KBO"], ["npb", "NPB", "NPB"]];
    if (STORE) BOARDCHIPS.splice(0, BOARDCHIPS.length, ...BOARDCHIPS.filter(([k]) => k !== "dk" && k !== "prizepicks"));   // 12/22 Play (Scott: "Yes, hide them in Play"): no DK / PrizePicks boards
    const BOARDHREF = { tennis: "/app/tennis/", ufc: "/app/ufc/", golf: "/app/golf/", lives: "/app/lives/", horses: "/app/horses/", f1: "/app/f1/", nascar: "/app/nascar/" };   // boards that grew their own page (Scott 10/12 "build web horses page")
    const curBoard = active === "board" ? (new URLSearchParams(location.search).get("b") || "lives") : "";
    const curSport = new URLSearchParams(location.search).get("l");
    document.body.insertAdjacentHTML("afterbegin", `<header class="top">
      <button class="drawbtn" data-drawer="left" aria-label="Menu"><span class="hb"><i></i><i></i><i></i></span></button>
      <a class="logo wm" href="${HOME}"><img src="/img/lion_64.png" alt="" width="40" height="40"><span><b>CMMG</b><i>SPORTS EDGE</i></span></a>
      <nav class="topnav" aria-label="CMMG">${NAV.map(([k, i2, l, h]) => `<a class="${k === active ? "on" : ""}" href="${h}">${ic(i2)}<span>${l}</span></a>`).join("")}</nav>
      <form class="tsearch" action="/app/schedule/"><input name="q" placeholder="Search teams, games…" aria-label="Search"><button aria-label="Search">${ic("target")}</button></form>
      <div class="grow"></div>${STORE ? "" : `<a class="crown" href="/app/account/" title="Membership">${typeof ICON.color === "function" ? ICON.color("crown") : ic("star")}</a>`}
      <a class="bell" href="/app/alerts/" aria-label="Alerts">${typeof ICON.color === "function" ? ICON.color("bell") : ic("bell")}<b id="bellN" hidden></b></a><button class="drawbtn livebtn" data-drawer="right" aria-label="Live feed">${ic("chat")}<span>LIVE</span><b class="ldot"></b></button><div id="who"></div></header>
      <nav class="sportrow" aria-label="Sports"><a class="pickjump" href="#sr-picks" aria-label="Jump to the CMMG pick pages">★ PICKS</a>${LEAD.map(([on, icon, l, h]) => `<a class="${on ? "on" : ""}" href="${h}">${icon}${l}</a>`).join("")}${SPORTCHIPS.map(k => `<a class="${active === "sport" && curSport === k ? "on" : ""}" href="/app/sport/?l=${k}">${typeof ICON !== "undefined" ? ICON.sport(k) : ""}${k === "MLS" ? "SOCCER" : k}</a>`).join("")}
        ${BOARDCHIPS.map(([k, ik, l]) => `<a ${k === "mm" ? 'id="sr-picks" ' : ""}class="${curBoard === k || active === k ? "on" : ""}${k === "mm" ? " pk-first" : ""}" href="${BOARDHREF[k] || "/app/board/?b=" + k}">${typeof ICON !== "undefined" ? (ik === "ICE" || ik === "EDGE" ? ICON.tier(ik) : ICON.sport(ik)) : ""}${l}</a>`).join("")}
        <a href="/app/standings/" class="${active === "standings" ? "on" : ""}">${ic("chart")}STANDINGS</a></nav>`);
    const rail = `<nav class="rail" aria-label="CMMG menu">` + MENU.map(([g, items]) => `<h4>${E(g)}</h4>` + items.map(([k, ic, label, href]) =>
      `<a class="${k === active ? "on" : ""} ${SOON[k] ? "soonlink" : ""}" href="${href}">${typeof ICON !== "undefined" ? ICON.ui(ic) : ""}${E(label)}${SOON[k] ? ' <span class="soon">soon</span>' : ""}</a>`).join("")).join("")
      // Sign out / Sign in at the foot of the menu (Scott 10/12 "you dont have logout buttons in meno"); same handler as the phone sheet
      + `<div class="rail-foot">${CMMG.session() ? `<button class="railbtn" data-signout>${typeof ICON !== "undefined" ? ICON.ui("shield") : ""}Sign out</button>`
          : `<button class="railbtn" data-signin>${typeof ICON !== "undefined" ? ICON.ui("shield") : ""}Sign in with Discord</button>`}</div></nav>`;
    document.body.insertAdjacentHTML("beforeend", rail.replace('<nav class="rail"', '<nav class="rail drawer-l" id="leftDrawer"') +
      `<aside class="drawer-r" id="livePanel" aria-label="Live feed"><div class="lp-h"><b>${ic("chat")} LIVE FEED</b><button data-drawer="close" aria-label="Close">✕</button></div>
        <div class="lp-tabs"><button data-lpt="site" class="on">CMMG</button><button data-lpt="discord">Discord</button></div><div id="lpBody" class="lp-b">Loading…</div></aside>
      <div class="drawer-bg" data-drawer="close"></div>`);
    pullouts();
    const flat = MENU.flatMap(([, items]) => items).filter(([k]) => !SOON[k] || k === active);
    document.querySelector("header.top").insertAdjacentHTML("afterend", `<nav class="mnav" aria-label="CMMG menu">` +
      flat.map(([k, ic, label, href]) => `<a class="${k === active ? "on" : ""}" href="${href}">${typeof ICON !== "undefined" ? ICON.ui(ic) : ""}${E(label)}</a>`).join("") + `</nav>`);
    if (active === "board" && new URLSearchParams(location.search).get("b") === "top5") {     // Top 5 has its own menu line now
      document.querySelectorAll('.rail a[href="/app/board/?b=top5"], .mnav a[href="/app/board/?b=top5"]').forEach(a => a.classList.add("on"));
      document.querySelectorAll(`.rail a[href="${MOREB}"], .mnav a[href="${MOREB}"]`).forEach(a => a.classList.remove("on"));
    }
    const on = document.querySelector(".mnav a.on"); if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
    ownerKalshi(active);
    // PHONE LAYOUT (Scott's design list #2): bottom tab bar Home / Picks / Scores / Tracker / More; More = sheet with the
    // rest of the menu. CSS shows it only on narrow screens (the rail stays on desktop).
    const TABS = [["picks", "target", "Pro Track", "/app/"], ["dashboard", "home", "Home", "/app/dashboard/"], ["scores", "clock", "Scores", "/app/scores/"],
                  ["tracker", "chart", "Tracker", "/app/tracker/"]];
    const inTabs = TABS.some(([k]) => k === active);
    document.body.insertAdjacentHTML("beforeend", `<nav class="tabbar" aria-label="CMMG app">` +
      TABS.map(([k, i, label, href]) => `<a class="${k === active ? "on" : ""}" href="${href}">${ic(i)}<span>${label}</span></a>`).join("") +
      `<button class="${inTabs ? "" : "on"}" data-more>${ic("gear")}<span>More</span></button></nav>
      <div class="moresheet" id="moreSheet" hidden><div class="ms-bg" data-more></div><div class="ms-panel"><div class="ms-grab"></div>` +
      MENU.flatMap(([, items]) => items).filter(([k]) => !TABS.some(([t]) => t === k)).map(([k, i, label, href]) =>
        `<a class="${k === active ? "on" : ""}" href="${href}">${ic(i)}${E(label)}</a>`).join("") +
      `<div class="ms-send" data-appsend="cmmg"${SENDSTORE}></div><div class="ms-foot">${STORE ? "" : `<a href="/">${ic("home")}cmmgsports.com</a>`}${CMMG.session() ? `<button data-signout>${ic("shield")}Sign out</button>` : `<button data-signin>${ic("shield")}Sign in with Discord</button>`}</div></div></div>`);
    document.addEventListener("click", e => {
      if (!e.target.closest("[data-more]")) return;
      const sh = document.getElementById("moreSheet"); sh.hidden = !sh.hidden;
    });
    document.body.insertAdjacentHTML("beforeend", `<div class="footsend" data-appsend="cmmg"${SENDSTORE}></div><p class="rg">Information and entertainment only - no wagering in this app. Picks are opinions. No guarantee, and past results don't promise future ones. We don't take bets or hold funds.
      21+ (18+ where allowed). Bet only where it's legal for you. Gambling problem? Call or text <b>1-800-GAMBLER</b>. CMMG Sports Edge is not affiliated with or endorsed by any league, team or sportsbook; team names are used for identification only. <a href="/privacy/">Privacy</a> · <a href="/delete-account/">Delete account</a></p>`);
    tiles(); let tq = 0; new MutationObserver(() => { if (!tq) tq = requestAnimationFrame(() => { tq = 0; tiles(); }); }).observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
    cine(); new MutationObserver(() => { if (document.querySelector("main .thero:not(.cine)")) cine(); }).observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
    who(); membershipBox(document.getElementById("account"));
    sportScroll();
    bell(active);
    document.addEventListener("click", e => {
      const tk = e.target.closest("[data-took2]"); if (tk) { e.preventDefault(); openTook(tk.dataset.took2); return; }
      const t = e.target.closest("[data-signin],[data-signout]"); if (!t) return;
      if (t.hasAttribute("data-signin")) CMMG.signIn(); else { CMMG.signOut(); location.reload(); }
    });
    discordAsk();
    barInit();
  }
  // THE MARVEL BAR (Scott 12/13 "it gave me hints i like that all our aps should do that"): "What would you like to do?" on every page, hints as you
  // type. js/marvelbar.js = the box, js/cmmgbar.js = what it can find, js/voicefill.js = the mic in every typing box (Scott 11/24).
  // js/appsend.js = "Send an app to someone", the list of all our apps (Scott 11/24, 12/16): last in the More sheet and at the foot of every page.
  function barInit() {
    for (const f of ["marvelbar", "cmmgbar", "voicefill", "appsend"]) { const sc = document.createElement("script"); sc.src = `/js/${f}.js`; sc.async = false; document.head.appendChild(sc); }
  }
  // THE GREEN UPDATE BUTTON at the top of every page (Scott 12/15; js/updbar.js). Not in mount(): it has to show even when a page's own code breaks.
  addEventListener("DOMContentLoaded", () => { const sc = document.createElement("script"); sc.src = "/js/updbar.js"; document.head.appendChild(sc); });
  return { mount, plan, membershipBox, who, took, tip, tipGame, momentum, UPGRADE, DISCORD, STORE, theme, setTheme, THEMES };
})();
