// Refuel meal planning (Dec 11 2026): only on game days and harder workout days (leg day, running).
// Never on upper body, primer, skill, recovery, rest or reset days.
// Run from the repo root after `python3 build.py`: node --test test/refuel.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { APP, KEY, launch, watchErrors, fontsReady } = require('./helpers');

// Games Tuesday and Wednesday, 4 training days: Mon primer + skill, Tue game, Wed game,
// Thu recovery, Fri running, Sat leg day, Sun upper body + bulletproof.
function seed(day, checks) {
  return {
    v: 1, updated: Date.now() + 1e9, last: '',
    profile: { name: 'Test', age: '45', days: 4, len: 35, equip: 'gym', mode: 'futsal', games: [null, 'league', 'pickup', null, null, null, null], apps: {} },
    cyc: [{ n: 1, start: '2026-11-23', focus: 'strength', intensity: 0, light: 'plyo', plyo: 1 }],
    flags: { since: day }, checks: checks || {},
  };
}

let browser;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function today(day, checks) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(([iso, s, key]) => {
    const R = Date, off = new R(iso).getTime() - R.now();
    class FD extends R { constructor(...a) { if (!a.length) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
    window.Date = FD;
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, JSON.stringify(s)); sessionStorage.setItem('seeded', '1'); }
  }, [day + 'T10:00:00', seed(day, checks), KEY]);
  const page = await c.newPage();
  const errors = watchErrors(page);
  await page.goto(APP); await fontsReady(page); await page.waitForTimeout(1000);
  for (let i = 0; i < 8 && (await page.locator('#cel').isVisible().catch(() => false)); i++) { await page.click('#celgo').catch(() => {}); await page.waitForTimeout(400); }
  const r = await page.evaluate(() => ({ title: (document.querySelector('#view h1') || {}).textContent || '', fuel: !!document.querySelector('#view .fuel') }));
  await c.close();
  return { ...r, errors };
}

const CASES = [
  ['2026-12-07', false, 'primer + skill (Monday)'],
  ['2026-12-08', true, 'game day (Tuesday)'],
  ['2026-12-10', false, 'recovery (Thursday)'],
  ['2026-12-11', true, 'running day (Friday)'],
  ['2026-12-12', true, 'leg day (Saturday)'],
  ['2026-12-13', false, 'upper body + bulletproof (Sunday)'],
];

for (const [day, want, what] of CASES) {
  test(`refuel ${want ? 'shows' : 'stays off'} on ${what}`, async () => {
    const r = await today(day);
    assert.equal(r.fuel, want, `${day} "${r.title}": refuel card ${r.fuel ? 'shown' : 'missing'}`);
    assert.deepEqual(r.errors, []);
  });
}

test('refuel stays off when a red check-in turns a running day into a reset day', async () => {
  const r = await today('2026-12-11', { '2026-12-09': { legs: 2, sleep: 2, pain: 0 } });
  assert.match(r.title, /Reset day/i);
  assert.equal(r.fuel, false);
  assert.deepEqual(r.errors, []);
});
