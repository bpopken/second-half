// Second Half checks. Run from the repo root after `python3 build.py`:
//   node --test test/
// Needs the `playwright` package and network access to Google Fonts
// (wrap checks are only meaningful with the real fonts).
const test = require('node:test');
const assert = require('node:assert/strict');
const { APP, KEY, WIDTHS, launch, watchErrors, claudeMock, shortLastLines, fontsReady, walkOnboarding } = require('./helpers');
const { squeezedButtons, overlaps } = require('./layout');

// The app keeps the last words of a line together with no-break spaces. Compare text as a
// reader sees it: treat those as plain spaces.
const nb = (x) => (typeof x === 'string' ? x.replace(/\u00a0/g, ' ') : x);
const rawMatch = assert.match, rawEqual = assert.equal;
assert.match = (s, re, m) => rawMatch(nb(s), re, m);
assert.equal = (a, b, m) => rawEqual(nb(a), nb(b), m);

// Fields that must never leave the device (see HANDOVER.md, Privacy).
const HEALTH_KEYS = ['checks', 'gl', 'srt', 'ank', 'mx', 'mxp'];

function healthLeaks(data) {
  const leaks = [];
  HEALTH_KEYS.forEach((k) => { if (k in data) leaks.push(k); });
  if (data.profile && 'spots' in data.profile) leaks.push('profile.spots');
  Object.keys(data.flags || {}).forEach((f) => { if (f.startsWith('q:')) leaks.push('flags.' + f); });
  ['tomb', 'addt'].forEach((t) => Object.keys(data[t] || {}).forEach((x) => {
    if (HEALTH_KEYS.includes(x.split('|')[0])) leaks.push(t + '.' + x);
  }));
  return leaks;
}

// Move the page's calendar to a fixed day while the clock keeps ticking, so tests that need
// a particular kind of workout today do not depend on the real date.
function shiftDate(page, iso) {
  return page.addInitScript((target) => {
    const off = new Date(target).getTime() - Date.now(), R = Date;
    class F extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
    window.Date = F;
  }, iso);
}

let browser;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

for (const vp of WIDTHS) {
  test(`onboarding at ${vp.width}px: no 1 or 2 word last lines, no overlaps, no console errors`, async () => {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    assert.ok(await fontsReady(page), 'Barlow Condensed and Inter did not load, so line wraps cannot be checked');
    await page.waitForTimeout(800);
    const hits = [];
    const check = async (name) => {
      for (const h of await page.evaluate(shortLastLines, '#setup')) hits.push(`[${name}] ${h.lastLineWords} word(s): "${h.text}"`);
      for (const o of await page.evaluate(overlaps, '#setup')) hits.push(`[${name}] ${o}`);
    };
    await check('Welcome');
    // Welcome CTA must be visible without scrolling.
    const box = await page.locator('#setup .cta [data-act="snext"]').boundingBox();
    assert.ok(box && box.y + box.height <= vp.height, `Welcome button is below the fold at ${vp.width}x${vp.height}`);
    await walkOnboarding(page, check);
    await page.waitForTimeout(2000);
    assert.ok(await page.locator('#app').isVisible(), 'App did not open after onboarding');
    await ctx.close();
    const problems = hits.concat(errors);
    assert.deepEqual(problems, [], problems.join('\n'));
  });
}

