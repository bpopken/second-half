// Daily runs (Dec 2026): easy and recovery runs around games, a run card on Today with a run timer
// and an own-app log, and the easy vs hard running chart on the Week tab.
// Run from the repo root after `python3 build.py`: node --test test/runs.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { APP, KEY, WIDTHS, launch, watchErrors, shortLastLines, fontsReady, walkOnboarding } = require('./helpers');
const { overlaps, squeezedButtons } = require('./layout');

// ---- plan rules, straight from the engine ----
const ctx = { window: {}, console };
vm.createContext(ctx);
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
vm.runInContext(src('data.js') + '\n' + src('engine.js') + '\nthis.ENG=ENG;', ctx);
const E = ctx.ENG;
const G1 = [null, 'league', null, null, null, null, null];
const G2 = [null, 'league', null, null, null, 'pickup', null];
const prof = (o) => Object.assign({ mode: 'futsal', games: G1, days: 3, len: 35, equip: 'db', age: '35', spots: [] }, o);
const cyc = { start: '2026-12-07', n: 1 };

test('runs: never the day after a game, recovery run 2 days after, easy later', () => {
  for (const mode of ['futsal', 'small', 'full']) for (const days of [2, 3, 4]) for (const wk of [0, 1, 2, 3]) {
    const p = prof({ mode, days });
    const R = E.runs(p, cyc, E.add(cyc.start, wk * 7));
    const T = E.template(p);
    for (const [i, d] of Object.entries(R.days)) {
      const r = T.roles[i];
      assert.ok(r.k !== 'G' && r.prev >= 2, `${mode} ${days}d: run on ${E.DOW[i]} (${r.k}, prev ${r.prev})`);
      assert.ok(['X', 'U', 'S'].includes(r.k), `${mode}: run on a ${r.k} day`);
      assert.equal(d.t, r.prev === 2 ? 'rec' : 'easy');
      assert.ok(d.m >= 15 && d.m <= 45);
    }
    assert.ok(Object.keys(R.days).length <= 3, 'at most 3 runs a week');
  }
});

test('runs: two games a week means no extra runs; deload goal is lowest', () => {
  assert.equal(Object.keys(E.runs(prof({ games: G2 }), cyc, cyc.start).days).length, 0);
  assert.deepEqual([0, 1, 2, 3].map((w) => E.runs(prof({}), cyc, E.add(cyc.start, w * 7)).goal), [75, 90, 105, 60]);
});

// ---- the screens ----
let browser;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function start(vp) {
  const c = await browser.newContext({ viewport: vp });
  // Sunday Dec 13 2026: an upper-body day five days after the Tuesday game, so it carries an easy run
  await c.addInitScript(() => { const R = Date; const off = new R('2026-12-13T09:30:00').getTime() - R.now(); class FD extends R { constructor(...a) { if (!a.length) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } } window.Date = FD; });
  const page = await c.newPage();
  const errors = watchErrors(page);
  await page.goto(APP); await fontsReady(page); await walkOnboarding(page); await page.waitForTimeout(1200);
  // A Sunday signup now gets a Head start day, which has no run. Start the cycle on Monday Dec 7, as the app did before Head start, so today is a normal Week 1 day.
  await page.evaluate((k) => { const S = JSON.parse(localStorage.getItem(k)); S.cyc[0].start = '2026-12-07'; S.updated = Date.now() + 1000; localStorage.setItem(k, JSON.stringify(S)); }, KEY);
  await page.reload(); await fontsReady(page); await page.waitForTimeout(1200);
  for (let i = 0; i < 8 && !(await page.locator('#cel').isHidden()); i++) { await page.click('#celgo'); await page.waitForTimeout(400); }
  return { c, page, errors };
}
async function layout(page, root, where) {
  await page.waitForTimeout(800);
  const hits = [];
  for (const h of await page.evaluate(shortLastLines, root)) hits.push(`${where}: short last line "${h.text}"`);
  for (const o of await page.evaluate(overlaps, root)) hits.push(`${where}: ${o}`);
  for (const s of await page.evaluate(squeezedButtons, root)) hits.push(`${where}: squeezed ${JSON.stringify(s)}`);
  return hits;
}

for (const vp of WIDTHS) {
  test(`run card, timer, own-app log and week chart at ${vp.width}px`, async () => {
    const { c, page, errors } = await start(vp);
    const hits = [];
    const card = page.locator('#view .runc');
    await card.waitFor();
    assert.match(await card.innerText(), /Easy\srun/);
    assert.match(await page.locator('#view .tmeta').innerText(), /min\seasy\srun/);
    hits.push(...await layout(page, '#view .runc', 'card'));
    // timer
    await page.click('#view [data-act=runstart]');
    await page.waitForTimeout(2200);
    assert.match(await page.locator('[data-rclk]').innerText(), /^0:0[1-3]$/);
    hits.push(...await layout(page, '#view .runc', 'timer'));
    await page.click('#view [data-act=runpause]');
    await page.click('#view [data-act=runlog]'); // under a minute: nothing logged
    assert.equal(await page.locator('#view .rdone').count(), 0);
    // tempo swap: offered on an easy day away from the game, and back
    if (await page.locator('#view [data-act=runtempo]').count()) {
      await page.click('#view [data-act=runtempo]');
      assert.match(await page.locator('#view .runc h3').innerText(), /Tempo\srun/);
      await page.click('#view [data-act=runeasy]');
      assert.match(await page.locator('#view .runc h3').innerText(), /Easy\srun/);
    }
    // own app
    await page.click('#view [data-act=runapp]');
    await page.waitForTimeout(600);
    hits.push(...await layout(page, '#panel', 'own-app sheet'));
    await page.click('[data-act=runvia][data-v=bike]');
    await page.fill('.rmin', '0');
    await page.click('[data-act=runsave]');
    assert.match(await page.locator('#panel .terr').innerText(), /minutes/);
    await page.fill('.rmin', '35');
    await page.click('[data-act=runsave]');
    await page.waitForTimeout(500);
    const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).run, KEY);
    assert.deepEqual(saved, { '2026-12-13': { m: 35, via: 'bike' } });
    assert.match(await page.locator('#view .rdone').innerText(), /35\smin/);
    // week chart
    await page.locator('[data-act=tab][data-v=week]:visible').first().click();
    await page.waitForTimeout(700);
    assert.equal(await page.locator('#view .load').count(), 0, 'old load chart is replaced');
    assert.match(await page.locator('#view .amix .tot').innerText(), /35\s*easy\smin\sdone/);
    hits.push(...await layout(page, '#view .amix', 'week chart'));
    hits.push(...await layout(page, '#view .days', 'week list'));
    // undo
    await page.locator('[data-act=tab][data-v=today]:visible').first().click();
    await page.waitForTimeout(500);
    await page.click('#view [data-act=runundo]');
    assert.equal(await page.evaluate((k) => Object.keys(JSON.parse(localStorage.getItem(k)).run).length, KEY), 0);
    assert.deepEqual(hits, []);
    assert.deepEqual(errors, []);
    await c.close();
  });
}
