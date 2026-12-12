// Tactic cards show a small locked card in the corner instead of the "A new card unlocks" line (Dec 11 2026).
const test = require('node:test');
const assert = require('node:assert');
const { APP, WIDTHS, launch, watchErrors, walkOnboarding } = require('./helpers');

let browser;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function dismiss(page) {
  for (let i = 0; i < 5; i++) {
    const g = page.locator('#cel.on button').last();
    if (await g.count() && await g.isVisible()) { await g.click(); await page.waitForTimeout(450); } else break;
  }
}

for (const vp of WIDTHS) {
  test(`tactic card peek icon at ${vp.width}px: no tease line, clear of the text`, async () => {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' });
    // Pin to Fri Dec 11 2026: the default plan has a Tuesday game, so today is a tactic day.
    await ctx.addInitScript(() => { const off = new Date('2026-12-11T15:00:00').getTime() - Date.now(), R = Date;
      class F extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
      window.Date = F; });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    await walkOnboarding(page);
    await page.waitForTimeout(1200);
    await dismiss(page);
    const card = page.locator('#view .hype.pk').first();
    assert.equal(await card.count(), 1, 'A tactic card shows today');
    assert.doesNotMatch(await card.innerText(), /new card/i, 'No "new card" text tease');
    assert.equal(await card.locator('.cpeek[role="img"][aria-label]').count(), 1, 'Peek card with a screen-reader label');
    const r = await card.evaluate((el) => {
      const p = el.querySelector('.cpeek').getBoundingClientRect(), c = el.getBoundingClientRect();
      const gap = (a, b) => Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
      return { inside: p.left >= c.left && p.right <= c.right && p.top >= c.top && p.bottom <= c.bottom,
        gaps: [...el.querySelectorAll('.kick, .hq')].map((t) => {
          // measure the text's own line boxes, not its padded block
          const rg = document.createRange(); rg.selectNodeContents(t);
          return Math.min(...[...rg.getClientRects()].map((q) => gap(p, q)));
        }) };
    });
    assert.ok(r.inside, 'Peek card sits inside the tactic card');
    r.gaps.forEach((g) => assert.ok(g >= 8, `Peek card keeps white space from the text (gap ${g.toFixed(1)}px)`));
    assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
    await ctx.close();
  });
}