test('main tabs open with no console errors', async () => {
  const ctx = await browser.newContext({ viewport: WIDTHS[0] });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(2000);
  const tabs = await page.locator('#tabs [data-act="tab"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-v')));
  assert.ok(tabs.length >= 2, 'Expected bottom tabs');
  for (const v of tabs) {
    await page.click(`#tabs [data-act="tab"][data-v="${v}"]`);
    await page.waitForTimeout(700);
  }
  await page.click('#gear');
  await page.waitForTimeout(400);
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('tapping the Tomorrow row opens the next day, from its label or its title, at every width', async () => {
  const ctx = await browser.newContext({ viewport: WIDTHS[0], hasTouch: true });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(2000);
  const today = await page.locator('#view button.upnext').getAttribute('data-v');
  // Tap the "Tomorrow" label, then the session title under it, then the arrow, at each phone width.
  for (const vp of WIDTHS) {
    for (const part of ['.mut', 'b', '.chev']) {
      await page.setViewportSize(vp);
      await page.click('#tabs [data-act="tab"][data-v="today"]');
      await page.waitForTimeout(500);
      const row = page.locator('#view button.upnext');
      await row.scrollIntoViewIfNeeded();
      assert.equal(await row.getAttribute('data-v'), today);
      assert.match(await row.locator('.mut').textContent(), /^Tomorrow$/);
      const title = (await row.locator('b').textContent()).trim();
      const box = await row.locator(part).boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      // Nothing (tab bar, toast, other card) may sit on top of the row where it is tapped.
      const hit = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return !!(e && e.closest('button.upnext')); }, [x, y]);
      assert.ok(hit, `${vp.width}px: the ${part} part of the Tomorrow row is covered`);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(600);
      assert.match(await page.locator('#view .datenav .dl').textContent(), /^Tomorrow/, `${vp.width}px: tapping ${part} should land on tomorrow`);
      assert.ok((await page.evaluate(() => window.scrollY)) < 5, 'Should scroll to the top of the day');
      assert.ok((await page.locator('#view').textContent()).toUpperCase().includes(title.toUpperCase()), 'Tomorrow should show its session: ' + title);
      // The next row now points one day further on.
      const next = await page.locator('#view button.upnext').getAttribute('data-v');
      assert.equal(new Date(next) - new Date(today), 86400000);
    }
  }
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('focus-first day: use my own plan, generic and only on matching days', async () => {
  const ctx = await browser.newContext({ viewport: WIDTHS[0] });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(2000);
  const LABEL = { H: 'strength', Hm: 'strength', mH: 'strength', mHm: 'strength', E: 'running', mE: 'running', S: 'dribbling' };
  let found = null;
  for (let i = 0; i < 14; i++) {
    const info = await page.evaluate(() => {
      const b = document.querySelector('#view .appgo');
      const sids = [...document.querySelectorAll('#view .sess')].map((x) => x.getAttribute('data-sid'));
      return { btn: b && b.textContent.trim(), sid: b && b.getAttribute('data-sid'), sids, fold: !!document.querySelector('#view details.exfold'), open: !!document.querySelector('#view details.exfold[open]') };
    });
    const relevant = info.sids.filter((x) => LABEL[x]);
    if (info.btn) {
      assert.equal(info.btn, `Use my ${LABEL[info.sid]} plan today`, 'Button must name a generic plan for that day');
      assert.ok(relevant.includes(info.sid));
      assert.ok(info.fold && !info.open, 'Exercise list should start folded');
      if (!found && LABEL[info.sid] === 'strength') found = await page.evaluate(() => document.querySelector('#view .appgo').getAttribute('data-d'));
    } else {
      assert.deepEqual(relevant, [], 'Days with strength, running or ball work should offer the own-plan button');
    }
    await page.click('#view .datenav [data-act="date"][data-v="1"]');
    await page.waitForTimeout(250);
  }
  assert.ok(found, 'Expected a strength day in the next two weeks');
  await page.click('#view .datenav [data-v="today"]').catch(() => {});
  await page.evaluate((d) => { const b = document.createElement('button'); b.setAttribute('data-act', 'day'); b.setAttribute('data-v', d); document.querySelector('#view').appendChild(b); b.click(); }, found);
  await page.waitForTimeout(400);
  // Folded list opens on tap.
  await page.click('#view details.exfold > summary');
  assert.ok(await page.locator('#view details.exfold[open]').count(), 'Tapping the summary opens the list');
  // Sheet: generic wording, add-on on by default.
  await page.click('#view .appgo');
  await page.waitForTimeout(400);
  const sheetText = (await page.locator('#panel').innerText()).replace(/\u00a0/g, ' '); // guides bind their last words with no-break spaces
  assert.match(sheetText, /Use your own plan today/i);
  assert.match(sheetText, /strength plan/);
  assert.equal(await page.getAttribute('#panel .apptog', 'aria-pressed'), 'true');
  await page.click('#panel [data-act="appuse"]');
  await page.waitForTimeout(500);
  assert.match(await page.locator('#view .appc').innerText(), /Your strength plan/);
  // Done with my plan counts as done.
  await page.click('#view [data-act="appdone"]');
  await page.waitForTimeout(400);
  const logged = await page.evaluate((k) => Object.keys(JSON.parse(localStorage.getItem(k)).log).filter((x) => /:appstr$/.test(x)), KEY);
  assert.equal(logged.length, 1, 'Own-plan session should be logged as done');
  assert.ok(await page.locator('#view .appc .okc').count(), 'Card shows done');
  // Survives a reload, then switches back.
  await page.reload();
  await page.waitForTimeout(1200);
  await page.evaluate((d) => { const b = document.createElement('button'); b.setAttribute('data-act', 'day'); b.setAttribute('data-v', d); document.querySelector('#view').appendChild(b); b.click(); }, found);
  await page.waitForTimeout(400);
  assert.ok(await page.locator('#view .appc').count(), 'Own-plan choice should persist');
  await page.click('#view .tgo [data-act="appoff"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#view .appc').count(), 0);
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

for (const vp of WIDTHS) {
  test(`buttons are never squeezed or covered by other text or buttons at ${vp.width}px`, async () => {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    await fontsReady(page);
    await walkOnboarding(page);
    await page.waitForTimeout(1500);
    // A pain check after yesterday's game brings up the "Rolled an ankle?" card.
    await page.evaluate((k) => {
      const S = JSON.parse(localStorage.getItem(k));
      const d = new Date(); d.setDate(d.getDate() - 1);
      S.checks[d.toISOString().slice(0, 10)] = { legs: 2, sleep: 1, pain: 1 };
      S.updated = Date.now();
      localStorage.setItem(k, JSON.stringify(S));
    }, KEY);
    await page.reload();
    await page.waitForTimeout(1500);
    assert.ok(await page.locator('#view .note:has-text("Rolled an ankle?")').count(), 'Ankle card should show');
    const hits = [];
    const scan = async (where) => {
      for (const x of await page.evaluate(squeezedButtons, 'body')) hits.push(`[${where}] "${x.text}" ${x.width}px, ${x.lines} lines${x.overflow ? ', spills out' : ''}`);
      for (const o of await page.evaluate(overlaps, 'body')) hits.push(`[${where}] ${o}`);
    };
    await scan('today');
    for (let i = 1; i <= 10; i++) {
      await page.click('#view .datenav [data-act="date"][data-v="1"]');
      await page.waitForTimeout(200);
      await page.evaluate(() => document.querySelectorAll('#view details').forEach((d) => { d.open = true; }));
      await scan('day +' + i);
    }
    for (const v of await page.locator('#tabs [data-act="tab"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-v')))) {
      await page.click(`#tabs [data-act="tab"][data-v="${v}"]`);
      await page.waitForTimeout(400);
      await scan('tab ' + v);
    }
    await ctx.close();
    const problems = [...new Set(hits)].concat(errors);
    assert.deepEqual(problems, [], problems.join('\n'));
  });
}

