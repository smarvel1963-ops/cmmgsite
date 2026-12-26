/* SAVE AS: screen.js · LOCATION: C:/MarvelApps/cmmgsite/js/screen.js
 * LIGHT AND DARK SCREEN for every member page (Scott 12/25: "All apps must have light and dark mode ability").
 * The app is drawn dark (css/app.css + each page's own <style>). The light screen is made HERE, from the page's own colors,
 * so no page needs a second stylesheet and a page added later gets it too:
 *   - dark panels and backgrounds turn light, light words turn dark (same hue, so the CMMG navy stays a cool blue-grey);
 *   - brand colors (ICE cyan, EDGE green, FIRE orange, gold, Discord blue) keep their hue; as words, lines and in the
 *     :root variables they get darker until they read on the light page (5:1 for words, so they still read on a tinted card; 3:1 for lines);
 *   - a solid brand-colored button or badge keeps its color and its words, as drawn;
 *   - shadows soften; a white glow becomes a faint dark one; pictures and drawn art inside url(...) are not touched.
 * Every light rule sits in <style data-screen-light> under html[data-screen="light"], with the same selector as the rule it
 * turns around (one step more specific, !important only where the original had it), so the dark look is untouched and the
 * cascade of the page is kept. Colors written into an element's own style="..." are turned around the same way (the
 * original is kept in data-screen-o and put back for dark).
 * Choice: localStorage "cmmg.screen" = "dark" | "light" | "auto" (follow the phone); nothing saved = DEFAULT.
 *   ("cmmg.theme" is NOT used: shell.js clears that retired key on every page.)
 *   Settings > Display & Theme > SCREEN sets it through CMMGScreen.set(). Scott 12/26 "Yes, both" (asked: follow the phone's
 *   light or dark setting, with a switch to change it?): DEFAULT is "auto". In the Google Play app "auto" reads dark until its
 *   wrapper theme follows the phone (android make_webview_test.py HubTheme is dark-only); Light / Dark work there as is.
 * Load it in <head>, after the page's own <style>, right before </head>: it then runs before the page is drawn, so a light
 * page never flashes dark. Test: C:/MarvelApps/docs/app_standard/screen_test.py (every page, both screens, word contrast). */
