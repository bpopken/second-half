// Safety review (Dec 2026): heart check, Stop and get checked, safer speed tests, 40 to 49 adjustments,
// back after time away, post-game pain site and red flags, sick days, heat note on summer game days.
// Run from the repo root after `python3 build.py`: node --test test/safety.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { hookedApp, KEY, WIDTHS, launch, watchErrors, shortLastLines, fontsReady, walkOnboarding } = require('./helpers');
const { overlaps, squeezedButtons } = require('./layout');

const ctx = { window: {}, console };
vm.createContext(ctx);
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
vm.runInContext(src('data.js') + '\n' + src('engine.js') + '\nthis.ENG=ENG;', ctx);
const E = ctx.ENG;
const G1 = [null, 'league', null, null, null, null, null];
const CY = { start: '2026-12-14', n: 1, intensity: 0, focus: null, plyo: 1, tier: 1 };
function legDay(p, wk) { for (let i = 0; i < 7; i++) { const d = E.build(p, CY, E.add(CY.start, wk * 7 + i)); if (d.role === 'H') return d; } return null; }
const items = (d) => d.sessions.flatMap((s) => s.items);

test('safety: test days add 90% build-ups right before the tries, and 40+ get fewer tries', () => {
  for (const mode of ['futsal', 'small', 'full']) for (const wk of [0, 3]) {
    const young = items(legDay({ mode, games: G1, days: 3, len: 35, equip: 'db', age: '35', spots: [] }, wk));
    const i20 = young.findIndex((x) => x.ex === 'test20');
    assert.ok(i20 > 0, `${mode} wk${wk}: no sprint test`);
    assert.equal(young[i20 - 1].ex, 'accel'); assert.match(young[i20 - 1].dose, /90%/);
    assert.equal(young[i20].dose, 'Best of 3');
    for (const age of ['45', '50']) {
      const old = items(legDay({ mode, games: G1, days: 3, len: 35, equip: 'db', age, spots: [] }, wk));
      assert.equal(old.find((x) => x.ex === 'test20').dose, 'Best of 2');
      assert.equal(old.find((x) => x.ex === 'test5105').dose, '1 each way');
    }
  }
});

test('safety: players 40 to 49 get longer engine rests than players under 40', () => {
  const rest = (age) => { for (let i = 0; i < 7; i++) { const d = E.build({ mode: 'futsal', games: G1, days: 3, len: 35, equip: 'db', age, spots: [] }, CY, E.add(CY.start, 7 + i)); const x = items(d).find((y) => y.ex === 'intervals'); if (x) return +/(\d+) s walking/.exec(x.note)[1]; } return null; };
  assert.ok(rest('45') > rest('35'), `45: ${rest('45')} vs 35: ${rest('35')}`);
  assert.ok(rest('50') > rest('45'));
});

// ---- UI ----
let browser, APPH;
test.before(async () => { browser = await launch(); APPH = hookedApp(); });
test.after(async () => { if (browser) await browser.close(); });

const NOW = '2026-12-16T09:30:00'; // Wednesday, week 1 of the first cycle; Tuesday league game was yesterday
async function start(vp, seed, steps) {
  const c = await browser.newContext({ viewport: vp });
  await c.addInitScript((now) => { const R = Date; const off = new R(now).getTime() - R.now(); class FD extends R { constructor(...a) { if (!a.length) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } } window.Date = FD; }, NOW);
  const page = await c.newPage();
  const errors = watchErrors(page);
  await page.goto(APPH); await fontsReady(page);
  await walkOnboarding(page, steps ? async (name) => { steps.push(name); if (/Heart check/i.test(name)) steps.hits = await layout(page, '#setup', 'heart step'); } : null);
  await page.waitForTimeout(800);
  if (seed) {
    await page.evaluate(([k, sd]) => { const s = JSON.parse(localStorage.getItem(k)); for (const f of Object.keys(sd)) s[f] = typeof sd[f] === 'object' && !Array.isArray(sd[f]) ? Object.assign({}, s[f], sd[f]) : sd[f]; s.updated = Date.now(); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, seed]);
    await page.reload(); await fontsReady(page); await page.waitForTimeout(800);
  }
  for (let i = 0; i < 10 && !(await page.locator('#cel').isHidden()); i++) { await page.click('#celgo'); await page.waitForTimeout(400); }
  return { c, page, errors };
}
async function layout(page, root, where) {
  await page.waitForTimeout(700);
  const hits = [];
  for (const h of await page.evaluate(shortLastLines, root)) hits.push(`${where}: short last line "${h.text}"`);
  for (const o of await page.evaluate(overlaps, root)) hits.push(`${where}: ${o}`);
  for (const s of await page.evaluate(squeezedButtons, root)) hits.push(`${where}: squeezed ${JSON.stringify(s)}`);
  return hits;
}
const legKey = (page) => page.evaluate(() => { const D = window.__sh.D; for (let i = 0; i < 7; i++) { const k = D.add('2026-12-14', i), d = window.__sh.plan(k); if (d && d.role === 'H') return k; } return null; });
const txt = async (l) => (await l.innerText()).replace(/\u00a0/g, ' ');
const hasTests = (page, k) => page.evaluate((k) => window.__sh.plan(k).list.some((x) => x.test), k);

