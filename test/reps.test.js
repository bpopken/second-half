// Weights and reps logging (Dec 2026, Ben picked B: one line for all sets).
// Weighted lifts log weight, reps per set, sets done and feel. Bodyweight moves log reps only.
// The weight only goes up once every planned set hit its reps. Run after `python3 build.py`:
// node --test test/reps.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { hookedApp, KEY, WIDTHS, launch, watchErrors, shortLastLines, fontsReady, walkOnboarding } = require('./helpers');
const { overlaps, squeezedButtons } = require('./layout');

let browser, APPH;
test.before(async () => { browser = await launch(); APPH = hookedApp(); });
test.after(async () => { if (browser) await browser.close(); });

async function start(vp) {
  const c = await browser.newContext({ viewport: vp });
  await c.addInitScript(() => { const R = Date; const off = new R('2026-12-13T09:30:00').getTime() - R.now(); class FD extends R { constructor(...a) { if (!a.length) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } } window.Date = FD; });
  const page = await c.newPage();
  const errors = watchErrors(page);
  await page.goto(APPH); await fontsReady(page); await walkOnboarding(page); await page.waitForTimeout(1000);
  // a normal Week 1 (Sunday signups get a Head start day otherwise)
  await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.cyc[0].start = '2026-12-07'; s.flags.since = '2026-12-07'; s.updated = Date.now(); localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await page.reload(); await fontsReady(page); await page.waitForTimeout(800);
  for (let i = 0; i < 10 && !(await page.locator('#cel').isHidden()); i++) { await page.click('#celgo'); await page.waitForTimeout(400); }
  return { c, page, errors };
}
async function dismiss(page) { for (let i = 0; i < 10 && !(await page.locator('#cel').isHidden()); i++) { await page.click('#celgo'); await page.waitForTimeout(400); } }
async function layout(page, root, where) {
  await page.waitForTimeout(600);
  const hits = [];
  for (const h of await page.evaluate(shortLastLines, root)) hits.push(`${where}: short last line "${h.text}"`);
  for (const o of await page.evaluate(overlaps, root)) hits.push(`${where}: ${o}`);
  for (const s of await page.evaluate(squeezedButtons, root)) hits.push(`${where}: squeezed ${JSON.stringify(s)}`);
  return hits;
}
// the next leg day, with one weighted lift and one bodyweight move
const legDay = (page) => page.evaluate(() => {
  const sh = window.__sh;
  for (let i = 0; i < 8; i++) {
    const k = sh.D.add('2026-12-13', i), d = sh.plan(k);
    if (!d || d.role !== 'H') continue;
    const items = d.list.filter((x) => x.key);
    const w = items.find((x) => sh.logKind(x) === 'w'), r = items.find((x) => sh.logKind(x) === 'r');
    if (w && r) return { k, w: { key: w.key, ex: w.ex, dose: w.dose }, r: { key: r.key, ex: r.ex, dose: r.dose } };
  }
  return null;
});