(function () {
  "use strict";
  var KEY = "cmmg.screen", DEFAULT = "auto", ATTR = "data-screen", PAGE = "#f4f7fb", root = document.documentElement;
  var DONE = typeof WeakSet === "function" ? new WeakSet() : null, VARS = {}, OBS = null;

  /* ---------- color math (OKLCH keeps the hue while the lightness turns around) ---------- */
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function gam(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
  function toLch(r, g, b) {
    r = lin(r); g = lin(g); b = lin(b);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
        m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
        s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return [L, Math.sqrt(A * A + B * B), Math.atan2(B, A)];
  }
  function fromLch(L, C, h) {                                   // linear sRGB, may be outside the screen's colors
    var A = C * Math.cos(h), B = C * Math.sin(h);
    var l = L + 0.3963377774 * A + 0.2158037573 * B, m = L - 0.1055613458 * A - 0.0638541728 * B, s = L - 0.0894841775 * A - 1.2914855480 * B;
    l = l * l * l; m = m * m * m; s = s * s * s;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function fits(v) { return v[0] > -0.0005 && v[0] < 1.0005 && v[1] > -0.0005 && v[1] < 1.0005 && v[2] > -0.0005 && v[2] < 1.0005; }
  function rgbOf(L, C, h) {                                     // nearest color the screen can show: same lightness and hue, less chroma
    var v = fromLch(L, C, h);
    if (!fits(v)) { var lo = 0, hi = C; for (var i = 0; i < 16; i++) { var mid = (lo + hi) / 2; if (fits(fromLch(L, mid, h))) lo = mid; else hi = mid; } v = fromLch(L, lo, h); }
    return v.map(function (x) { return Math.max(0, Math.min(255, Math.round(gam(Math.max(0, Math.min(1, x))) * 255))); });
  }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  var PAGE_RGB = [0xf4, 0xf7, 0xfb];
  // lightness turned around: the page's darkest navy -> near white, panels a shade below it, light words -> near black
  var FLIP = [[0, 1], [0.16, 0.975], [0.25, 0.935], [0.4, 0.8], [0.6, 0.56], [0.74, 0.43], [0.88, 0.3], [0.96, 0.21], [1, 0.17]];
  function flip(L) {
    for (var i = 1; i < FLIP.length; i++) if (L <= FLIP[i][0]) { var a = FLIP[i - 1], b = FLIP[i]; return a[1] + (b[1] - a[1]) * (L - a[0]) / (b[0] - a[0]); }
    return FLIP[FLIP.length - 1][1];
  }
  var NAMED = { white: [255, 255, 255], black: [0, 0, 0], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255], gold: [255, 215, 0],
    orange: [255, 165, 0], yellow: [255, 255, 0], gray: [128, 128, 128], grey: [128, 128, 128], silver: [192, 192, 192], navy: [0, 0, 128],
    purple: [128, 0, 128], pink: [255, 192, 203], lime: [0, 255, 0], cyan: [0, 255, 255], magenta: [255, 0, 255] };
  function parse(t) {
    t = t.trim().toLowerCase();
    if (t[0] === "#") {
      var x = t.slice(1); if (x.length === 3 || x.length === 4) x = x.split("").map(function (c) { return c + c; }).join("");
      if (x.length !== 6 && x.length !== 8) return null;
      return { r: parseInt(x.slice(0, 2), 16), g: parseInt(x.slice(2, 4), 16), b: parseInt(x.slice(4, 6), 16), a: x.length === 8 ? parseInt(x.slice(6, 8), 16) / 255 : 1 };
    }
    var m = /^rgba?\(([^)]*)\)$/.exec(t);
    if (m) {
      var p = m[1].replace(/\//g, " ").split(/[\s,]+/).filter(Boolean); if (p.length < 3) return null;
      var ch = function (s) { return /%$/.test(s) ? parseFloat(s) * 2.55 : parseFloat(s); };
      var a = p.length > 3 ? (/%$/.test(p[3]) ? parseFloat(p[3]) / 100 : parseFloat(p[3])) : 1;
      return { r: ch(p[0]), g: ch(p[1]), b: ch(p[2]), a: isNaN(a) ? 1 : a };
    }
    if (NAMED[t]) return { r: NAMED[t][0], g: NAMED[t][1], b: NAMED[t][2], a: 1 };
    return null;
  }
  function fmt(c, a) {
    if (a >= 0.999) return "#" + c.map(function (v) { return (v < 16 ? "0" : "") + v.toString(16); }).join("");
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (Math.round(a * 1000) / 1000) + ")";
  }
  // role: bg (behind things), fg (words, icons), line (borders, outlines), shadow, var (a color kept in a --variable)
  function mapColor(c, role) {
    if (c.a <= 0) return null;
    var o = toLch(c.r, c.g, c.b), L = o[0], C = o[1], h = o[2];
    var brand = C >= 0.07 && L >= 0.3 && L <= 0.92;
    if (role === "shadow") {
      if (!brand && L < 0.5) return fmt([c.r, c.g, c.b].map(Math.round), c.a * 0.45);   // dark shadow: stays dark, softer
      if (!brand) return fmt([15, 23, 42], c.a * 0.25);                                  // a white glow can't show on white
      return fmt([c.r, c.g, c.b].map(Math.round), c.a * 0.6);                            // a colored glow: same color, softer
    }
    if (!brand) {
      if (role === "bg" && L < 0.08 && c.a >= 0.3 && c.a < 0.95) return null;           // black see-through cover behind a pop-up
      var L2 = flip(L), C2 = Math.min(C * 0.7, L2 > 0.85 ? 0.035 : 0.06);
      return fmt(rgbOf(L2, C2, h), c.a);
    }
    if (role === "bg") return null;                                                     // brand color behind something: as drawn
    var need = role === "line" ? 3 : 5, L3 = L, rgb = rgbOf(L3, C, h);                // 5:1 on the page leaves room for tinted cards
    while (L3 > 0.25 && contrast(rgb, PAGE_RGB) < need) { L3 -= 0.02; rgb = rgbOf(L3, C, h); }
    return fmt(rgb, c.a);
  }
  var TOK = /#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)|\b(?:white|black|red|green|blue|gold|orange|yellow|gray|grey|silver|navy|purple|pink|lime|cyan|magenta)\b/gi;
  function mapText(s, role) { return s.replace(TOK, function (t) { var c = parse(t), n = c && mapColor(c, role); return n || t; }); }
  function colorsIn(v) {                                      // the colors a value names, outside url(...) and quotes
    var out = []; v.replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*'/gi, " ").replace(TOK, function (t) { var c = parse(t); if (c) out.push(c); return t; });
    return out;
  }
  function mapValue(v, role) {                                  // never inside url(...) or quotes: drawn art and words stay as they are
    var out = "", i = 0, re = /url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*'/gi, m;
    while ((m = re.exec(v))) { out += mapText(v.slice(i, m.index), role) + m[0]; i = m.index + m[0].length; }
    return out + mapText(v.slice(i), role);
  }

  /* ---------- rules ---------- */
  var PROPS = /^(?:background(?:-color|-image)?|color|-webkit-text-fill-color|fill|stroke|caret-color|accent-color|text-decoration(?:-color)?|outline(?:-color)?|column-rule(?:-color)?|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-color)?|box-shadow|text-shadow|color-scheme)$/;
  function roleOf(p) {
    if (p.slice(0, 2) === "--") return "var"; if (p.indexOf("background") === 0) return "bg"; if (/shadow$/.test(p)) return "shadow";
    if (/^(border|outline|column-rule)/.test(p)) return "line"; return "fg";
  }
  function splitDecls(t) {
    var out = [], depth = 0, q = null, start = 0;
    for (var i = 0; i <= t.length; i++) {
      var ch = t.charAt(i);
      if (q) { if (ch === "\\") i++; else if (ch === q) q = null; continue; }
      if (ch === '"' || ch === "'") q = ch;
      else if (ch === "(") depth++;
      else if (ch === ")") depth--;
      else if ((ch === ";" && depth <= 0) || i === t.length) {
        var d = t.slice(start, i).trim(); start = i + 1; var k = d.indexOf(":");
        if (k > 0) { var p = d.slice(0, k).trim(), v = d.slice(k + 1).trim(), imp = /!\s*important\s*$/i.test(v); if (imp) v = v.replace(/!\s*important\s*$/i, "").trim(); out.push([p, v, imp]); }
      }
    }
    return out;
  }
  function solid(v) {                                           // the one color a value stands for, if it is just one
    v = v.trim(); var m = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(v);
    if (m) return VARS[m[1]] || null;
    var c = parse(v); return c ? { o: c, n: c } : null;
  }
  // Turns one list of declarations around. Every color-carrying declaration is written again (mapped, or as it was), so a
  // rule that wins on the dark page also wins on the light one.
  function turn(decls, all) {
    var out = [], clip = false, bg = null, fgs = [], white = null;
    decls.forEach(function (d) { if (/^(-webkit-)?background-clip$/i.test(d[0]) && /text/i.test(d[1])) clip = true; });
    decls.forEach(function (d) {
      var p = d[0], lp = p.slice(0, 2) === "--" ? p : p.toLowerCase();
      if (lp.slice(0, 2) !== "--" && !PROPS.test(lp)) { if (all) out.push(d); return; }
      if (lp === "color-scheme") { out.push([p, /dark/.test(d[1]) ? "light" : d[1], d[2]]); return; }
      var role = roleOf(lp); if (clip && role === "bg") role = "fg";     // words painted with a background: treat as words
      var v2 = mapValue(d[1], role), e = [p, v2, d[2]]; out.push(e);
      if (/^background(-color|-image)?$/.test(lp) && role === "bg") {
        var cs = colorsIn(v2), n = cs.length ? { n: cs[0] } : solid(v2);   // a gradient: judged by its first color
        // same = drawn as it was (a solid brand button, a white box, a dark cover): its words stay as drawn too.
        // A see-through tint is not "same": the light page shows through it, so its words turn around with the page.
        if (n) bg = { n: n.n, same: v2 === d[1] && !/var\(/.test(d[1]) && cs.length > 0 && cs.every(function (c) { return c.a >= 0.5; }) };
        var wc = colorsIn(d[1]);                                          // a white box (search bar, input) drawn on the dark page
        white = wc.length && !/var\(/.test(d[1]) && wc.every(function (c) { var o = toLch(c.r, c.g, c.b); return o[0] >= 0.93 && o[1] < 0.07 && c.a >= 0.9; }) ? [e, d[1]] : null;
      }
      if ((lp === "color" || lp === "-webkit-text-fill-color") && role === "fg") fgs.push([e, d[1]]);
    });
    if (white && fgs.length) { white[0][1] = white[1]; fgs.forEach(function (f) { f[0][1] = f[1]; }); return out; }   // it sets its own words: keep both as drawn
    if (bg && fgs.length) fgs.forEach(function (f) {                     // words on a background drawn in the same rule
      if (bg.same) { f[0][1] = f[1]; return; }                           // a brand button kept its color: keep its words too
      var fo = parse(f[1]), fn = parse(f[0][1]); if (!fo || !fn || !bg.n) return;
      var B = [bg.n.r, bg.n.g, bg.n.b];
      if (contrast([fn.r, fn.g, fn.b], B) >= 4.5) return;
      var best = null;
      [[fo.r, fo.g, fo.b], [15, 23, 42], [255, 255, 255]].forEach(function (c) { var k = contrast(c, B); if (!best || k > best[1]) best = [c, k]; });
      f[0][1] = fmt(best[0].map(Math.round), fo.a);
    });
    return out;
  }
  function splitTop(sel) {
    var out = [], depth = 0, start = 0;
    for (var i = 0; i < sel.length; i++) { var c = sel.charAt(i); if (c === "(" || c === "[") depth++; else if (c === ")" || c === "]") depth--; else if (c === "," && depth === 0) { out.push(sel.slice(start, i)); start = i + 1; } }
    out.push(sel.slice(start)); return out;
  }
  var ON = 'html[' + ATTR + '="light"]';
  function prefix(sel) {
    return splitTop(sel).map(function (s) {
      s = s.trim(); if (/^:root(?![\w-])/.test(s)) return ON + s.slice(5); if (/^html(?![\w-])/i.test(s)) return ON + s.slice(4); return ON + " " + s;
    }).join(",");
  }
  function cond(r) { return r.media ? r.media.mediaText : r.conditionText; }
  function collect(rules) {                                     // pass 1: the --variables set on :root / html
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.type === 1 && /^(:root|html)$/i.test(r.selectorText.trim())) splitDecls(r.style.cssText).forEach(function (d) {
        if (d[0].slice(0, 2) !== "--") return; var c = parse(d[1]); if (!c) return; var n = parse(mapValue(d[1], "var")) || c; VARS[d[0]] = { o: c, n: n };
      });
      else if ((r.type === 4 || r.type === 12) && r.cssRules) collect(r.cssRules);
    }
  }
  function walk(rules, out) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      try {
        if (r.type === 1) {
          var body = turn(splitDecls(r.style.cssText), false).map(function (d) { return d[0] + ":" + d[1] + (d[2] ? " !important" : ""); }).join(";");
          if (body) out.push(prefix(r.selectorText) + "{" + body + "}");
        } else if ((r.type === 4 || r.type === 12) && r.cssRules) {
          var inner = []; walk(r.cssRules, inner); if (inner.length) out.push((r.type === 4 ? "@media " : "@supports ") + cond(r) + "{" + inner.join("\n") + "}");
        } else if (r.type === 3 && r.styleSheet) { walk(r.styleSheet.cssRules, out); }
      } catch (e) { /* a rule we can't read (another site's sheet): leave it */ }
    }
  }
  function mine(s) { return s.ownerNode && s.ownerNode.hasAttribute && s.ownerNode.hasAttribute("data-screen-light"); }
  function build() {
    var list = Array.prototype.slice.call(document.styleSheets).filter(function (s) { return !mine(s); });
    list.forEach(function (s) { try { if (s.cssRules) collect(s.cssRules); } catch (e) {} });
    list.forEach(function (s) {
      if (DONE && DONE.has(s)) return; if (!DONE && s.__screen) return;
      var rules; try { rules = s.cssRules; } catch (e) { rules = null; if (s.href && s.href.indexOf(location.origin) !== 0) { if (DONE) DONE.add(s); else s.__screen = 1; } return; }
      if (!rules) return;
      if (DONE) DONE.add(s); else s.__screen = 1;
      var out = []; walk(rules, out); if (!out.length) return;
      var st = document.createElement("style"); st.setAttribute("data-screen-light", ""); st.textContent = out.join("\n");
      (document.head || root).appendChild(st);
    });
    if (!document.querySelector("style[data-screen-base]")) {
      var b = document.createElement("style"); b.setAttribute("data-screen-light", ""); b.setAttribute("data-screen-base", "");
      b.textContent = ON + "{color-scheme:light}"; (document.head || root).appendChild(b);
    }
  }

  /* ---------- colors written on an element itself ---------- */
  function fixEl(el) {
    if (!el.getAttribute || el.hasAttribute("data-screen-o") || el.hasAttribute("data-screen-keep")) return;   // data-screen-keep: a sample drawn on purpose (the Screen choice)
    var s = el.getAttribute("style"); if (!s || !/#|rgb|white|black|color-scheme/i.test(s)) return;
    var n = turn(splitDecls(s), true).map(function (d) { return d[0] + ":" + d[1] + (d[2] ? " !important" : ""); }).join(";");
    if (n === s) return; el.setAttribute("data-screen-o", s); el.setAttribute("style", n);
  }
  function fixTree(node) {
    if (!node || node.nodeType !== 1) return; fixEl(node);
    if (node.querySelectorAll) Array.prototype.forEach.call(node.querySelectorAll("[style]"), fixEl);
  }
  function unfixAll() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-screen-o]"), function (el) { el.setAttribute("style", el.getAttribute("data-screen-o")); el.removeAttribute("data-screen-o"); });
  }
  function watch(on) {
    if (!window.MutationObserver) return;
    if (!on) { if (OBS) { OBS.disconnect(); OBS = null; } return; }
    if (OBS) return;
    OBS = new MutationObserver(function (ms) {
      var again = false;
      ms.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1 || (n.hasAttribute && n.hasAttribute("data-screen-light"))) return;
          if (n.tagName === "STYLE") again = true;
          else if (n.tagName === "LINK" && /stylesheet/i.test(n.rel)) n.addEventListener("load", function () { if (now() === "light") build(); });
          else fixTree(n);
          if (n.querySelector && n.querySelector("style")) again = true;
        });
      });
      if (again) build();
    });
    OBS.observe(root, { childList: true, subtree: true });
  }
  function meta(w) {
    var m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    if (!m.hasAttribute("data-dark")) m.setAttribute("data-dark", m.getAttribute("content") || "");
    m.setAttribute("content", w === "light" ? PAGE : m.getAttribute("data-dark"));
  }

  /* ---------- the choice ---------- */
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
  function pref() { var p = null; try { p = localStorage.getItem(KEY); } catch (e) {} return p === "light" || p === "dark" || p === "auto" ? p : DEFAULT; }
  function now() { var p = pref(); return p === "auto" ? (mq && mq.matches ? "light" : "dark") : p; }
  function apply() {
    var w = now();
    if (w === "light") { build(); root.setAttribute(ATTR, "light"); if (document.body) fixTree(document.body); watch(true); }
    else { root.setAttribute(ATTR, "dark"); watch(false); unfixAll(); }
    meta(w);
  }
  function set(p) { try { localStorage.setItem(KEY, p === "light" || p === "auto" ? p : "dark"); } catch (e) {} apply(); }
  if (mq) { var on = function () { if (pref() === "auto") apply(); }; if (mq.addEventListener) mq.addEventListener("change", on); else if (mq.addListener) mq.addListener(on); }
  document.addEventListener("DOMContentLoaded", function () { if (now() === "light") { build(); fixTree(document.body); } });
  window.CMMGScreen = { pref: pref, now: now, set: set, DEFAULT: DEFAULT };
  apply();
})();