for (const vp of WIDTHS) {
  test(`safety: heart check in onboarding, Today note and test hold at ${vp.width}px`, async () => {
    const steps = [];
    const { c, page, errors } = await start(vp, null, steps);
    assert.ok(steps.some((s) => /Heart check/i.test(s)), 'no heart check step');
    const hits = steps.hits || [];
    const S = await page.evaluate(() => window.__sh.S.heart);
    assert.deepEqual(S.a, [0, 0, 0, 0, 0]);
    const lk = await legKey(page);
    assert.ok(lk && await hasTests(page, lk), 'week 1 leg day should hold the speed tests');
    // a yes holds the tests and shows the doctor note until cleared
    await page.evaluate(() => { const s = window.__sh.S; s.heart = { a: [0, 1, 0, 0, 0], d: '2026-12-16' }; window.__sh.D && 0; });
    await page.evaluate(() => { window.__sh.render(); });
    await page.evaluate(() => { localStorage.setItem('second-half-v1', JSON.stringify(window.__sh.S)); });
    await page.reload(); await fontsReady(page); await page.waitForTimeout(600);
    assert.equal(await hasTests(page, lk), false);
    const note = page.locator('#view .snote', { hasText: 'See a doctor' });
    await note.waitFor();
    hits.push(...await layout(page, '#view', 'today with doctor note'));
    // health data never leaves the device
    const strip = await page.evaluate(() => { const s = JSON.parse(JSON.stringify(window.__sh.S)); s.flags['sick:2026-12-16'] = 1; return window.__sh.stripHealth(s); });
    assert.equal(strip.heart, undefined); assert.equal(strip.flags['sick:2026-12-16'], undefined);
    await note.locator('[data-act=heartok]').click();
    await page.waitForTimeout(400);
    assert.equal(await hasTests(page, lk), true);
    assert.equal(await page.locator('#view .snote', { hasText: 'See a doctor' }).count(), 0);
    // Stop and get checked from the menu, then a sick day
    await page.evaluate(() => window.__sh.stopSheet());
    await page.waitForTimeout(500);
    assert.match(await txt(page.locator('#panel')), /Chest pain, pressure or tightness/);
    hits.push(...await layout(page, '#panel', 'stop sheet'));
    await page.click('#panel [data-act=sick]');
    await page.waitForTimeout(500);
    const today = await page.evaluate(() => { const d = window.__sh.plan('2026-12-16'); return { sick: d.sick, ids: d.sessions.map((s) => s.id) }; });
    assert.equal(today.sick, 1);
    for (const id of ['H', 'E', 'S']) assert.ok(!today.ids.includes(id), 'hard session left on a sick day');
    await page.evaluate(() => window.__sh.heartSheet());
    await page.waitForTimeout(500);
    hits.push(...await layout(page, '#panel', 'heart sheet'));
    assert.deepEqual(hits, []);
    assert.deepEqual(errors, []);
    await c.close();
  });

  test(`safety: post-game pain site and red flags, return after time away at ${vp.width}px`, async () => {
    const { c, page, errors } = await start(vp, { log: { '2026-12-15|game:played': 1 }, flags: { since: '2026-12-14' } });
    const hits = [];
    const ci = page.locator('#view .ci');
    await ci.waitFor();
    await ci.locator('[data-q=legs][data-v="2"]').click();
    await ci.locator('[data-q=sleep][data-v="0"]').click();
    await ci.locator('[data-q=pain][data-v="1"]').click();
    await page.locator('#view .ci [data-act=ciw][data-v=knee]').click();
    await page.locator('#view .ci [data-act=cirf][data-v=swell]').click();
    assert.match(await txt(page.locator('#view .ci .cirf')), /before your next game/);
    hits.push(...await layout(page, '#view .ci', 'check-in with red flags'));
    await page.click('#view .ci [data-act=cisend]');
    await page.waitForTimeout(600);
    const ck = await page.evaluate(() => window.__sh.S.checks['2026-12-15']);
    assert.equal(ck.where, 'knee'); assert.deepEqual(ck.rf, ['swell']);
    const n = page.locator('#view .snote', { hasText: 'Get it checked' });
    await n.waitFor();
    assert.match(await txt(n), /swelling in your knee/);
    assert.equal(await page.evaluate(() => window.__sh.plan('2026-12-17').rd.lvl), 2);
    hits.push(...await layout(page, '#view', 'today with red-flag note'));
    await n.locator('[data-act=rfok]').click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#view .snote', { hasText: 'Get it checked' }).count(), 0);
    // back after 3 weeks away: two Baseline weeks, no tests, lighter lifts
    await page.evaluate(() => { const s = window.__sh.S; s.last = '2026-11-20'; s.ret = {}; s.wt = { squat: [{ d: '2026-11-20', w: 50, u: 'lb', e: 1 }] }; localStorage.setItem('second-half-v1', JSON.stringify(s)); });
    await page.reload(); await fontsReady(page); await page.waitForTimeout(700);
    const back = page.locator('#view .snote', { hasText: 'Welcome back' });
    await back.waitFor();
    assert.match(await txt(back), /away 26 days/);
    hits.push(...await layout(page, '#view', 'today welcome back'));
    const r = await page.evaluate(() => { const k = '2026-12-21', d = window.__sh.plan(k); return { ret: d.ret, tests: d.list.some((x) => x.test), sug: window.__sh.wSug('squat', '2026-12-16') }; });
    assert.equal(r.ret, 1); assert.equal(r.tests, false); assert.equal(r.sug, 45);
    await back.locator('[data-act=retoff]').click();
    await page.waitForTimeout(300);
    assert.ok(!(await page.evaluate(() => window.__sh.plan('2026-12-21').ret)));
    assert.deepEqual(hits, []);
    assert.deepEqual(errors, []);
    await c.close();
  });
}
