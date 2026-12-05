// Shared helpers for the Second Half Playwright checks.
// Uses the plain `playwright` library with Node's built-in test runner (node --test).
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const APP = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const KEY = 'second-half-v1';

// Sizes: iPhone 12 to 16 (390), iPhone SE and mini (375), Pro Max and Plus (430).
const WIDTHS = [
  { width: 390, height: 844 },
  { width: 375, height: 667 },
  { width: 430, height: 932 },
];

function launch() {
  const opts = {};
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (proxy) opts.proxy = { server: proxy };
  return chromium.launch(opts);
}

// Collect console errors and uncaught page errors.
function watchErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => { errors.push('pageerror: ' + e.message); });
  return errors;
}

// Fake window.claude so the page runs its artifact code path (db sync, user, sample).
// Every db write is recorded in window.__writes for the privacy check.
function claudeMock() {
  window.__writes = [];
  const doc = (p) => ({
    set: (data) => { window.__writes.push({ path: p, data: JSON.parse(JSON.stringify(data)) }); return Promise.resolve(); },
    onSnapshot: (cb) => { setTimeout(() => cb({ exists: false, data: () => null }), 50); return () => {}; },
  });
  window.claude = {
    use: (cap) => {
      if (cap === 'db') return Promise.resolve({ doc });
      if (cap === 'user') return Promise.resolve({ id: () => Promise.resolve('test-user') });
      return Promise.reject(new Error('not mocked: ' + cap));
    },
  };
}

// Find every visible block of text in `root` whose last wrapped line has 1 or 2 words.
// Same method as the app's rag(): one Range rect per word, grouped by line top.
function shortLastLines(rootSel) {
  const root = document.querySelector(rootSel);
  if (!root) return [];
  const isInline = (el) => getComputedStyle(el).display === 'inline';
  const blocks = new Set();
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    if (!n.data.trim()) continue;
    let el = n.parentElement;
    while (el && el !== root && isInline(el)) el = el.parentElement;
    if (el) blocks.add(el);
  }
  const hits = [];
  blocks.forEach((el) => {
    if (!el.offsetParent || el.closest('[aria-hidden="true"], svg') || (el.closest('details:not([open])') && !el.closest('summary'))) return;
    const box = el.getBoundingClientRect();
    if (box.width <= 2 || box.height <= 2) return; // screen-reader-only text (.sr) is not seen
    const tops = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let t;
    while ((t = w.nextNode())) {
      // Skip text that belongs to a nested block; it is checked on its own.
      let p = t.parentElement;
      while (p && p !== el && isInline(p)) p = p.parentElement;
      if (p !== el) continue;
      const re = /\S+/g; let m;
      while ((m = re.exec(t.data))) {
        const r = document.createRange();
        r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
        const rc = r.getClientRects();
        if (rc.length) tops.push(Math.round(rc[rc.length - 1].top));
      }
    }
    if (tops.length < 3) return; // 1 or 2 word labels can't have a short last line
    const last = tops[tops.length - 1];
    if (Math.abs(last - tops[0]) < 4) return; // single line, no wrap
    const count = tops.filter((x) => Math.abs(x - last) < 4).length;
    if (count <= 2) hits.push({ text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 90), lastLineWords: count });
  });
  return hits;
}

// Choices that unlock Continue on each onboarding step. Picks a trouble spot,
// a maintenance add-on and the "How games feel" answers so health fields get filled.
const CHOICES = {
  mode: ['[data-f="mode"][data-v="futsal"]'],
  games: ['[data-act="gday"][data-i="1"]'],
  body: ['[data-act="spot"][data-v="calves"]'],
  rate: ['[data-f="rate"][data-v="6"]'],
};

async function fontsReady(page) {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => document.fonts.check('900 italic 24px "Barlow Condensed"') && document.fonts.check('400 16px Inter'));
}

// Walk the whole onboarding. onStep(stepName) runs once each screen has settled.
async function walkOnboarding(page, onStep) {
  await page.click('#setup [data-act="snext"]'); // welcome: Let's go
  for (let guard = 0; guard < 30; guard++) {
    if (await page.locator('#setup').isHidden()) return; // finished, plan built
    const step = await page.evaluate(() => {
      const t = document.querySelector('#setup .phz');
      return t ? t.getAttribute('aria-label') : 'unknown';
    });
    const name = await page.evaluate(() => (document.querySelector('#setup h1') || {}).textContent || '');
    if (/Building your plan/i.test(name)) { await page.waitForTimeout(3300); continue; }
    for (const sel of CHOICES[stepKey(name)] || []) await page.click('#setup ' + sel);
    if (stepKey(name) === 'feel') {
      const groups = await page.locator('#setup .fq').count();
      for (let i = 0; i < groups; i++) await page.locator('#setup .fq').nth(i).locator('button').nth(2).click();
    }
    await page.waitForTimeout(1800); // let staggered list animations land
    await page.evaluate(() => document.fonts.ready);
    if (onStep) await onStep(name.trim() || step);
    const next = page.locator('#setup .sfoot [data-act="snext"]');
    if (await next.isDisabled()) throw new Error('Continue is disabled on "' + name + '"');
    await next.click();
  }
  throw new Error('Onboarding did not finish');
}

function stepKey(h1) {
  if (/What do you play/i.test(h1)) return 'mode';
  if (/When are your games/i.test(h1)) return 'games';
  if (/A bit about your body/i.test(h1)) return 'body';
  if (/Rate yourself/i.test(h1)) return 'rate';
  if (/How do games feel/i.test(h1)) return 'feel';
  return '';
}

module.exports = { APP, KEY, WIDTHS, launch, watchErrors, claudeMock, shortLastLines, fontsReady, walkOnboarding };
