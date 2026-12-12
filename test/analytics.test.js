// Anonymous usage counts (PostHog), Dec 12 2026. Only the GitHub Pages copy sends, only allow-listed
// properties leave the phone, never health data, and the Privacy switch in Settings stops all sends.
const test = require('node:test');
const assert = require('node:assert');
const { APP, WIDTHS, launch, watchErrors, walkOnboarding, shortLastLines } = require('./helpers');

const HOST = 'https://us.i.posthog.com/';
const EVENTS = {
  onboarding_started: [], onboarding_step_viewed: ['step', 'n', 'phase', 'dir'], onboarding_completed: ['start'], backup_restored: [],
  app_opened: ['days', 'cw'], tab_viewed: ['tab'], workout_started: ['dtype', 'cw'], workout_finished: ['done', 'total'], own_plan_done: [],
  catchup_answered: ['choice'], game_logged: [], checkin_completed: ['kind'], guide_opened: ['ex'], gym_today_switched: ['on'],
  weight_logged: ['ex'], speed_test_logged: ['test'], hype_card_opened: [], celebration_shown: ['kind'], cycle_recap_viewed: [],
  share_card_made: [], game_schedule_changed: [], settings_changed: ['setting'],
};
const COMMON = ['app_v', 'home', 'platform', '$process_person_profile'];
// Words that would mean health or personal answers slipped into an event.
const FORBIDDEN = /calves|knees|pain|sleep|"legs|feel_|achilles|"(lr|age|name|spots|mx|w|kg|lb|weight|r|e)":/i;

let browser;
test.before(async () => { browser = await launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function dismiss(page) {
  for (let i = 0; i < 6; i++) {
    const g = page.locator('#cel.on button').last();
    if (await g.count() && await g.isVisible()) { await g.click(); await page.waitForTimeout(450); } else break;
  }
}

async function capture(ctx, sent) {
  await ctx.route(HOST + '**', async (route) => {
    const req = route.request();
    if (req.method() === 'POST') sent.push({ url: req.url(), body: req.postData() || '' });
    await route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' }, body: '{"status":"Ok"}' });
  });
}

test('sends only allow-listed, health-free events, and the Off switch stops them (390px)', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { window.__AN_FORCE = true; });
  const sent = [];
  await capture(ctx, sent);
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(2000);
  await dismiss(page);
  await page.locator('[data-act="tab"][data-v="week"]:visible').first().click();
  await page.waitForTimeout(300);
  await page.locator('[data-act="tab"][data-v="today"]:visible').first().click();
  await page.waitForTimeout(300);
  const guide = page.locator('[data-act="ex"]:visible').first();
  if (await guide.count()) { await guide.click(); await page.waitForTimeout(500); await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  await page.waitForTimeout(500);

  const evs = sent.map((s) => JSON.parse(s.body));
  const names = evs.map((e) => e.event);
  for (const want of ['onboarding_started', 'onboarding_step_viewed', 'onboarding_completed', 'tab_viewed'])
    assert.ok(names.includes(want), 'missing event ' + want + ' in ' + names.join(', '));
  const steps = evs.filter((e) => e.event === 'onboarding_step_viewed').map((e) => e.properties.step);
  assert.ok(steps.includes('why1') && steps.includes('ready'), 'step views cover the flow: ' + steps.join(','));
  const ids = new Set();
  for (const s of sent) {
    assert.ok(s.url.endsWith('/i/v0/e/'), 'capture endpoint: ' + s.url);
    const e = JSON.parse(s.body);
    assert.ok(EVENTS[e.event], 'unknown event ' + e.event);
    assert.equal(e.api_key.slice(0, 4), 'phc_');
    ids.add(e.distinct_id);
    const allowed = EVENTS[e.event].concat(COMMON);
    for (const k of Object.keys(e.properties)) assert.ok(allowed.includes(k), e.event + ' sent property ' + k);
    for (const [k, v] of Object.entries(e.properties)) if (typeof v === 'string') assert.ok(v.length <= 24, k + ' too long');
    assert.equal(e.properties.$process_person_profile, false);
    assert.ok(!FORBIDDEN.test(s.body), 'health or personal data in ' + s.body);
  }
  assert.equal(ids.size, 1, 'one anonymous id per device');

  // Privacy section in Settings, then Off stops every send.
  await page.click('#gear');
  await page.waitForTimeout(400);
  await page.click('[data-act="medit"]');
  await page.waitForTimeout(400);
  const off = page.locator('[data-f="an"][data-v="0"]');
  assert.equal(await off.count(), 1, 'Privacy switch shown');
  await off.click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('[data-f="an"][data-v="0"]').getAttribute('aria-checked'), 'true');
  const before = sent.length;
  await page.locator('[data-act="tab"][data-v="week"]:visible').first().click();
  await page.waitForTimeout(300);
  await page.locator('[data-act="tab"][data-v="progress"]:visible').first().click();
  await page.waitForTimeout(500);
  assert.equal(sent.length, before, 'nothing sent after Off');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the Claude artifact copy and local copies send nothing', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const sent = [];
  await capture(ctx, sent);
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(APP);
  await walkOnboarding(page);
  await page.waitForTimeout(1500);
  await page.locator('[data-act="tab"][data-v="week"]:visible').first().click();
  await page.waitForTimeout(500);
  assert.equal(sent.length, 0, 'no sends off the Pages site');
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const vp of WIDTHS) {
  test(`Privacy section reads cleanly at ${vp.width}px`, async () => {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto(APP);
    await walkOnboarding(page);
    await page.waitForTimeout(1500);
    await dismiss(page);
    await page.click('#gear');
    await page.waitForTimeout(400);
    await page.click('[data-act="medit"]');
    await page.waitForTimeout(400);
    const sec = page.locator('section.set', { has: page.locator('[data-f="an"]') });
    assert.equal(await sec.count(), 1);
    await sec.scrollIntoViewIfNeeded();
    const hits = await page.evaluate(shortLastLines, 'section.set:has([data-f="an"])');
    assert.deepEqual(hits, [], 'short last lines: ' + JSON.stringify(hits));
    // Text stays inside its own button with room to spare.
    const tight = await sec.evaluate((s) => [...s.querySelectorAll('.opt')].filter((b) => {
      const r = b.getBoundingClientRect();
      return [...b.querySelectorAll('b, span span')].some((t) => { const q = t.getBoundingClientRect(); return q.left < r.left + 8 || q.right > r.right - 8; });
    }).length);
    assert.equal(tight, 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
