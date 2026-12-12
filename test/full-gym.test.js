// Full gym day, Light or Intense, with guidance by days to the next game and a recalculated week (Dec 12 2026).
const test = require('node:test');
const assert = require('node:assert');
const { hookedApp, WIDTHS, KEY, launch, watchErrors, walkOnboarding, shortLastLines } = require('./helpers');
const { squeezedButtons, overlaps } = require('./layout');

let browser, seed;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

function clock(iso) {
  return (iso) => { const off = new Date(iso).getTime() - Date.now(), R = Date;
    class F extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
    window.Date = F; };
}
// Futsal, league Tuesday + pickup Wednesday, 4 days, gym. Week 2 of the cycle starts Mon Dec 14.
async function state() {
  if (seed) return seed;
  const ctx = await browser.newContext({ viewport: WIDTHS[0] });
  await ctx.addInitScript(clock(), '2026-12-07T19:00:00');
  const page = await ctx.newPage();
  await page.goto(hookedApp());
  await walkOnboarding(page);
  await page.waitForTimeout(3500);
  seed = await page.evaluate((KEY) => { const s = JSON.parse(localStorage.getItem(KEY));
    s.profile.games = [0, 'league', 'pickup', 0, 0, 0, 0]; s.profile.days = 4; s.profile.equip = 'gym'; s.profile.len = 35;
    s.profile.mx = []; s.cyc[0].start = '2026-12-07'; s.flags.since = '2026-12-07'; s.flags.cuHide = 1;
    for (let d = 7; d < 31; d++) s.flags['cu2026-12-' + String(d).padStart(2, '0')] = 1;
    s.checks['2026-12-16'] = { legs: 0, sleep: 0, pain: 0 };
    s.updated = Date.now(); return JSON.stringify(s); }, KEY);
  await ctx.close();
  return seed;
}
async function open(iso, vp, extra) {
  const st = await state();
  const ctx = await browser.newContext({ viewport: vp || WIDTHS[0], reducedMotion: 'reduce' });
  await ctx.addInitScript(clock(), iso);
  await ctx.addInitScript(([KEY, st, extra]) => { if (!sessionStorage.s) { const s = JSON.parse(st); if (extra) Object.assign(s.flags, extra); localStorage.setItem(KEY, JSON.stringify(s)); sessionStorage.s = 1; } }, [KEY, st, extra || null]);
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(hookedApp());
  await page.waitForTimeout(1500);
  for (let i = 0; i < 6; i++) { const g = page.locator('#cel.on #celgo'); if (await g.count() && await g.isVisible()) { await g.click(); await page.waitForTimeout(400); } else break; }
  return { ctx, page, errors };
}
const nb = (s) => s.replace(/ /g, ' ');

test('guidance follows the days to the next game', async () => {
  const { ctx, page, errors } = await open('2026-12-18T08:00:00');
  // Use the sheet itself for each day: the advice box and which option is off.
  const read = async (k) => { await page.evaluate((k) => { window.__sh.UI.date = k; window.__sh.render(); }, k);
    await page.click('[data-act="fgsheet"]'); await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ t: document.querySelector('#panel .fgadv p b').textContent.replace(/\u00a0/g, ' '),
      rec: (document.querySelector('#panel .fgopt .tag:not(.w)') || { closest: () => null }).closest ? document.querySelector('#panel .fgopt .tag:not(.w)').closest('.fgopt').dataset.v : null,
      off: !!document.querySelector('#panel .fgopt[data-v="i"]:disabled') }));
    await page.evaluate(() => window.__sh.closeSheet()); await page.waitForTimeout(450); return r; };
  assert.deepEqual(await read('2026-12-18'), { t: 'Intense fits today', rec: 'i', off: false }, 'Friday, 4 days out');
  assert.deepEqual(await read('2026-12-20'), { t: 'Light is the better pick', rec: 'l', off: false }, 'Sunday, 2 days out');
  assert.deepEqual(await read('2026-12-21'), { t: 'Game tomorrow: Light only', rec: 'l', off: true }, 'Monday, day before the game');
  assert.equal(await page.locator('[data-act="fgsheet"]').count(), 1);
  await page.evaluate(() => { window.__sh.UI.date = '2026-12-22'; window.__sh.render(); });
  assert.equal(await page.locator('[data-act="fgsheet"]').count(), 0, 'No full gym choice on a game day');
  assert.deepEqual(errors, [], errors.join('\n'));
  await ctx.close();
});