test('gym access today switches to gym versions for that day, one button per exercise', async () => {
  const ctx = await browser.newContext({ viewport: WIDTHS[0] });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(1500);
  for (let i = 0; i < 14 && !(await page.locator('#view .gympill').count()); i++) {
    await page.click('#view .datenav [data-act="date"][data-v="1"]');
    await page.waitForTimeout(200);
  }
  const pill = page.locator('#view .gympill');
  assert.match(await pill.innerText(), /I have gym access today/);
  await page.click('#view .gympill');
  await page.waitForTimeout(300);
  assert.match(await page.locator('#view .gympill').innerText(), /Gym today/);
  const open = async () => { if (!(await page.locator('#view details.exfold[open]').count())) await page.click('#view details.exfold > summary'); };
  await open();
  const lp = page.locator('#view .item:has-text("Leg press")');
  assert.equal(await lp.count(), 1, 'Goblet squat should become Leg press');
  // One button flips it to equipment-free, and the same spot flips it back.
  await lp.locator('.swb').click();
  await page.waitForTimeout(300);
  await open();
  const free = page.locator('#view .item:has(.ftag)');
  assert.equal(await free.count(), 1);
  assert.match(await free.locator('.swb').innerText(), /Use the gym version/);
  await free.locator('.swb').click();
  await page.waitForTimeout(300);
  await open();
  assert.equal(await page.locator('#view .item:has-text("Leg press")').count(), 1);
  // Only that day: the next day with the pill is back to normal.
  const k = await page.locator('#view .gympill').getAttribute('data-d');
  assert.ok(await page.evaluate(([key, d]) => JSON.parse(localStorage.getItem(key)).flags['gym:' + d] === 1, [KEY, k]));
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('workout splits the warm-up into four moves, each on its own screen', async () => {
  const ctx = await browser.newContext({ viewport: WIDTHS[1] });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await shiftDate(page, '2026-12-11T09:00:00'); // a Friday: leg day with a warm-up (games are on Tuesday), whatever today is
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(1500);
  await page.click('#view [data-act="gym"]');
  await page.waitForTimeout(700);
  const title = () => page.locator('#gym h2').textContent();
  assert.equal(await title(), 'Easy jog');
  assert.equal((await page.locator('#gym .gct').innerText()).replace(/\u00a0/g, ' '), '1 / ' + (await page.locator('#gym .gseg > i').count()));
  for (const t of ['High-knee march', 'Leg swings', 'Build-up runs']) {
    await page.click('#gym [data-act="wsnext"]');
    await page.waitForTimeout(300);
    assert.equal(await title(), t);
    assert.deepEqual(await page.evaluate(overlaps, '#gym'), []);
  }
  assert.match((await page.locator('#gym .gdose').innerText()).replace(/\u00a0/g, ' '), /3 × 30 m/);
  await page.click('#gym [data-act="gdone"]');
  await page.waitForTimeout(800);
  assert.notEqual(await title(), 'Build-up runs', 'Done should move on to the next exercise');
  assert.equal(await page.locator('#gym .gct').innerText().then((x) => x.replace(/\u00a0/g, ' ').split(' ')[0]), '2');
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

for (const vp of WIDTHS) {
  test(`speed test guide logs 3 tries and has a big-button stopwatch at ${vp.width}px`, async () => {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    await fontsReady(page);
    await walkOnboarding(page);
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      const b = document.createElement('button');
      b.id = 'opentest'; b.setAttribute('data-act', 'ex'); b.setAttribute('data-ex', 'test20');
      document.querySelector('#view').appendChild(b);
    });
    await page.locator('#opentest').dispatchEvent('click');
    await page.waitForTimeout(600);
    await page.locator('.tlog .trin').nth(0).fill('3.40');
    await page.locator('.tlog .trin').nth(0).dispatchEvent('change');
    await page.waitForTimeout(400);
    await page.click('.tlog [data-act="swopen2"]');
    await page.click('.swatch [data-act="swgo"]');
    await page.waitForTimeout(2700);
    await page.click('.swatch [data-act="swgo"]');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(overlaps, '.swatch'), []);
    assert.deepEqual(await page.evaluate(shortLastLines, '.swatch'), []);
    await page.click('.swatch [data-act="swsave"]');
    await page.waitForTimeout(500);
    const vals = await page.locator('.tlog .trin').evaluateAll((els) => els.map((e) => e.value));
    assert.equal(vals[0], '3.40');
    assert.ok(+vals[1] >= 2.6 && +vals[1] < 3.4, 'Stopwatch time should land in try 2, got ' + vals[1]);
    const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).tests['1'].base, KEY);
    assert.equal(saved.d20, +vals[1], 'Best try is saved as the week 1 time');
    assert.deepEqual(await page.evaluate(overlaps, '.tlog'), []);
    assert.deepEqual(await page.evaluate(shortLastLines, '.tlog'), []);
    assert.deepEqual(await page.evaluate(squeezedButtons, '.tlog'), []);
    assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
    await ctx.close();
  });
}

