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
