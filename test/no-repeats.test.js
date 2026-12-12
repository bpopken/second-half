// One exercise once per workout (Dec 11 2026). Ben saw deep squats twice on a recovery day:
// the recovery session's "Deep squat rocks" plus the ankle + get-up add-on's "Deep squat hold".
// The engine also repeated deep squat rocks on recovery-focus days and snap-downs for players with calf trouble.
// Run from the repo root after `python3 build.py`: node --test test/no-repeats.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { hookedApp, KEY, launch, watchErrors } = require('./helpers');

const ctx = { window: {}, console };
vm.createContext(ctx);
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
vm.runInContext(src('data.js') + '\n' + src('engine.js') + '\nthis.ENG=ENG;', ctx);
const E = ctx.ENG;

const GS = [
  [null, 'league', null, null, null, null, null],
  [null, 'league', null, null, null, 'pickup', null],
  [null, 'league', 'pickup', null, null, null, null],
  ['league', null, null, 'league', null, null, null],
  [null, null, null, null, 'league', null, 'pickup'],
  [null, null, null, null, null, null, null],
];
const FOCUS = [null, 'strength', 'engine', 'skill', 'plyo', 'recovery'];

function repeats(day) {
  const seen = {}, out = [];
  day.sessions.forEach((s) => s.items.forEach((x) => {
    if (!x.ex || x.game || x.tip) return;
    const f = E.fam(x.kx || x.ex);
    if (seen[f]) out.push(`${x.ex} in ${seen[f]} and ${s.id}`); else seen[f] = s.id;
  }));
  return out;
}

test('no repeats: no seeded plan lists the same exercise twice in one day', () => {
  let days = 0;
  for (const mode of ['futsal', 'small', 'full']) for (const nd of [2, 3, 4]) for (const len of [20, 35, 50])
    for (const age of ['35', '50']) for (const games of GS) for (const equip of ['db', 'gym', 'bw'])
      for (const focus of FOCUS) for (const light of FOCUS) {
        if (focus && focus === light) continue;
        for (const spots of [[], ['knees'], ['calves', 'ankles']]) {
          const p = { mode, games, days: nd, len, equip, age, spots };
          const cyc = { start: '2026-12-07', n: 2, intensity: 0, focus, light, plyo: 2, tier: 1 };
          for (let i = 0; i < 28; i += 1) for (const lvl of [0, 1, 2]) {
            const d = E.adjust(E.build(p, cyc, E.add(cyc.start, i)), lvl);
            days += 1;
            const r = repeats(d);
            assert.deepEqual(r, [], `${d.date} ${d.title} ${JSON.stringify({ mode, nd, len, age, equip, focus, light, spots, lvl })}`);
          }
        }
      }
  assert.ok(days > 1e6, `only ${days} days checked`);
});

test('no repeats: recovery focus gives one longer deep squat rocks, not two', () => {
  const p = { mode: 'futsal', games: GS[2], days: 4, len: 35, equip: 'gym', age: '45', spots: [] };
  const d = E.build(p, { start: '2026-11-23', n: 1, focus: 'recovery' }, '2026-12-10');
  const mob = d.sessions[0].items.filter((x) => x.ex === 'mobility');
  assert.equal(d.role, 'R');
  assert.equal(mob.length, 1);
  assert.equal(mob[0].dose, '2 min');
});