// Every exercise guide (the sheet behind each exercise name), at every width.
const EX_IDS = (() => {
  const vm = require('node:vm');
  const c = {};
  vm.createContext(c);
  vm.runInContext(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'data.js'), 'utf8') + ';this.ids=Object.keys(EX)', c);
  return c.ids;
})();

for (const vp of WIDTHS) {
  test(`every exercise guide at ${vp.width}px: no 1 or 2 word last lines, no overlaps, no console errors`, async () => {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    assert.ok(await fontsReady(page), 'Fonts did not load, so line wraps cannot be checked');
    await walkOnboarding(page);
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
      const b = document.createElement('button');
      b.id = 'openex'; b.setAttribute('data-act', 'ex');
      document.querySelector('#view').appendChild(b);
    });
    const hits = [];
    for (const id of EX_IDS) {
      await page.evaluate((x) => { const b = document.getElementById('openex'); b.setAttribute('data-ex', x); b.click(); }, id);
      await page.waitForTimeout(150);
      await page.evaluate(() => document.querySelectorAll('#sheet details').forEach((d) => { d.open = true; }));
      for (const h of await page.evaluate(shortLastLines, '#sheet')) hits.push(`[${id}] ${h.lastLineWords} word(s): "${h.text}"`);
      for (const o of await page.evaluate(overlaps, '#sheet')) hits.push(`[${id}] ${o}`);
      // Guide order: how to, then easier or harder, then one merged Why it works section.
      const heads = await page.evaluate(() => [...document.querySelectorAll('#panel .gsh')].map((h) => h.textContent.replace(/\u00a0/g, ' ')));
      if (heads.join('|') !== 'How to do it|Make it easier or harder|Why it works') hits.push(`[${id}] guide subheads are ${JSON.stringify(heads)}`);
      if (await page.evaluate(() => /Why it matters|The research/.test(document.querySelector('#panel').innerText))) hits.push(`[${id}] old Why it matters or The research heading is back`);
      const wide = await page.evaluate(() => { const p = document.querySelector('#panel'); return p ? p.scrollWidth - p.clientWidth : 0; });
      if (wide > 1) hits.push(`[${id}] sheet scrolls sideways by ${wide}px`);
      if (errors.length) hits.push(`[${id}] ` + errors.splice(0).join('; '));
    }
    assert.deepEqual(hits, []);
    await ctx.close();
  });
}

async function dismissCelebrations(page) {
  for (let i = 0; i < 5; i++) {
    const g = page.locator('#cel.on button').last();
    if (await g.count() && await g.isVisible()) { await g.click(); await page.waitForTimeout(450); } else break;
  }
}

