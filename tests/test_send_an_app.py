# SAVE AS: test_send_an_app.py · LOCATION: C:/MarvelApps/cmmgsite/tests/test_send_an_app.py
# SEND AN APP TO SOMEONE: the list of all our apps (Scott 12/16: "a list of all our apps to be able to send to someopne else is requirement for
# all apps"; js/appsend.js, a copy of C:/MarvelApps/dayhub/appsend.js). Fails when a page has lost it, when the copy is behind the original,
# or when a row can't send. Serves this folder on this PC only; everything outside is cut off.
# Run: python tests/test_send_an_app.py [folder for pictures]
import functools, http.server, re, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
SITE = Path(__file__).resolve().parent.parent; SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None; bad = []; sys.stdout.reconfigure(encoding="utf-8", errors="replace")
def check(name, cond, extra=""):
    if not cond: bad.append(name)
    print(("PASS " if cond else "FAIL ") + name + (f"  ({extra})" if extra != "" and not cond else ""), flush=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
Q.extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
web = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(SITE))); web.daemon_threads = True
threading.Thread(target=web.serve_forever, daemon=True).start(); BASE = f"http://127.0.0.1:{web.server_address[1]}"
orig = SITE.parent / "dayhub" / "appsend.js"; body = lambda p: re.sub(r"^/\*.*?\*/", "", p.read_text(encoding="utf-8"), count=1, flags=re.S).strip()
if orig.exists(): check("the copy is the same as the original", body(orig) == body(SITE / "js" / "appsend.js"), "copy dayhub/appsend.js here again")
INIT = "try { localStorage.setItem('cmmg.nosplash', '1'); sessionStorage.setItem('cmmg.asked', '1'); localStorage.setItem('cmmg.tips.preview', '0'); } catch (e) {} window.__s = []; navigator.share = d => { window.__s.push(d); return Promise.resolve(); };"
PAGES = sorted("/" + p.parent.relative_to(SITE).as_posix() + "/" for p in (SITE / "app").rglob("index.html") if "/js/shell.js" in p.read_text(encoding="utf-8"))
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((390, 844), (1440, 900)):
        c = b.new_context(viewport={"width": w, "height": h}, service_workers="block"); c.add_init_script(INIT); g = c.new_page(); errs = []; g.on("pageerror", lambda e: errs.append(str(e)))
        c.route("**/*", lambda r: r.continue_() if r.request.url.startswith((BASE, "data:", "blob:")) else r.fulfill(status=200, content_type="application/json", body='{"ok":true,"picks":[]}') if "script.google.com" in r.request.url else r.abort())
        for path in PAGES if w == 390 else ["/app/", "/app/account/"]:
            g.goto(BASE + path, wait_until="load")
            try: g.wait_for_function("window.appSend && document.querySelector('.footsend [data-asopen]')", timeout=8000)
            except Exception: check(f"{w} {path}: has the row", False, g.url); continue
            g.evaluate("document.querySelector('.footsend [data-asopen]').click()"); g.wait_for_timeout(60)
            r = g.evaluate("(() => { const d = document.querySelector('dialog.as-dlg'); if (!d) return null; const L = [...d.querySelectorAll('li')], R = d.getBoundingClientRect(); return { n: L.length, first: L[0].dataset.app, sends: L.filter(x => x.querySelector('[data-asgo]')).length, fits: R.right <= innerWidth + 1 && R.bottom <= innerHeight + 1 && R.top >= 0, all: appSend.apps.length }; })()")
            check(f"{w} {path}: the list opens, every app has Send, CMMG first, it fits", bool(r) and r["n"] == r["all"] == r["sends"] >= 17 and r["first"] == "cmmg" and r["fits"], r)
            if path == "/app/account/":
                if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True); g.wait_for_timeout(300); g.screenshot(path=str(SHOTS / f"send_{w}.png"))
                g.evaluate("document.querySelector('[data-asgo=familyhub]').click()"); g.wait_for_timeout(80); s = g.evaluate("window.__s.pop()")
                check(f"{w}: Send hands over the app's name and link", bool(s) and s["title"] == "Family Hub" and s["url"].startswith("https://"), s)
                g.evaluate("document.querySelector('[data-asclose]').click()"); g.wait_for_timeout(80)
                if SHOTS: g.evaluate("scrollTo(0, 1e6)"); g.wait_for_timeout(200); g.screenshot(path=str(SHOTS / f"foot_{w}.png"))
                if w == 390:
                    g.evaluate("document.querySelector('.tabbar [data-more]').click()"); g.wait_for_timeout(150)
                    if SHOTS: g.screenshot(path=str(SHOTS / "more_390.png"))
                    g.evaluate("document.querySelector('#moreSheet [data-asopen]').click()"); g.wait_for_timeout(80); check("the phone's More sheet has it too", g.evaluate("appSend.isOpen()"))
        check(f"{w}: no page errors from it", not [e for e in errs if "appsend" in e.lower()], errs[:2]); c.close()
    b.close()
web.shutdown(); print(f"\n{len(bad)} failed"); sys.exit(1 if bad else 0)
