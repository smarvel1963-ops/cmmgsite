/* SAVE AS: updbar.js · LOCATION: C:/MarvelApps/cmmgsite/js/updbar.js
 * THE GREEN UPDATE BUTTON, at the top of every CMMG app page (Scott 12/15: "remeber all apps supposed to have big green update button at top
 * to update"). Same words and look as the Hubs: "Update ready · Takes a few seconds · Update now", and the whole bar is the button.
 * Opening a page already brings the newest files. This is for a page left open (a phone wakes the app up on its old files): it asks
 * /app/version.json for the newest number on open, on coming back (at most once a minute) and every 30 minutes. Only a NEWER number shows it.
 * A tap fetches this page's own files fresh and reloads, then says it worked. If any file doesn't come, the app stays as it was.
 * It is the first thing on the page and pushes the rest down, so it covers nothing. No sign-in, no picks, no records, nothing sent to the relay.
 * RELEASE RULE: every push that changes the app bumps three numbers together: VERSION here, app/version.json, VERSION in app/sw.js.
 * Without that nobody is told. tests/test_update_button.py fails when they differ or when the button is gone.
 * Loaded by js/shell.js (every page with the frame) and by app/welcome/. */
(function () {
  "use strict";
  if (window.CMMGUPD) return;
  const VERSION = "90", MARK = "cmmg.updated", ASK_EVERY = 30 * 60000, ASK_AGAIN = 60000, GIVE_UP = 8000;
  const NEWS = "New: five more of our apps are on the list of all our apps to send (under More): Legacy, Tool, Savings, Emergency and Repair Hub.";   // one line, shown once after the update (What's New, Scott 11/25); '' = nothing to tell
  let next = "", busy = false, weak = false, asked = 0;

  document.head.insertAdjacentHTML("beforeend", `<style id="updCss">
    #updBar { position:sticky; top:0; z-index:7; display:block; width:100%; margin:0; padding:calc(9px + env(safe-area-inset-top, 0px)) 12px 9px; border:0; border-bottom:2px solid #bbf7d0; border-radius:0;
      cursor:pointer; text-align:left; font:inherit; color:#fff; background:linear-gradient(90deg, #166534, #15803d, #166534); background-size:200% 100%; animation:updShine 2.6s linear infinite; touch-action:manipulation; }
    #updBar .upd-in { display:flex; align-items:center; gap:10px; max-width:640px; margin:0 auto; }
    #updBar .upd-ic { flex:none; font-size:26px; line-height:1; }
    #updBar .upd-t { flex:1; min-width:0; }
    #updBar .upd-t b { display:block; font-size:17px; font-weight:800; line-height:1.2; }
    #updBar .upd-t small { display:block; font-size:13px; font-weight:600; line-height:1.25; }
    #updBar .upd-go { flex:none; padding:10px 14px; border-radius:12px; background:#fff; color:#166534; font-size:15px; font-weight:800; white-space:nowrap; }
    #updBar.busy { animation:none; background:#166534; cursor:progress; }
    #updBar:focus-visible { outline:3px solid #fff; outline-offset:-5px; }
    body.upd-on header.top { top:var(--upd-h, 64px); }
    body.upd-on .mnav { top:calc(57px + var(--upd-h, 64px)); }
    #updSay { position:fixed; left:50%; transform:translateX(-50%); bottom:calc(92px + env(safe-area-inset-bottom, 0px)); z-index:90; box-sizing:border-box; width:max-content; max-width:calc(100vw - 32px);
      padding:12px 16px; border-radius:12px; background:#166534; color:#fff; border:1px solid #bbf7d0; font-weight:700; font-size:15px; text-align:center; }
    .upd-ver button { border:1px solid rgba(127,216,255,.35); border-radius:8px; background:transparent; color:inherit; font:inherit; padding:8px 12px; margin:6px 0 0 4px; cursor:pointer; }
    @keyframes updShine { to { background-position:-200% 0; } }
    @media (prefers-reduced-motion: reduce) { #updBar { animation:none; } }
    @media print { #updBar, #updSay { display:none; } }
  </style>`);

  const newer = v => Number(v) > Number(VERSION);              // older, the same or unreadable = nothing to offer
  function paint() {
    let el = document.getElementById("updBar");
    if (!next) { if (el) el.remove(); document.body.classList.remove("upd-on"); return; }
    if (!el) { el = document.createElement("button"); el.type = "button"; el.id = "updBar"; el.addEventListener("click", apply);
      document.body.style.overflowAnchor = "none"; setTimeout(() => { document.body.style.overflowAnchor = ""; }, 400); }   // scrolled down when it arrives: what's on the screen moves down too, not under the bar
    if (document.body.firstElementChild !== el) document.body.prepend(el);      // above the app's own top bar
    const [icon, line, small, go] = busy ? ["⏳", "Updating…", "One moment", ""] : weak ? ["📶", "Weak signal", "Nothing changed. Try again in a bit", "Try again"] : ["✨", "Update ready", "Takes a few seconds", "Update now"];
    el.innerHTML = `<span class="upd-in"><span class="upd-ic" aria-hidden="true">${icon}</span><span class="upd-t"><b>${line}</b> <small>${small}</small></span> ${go ? `<span class="upd-go">${go}</span>` : ""}</span>`;
    el.classList.toggle("busy", busy);
    document.body.classList.add("upd-on");
    document.body.style.setProperty("--upd-h", el.offsetHeight + "px");
  }
  async function check() {                                      // true = the newest number was read
    asked = Date.now();
    try {
      const r = await fetch("/app/version.json?x=" + asked, { cache: "no-store" });
      if (!r.ok) return false;
      const j = await r.json(), v = newer(j.version) ? String(j.version) : "";
      if (!busy && (v !== next || weak)) { next = v; weak = false; paint(); }
      return true;
    } catch (e) { return false; }                               // no signal: the next check tries again
  }
  async function apply() {
    if (busy) return;
    busy = true; weak = false; paint();
    // A reload alone can reuse files the browser kept for 10 minutes, and then the button just comes back. All of them come, or nothing changes.
    const own = [location.href.split("#")[0], ...[...document.querySelectorAll("script[src], link[rel=stylesheet]")].map(x => x.src || x.href)].filter(u => new URL(u).origin === location.origin);
    const got = await Promise.race([
      Promise.all([...new Set(own)].map(u => fetch(u, { cache: "reload" }).then(r => r.ok).catch(() => false))).then(l => l.every(Boolean)),
      new Promise(r => setTimeout(() => r(false), GIVE_UP))]);
    if (!got) { busy = false; weak = true; paint(); return; }
    try { sessionStorage.setItem(MARK, next); } catch (e) { /* private mode: it updates without the thank-you line */ }
    location.reload();
  }
  function say(text, ms) {
    document.getElementById("updSay")?.remove();
    const el = document.createElement("div"); el.id = "updSay"; el.setAttribute("role", "status"); document.body.appendChild(el);
    el.textContent = text; setTimeout(() => el.remove(), ms || 6000);
  }
  function worked() {                                           // said once, and only when the new number really arrived
    let v = null; try { v = sessionStorage.getItem(MARK); sessionStorage.removeItem(MARK); } catch (e) { /* private mode */ }
    if (v && Number(VERSION) >= Number(v)) say(`✅ Updated: you have the newest CMMG app (version ${VERSION})${NEWS ? ". " + NEWS : ""}`, 11000);
  }
  function versionLine() {                                      // at the foot of every page, Settings too
    const foot = document.querySelector("p.rg"), html = `CMMG app version ${VERSION} <button type="button" id="updAsk">Check for updates</button>`;
    if (foot) foot.insertAdjacentHTML("beforeend", `<br><span class="upd-ver">${html}</span>`);
    else (document.querySelector(".wel") || document.body).insertAdjacentHTML("beforeend", `<p class="upd-ver" style="text-align:center;font-size:12px;color:var(--dim)">${html}</p>`);
    document.getElementById("updAsk").addEventListener("click", async () => {
      const ok = await check();
      if (next) { scrollTo(0, 0); say("Update ready: tap the green button at the top"); }
      else say(ok ? `You have the newest CMMG app (version ${VERSION})` : "No connection: try again in a bit");
    });
  }

  window.CMMGUPD = { VERSION, check, apply };
  versionLine(); worked(); check();
  setInterval(() => { if (!document.hidden) check(); }, ASK_EVERY);
  const back = () => { if (!document.hidden && Date.now() - asked > ASK_AGAIN) check(); };
  document.addEventListener("visibilitychange", back);
  addEventListener("pageshow", e => { if (e.persisted) back(); });
  addEventListener("resize", () => { if (next) paint(); });
})();