test('finish workout with a skip: sheet, Workout complete, stats', async () => {
  const ctx = await browser.newContext({ viewport: WIDTHS[1] });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await shiftDate(page, '2026-12-11T09:00:00'); // a Friday: leg day with a warm-up (games are on Tuesday), whatever today is
  await page.goto(APP);
  await fontsReady(page);
  await walkOnboarding(page);
  await page.waitForTimeout(1500);
  await dismissCelebrations(page);
  await page.click('#view details.exfold summary');
  await page.locator('#view .ck').first().click();
  await page.waitForTimeout(1500);
  await dismissCelebrations(page);
  assert.equal(await page.locator('#view .finbox').count(), 1, 'Finish workout box shows once something is checked');
  await page.locator('#view .tgo [data-act="finsheet"]').click();
  await page.waitForTimeout(600);
  const rows = await page.locator('#panel .finr').count();
  // Mark all but the last unchecked exercise as done, so the workout counts (half or more done) with one skip.
  for (let i = 0; i < rows - 1; i++) await page.locator('#panel .finr').nth(i).locator('[data-act="finv"][data-v="1"]').click();
  assert.match(await page.locator('#panel [data-act="fingo"]').innerText(), new RegExp(`Finish with ${rows} of ${rows + 1}`));
  assert.deepEqual(await page.evaluate(shortLastLines, '#panel'), []);
  assert.deepEqual(await page.evaluate(overlaps, '#panel'), []);
  await page.click('#panel [data-act="fingo"]');
  await page.waitForTimeout(1500);
  assert.match((await page.locator('#celbody').innerText()).replace(/\s+/g, ' '), /DONE FOR THE DAY/i);
  assert.deepEqual(await page.evaluate(shortLastLines, '#cel'), []);
  const day = await page.evaluate((k) => Object.entries(JSON.parse(localStorage.getItem(k)).log).filter(([x]) => x.startsWith('2026-') || x.match(/^\d{4}-/)).map(([, v]) => v), KEY);
  assert.ok(day.includes(2), 'The unchecked exercise is logged as skipped');
  await dismissCelebrations(page);
  await page.click('#tabs [data-act="tab"][data-v="progress"]');
  await page.waitForTimeout(600);
  assert.match((await page.locator('.stats').innerText()).replace(/\u00a0/g, ' '), /1\s*\/\s*\d+\s*Workouts this week/);
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('tactic cards: open on their day, close stays closed, future days locked', async () => {
  const ctx = await browser.newContext({ viewport: WIDTHS[0] });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(1200);
  await dismissCelebrations(page);
  if (!(await page.locator('#view .mstrip').count())) { await ctx.close(); return; } // no game ahead in this plan
  assert.equal(await page.locator('#view .mcard .hype:not(.locked)').count(), 1, 'Today\'s card opens by itself');
  await page.click('#view .mstrip');
  await page.waitForTimeout(300);
  await page.reload();
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('#view .mcard').count(), 0, 'A closed card stays closed');
  await page.click('[data-act="date"][data-v="1"]');
  await page.waitForTimeout(500);
  if (await page.locator('#view .mstrip').count()) {
    assert.equal(await page.locator('#view .hype.locked').count(), 1, 'Tomorrow\'s card is locked');
    assert.equal(await page.locator('#view .hype .hq').count(), 0, 'Locked cards do not hold the real text');
  }
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('no health data in server writes', async () => {
  // 1. Fresh onboarding with a trouble spot, a maintenance add-on and "How games feel" answers.
  let ctx = await browser.newContext({ viewport: WIDTHS[0] });
  await ctx.addInitScript(claudeMock);
  let page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(1500);
  let writes = await page.evaluate(() => window.__writes);
  assert.ok(writes.length > 0, 'Expected at least one db write after onboarding');
  for (const w of writes) {
    assert.match(w.path, /^data\/users\/test-user\/state$/);
    assert.deepEqual(healthLeaks(w.data), [], 'Health fields sent to the server');
  }
  const local = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
  assert.ok(local.profile.spots && local.profile.spots.includes('calves'), 'Trouble spots should stay on the device');
  assert.ok(Object.keys(local.flags).some((f) => f.startsWith('q:')), '"How games feel" answers should stay on the device');
  await ctx.close();

  // 2. Reload with a device copy full of health data (check-ins, late-game legs, pain checks)
  //    and let the first sync push it. Nothing health-related may go up.
  const today = new Date().toISOString().slice(0, 10);
  local.checks = { [today]: { legs: 2, sleep: 3, pain: 1 } };
  local.gl = { [today]: 4 };
  local.srt = { [today]: 8 };
  local.mxp = { [today]: { ach: 3 } };
  local.tomb = Object.assign({}, local.tomb, { 'checks|2026-01-01': 1 });
  local.updated = Date.now();
  ctx = await browser.newContext({ viewport: WIDTHS[0] });
  await ctx.addInitScript(claudeMock);
  await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('seeded', '1'); } }, [KEY, JSON.stringify(local)]);
  page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(APP);
  await page.waitForTimeout(1500);
  writes = await page.evaluate(() => window.__writes);
  assert.ok(writes.length > 0, 'Expected the seeded state to sync');
  for (const w of writes) assert.deepEqual(healthLeaks(w.data), [], 'Health fields sent to the server');
  const after = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
  assert.ok(after.gl && after.gl[today] === 4, 'Late-game legs should still be on the device');
  assert.deepEqual(errors, [], 'Page errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('plank is the default core exercise, dead bug is the easier swap for one day', async () => {
  const ctx = await browser.newContext({ viewport: WIDTHS[0] });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(1500);
  const open = async () => { if (await page.locator('#view details.exfold').count() && !(await page.locator('#view details.exfold[open]').count())) await page.click('#view details.exfold > summary'); };
  let found = false;
  for (let i = 0; i < 14; i++) {
    await open();
    if (await page.locator('#view .item .nm', { hasText: /^Plank/ }).count()) { found = true; break; }
    await page.click('#view .datenav [data-act="date"][data-v="1"]');
    await page.waitForTimeout(200);
  }
  assert.ok(found, 'An upper body day should include the plank');
  const row = page.locator('#view .item:has(.nm:text-is("Plank"))');
  assert.match(await row.locator('.ds').innerText(), /\d+ s$/);
  // Guide offers the easier dead bug.
  await row.locator('.hb[data-act="ex"]').click();
  await page.waitForTimeout(700);
  assert.match(await page.locator('#sheet .vary').innerText(), /dead bug/i);
  await page.click('#sheet .ezsw');
  await page.waitForTimeout(400);
  await open();
  const db = page.locator('#view .item:has(.ftag:text-is("Easier"))');
  assert.equal(await db.count(), 1, 'Dead bug replaces the plank with an Easier tag');
  assert.match(await db.locator('.ds').innerText(), /6 each side/);
  assert.match(await db.locator('.swb').innerText(), /Back to the plank/);
  await db.locator('.swb').click();
  await page.waitForTimeout(400);
  await open();
  assert.equal(await page.locator('#view .item:has(.nm:text-is("Plank"))').count(), 1, 'Back to the plank');
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('sit-to-rise score: type it in a number box, half points, checks the entry', async () => {
  for (const vp of WIDTHS) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    // Sunday Dec 13 2026 is an upper-body day in week 1 (game on Tuesday), where the sit-to-rise item shows.
    // A Sunday signup now starts with a Head start day, so the cycle start is moved back to Monday Dec 7 below.
    await shiftDate(page, '2026-12-13T09:30:00');
    await page.goto(APP);
    await fontsReady(page);
    await walkOnboarding(page);
    await page.waitForTimeout(1200);
    await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.ank = { on: true, lvl: 1 }; s.srt = {}; s.cyc[0].start = '2026-12-07'; s.updated = Date.now(); localStorage.setItem(k, JSON.stringify(s)); }, KEY);
    await page.reload();
    await page.waitForTimeout(1200);
    await dismissCelebrations(page);
    if (await page.locator('#view details.exfold summary').count()) await page.click('#view details.exfold summary');
    await page.locator('#view [data-act="srtlog"]').first().click();
    await page.waitForTimeout(600);
    assert.equal(await page.locator('#panel .srin').count(), 1, 'Score is a number box');
    assert.match(await page.locator('#panel .srtl .kick').innerText(), /Week\s1\sbaseline/i);
    assert.deepEqual(await page.evaluate(shortLastLines, '#panel'), []);
    assert.deepEqual(await page.evaluate(overlaps, '#panel'), []);
    // Out of range: stays open and says why.
    await page.fill('#panel .srin', '12');
    await page.click('#panel [data-act="srtsave"]');
    assert.match(await page.locator('#panel .terr').innerText(), /0 to 10/);
    assert.deepEqual(await page.evaluate(overlaps, '#panel'), []);
    // Comma decimal, rounded to the nearest half point, Enter saves.
    await page.fill('#panel .srin', '8,4');
    await page.press('#panel .srin', 'Enter');
    await page.waitForTimeout(600);
    const s = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
    assert.deepEqual(Object.values(s.srt), [8.5], 'Saved as 8.5');
    assert.match(await page.locator('#view [data-act="srtlog"]').first().innerText(), /Score 8\.5 \/ 10/);
    // Reopen: the box holds the saved score.
    await page.locator('#view [data-act="srtlog"]').first().click();
    await page.waitForTimeout(500);
    assert.equal(await page.inputValue('#panel .srin'), '8.5');
    assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
    await ctx.close();
  }
});

