// iPhone app (Capacitor) build: www/index.html made by `python3 build.py --native` (Dec 12 2026).
// The native hooks stay off in a browser, and work when Capacitor reports iOS (mocked bridge).
// Needs `npm install` (for @capacitor/core); skipped when it is missing.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { KEY, launch, watchErrors, walkOnboarding } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const haveCore = fs.existsSync(path.join(ROOT, 'node_modules', '@capacitor', 'core', 'dist', 'capacitor.js'));
const WWW = pathToFileURL(path.join(ROOT, 'www', 'index.html')).href;
const VP = { width: 390, height: 844 };
const skip = !haveCore && 'npm install first';

// Pretend to be the iOS app: the bridge message handler plus plugin headers for every plugin we use.
// Every native call lands in window.__calls. opts.perm sets the notification permission;
// opts.prefs seeds the Preferences store (the on-device backup).
function nativeMock(opts) {
  window.webkit = { messageHandlers: { bridge: { postMessage() {} } } };
  window.__calls = [];
  let perm = opts.perm;
  const prefs = Object.assign({}, opts.prefs || {});
  window.__prefs = prefs;
  const M = {
    LocalNotifications: ['checkPermissions', 'requestPermissions', 'schedule', 'cancel'],
    Preferences: ['get', 'set', 'remove', 'clear', 'keys'],
    Haptics: ['impact', 'notification', 'vibrate'],
    StatusBar: ['setStyle'],
    Share: ['share'],
    Filesystem: ['writeFile'],
    KeepAwake: ['keepAwake', 'allowSleep'],
    SecondHalfHealth: ['isAvailable', 'requestAuthorization', 'saveSoccerWorkout'],
    SecondHalfActivity: ['timer', 'endTimer', 'setSummary', 'consumeAction'],
  };
  window.Capacitor = {
    PluginHeaders: Object.keys(M).map((name) => ({ name, methods: M[name].map((n) => ({ name: n, rtype: 'promise' })) })),
    nativePromise(plugin, method, o) {
      o = JSON.parse(JSON.stringify(o || {}));
      window.__calls.push({ plugin, method, opts: o });
      if (plugin === 'LocalNotifications') {
        if (method === 'checkPermissions') return Promise.resolve({ display: perm });
        if (method === 'requestPermissions') { if (perm === 'prompt') perm = 'granted'; return Promise.resolve({ display: perm }); }
      }
      if (plugin === 'Preferences') {
        if (method === 'keys') return Promise.resolve({ keys: Object.keys(prefs) });
        if (method === 'get') return Promise.resolve({ value: o.key in prefs ? prefs[o.key] : null });
        if (method === 'set') prefs[o.key] = o.value;
        if (method === 'remove') delete prefs[o.key];
      }
      if (plugin === 'Filesystem') return Promise.resolve({ uri: 'file:///cache/' + o.path });
      if (plugin === 'SecondHalfHealth') {
        const h = opts.health || { available: true, authorized: false, granted: true };
        if (method === 'isAvailable') return Promise.resolve({ available: h.available, authorized: h.authorized });
        if (method === 'requestAuthorization') { h.authorized = h.granted; return Promise.resolve({ granted: h.granted }); }
        if (method === 'saveSoccerWorkout') return Promise.resolve({ saved: true, kcal: 212.4 });
      }
      if (plugin === 'SecondHalfActivity' && method === 'consumeAction') { const x = opts.siri || ''; opts.siri = ''; return Promise.resolve({ action: x }); }
      return Promise.resolve({});
    },
    nativeCallback() {},
  };
}
const calls = (page, plugin, method) => page.evaluate(([p, m]) => window.__calls.filter((c) => c.plugin === p && (!m || c.method === m)), [plugin, method]);

