// Test-gated tiers (Dec 2026): five tiers unlocked at the cycle check-in by tests, never by time alone.
// Engine rules, state cleaning, the Progress ladder, the check-in tier card and the engine test (Yo-Yo IR1 beeps).
// Run from the repo root after `python3 build.py`: node --test test/tiers.test.js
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
const G2 = [null, 'league', null, null, null, 'pickup', null];
const strip = (d) => JSON.stringify(d.sessions);
const SPR = ['intervals', 'shuttle', 'tempo', 'accel'];
function vol(p, cy, mon) {
  let sets = 0, spr = 0;
  for (let i = 0; i < 7; i++) E.build(p, cy, E.add(mon, i)).sessions.forEach((s) => s.items.forEach((x) => {
    const m = /^(\d+) × /.exec(x.dose || ''); if (!m) return;
    if (SPR.includes(x.ex)) spr += +m[1]; else if (x.ex !== 'warmup') sets += +m[1];
  }));
  return { sets, spr, run: E.runs(p, cy, mon).plan };
}
const profiles = [];
for (const mode of ['futsal', 'small', 'full']) for (const days of [2, 3, 4]) for (const len of [20, 35, 50]) for (const age of ['35', '50']) for (const games of [G1, G2])
  profiles.push({ mode, games, days, len, equip: 'db', age, spots: [] });

test('tiers: Tier 1 is the original plan, and deload weeks never change with tier', () => {
  const base = { start: '2026-12-07', n: 2, intensity: 0, focus: null, plyo: 1 };
  for (const p of profiles) for (let w = 0; w < 4; w++) for (let i = 0; i < 7; i++) {
    const k = E.add(base.start, w * 7 + i);
    assert.equal(strip(E.build(p, Object.assign({}, base, { tier: 1 }), k)), strip(E.build(p, base, k)));
    if (w === 3) for (let t = 2; t <= 5; t++) assert.equal(strip(E.build(p, Object.assign({}, base, { tier: t }), k)), strip(E.build(p, base, k)), `deload changed at tier ${t}`);
  }
});

test('tiers: no tier takes volume away, and Tier 5 always adds some in build weeks', () => {
  for (const p of profiles) for (let t = 1; t < 5; t++) {
    const mon = '2026-12-14';
    const a = vol(p, { start: '2026-12-07', n: 2, tier: t }, mon), b = vol(p, { start: '2026-12-07', n: 2, tier: t + 1 }, mon);
    assert.ok(b.sets >= a.sets && b.spr >= a.spr && b.run >= a.run, `${p.mode} ${p.days}d tier ${t}->${t + 1}`);
  }
  for (const p of profiles) {
    const a = vol(p, { start: '2026-12-07', n: 2, tier: 1 }, '2026-12-14'), b = vol(p, { start: '2026-12-07', n: 2, tier: 5 }, '2026-12-14');
    assert.ok(b.sets + b.spr + b.run > a.sets + a.spr + a.run, `${p.mode} ${p.days}d ${p.len}min: Tier 5 adds nothing`);
  }
});

test('tiers: moving up a tier never makes a load spike worse than the normal cycle', () => {
  // acute:chronic ratio, acute = this week, chronic = 4-week average including it
  const L = (v) => v.sets + v.spr / 2 + v.run / 10;
  let same = 0, up = 0;
  for (const p of profiles) for (let t = 1; t < 5; t++) for (const dt of [0, 1]) {
    const a = { start: '2026-11-09', n: 1, tier: t }, b = { start: '2026-12-07', n: 2, tier: t + dt };
    const hist = [0, 1, 2, 3].map((w) => L(vol(p, a, E.add(a.start, w * 7))));
    for (const w of [0, 1, 2]) {
      const v = L(vol(p, b, E.add(b.start, w * 7))), r = v / ((hist.slice(-3).reduce((x, y) => x + y) + v) / 4);
      if (dt) up = Math.max(up, r); else same = Math.max(same, r);
      hist.push(v);
    }
  }
  assert.ok(up <= same + 0.02, `tier up worst ${up.toFixed(2)} vs same tier ${same.toFixed(2)}`);
  assert.ok(up < 1.35, `tier up worst ratio ${up.toFixed(2)}`);
});

// ---- UI ----
let browser, APPH;
test.before(async () => { browser = await launch(); APPH = hookedApp(); });
test.after(async () => { if (browser) await browser.close(); });

