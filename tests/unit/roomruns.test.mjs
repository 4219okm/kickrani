import test from 'node:test'; import assert from 'node:assert/strict';
import { ROOMS, standable, lineAt } from '../../js/roomplan.js';
import { SLOTS, SECONDS, next, runs } from '../../js/roomruns.js'; import { NOTICE, stripText } from '../../js/events.js'; import { createRun, tick, cup, fall, handoff, finish, target, cupMedal, CHAIN_MAX } from '../../js/mission.js';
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
    assert.ok(m.name.ko && m.name.en); const t = m.medals; assert.ok(t.dev < t.gold && t.gold < t.silver && t.silver < t.bronze, m.id); 
    // what perfect rings, a chain and cups take off the clock is not ridden: with it put back, the developer's time is one the street can be ridden in
    const off = m.cups ? m.cups.at.length : m.handoffs.length * .5 + CHAIN_MAX; assert.ok((m.d1 - m.d0) / t.bronze > 14 && (m.d1 - m.d0) / (t.dev + off) < 42, `${m.id} pace ${(m.d1 - m.d0) / (t.dev + off)}`); }
});
test('what comes first in a run is seen in time: its ring and cups are set out at its start line, more than two seconds before the rider is there', () => {
  for (const m of all) { const d = Math.min(...m.handoffs, ...(m.cups ? m.cups.at.map(c => c[0]) : [])); assert.ok(d - m.d0 >= 92, `${m.id} ${d - m.d0}`); }
});
test('every customer and every cup of a run is in sight for 1.2 s at the pace ridden there: none behind a corner, a crest or a low roof', async () => {
  const { RS, DIM, ceil } = await import('./rooms-node.mjs'); for (const m of all) for (const [d, x] of [...m.handoffs.map(d => [d, 0]), ...(m.cups ? m.cups.at : [])]) { const r = ROOMS.find(q => d >= q.d0 && d < q.d1); if (r) assert.ok(RS.timeTo(r, [d - r.d0, 'cups', x, { h: 1.3 }], DIM, ceil) >= 1.15, `${m.id} ${r.id} ${d - r.d0}`); }
});
test('riding on, each run of the lap comes in its turn, another one of its place on the next lap and on the next ride', () => {
  let d = -830, got = []; for (;;) { const p = next(d, LOOP, 1); if (p.lap > 1) break; assert.ok(p.at >= d); assert.equal(p.d0, p.def.d0 + p.lap * LOOP); got.push(p.def.id); d = p.d1 + 120; }
  assert.ok(got.length >= SLOTS.length * 2 - 2, got.join()); assert.equal(new Set(got).size, got.length); assert.notEqual(next(-830, LOOP, 1).def.id, next(-830, LOOP, 2).def.id); assert.equal(runs(1, 0).length, SLOTS.length);
});
// ---- medals ----
const M = { dev: 10, gold: 12, silver: 15, bronze: 20 };
test('a cup run is won by its cups and its time together: five without a fall, four, three, or the ride to its end', () => {
  const q = (t, got, falls = 0) => cupMedal(t, M, got, 5, falls).medal;
  assert.equal(q(9, 5), 'dev'); assert.equal(q(9, 5, 1), 'gold'); assert.equal(q(9, 4), 'gold'); assert.equal(q(9, 3), 'silver'); assert.equal(q(9, 2), 'bronze'); assert.equal(q(5, 0), 'bronze', 'however fast: without cups there is only bronze');
  assert.equal(q(11, 5), 'gold'); assert.equal(q(13, 5), 'silver'); assert.equal(q(16, 5), 'bronze'); assert.equal(q(99, 5), 'bronze', 'ridden to the end');
});
test('it says what was missing for the medal above', () => {
  assert.deepEqual(cupMedal(9, M, 3, 5, 0), { medal: 'silver', next: 'gold', cups: 1, secs: 0, clean: 0 }); assert.deepEqual(cupMedal(9, M, 0, 5, 2), { medal: 'bronze', next: 'silver', cups: 3, secs: 0, clean: 0 });
  assert.deepEqual(cupMedal(13.3, M, 5, 5, 0), { medal: 'silver', next: 'gold', cups: 0, secs: 1.3, clean: 0 }); assert.equal(cupMedal(9, M, 5, 5, 1).clean, 1); assert.equal(cupMedal(9, M, 5, 5, 0).next, undefined);
  const m = { name: { ko: '상가 거리 컵 줍기', en: 'Brick Street Cups' } }, line = (t, got, falls, lang, pay) => { const lack = cupMedal(t, M, got, 5, falls); return stripText(m, { time: t, cups: got, of: 5, medal: lack.medal, lack, pay }, lang); };
  assert.equal(line(9, 3, 0, 'ko', 6000), '상가 거리 컵 줍기 · 컵 3/5 · 은메달 · 금까지 1개 · +6,000'); assert.equal(line(9, 3, 0, 'en'), 'Brick Street Cups · cups 3/5 · Silver · 1 more for gold');
  assert.equal(line(9, 5, 1, 'ko'), '상가 거리 컵 줍기 · 컵 5/5 · 금메달 · 개발자까지 안 넘어지기'); assert.equal(line(13.3, 5, 0, 'ko'), '상가 거리 컵 줍기 · 컵 5/5 · 은메달 · 금까지 1.3초'); assert.equal(line(9, 5, 0, 'ko'), '상가 거리 컵 줍기 · 컵 5/5 · 개발자 메달');
});
test('a run is judged by its own rule: cups in a cup run, seconds in a delivery', () => {
  const cups = all.find(m => m.cups), to = all.find(m => !m.cups), ride = (def, t, got, falls = 0) => { const r = createRun(def); tick(r, t); for (let i = 0; i < got; i++) def.cups ? cup(r) : handoff(r, 'GOOD'); for (let i = 0; i < falls; i++) fall(r); return finish(r); };
  assert.equal(ride(cups, 14, 5).medal, 'dev'); assert.equal(ride(cups, 14, 5, 1).medal === 'dev', false); const q = ride(cups, 9, 1); assert.equal(q.medal, 'bronze'); assert.equal(q.of, 5); assert.equal(q.lack.cups, 2);
  assert.equal(ride(to, to.medals.dev, 4).medal, 'dev'); assert.equal(ride(to, to.medals.silver, 4).medal, 'silver'); assert.equal(ride(to, 10, 4).of, undefined); assert.equal(ride(to, 10, 2).medal, null, 'a customer left out');
  for (const id in SECONDS) assert.ok(all.some(m => m.id === id)); for (const m of all) assert.equal(m.medals.gold, SECONDS[m.id][1]);
});
test('on the way a cup run speaks of the medal its cups can still win', () => {
  const def = all.find(m => m.cups), r = createRun(def); tick(r, 1); const at = def.cups.at.map(c => c[0]); assert.equal(target(r, def.d0, 'gold').medal, 'dev'); assert.equal(target(r, def.d0).medal, 'gold');
  assert.equal(target(r, at[1] + 3).medal, 'silver', 'two gone by'); assert.deepEqual(target(r, at[4] + 3), { medal: 'bronze', left: null }); cup(r); cup(r); cup(r); assert.equal(target(r, at[4] + 3).medal, 'silver'); const f = createRun(def); fall(f); assert.equal(target(f, def.d0, 'gold').medal, 'gold');
});