for (const vp of WIDTHS) {
  test(`weight and reps sheet, reps-only sheet and gym mode at ${vp.width}px`, async () => {
    const { c, page, errors } = await start(vp);
    const hits = [];
    const L = await legDay(page);
    assert.ok(L, 'a leg day with a weighted lift and a bodyweight move');
    const [ps, pr] = /^(\d+) × (\d+)/.exec(L.w.dose).slice(1).map(Number);
    // weighted
    await page.evaluate((key) => window.__sh.wSheet(key), L.w.key);
    await page.waitForTimeout(500);
    assert.match(await page.locator('#panel .cat').innerText(), /Log weight and reps/);
    assert.equal(await page.inputValue('#panel .rv'), String(pr));
    assert.equal(await page.locator('#panel .wsets [aria-checked=true]').innerText(), String(ps));
    hits.push(...await layout(page, '#panel', 'weighted sheet'));
    await page.fill('#panel .wwv', '40');
    await page.click('#panel [data-act=rstep][data-v="-1"]');
    await page.click('#panel [data-act=wsave]');
    await page.waitForTimeout(500);
    await dismiss(page);
    let s = await page.evaluate(() => window.__sh.S);
    const last = s.wt[L.w.ex].slice(-1)[0];
    assert.deepEqual([last.w, last.r, last.s, last.p, last.t], [40, pr - 1, ps, ps, pr]);
    assert.equal(s.log[L.w.key], 1);
    // missed a rep: the weight stays the same next time, even rated Right
    assert.equal(await page.evaluate(([ex, k]) => window.__sh.wSug(ex, k), [L.w.ex, '2026-12-22']), 40);
    // bodyweight
    await page.evaluate((key) => window.__sh.wSheet(key), L.r.key);
    await page.waitForTimeout(500);
    assert.match(await page.locator('#panel .cat').innerText(), /Log reps/);
    assert.equal(await page.locator('#panel .wwv').count(), 0, 'no weight box for a bodyweight move');
    hits.push(...await layout(page, '#panel', 'reps sheet'));
    await page.click('#panel [data-act=wsave]');
    await page.waitForTimeout(500);
    await dismiss(page);
    s = await page.evaluate(() => window.__sh.S);
    const rl = s.rp[L.r.ex].slice(-1)[0];
    const [rps, rpr] = /^(\d+) × (\d+)/.exec(L.r.dose).slice(1).map(Number);
    assert.deepEqual([rl.r, rl.s], [rpr, rps]);
    // a clean session means one more rep next time
    assert.equal(await page.evaluate(([ex, k, d]) => window.__sh.rSug(ex, k, { p: d[0], t: d[1] }), [L.r.ex, '2026-12-22', [rps, rpr]]), rpr + 1);
    // the row chips now show what was logged
    await page.evaluate((k) => { window.__sh.UI.date = k; window.__sh.render(); }, L.k);
    await page.waitForTimeout(500);
    const chips = await page.evaluate(() => [...document.querySelectorAll('#view .wchip.on')].map((b) => b.textContent.replace(/\u00a0/g, ' ')));
    assert.ok(chips.some((t) => /40 lb × \d+ × \d+/.test(t)), chips.join(' | '));
    assert.ok(chips.some((t) => /\d+ × \d+ reps/.test(t)), chips.join(' | '));
    // gym mode shows the same box and saves on Done
    await page.evaluate((k) => window.__sh.openGym(k), L.k);
    await page.waitForTimeout(600);
    for (let i = 0; i < 20 && !(await page.locator('#gym .wbox[data-kind=w]').count()); i++) { await page.click('#gym [data-act=gnext]'); await page.waitForTimeout(250); }
    assert.equal(await page.locator('#gym .wbox .two').count(), 1);
    hits.push(...await layout(page, '#gym', 'gym weighted'));
    assert.deepEqual(hits, []);
    assert.deepEqual(errors, []);
    await c.close();
  });
}

test('weights and reps: bad values are cleaned and old entries keep working', async () => {
  const { c, page, errors } = await start(WIDTHS[0]);
  await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.wt = { squat: [{ d: '2026-11-30', w: 35, u: 'lb', e: 1 }, { d: '2026-12-01', w: 35, u: 'lb', e: 1, r: 999, s: 3 }] }; s.rp = { nordic: [{ d: '2026-12-01', r: 4, s: 2, e: 1 }, { d: 'x', r: 3 }, { d: '2026-12-02', r: 0 }], 'Bad Id!': [{ d: '2026-12-01', r: 3 }] }; s.updated = Date.now(); localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await page.reload(); await page.waitForTimeout(800);
  const s = await page.evaluate(() => window.__sh.S);
  assert.deepEqual(s.wt.squat[0], { d: '2026-11-30', w: 35, u: 'lb', e: 1, dl: false });
  assert.equal(s.wt.squat[1].r, undefined);
  assert.equal(s.wt.squat[1].s, 3);
  assert.deepEqual(Object.keys(s.rp), ['nordic']);
  assert.deepEqual(s.rp.nordic, [{ d: '2026-12-01', r: 4, s: 2, e: 1 }]);
  // an old entry with no reps still steps the weight up from feel alone
  assert.equal(await page.evaluate(() => window.__sh.wSug('squat', '2026-12-14')), 40);
  assert.deepEqual(errors, []);
  await c.close();
});
