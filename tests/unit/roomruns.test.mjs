import test from 'node:test'; import assert from 'node:assert/strict';
import { ROOMS, standable, lineAt } from '../../js/roomplan.js';
import { SLOTS, next, runs } from '../../js/roomruns.js'; import { NOTICE } from '../../js/events.js';
const LOOP = 7788, all = SLOTS.flat();
test('nobody can stand over a gap, in a corner, on a ramp or right behind a ledge', () => {
  for (const r of ROOMS) { for (const [a, b] of r.leaps || []) for (const u of [a - 2, a + 1, (a + b) / 2, b + 4]) assert.equal(standable(r.d0 + u), false, `${r.id} ${u}`); for (const [a, b] of r.corners || []) assert.equal(standable(r.d0 + (a + b) / 2), false, r.id); for (const k of r.keys) if (k[4] === 'j') assert.equal(standable(r.d0 + k[0] + 2), false, r.id); }
  assert.equal(standable(2300), true); assert.equal(standable(2300 + LOOP), true); const a = ROOMS.find(r => r.id === 'alley'); assert.equal(standable(a.d0 + 45), true);
});
test('every room has places enough for a customer', () => { for (const r of ROOMS) { let n = 0; for (let u = 5; u < r.d1 - r.d0; u += 5) n += standable(r.d0 + u); assert.ok(n >= 8, `${r.id} ${n}`); } });
test('the runs of a lap lie one after the other, clear of the cafe street, with room between them', () => {
  assert.equal(new Set(all.map(m => m.id)).size, all.length); let was = 0;
  for (const s of SLOTS) { const a = Math.min(...s.map(m => m.d0)), b = Math.max(...s.map(m => m.d1)); assert.ok(a - NOTICE > was, s[0].id); was = b; for (const m of s) assert.ok(m.d1 <= 1700 || m.d0 >= 2300, m.id); }
  assert.ok(was <= 6808);
});
test('what is done in a run stands where one can stand, inside it, far enough apart', () => {
  for (const m of all) { const P = [...m.handoffs, ...(m.cups ? m.cups.at.map(c => c[0]) : [])]; assert.ok(P.length >= 2 || m.clock, m.id); let was = m.d0; for (const d of P) { assert.ok(d - was >= 38 && d <= m.d1 - 15, `${m.id} ${d}`); was = d; assert.ok(standable(d), `${m.id} ${d}`); }
    for (const [d, x] of m.cups ? m.cups.at : []) { const r = ROOMS.find(q => d >= q.d0 && d < q.d1); if (r) assert.ok(Math.abs(x) <= lineAt(r, d - r.d0)[2] - .7, `${m.id} ${d}`); }
    assert.ok(m.name.ko && m.name.en); const t = m.medals; assert.ok(t.dev < t.gold && t.gold < t.silver && t.silver < t.bronze, m.id); assert.ok((m.d1 - m.d0) / t.bronze > 14 && (m.d1 - m.d0) / t.dev < 52, m.id + ' pace'); }
});
test('what comes first in a run is seen in time: its ring and cups are set out at its start line, more than two seconds before the rider is there', () => {
  for (const m of all) { const d = Math.min(...m.handoffs, ...(m.cups ? m.cups.at.map(c => c[0]) : [])); assert.ok(d - m.d0 >= 92, `${m.id} ${d - m.d0}`); }
});
test('riding on, each run of the lap comes in its turn, another one of its place on the next lap and on the next ride', () => {
  let d = -830, got = []; for (;;) { const p = next(d, LOOP, 1); if (p.lap > 1) break; assert.ok(p.at >= d); assert.equal(p.d0, p.def.d0 + p.lap * LOOP); got.push(p.def.id); d = p.d1 + 120; }
  assert.ok(got.length >= SLOTS.length * 2 - 2, got.join()); assert.equal(new Set(got).size, got.length); assert.notEqual(next(-830, LOOP, 1).def.id, next(-830, LOOP, 2).def.id); assert.equal(runs(1, 0).length, SLOTS.length);
});
