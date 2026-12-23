/* SAVE AS: cmmgbar.js · LOCATION: C:/MarvelApps/cmmgsite/js/cmmgbar.js
 * THE MARVEL BAR IN THE CMMG APP (Scott 12/13: "it gave me hints i like that all our aps should do that"). One line on top of every member page,
 * "What would you like to do?": type or say a few letters and hints show - a board, a sport, your followed teams, a tool - and a team or a
 * player can be looked up. js/shell.js loads it last, with js/marvelbar.js (the box itself, the same file as in Scott Hub).
 * It reads the menu and what is saved in this browser (followed teams). It shows no picks, asks the relay for nothing, sends nothing and keeps
 * no words. In the Google Play app (SHELL.STORE) nothing about plans or prices is in it. */
(function () {
  "use strict";
  if (!window.MarvelBar || typeof SHELL === "undefined" || typeof CMMG === "undefined") return;
  const go = href => () => location.assign(href), q = encodeURIComponent;
  const ic = n => (typeof ICON !== "undefined" ? ICON.ui(n) : ""), sp = n => (typeof ICON !== "undefined" ? ICON.sport(n) : ""), tier = n => (typeof ICON !== "undefined" ? ICON.tier(n) : "");
  // [id, drawing, title, other words for it, address]
  const PAGES = () => [
    ["picks", ic("target"), "Pro Track", "picks, todays picks, best bets, plays, todays card, fire 10", "/app/"],
    ["top5", sp("TOP5"), "Top 5", "five best, daily top 5", "/app/board/?b=top5"],
    ["flives", sp("NFL"), "Football Lives", "live football, live bets, nfl live, college football live", "/app/lives/?g=football"],
    ["blives", sp("NBA"), "BBall Lives", "live basketball, basketball lives, live bets, nba live, ncaab live", "/app/lives/"],
    ["dashboard", ic("home"), "Dashboard", "home, main page, start", "/app/dashboard/"],
    ["scores", ic("clock"), "Live Scores", "scores, score, who is winning, games today", "/app/scores/"],
    ["game", ic("stadium"), "My Game Center", "game center, momentum, play by play", "/app/game/"],
    ["mygames", ic("target"), "My Games", "games i watch, watching, starred games", "/app/mygames/"],
    ["tracker", ic("chart"), "My Tracker", "my bets, my record, my units, bankroll, track a bet", "/app/tracker/"],
    ["results", ic("shield"), "Verified Results", "results, record, history, win rate, units, graded", "/app/results/"],
    ["weekly", ic("chart"), "Weekly Report", "this week, last week, report", "/app/weekly/"],
    ["teams", ic("star"), "Schedules & My Teams", "schedule, when do they play, upcoming games, my teams, follow a team", "/app/schedule/"],
    ["standings", ic("chart"), "Standings", "league table, division, conference", "/app/standings/"],
    ["alerts", ic("bell"), "Alerts", "notifications, bell, new picks", "/app/alerts/"],
    ["community", ic("chat"), "Discord Community", "discord, chat, talk", "/app/community/"],
    ["tools", ic("calc"), "Strategy & Tools", "calculator, parlay calculator, odds converter, kelly, hedge", "/app/tools/"],
    ["learn", ic("star"), "Learn & Improve", "how to bet, guide, lessons, what is a unit", "/app/learn/"],
    ["ask", ic("chat"), "Ask CMMG", "question, help, how do i", "/app/ask/"],
    ["account", ic("gear"), "Settings & Membership", "account, settings, sign out, my plan, background, install", "/app/account/"],
    ["tennis", sp("TENNIS"), "Tennis", "tennis picks, tennis board", "/app/tennis/"], ["ufc", sp("UFC"), "UFC", "fights, mma", "/app/ufc/"], ["golf", sp("GOLF"), "Golf", "pga, golf picks", "/app/golf/"],
    ["horses", sp("HORSES"), "Horses", "horse racing, races, track", "/app/horses/"], ["f1", sp("F1"), "F1", "formula 1, grand prix", "/app/f1/"], ["nascar", sp("NASCAR"), "NASCAR", "stock cars, cup race", "/app/nascar/"],
    ["dk", sp("DK"), "DK", "draftkings, dfs lineups", "/app/board/?b=dk"], ["pp", sp("PRIZEPICKS"), "PrizePicks", "props, prize picks, player props", "/app/board/?b=prizepicks"],
    ["mm", sp("TENNIS"), "Midnight Madness", "late night, overnight", "/app/board/?b=mm"], ["prime4", sp("PRIME4"), "Prime 4+", "prime four, pool", "/app/board/?b=prime4"], ["parlay", sp("PARLAY"), "Parlay", "parlays", "/app/board/?b=parlay"],
    ["free", sp("FREE"), "Free Pick", "free picks, free play", "/app/board/?b=freepick"], ["edge", tier("EDGE"), "EDGE board", "edge picks", "/app/board/?b=edge"], ["ice", tier("ICE"), "ICE board", "ice picks", "/app/board/?b=ice"],
    ["kbo", sp("KBO"), "KBO", "korean baseball", "/app/board/?b=kbo"], ["npb", sp("NPB"), "NPB", "japanese baseball", "/app/board/?b=npb"],
  ].concat([["NFL", "pro football"], ["NCAAF", "college football"], ["NBA", "pro basketball"], ["NCAAB", "college basketball"], ["NHL", "hockey"], ["MLB", "baseball"], ["WNBA", "womens basketball"], ["MLS", "soccer"]]
    .map(([k, y]) => ["sport" + k, sp(k), k, y + ", " + k.toLowerCase() + " picks, " + k.toLowerCase() + " page", "/app/sport/?l=" + k]));
  function pages() {
    const store = typeof SHELL !== "undefined" && SHELL.STORE;   // 12/22 Play (Scott: "Yes, hide them in Play"): no DK / PrizePicks boards in the Play app
    const L = PAGES().filter(([id]) => !(store && (id === "dk" || id === "pp"))).map(([id, svg, t, y, href]) => ({ id, svg, t, y, run: go(href) }));
    let see = null; try { see = sessionStorage.getItem("cmmg.kalshi.see"); } catch (e) { /* private mode */ }
    if (see === "1" && CMMG.session() && !(typeof SHELL !== "undefined" && SHELL.STORE)) L.push({ id: "kalshi", svg: ic("chart"), t: "Kalshi Paper Run", y: "kalshi, polymarket, paper", run: go("/app/kalshi/") }, { id: "numbers", svg: ic("chart"), t: "Better Numbers", y: "better line, fair line", run: go("/app/numbers/") });
    if (CMMG.session()) L.push({ id: "out", svg: ic("shield"), t: "Sign out", y: "log out, logout", w: -10, run: () => { CMMG.signOut(); location.reload(); } });
    else L.push({ id: "in", svg: ic("shield"), t: "Sign in with Discord", y: "log in, login, sign in, member", run: () => CMMG.signIn() });
    L.push({ id: "feed", svg: ic("chat"), t: "Live feed", y: "live panel, todays card in order", run: () => { const b = document.querySelector('[data-drawer="right"]'); if (b) b.click(); } });
    return L;
  }
  function teams() {                                           // the teams and players starred in this browser (Schedules, a team's page)
    let f = {}; try { f = JSON.parse(localStorage.getItem("cmmg.favs") || "{}") || {}; } catch (e) { /* private mode */ }
    return Object.entries(f).map(([k, v]) => { const m = k.match(/^(P:)?([A-Z]+):([^:]+)$/), name = typeof v === "string" ? v : v && v.name; if (!m || !name) return null;
      return { id: k, g: "team", svg: sp(m[2]), t: name, sub: `${m[1] ? "Player" : "Team"} you follow · ${m[2]}`, y: "my team", w: 5, run: go(`/app/${m[1] ? "player" : "team"}/?l=${m[2]}&id=${q(m[3])}`) }; }).filter(Boolean);
  }
  const LOOK = /^\s*(?:please\s+)?(?:find|show|search|look(?:\s+up)?|when\s+do(?:es)?)(?:\s+(?:me|for|the))*\s+/i;
  function extra(text, Q, best) {
    const what = text.replace(LOOK, "").replace(/\s+(?:play|game|games|schedule|next)\s*\??$/i, "").trim() || text;
    if (best >= 95 || what.length < 2) return [];
    return [{ svg: ic("star"), t: `Find "${what}" in this week's games`, sub: "A team or a matchup", say: "Look", look: true, sure: best < 50 && !(best && Q.words.length === 1 && !LOOK.test(text)), run: go("/app/schedule/?q=" + q(what)) }];
  }
  MarvelBar.start({
    id: "cmmg", name: "CMMG Sports Edge", color: "#3ba9ff", on: "#04101f", dark: () => true,
    before: () => document.querySelector(".layout"), stick: false, go: pages, find: teams, add: extra,
    now: h => (h < 12 ? ["picks", "results", "teams"] : h < 17 ? ["picks", "top5", "scores"] : ["scores", "blives", "picks"]),
    foot: "Open a board, a sport or a tool, or find a team. What you type stays in this browser.",
  });
})();
