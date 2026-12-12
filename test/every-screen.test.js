// Every screen, not just onboarding and guides: no 1 or 2 word last lines in any sentence,
// description or heading, no text on top of a button, no console errors.
// Covers the main tabs, each day of the coming week, the menu and its pages, every sheet,
// each step of a workout, every celebration and the end-of-cycle recap, at 390, 375 and 430 px.
// Run from the repo root after `python3 build.py`: node --test test/every-screen.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { hookedApp, WIDTHS, launch, watchErrors, shortLastLines, fontsReady, walkOnboarding } = require('./helpers');
const { overlaps } = require('./layout');

let browser;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

const settle = (page, ms = 900) => page.waitForTimeout(ms);

const seen = new Set();
async function check(page, where, root, hits, errors) {
  seen.add(where);
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await settle(page, 800); // the app binds last words 30 ms and 700 ms after a change
  for (const h of await page.evaluate(shortLastLines, root)) hits.add(`${where}: ${h.lastLineWords} word(s) on the last line of "${h.text}"`);
  for (const o of await page.evaluate(overlaps, root)) hits.add(`${where}: ${o}`);
  if (errors.length) hits.add(`${where}: ` + errors.splice(0).join('; '));
}

async function sheets(page, where, hits, errors) {
  // Every sheet the menu and plan can open. Each is opened directly, then checked.
  const list = await page.evaluate(() => {
    const sh = window.__sh, out = [];
    out.push(['Menu', 'menuSheet', []], ['Unc', 'uncSheet', []], ['Research', 'resSheet', []], ['About', 'aboutSheet', []],
      ['Home Screen', 'homeSheet', []], ['Backup', 'bkSheet', []], ['Speed test', 'testSheet', []], ['Cycle check-in', 'cycleSheet', []]);
    for (let i = -2; i < 9; i++) {
      const k = sh.D.add(sh.D.today(), i), d = sh.plan(k);
      if (!d || !d.sessions) continue;
      out.push(['Finish workout ' + k, 'finSheet', [k]]);
      d.sessions.forEach((s) => {
        if (s.app) out.push(['Own plan ' + k, 'appSheet', [k, s.id]]);
        s.items.forEach((it) => {
          if (it.ex === 'srt') out.push(['Sit-to-rise ' + k, 'srtSheet', [k, it.key]]);
          if (/squat|press|curl|rdl|split|stepup|row|calf/.test(it.ex)) out.push(['Weights ' + it.ex, 'wSheet', [it.key]]);
        });
      });
    }
    const seen = new Set();
    return out.filter((x) => { const id = x[1] + (x[1] === 'wSheet' ? x[0] : ''); if (seen.has(id)) return false; seen.add(id); return true; });
  });
  for (const [name, fn, args] of list) {
    await page.evaluate(([f, a]) => { window.__sh.closeSheet(); window.__sh[f](...a); }, [fn, args]);
    await check(page, `${where} sheet: ${name}`, '#sheet', hits, errors);
  }
  await page.evaluate(() => window.__sh.closeSheet());
}

