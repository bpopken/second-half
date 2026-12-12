// Late-week signup: Thursday to Sunday signups get Head start days, and Week 1 starts the next Monday.
const test = require('node:test');
const assert = require('node:assert');
const { APP, KEY, WIDTHS, launch, watchErrors, fontsReady, walkOnboarding, shortLastLines } = require('./helpers');

function shiftDate(page, iso) {
  return page.addInitScript((target) => {
    const off = new Date(target).getTime() - Date.now(), R = Date;
    class F extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
    window.Date = F;
  }, iso);
}
const nb = (s) => (s || '').replace(/ /g, ' ');

let browser;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function signUp(vp, iso) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await shiftDate(page, iso);
  await page.goto(APP);
  await fontsReady(page);
  await walkOnboarding(page);
  await page.waitForTimeout(2500);
  const S = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  return { ctx, page, errors, S };
}
const tab = async (page, v) => { await page.click(`[data-act=tab][data-v=${v}] >> visible=true`); await page.waitForTimeout(900); };

for (const vp of WIDTHS) {
  test(`Sunday signup at ${vp.width}px: Head start today, Week 1 starts Monday`, async () => {
    const { ctx, page, errors, S } = await signUp(vp, '2026-12-13T10:00:00'); // a Sunday
    assert.equal(S.cyc[0].start, '2026-12-14');
    assert.equal(S.flags.since, '2026-12-13');
    const hits = [];
    const lines = async (name) => { for (const h of await page.evaluate(shortLastLines, '#view')) hits.push(`[${name}] ${h.lastLineWords} word(s): "${h.text}"`); };
    // Today: Head start kicker and the lighter-day note, no speed test reminder
    const kick = nb(await page.locator('.tday .tk').textContent());
    assert.match(kick, /Head start/);
    assert.match(kick, /Week 1 starts tomorrow/);
    assert.ok(await page.locator('.tday .hsnote').isVisible(), 'Head start note is missing');
    assert.equal(await page.locator('text=Speed test still to do').count(), 0, 'Speed test reminder should wait for Week 1');
    const doses = await page.$$eval('.tday ~ * .ds, .it .ds', (els) => els.map((e) => e.textContent));
    for (const d of doses) { const m = /^(\d+) ×/.exec(d.replace(/ /g, ' ')); if (m) assert.ok(+m[1] <= 2, 'Head start dose over 2 sets: ' + d); }
    await lines('Today');
    // Tomorrow is Week 1, Baseline
    await page.click('[data-act=date][data-v="1"]'); await page.waitForTimeout(700);
    assert.match(nb(await page.locator('.tday .tk, .match .kick').first().textContent()), /Week 1 of 4|Matchday/);
    await page.click('[data-act=date][data-v="today"]'); await page.waitForTimeout(700);
    // Week tab: HS tab first and pressed, Head start heading, Week 1 rows below
    await tab(page, 'week');
    assert.equal(await page.locator('.wsel button').count(), 5);
    assert.equal(await page.locator('.wsel button[data-v="-1"]').getAttribute('aria-pressed'), 'true');
    assert.match(nb(await page.locator('.ph h1').textContent()), /Head start/i);
    assert.equal(await page.locator('.days li.day').count(), 8);
    await lines('Week');
    await page.click('.wsel button[data-v="0"]'); await page.waitForTimeout(700);
    assert.match(nb(await page.locator('.ph h1').textContent()), /Week 1/i);
    // Finish every item today: no Week done and no Full Week trophy
    await tab(page, 'today');
    await page.evaluate(() => document.querySelectorAll('[data-act=ck]').forEach((b) => b.click()));
    await page.waitForTimeout(1500);
    const S2 = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
    assert.ok(!S2.ach || !S2.ach.week, 'Full Week fired on a Head start day');
    assert.ok(!Object.keys(S2.flags).some((f) => /^w\d{4}-/.test(f)), 'Week done fired on a Head start day');
    await ctx.close();
    const problems = hits.concat(errors);
    assert.deepEqual(problems, [], problems.join('\n'));
  });
}

test('Thursday signup gets four Head start days', async () => {
  const { ctx, page, errors, S } = await signUp(WIDTHS[0], '2026-12-10T10:00:00');
  assert.equal(S.cyc[0].start, '2026-12-14');
  await tab(page, 'week');
  assert.equal(await page.locator('.days li.day').count(), 11);
  assert.match(nb(await page.locator('.ph p').first().textContent()), /^Four easy days/);
  await ctx.close();
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('Wednesday signup keeps this week as Week 1, no Head start', async () => {
  const { ctx, page, errors, S } = await signUp(WIDTHS[0], '2026-12-09T10:00:00');
  assert.equal(S.cyc[0].start, '2026-12-07');
  assert.match(nb(await page.locator('.tday .tk, .match .kick').first().textContent()), /Week 1 of 4|Matchday/);
  await tab(page, 'week');
  assert.equal(await page.locator('.wsel button').count(), 4);
  await ctx.close();
  assert.deepEqual(errors, [], errors.join('\n'));
});
