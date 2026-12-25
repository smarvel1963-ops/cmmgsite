// SAVE AS: harness.js · LOCATION: C:/MarvelApps/cmmgsite/relay/test/harness.js
// Runs relay/Code.gs in Node with fake Apps Script services and a fake Discord. Usage: node relay/test/harness.js
const fs = require("fs"), crypto = require("crypto"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8");
let PROPS = {}, DISCORD = {};
const b64w = b => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_");
const env = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in PROPS ? PROPS[k] : null), setProperty: (k, v) => { PROPS[k] = String(v); },
    setProperties: o => { for (const k in o) PROPS[k] = String(o[k]); }, deleteProperty: k => { delete PROPS[k]; }, getKeys: () => Object.keys(PROPS), getProperties: () => Object.assign({}, PROPS) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, tryLock() { return !globalThis.LOCK_BUSY; }, releaseLock() {} }) },
  Logger: { log() {} },
  Utilities: {
    getUuid: () => crypto.randomUUID(),
    base64EncodeWebSafe: v => b64w(typeof v === "string" ? Buffer.from(v, "utf8") : Buffer.from(v.map(x => x & 255))),
    base64DecodeWebSafe: s => [...Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64")],
    computeHmacSha256Signature: (v, k) => [...crypto.createHmac("sha256", k).update(v).digest()],
    newBlob: bytes => ({ getDataAsString: () => Buffer.from(bytes.map(x => x & 255)).toString("utf8") }),
  },
  ContentService: { createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }), MimeType: { JSON: 1 } },
  UrlFetchApp: { fetch: (url, o = {}) => {
    const res = (c, b) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(b) });
    if (url.endsWith("/oauth2/token")) return o.payload.code === DISCORD.code && o.payload.code_verifier === DISCORD.verifier && o.payload.client_secret === "sek" ? res(200, { access_token: "at1" }) : res(400, { error: "invalid_grant" });
    const auth = (o.headers || {}).Authorization;
    if (auth !== "Bearer at1") return res(401, {});
    if (url.endsWith("/users/@me")) return res(200, DISCORD.user);
    if (url.includes("/guilds/")) return DISCORD.roles ? res(200, { roles: DISCORD.roles }) : res(404, {});
    return res(500, {});
  } },
};
const R = new Function(...Object.keys(env), src + "\nreturn { doPost };")(...Object.values(env));
const post = o => R.doPost({ postData: { contents: JSON.stringify(o) } });
let ok = 0, bad = 0; const check = (n, c, g) => { if (c) { ok++; console.log("  PASS ", n); } else { bad++; console.log("  FAIL ", n, JSON.stringify(g)); } };
const V = "v".repeat(50), RED = "https://cmmgsports.com/auth/";
PROPS = { CMMG_FEED: JSON.stringify({ write: "wkey" }) };

