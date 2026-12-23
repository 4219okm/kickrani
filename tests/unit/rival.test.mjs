import test from 'node:test'; import assert from 'node:assert/strict'; import { Rival, meets, LEADS } from '../../js/rival.js'; import { ROOMS } from '../../js/roomplan.js';
const env = o => ({ d: 0, x: 0, v: 28, hw: 3.4, bad: () => 0, floor: () => 0, gap: () => null, curve: () => 0, ...o });
const ride = (R, e, sec, f) => { for (let i = 0; i < sec * 60; i++) { e.d += e.v / 60; const m = R.step(1 / 60, e); f && f(m, i); } };
test('it is there before the first room of each group, far enough off not to be seen coming into being', () => {
  for (const [a, b] of LEADS) { assert.ok(b - a > 500); assert.ok(ROOMS.some(r => r.d0 === a), a); assert.ok(meets(a - 330, 7788)); assert.equal(meets(a - 330 + 7788, 7788).at, a + 7788); assert.equal(meets(a + 40, 7788), null); }
});
test('caught up with, it holds its lead a while, just ahead and to be seen, then it can be passed', () => {
  const R = new Rival(); R.begin(330, 900, 3); const e = env(); let passed = 0, least = 99, held = 0; ride(R, e, 40, m => { const g = R.d - e.d; if (R.phase === 'lead' && R.lead > 1) { least = Math.min(least, g); held += 1 / 60; assert.ok(g < 60, g); } if (m === 'passed') passed++; });
  assert.ok(least > 5, least); assert.ok(held > 5, held); assert.equal(passed, 1); assert.equal(R.on, false, 'and then it is gone');
});
test('whoever is slow does not lose sight of it, whoever is fast does not run into it at once', () => { for (const v of [16, 24, 36, 48]) { const R = new Rival(); R.begin(330, 1100, 1); const e = env({ v }); let far = 0, met = 0; ride(R, e, 16, () => { if (R.phase === 'lead') { met = 1; far = Math.max(far, R.d - e.d); } }); assert.ok(met || v < 20, v); if (met) assert.ok(far < 70, `${v} ${far}`); } });
test('it goes round what stands in the way and stays on the way', () => {
  const R = new Rival(); R.begin(40, 900, 2); const e = env({ bad: (d, x) => Math.abs(d - 200) < 8 && x > -1 ? 1 : 0 }); let at = null; ride(R, e, 12, () => { assert.ok(Math.abs(R.x) <= e.hw - .5); if (Math.abs(R.d - 200) < .6) at = R.x; }); assert.ok(at < -1, at);
});
test('it leaps over gaps and drops off ledges, and comes down on the ground', () => {
  const R = new Rival(); R.begin(40, 900, 2); let high = 0; const e = env({ floor: d => d < 150 ? 12 : d < 250 ? 10 : 0, gap: d => d >= 150 && d < 168 ? { left: 168 - d, lift: 5 } : null }); ride(R, e, 12, () => { assert.ok(R.y >= e.floor(R.d) - .02 || e.gap(R.d), `${R.d} ${R.y}`); high = Math.max(high, R.y); }); assert.ok(high > 12.4, high); assert.ok(R.y < .01);
});
test('it leans into the bends, and slides round square corners', () => { const R = new Rival(); R.begin(40, 900, 2); const e = env({ curve: d => d > 100 && d < 130 ? .055 : 0 }); let s = 0, l = 0; ride(R, e, 9, () => { s = Math.max(s, R.slide); l = Math.min(l, R.lean); }); assert.ok(s > .7, s); assert.ok(l < -.3, l); assert.ok(Math.abs(R.slide) < .05); });
test('touched, it moves aside: a knock, no fall', () => { const R = new Rival(); R.begin(5, 900, 2); const e = env({ d: 4.4, x: .3 }); R.x = 0; const m = R.step(1 / 60, e); assert.equal(m, 'knock'); assert.ok(R.vx < 0); assert.equal(R.step(1 / 60, e), null, 'once'); });
