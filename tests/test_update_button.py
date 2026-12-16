# SAVE AS: test_update_button.py · LOCATION: C:/MarvelApps/cmmgsite/tests/test_update_button.py
# THE GREEN UPDATE BUTTON (Scott 12/15: "remeber all apps supposed to have big green update button at top to update"; js/updbar.js).
# Fails when the button is missing from any app page, isn't at the very top, covers anything, or when the three version numbers differ.
# Serves this folder on this PC only. The relay, Discord and ESPN are cut off, so no real pick, member or score is used.
# Run: python tests/test_update_button.py [folder for pictures]
import functools, http.server, json, re, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parent.parent
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None
ok, bad = [], []
sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def check(name, cond, extra=""):
    (ok if cond else bad).append(name)
    print(("PASS " if cond else "FAIL ") + name + (f"  ({extra})" if extra != "" and not cond else ""), flush=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


Q.extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}


def serve():
    web = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(SITE)))
    web.daemon_threads = True
    threading.Thread(target=web.serve_forever, daemon=True).start()
    return web, f"http://127.0.0.1:{web.server_address[1]}"


web, BASE = serve()
text = lambda p: (SITE / p).read_text(encoding="utf-8")
VER = json.loads(text("app/version.json"))["version"]
PAGES = sorted("/" + p.parent.relative_to(SITE).as_posix() + "/" for p in (SITE / "app").rglob("index.html"))
MORE = ["/app/board/?b=top5", "/app/board/?b=ice", "/app/lives/?g=football", "/app/sport/?l=NBA"]
INIT = "try { localStorage.setItem('cmmg.nosplash', '1'); sessionStorage.setItem('cmmg.asked', '1'); localStorage.setItem('cmmg.tips.preview', '0'); } catch (e) {}"
BAR = """(() => { const L = document.querySelectorAll('#updBar'), e = L[0]; if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(), n = e.nextElementSibling && e.nextElementSibling.getBoundingClientRect();
  const hit = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && !!t.closest('#updBar'); };
  return { n: L.length, top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: document.documentElement.clientWidth, first: document.body.firstElementChild === e, below: n ? n.top : null, text: e.innerText.replace(/\\s+/g, ' '),
    tag: e.tagName, whole: hit(8, r.top + 6) && hit(innerWidth / 2, r.top + r.height / 2) && hit(r.right - 8, r.bottom - 6) }; })()"""


class Phone:
    """One made-up phone. .ver = what the site says is the newest number; .files = own files that answer something else."""
    def __init__(self, b, w=390, h=844, scheme="dark", sw="block"):
        self.ver, self.files, self.asks, self.out, self.errs = VER, {}, [], [], []
        self.cx = b.new_context(viewport={"width": w, "height": h}, color_scheme=scheme, is_mobile=w < 800, has_touch=w < 800, service_workers=sw)
        self.cx.add_init_script(INIT)
        self.pg = self.cx.new_page(); self.pg.set_default_timeout(15000)
        self.pg.on("pageerror", lambda e: self.errs.append(str(e)))
        self.cx.route("**/*", self.route)

    def route(self, r):
        u = r.request.url
        if not u.startswith((BASE, "data:", "blob:")):
            self.out.append(u.split("?")[0])
            if "script.google.com" in u:
                return r.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "picks": []}))
            return r.abort()
        path = u[len(BASE):].split("?")[0]
        if path == "/app/version.json":
            self.asks.append(u)
            return r.fulfill(json={"version": self.ver}) if self.ver != "page" else r.fulfill(status=200, content_type="text/html", body="<html>Sign in to the wifi</html>")
        f = self.files.get(path)
        if f == "fail":
            return r.abort()
        if f:
            return r.fulfill(status=200, content_type="text/javascript", body=f)
        return r.continue_()

    def go(self, path):
        self.pg.goto(BASE + path, wait_until="load")
        self.pg.wait_for_function("window.CMMGUPD", timeout=8000)
        self.pg.wait_for_timeout(150)

    def bar(self):
        return self.pg.evaluate(BAR)

    def newest(self, v):
        self.ver = v
        self.pg.evaluate("CMMGUPD.check()"); self.pg.wait_for_timeout(120)
        return self.bar()

    def say(self):
        return self.pg.evaluate("(document.getElementById('updSay') || {}).textContent || ''")