// The app adds layers on top of the engine (ankle + get-up, maintenance, weight-loss walks, gym swaps,
// moved sessions). Check the finished day lists in the real app over four weeks with all of them on.
test('no repeats: the app never lists one exercise twice, with every add-on on', async () => {
  const b = await launch();
  try {
    const url = hookedApp();
    const base = {
      v: 1, updated: Date.now() + 1e9,
      profile: { name: 'T', mode: 'futsal', games: GS[2], days: 4, len: 35, equip: 'db', age: '45', spots: ['ankles'], apps: {} },
      cyc: [{ n: 1, start: '2026-11-23', intensity: 0, focus: 'strength', light: 'plyo', plyo: 1 }],
      flags: { wl: 1, since: '2026-11-23' },
    };
    // gym access on some days, to cover gym swaps
    for (let i = 0; i < 28; i += 3) base.flags['gym:' + E.add('2026-11-23', i)] = 1;
    const variants = [];
    for (const lvl of [1, 2, 3, 4]) variants.push({ ank: { on: 1, lvl, side: 'R', since: '2026-11-23' } });
    variants.push({ mx: { knee: { on: 1, lvl: 1 }, ach: { on: 1, lvl: 2 } }, ank: { on: 1, lvl: 1, side: 'B', since: '2026-11-23' } });
    variants.push({ cyc: [Object.assign({}, base.cyc[0], { focus: 'recovery', light: 'skill' })], ank: { on: 1, lvl: 1, side: 'R', since: '2026-11-23' } });
    for (const extra of variants) {
      const pg = await b.newPage();
      const errors = watchErrors(pg);
      const st = Object.assign({}, base, extra);
      await pg.addInitScript(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(st)]);
      await pg.goto(url);
      await pg.waitForFunction(() => window.__sh && window.__sh.S && window.__sh.S.profile);
      const bad = await pg.evaluate(() => {
        const sh = window.__sh, out = [];
        for (let i = 0; i < 28; i += 1) {
          const k = sh.D.add('2026-11-23', i), d = sh.plan(k), seen = {};
          d.sessions.forEach((s) => s.items.forEach((x) => {
            if (!x.ex || x.game || x.tip) return;
            const f = sh.D.fam(x.kx || x.ex);
            if (seen[f]) out.push(`${k} ${d.title}: ${x.ex} (${s.id}) repeats ${seen[f]}`); else seen[f] = s.id;
          }));
        }
        return out;
      });
      assert.deepEqual(bad, [], JSON.stringify(extra));
      assert.deepEqual(errors, []);
      await pg.close();
    }
  } finally { await b.close(); }
});

// Ben, Dec 12 2026: a maintenance move that repeats one already in the day's plan stays, tagged "Extra dose".
test('no repeats: maintenance moves already in the plan show an Extra dose tag', async () => {
  const b = await launch();
  try {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
    const errors = watchErrors(pg);
    await pg.clock.setFixedTime(new Date('2026-12-12T09:00:00'));
    const st = {
      v: 1, updated: Date.now() + 1e9,
      profile: { name: 'T', mode: 'futsal', games: GS[2], days: 4, len: 35, equip: 'gym', age: '45', spots: [], apps: {} },
      cyc: [{ n: 1, start: '2026-11-23', intensity: 0, focus: 'strength', light: 'plyo', plyo: 1 }],
      flags: { since: '2026-11-23' },
      mx: { knee: { on: 1, lvl: 1 } },
    };
    await pg.addInitScript(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(st)]);
    await pg.goto(hookedApp());
    await pg.waitForFunction(() => window.__sh && window.__sh.S && window.__sh.S.profile);
    const r = await pg.evaluate(() => {
      const d = window.__sh.plan('2026-12-12'), all = [];
      d.sessions.forEach((s) => s.items.forEach((x) => all.push({ ex: x.ex, sid: s.id, extra: !!x.extra })));
      return { role: d.role, all };
    });
    assert.equal(r.role, 'H');
    assert.ok(r.all.some((x) => x.ex === 'split' && x.sid === 'H' && !x.extra), 'plan split squat untagged');
    assert.ok(r.all.some((x) => x.ex === 'mxsplit' && x.extra), 'slow split squat tagged');
    assert.ok(r.all.some((x) => x.ex === 'wallsit' && !x.extra), 'wall sit untagged');
    const tags = await pg.$$eval('.ftag', (els) => els.map((e) => e.textContent.replace(/\u00a0/g, ' ').trim()));
    assert.ok(tags.includes('Extra dose'), `tags on screen: ${tags}`);
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