test('intense session, then the week recalculates once it is logged, and the original week can come back', async () => {
  const { ctx, page, errors } = await open('2026-12-18T08:00:00', null, { 'fg:2026-12-18': 'i' });
  const day = (k) => page.evaluate((k) => { const d = window.__sh.plan(k); return { role: d.role, title: d.title, ex: d.list.map((i) => i.ex), run: !!d.run, why: d.fgr ? d.fgr.why.join(' ') : '' }; }, k);
  const fri = await day('2026-12-18');
  assert.equal(fri.title, 'Full gym: Intense');
  assert.deepEqual(fri.ex, ['warmup', 'bbsquat', 'legpress', 'bench', 'rdl', 'legcurl', 'row', 'nordic']);
  assert.equal(fri.run, false, 'No easy run stacked on the gym day');
  let sat = await day('2026-12-19');
  assert.equal(sat.title, 'Leg day + power', 'Nothing recalculates before the workout is logged');
  // log it
  await page.locator('#view [data-act="exfold"]').first().click();
  await page.locator('#view [data-act="sall"]').first().click();
  await page.waitForTimeout(1200);
  for (let i = 0; i < 6; i++) { const g = page.locator('#cel.on #celgo'); if (await g.count() && await g.isVisible()) { await g.click(); await page.waitForTimeout(500); } else break; }
  await page.waitForTimeout(900);
  assert.match(nb(await page.locator('#panel').innerText()), /Your week, recalculated/i, 'Recalculated week sheet opens after Workout complete');
  sat = await day('2026-12-19');
  assert.equal(sat.role, 'E', 'Leg day turns into the running that the gym day replaced');
  assert.ok(!sat.ex.some((e) => ['squat', 'rdl', 'split'].includes(e)), 'No heavy leg lifts the day after');
  assert.match(sat.why, /leg day comes off and today’s repeat sprints move here/);
  const sun = await day('2026-12-20');
  assert.equal(sun.title, 'Bulletproof');
  assert.ok(!sun.ex.includes('pushup') && !sun.ex.includes('row') && sun.ex.includes('copenhagen'), 'Upper body comes off, bulletproof work stays');
  const mon = await day('2026-12-21');
  assert.equal(mon.why, '', 'The primer before the game is untouched');
  await page.click('#panel [data-act="fgkeep"]');
  await page.waitForTimeout(500);
  assert.equal((await day('2026-12-19')).title, 'Leg day + power', 'Keep my original week restores the plan');
  assert.deepEqual(errors, [], errors.join('\n'));
  await ctx.close();
});

test('light the day before a game is a short upper-body session', async () => {
  const { ctx, page, errors } = await open('2026-12-21T08:00:00', null, { 'fg:2026-12-21': 'i' });
  const d = await page.evaluate(() => { const d = window.__sh.plan('2026-12-21'); return { title: d.title, ex: d.list.map((i) => i.ex) }; });
  // Intense is turned off the day before a game, so a stored Intense pick still opens as Light in the sheet.
  await page.click('[data-act="fgsheet"]'); await page.waitForTimeout(500);
  assert.equal(await page.locator('#panel .fgopt[data-v="i"]:disabled').count(), 1);
  await page.click('#panel [data-act="fgset"]'); await page.waitForTimeout(600);
  const l = await page.evaluate(() => { const d = window.__sh.plan('2026-12-21'); return { title: d.title, ex: d.list.map((i) => i.ex) }; });
  assert.equal(l.title, 'Full gym: Light');
  assert.deepEqual(l.ex.filter((e) => !/^mx/.test(e)), ['bbsquat', 'bench', 'row']);
  assert.deepEqual(errors, [], errors.join('\n'));
  await ctx.close();
});

for (const vp of WIDTHS) {
  test(`full gym screens at ${vp.width}px: no stranded words, squeezed buttons or overlaps`, async () => {
    const { ctx, page, errors } = await open('2026-12-18T08:00:00', vp);
    const check = async (root, what) => {
      await page.waitForTimeout(500);
      const s = await page.evaluate(shortLastLines, root);
      assert.deepEqual(s.map((x) => x.text), [], what + ': short last lines');
      assert.deepEqual(await page.evaluate(squeezedButtons, root), [], what + ': squeezed buttons');
      if (overlaps) assert.deepEqual(await page.evaluate(overlaps, root), [], what + ': overlaps');
    };
    await check('#view', 'Today');
    await page.click('[data-act="fgsheet"]');
    await check('#panel', 'Full gym sheet');
    await page.click('#panel [data-act="fgset"]');
    await page.waitForTimeout(700);
    await page.evaluate(() => { const f = document.querySelector('#view details.exfold'); if (f) f.open = true; });
    await check('#view', 'Gym workout');
    await page.locator('#view [data-act="sall"]').first().click();
    await page.waitForTimeout(1200);
    for (let i = 0; i < 6; i++) { const g = page.locator('#cel.on #celgo'); if (await g.count() && await g.isVisible()) { await g.click(); await page.waitForTimeout(500); } else break; }
    await page.waitForTimeout(900);
    await check('#panel', 'Recalculated week sheet');
    await page.click('#panel .btn.blue');
    await page.waitForTimeout(500);
    await page.evaluate(() => { window.__sh.UI.date = '2026-12-19'; window.__sh.UI.moreK = '2026-12-19'; window.__sh.render(); });
    await check('#view', 'Saturday, recalculated');
    assert.match(nb(await page.locator('#view').innerText()), /Recalculated after today’s gym day/);
    assert.deepEqual(errors, [], errors.join('\n'));
    await ctx.close();
  });
}
