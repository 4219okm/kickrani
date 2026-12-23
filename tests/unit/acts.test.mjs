// The ride's surprises: which comes when (js/acts.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { ACTS, FIRST, GAP, Acts, HALL, hallRow, createActs } from '../../js/acts.js';
import { MILD } from '../../js/firstride.js'; import { OPENERS, NOTICE } from '../../js/events.js';
const ride = (seed, to, ok = () => true) => { const a = new Acts(); a.reset(seed); const out = []; for (let m = 0; m < to; m += 5) { const e = a.plan(m, ok); if (e) out.push({ ...e, m }); } return out; };
test('nothing in the first minute and a half; from then on one after another, in every ride', () => {
  for (let s = 1; s < 20; s++) { const r = ride(s, 12000); assert.ok(r[0].m >= FIRST && r[0].m < FIRST + 10); assert.ok(FIRST >= 2200 && FIRST <= 3200);
    for (let i = 1; i < r.length; i++) { const d = r[i].m - r[i - 1].m - ACTS[r[i - 1].k].len; assert.ok(d >= GAP[0] && d <= GAP[1] + 10, d + ''); } }
});
test('each comes once before any comes again, presents and dangers by turns, and the second time they are more', () => {
  const n = Object.keys(ACTS).length; for (let s = 1; s < 20; s++) { const r = ride(s, 30000), a = r.slice(0, n), b = r.slice(n, 2 * n); assert.equal(new Set(a.map(e => e.k)).size, n); assert.equal(new Set(b.map(e => e.k)).size, n); assert.ok(a.every(e => e.level === 1) && b.every(e => e.level === 2)); assert.equal(ACTS[r[0].k].good, 1);
    let same = 0; for (let i = 1; i < n; i++) if (ACTS[a[i].k].good === ACTS[a[i - 1].k].good) same++; assert.ok(same <= 2, a.map(e => e.k).join()); }
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map(s => ride(s, 9000).map(e => e.k).join())).size > 3, 'another order on another day'); assert.deepEqual(ride(5, 9000), ride(5, 9000));
});
test('one that finds no room waits, and another one that does takes its place', () => {
  const r = ride(3, 9000, k => !ACTS[k].road); assert.deepEqual(r.map(e => e.k).sort(), ['cups', 'rush']); assert.deepEqual(ride(3, 9000, () => false), []);
});
test('each says in a few words what comes, in both languages', () => { for (const k in ACTS) { const a = ACTS[k]; assert.ok(a.ko && a.en && a.ko.length <= 22 && a.en.length <= 40, k); } });
test('through the department store: a row of things every 27 m, one line of the three always clear, never the same one twice, and never more than one line over', () => {
  assert.ok(HALL.every(D => D > 575 && D < 735)); for (let i = 1; i < HALL.length; i++) assert.ok(HALL[i] - HALL[i - 1] >= 25 && HALL[i] - HALL[i - 1] <= 30);
  let s = 5, last = 1; const rand = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296, seen = new Set();
  for (let i = 0; i < 400; i++) { const r = hallRow(last, rand); assert.equal(Math.abs(r.clear - last), 1); assert.equal(r.put.length, 2); assert.ok(r.put.every(([l]) => l !== r.clear)); assert.ok(r.put.some(([, k]) => k !== 'shopper'), 'something that stands there'); seen.add(r.clear); r.put.forEach(([, k]) => seen.add(k)); last = r.clear; }
  for (const k of [0, 1, 2, 'shopper', 'kiosk', 'planter']) assert.ok(seen.has(k), 'never ' + k);
});
test('a player\'s first ride: its hand-made street (js/firstride.js) is over before the hall\'s rows, the first event and the first surprise', () => {
  const start = -830, at = d => d - start;   // CO.START: the metres ridden when the rider is at d
  assert.ok(HALL.every(D => at(D) > MILD + 200), 'the rows'); assert.ok(OPENERS.every(m => at(m.d0) - NOTICE > MILD + 200), 'the banner of the first event'); assert.ok(FIRST > MILD + 1000, 'the first surprise');
  for (const m of OPENERS) assert.ok(at(m.d1) < FIRST, 'and the first event is over before the first surprise');
});
test('people and animals are never worth points: a wave of riders or a family of deer got past gives a push and no more, cars that cut in give points', () => {
  const ride = k => { const got = [], c = { CO: { segAt: () => ({}), onRoad: () => true, phw: () => 4.5 }, MFX: { free() { } }, LANES: [-3, 0, 3], SP: -340, dist: 3000, speed: 25, falls: 0, rand: () => 0, free: () => true, tell() { }, good() { }, bad() { }, rush() { },
    bike: z => ({ v: -9, g: { position: { z } } }), deer: z => ({ v: 0, g: { position: { z } } }), gate: z => ({ v: 11, g: { position: { z } } }), safe: n => got.push('points ' + n), past: () => got.push('past') }, A = createActs(c), o = []; for (const f of ['bike', 'deer']) { const was = c[f]; c[f] = z => { const q = was(z); o.push(q); return q; }; }
    A.reset(3); A.force(k); for (let i = 0; i < 2400 && !got.length; i++) { c.dist += 25 / 60; for (const q of o) q.g.position.z += (25 - q.v) / 60; A.step(c.dist + 830); } return got; };
  assert.deepEqual(ride('bikes'), ['past']); assert.deepEqual(ride('deer'), ['past']); assert.deepEqual(ride('cars'), ['points 1']); assert.deepEqual(Object.keys(ACTS).filter(k => ACTS[k].alive), ['bikes', 'deer']);
});
