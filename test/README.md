# Second Half tests

Playwright checks that run against the built `index.html`, using Node's built-in test runner.

```
npm install          # once, installs Playwright
npx playwright install chromium   # once, if no Chromium is set up
npm test             # rebuilds index.html, then runs the checks
```

What they cover:

- **Onboarding at 390, 375 and 430 px wide.** Walks every step and flags any wrapped text whose last line has only 1 or 2 words (same method as the app's `rag()`: one rect per word, grouped by line). Also checks that the welcome button is visible without scrolling and that the plan opens at the end.
- **No console errors.** During onboarding and while opening every main tab and the menu.
- **No health data in server writes.** Mocks `window.claude` (db and user), records every db write, and fails if any write holds `checks`, `gl`, `srt`, `ank`, `mx`, `mxp`, `profile.spots`, `q:` flags, or their tombstones. Also confirms those fields stay in localStorage on the device.

The wrap checks need the real fonts (Barlow Condensed and Inter from Google Fonts). The test fails with a clear message if they don't load.
