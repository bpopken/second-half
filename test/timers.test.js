// Work and rest timers in exercise guides (Dec 2026).
// Ball and bike intervals run fast then rest on their own, round after round.
// Tempo runs, sprints and shuttles: run the rep, tap, and the rest counts down.
// Run from the repo root after `python3 build.py`: node --test test/timers.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');
const { WIDTHS, KEY, launch, watchErrors, shortLastLines } = require('./helpers');
const { overlaps } = require('./layout');

let browser, URL;
test.before(async () => {
  browser = await launch();
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const i = html.lastIndexOf('\n})();');
  const out = path.join(os.tmpdir(), 'second-half-timers.html');
  fs.writeFileSync(out, html.slice(0, i) + '\nwindow.__tm={get TM(){return TM},tSpec:tSpec,UI:UI,go:go};' + html.slice(i));
  URL = pathToFileURL(out).href;
});
test.after(async () => { if (browser) await browser.close(); });

function state(mode) {
  return { v: 1, profile: { age: '45', apps: {}, days: 4, equip: 'gym', games: [null, 'league', 'pickup', null, null, null, null], len: 35, mode, name: '' },
    cyc: [{ n: 1, start: '2026-12-07', intensity: 0, focus: 'strength', light: 'plyo', plyo: 1 }],
    log: {}, checks: {}, over: {}, seen: {}, ach: {}, flags: { since: '2026-12-01', snd: 'off' }, moves: {}, tests: {}, gp: {}, gc: {}, adj: {}, wt: {}, fuel: {}, gl: {},
    ank: {}, srt: {}, mt: {}, tomb: {}, addt: {}, mx: {}, mxp: {}, run: {}, yy: {}, last: '', updated: Date.now() };
}

async function openGuide(vp, mode, ex) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.addInitScript(([k, s]) => {
    const off = new Date('2026-12-11T09:00:00').getTime() - Date.now(), R = Date; // a Friday running day
    class F extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
    window.Date = F;
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', '1'); }
  }, [KEY, JSON.stringify(state(mode))]);
  await page.goto(URL);
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelectorAll('#view details').forEach((d) => { d.open = true; }));
  // the row button can sit under a folded list, so click it in the page
  await page.evaluate((ex) => document.querySelector(`#view [data-act=ex][data-ex=${ex}][data-k]`).click(), ex);
  await page.waitForTimeout(800);
  const ff = (s) => page.evaluate((s) => { window.__tm.TM.end -= s * 1000; }, s);
  const text = async () => (await page.locator('#panel .gtmr').innerText()).replace(/\s+/g, ' ');
  return { ctx, page, errors, ff, text };
}

async function clean(page, errors, where) {
  await page.waitForTimeout(800);
  assert.deepEqual(await page.evaluate(overlaps, '#panel'), [], where + ': overlaps');
  assert.deepEqual(await page.evaluate(shortLastLines, '#panel'), [], where + ': short last lines');
  assert.deepEqual(errors, [], where + ': console errors');
}

for (const vp of WIDTHS) {
  test(`ball intervals run fast then rest on their own at ${vp.width}px`, async () => {
    const { ctx, page, errors, ff, text } = await openGuide(vp, 'futsal', 'intervals');
    const spec = await page.evaluate(() => window.__tm.tSpec({ ex: 'intervals', dose: '6 × 20 s fast', note: '40 s walking rest with the ball.' }));
    assert.deepEqual(spec, { secs: 20, rounds: 6, rest: 40, kind: 'wr' });
    assert.match(await text(), /FAST · ROUND 1 OF \d+.*0:20.*Rest runs on its own/i);
    await clean(page, errors, 'ready');
    await page.locator('#panel .gtmr').click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#panel .gtmr.run').count(), 1);
    await ff(25);
    await page.waitForTimeout(600);
    assert.equal(await page.locator('#panel .gtmr.rest').count(), 1, 'Rest starts by itself');
    assert.match(await text(), /WALK · ROUND 1 OF/i);
    assert.equal(await page.locator('#panel .gtmr .gtr b.on').count(), 1, 'One round dot filled');
    await clean(page, errors, 'rest');
    await ff(45);
    await page.waitForTimeout(600);
    assert.match(await text(), /FAST · ROUND 2 OF/i, 'Next round starts by itself');
    await ctx.close();
  });

  test(`tempo runs: tap after each rep for a rest countdown at ${vp.width}px`, async () => {
    const { ctx, page, errors, ff, text } = await openGuide(vp, 'full', 'tempo');
    assert.match(await text(), /REP 1 OF \d+.*GO.*tap to start 0:\d\d rest/i);
    await clean(page, errors, 'ready');
    await page.locator('#panel .gtmr').click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#panel .gtmr.rest').count(), 1, 'Rest counts down after a tap');
    await ff(120);
    await page.waitForTimeout(600);
    assert.match(await text(), /REP 2 OF.*GO/i, 'Rep 2 is up after the rest');
    await clean(page, errors, 'go');
    await ctx.close();
  });
}

test('more than 12 intervals count every round, and rep doses get no timer', async () => {
  const { ctx, page } = await openGuide(WIDTHS[0], 'futsal', 'intervals');
  const s = (ex, dose, note) => page.evaluate((a) => window.__tm.tSpec({ ex: a[0], dose: a[1], note: a[2] }), [ex, dose, note || '']);
  assert.equal((await s('intervals', '16 × 20 s fast', '45 s walking rest with the ball.')).rounds, 16);
  assert.deepEqual(await s('bikeint', '8 × 20 s hard, 40 s easy'), { secs: 20, rounds: 8, rest: 40, kind: 'wr' });
  assert.equal((await s('accel', '4 × 15 m', 'Full rest between reps.')).rest, 60);
  assert.equal(await s('accel', '3 × 30 m build-ups', 'Walk back.'), null);
  assert.equal(await s('calf', '2 × 12 each leg', 'Slow down, 3 seconds.'), null);
  assert.deepEqual(await s('plank', '3 × 30 s'), { secs: 30, rounds: 3 });
  // Game-pace intervals (no-games weeks): rounds of minutes with a jog between
  assert.deepEqual(await s('fourx4', '4 × 4 min hard, 3 min easy jog between'), { secs: 240, rounds: 4, rest: 180, kind: 'wr' });
  await ctx.close();
});
