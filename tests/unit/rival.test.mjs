import test from 'node:test'; import assert from 'node:assert/strict'; import { Rival, meets, LEADS, GOAL } from '../../js/rival.js'; import { ROOMS } from '../../js/roomplan.js';
const env = o => ({ d: 0, x: 0, v: 28, hw: 3.4, bad: () => 0, floor: () => 0, gap: () => null, curve: () => 0, ...o });
const ride = (R, e, sec, f) => { for (let i = 0; i < sec * 60; i++) { e.d += e.v / 60; const m = R.step(1 / 60, e); f && f(m, i); } };
test('it is there before the first room of each group, far enough off not to be seen coming into being', () => {
  for (const [a, b] of LEADS) { assert.ok(b - a > 500); assert.ok(ROOMS.some(r => r.d0 === a), a); assert.ok(meets(a - 330, 7788)); assert.equal(meets(a - 330 + 7788, 7788).at, a + 7788); assert.equal(meets(a + 40, 7788), null); }
});
// one race: the player at their own pace with a rhythm of their own (boosts, corners), and falls at the seconds given
const race = (n, v, o = {}) => { const R = new Rival(); R.begin(330, 1090, n); const e = env({ v }), out = { back: 0, passed: 0, end: null, far: 0, t: 0 }; let seed = n * 7 + 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let push = 0;
  for (let i = 0; i < 60 * 90 && !out.end; i++) { const t = i / 60; if (i % 180 === 0) push = (rnd() - .5) * 9; const down = (o.falls || []).some(f => t > f && t < f + 1.7); e.v += ((down ? 2 : v + push + (o.last && R.line - e.d < 150 ? o.last : 0)) - e.v) * (down ? .2 : .03); e.d += e.v / 60; const m = R.step(1 / 60, e); if (m === 'back') out.back++; if (m === 'passed') out.passed++; if (m === 'won' || m === 'lost') { out.end = m; out.at = Math.max(R.d, e.d) - R.line; out.gap = e.d - R.d; } if (R.phase === 'lead' || R.phase === 'up') out.far = Math.max(out.far, Math.abs(R.d - e.d)); } return out; };
test('it is a race to a line behind the last room, and it is decided there', () => {
  for (const [a, b] of LEADS) assert.equal(meets(a - 300, 7788).line, b + GOAL); assert.ok(LEADS.every(([, b]) => !ROOMS.some(r => b + GOAL >= r.d0 && b + GOAL < r.d1)), 'the line lies on the street');
  for (let n = 0; n < 12; n++) for (const v of [26, 34, 42]) { const r = race(n, v); assert.ok(r.end, `${n} ${v}`); assert.ok(Math.abs(r.at) < 1.5); assert.ok(r.far < 60, `${r.far} m apart`); }
});
test('who rides at an even pace beats about every second one; who has kept a boost for the end wins, who falls before the line loses', () => {
  let w = 0, W = 0, F = 0, back = 0, N = 0; for (let n = 0; n < 42; n++) for (const v of [30, 36, 42]) { N++; const a = race(n, v); w += a.end === 'won'; back += a.back; W += race(n, v, { last: 9 }).end === 'won'; F += race(n, v, { falls: [(1090 - 90) / v - 2] }).end === 'won'; }
  assert.ok(w / N > .35 && w / N < .75, `even ${(100 * w / N).toFixed(0)} %`); assert.ok(W / N > .8, `with a push ${(100 * W / N).toFixed(0)} %`); assert.ok(F / N < .45, `with a fall ${(100 * F / N).toFixed(0)} %`); assert.ok(back / N >= .8 && back / N <= 2.2, `past again ${(back / N).toFixed(2)} times`);
});
test('whoever is slow does not lose sight of it, whoever is fast does not run into it at once', () => { for (const v of [16, 24, 36, 48]) { const R = new Rival(); R.begin(330, 1100, 1); const e = env({ v }); let far = 0, met = 0; ride(R, e, 16, () => { if (R.phase === 'lead') { met = 1; far = Math.max(far, R.d - e.d); } }); assert.ok(met || v < 20, v); if (met) assert.ok(far < 70, `${v} ${far}`); } });
test('it goes round what stands in the way and stays on the way', () => {
  const R = new Rival(); R.begin(40, 900, 2); const e = env({ x: 2.6, bad: (d, x) => Math.abs(d - 200) < 8 && x > -1 ? 1 : 0 }); let at = null; ride(R, e, 12, () => { assert.ok(Math.abs(R.x) <= e.hw - .5); if (Math.abs(R.d - 200) < .6) at = R.x; }); assert.ok(at < -1, at);
});
test('it leaps over gaps and drops off ledges, and comes down on the ground', () => {
  const R = new Rival(); R.begin(40, 900, 2); let high = 0; const e = env({ floor: d => d < 150 ? 12 : d < 250 ? 10 : 0, gap: d => d >= 150 && d < 168 ? { left: 168 - d, lift: 5 } : null }); ride(R, e, 12, () => { assert.ok(R.y >= e.floor(R.d) - .02 || e.gap(R.d), `${R.d} ${R.y}`); high = Math.max(high, R.y); }); assert.ok(high > 12.4, high); assert.ok(R.y < .01);
});
test('it leans into the bends, and slides round square corners', () => { const R = new Rival(); R.begin(40, 900, 2); const e = env({ curve: d => d > 100 && d < 130 ? .055 : 0 }); let s = 0, l = 0; ride(R, e, 9, () => { s = Math.max(s, R.slide); l = Math.min(l, R.lean); }); assert.ok(s > .7, s); assert.ok(l < -.3, l); assert.ok(Math.abs(R.slide) < .05); });
test('touched, it moves aside: a knock, no fall', () => { const R = new Rival(); R.begin(5, 900, 2); const e = env({ d: 4.4, x: .3 }); R.x = 0; const m = R.step(1 / 60, e); assert.equal(m, 'knock'); assert.ok(R.vx < 0); assert.equal(R.step(1 / 60, e), null, 'once'); });
test('where the ground breaks off a little before the gap is told, it leaps all the same and is well over what lies in it', () => {
  for (const v of [20, 28, 38]) { const R = new Rival(); R.begin(40, 900, 2); let low = 99; const e = env({ v, floor: d => d < 148.6 ? 3 : d < 173 ? 0 : 3, gap: d => d >= 150 && d < 173 ? { left: 173 - d, lift: 4.6 } : null }); ride(R, e, 14, () => { if (R.d > 156 && R.d < 166) low = Math.min(low, R.y); }); assert.ok(low > 4 && low < 99, `${v}: ${low}`); assert.ok(R.y > 2.98); }
});