// Saturday Feb 6 2027: week 4 of cycle 3, so the check-in is open.
const NOW = '2027-02-06T09:30:00';
const SEED = {
  cyc: [{ n: 1, start: '2026-11-16', intensity: 0, focus: null, plyo: 1, tier: 2 },
    { n: 2, start: '2026-12-14', intensity: 0, focus: null, plyo: 1, tier: 3 },
    { n: 3, start: '2027-01-11', intensity: 0, focus: null, plyo: 1, tier: 3 }],
  tests: { 2: { base: { d20: 3.5 } }, 3: { base: { d20: 3.44 }, re: { d20: 3.38 } } },
  yy: { '2027-01-20': 1040, '2027-02-03': 1080 },
  wt: { bbsquat: [{ d: '2026-12-01', w: 135, u: 'lb', e: 1 }, { d: '2027-01-28', w: 150, u: 'lb', e: 1 }] },
};
async function start(vp, seed) {
  const c = await browser.newContext({ viewport: vp });
  await c.addInitScript((now) => { const R = Date; const off = new R(now).getTime() - R.now(); class FD extends R { constructor(...a) { if (!a.length) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } } window.Date = FD; }, NOW);
  const page = await c.newPage();
  const errors = watchErrors(page);
  await page.goto(APPH); await fontsReady(page); await walkOnboarding(page); await page.waitForTimeout(1000);
  if (seed) {
    await page.evaluate(([k, sd]) => { const s = JSON.parse(localStorage.getItem(k)); Object.assign(s, sd); s.flags = Object.assign(s.flags || {}, { since: sd.cyc[0].start }); s.updated = Date.now(); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, seed]);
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
const tab = (page, v) => page.locator(`#tabs [data-act=tab][data-v=${v}]`).click();

for (const vp of WIDTHS) {
  test(`tiers: Progress ladder, engine test and check-in card at ${vp.width}px`, async () => {
    const { c, page, errors } = await start(vp, SEED);
    const hits = [];
    await tab(page, 'progress');
    const sec = page.locator('#view .tier');
    await sec.waitFor();
    const txt = await sec.innerText();
    assert.match(txt, /Tier 3\s+Club/i);
    assert.match(txt, /3 of 4 done/);
    assert.match(txt, /1,080/);
    hits.push(...await layout(page, '#view .tier', 'ladder'));
    // engine test sheet, then the beeps: count-in, two misses, adjust, save
    await page.click('#view .tier [data-act=yyopen]');
    await page.waitForTimeout(600);
    hits.push(...await layout(page, '#panel', 'engine sheet'));
    await page.fill('#yyin', '7');
    await page.click('#panel [data-act=yysave]');
    assert.match(await page.locator('#panel .yyman .terr').innerText(), /between 40/);
    await page.click('#panel [data-act=yygo]');
    await page.waitForTimeout(500);
    hits.push(...await layout(page, '.yyx', 'runner ready'));
    await page.click('.yyx [data-act=yygo2]');
    await page.waitForTimeout(3600);
    assert.match(await page.locator('.yyx .kick').innerText(), /Run out|Run back/i);
    hits.push(...await layout(page, '.yyx', 'runner running'));
    await page.click('.yyx [data-act=yymiss]');
    assert.match(await page.locator('.yyx .yywarn').innerText(), /One miss/);
    await page.click('.yyx [data-act=yymiss]');
    assert.match(await page.locator('.yyx .yym').innerText(), /^0/);
    await page.click('.yyx [data-act=yyadj][data-v="40"]');
    await page.click('.yyx [data-act=yyadj][data-v="40"]');
    hits.push(...await layout(page, '.yyx', 'runner result'));
    await page.click('.yyx [data-act=yykeep]');
    await page.waitForTimeout(400);
    const yy = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).yy, KEY);
    assert.equal(yy['2027-02-06'], 80);
    // manual entry hits the gate: Tier 4 unlocks at the check-in
    await page.evaluate(() => window.__sh.go && 0);
    await page.click('#view .tier [data-act=yyopen]');
    await page.waitForTimeout(500);
    await page.fill('#yyin', '1240');
    await page.click('#panel [data-act=yysave]');
    await page.waitForTimeout(400);
    for (let i = 0; i < 6 && !(await page.locator('#cel').isHidden()); i++) { await page.click('#celgo'); await page.waitForTimeout(400); }
    await page.evaluate(() => window.__sh.cycleSheet());
    await page.waitForTimeout(500);
    assert.match(await page.locator('#panel').innerText(), /Answer the questions above/);
    for (const [q, v] of [['legs', 'fresh'], ['sore', 'normal'], ['pain', 'no'], ['focus', 'none']]) await page.click(`#panel [data-act=cc][data-q=${q}][data-v=${v}]`);
    await page.waitForTimeout(400);
    const card = page.locator('#panel .tcard');
    assert.match(await card.innerText(), /Moving up to\s+Tier 4\s+Semi-pro/i);
    hits.push(...await layout(page, '#panel', 'check-in card'));
    // pain holds you back a tier
    await page.click('#panel [data-act=cc][data-q=pain][data-v=yes]');
    await page.waitForTimeout(300);
    assert.match(await page.locator('#panel .tcard').innerText(), /Stepping back to\s+Tier 2/i);
    await page.click('#panel [data-act=cc][data-q=pain][data-v=no]');
    await page.waitForTimeout(300);
    await page.click('#panel [data-act=ccgo]');
    await page.waitForTimeout(600);
    const cyc = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).cyc, KEY);
    assert.equal(cyc[cyc.length - 1].tier, 4);
    assert.match(await page.locator('#panel').innerText(), /Tier 4, Semi-pro/);
    hits.push(...await layout(page, '#panel', 'cycle result'));
    assert.deepEqual(hits, []);
    assert.deepEqual(errors, []);
    await c.close();
  });
}

test('tiers: a new player starts at Tier 1 with time and speed gates, and bad values are cleaned', async () => {
  const { c, page, errors } = await start(WIDTHS[0]);
  await tab(page, 'progress');
  const txt = await page.locator('#view .tier').innerText();
  assert.match(txt, /Tier 1\s+Comeback/i);
  assert.match(txt, /To reach Tier 2/i);
  assert.equal(await page.locator('#view .tier [data-act=yyopen]').count(), 0, 'no engine test at Tier 1');
  await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.cyc[0].tier = 9; s.yy = { '2027-01-01': 1083, bad: 400, '2027-01-02': 99999 }; s.updated = Date.now(); localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await page.reload(); await page.waitForTimeout(800);
  const s = await page.evaluate(() => window.__sh.S);
  assert.equal(s.cyc[0].tier, 5);
  assert.deepEqual(s.yy, { '2027-01-01': 1080 });
  assert.deepEqual(errors, []);
  await c.close();
});