// A seeded plan on a Friday running day (Dec 11 2026), so timers and the workout open fast.
function state() {
  return { v: 1, profile: { age: '45', apps: {}, days: 4, equip: 'gym', games: [null, 'league', 'pickup', null, null, null, null], len: 35, mode: 'futsal', name: '' },
    cyc: [{ n: 1, start: '2026-12-07', intensity: 0, focus: 'strength', light: 'plyo', plyo: 1 }],
    log: {}, checks: {}, over: {}, seen: {}, ach: {}, flags: { since: '2026-12-01', snd: 'off' }, moves: {}, tests: {}, gp: {}, gc: {}, adj: {}, wt: {}, fuel: {}, gl: {},
    ank: {}, srt: {}, mt: {}, tomb: {}, addt: {}, mx: {}, mxp: {}, run: {}, yy: {}, last: '', updated: Date.now() };
}
function pinFriday() {
  const off = new Date('2026-12-11T09:00:00').getTime() - Date.now(), R = Date;
  class F extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
  window.Date = F;
}
async function seeded(opts) {
  const ctx = await browser.newContext({ viewport: VP, reducedMotion: 'reduce' });
  await ctx.addInitScript(pinFriday);
  // the app sends anonymous counts when it runs as the iPhone app: answer them locally
  await ctx.route('https://us.i.posthog.com/**', (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }, body: '{"status":1}' }));
  if (opts.native) await ctx.addInitScript(nativeMock, opts.native);
  if (opts.local !== false) {
    await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', '1'); } }, [KEY, JSON.stringify(state())]);
  }
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  return { ctx, page, errors };
}
async function openMenu(page) {
  await page.click('#gear');
  await page.waitForSelector('#panel .msheet');
  await page.waitForTimeout(150);
}

let browser;
test.before(async () => {
  if (haveCore) execFileSync('python3', [path.join(ROOT, 'build.py'), '--native'], { stdio: 'ignore' });
  browser = await launch();
});
test.after(async () => { if (browser) await browser.close(); });

test('web build has no native code or bundled-font swap (Pages and artifact unchanged)', async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /SecondHalfNative|registerPlugin\(/, 'Root index.html must not carry the native hooks');
  assert.match(html, /fonts\.googleapis\.com/, 'Pages keeps Google Fonts');
});

test('native build in a plain browser: hooks stay off, no errors', { skip }, async () => {
  const { ctx, page, errors } = await seeded({});
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(() => typeof window.SecondHalfNative), 'undefined');
  await openMenu(page);
  assert.equal(await page.locator('#panel [data-act="mhome"]').count(), 1, 'Save to Home Screen row stays on the web');
  assert.equal(await page.locator('#panel [data-nact]').count(), 0);
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

// Ben's rule for the app: nothing leaves the phone except the anonymous PostHog counts, and none when they are switched off.
async function outbound(analyticsOff) {
  const ctx = await browser.newContext({ viewport: VP, reducedMotion: 'reduce' });
  await ctx.addInitScript(nativeMock, { perm: 'granted' });
  if (analyticsOff) await ctx.addInitScript(() => localStorage.setItem('second-half-an', '0'));
  const other = [], counts = [];
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (/^(file|data|blob):/.test(u)) return r.continue();
    if (u === 'https://us.i.posthog.com/i/v0/e/') { if (r.request().method() === 'POST') counts.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }, body: '{"status":1}' }); }
    other.push(u); return r.abort();
  });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(WWW);
  await walkOnboarding(page);
  for (const v of ['week', 'progress', 'today']) {
    const t = page.locator(`[data-act="tab"][data-v="${v}"]:visible`).first();
    if (await t.count()) { await t.click(); await page.waitForTimeout(500); }
  }
  await openMenu(page);
  await page.waitForTimeout(600);
  const fonts = await page.evaluate(() => document.fonts.check('italic 900 40px "Barlow Condensed"') && document.fonts.check('600 16px Inter'));
  await ctx.close();
  return { other, counts, errors, fonts };
}

test('native build: no outbound requests except anonymous counts, bundled fonts', { skip }, async () => {
  const r = await outbound(false);
  assert.deepEqual(r.other, [], 'Outbound requests:\n' + r.other.join('\n'));
  assert.ok(r.counts.length > 0, 'Anonymous counts send from the app');
  assert.ok(r.counts.every((e) => e.properties.platform === 'ios app' && e.properties.$process_person_profile === false), 'Marked as the iPhone app, no person profile');
  const ids = new Set(r.counts.map((e) => e.distinct_id));
  assert.equal(ids.size, 1, 'One anonymous install id');
  assert.ok(r.fonts, 'Bundled fonts loaded');
  assert.deepEqual(r.errors, [], 'Console errors:\n' + r.errors.join('\n'));
});

test('native build: counts switched off means zero outbound requests', { skip }, async () => {
  const r = await outbound(true);
  assert.deepEqual(r.other, [], 'Outbound requests:\n' + r.other.join('\n'));
  assert.equal(r.counts.length, 0, 'No counts when switched off');
});

