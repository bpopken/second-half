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
  // Exercise links (.xm) are inline-block buttons inside a sentence: their words sit on the
  // sentence's lines, so count them with the sentence.
  const inSentence = (el) => isInline(el) || el.classList.contains('xm');
  const blocks = new Set();
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    if (!n.data.trim()) continue;
    let el = n.parentElement;
    while (el && el !== root && inSentence(el)) el = el.parentElement;
    if (el) blocks.add(el);
  }
  const hits = [];
  blocks.forEach((el) => {
    if (!el.offsetParent || el.closest('[aria-hidden="true"], svg') || (el.closest('details:not([open])') && !el.closest('summary'))) return;
    if (el.querySelector('br')) return; // big stacked headings with hand-set line breaks ("Log your / retest")
    const box = el.getBoundingClientRect();
    if (box.width <= 2 || box.height <= 2) return; // screen-reader-only text (.sr) is not seen
    const tops = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let t;
    while ((t = w.nextNode())) {
      // Skip text that belongs to a nested block; it is checked on its own.
      let p = t.parentElement;
      while (p && p !== el && inSentence(p)) p = p.parentElement;
      if (p !== el) continue;
      const re = /\S+/g; let m;
      while ((m = re.exec(t.data))) {
        const r = document.createRange();
        r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
        const rc = r.getClientRects();
        if (rc.length) { const q = rc[rc.length - 1]; tops.push({ t: q.top, b: q.bottom }); }
      }
    }
    if (tops.length < 3) return; // 1 or 2 word labels can't have a short last line
    // Two words share a line when their boxes overlap vertically by more than half the
    // smaller one (a big number and small text on one baseline count as one line).
    const same = (a, c) => Math.min(a.b, c.b) - Math.max(a.t, c.t) > Math.min(a.b - a.t, c.b - c.t) / 2;
    const last = tops[tops.length - 1];
    if (same(last, tops[0])) return; // single line, no wrap
    const count = tops.filter((x) => same(x, last)).length;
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
  rate: ['[data-f="lr"][data-v="5"]'],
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
    if (stepKey(name) === 'heart') {
      const n = await page.locator('#setup [data-f^="hq"][data-v="0"]').count();
      for (let i = 0; i < n; i++) await page.locator('#setup [data-f^="hq"][data-v="0"]').nth(i).click();
    }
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
  if (/Heart check/i.test(h1)) return 'heart';
  if (/Rate yourself/i.test(h1)) return 'rate';
  if (/How do games feel/i.test(h1)) return 'feel';
  return '';
}

// A copy of the built app with a test-only handle on its internals (window.__sh), so a test
// can open every sheet and overlay directly. The shipped index.html has no such handle.
function hookedApp() {
  const fs = require('fs'), os = require('os');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const i = html.lastIndexOf('\n})();');
  if (i < 0) throw new Error('app wrapper not found');
  const hook = "\nwindow.__sh={get S(){return S},UI:UI,D:D,plan:plan,render:render,go:go,menuSheet:menuSheet,uncSheet:uncSheet,resSheet:resSheet,aboutSheet:aboutSheet,homeSheet:homeSheet,bkSheet:bkSheet,testSheet:testSheet,cycleSheet:cycleSheet,wSheet:wSheet,srtSheet:srtSheet,appSheet:appSheet,finSheet:finSheet,closeSheet:closeSheet,celebrate:celebrate,wrOpen:wrOpen,ACH:ACH,LEVELS:LEVELS,openGym:typeof openGym!=='undefined'?openGym:null,GYM:typeof GYM!=='undefined'?GYM:null,gymRender:typeof gymRender!=='undefined'?gymRender:null,wSug:typeof wSug!=='undefined'?wSug:null,rSug:typeof rSug!=='undefined'?rSug:null,stripHealth:typeof stripHealth!=='undefined'?stripHealth:null,stopSheet:typeof stopSheet!=='undefined'?stopSheet:null,heartSheet:typeof heartSheet!=='undefined'?heartSheet:null,logKind:typeof logKind!=='undefined'?logKind:null};";
  const out = path.join(os.tmpdir(), 'second-half-hooked.html');
  fs.writeFileSync(out, html.slice(0, i) + hook + html.slice(i));
  return pathToFileURL(out).href;
}

module.exports = { hookedApp,  APP, KEY, WIDTHS, launch, watchErrors, claudeMock, shortLastLines, fontsReady, walkOnboarding };
