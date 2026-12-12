// Week-by-week game days (Dec 2026): players whose games change pick "Changes weekly" in onboarding or
// Settings, get a Sunday card on Today that opens a sheet with a live preview of the reshaped week, and
// everyone else gets a quiet Sunday row to change just next week's games.
// Run from the repo root after `python3 build.py`: node --test test/weekly-games.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { APP, KEY, WIDTHS, launch, watchErrors, shortLastLines, fontsReady, walkOnboarding } = require('./helpers');
const { overlaps, squeezedButtons } = require('./layout');

// ---- engine ----
const ctx = { window: {}, console };
vm.createContext(ctx);
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
vm.runInContext(src('data.js') + '\n' + src('engine.js') + '\nthis.ENG=ENG;', ctx);
const E = ctx.ENG;
const N = null, L = 'league', P = 'pickup';
const prof = (o) => Object.assign({ mode: 'futsal', days: 3, len: 35, equip: 'db', age: '35', spots: [] }, o);

test('engine: a repeating week plans exactly as before (distances wrap inside the week)', () => {
  for (let m = 0; m < 3 ** 7; m++) {
    const g = []; let x = m;
    for (let i = 0; i < 7; i++) { g.push([N, L, P][x % 3]); x = Math.floor(x / 3); }
    const gi = g.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    for (const days of [2, 3, 4]) {
      const T = E.template(prof({ games: g, days }));
      T.roles.forEach((r, i) => {
        if (r.k === 'G') return;
        let prev = 99, next = 99;
        gi.forEach((q) => { prev = Math.min(prev, (i - q + 7) % 7 || 7); next = Math.min(next, (q - i + 7) % 7 || 7); });
        assert.equal(r.prev, prev); assert.equal(r.next, next);
      });
    }
  }
});

test('engine: looks across week edges when weeks differ', () => {
  // One Thursday game, and next week starts with a Monday game: Sunday is a primer, not leg day.
  const p = prof({ games: [N, N, N, L, N, N, N], gprev: [N, L, N, N, N, P, N], gnext: [L, N, P, N, N, N, L] });
  const T = E.template(p);
  assert.equal(T.roles[6].k, 'P');
  assert.equal(T.roles[0].prev, 2, 'Monday is two days after last Saturday');
  assert.notEqual(E.template(prof({ games: p.games })).roles[6].k, 'P', 'the old wrap-around would not see the Monday game');
  // A Sunday game last week makes Monday a recovery day.
  assert.equal(E.template(prof({ games: [N, N, N, L, N, N, N], gprev: [N, N, N, N, N, N, L] })).roles[0].k, 'R');
});

test('engine: a week with no games gets one game-pace session, kept clear of hard days and games', () => {
  const pats = [];
  for (let m = 1; m < 3 ** 7; m++) { const g = []; let x = m; for (let i = 0; i < 7; i++) { g.push([N, L, P][x % 3]); x = Math.floor(x / 3); } pats.push(g); }
  const empty = [N, N, N, N, N, N, N], cyc = { start: '2026-12-07', n: 1 };
  let placed = 0;
  for (const u of pats) for (const days of [2, 3, 4]) {
    const p = prof({ games: empty, gprev: u, gnext: u, usual: u, gz: true, days });
    const R = E.template(p).roles, q = R.findIndex((r) => r.k === 'Q');
    assert.equal(R.filter((r) => r.k === 'Q').length <= 1, true);
    if (q < 0) continue;
    placed++;
    assert.ok(R.some((r) => r.k === 'H'), 'leg day still fits');
    assert.ok(R[q].prev >= 2 && R[q].next >= 2, 'not next to a game');
    R.forEach((r, i) => { if (r.k === 'H' || r.k === 'E') assert.ok(Math.abs(i - q) >= 2, 'not next to leg day or sprints'); });
    const run = E.runs(p, cyc, '2026-12-14');
    assert.ok(!run.days[q + 1], 'no run the day after');
    // Week 2 builds it; the deload week (week 4) rests instead.
    assert.equal(E.build(p, cyc, E.add('2026-12-14', q)).title, 'Game-pace intervals');
    assert.equal(E.build(p, cyc, E.add('2026-12-28', q)).role, 'X');
  }
  // Busy neighbouring weeks can leave no safe day; a one-game player always gets it.
  assert.ok(placed > 3000, 'placed in most weeks: ' + placed);
  for (let i = 0; i < 7; i++) for (const days of [2, 3, 4]) { const u = [N, N, N, N, N, N, N]; u[i] = L; assert.ok(E.template(prof({ games: [N, N, N, N, N, N, N], gprev: u, gnext: u, usual: u, gz: true, days })).roles.some((r) => r.k === 'Q'), 'one game on ' + i + ', ' + days + ' days'); }
  // Players with no usual games are unchanged.
  for (const days of [2, 3, 4]) assert.ok(!E.template(prof({ games: empty, days })).roles.some((r) => r.k === 'Q'));
  // A usual league day is preferred when it is free.
  assert.equal(E.template(prof({ games: empty, usual: [N, N, N, N, N, L, N], gprev: [N, N, N, N, N, L, N], gnext: [N, N, N, N, N, L, N], gz: true })).roles[5].k, 'Q');
});

