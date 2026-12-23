// The ride's surprises: which comes when (js/acts.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { ACTS, FIRST, GAP, Acts } from '../../js/acts.js';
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
