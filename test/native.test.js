// iPhone app (Capacitor) build: www/index.html made by native/make-www.py (Dec 12 2026).
// Checks the native hooks stay off in a browser, and work when Capacitor reports iOS.
// Needs `npm install` (for @capacitor/core); skipped when it is missing.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { APP, KEY, launch, watchErrors, walkOnboarding } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const haveCore = fs.existsSync(path.join(ROOT, 'node_modules', '@capacitor', 'core', 'dist', 'capacitor.js'));
const WWW = pathToFileURL(path.join(ROOT, 'www', 'index.html')).href;
const VP = { width: 390, height: 844 };

// Pretend to be the iOS app: the bridge message handler plus a LocalNotifications plugin header.
function nativeMock(perm) {
  window.webkit = { messageHandlers: { bridge: { postMessage() {} } } };
  window.__calls = [];
  let state = perm;
  window.Capacitor = {
    PluginHeaders: [{ name: 'LocalNotifications', methods: ['checkPermissions', 'requestPermissions', 'schedule'].map((n) => ({ name: n, rtype: 'promise' })) }],
    nativePromise(plugin, method, opts) {
      window.__calls.push({ plugin, method, opts: JSON.parse(JSON.stringify(opts || {})) });
      if (method === 'checkPermissions') return Promise.resolve({ display: state });
      if (method === 'requestPermissions') { state = state === 'prompt' ? 'granted' : state; return Promise.resolve({ display: state }); }
      return Promise.resolve({ notifications: [{ id: 9001 }] });
    },
    nativeCallback() {},
  };
}

let browser;
test.before(async () => {
  if (haveCore) execFileSync('python3', [path.join(ROOT, 'native', 'make-www.py')], { stdio: 'ignore' });
  browser = await launch();
});
test.after(async () => { if (browser) await browser.close(); });

async function openMenu(page) {
  await page.click('#gear');
  await page.waitForSelector('#panel .msheet');
  await page.waitForTimeout(100);
}

test('web build has no native code (Pages and artifact unchanged)', async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /SecondHalfNative|registerPlugin\(/, 'Root index.html must not carry the native hooks');
});

test('native build in a plain browser: hooks stay off, no errors', { skip: !haveCore && 'npm install first' }, async () => {
  const ctx = await browser.newContext({ viewport: VP, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(WWW);
  await walkOnboarding(page);
  assert.equal(await page.evaluate(() => typeof window.SecondHalfNative), 'undefined');
  await openMenu(page);
  assert.equal(await page.locator('#panel [data-act="mhome"]').count(), 1, 'Save to Home Screen row stays on the web');
  assert.equal(await page.locator('#panel [data-nact]').count(), 0);
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('native build on iOS: test notification row schedules one notification', { skip: !haveCore && 'npm install first' }, async () => {
  const ctx = await browser.newContext({ viewport: VP, reducedMotion: 'reduce' });
  await ctx.addInitScript(nativeMock, 'prompt');
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  await page.goto(WWW);
  assert.equal(await page.evaluate(() => window.SecondHalfNative && window.SecondHalfNative.platform), 'ios');
  await walkOnboarding(page);
  await openMenu(page);
  assert.equal(await page.locator('#panel [data-act="mhome"]').count(), 0, 'No Save to Home Screen row in the app');
  const row = page.locator('#panel [data-nact="ntest"]');
  assert.equal(await row.count(), 1, 'Test notification row');
  await row.click();
  await page.waitForFunction(() => window.__calls.some((c) => c.method === 'schedule'));
  const calls = await page.evaluate(() => window.__calls);
  assert.deepEqual(calls.map((c) => c.method), ['checkPermissions', 'requestPermissions', 'schedule'], 'Asks permission once, then schedules');
  const n = calls[2].opts.notifications;
  assert.equal(n.length, 1);
  assert.doesNotMatch(JSON.stringify(n), /\u2014/, 'No em dashes');
  await page.waitForFunction(() => /arrives/i.test(document.getElementById('toast').textContent));
  assert.deepEqual(errors, [], 'Console errors:\n' + errors.join('\n'));
  await ctx.close();
});

test('native build on iOS: denied permission shows how to turn it on, schedules nothing', { skip: !haveCore && 'npm install first' }, async () => {
  const ctx = await browser.newContext({ viewport: VP, reducedMotion: 'reduce' });
  await ctx.addInitScript(nativeMock, 'denied');
  const page = await ctx.newPage();
  await page.goto(WWW);
  await walkOnboarding(page);
  await openMenu(page);
  await page.click('#panel [data-nact="ntest"]');
  await page.waitForFunction(() => /Settings/.test(document.getElementById('toast').textContent));
  assert.ok(!(await page.evaluate(() => window.__calls.some((c) => c.method === 'schedule' || c.method === 'requestPermissions'))));
  await ctx.close();
});

test('native build keeps the plan in localStorage across a reload', { skip: !haveCore && 'npm install first' }, async () => {
  const ctx = await browser.newContext({ viewport: VP, reducedMotion: 'reduce' });
  await ctx.addInitScript(nativeMock, 'granted');
  const page = await ctx.newPage();
  await page.goto(WWW);
  await walkOnboarding(page);
  const before = await page.evaluate((k) => localStorage.getItem(k), KEY);
  assert.ok(before && JSON.parse(before).profile, 'Plan saved after onboarding');
  await page.reload();
  await page.waitForSelector('#app:not([hidden])');
  assert.equal(await page.locator('#setup:not([hidden])').count(), 0, 'Opens on the plan, not onboarding');
  await ctx.close();
});
