// Finds visible buttons squeezed so narrow that their label wraps to 3+ lines or spills out.
function squeezedButtons(rootSel) {
  const root = document.querySelector(rootSel);
  if (!root) return [];
  const hits = [];
  root.querySelectorAll('button, a.btn').forEach((b) => {
    if (!b.offsetParent) return;
    const r = b.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const tops = [];
    const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    let t;
    while ((t = w.nextNode())) {
      const re = /\S+/g; let m;
      while ((m = re.exec(t.data))) {
        const rg = document.createRange(); rg.setStart(t, m.index); rg.setEnd(t, m.index + m[0].length);
        const rc = rg.getClientRects();
        if (rc.length) tops.push(Math.round(rc[0].top));
      }
    }
    if (tops.length < 2) return;
    const lines = [];
    tops.sort((a, c) => a - c).forEach((y) => { if (!lines.length || y - lines[lines.length - 1] > 4) lines.push(y); });
    const overflow = b.scrollWidth > b.clientWidth + 1;
    // A label that needs 3+ lines, or one where most lines hold a single word, is squeezed.
    const narrow = r.width < 120; // drill tiles are wider and wrap on purpose
    if ((narrow && lines.length >= 3 && tops.length / lines.length < 1.6) || overflow) {
      hits.push({ text: b.innerText.trim().replace(/\s+/g, ' ').slice(0, 60), width: Math.round(r.width), lines: lines.length, overflow });
    }
  });
  return hits;
}
module.exports = { squeezedButtons };

// Finds text or buttons drawn on top of another button. A button's own label is fine.
function overlaps(rootSel) {
  const root = document.querySelector(rootSel);
  if (!root) return [];
  const vis = (el) => el.offsetParent && (!el.checkVisibility || el.checkVisibility()) && !(el.closest('details:not([open])') && !el.closest('summary')) && getComputedStyle(el).visibility !== 'hidden' && parseFloat(getComputedStyle(el).opacity) > 0.05;
  const layer = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return e; } return null; };
  // Real buttons: they show text or an icon. Invisible full-row hit areas are skipped.
  const btns = [...root.querySelectorAll('button, a.btn')].filter((b) => vis(b) && (b.innerText.trim() || b.querySelector('svg, i')) && b.getBoundingClientRect().width > 2);
  const hits = [];
  const inter = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 2 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 2;
  const label = (el) => (el.innerText || el.getAttribute('aria-label') || el.className || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  btns.forEach((b) => {
    const br = b.getBoundingClientRect(), bl = layer(b);
    // Other buttons
    btns.forEach((o) => {
      if (o === b || b.contains(o) || o.contains(b) || layer(o) !== bl) return;
      if (btns.indexOf(o) < btns.indexOf(b)) return;
      if (inter(br, o.getBoundingClientRect())) hits.push(`button "${label(b)}" overlaps button "${label(o)}"`);
    });
    // Text that is not the button's own label
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let t;
    while ((t = w.nextNode())) {
      if (!t.data.trim() || b.contains(t)) continue;
      const pe = t.parentElement;
      if (!pe || !vis(pe) || pe.closest('[aria-hidden="true"], .sr') || pe.contains(b) || layer(pe) !== bl) continue; // .sr = screen-reader-only label
      const ob = pe.closest('button, a.btn');
      if (ob && btns.indexOf(ob) >= 0 && btns.indexOf(ob) < btns.indexOf(b)) continue; // pair already checked
      const rg = document.createRange(); rg.selectNodeContents(t);
      for (const r of rg.getClientRects()) {
        if (r.width > 1 && inter(br, r)) { hits.push(`text "${t.data.trim().slice(0, 40)}" overlaps button "${label(b)}"`); break; }
      }
    }
  });
  return [...new Set(hits)];
}
module.exports.overlaps = overlaps;