// ---- screens ----
let browser;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function at(vp, iso, seed) {
  const c = await browser.newContext({ viewport: vp });
  await c.addInitScript((iso) => { const R = Date; const off = new R(iso).getTime() - R.now(); class FD extends R { constructor(...a) { if (!a.length) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } } window.Date = FD; }, iso);
  if (seed) await c.addInitScript(([k, st]) => { if (!sessionStorage.seeded) { localStorage.setItem(k, st); sessionStorage.seeded = 1; } }, [KEY, seed]);
  const page = await c.newPage();
  const errors = watchErrors(page);
  return { c, page, errors };
}
async function settle(page) {
  await page.waitForTimeout(1200);
  for (let i = 0; i < 8 && !(await page.locator('#cel').isHidden()); i++) { await page.click('#celgo'); await page.waitForTimeout(400); }
}
async function layout(page, root, where) {
  await page.waitForTimeout(700);
  const hits = [];
  for (const h of await page.evaluate(shortLastLines, root)) hits.push(`${where}: short last line "${h.text}"`);
  for (const o of await page.evaluate(overlaps, root)) hits.push(`${where}: ${o}`);
  // Day tiles stack the day, the date and the game type on three rows by design; only overflow counts for them.
  for (const s of await page.evaluate(squeezedButtons, root)) if (s.overflow || !/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d+\b/.test(s.text)) hits.push(`${where}: squeezed ${JSON.stringify(s)}`);
  return hits;
}
const norm = (t) => t.replace(/\u00a0/g, ' ');
const state = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
// Onboarding on Monday Dec 7 2026. weekly: pick "Changes weekly" on the games step.
async function onboard(vp, weekly, hits) {
  const { c, page, errors } = await at(vp, '2026-12-07T19:00:00');
  await page.goto(APP); await fontsReady(page);
  await walkOnboarding(page, async (name) => {
    if (!/When are your games/i.test(name)) return;
    if (weekly) {
      await page.click('#setup [data-act=set][data-f=sched][data-v=weekly]');
      await page.waitForTimeout(500);
      assert.match(norm(await page.locator('#setup .gwl').innerText()), /This week\s+Dec 7 to 13/);
      assert.equal(await page.locator('#setup .gwk button').count(), 7);
    }
    hits.push(...await layout(page, '#setup', 'onboarding games ' + (weekly ? 'weekly' : 'fixed')));
  });
  await settle(page);
  const st = await state(page);
  await c.close();
  assert.deepEqual(errors, []);
  return JSON.stringify(st);
}