for (const vp of WIDTHS) {
  test(`every screen at ${vp.width}px: no 1 or 2 word last lines, no overlaps, no console errors`, async () => {
    const hits = new Set();
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(hookedApp());
    assert.ok(await fontsReady(page), 'Fonts did not load, so line wraps cannot be checked');
    await walkOnboarding(page);
    await settle(page, 1500);

    // Main tabs.
    const tabs = await page.locator('#tabs [data-act="tab"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-v')));
    for (const v of tabs) {
      await page.click(`#tabs [data-act="tab"][data-v="${v}"]`);
      await check(page, `tab ${v}`, '#view', hits, errors);
    }

    // Today, for each day of the coming week, with its daily card opened.
    for (let i = 0; i < 8; i++) {
      await page.evaluate((n) => { const sh = window.__sh; sh.UI.tab = 'today'; sh.UI.date = sh.D.add(sh.D.today(), n); sh.render(); }, i);
      await settle(page, 500);
      const hype = page.locator('#view [data-act="hype"]:not([data-lk])').first();
      if (await hype.count() && await hype.isVisible()) { await hype.click(); await settle(page, 600); }
      const fold = page.locator('#view details:not([open]) > summary');
      for (let j = 0; j < await fold.count(); j++) await fold.nth(j).click().catch(() => {});
      await check(page, `today +${i} days`, '#view', hits, errors);
    }
    await page.evaluate(() => { const sh = window.__sh; sh.UI.date = sh.D.today(); sh.render(); });

    await sheets(page, 'week 1', hits, errors);

    // Each step of today's workout, if today has one.
    const gym = page.locator('#view [data-act="gym"]').first();
    if (await gym.count() && await gym.isVisible()) {
      await gym.click();
      await settle(page, 700);
      for (let step = 0; step < 40; step++) {
        const name = (await page.locator('#gym h2').textContent()) || 'step';
        await check(page, `workout step "${name.trim()}"`, '#gym', hits, errors);
        const ws = page.locator('#gym [data-act="wsnext"]');
        if (await ws.count() && await ws.isVisible()) { await ws.click(); await settle(page, 300); continue; }
        const nx = page.locator('#gym [data-act="gnext"]');
        if (!(await nx.count()) || !(await nx.isVisible()) || await nx.isDisabled()) break;
        await nx.click();
        await settle(page, 400);
      }
      await page.locator('#gym [data-act="gclose"]').click();
      await settle(page, 500);
    }

    // Every celebration.
    await page.evaluate(() => {
      const sh = window.__sh, k = sh.D.today();
      const items = sh.ACH.map((a) => ({ type: 'ach', a }))
        .concat(sh.LEVELS.map((x, l) => ({ type: 'level', l })))
        .concat([0, 1, 2, 3].map((w) => ({ type: 'week', w, d: 18, g: 1, p: 0.85 })))
        .concat([1, 5, 10, 25, 50].map((n) => ({ type: 'game', n })))
        .concat([{ type: 'pb', t: '20 m sprint', v: 3.31, d: 0.12 }])
        .concat([{ type: 'wk', ti: 'Leg day + power', d: 6, t: 8, mins: 42, wf: 2, n: 3, sk: 2, k }, { type: 'wk', ti: 'Upper body', d: 8, t: 8, mins: 35, wf: 3, n: 4, sk: 0, k }]);
      sh.celebrate(items, k);
    });
    for (let i = 0; i < 80; i++) {
      if (!(await page.locator('#cel.on').count())) break;
      const h = await page.locator('#cel #celh').textContent().catch(() => 'celebration');
      await check(page, `celebration "${(h || '').replace(/\s+/g, ' ').trim()}"`, '#cel', hits, errors);
      await page.locator('#celgo').click();
      await settle(page, 450);
    }

    await ctx.close();

    // Late in the cycle: the recap slides and the cycle check-in.
    const ctx2 = await browser.newContext({ viewport: vp });
    const p2 = await ctx2.newPage();
    const errors2 = watchErrors(p2);
    await p2.goto(hookedApp());
    await fontsReady(p2);
    await walkOnboarding(p2);
    await settle(p2, 1200);
    await p2.evaluate(() => { const sh = window.__sh; sh.S.cyc[0].start = sh.D.add(sh.D.today(), -24); sh.render(); });
    await settle(p2, 1200);
    await p2.evaluate(() => { const c = document.querySelector('#cel.on #celgo'); if (c) c.click(); });
    await check(p2, 'today, end of cycle', '#view', hits, errors2);
    await p2.evaluate(() => { window.__sh.closeSheet(); window.__sh.wrOpen(); });
    await settle(p2, 900);
    for (let i = 0; i < 15; i++) {
      if (!(await p2.locator('#wrapd:not([hidden])').count())) break;
      await check(p2, `cycle recap slide ${i + 1}`, '#wrapd', hits, errors2);
      const nx = p2.locator('#wrapd [data-act="wrnext"]');
      if (!(await nx.count()) || !(await nx.isVisible())) break;
      await nx.click();
      await settle(p2, 600);
    }
    await sheets(p2, 'week 4', hits, errors2);
    await ctx2.close();

    const n = seen.size; seen.clear();
    console.log(`${vp.width}px: checked ${n} screens`);
    assert.ok(n >= 60, `Only ${n} screens were checked; the walk stopped early`);
    assert.deepEqual([...hits], []);
  });
}