// Distances show walking steps: a chip under any dose in metres, and step counts in the guide text.
for (const vp of WIDTHS) {
  test(`distance doses show a walking-steps chip at ${vp.width}px`, async () => {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    assert.ok(await fontsReady(page), 'Fonts did not load');
    await walkOnboarding(page);
    await page.waitForTimeout(1000);
    const week = page.locator('[data-act=tab][data-v=week]:visible').first();
    await week.click();
    await page.waitForTimeout(500);
    const days = await page.$$eval('#view [data-act=day]', (e) => e.map((x) => x.getAttribute('data-v')));
    let found = 0;
    for (const d of days) {
      await week.click();
      await page.waitForTimeout(300);
      await page.locator(`#view [data-act=day][data-v="${d}"]`).first().click();
      await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelectorAll('#view details').forEach((x) => { x.open = true; }));
      const items = await page.$$eval('#view .item', (els) => els.map((e) => ({ dose: ((e.querySelector('.ds') || {}).textContent || '').replace(/\u00a0/g, ' '), chip: ((e.querySelector('.stpc') || {}).textContent || '').replace(/\u00a0/g, ' ') })));
      for (const it of items) {
        if (/\d+ m\b/.test(it.dose)) {
          found++;
          assert.match(it.chip, /^About \d+ (walking|heel-to-toe) steps$/, 'Missing steps chip for ' + it.dose);
        } else assert.equal(it.chip, '', 'Chip on a dose with no distance: ' + it.dose);
      }
      assert.deepEqual((await page.evaluate(overlaps, '#view')).filter((o) => !/Best time in seconds/.test(o)), []); // that label is screen-reader only
      assert.deepEqual((await page.evaluate(shortLastLines, '#view')).filter((h) => /walking steps/.test(h.text)), []);
    }
    assert.ok(found > 0, 'Expected at least one distance dose this week');
    await page.evaluate(() => { const b = document.createElement('button'); b.id = 'ox'; b.setAttribute('data-act', 'ex'); b.setAttribute('data-ex', 'tempo'); document.querySelector('#view').appendChild(b); b.click(); });
    await page.waitForTimeout(500);
    const txt = (await page.locator('#panel .steps').innerText()).replace(/ /g, ' ');
    assert.match(txt, /Run 100 m \(about 130 walking steps\)/);
    assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
    await ctx.close();
  });
}
// Fix the clock to a Friday leg day so the plan has a full workout to finish.
function fixedFriday() {
  const R = Date; const off = new R('2026-12-11T17:30:00').getTime() - R.now();
  class FD extends R { constructor(...a) { if (!a.length) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = FD;
}

test('done for the day: takeover, All done stamp on Today, tap shows the exercises', async () => {
  for (const vp of WIDTHS) {
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.addInitScript(fixedFriday);
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    await fontsReady(page);
    await walkOnboarding(page);
    await page.waitForTimeout(1500);
    await dismissCelebrations(page);
    assert.equal(await page.locator('#view .dday').count(), 0, 'No done stamp before the workout');
    await page.click('#view details.exfold summary');
    let sawTakeover = false;
    while (await page.locator('#view [data-act="sall"]').count()) {
      await page.locator('#view [data-act="sall"]').first().click();
      await page.waitForTimeout(1500);
      for (let i = 0; i < 8 && !(await page.locator('#cel').isHidden()); i++) {
        const txt = (await page.locator('#celbody').innerText()).replace(/\s+/g, ' ');
        if (/DONE FOR THE DAY/i.test(txt)) {
          sawTakeover = true;
          assert.match(txt, /Next up tomorrow|Tomorrow is/);
          assert.deepEqual(await page.evaluate(shortLastLines, '#cel'), [], `takeover at ${vp.width}px`);
          assert.deepEqual(await page.evaluate(overlaps, '#cel'), [], `takeover at ${vp.width}px`);
        }
        if (sawTakeover && !(await page.locator('#celgo').innerText()).match(/Next/)) assert.equal(await page.locator('#celgo').innerText(), 'Back to Today');
        await page.click('#celgo');
        await page.waitForTimeout(500);
      }
    }
    assert.ok(sawTakeover, 'Done for the day takeover shows');
    await page.waitForTimeout(800);
    assert.equal(await page.locator('#view .dday').count(), 1, 'Today shows the done stamp');
    assert.match(await page.locator('#view .dday h1').innerText(), /DONE FOR TODAY/i);
    assert.equal(await page.locator('#view .tgo').count(), 0, 'Start or Review button is gone');
    assert.equal(await page.locator('#view details.exfold[open]').count(), 0, 'List starts folded');
    assert.deepEqual(await page.evaluate(shortLastLines, '#view .dday'), [], `Today at ${vp.width}px`);
    assert.deepEqual(await page.evaluate(overlaps, '#view .dday'), [], `Today at ${vp.width}px`);
    await page.click('#view .dday .dtap');
    await page.waitForTimeout(600);
    assert.equal(await page.locator('#view details.exfold[open]').count(), 1, 'Tap shows the exercises');
    await page.click('#view .dday .dstamp');
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#view details.exfold[open]').count(), 0, 'Tap again hides them');
    await page.reload();
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('#view .dday').count(), 1, 'Done stamp stays after a reload');
    assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
    await ctx.close();
  }
});

test('player rating: 7 labeled steps vs your league, change question after each cycle, old 1-10 kept', async () => {
  for (const vp of WIDTHS) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    await fontsReady(page);
    await walkOnboarding(page); // picks 5, "A bit above most"
    await page.waitForTimeout(1200);
    let s = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
    assert.equal(s.flags['lr:0'], 5, 'Onboarding saves the league rating');
    assert.equal(s.flags['rate:0'], undefined, 'No old-scale rating from new onboarding');
    // Pretend the first cycle started 29 days ago (the recap opens by itself) and an old 1-10 rating exists.
    await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); const d = new Date(); d.setDate(d.getDate() - 29);
      s.cyc[0].start = d.toISOString().slice(0, 10); s.flags['rate:0'] = 6; s.updated = Date.now(); localStorage.setItem(k, JSON.stringify(s)); }, KEY);
    await page.reload();
    await page.waitForTimeout(1200);
    await dismissCelebrations(page);
    for (let i = 0; i < 10 && !(await page.locator('#wrapd:not([hidden])').count()); i++) { await dismissCelebrations(page); await page.waitForTimeout(500); }
    assert.equal(await page.locator('#wrapd:not([hidden])').count(), 1, 'Cycle recap opened');
    for (let i = 0; i < 10 && !(await page.locator('#wrapd .lad').count()); i++) {
      await page.locator('#wrapd .wrs').click({ position: { x: 4, y: 4 } });
      await page.waitForTimeout(500);
    }
    // Change question.
    assert.match(await page.locator('#wrapd .wrs').innerText(), /How have\s+you changed\s+as a player/i);
    assert.equal(await page.locator('#wrapd .lad button').count(), 7);
    assert.equal(await page.locator('#wrapd [data-act="wrnext"]').count(), 0, 'Next waits for an answer');
    await page.click('#wrapd [data-act="wrchg"][data-v="2"]');
    await page.waitForTimeout(500);
    assert.deepEqual(await page.evaluate(shortLastLines, '#wrapd'), []);
    assert.deepEqual(await page.evaluate(overlaps, '#wrapd'), []);
    await page.click('#wrapd [data-act="wrnext"]');
    await page.waitForTimeout(600);
    // League rating.
    assert.match(await page.locator('#wrapd .wrs').innerText(), /players in your league/i);
    await page.click('#wrapd [data-act="wrrate"][data-v="6"]');
    await page.waitForTimeout(500);
    assert.match(await page.locator('#wrapd .wrsm').first().innerText(), /Up from a bit above most when you started/);
    assert.deepEqual(await page.evaluate(shortLastLines, '#wrapd'), []);
    assert.deepEqual(await page.evaluate(overlaps, '#wrapd'), []);
    s = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
    assert.equal(s.flags['chg:1'], 2);
    assert.equal(s.flags['lr:1'], 6);
    await page.click('#wrapd [data-act="wrclose"]');
    await page.waitForTimeout(600);
    await dismissCelebrations(page);
    // Progress: new bars, the change call, and the old 1-10 rating kept apart.
    await page.click('#tabs [data-act="tab"][data-v="progress"]');
    await page.waitForTimeout(800);
    const sec = page.locator('#view .rateh');
    assert.equal(await sec.locator('.rbars:not(.sm) .rb').count(), 2);
    assert.match(await sec.locator('.rchg').innerText(), /Cycle 1\s*\+2\s*better/i);
    assert.match(await sec.locator('.rold').innerText(), /old 1 to 10 scale[\s\S]*6/i);
    assert.deepEqual(await page.evaluate(overlaps, '#view .rateh'), []);
    assert.deepEqual(await page.evaluate(shortLastLines, '#view .rateh'), []);
    assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
    await ctx.close();
  }
});