check("no Discord secret yet: sign-in refuses politely", /isn't set up/.test(post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).error));
PROPS.DISCORD_SECRET = "sek";
DISCORD = { code: "abcdefghijk", verifier: V, user: { id: "111", username: "fan", global_name: "Fan" }, roles: null };
check("bad redirect refused", post({ task: "login", code: "abcdefghijk", verifier: V, redirect: "https://evil.com/" }).error === "bad redirect");
check("wrong PKCE verifier refused", !post({ task: "login", code: "abcdefghijk", verifier: "w".repeat(50), redirect: RED }).ok);
let L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("not in the CMMG server: signs in as FREE", L.ok && L.me.access.join() === "free" && L.me.inServer === false, L);
const freeS = L.session;
DISCORD.roles = ["1471082166149578936", "999"]; DISCORD.user = { id: "222", username: "vip" };
L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("VIP role: access = pro", L.ok && L.me.access.join() === "pro", L.me);
const proS = L.session;
DISCORD.roles = ["1554688062812856461"]; DISCORD.user = { id: "333", username: "t5" };
const top5S = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
DISCORD.roles = ["1497727207630442586"]; DISCORD.user = { id: "444", username: "elite" };
L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("Elite role: access = pro + elite", L.ok && L.me.access.slice().sort().join() === "elite,pro", L.me);
const eliteS = L.session;
DISCORD.roles = ["1508526383587000501", "1508527396444176384"]; DISCORD.user = { id: "445", username: "winelite" };
L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("Winible Elite role: access = pro + elite", L.ok && L.me.access.slice().sort().join() === "elite,pro", L.me);
DISCORD.roles = ["1508527007288393789"]; DISCORD.user = { id: "446", username: "winvip" };
L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("Winible VIP role: access = pro", L.ok && L.me.access.join() === "pro", L.me);
DISCORD.roles = ["1508527396444176384"]; DISCORD.user = { id: "447", username: "winfree" };
L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("Winible Verified only: still FREE", L.ok && L.me.access.join() === "free", L.me);

// feed
check("feed: wrong write key refused", post({ task: "put", key: "nope", part: "today", data: {} }).error === "not allowed");
const big = "x".repeat(20000);
const today = { date: "2026-10-11", picks: [
  { id: "p1", sport: "NHL", time: "2026-10-11T21:10:00Z", tier: "ICE", game: "SEA @ WSH", bet: "OVER 6.0", odds: -125, need: "pro", note: big },
  { id: "f1", sport: "NFL", time: "2026-10-11T18:00:00Z", tier: "EDGE", game: "BUF @ KC", bet: "BUF ML", odds: -145, need: "free" },
  { id: "t1", sport: "MLB", time: "2026-10-11T23:00:00Z", tier: "FIRE", game: "LAD @ SD", bet: "LAD ML", odds: -120, need: "top5" },
  { id: "e1", sport: "NBA", time: "2026-10-11T23:30:00Z", tier: "ICE", game: "BOS @ NY", bet: "UNDER 221", odds: -110, need: "elite" } ] };
check("feed: PUT today (big, chunked)", post({ task: "put", key: "wkey", part: "today", data: today }).ok && Number(PROPS["F_today#n"]) >= 3);
let p = post({ task: "picks" });
const byId = a => Object.fromEntries(a.picks.map(x => [x.id, x]));
let b = byId(p);
check("signed out: free pick shown in full", b.f1.bet === "BUF ML" && !b.f1.locked);
check("signed out: premium picks are LOCKED stubs (no bet/odds/game)", b.p1.locked && b.p1.bet === undefined && b.p1.odds === undefined && b.p1.game === undefined && b.t1.locked, b.p1);
b = byId(post({ task: "picks", session: freeS }));
check("free member: still locked", b.p1.locked && b.t1.locked);
b = byId(post({ task: "picks", session: proS }));
check("pro (VIP) member: sees the premium picks + Top 5", b.p1.bet === "OVER 6.0" && !b.p1.locked && b.t1.bet === "LAD ML");
b = byId(post({ task: "picks", session: top5S }));
check("Top 5 Pass: sees Top 5, not the other premium picks", b.t1.bet === "LAD ML" && b.p1.locked);
check("VIP: an Elite-only pick stays LOCKED", byId(post({ task: "picks", session: proS })).e1.locked);
b = byId(post({ task: "picks", session: eliteS }));
check("Elite: sees Elite-only + VIP picks + Top 5", b.e1.bet === "UNDER 221" && b.p1.bet === "OVER 6.0" && b.t1.bet === "LAD ML");
check("VIP can't track an Elite-only pick", post({ task: "track", session: proS, pick: "e1" }).ok === false);
const forged = proS.split(".")[0].slice(0, -2) + "xx." + proS.split(".")[1];
check("a tampered session is refused (treated as signed out)", byId(post({ task: "picks", session: forged })).p1.locked);
const parts = proS.split("."), payload = JSON.parse(Buffer.from(parts[0].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
payload.ent = ["pro"]; payload.uid = "evil";
const fake = b64w(Buffer.from(JSON.stringify(payload))) + "." + parts[1];
check("a self-promoted session (edited roles, old signature) is refused", byId(post({ task: "picks", session: fake })).p1.locked);

// tracker
check("tracking needs sign-in", /sign in/.test(post({ task: "track", pick: "p1" }).error));
const tr1 = post({ task: "track", session: proS, pick: "p1", odds: -120, units: 2 }); check("track a pick with my own odds", tr1.ok, tr1);
check("track the free pick", post({ task: "track", session: freeS, pick: "f1", odds: -150 }).ok);
post({ task: "put", key: "wkey", part: "history", data: { picks: [ { id: "p1", sport: "NHL", game: "SEA @ WSH", bet: "OVER 6.0", odds: -125, result: "WIN" } ] } });
let mt = post({ task: "mytracker", session: proS });
check("tracker: graded with MY odds (2u at -120 = +1.67u)", mt.ok && mt.rows[0].result === "WIN" && mt.rows[0].units_pl === 1.67 && mt.summary.won === 1, mt);
mt = post({ task: "mytracker", session: freeS });
check("each member sees only their own tracked picks", mt.rows.length === 1 && mt.rows[0].pick === "f1" && mt.rows[0].result === "PENDING");

// v1.1 leak fix
const leak = post({ task: "track", session: freeS, pick: "t1" });
check("v1.1: a free member can't track a locked premium pick", leak.ok === false && /members/.test(leak.error), leak);
check("v1.1: an unknown pick id is refused", post({ task: "track", session: proS, pick: "nope123" }).ok === false);
post({ task: "put", key: "wkey", part: "today", data: { date: "2026-10-12", picks: [ { id: "p9", need: "pro", sport: "NBA", tier: "ICE", game: "LAL @ DEN", bet: "UNDER 224.5", odds: -110 } ] } });
check("pro member tracks p9", post({ task: "track", session: proS, pick: "p9" }).ok);
// role lost -> the same uid signs in free: tracked p9 must not show its details
DISCORD.roles = []; DISCORD.user = { id: "222", username: "vip" };
const downS = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
const mt2 = post({ task: "mytracker", session: downS });
const r9 = mt2.rows.find(r => r.pick === "p9");
check("v1.1: My Tracker hides a locked, ungraded pick's game/bet", r9 && r9.game === "" && r9.bet === "", r9);
check("remove works even for a pick no longer on the board", post({ task: "track", session: proS, pick: "gone123", remove: true }).ok);
check("v1.3: tracker rows carry the game date + my book", post({ task: "mytracker", session: proS }).rows.every(r => "date" in r && "myBook" in r));
check("forget needs sign-in", /sign in/.test(post({ task: "forget" }).error));
check("forget deletes my tracked picks", post({ task: "forget", session: proS }).ok && post({ task: "mytracker", session: proS }).rows.length === 0);
check("results stay unpublished until RESULTS_PUBLIC=1", post({ task: "results" }).published === false && !post({ task: "results" }).picks);
PROPS.RESULTS_PUBLIC = "1";
check("results publish graded picks only once switched on", (r => r.published && r.picks.every(p => p.result))(post({ task: "results" })));
post({ task: "put", key: "wkey", part: "history", data: { picks: [ { id: "p1", sport: "NHL", game: "SEA @ WSH", bet: "OVER 6.0", odds: -125, units: 2, result: "WIN", profit: 1.5, need: "pro" },
  { id: "f7", sport: "NFL", game: "BUF @ KC", bet: "BUF ML", odds: -145, result: "LOSS", need: "free" } ] } });
const rp = post({ task: "results" }).picks;
check("v1.8: results carry each pick's STORED profit (not odds x units) + need", rp[0].profit === 1.5 && rp[0].need === "pro" && rp[1].need === "free", rp);
check("v1.8: a pick with no stored profit says null (the site shows no units for it)", rp[1].profit === null, rp[1]);
delete PROPS.RESULTS_PUBLIC;
check("community stays off until a bot token + channels are set", post({ task: "community" }).live === false);
// v1.7 boards
check("board: unknown name refused", post({ task: "board", name: "nope" }).ok === false);
check("board: empty until the feed sends it", (r => r.ok && r.live === false)(post({ task: "board", name: "horses" })));
check("board: bad part name refused on put", post({ task: "put", key: "wkey", part: "board_evil", data: {} }).ok === false);
check("board: wrong key refused", post({ task: "put", key: "nope", part: "board_horses", data: {} }).ok === false);
post({ task: "put", key: "wkey", part: "board_horses", data: { date: "2026-10-12", picks: [
  { id: "h1", need: "free", sport: "HORSES", tier: "ICE", game: "Keeneland R5", bet: "#4 Win", odds: 250 },
  { id: "h2", need: "pro", sport: "HORSES", tier: "EDGE", game: "Keeneland R7", bet: "#2 Win", odds: 180 } ],
  history: [ { id: "h0", sport: "HORSES", bet: "#1 Win", result: "WIN" }, { id: "hx", sport: "HORSES", bet: "#3 Win" } ] } });
const hb = post({ task: "board", name: "horses" });
check("board: free pick visible, pro pick locked with no bet/odds", hb.live && hb.picks[0].bet === "#4 Win" && hb.picks[1].locked && !hb.picks[1].bet && hb.picks[1].odds === undefined, hb);
check("board: pro member sees the pro pick", post({ task: "board", name: "horses", session: proS }).picks[1].bet === "#2 Win");
check("board: history hidden until RESULTS_PUBLIC", post({ task: "board", name: "horses" }).history.length === 0);
PROPS.RESULTS_PUBLIC = "1";
check("board: history = graded only once public", (r => r.history.length === 1 && r.history[0].result === "WIN")(post({ task: "board", name: "horses" })));
delete PROPS.RESULTS_PUBLIC;
// v1.8 storage guard
post({ task: "put", key: "wkey", part: "board_horses", data: { date: "2026-10-12", picks: [{ id: "u1", need: "free", sport: "HORSES", bet: "Señor Café 🏇 - In the money (top 3)" }], history: [] } });
const chunks = Object.keys(PROPS).filter(k => /^F_board_horses#\d+$/.test(k)).map(k => PROPS[k]);
check("v1.8: stored chunks are pure ASCII (1 char = 1 byte)", chunks.length && chunks.every(c => /^[\x00-\x7f]*$/.test(c)), chunks[0] && chunks[0].slice(0, 120));
check("v1.8: non-ASCII text reads back exactly", post({ task: "board", name: "horses" }).picks[0].bet === "Señor Café 🏇 - In the money (top 3)");
const before = PROPS["F_history#0"];
const tooBig = post({ task: "put", key: "wkey", part: "history", data: { picks: [{ id: "x", bet: "y".repeat(130000) }] } });
check("v1.8: a part over its cap is refused and the last copy stays", tooBig.ok === false && /too big/.test(tooBig.error) && PROPS["F_history#0"] === before, tooBig);
check("v1.8: a board over 44 KB is refused", post({ task: "put", key: "wkey", part: "board_lives", data: { picks: [{ bet: "z".repeat(45000) }] } }).ok === false);
let trackOk = true; for (let i = 0; i < 305; i++) { post({ task: "put", key: "wkey", part: "today", data: { date: "2026-10-12", picks: [{ id: "q" + i, need: "free", sport: "NFL", bet: "B" }] } }); trackOk = post({ task: "track", session: freeS, pick: "q" + i }).ok && trackOk; }
check("v1.8: a member keeps at most 300 tracked picks", trackOk && post({ task: "mytracker", session: freeS }).rows.length === 300);
// "I play every CMMG pick" (10/12)
post({ task: "put", key: "wkey", part: "today", data: { date: "2026-10-13", picks: [
  { id: "a1", need: "pro", sport: "NFL", tier: "ICE", game: "A @ B", bet: "A ML", odds: -110, units: 1, result: "WIN", profit: 0.91, date: "2026-10-13" },
  { id: "a2", need: "elite", sport: "NBA", tier: "FIRE", game: "C @ D", bet: "OVER 220", odds: -110, units: 2, date: "2026-10-13" },
  { id: "a3", need: "free", sport: "MLB", tier: "EDGE", game: "E @ F", bet: "F ML", odds: 120, units: 1, result: "LOSS", profit: -1, date: "2026-10-13" } ] } });
DISCORD.roles = ["1471082166149578936"]; DISCORD.user = { id: "555", username: "vip2" };
const vipS = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
check("trackall: needs sign-in", post({ task: "trackall", on: true }).ok === false);
check("trackall: starts OFF", post({ task: "trackall", session: vipS }).auto === false);
check("trackall: turn ON", post({ task: "trackall", session: vipS, on: true }).auto === true);
let mta = post({ task: "mytracker", session: vipS });
const ar = id => mta.rows.find(r => r.pick === id);
check("trackall ON: every visible CMMG pick is counted (pro + free)", mta.auto === true && ar("a1") && ar("a3") && ar("a1").auto, mta.rows.map(r => r.pick));
check("trackall ON: an Elite-only pick a VIP can't see is not added", !ar("a2"));
check("trackall ON: AUTO row uses CMMG's stored payout", ar("a1").units_pl === 0.91 && ar("a3").units_pl === -1, [ar("a1"), ar("a3")]);
check("trackall ON: board picks are NOT auto-added (Pro Track + Free only)", !mta.rows.some(r => /^h\d|^u1/.test(r.pick)));
check("board pick: a member can track it (Took This Pick on every pick)", post({ task: "track", session: vipS, pick: "u1", odds: 300 }).ok);
check("board pick: shows in My Tracker with its bet", (r => r && /In the money/.test(r.bet))(post({ task: "mytracker", session: vipS }).rows.find(r => r.pick === "u1")));
post({ task: "track", session: vipS, pick: "u1", remove: true });
post({ task: "track", session: vipS, pick: "a1", odds: 150, units: 3 });
mta = post({ task: "mytracker", session: vipS });
check("trackall ON: an edited pick keeps MY numbers, not AUTO", !ar("a1").auto && ar("a1").units === 3 && ar("a1").units_pl === 4.5, ar("a1"));
check("trackall ON: no duplicate row for an edited pick", mta.rows.filter(r => r.pick === "a1").length === 1);
check("trackall: turn OFF -> AUTO rows gone, my own pick stays", (post({ task: "trackall", session: vipS, on: false }).auto === false)
  && (r => !r.rows.some(x => x.auto) && r.rows.length === 1 && r.rows[0].pick === "a1")(post({ task: "mytracker", session: vipS })));
// v1.9 OWNER_IDS (Scott 10/17 "i am owner why am i locked out of live totals")
post({ task: "put", key: "wkey", part: "board_lives", data: { date: "2026-10-17", picks: [{ id: "lv1", need: "elite", sport: "NBA", bet: "Lakers/Suns o228.5", odds: -110 }], history: [] } });
const OWNER = "123456789012345678";
DISCORD.user = { id: OWNER, username: "owner", global_name: "Owner" }; DISCORD.roles = null;
delete PROPS.OWNER_IDS;
L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("v1.9: no OWNER_IDS -> the owner signs in as FREE, exactly as before", L.ok && L.me.access.join() === "free", L.me);
check("v1.9: ... and Live Totals stays locked", post({ task: "board", name: "lives", session: L.session }).picks[0].locked === true);
const oldOwnerS = L.session;                                    // signed in BEFORE OWNER_IDS existed
PROPS.OWNER_IDS = OWNER;
check("v1.9.1: an owner's OLD session (signed before OWNER_IDS) unlocks Live Totals at once - no re-sign-in", post({ task: "board", name: "lives", session: oldOwnerS }).picks[0].locked !== true);
check("v1.9.1: ... and 'me' reports elite for it", post({ task: "me", session: oldOwnerS }).me.access.indexOf("elite") >= 0);
PROPS.OWNER_IDS = " 999999999999999999 ,abc, 12 , " + OWNER + " ";
L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("v1.9: listed owner (not even in the server) -> elite + pro + top5", L.ok && L.me.access.slice().sort().join() === "elite,pro,top5", L.me);
check("v1.9: owner sees the Elite Live Totals pick", (r => r.picks[0].bet === "Lakers/Suns o228.5" && !r.picks[0].locked)(post({ task: "board", name: "lives", session: L.session })));
DISCORD.user = { id: "222222222222222222", username: "fan2", global_name: "Fan2" }; DISCORD.roles = ["1471082166149578936"];
L = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
check("v1.9: anyone else keeps their own roles (VIP = pro only)", L.ok && L.me.access.join() === "pro", L.me);
check("v1.9: ... so Live Totals stays locked for VIP", post({ task: "board", name: "lives", session: L.session }).picks[0].locked === true);
PROPS.OWNER_IDS = "12, abc";
DISCORD.user = { id: "12", username: "short", global_name: "Short" }; DISCORD.roles = null;
check("v1.9: a malformed id in OWNER_IDS grants nothing", post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).me.access.join() === "free");
delete PROPS.OWNER_IDS;
// v1.9 SCOREBOARD (Scott 10/17 "dashboard should be days total and running totals on all our pages we provide picks on")
post({ task: "put", key: "wkey", part: "history", data: { picks: [
  { id: "h1", need: "pro", date: "2026-10-10", result: "WIN", profit: 1 }, { id: "h2", need: "pro", date: "2026-10-11", result: "LOSS", profit: -1.1 },
  { id: "a1", need: "pro", date: "2026-10-13", result: "WIN", profit: 0.91 },                       // today's pick already archived
  { id: "h3", need: "free", date: "2026-10-12", result: "LOSS", profit: -1 } ] } });
post({ task: "put", key: "wkey", part: "board_horses", data: { date: "2026-10-13", picks: [{ id: "hz1", need: "pro", result: "WIN", profit: 2.4, date: "2026-10-13" }, { id: "hz2", need: "pro" }],
  history: [{ id: "hz0", need: "pro", date: "2026-10-09", result: "LOSS" }] } });
delete PROPS.RESULTS_PUBLIC;
let SB = post({ task: "scoreboard" }), sb = k => SB.rows.find(r => r.key === k);
check("scoreboard ANON: Pro Track today shows nothing about locked picks (0 graded, 2 locked, no units)", (t => t.w + t.l + t.p === 0 && t.locked === 2 && t.net === 0 && t.pending === 0)(sb("pro").today) && !JSON.stringify(SB).includes("OVER 220"), sb("pro"));
check("scoreboard ANON: Free Pick today = 0-1, -1u", (t => t.w === 0 && t.l === 1 && t.net === -1)(sb("free").today), sb("free"));
SB = post({ task: "scoreboard", session: vipS });
check("scoreboard VIP: Pro Track today = 1-0 +0.91u; the Elite pick is a locked count, not pending", (t => t.w === 1 && t.net === 0.91 && t.locked === 1 && t.pending === 0)(sb("pro").today), sb("pro"));
check("scoreboard: horses W-L only - units never shown (top-3 at each finish's payout)", (r => r.units === false && r.today.w === 1 && r.today.net === null && r.today.pending === 1)(sb("horses")), sb("horses"));
check("scoreboard: Live Totals carries units and is flagged paper", (r => r.units === true && r.paper === true)(sb("lives")), sb("lives"));
check("scoreboard: switch OFF -> no running totals anywhere", SB.published === false && SB.rows.every(r => r.total === null));
PROPS.RESULTS_PUBLIC = "1"; SB = post({ task: "scoreboard", session: vipS });
check("scoreboard: RESULTS_PUBLIC on but no SCOREBOARD_TOTALS -> still no running totals (each page has its own switch)", SB.rows.every(r => r.total === null) && SB.published === false);
PROPS.SCOREBOARD_TOTALS = "pro, free,horses"; SB = post({ task: "scoreboard", session: vipS });
check("scoreboard: Pro running total 2-1, +0.81u since 10-10 (today's archived pick counted once)", (t => t.w === 2 && t.l === 1 && t.net === 0.81 && t.since === "2026-10-10")(sb("pro").total) && SB.published === true, sb("pro").total);
check("scoreboard: Free running total is its own record (0-2, -2u), never added to Pro", (t => t.w === 0 && t.l === 2 && t.net === -2)(sb("free").total), sb("free").total);
check("scoreboard: a page not listed (lives) keeps no running total", sb("lives").total === null);
check("scoreboard: horses running total counts W-L, units stay off", (t => t.w === 1 && t.l === 1 && t.net === null)(sb("horses").total), sb("horses").total);
delete PROPS.SCOREBOARD_TOTALS;
delete PROPS.RESULTS_PUBLIC;
// v1.10 LIFETIME + per-sport (Scott 10/17 "yes per sport daily and lifetime totals page by page")
post({ task: "put", key: "wkey", part: "records", data: { pages: { pro: { w: 160, l: 110, p: 6, v: 6, net: 11.5, since: "2026-09-01", through: "2026-10-12" },
  free: { w: 28, l: 41, p: 0, v: 0, net: -12.2, since: "2026-07-03", through: "2026-10-12" } }, sports: { NFL: { w: 11, l: 7, p: 0, v: 0, net: 2.26, since: "2026-09-09", through: "2026-10-12" } } } });
check("records task: nothing without RESULTS_PUBLIC", post({ task: "record" }).records === null);
SB = post({ task: "scoreboard", session: vipS });
check("per-sport rows: today's Pro picks split by sport (NFL 1-0 +0.91u for VIP; NBA elite = 1 locked)", (r => r && r.today.w === 1 && r.today.net === 0.91)(SB.sports.find(r => r.key === "sport:NFL")) && (r => r && r.today.locked === 1)(SB.sports.find(r => r.key === "sport:NBA")), SB.sports);
check("per-sport rows: no totals while switches are off", SB.sports.every(r => r.total === null));
PROPS.RESULTS_PUBLIC = "1"; PROPS.SCOREBOARD_TOTALS = "pro";
SB = post({ task: "scoreboard", session: vipS });
check("lifetime: Pro total = lifetime 160-110-6 + today's graded pick after 10-12 (a1 WIN +0.91) = 161-110, +12.41u, since 09-01", (t => t && t.lifetime && t.w === 161 && t.l === 110 && t.net === 12.41 && t.since === "2026-09-01")(sb("pro").total), sb("pro").total);
check("lifetime: Free not listed -> no total", sb("free").total === null);
check("lifetime: sport totals need 'sports' listed", SB.sports.every(r => r.total === null));
check("records task: only the listed pages (pro), no sports", (r => r.pages.pro && !r.pages.free && !Object.keys(r.sports).length)(post({ task: "record" }).records));
PROPS.SCOREBOARD_TOTALS = "pro,sports"; SB = post({ task: "scoreboard", session: vipS });
check("lifetime: NFL sport total = 11-7 +2.26 lifetime + today's NFL WIN = 12-7, +3.17u", (t => t && t.w === 12 && t.l === 7 && t.net === 3.17)((SB.sports.find(r => r.key === "sport:NFL") || {}).total), SB.sports);
PROPS.RESULTS_PUBLIC = "1"; PROPS.SCOREBOARD_TOTALS = "pro";
post({ task: "put", key: "wkey", part: "records", data: { pages: { pro: { w: 160, l: 110, p: 6, v: 6, net: 11.5, since: "2026-09-01", through: "2026-10-12",
  streak: { n: 4, from: "2026-10-10", to: "2026-10-12", net: 3.4, roi: 0.85 } } }, sports: {} } });
SB = post({ task: "scoreboard", session: vipS });
check("streak: lifetime run of 4 + today's graded WIN (a1) = a FIRE STREAK of 5, from 10-10 to 10-13", (s => s && s.n === 5 && s.from === "2026-10-10" && s.to === "2026-10-13" && s.net === 4.31)((sb("pro").total || {}).streak), (sb("pro").total || {}).streak);
delete PROPS.RESULTS_PUBLIC; delete PROPS.SCOREBOARD_TOTALS;
SB = post({ task: "scoreboard", session: vipS });
check("platinum: lifetime 160-110-6 (risk 280u) + today's WIN 0.91 -> n 277, ROI = 12.41 / 281 = 4.42%", (t => t && t.n === 277 && t.roi === 0.0442)((post({ task: "put", key: "wkey", part: "records", data: { pages: { pro: { w: 160, l: 110, p: 6, v: 6, net: 11.5, risk: 280, since: "2026-09-03", through: "2026-10-12" } }, sports: {} } }), PROPS.RESULTS_PUBLIC = "1", PROPS.SCOREBOARD_TOTALS = "pro", post({ task: "scoreboard", session: vipS }).rows.find(r => r.key === "pro").total)), "");
delete PROPS.RESULTS_PUBLIC; delete PROPS.SCOREBOARD_TOTALS; SB = post({ task: "scoreboard", session: vipS });
check("streak: never sent while totals are off", sb("pro").total === null);
PROPS.RESULTS_PUBLIC = "1"; PROPS.SCOREBOARD_TOTALS = "pro";
post({ task: "put", key: "wkey", part: "records", data: { pages: { pro: { w: 160, l: 110, p: 6, v: 6, net: 11.5, since: "2026-09-03", through: "2026-10-13" } }, sports: {} } });
SB = post({ task: "scoreboard", session: vipS });
check("lifetime: a today pick dated the SAME day as through is never added twice (total = lifetime alone)", (t => t && t.w === 160 && t.l === 110 && t.net === 11.5)(sb("pro").total), sb("pro").total);
delete PROPS.RESULTS_PUBLIC; delete PROPS.SCOREBOARD_TOTALS;
// v1.11 CMMG pick pages: a Top 5 pick (need top5) is locked for a free visitor, open for VIP; Elite-only Midnight Madness
post({ task: "put", key: "wkey", part: "board_top5", data: { date: "2026-10-17", picks: [{ id: "t5a", need: "top5", sport: "MLS", bet: "Inter Miami CF ML", odds: -114, units: 1, result: "WIN", profit: 0.88, date: "2026-10-17" }], history: [] } });
post({ task: "put", key: "wkey", part: "board_mm", data: { date: "2026-10-17", picks: [{ id: "mm1", need: "elite", sport: "TENNIS", bet: "Player ML", odds: -140 }], history: [] } });
post({ task: "put", key: "wkey", part: "board_freepick", data: { date: "2026-10-17", picks: [{ id: "fp9", need: "free", sport: "WNBA", bet: "OVER 154.5", result: "LOSS", profit: -1.5, date: "2026-10-17" }], history: [] } });
check("pages: Top 5 locked for a signed-out visitor (no bet)", (p => p.locked && !p.bet)(post({ task: "board", name: "top5" }).picks[0]));
// v1.18 never empty
post({ task: "put", key: "wkey", part: "board_edge", data: { date: "2026-10-18", picks: [], history: [], last: { date: "2026-10-17", record: { w: 1, l: 1, p: 0, units: -0.1 },
  picks: [{ id: "e1", need: "pro", sport: "NBA", bet: "Lakers -3", odds: -110, result: "WIN" }, { id: "e2", need: "free", sport: "NBA", bet: "Over 200", odds: -110, result: "LOSS" }] } } });
const lastAnon = post({ task: "board", name: "edge" });
check("v1.18: an empty board sends its last day", lastAnon.last && lastAnon.last.date === "2026-10-17" && lastAnon.last.picks.length === 2);
check("v1.18: last day is masked like today's (no bet, no result on a locked row)", (p => p.locked && !p.bet && !p.result)(lastAnon.last.picks[0]));
check("v1.18: what the visitor may see, they see, the loss included", lastAnon.last.picks[1].bet === "Over 200" && lastAnon.last.picks[1].result === "LOSS");
check("v1.18: its record only with RESULTS_PUBLIC", PROPS.RESULTS_PUBLIC === "1" ? !!lastAnon.last.record : lastAnon.last.record === null);
check("v1.18: a board with no last day sends null", post({ task: "board", name: "top5" }).last === null);
post({ task: "put", key: "wkey", part: "board_edge", data: { date: "2026-10-18", history: [], picks: [{ id: "edge_2026-10-18_Lakers @ Suns_Lakers -3", need: "pro", sport: "NBA", bet: "Lakers -3", odds: -110 }] } });
const lockedRow = post({ task: "board", name: "edge" }).picks[0];
check("v1.18: a locked row's id gives nothing away", lockedRow.locked && !/Lakers|Suns/.test(JSON.stringify(lockedRow)));
check("v1.18: and it is stable", post({ task: "board", name: "edge" }).picks[0].id === lockedRow.id);
check("v1.18: a member still gets the real id", post({ task: "board", name: "edge", session: proS }).picks[0].id === "edge_2026-10-18_Lakers @ Suns_Lakers -3");
check("pages: Top 5 open for VIP (pro sees top5)", post({ task: "board", name: "top5", session: vipS }).picks[0].bet === "Inter Miami CF ML");
check("pages: Midnight Madness stays locked for VIP (elite only)", post({ task: "board", name: "mm", session: vipS }).picks[0].locked === true);
SB = post({ task: "scoreboard", session: vipS });
post({ task: "put", key: "wkey", part: "board_ice", data: { date: "2026-10-17", picks: [], history: [], review: { since: "2026-10-07" } } });
check("pages: a benched page carries MasterHub's under-review flag to the site", (j => j.review && j.review.since === "2026-10-07" && !j.picks.length)(post({ task: "board", name: "ice" })));
check("pages: a page that isn't benched has no review flag", post({ task: "board", name: "top5" }).review === null);
check("pages: scoreboard lists Top 5 with units (1-0 +0.88u) and never a second Free row", (r => r && r.units && r.today.w === 1 && r.today.net === 0.88)(sb("top5")) && !sb("freepick") && SB.rows.filter(r => r.key === "free").length === 1, SB.rows.map(r => r.key));
// v1.9 tracker snapshot (Scott 10/17 "pretty sure my tracker is off on its data"): a tracked pick keeps its result after
// the feed's ~45-day history no longer carries it
DISCORD.user = { id: "777777777777777777", username: "snap" }; DISCORD.roles = ["1471082166149578936"];
const snS = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
check("snapshot: track a graded history pick", post({ task: "track", session: snS, pick: "h2", odds: -110, units: 1 }).ok);
let snR = post({ task: "mytracker", session: snS }).rows.find(r => r.pick === "h2");
check("snapshot: graded LOSS while the feed has it", snR.result === "LOSS" && snR.units_pl === -1, snR);
post({ task: "put", key: "wkey", part: "history", data: { picks: [{ id: "h1", need: "pro", date: "2026-10-10", result: "WIN", profit: 1 }] } });   // h2 aged out
snR = post({ task: "mytracker", session: snS }).rows.find(r => r.pick === "h2");
check("snapshot: after h2 leaves the feed it is STILL a LOSS (not PENDING), date kept", snR.result === "LOSS" && snR.units_pl === -1 && snR.date === "2026-10-11", snR);
post({ task: "put", key: "wkey", part: "history", data: { picks: [{ id: "h1", need: "pro", date: "2026-10-10", result: "WIN", profit: 1 },
  { id: "h2", need: "pro", date: "2026-10-11", result: "WIN", profit: 0.91 }] } });                                                                   // a grade correction
snR = post({ task: "mytracker", session: snS }).rows.find(r => r.pick === "h2");
check("snapshot: a corrected grade in the feed wins over the old snapshot (LOSS -> WIN)", snR.result === "WIN" && snR.units_pl === 0.91, snR);
// v1.9 withGrades: today's pick arrives ungraded while history already has its grade (the 10/17 Free Pick)
post({ task: "put", key: "wkey", part: "today", data: { date: "2026-10-17", picks: [{ id: "fp1", need: "free", sport: "WNBA", bet: "OVER 154.5", odds: -110, units: 1, date: "2026-10-17" }] } });
post({ task: "put", key: "wkey", part: "history", data: { picks: [{ id: "h1", need: "pro", date: "2026-10-10", result: "WIN", profit: 1 },
  { id: "h2", need: "pro", date: "2026-10-11", result: "WIN", profit: 0.91 }, { id: "fp1", need: "free", date: "2026-10-17", result: "LOSS", profit: -1 }] } });
check("withGrades: today's ungraded Free Pick shows its history grade (LOSS) on the picks feed", (p => p.result === "LOSS" && p.profit === -1)(post({ task: "picks" }).picks[0]));
check("withGrades: ... and the scoreboard counts it (0-1, not pending)", (t => t.l === 1 && t.pending === 0)(post({ task: "scoreboard" }).rows.find(r => r.key === "free").today));
globalThis.LOCK_BUSY = true;
check("snapshot: a busy lock never fails the tracker read", post({ task: "mytracker", session: snS }).ok === true);
globalThis.LOCK_BUSY = false;
post({ task: "trackall", session: snS, on: true });
check("auto_since = the feed's oldest graded day", post({ task: "mytracker", session: snS }).auto_since === "2026-10-10");
// v1.15 MasterHub records (Scott 10/18): part "hub" + task "hubrecords" - owner only unless widened
{
  const hubData = { through: "2026-10-18", pages: [{ key: "PRO_TRACK", label: "Pro Track", periods: { all: { wins: 739, losses: 532, pushes: 16, profit: 19.49, record: "739-532-16P" } } }], sports: [] };
  check("hub: wrong write key refused", post({ task: "put", key: "nope", part: "hub", data: hubData }).error === "not allowed");
  check("hub: PUT stored", post({ task: "put", key: "wkey", part: "hub", data: hubData }).ok && !!PROPS["F_hub#n"]);
  check("hub: too big refused", /too big/.test(post({ task: "put", key: "wkey", part: "hub", data: { x: "y".repeat(50000) } }).error));
  check("hub: signed out refused", post({ task: "hubrecords" }).ok === false);
  check("hub: VIP member gets no records (owner only)", (r => r.ok && r.hub === null)(post({ task: "hubrecords", session: proS })));
  check("hub: Elite member gets no records either", post({ task: "hubrecords", session: eliteS }).hub === null);
  check("hub: the owner's account gets nothing while not in OWNER_IDS", post({ task: "hubrecords", session: oldOwnerS }).hub === null);
  PROPS.OWNER_IDS = OWNER;
  const r = post({ task: "hubrecords", session: oldOwnerS });
  check("hub: owner gets MasterHub's records exactly as sent", r.ok && JSON.stringify(r.hub) === JSON.stringify(hubData) && !!r.at, r);
  check("hub: the oversized PUT did not replace the good copy", r.hub && r.hub.pages[0].periods.all.record === "739-532-16P");
  delete PROPS.OWNER_IDS;
  check("hub: owner removed -> nothing", post({ task: "hubrecords", session: oldOwnerS }).hub === null);
  PROPS.HUB_RECORDS_FOR = "all";
  check("hub: HUB_RECORDS_FOR=all -> every signed-in member", post({ task: "hubrecords", session: freeS }).hub.through === "2026-10-18");
  delete PROPS.HUB_RECORDS_FOR;
  PROPS.ROLE_MAP = JSON.stringify({ "1471082166149578936": ["pro", "hub"] });
  DISCORD.roles = ["1471082166149578936"]; DISCORD.user = { id: "556", username: "coowner" };
  const coS = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
  check("hub: a role mapped to 'hub' in ROLE_MAP sees it", post({ task: "hubrecords", session: coS }).hub !== null);
  delete PROPS.ROLE_MAP;
  check("hub: unknown part still refused", post({ task: "put", key: "wkey", part: "hubx", data: {} }).error === "unknown part");
}
// v1.20 KALSHI PAPER RUN (Scott 11/10 "Just me" "for now"): part "kalshi" + task "kalshi" - owner only unless widened
{
  const kd = { v: 1, day: "2026-11-10", record: { all: { w: 1, l: 0 } }, rows: [{ t: "2026-11-10T20:23", game: "Bucks @ Knicks", side: "UNDER", line: 213.5 }] };
  check("kalshi: wrong write key refused", post({ task: "put", key: "nope", part: "kalshi", data: kd }).error === "not allowed");
  check("kalshi: PUT stored", post({ task: "put", key: "wkey", part: "kalshi", data: kd }).ok && !!PROPS["F_kalshi#n"]);
  check("kalshi: too big refused (24 KB cap)", /too big/.test(post({ task: "put", key: "wkey", part: "kalshi", data: { x: "y".repeat(26000) } }).error));
  check("kalshi: signed out refused", post({ task: "kalshi" }).ok === false);
  // v1.21 (Scott 11/11 "All CMMG members" -> "free as well"): anyone signed in READS it; the owner flag says who is Scott
  const same = x => x.ok && x.denied === false && JSON.stringify(x.kalshi) === JSON.stringify(kd) && !!x.at;
  check("kalshi: a FREE member (not even in the server) reads it", same(post({ task: "kalshi", session: freeS })));
  check("kalshi: a VIP member reads it", same(post({ task: "kalshi", session: proS })));
  check("kalshi: an Elite member reads it", same(post({ task: "kalshi", session: eliteS })));
  check("kalshi: a member is not the owner", post({ task: "kalshi", session: proS }).owner === false);
  check("kalshi: the owner's account is not 'owner' while not in OWNER_IDS", post({ task: "kalshi", session: oldOwnerS }).owner === false);
  PROPS.OWNER_IDS = OWNER;
  const r = post({ task: "kalshi", session: oldOwnerS });
  check("kalshi: owner gets the paper run exactly as sent", same(r), r);
  check("kalshi: owner flagged as owner", r.owner === true);
  check("kalshi: the oversized PUT did not replace the good copy", r.kalshi && r.kalshi.rows[0].line === 213.5);
  delete PROPS.OWNER_IDS;
  check("kalshi: a member cannot write it (no write key)", post({ task: "put", part: "kalshi", data: { x: 1 }, session: proS }).error === "not allowed");
  check("kalshi: a member's session is not a write key", post({ task: "put", key: proS, part: "kalshi", data: { x: 1 } }).error === "not allowed");
  check("kalshi: after the members' tries the copy is unchanged", same(post({ task: "kalshi", session: freeS })));
  const sbk = post({ task: "scoreboard", session: proS });
  check("kalshi: never on the scoreboard", !JSON.stringify(sbk).includes("kalshi"), sbk);
  check("kalshi: not a board", post({ task: "board", name: "kalshi", session: proS }).error === "unknown board");
}
// v1.22 BETTER NUMBERS (Scott 11/11 "build the better number finder" -> "should show on the web app liek all other info")
{
  const nd = { v: 1, at: "2026-11-11T22:00:00", live: [{ lg: "NBA", game: "Orlando Magic @ Utah Jazz", book: "espnbet", side: "UNDER", line: 228.5, odds: -120, fair: 223.9, pts: 4.6, ev: 0.26 }], rec: { w: 0, l: 0 } };
  check("numbers: wrong write key refused", post({ task: "put", key: "nope", part: "numbers", data: nd }).error === "not allowed");
  check("numbers: PUT stored", post({ task: "put", key: "wkey", part: "numbers", data: nd }).ok === true);
  check("numbers: too big refused (12 KB cap)", /too big/.test(post({ task: "put", key: "wkey", part: "numbers", data: { x: "y".repeat(13000) } }).error));
  check("numbers: signed out refused", post({ task: "numbers" }).ok === false);
  const nr = post({ task: "numbers", session: freeS });
  check("numbers: a FREE member reads it exactly as sent", nr.ok && JSON.stringify(nr.numbers) === JSON.stringify(nd) && !!nr.at, nr);
  check("numbers: a member is not the owner", nr.owner === false);
  check("numbers: a member's session is not a write key", post({ task: "put", key: proS, part: "numbers", data: { x: 1 } }).error === "not allowed");
  check("numbers: never on the scoreboard", !JSON.stringify(post({ task: "scoreboard", session: proS })).includes("espnbet"));
  check("numbers: not a board", post({ task: "board", name: "numbers", session: proS }).error === "unknown board");
}
// v1.16 MEMBERS (Scott 10/18 "how would me track each individules bets they mark" -> "both")
{
  post({ task: "put", key: "wkey", part: "history", data: { picks: [
    { id: "m1", need: "pro", sport: "NBA", game: "LAL @ BOS", bet: "OVER 221.5", date: "2026-10-18", result: "WIN", odds: -110, profit: 0.91 },
    { id: "m2", need: "pro", sport: "NFL", game: "BUF @ LAR", bet: "BUF ML", date: "2026-10-18", result: "LOSS", odds: -120, profit: -1 },
    { id: "m3", need: "pro", sport: "NBA", game: "NY @ MIA", bet: "NY -3.5", date: "2026-10-18", odds: -110 } ] } });
  const login = (id, name) => { DISCORD.user = { id, username: name, global_name: name }; DISCORD.roles = ["1471082166149578936"];
    return post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session; };
  const a = login("900000000000000001", "Alpha"), b = login("900000000000000002", "Bravo");
  post({ task: "track", session: a, pick: "m1", odds: -105, units: 2 }); post({ task: "track", session: a, pick: "m2", odds: -120, units: 1 });
  post({ task: "track", session: b, pick: "m1", odds: 100, units: 1 }); post({ task: "track", session: b, pick: "m3" });
  delete PROPS.MEMBERS_ON; PROPS.OWNER_IDS = OWNER;
  check("members: OFF -> owner gets null", (r => r.ok && r.members === null)(post({ task: "members", session: oldOwnerS })));
  check("members: OFF -> share refused", post({ task: "share", session: a, on: true }).ok === false);
  check("members: OFF -> tracker says not shareable", post({ task: "mytracker", session: a }).shareable === false);
  PROPS.MEMBERS_ON = "1";
  check("members: signed out refused", post({ task: "members" }).ok === false);
  check("members: a member (not owner) gets null", post({ task: "members", session: a }).members === null);
  let M = post({ task: "members", session: oldOwnerS }).members;
  const pk = id => M.picks.find(x => x.pick === id);
  check("members: m1 taken by 2 members - the most-taken, listed first", pk("m1") && pk("m1").n === 2 && M.picks[0].pick === "m1", M.picks.slice(0, 3));
  check("members: list capped at 100, distinct counts every marked pick", M.picks.length <= 100 && M.distinct >= M.picks.length && M.distinct >= 3, [M.picks.length, M.distinct]);
  const marks0 = M.marks;
  check("members: most-taken first", M.picks[0].n >= M.picks[M.picks.length - 1].n);
  check("members: anonymous part carries no names or ids", !JSON.stringify({ p: M.picks, c: M.combined, s: M.sports }).match(/Alpha|Bravo|90000000000000000/));
  check("members: nobody shared yet -> no sharers", M.shared === 0 && M.sharers.length === 0);
  check("members: tracker shows the share box", post({ task: "mytracker", session: a }).shareable === true && post({ task: "mytracker", session: a }).shared === false);
  check("members: Alpha shares", post({ task: "share", session: a, on: true }).shared === true);
  M = post({ task: "members", session: oldOwnerS }).members;
  const al = M.sharers.find(x => x.name === "Alpha");
  check("members: only the sharer is named (Alpha yes, Bravo no)", !!al && !M.sharers.some(x => x.name === "Bravo") && M.shared === 1, M.sharers);
  check("members: Alpha's record at Alpha's own odds: m1 WIN 2u @ -105 = +1.90, m2 LOSS -1 -> 1-1, +0.90", al.record.w === 1 && al.record.l === 1 && al.record.net === 0.9, al.record);
  check("members: Alpha's rows carry bet + result", al.rows.length === 2 && al.rows.some(r => r.bet === "OVER 221.5" && r.result === "WIN"));
  check("members: Bravo's ungraded m3 counts as pending in the combined tally", M.combined.pending >= 1);
  check("members: by sport has NBA + NFL", ["NBA", "NFL"].every(s => M.sports.some(x => x.sport === s)));
  check("members: Alpha un-shares", post({ task: "share", session: a, on: false }).shared === false && post({ task: "members", session: oldOwnerS }).members.shared === 0);
  post({ task: "share", session: b, on: true });
  check("members: forget deletes Bravo's share record too", post({ task: "forget", session: b }).ok && !PROPS["S_900000000000000002"]);
  const before = M.tracking, mF = post({ task: "members", session: oldOwnerS }).members;
  check("members: after forget Bravo no longer counts as tracking", mF.tracking === before - 1, [before, mF.tracking]);
  check("members: under MEMBERS_MIN (5) tracking -> anonymous totals held back (no picks, no sports, 0 marks)",
        mF.tracking < 5 && mF.enough === false && mF.picks.length === 0 && mF.sports.length === 0 && mF.marks === 0 && mF.combined.w === 0, mF);
  post({ task: "share", session: a, on: true });
  check("members: ... but a member who opted in still shows under Sharing", post({ task: "members", session: oldOwnerS }).members.sharers.some(x => x.name === "Alpha"));
  const c = login("900000000000000003", "Charlie"); post({ task: "track", session: c, pick: "m1" });
  const m5 = post({ task: "members", session: oldOwnerS }).members;
  check("members: back at 5 tracking -> totals return (m1 taken by Alpha + Charlie)", m5.enough === true && m5.picks.find(x => x.pick === "m1").n === 2, m5.tracking);
  check("members: marks0 sanity (totals were shown at 5+ earlier)", marks0 > 0);
  delete PROPS.MEMBERS_ON; delete PROPS.OWNER_IDS;
}
// v1.17 (Scott 10/18 "void 1"): a Free Pick that is also a Pro Track pick counts once under "I play every CMMG pick"
{
  post({ task: "put", key: "wkey", part: "today", data: { date: "2026-10-12", picks: [] } });
  post({ task: "put", key: "wkey", part: "history", data: { picks: [
    { id: "pt_bills", need: "pro", sport: "NFL", game: "Buffalo Bills @ Los Angeles Rams", bet: "OVER 54.5", date: "2026-10-12", result: "WIN", odds: -115, units: 1, profit: 0.87 },
    { id: "fr_bills", need: "free", sport: "NFL", game: "Los Angeles Rams vs. Buffalo Bills", bet: "Over 54.5", date: "2026-10-11", result: "WIN", odds: -115, units: 1, profit: 0.87 },
    { id: "fr_other", need: "free", sport: "NBA", game: "LAL @ BOS", bet: "UNDER 221.5", date: "2026-10-13", result: "LOSS", odds: -110, units: 1, profit: -1 },
    { id: "pt_nyy1", need: "pro", sport: "MLB", game: "New York Yankees @ Boston Red Sox", bet: "Yankees ML", date: "2026-10-01", result: "WIN", odds: -120, units: 1, profit: 0.83 },
    { id: "fr_nyy3", need: "free", sport: "MLB", game: "Boston Red Sox vs New York Yankees", bet: "Yankees ML", date: "2026-10-03", result: "LOSS", odds: -125, units: 1, profit: -1 } ] } });
  DISCORD.user = { id: "900000000000000009", username: "auto9", global_name: "Auto9" }; DISCORD.roles = ["1471082166149578936"];
  const z = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
  post({ task: "trackall", session: z, on: true });
  const rows = post({ task: "mytracker", session: z }).rows, has = id => rows.some(r => r.pick === id);
  check("v1.17: the Pro Track copy is counted", has("pt_bills"));
  check("v1.17: the Free Pick copy of the SAME wager (other team order, other case) is not added again", !has("fr_bills"), rows.map(r => r.pick));
  check("v1.17: a Free Pick that is its own wager still counts", has("fr_other"));
  check("v1.17: same matchup + bet 2 days apart = two different bets, both counted", has("pt_nyy1") && has("fr_nyy3"));
  check("v1.17: the member can still track the Free copy by hand", post({ task: "track", session: z, pick: "fr_bills" }).ok && post({ task: "mytracker", session: z }).rows.some(r => r.pick === "fr_bills" && !r.auto));
  check("v1.17: ... and then the auto Pro copy of that same wager is not added on top (one wager, one row)",
        (r => r.some(x => x.pick === "fr_bills" && !x.auto) && !r.some(x => x.pick === "pt_bills"))(post({ task: "mytracker", session: z }).rows));
  DISCORD.user = { id: "900000000000000010", username: "free10", global_name: "Free10" }; DISCORD.roles = null;   // FREE member
  const fz = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
  post({ task: "trackall", session: fz, on: true });
  const frows = post({ task: "mytracker", session: fz }).rows, fhas = id => frows.some(r => r.pick === id);
  check("v1.17: a FREE member (no Pro copy) keeps the Free Pick - nothing is lost", fhas("fr_bills") && !fhas("pt_bills"), frows.map(r => r.pick));
}
// v1.19 FREE WITH SIGN-IN (Scott 11/08)
{
  const put19 = picks => post({ task: "put", key: "wkey", part: "board_lives", data: { date: "2026-11-08", picks, history: [] } });
  put19([{ id: "sf1", need: "elite", signed_in: true, sport: "NCAAB", game: "A @ B", bet: "UNDER 156.5", odds: -102 },
         { id: "el1", need: "elite", sport: "NBA", game: "C @ D", bet: "OVER 220.5", odds: -110 }]);
  const of19 = (j, sport) => j.picks.find(p => p.sport === sport);
  const out1 = post({ task: "board", name: "lives" });
  check("v1.19: signed out, the free-with-sign-in play is locked with no pick in it", (p => p.locked && !p.bet && !p.game && !p.odds)(of19(out1, "NCAAB")));
  check("v1.19: signed out, the row says sign-in opens it", of19(out1, "NCAAB").signin === true);
  check("v1.19: an unmarked Elite row does not say that", of19(out1, "NBA").signin === false);
  check("v1.19: the locked row's id does not give the play away", of19(out1, "NCAAB").id !== "sf1");
  DISCORD.user = { id: "900000000000000011", username: "free11", global_name: "Free11" }; DISCORD.roles = null;
  const fr = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED });
  check("v1.19: a free member signs in as free", fr.ok && fr.me.access.join() === "free", fr.me);
  const in1 = post({ task: "board", name: "lives", session: fr.session });
  check("v1.19: signed in on no plan, the play opens", of19(in1, "NCAAB").bet === "UNDER 156.5" && !of19(in1, "NCAAB").locked);
  check("v1.19: ... and an unmarked Elite row stays locked", of19(in1, "NBA").locked === true && !of19(in1, "NBA").bet);
  check("v1.19: a free member can track the open play", post({ task: "track", session: fr.session, pick: "sf1" }).ok === true);
  check("v1.19: ... and not the locked one", post({ task: "track", session: fr.session, pick: "el1" }).ok === false);
  const mt19 = post({ task: "mytracker", session: fr.session }).rows.find(x => x.pick === "sf1");
  check("v1.19: My Tracker shows the open play", !!mt19, mt19);
  put19([{ id: "sf1", need: "elite", sport: "NCAAB", game: "A @ B", bet: "UNDER 156.5", odds: -102 }]);
  check("v1.19: taking the mark off puts it back behind Elite", of19(post({ task: "board", name: "lives", session: fr.session }), "NCAAB").locked === true);
  put19([{ id: "sf1", need: "elite", signed_in: "true", sport: "NCAAB", bet: "UNDER 1" }]);
  check("v1.19: only a real true counts", of19(post({ task: "board", name: "lives", session: fr.session }), "NCAAB").locked === true);
  put19([{ id: "tp1", need: "pro", sport: "NBA", bet: "OVER 1" }]);
  check("v1.19: a plain Pro row is unchanged for a free member", post({ task: "board", name: "lives", session: fr.session }).picks[0].locked === true);
  put19([{ id: "al9", need: "elite", signed_in: true, sport: "NBA", bet: "OVER 2", odds: -110, units: 1, result: "WIN", profit: 0.91, date: "2026-11-08" },
         { id: "lk9", need: "elite", signed_in: true, no_record: true, kind: "lock", sport: "NCAAB", bet: "UNDER 3", odds: -102, units: 3, result: "LOSS", date: "2026-11-08" }]);
  const sb19 = post({ task: "scoreboard", session: fr.session }), row19 = (sb19.rows || sb19.pages || []).find(r => r.key === "lives");
  check("v1.19: a lock is not counted in the Live Totals row", !!row19 && row19.today.w === 1 && row19.today.l === 0, row19);
  check("v1.19: ... and does not blank its units", row19 && row19.today.net === 0.91, row19 && row19.today);
  check("v1.19: a lock cannot be tracked, even by a direct call", post({ task: "track", session: fr.session, pick: "lk9" }).ok === false);
  check("v1.19: ... but it still shows on the board", post({ task: "board", name: "lives", session: fr.session }).picks.some(p => p.id === "lk9" && p.bet === "UNDER 3"));
}
// v1.23 MY GAMES (Scott 11/17 "my games ... should aways be all pages auto lives and hero lives that got to all bets for
// others it will be the ones they say they be")
{
  const OWN = "123456789012345678";
  PROPS.OWNER_IDS = OWN;
  DISCORD.user = { id: OWN, username: "owner", global_name: "Owner" }; DISCORD.roles = null;
  const ownS = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
  DISCORD.user = { id: "555555555555555555", username: "vip23" }; DISCORD.roles = ["1471082166149578936"];
  const vip23 = post({ task: "login", code: "abcdefghijk", verifier: V, redirect: RED }).session;
  check("v1.23: signed out -> asked to sign in", post({ task: "mygames" }).ok === false);
  const noPart = post({ task: "mygames", session: ownS });
  check("v1.23: no allbets part yet -> the owner gets mytracker's answer", noPart.ok && !noPart.owner_allbets
    && JSON.stringify(noPart) === JSON.stringify(post({ task: "mytracker", session: ownS })), noPart);
  check("v1.23: wrong write key cannot put allbets", post({ task: "put", key: "nope", part: "allbets", data: {} }).error === "not allowed");
  const ab = { day: "2026-11-17", trimmed: 0, rows: [
    { id: "AL1", sport: "NBA", game: "DET @ SAS", bet: "UNDER 231.5", odds: -110, units: 3, book: "DK", result: "WIN", units_pl: 2.73, time: "2026-11-18T01:10:00Z", tier: "", page: "Auto Lives" },
    { id: "lk9", sport: "NCAAB", game: "ILL @ DUKE", bet: "UNDER 151.5", odds: -105, units: 3, book: "", result: "PENDING", units_pl: null, time: "", tier: "", page: "NCAAB Lives" }] };
  check("v1.23: feed puts the allbets part", post({ task: "put", key: "wkey", part: "allbets", data: ab }).ok === true);
  check("v1.23: an allbets part over 32,000 bytes is refused", /too big/.test(post({ task: "put", key: "wkey", part: "allbets", data: { day: "x", rows: [{ bet: "x".repeat(33000) }] } }).error || ""));
  const mg = post({ task: "mygames", session: ownS });
  check("v1.23: owner -> owner_allbets with today's All Bets rows", mg.ok && mg.owner_allbets === true && mg.day === "2026-11-17" && mg.rows.length === 2, mg);
  const r0 = mg.rows[0];
  check("v1.23: ... a row in My Games' shape, stored result + profit, its page", r0.pick === "AB_AL1" && r0.bet === "UNDER 231.5" && r0.myOdds === -110
    && r0.units === 3 && r0.myBook === "DK" && r0.result === "WIN" && r0.units_pl === 2.73 && r0.page === "Auto Lives" && r0.date === "2026-11-17", r0);
  check("v1.23: ... an open row stays PENDING with no profit", mg.rows[1].result === "PENDING" && mg.rows[1].units_pl === null, mg.rows[1]);
  const vg = post({ task: "mygames", session: vip23 });
  check("v1.23: a member never sees the owner's All Bets - gets exactly mytracker", vg.ok && !vg.owner_allbets
    && !(vg.rows || []).some(r => /^AB_/.test(r.pick)) && JSON.stringify(vg) === JSON.stringify(post({ task: "mytracker", session: vip23 })), vg);
  check("v1.23: mytracker itself is unchanged for the owner (no All Bets rows)", !(post({ task: "mytracker", session: ownS }).rows || []).some(r => /^AB_/.test(r.pick)));
  // v1.23 receipts + owner preview (Scott 11/17 "Receipts + calendar")
  const savedPub = PROPS.RESULTS_PUBLIC;
  post({ task: "put", key: "wkey", part: "history", data: { picks: [
    { id: "rc1", need: "pro", date: "2026-11-17", time: "2026-11-18T00:00:00Z", sport: "NCAAF", game: "A @ B", bet: "OVER 49.5", odds: -110, units: 1, result: "WIN", profit: 0.91, lead: 1095, lag: 188 },
    { id: "rc2", need: "free", date: "2026-11-17", sport: "NBA", bet: "X ML", odds: -120, result: "LOSS", profit: -1, lead: "1h", lag: null }] } });
  delete PROPS.RESULTS_PUBLIC;
  PROPS.OWNER_IDS = OWN;
  check("v1.23: results OFF -> signed out still unpublished", post({ task: "results" }).published === false);
  check("v1.23: results OFF -> a member still unpublished", post({ task: "results", session: vip23 }).published === false);
  const pv = post({ task: "results", session: ownS });
  check("v1.23: results OFF -> the owner gets a PREVIEW", pv.published === true && pv.preview === true && pv.picks.length === 2, pv);
  const rc1 = pv.picks.find(p => p.id === "rc1"), rc2 = pv.picks.find(p => p.id === "rc2");
  check("v1.23: receipt minutes pass through (lead 1095, lag 188)", rc1.lead === 1095 && rc1.lag === 188, rc1);
  check("v1.23: a non-number lead / lag goes out as null", rc2.lead === null && rc2.lag === null, rc2);
  PROPS.RESULTS_PUBLIC = "1";
  const pubR = post({ task: "results" });
  check("v1.23: results ON -> everyone, preview false, receipts included", pubR.published && pubR.preview === false && pubR.picks.find(p => p.id === "rc1").lead === 1095, pubR);
  if (savedPub === undefined) delete PROPS.RESULTS_PUBLIC; else PROPS.RESULTS_PUBLIC = savedPub;
  delete PROPS.OWNER_IDS;
  const after = post({ task: "mygames", session: ownS });
  check("v1.23: owner removed from OWNER_IDS -> no All Bets rows any more", after.ok && !after.owner_allbets, after);
  check("v1.23: ... and no Results preview", post({ task: "results", session: ownS }).published === (PROPS.RESULTS_PUBLIC === "1"));
}
console.log(`\n${ok} passed, ${bad} failed`);
