<!-- SAVE AS: README.md · LOCATION: C:/MarvelApps/cmmgsite/README.md -->
# CMMG Sports Edge website: https://cmmgsports.com
- **Hosting:** GitHub Pages (repo smarvel1963-ops/cmmgsite); the custom domain is in `CNAME`.
- **DNS:** at IONOS (Scott bought cmmgsports.com on 2026-10-11). Apex A records point to GitHub Pages, and `www`
  is a CNAME to smarvel1963-ops.github.io.
- **Reserved:** app.cmmgsports.com is kept for the CMMG Sports Edge phone app (C:/MasterHub/docs/cmmg_app).
- **Rules:**
  - no win-rate or profit claims here (the results live in Discord, wins and losses)
  - the tier order is ICE > EDGE > FIRE (locked)
  - always carry the 21+ / 1-800-GAMBLER line
- **The green update button** (Scott 12/15: every app has one, at the top): `js/updbar.js`, on every app page. It only shows when the version
  number goes up, so **every push that changes the app bumps three numbers together**: `VERSION` in `js/updbar.js`, `app/version.json`, and
  `VERSION` in `app/sw.js`. Test: `python tests/test_update_button.py`.
