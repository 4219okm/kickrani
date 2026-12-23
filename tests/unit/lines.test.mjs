import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout, railTop, HOLD, EASE, flight } from '../../js/lines.js'; import { JUNCTIONS } from '../../js/junctions.js'; import { RAMPS } from '../../js/ride.js'; import { MISSIONS } from '../../js/missions.js';
// a small course of the same make-up
const segs = [{ d0: 0, d1: 190, kind: 'road' }, { d0: 190, d1: 330, kind: 'walk', onR: 1 }, { d0: 330, d1: 510, kind: 'ramp', bridge: 1 }, { d0: 510, d1: 690, kind: 'mall', indoor: 1 }, { d0: 690, d1: 1800, kind: 'road' }, { d0: 1800, d1: 2300, kind: 'park', wig: 1 }];
const CO = { SEGS: segs, S: s => 3000 + s }, L = layout(CO);
test('the lines come in order, ramps clear of rails, none past the end of its road', () => {
  for (let i = 1; i < L.length; i++) assert.ok(L[i].d >= L[i - 1].d);
  const made = L.filter(f => f.k === 'rail' && f.made); assert.ok(made.length > 5);
  for (const r of made) { const s = segs.find(s => r.d >= s.d0 && r.d < s.d1); assert.ok(s, String(r.d)); assert.ok(r.d + r.len < s.d1, `${r.d}+${r.len}`); }
});
test('something to ride comes at least every 150 m on a road', () => {
  const on = L.filter(f => f.d > 690 && f.d < 1800).map(f => f.d); for (let i = 1; i < on.length; i++) assert.ok(on[i] - on[i - 1] <= 150);
  assert.ok(on.length >= 8);
});
test('a made rail starts and ends at the ground; a handrail has its height all along', () => {
  const r = { made: 1, len: 40, h: HOLD.guard }; assert.equal(railTop(r, 0), 0); assert.equal(railTop(r, 40), 0); assert.ok(Math.abs(railTop(r, EASE + 1) - r.h) < 1e-9);
  assert.equal(railTop({ made: 0, len: 40, h: 1.1 }, 0), 1.1);
});
// the loop's own roads (js/course.js needs three.js, so its numbers are written down here)
const ROADS = [[0, 190], [865, 1780], [2233, 4218], [4867, 6308], [6308, 6780]], LOOP = { SEGS: [{ d0: 330, d1: 510, kind: 'ramp', bridge: 1 }, ...ROADS.map(([d0, d1]) => ({ d0, d1, kind: 'road' }))].sort((a, b) => a.d0 - b.d0), S: s => 6958 + s };
test('a ramp and its foot stand clear of the side streets', () => {
  const r = layout(LOOP, JUNCTIONS).filter(f => f.k === 'ramp' && f.d < 6780); assert.ok(r.filter(f => f.big).length >= 14);
  for (const f of r) for (const j of JUNCTIONS) { const len = RAMPS[f.big ? 'big' : 'line'].len; assert.ok(f.d - len >= j.d + 20 - 1e-6 || f.d <= j.d - 20 + 1e-6, `${f.d} at the street at ${j.d}`); }
});
test('no sign hangs over the road where a rider comes flying off a big ramp', () => {
  const src = readFileSync(new URL('../../js/roads.js', import.meta.url), 'utf8'), signs = [...src.match(/const SIGNS = (\[\[.*?\]\]);/)[1].matchAll(/\[(\d+),/g)].map(m => +m[1]); assert.ok(signs.length > 10);
  const big = layout(LOOP, JUNCTIONS).filter(f => f.big).map(f => f.d), bus = MISSIONS.flatMap(m => m.ramps || []); assert.equal(bus.length, 3);
  for (const d of signs) { assert.ok(!flight(d, big), `the sign at ${d}`); for (const b of bus) assert.ok(d < b - 5 || d > b + 60, `the sign at ${d}, the bus ramp at ${b}`); }
  assert.ok(flight(50, [7788 - 10])); assert.ok(!flight(1000, [1010]));
});