// Timed exercises: the guide opened from the plan has the big tap-to-start timer, shared with the plan row.
for (const vp of WIDTHS) {
  test(`exercise guide has a start timer for timed exercises at ${vp.width}px`, async () => {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    assert.ok(await fontsReady(page), 'Fonts did not load');
    await walkOnboarding(page);
    await page.waitForTimeout(1000);
    const week = page.locator('[data-act=tab][data-v=week]:visible').first();
    await week.click();
    await page.waitForTimeout(500);
    const days = await page.$$eval('#view [data-act=day]', (e) => e.map((x) => x.getAttribute('data-v')));
    let opened = false;
    for (const d of days) {
      await week.click();
      await page.waitForTimeout(300);
      await page.locator(`#view [data-act=day][data-v="${d}"]`).first().click();
      await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelectorAll('#view details').forEach((x) => { x.open = true; }));
      const hb = page.locator('#view .item:has(.tmr) .hb[data-act=ex]');
      if (!(await hb.count())) continue;
      await hb.first().click();
      opened = true;
      break;
    }
    assert.ok(opened, 'Expected a timed exercise this week');
    await page.waitForTimeout(700);
    const t = page.locator('#panel .gtmr');
    assert.equal(await t.count(), 1, 'Guide shows one big timer');
    assert.match(await t.innerText(), /Tap to start/);
    assert.deepEqual(await page.evaluate(overlaps, '#panel'), []);
    assert.deepEqual(await page.evaluate(shortLastLines, '#panel'), []);
    const start = (await page.locator('#panel .gtmr .gtd').innerText()).trim();
    await t.click();
    await page.waitForTimeout(1600);
    assert.equal(await page.locator('#panel .gtmr.run').count(), 1, 'Timer runs after a tap');
    assert.notEqual((await page.locator('#panel .gtmr .gtd').innerText()).trim(), start, 'Timer counts down');
    assert.deepEqual(await page.evaluate(overlaps, '#panel'), []);
    await page.locator('#sheet .x').click();
    await page.waitForTimeout(600);
    assert.equal(await page.locator('#view .tmr.run').count(), 1, 'The same timer keeps running on the plan row');
    // A guide opened from the Drills tab (no plan dose) shows no timer.
    await page.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-act', 'ex'); b.setAttribute('data-ex', 'tempo'); document.querySelector('#view').appendChild(b); b.click(); });
    await page.waitForTimeout(500);
    assert.equal(await page.locator('#panel .gtmr').count(), 0);
    assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
    await ctx.close();
  });
}
