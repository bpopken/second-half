# Second Half: handover

Soccer and futsal training for grown-ups. Built by Ben Popken with Claude Code. Feedback: ben@bpopken.com.

## Links
- **GitHub repo:** https://github.com/bpopken/second-half (branch `main`, latest commit `b8e04ca`, Dec 4, 2026)
- **Live site (GitHub Pages):** https://bpopken.github.io/second-half/
- **Claude artifact (same app, syncs plan across devices):** https://claude.ai/artifact/WLjkc8A1MLwxU6ebTQpE27 (slug `ed9a7fe0-37b2-48b3-ab59-c64a45e02f1c`)
- **Saved skills on Ben's account:** `second-half-app-builder`, `app-menu-organizer`, `verified-inspiration-stories`, `evidence-to-feature`, `digital-product-design`

## How the code is built
One self-contained HTML file. Source lives in `src/`, and `build.py` inlines it into `index.html`:
`fig.js` (stick-figure engine), `moves.js` (exercise animations), `data.js` (exercises, focus tracks), `engine.js` (plan generation), `research.js` (sources and evidence ratings), `app.js` (state, screens, sync), `style.css`, `index.html`.

`archive/` holds code taken out of the app but kept for reuse (the intro court story, `scene.js`). It is not built; `archive/README.md` says how to restore it.

- Build: `python3 build.py`, then commit `index.html` with the source.
- Republish the artifact to the same slug, never a new one.
- Push without force. Git author is bpopken <ben@bpopken.com>.
- `sfx.js` (sound) is deliberately left out of the build until real crowd recordings are approved.
- Tests: `npm test` rebuilds and runs the Playwright checks in `test/` (onboarding at 390, 375 and 430 px with no 1 or 2 word last lines, no console errors, no health data in server writes). See `test/README.md`.

## Ben's rules for this project
- Show drafts or mockups for ideas and proposals. Build only on an explicit go-ahead.
- Process multi-part requests one task at a time.
- No 1 or 2 word last lines in wrapped text. Fix with shorter words, then a wider box, then smaller type.
- No periods on big headings or banners. No em dashes. No emoji anywhere: use the app's line icons.
- Spell out acronyms on first use. Fact-check everything and cite sources. Keep health claims modest.
- Never name Noom (say "food logging app"). Never mention dogs.
- Health data stays on the device only (see Privacy).
- Icons: 2px line style on a 24 grid. Use open-source sets first (Health Icons, Lucide), then original drawings. Never copy stock icons.
- Design: white screens, blue #2448ff, ink #0b0d12, Barlow Condensed 900 italic caps for headlines, Inter for body.

## What the app does now
- **Onboarding (16 steps in 3 phases):** Why (the "Unc" problem, the fix, recovery, the science), You (format, games, training days, equipment, other apps, body and trouble spots, maintenance add-ons, 1 to 10 player rating, 5 "How games feel" questions), Plan (build, 4-week promise, comeback, Home Screen, first week).
- **Plan:** 4-week cycles (Baseline, Build, Peak, Deload) built around game days. A post-game check-in trims hard days. Missed sessions move to safe days.
- **Speed tests:** 20 m sprint (about 27 normal walking steps) and the 5-10-5 shuttle in weeks 1 and 4. Filming is the recommended timing method. A reminder stays on Today until logged. Older 10 m results stay labeled separately.
- **Cycle recap:** after week 4, a full-screen sequence: four-quarter ring, sessions and games, most played move, speed change, Unc type trophy (Rocket, Engine, Metronome, Wall, Comeback, Grinder), re-rating and the five questions, then a suggested next cycle with "Build cycle 2."
- **Progress:** player rating bars, "How games feel" dot chart, Unc trophy shelf, speed tests, lifts.
- **Hall of Unc:** 9 verified stories of older players (Fisher, Kazu, Vuma, Matthews, Shiozawa, El-Hadary, Bahader, Milla, Ronaldo), one per game day, with stick-figure poses and sources. Every card ends "If he can, you can" (she for women).
- **Maintenance add-ons (pick up to 2):** Achilles and calves, front of the knee, heel and arch, ankles (with a left/right/both side choice). 4 levels each, 3 times a week, never on game day or the day before. A 0 to 10 pain check plus a morning check moves levels up or down.
- **Menu (collapsed sections):** Your plan (Edit plan, Hall of Unc, Cycle recap), App and data (Home Screen, Backup), About (Research and studies, Replay intro, About Second Half).
- **Research and studies:** about 34 sources in 7 groups by finding. Each exercise guide rates its own soccer evidence.
- **About:** motivation, the "What's an Unc?" definition, the credit to Ben, and the B42 recommendation (Ben's feedback to B42 and years of trying fitness apps helped inspire Second Half; not affiliated).

## iPhone app (Capacitor)
- Added Dec 12, 2026. Capacitor 9, Swift Package Manager, Xcode project in `ios/`. Bundle id `com.bpopken.secondhalf`.
- `npm install`, then `npm run ios` builds, syncs and opens Xcode. Steps and details: `native/README.md`.
- `python3 build.py --native` makes `www/` for the app: bundled fonts, Capacitor runtime, `native/native.js` and `native/native.css`. The root `index.html` stays the web build.
- Stage 1 (Dec 12): Preferences backup of all app data, timer alerts on the lock screen, keep-awake, haptics, status bar, iOS share sheet, Dynamic Type, no bounce or zoom, privacy manifest, PostHog counts from the app too (`platform: ios app`).
- Stage 2 (Dec 12): finished sessions save to Apple Health as Soccer workouts (own Swift plugin, estimated calories, Menu on/off).
- Stage 3 (Dec 12, Ben's pick B): Lock Screen timer and Dynamic Island (Live Activity), Home Screen widget (streak, next session, week dots) via App Group `group.com.bpopken.secondhalf`, and 3 Siri phrases (start, log, streak). Swift not yet compiled on a Mac.
- Real reminders (what they say, when they fire) are not built yet.

## Privacy
Health fields never leave the device: post-game check-ins, late-game legs, sit-to-rise, trouble spots, the "How games feel" answers, the ankle routine, maintenance add-ons and pain checks. Only the plan and training log sync to the private artifact database. The server copy of Ben's health fields was deleted on Dec 4, 2026. Backup files include everything and stay with the user.

## Open items
- Sound effects are waiting on real CC0 crowd recordings from Ben.
- Unc type labels and next-cycle suggestion rules are first drafts to review after a real cycle.
- Ideas not yet built: App Store description, a social post, story submissions from regular players.