for (const vp of WIDTHS) {
  test(`changes weekly: onboarding, Sunday card, live preview sheet and settings at ${vp.width}px`, async () => {
    const hits = [];
    const seed = await onboard(vp, true, hits);
    const s0 = JSON.parse(seed);
    assert.equal(s0.profile.sched, 'weekly');
    assert.deepEqual(Object.keys(s0.profile.gw), ['2026-12-07']);
    // Sunday Dec 13: next week is not set yet, so Today asks.
    const { c, page, errors } = await at(vp, '2026-12-13T18:00:00', seed);
    await page.goto(APP); await fontsReady(page); await settle(page);
    const card = page.locator('#view .gwc');
    await card.waitFor();
    assert.match(norm(await card.innerText()), /Next week · Dec 14 to 20/i);
    assert.equal(await page.locator('#view .gwrow').count(), 0, 'no Sunday row until next week is set');
    hits.push(...await layout(page, '#view .gwc', 'Today card'));
    const before = norm(await page.locator('#view .upnext b').innerText());
    // Tapping Thursday opens the sheet with Thursday as a league game, and the preview follows.
    await page.click('#view .gwc [data-act=gwopen][data-i="3"]');
    await page.waitForTimeout(600);
    assert.match(norm(await page.locator('#panel .gwh').innerText()), /Set next week/i);
    assert.equal(await page.locator('#panel [data-act=gwtap][data-i="3"]').getAttribute('data-g'), 'league');
    assert.match(norm(await page.locator('#panel .gwpv li').nth(3).innerText()), /League game/);
    // Clear the copied Tuesday game (pickup -> none).
    if ((await page.locator('#panel [data-act=gwtap][data-i="1"]').getAttribute('data-g')) === 'pickup') await page.click('#panel [data-act=gwtap][data-i="1"]');
    else { await page.click('#panel [data-act=gwtap][data-i="1"]'); await page.click('#panel [data-act=gwtap][data-i="1"]'); }
    assert.doesNotMatch(norm(await page.locator('#panel .gwpv li').nth(1).innerText()), /game/i);
    hits.push(...await layout(page, '#panel', 'weekly sheet'));
    await page.click('#panel [data-act=gwsave]');
    await page.waitForTimeout(700);
    const s1 = await state(page);
    assert.deepEqual(s1.profile.gw['2026-12-14'], [{ from: '2026-12-14', g: [N, N, N, L, N, N, N] }]);
    assert.equal(await page.locator('#view .gwc').count(), 0, 'card goes away once next week is set');
    assert.notEqual(norm(await page.locator('#view .upnext b').innerText()), before, 'tomorrow reshapes');
    assert.match(norm(await page.locator('#view .gwrow').innerText()), /League Thu/);
    hits.push(...await layout(page, '#view .gwrow', 'Sunday row'));
    // Settings: this week (past days locked) and next week.
    await page.evaluate(() => document.querySelector('#gear').click());
    await page.waitForTimeout(400);
    await page.click('[data-act=medit]');
    await page.waitForTimeout(700);
    assert.equal(await page.locator('#view .gwk').count(), 2);
    assert.equal(await page.locator('#view .gwk').first().locator('button:disabled').count(), 6, 'Mon to Sat are behind us');
    hits.push(...await layout(page, '#view .set', 'settings weekly'));
    // Next week: add a Saturday pickup straight from Settings.
    await page.click('#view .gwk >> nth=1 >> [data-i="5"]');
    await page.waitForTimeout(400);
    assert.deepEqual((await state(page)).profile.gw['2026-12-14'][0].g, [N, N, N, L, N, L, N]);
    // Back to same every week: future weeks are dropped, this week's games become the usual days.
    await page.click('#view [data-act=set][data-f=sched][data-v=fixed]');
    await page.waitForTimeout(500);
    const s2 = await state(page);
    assert.equal(s2.profile.sched, undefined);
    assert.equal(s2.profile.gw['2026-12-14'], undefined);
    assert.equal(await page.locator('#view .gwk').count(), 0);
    assert.deepEqual(hits, []);
    assert.deepEqual(errors, []);
    await c.close();
  });

  test(`same every week: Sunday row changes just next week at ${vp.width}px`, async () => {
    const hits = [];
    const seed = await onboard(vp, false, hits);
    const { c, page, errors } = await at(vp, '2026-12-13T18:00:00', seed);
    await page.goto(APP); await fontsReady(page); await settle(page);
    assert.equal(await page.locator('#view .gwc').count(), 0, 'no weekly card for same-every-week players');
    const row = page.locator('#view .gwrow');
    assert.match(norm(await row.innerText()), /Next week · Pickup Tue[\s\S]*Change game schedule\?/);
    await row.click();
    await page.waitForTimeout(600);
    assert.match(norm(await page.locator('#panel .gwh').innerText()), /Different games\s*next week/i);
    assert.match(norm(await page.locator('#panel .gwonce').innerText()), /Just for Dec 14 to 20/);
    await page.click('#panel [data-act=gwtap][data-i="1"]'); // pickup -> none
    await page.click('#panel [data-act=gwtap][data-i="3"]'); // Thursday league
    hits.push(...await layout(page, '#panel', 'one-week sheet'));
    await page.click('#panel [data-act=gwsave]');
    await page.waitForTimeout(600);
    let s = await state(page);
    assert.deepEqual(s.profile.games, [N, P, N, N, N, N, N], 'usual days unchanged');
    assert.deepEqual(s.profile.gw['2026-12-14'][0].g, [N, N, N, L, N, N, N]);
    assert.match(norm(await row.innerText()), /\(changed\)[\s\S]*League Thu/);
    // No games at all next week: one game-pace session appears in its place.
    await row.click(); await page.waitForTimeout(500);
    await page.click('#panel [data-act=gwtap][data-i="3"]'); await page.click('#panel [data-act=gwtap][data-i="3"]'); // league -> pickup -> none
    assert.match(norm(await page.locator('#panel .gwpv').innerText()), /Game-pace intervals/);
    hits.push(...await layout(page, '#panel', 'no-games sheet'));
    await page.click('#panel [data-act=gwsave]'); await page.waitForTimeout(600);
    await page.locator('[data-act=tab][data-v=week]:visible').first().click(); await page.waitForTimeout(600);
    await page.click('#view [data-act=week][data-v="1"]'); await page.waitForTimeout(700);
    const qrow = page.locator('#view li.day', { hasText: 'Game-pace intervals' });
    assert.equal(await qrow.count(), 1);
    await qrow.locator('button').first().click(); await page.waitForTimeout(700);
    assert.match(norm(await page.locator('#view .tday').innerText()), /Game-pace intervals/i);
    hits.push(...await layout(page, '#view', 'game-pace day'));
    await page.locator('[data-act=tab][data-v=today]:visible').first().click(); await page.waitForTimeout(600);
    // Keep usual days undoes it.
    await row.click(); await page.waitForTimeout(500);
    await page.click('#panel [data-act=gwkeep]'); await page.waitForTimeout(500);
    s = await state(page);
    assert.equal((s.profile.gw || {})['2026-12-14'], undefined);
    assert.deepEqual(hits, []);
    assert.deepEqual(errors, []);
    await c.close();
  });
}