def shot(pg, name):
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True); pg.wait_for_timeout(250); pg.screenshot(path=str(SHOTS / f"cmmg_{name}.png"))


def at_top(g):
    return bool(g) and g["n"] == 1 and g["tag"] == "BUTTON" and g["first"] and abs(g["top"]) < 1 and g["left"] <= 0 and g["right"] >= g["w"] - 1 and g["whole"] and (g["below"] is None or g["below"] >= g["bottom"] - 1)


print("\n[The release]")
js, sw = text("js/updbar.js"), text("app/sw.js")
check("the three version numbers are the same", f'const VERSION = "{VER}"' in js and f'const VERSION = "cmmg-app-v{VER}"' in sw, VER)
check("the offline copy keeps the button's file", '"/js/updbar.js"' in sw)
no_frame = [p for p in PAGES if "/js/shell.js" not in text(p.strip("/") + "/index.html") and "/js/updbar.js" not in text(p.strip("/") + "/index.html")]
check(f"all {len(PAGES)} app pages load it", len(PAGES) > 25 and not no_frame and "/js/updbar.js" in text("js/shell.js"), no_frame)


def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]


greens = re.findall(r"#[0-9a-f]{6}", re.search(r"#updBar \{.*?linear-gradient\((.*?)\)", js, re.S).group(1))
check("white words on the green are easy to read (4.5 to 1 or better)", greens and all(1.05 / (lum(c) + .05) >= 4.5 for c in greens), [(c, round(1.05 / (lum(c) + .05), 2)) for c in greens])