test('native: Menu test notification asks permission once, then schedules one', { skip }, async () => {
  const { ctx, page, errors } = await seeded({ native: { perm: 'prompt' } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(() => window.SecondHalfNative.platform), 'ios');
  await openMenu(page);
  assert.equal(await page.locator('#panel [data-act="mhome"]').count(), 0, 'No Save to Home Screen row in the app');
  await page.click('#panel [data-nact="ntest"]');
  await page.waitForFunction(() => window.__calls.some((c) => c.method === 'schedule'));
  const ln = await calls(page, 'LocalNotifications');
  assert.deepEqual(ln.map((c) => c.method), ['checkPermissions', 'requestPermissions', 'schedule']);
  assert.equal(ln[2].opts.notifications.length, 1);
  await page.waitForFunction(() => /arrives/i.test(document.getElementById('toast').textContent));
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('native: denied notifications show how to turn them on, nothing scheduled', { skip }, async () => {
  const { ctx, page } = await seeded({ native: { perm: 'denied' } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  await openMenu(page);
  await page.click('#panel [data-nact="ntest"]');
  await page.waitForFunction(() => /Settings/.test(document.getElementById('toast').textContent));
  assert.equal((await calls(page, 'LocalNotifications', 'schedule')).length, 0);
  await ctx.close();
});

test('native: interval timer schedules every lock-screen alert, pause cancels them', { skip }, async () => {
  const { ctx, page, errors } = await seeded({ native: { perm: 'granted' } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelectorAll('#view details').forEach((d) => { d.open = true; }));
  await page.evaluate(() => document.querySelector('#view [data-act=ex][data-ex=intervals][data-k]').click());
  await page.waitForTimeout(800);
  await page.locator('#panel .gtmr').click();
  await page.waitForFunction(() => window.__calls.some((c) => c.method === 'schedule'));
  const s = (await calls(page, 'LocalNotifications', 'schedule'))[0].opts.notifications;
  assert.ok(s.length >= 3, 'Work, rest and final alerts: ' + s.length);
  assert.ok(s.every((n) => n.foreground === false && n.title && n.body && !/\u2014/.test(n.body)), 'Silent while the app is open, no em dashes');
  const at = s.map((n) => new Date(n.schedule.at).getTime());
  assert.ok(at.every((t, i) => i === 0 || t > at[i - 1]), 'Alerts in time order');
  assert.match(s[s.length - 1].body, /All \d+ rounds done/);
  await page.locator('#panel .gtmr').click(); // pause
  await page.waitForFunction(() => window.__calls.some((c) => c.method === 'cancel'));
  const c = (await calls(page, 'LocalNotifications', 'cancel'))[0].opts.notifications.map((n) => n.id);
  assert.deepEqual(c, s.map((n) => n.id), 'Pause cancels every pending alert');
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('native: workout keeps the screen awake, checking off taps a haptic', { skip }, async () => {
  const { ctx, page, errors } = await seeded({ native: { perm: 'granted' } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelectorAll('#view details').forEach((d) => { d.open = true; }));
  await page.evaluate(() => document.querySelector('#view [data-act="ck"][data-k]').click());
  await page.waitForTimeout(400);
  assert.ok((await calls(page, 'Haptics', 'impact')).some((c) => c.opts.style === 'LIGHT'), 'Light haptic on check-off');
  await page.evaluate(() => document.querySelector('#view [data-act="gym"]').click());
  await page.waitForTimeout(600);
  assert.equal((await calls(page, 'KeepAwake', 'keepAwake')).length, 1, 'Screen stays on in the workout');
  await page.evaluate(() => document.querySelector('#gym [data-act="gclose"]').click());
  await page.waitForTimeout(600);
  assert.equal((await calls(page, 'KeepAwake', 'allowSleep')).length, 1, 'Screen can sleep again after the workout');
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('native: plan is backed up to Preferences and restored if web storage is wiped', { skip }, async () => {
  const a = await seeded({ native: { perm: 'granted' } });
  await a.page.goto(WWW);
  await a.page.waitForTimeout(1500);
  const prefs = await a.page.evaluate(() => window.__prefs);
  assert.ok(prefs[KEY] && JSON.parse(prefs[KEY]).profile, 'Plan copied to the on-device backup');
  await a.ctx.close();
  // New context: empty localStorage, backup holds the plan.
  const b = await seeded({ native: { perm: 'granted', prefs }, local: false });
  await b.page.goto(WWW);
  await b.page.waitForFunction(() => window.SecondHalfNative && window.SecondHalfNative.store.ready || document.readyState === 'complete');
  await b.page.waitForTimeout(2500);
  const ls = await b.page.evaluate((k) => localStorage.getItem(k), KEY);
  assert.ok(ls && JSON.parse(ls).profile, 'Plan restored into web storage');
  assert.equal(await b.page.locator('#setup:not([hidden])').count(), 0, 'Opens on the plan, not onboarding');
  const after = await b.page.evaluate(() => window.__prefs);
  assert.equal(JSON.parse(after[KEY]).profile.mode, 'futsal', 'Backup not overwritten by a fresh start');
  await b.ctx.close();
});

test('native: share uses the iOS share sheet, files go through the cache folder', { skip }, async () => {
  const { ctx, page } = await seeded({ native: { perm: 'granted' } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  await page.evaluate(() => navigator.share({ title: 'Backup', files: [new File(['{"a":1}'], 'second-half-backup.json', { type: 'application/json' })] }));
  const w = await calls(page, 'Filesystem', 'writeFile');
  assert.equal(w.length, 1);
  assert.equal(w[0].opts.directory, 'CACHE');
  const sh = await calls(page, 'Share', 'share');
  assert.deepEqual(sh[0].opts.files, ['file:///cache/share/second-half-backup.json']);
  await ctx.close();
});

async function finishToday(page) {
  await page.evaluate(() => document.querySelectorAll('#view details').forEach((d) => { d.open = true; }));
  await page.evaluate(() => document.querySelector('#view [data-act="sall"]').click());
  await page.waitForTimeout(1500);
}

test('native: finishing a session saves one Soccer workout to Apple Health', { skip }, async () => {
  const { ctx, page, errors } = await seeded({ native: { perm: 'granted' } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  await finishToday(page);
  const auth = await calls(page, 'SecondHalfHealth', 'requestAuthorization');
  assert.equal(auth.length, 1, 'Asks for Health access the first time');
  const saves = await calls(page, 'SecondHalfHealth', 'saveSoccerWorkout');
  assert.equal(saves.length, 1, 'One workout saved');
  const o = saves[0].opts;
  assert.equal(o.met, 3.5);
  assert.ok(o.end > o.start, 'End after start');
  assert.ok(o.end - o.start >= 5 * 60000 && o.end - o.start <= 4 * 3600000, 'A sensible length: ' + (o.end - o.start));
  await page.waitForFunction(() => /Apple Health/.test(document.getElementById('toast').textContent));
  assert.match(await page.locator('#toast').innerText(), /estimate/, 'Calories labeled as an estimate');
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('native: Apple Health off in Menu means nothing is saved', { skip }, async () => {
  const { ctx, page } = await seeded({ native: { perm: 'granted' } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  await openMenu(page);
  const row = page.locator('#panel [data-nact="health"]');
  assert.match(await row.innerText(), /On/);
  await row.click();
  assert.match(await row.innerText(), /Off/);
  await page.evaluate(() => document.querySelector('#panel .bd, #sheet .bd') && document.querySelector('#sheet .bd').click());
  await page.waitForTimeout(500);
  await finishToday(page);
  assert.equal((await calls(page, 'SecondHalfHealth', 'saveSoccerWorkout')).length, 0);
  await ctx.close();
});

test('native: Health denied saves nothing and shows no error', { skip }, async () => {
  const { ctx, page, errors } = await seeded({ native: { perm: 'granted', health: { available: true, authorized: false, granted: false } } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  await finishToday(page);
  assert.equal((await calls(page, 'SecondHalfHealth', 'saveSoccerWorkout')).length, 0);
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

// Stage 3 (Ben's pick B): the Lock Screen timer follows the phase on screen, the widget gets a small summary, Siri actions work.
test('native: Lock Screen timer starts with the interval, updates, and ends on pause', { skip }, async () => {
  const { ctx, page, errors } = await seeded({ native: { perm: 'granted' } });
  await page.goto(WWW);
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelectorAll('#view details').forEach((d) => { d.open = true; }));
  await page.evaluate(() => document.querySelector('#view [data-act=ex][data-ex=intervals][data-k]').click());
  await page.waitForTimeout(800);
  await page.locator('#panel .gtmr').click();
  await page.waitForFunction(() => window.__calls.some((c) => c.plugin === 'SecondHalfActivity' && c.method === 'timer'));
  const t = (await calls(page, 'SecondHalfActivity', 'timer'))[0].opts;
  assert.match(t.kick, /^Fast \u00b7 round 1 of \d+$/, 'Kicker names the phase and round: ' + t.kick);
  assert.match(t.short, /^R1\/\d+$/);
  assert.match(t.sub, /^Next: \d+:\d\d walk$/, 'One line of guidance: ' + t.sub);
  assert.ok(t.end - t.start >= 10000 && t.end - t.start <= 600000, 'One phase long: ' + (t.end - t.start));
  assert.ok(t.title && !/\u2014/.test(t.kick + t.sub + t.title), 'Title set, no em dashes');
  await page.locator('#panel .gtmr').click(); // pause
  await page.waitForFunction(() => window.__calls.some((c) => c.plugin === 'SecondHalfActivity' && c.method === 'endTimer'));
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('native: widget summary has streak, next session and week dots, and no health data', { skip }, async () => {
  const { ctx, page, errors } = await seeded({ native: { perm: 'granted' } });
  await page.goto(WWW);
  await page.waitForFunction(() => window.__calls.some((c) => c.plugin === 'SecondHalfActivity' && c.method === 'setSummary'), null, { timeout: 5000 });
  const all = await calls(page, 'SecondHalfActivity', 'setSummary');
  const o = JSON.parse(all[all.length - 1].opts.json);
  assert.deepEqual(Object.keys(o).sort(), ['next', 'streak', 'week'], 'Only streak, next and week: ' + Object.keys(o));
  assert.equal(typeof o.streak, 'number');
  assert.equal(o.week.length, 7);
  assert.ok(o.week.every((x) => ['done', 'game', 'next', 'rest'].includes(x)), o.week.join());
  assert.equal(o.week[1], 'game', 'Tuesday league game');
  assert.equal(o.week[2], 'game', 'Wednesday pickup game');
  assert.ok(o.next && o.next.title && o.next.day && o.next.mins > 0, JSON.stringify(o.next));
  assert.ok(o.week.indexOf('next') >= 0 || !['Today', 'Friday', 'Saturday', 'Sunday'].includes(o.next.day), 'Next session marked in the dots');
  assert.doesNotMatch(all[all.length - 1].opts.json, /weight|kg|kcal|pain|sleep|age/i, 'No health or body data in the widget');
  // Swift reads streak and mins as Int: a fractional number would make the widget and Siri see no summary at all
  assert.ok(Number.isInteger(o.streak) && Number.isInteger(o.next.mins), JSON.stringify(o));
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('sh:summary', { detail: { streak: 2, next: { title: 'Speed', day: 'Today', mins: 7.5 }, week: [] } })));
  await page.waitForTimeout(700);
  const frac = JSON.parse((await calls(page, 'SecondHalfActivity', 'setSummary')).pop().opts.json);
  assert.equal(frac.next.mins, 8, 'Fractional minutes are rounded before they reach Swift');
  await page.evaluate((d) => window.dispatchEvent(new CustomEvent('sh:summary', { detail: d })), o);
  await page.waitForTimeout(700);
  const n = (await calls(page, 'SecondHalfActivity', 'setSummary')).length;
  await page.locator('[data-act="tab"][data-v="week"]:visible').first().click();
  await page.waitForTimeout(800);
  assert.equal((await calls(page, 'SecondHalfActivity', 'setSummary')).length, n, 'Not re-sent when nothing changed');
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('native: Siri "Start my workout" opens the workout, "Log my session" logs today', { skip }, async () => {
  let r = await seeded({ native: { perm: 'granted', siri: 'start' } });
  await r.page.goto(WWW);
  await r.page.waitForSelector('#gym:not([hidden])', { timeout: 5000 });
  assert.deepEqual(r.errors, [], 'Console errors:\n' + r.errors.join('\n'));
  await r.ctx.close();
  r = await seeded({ native: { perm: 'granted', siri: 'log' } });
  await r.page.goto(WWW);
  await r.page.waitForFunction((k) => { const s = JSON.parse(localStorage.getItem(k) || '{}'); return Object.keys(s.log || {}).some((x) => x.startsWith('2026-12-11|')); }, KEY, { timeout: 5000 });
  const log = await r.page.evaluate((k) => JSON.parse(localStorage.getItem(k)).log, KEY);
  const today = Object.keys(log).filter((x) => x.startsWith('2026-12-11|'));
  assert.ok(today.length >= 2 && today.every((x) => log[x] === 1), 'Every exercise today marked done: ' + today.length);
  assert.equal((await r.page.evaluate(() => window.__calls.filter((c) => c.method === 'consumeAction').length)) >= 1, true);
  assert.deepEqual(r.errors, [], 'Console errors:\n' + r.errors.join('\n'));
  await r.ctx.close();
});