with sync_playwright() as p:
    b = p.chromium.launch()
    print("\n[Every page]")
    a = Phone(b)
    for path in PAGES + MORE:
        a.ver = VER; a.errs.clear()
        a.go(path)
        here = a.pg.url
        wide = a.pg.evaluate("document.documentElement.scrollWidth")
        none, line = a.bar(), a.pg.evaluate("[...document.querySelectorAll('.upd-ver')].map(e => e.textContent.trim()).join('|')")
        g = a.newest("999")
        check(f"{path}: nothing new = no button; the version at the foot; a newer one = the green button, at the top, on its own row", none is None and line.startswith(f"CMMG app version {VER}") and "|" not in line and at_top(g) and all(x in g["text"] for x in ("Update ready", "Takes a few seconds", "Update now")), (none, line, g))
        check(f"{path}: the page is no wider for it, and nobody is sent to a sign-in page", a.pg.evaluate("document.documentElement.scrollWidth") <= wide and a.pg.url == here and (path == "/app/welcome/" or not re.search(r"/welcome/|/auth/|discord", here)), (wide, a.pg.url))
        mine = [e for e in a.errs if "updbar" in e.lower()]
        if mine: check(f"{path}: no errors of its own", False, mine)
    print("\n[Where it sits]")
    a.ver = VER; a.go("/app/")
    before = a.pg.evaluate("document.querySelector('header.top').getBoundingClientRect().top")
    g = a.newest("999")
    h = a.pg.evaluate("document.querySelector('header.top').getBoundingClientRect().top")
    check("it pushes the page down by its own height", before == 0 and abs(h - g["bottom"]) < 1, (before, h, g))
    shot(a.pg, "1_update_ready")
    UNDER = """(() => { const b = document.getElementById('updBar').getBoundingClientRect(), h = document.querySelector('header.top').getBoundingClientRect(), m = document.querySelector('header.top button').getBoundingClientRect();
      const t = document.elementFromPoint(m.left + m.width / 2, m.top + m.height / 2); return { bar: [b.top, b.bottom], head: h.top, menu: !!t && !!t.closest('header.top') }; })()"""
    a.pg.evaluate("document.querySelector('main').style.minHeight = '3000px'; scrollTo(0, 900)"); a.pg.wait_for_timeout(200)
    u = a.pg.evaluate(UNDER)
    check("scrolled down: still at the top, the app's own top bar right under it, its menu button free", abs(u["bar"][0]) < 1 and abs(u["head"] - u["bar"][1]) < 1.5 and u["menu"], u)
    shot(a.pg, "2_scrolled")
    a.newest(VER); a.pg.evaluate("scrollTo(0, 900)"); a.pg.wait_for_timeout(600)
    SPOT = "(() => { const L = [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().height > 20 && e.getBoundingClientRect().top > 70 && e.getBoundingClientRect().top < 600); window.__spot = window.__spot || L[0]; return window.__spot ? window.__spot.getBoundingClientRect().top : null; })()"
    a.pg.evaluate("document.querySelector('main').insertAdjacentHTML('beforeend', '<div style=\"height:2600px\">' + '<p style=\"height:60px;margin:0\">a made-up line</p>'.repeat(40) + '</div>'); scrollTo(0, document.documentElement.scrollHeight / 2)"); a.pg.wait_for_timeout(200)
    was = a.pg.evaluate(SPOT); g = a.newest("999"); a.pg.wait_for_timeout(200); now = a.pg.evaluate(SPOT)
    check("it arrives while you are scrolled down: what you were reading moves down with it, not under it", was is not None and abs(now - was - (g["bottom"] - g["top"])) < 2, (was, now, g))
    for v, why in ((VER, "the same number"), ("12", "an older one"), ("page", "a wifi sign-in page instead of the number"), ("", "an empty one")):
        a.ver = VER; a.newest(VER); g = a.newest(v)
        check(f"{why}: no button", g is None and a.pg.evaluate("document.querySelector('header.top').getBoundingClientRect().top") == 0, g)
    check("the version check asks this site only for the number, and nothing else", all("/app/version.json?x=" in x for x in a.asks))
    a.ver = VER; a.pg.evaluate("document.getElementById('updAsk').click()"); a.pg.wait_for_timeout(200)
    check("Check for updates, nothing new: it says so", "You have the newest CMMG app" in a.say(), a.say())
    a.ver = "999"; a.pg.evaluate("document.getElementById('updAsk').click()"); a.pg.wait_for_timeout(200)
    check("Check for updates, one waiting: the button shows and it says where", at_top(a.bar()) and "green button at the top" in a.say(), a.say())
    a.cx.close()
    for w, h, scheme, nm in ((320, 568, "light", "a small phone, bright"), (320, 568, "dark", "a small phone, dark"), (430, 932, "light", "a big phone, bright"), (768, 1024, "dark", "a tablet"), (1440, 900, "light", "a computer")):
        a = Phone(b, w, h, scheme); a.go("/app/dashboard/"); g = a.newest("999")
        fits = a.pg.evaluate("(() => { const e = document.getElementById('updBar'); return e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().height < 80 && [...e.querySelectorAll('b, small, .upd-go')].every(x => x.getBoundingClientRect().right <= innerWidth && x.getBoundingClientRect().left >= 0); })()")
        check(f"{nm}: at the top, every word fits", at_top(g) and fits, g)
        a.pg.evaluate("document.querySelector('main').style.minHeight = '3000px'; scrollTo(0, 900)"); a.pg.wait_for_timeout(150)
        u = a.pg.evaluate("(() => { const b = document.getElementById('updBar').getBoundingClientRect(), L = ['header.top', '.mnav'].map(s => document.querySelector(s)).filter(e => e && e.offsetHeight).map(e => e.getBoundingClientRect()); return [b.top, b.bottom, ...L.map(r => r.top)]; })()")
        check(f"{nm}: scrolled, nothing is under it", abs(u[0]) < 1 and all(x >= u[1] - 1.5 for x in u[2:]), u)
        if w in (320, 1440): a.pg.evaluate("scrollTo(0, 0)"); shot(a.pg, f"3_{w}_{scheme}")
        a.cx.close()

    print("\n[The tap]")
    for path in ("/app/", "/app/board/?b=ice", "/app/welcome/"):
        a = Phone(b); a.go(path); a.newest("999")
        a.pg.evaluate("(() => { window.__old = 1; const f = window.fetch; window.fetch = (u, o) => { if (o && o.cache === 'reload') sessionStorage.setItem('fresh', (sessionStorage.getItem('fresh') || '') + ' ' + u); return f(u, o); }; })()")
        a.files["/js/updbar.js"] = js.replace(f'VERSION = "{VER}"', 'VERSION = "999"')
        with a.pg.expect_navigation(): a.pg.click("#updBar", position={"x": 30, "y": 30})
        a.pg.wait_for_function("window.CMMGUPD"); a.pg.wait_for_timeout(250)
        fresh = a.pg.evaluate("sessionStorage.getItem('fresh') || ''")
        check(f"{path}: the whole bar is the button: the page and its files come fresh, then the same page opens again", a.pg.evaluate("window.__old === undefined") and a.pg.url == BASE + path and BASE + path in fresh and "/css/app.css" in fresh and "/js/cmmg.js" in fresh and "/js/updbar.js" in fresh, fresh)
        check(f"{path}: then it says it worked, and the button is gone", "Updated: you have the newest CMMG app (version 999)" in a.say() and a.bar() is None, (a.say(), a.bar()))
        if path == "/app/": shot(a.pg, "4_it_worked")
        a.pg.reload(); a.pg.wait_for_function("window.CMMGUPD"); a.pg.wait_for_timeout(150)
        check(f"{path}: it says that once", a.say() == "", a.say())
        a.cx.close()
    a = Phone(b); a.go("/app/"); a.newest("999")
    with a.pg.expect_navigation(): a.pg.click("#updBar")
    a.pg.wait_for_function("window.CMMGUPD"); a.pg.wait_for_timeout(300)
    check("the new number didn't arrive: it never claims it worked, and the button is back", a.say() == "" and at_top(a.bar()), a.say())
    a.cx.close()

    print("\n[A weak signal]")
    a = Phone(b); a.go("/app/"); a.newest("999"); a.files["/js/icons.js"] = "fail"
    a.pg.evaluate("window.__old = 1"); a.pg.click("#updBar"); a.pg.wait_for_timeout(700)
    g = a.bar()
    check("one file doesn't come: no reload, the app stays as it was, and it says so", a.pg.evaluate("window.__old") == 1 and at_top(g) and "Weak signal" in g["text"] and "Nothing changed" in g["text"] and "Try again" in g["text"], g)
    shot(a.pg, "5_weak_signal")
    a.files.clear(); a.files["/js/updbar.js"] = js.replace(f'VERSION = "{VER}"', 'VERSION = "999"')
    with a.pg.expect_navigation(): a.pg.click("#updBar")
    a.pg.wait_for_function("window.CMMGUPD"); a.pg.wait_for_timeout(200)
    check("...tapped again with a signal: it updates", "Updated" in a.say(), a.say())
    a.cx.close()
    a = Phone(b); a.pg.clock.install(); a.go("/app/"); a.newest("999")
    a.pg.evaluate("window.__old = 1; window.__real = window.fetch; window.fetch = () => new Promise(() => {}); 0"); a.pg.click("#updBar"); a.pg.wait_for_timeout(100)
    mid = a.bar(); a.pg.evaluate("document.getElementById('updBar').click()")
    a.pg.clock.fast_forward(8500); a.pg.wait_for_timeout(200)
    check("a stalled signal: 'Updating…' meanwhile, and it gives up after 8 seconds", "Updating" in mid["text"] and a.pg.evaluate("window.__old") == 1 and "Weak signal" in a.bar()["text"], (mid, a.bar()))
    a.pg.evaluate("window.fetch = window.__real; 0")

    print("\n[When it asks]")
    n = len(a.asks); a.pg.evaluate("CMMGUPD.check()"); a.pg.wait_for_timeout(100)
    back = "document.dispatchEvent(new Event('visibilitychange'))"
    n = len(a.asks); a.pg.evaluate(back); a.pg.wait_for_timeout(100); soon = len(a.asks) - n
    a.pg.clock.fast_forward(61000); a.pg.evaluate(back); a.pg.evaluate(back); a.pg.wait_for_timeout(100)
    check("coming back: at most once a minute", soon == 0 and len(a.asks) - n == 1, (soon, len(a.asks) - n))
    n = len(a.asks); a.pg.clock.fast_forward(30 * 60000 + 1000); a.pg.wait_for_timeout(150)
    check("left open: every 30 minutes", len(a.asks) - n == 1, len(a.asks) - n)
    a.cx.close()

    print("\n[A page whose own code breaks, and the Google Play app]")
    a = Phone(b); a.files["/js/shell.js"] = text("js/shell.js").replace("function mount(active) {", "function mount(active) { throw new Error('made-up fault');", 1)
    a.go("/app/"); g = a.newest("999")
    check("the page breaks: the update button still shows", bool(g) and g["n"] == 1 and abs(g["top"]) < 1 and any("made-up fault" in e for e in a.errs), (g, a.errs))
    a.cx.close()
    a = Phone(b); a.go("/app/?src=play"); g = a.newest("999")
    check("Play app: the same button, no plan or price words", at_top(g) and not re.search(r"\$|price|plan|vip|elite|upgrade|subscribe|buy|winible", g["text"], re.I), g)
    a.cx.close()

    print("\n[The real offline worker]")
    web2, base2 = serve()
    cx = b.new_context(); cx.add_init_script(INIT); cx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base2) else r.abort())
    pg = cx.new_page(); pg.goto(base2 + "/app/", wait_until="load")
    pg.evaluate("navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).then(() => navigator.serviceWorker.ready).then(() => new Promise(r => navigator.serviceWorker.controller ? r() : navigator.serviceWorker.addEventListener('controllerchange', r)))")
    pg.reload(wait_until="load"); pg.wait_for_function("window.CMMGUPD"); pg.evaluate("CMMGUPD.check()"); pg.wait_for_timeout(400)
    stored = pg.evaluate("caches.keys().then(ks => Promise.all(ks.map(k => caches.open(k).then(c => c.keys())))).then(l => l.flat().map(q => q.url))")
    check("the offline copy has the button's file and never keeps the number", any(u.endswith("/js/updbar.js") for u in stored) and not any("version.json" in u for u in stored), [u for u in stored if "upd" in u or "version" in u])
    cx.new_cdp_session(pg).send("Network.clearBrowserCache"); web2.shutdown(); web2.server_close()
    check("no signal: a fresh fetch really fails, the worker doesn't hide it behind its old copy", pg.evaluate("fetch('/js/cmmg.js', { cache: 'reload' }).then(r => 'answered').catch(() => 'failed')") == "failed")
    pg.goto(base2 + "/app/", wait_until="load"); pg.wait_for_function("window.CMMGUPD", timeout=8000); pg.wait_for_timeout(300)
    check("no signal: the app still opens from its offline copy, no button, no error line", pg.evaluate("!!document.querySelector('header.top') && !document.getElementById('updBar') && !document.getElementById('updSay')"))
    cx.close(); b.close()

print(f"\n{len(ok)} passed, {len(bad)} failed")
for x in bad: print("  FAILED:", x)
sys.exit(1 if bad else 0)
