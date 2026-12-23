// the back row (js/backplan.js): behind the street trees nobody looks over bare lawn to the horizon, and nothing it puts there stands in anything's way
import test from 'node:test'; import assert from 'node:assert/strict';
import { plan, standing, bare, PARKS, EDGE, LAP, SEE } from '../../js/backplan.js'; import { JUNCTIONS } from '../../js/junctions.js'; import { BUILDINGS, LEGS } from '../../js/pangyo.js';

const real = standing(), lots = plan(real);
const walls = lots.flatMap(l => l.parts.map(p => ({ side: l.side, d0: p.d0, d1: p.d1, near: p.u0, far: p.u1 })));

test('no stretch longer than 60 m lies bare between the road and the horizon (parks apart)', () => {
  for (const side of [1, -1]) {
    assert.ok(bare(side, real).some(([a, b]) => b - a > 200), 'the map alone leaves long ones');
    for (const [a, b] of bare(side, real, walls)) assert.ok(b - a <= 60, `${side > 0 ? 'right' : 'left'} ${a}-${b} is bare`);
  }
});
test('the back row stands 35 to 90 m from the road, clear of the buildings of the map and of the side streets', () => {
  for (const w of walls) {
    assert.ok(w.near >= 33 && w.far <= 90, `${w.d0}: ${w.near}..${w.far}`);
    for (const r of real) if (r.side === w.side && r.near < w.far && r.far > w.near) assert.ok(w.d1 <= r.d0 || w.d0 >= r.d1, `${w.side} ${w.d0}-${w.d1} stands in the building at ${r.d0}-${r.d1}`);
    for (const j of JUNCTIONS) assert.ok(w.d1 < j.d - 11 || w.d0 > j.d + 11, `${w.d0}-${w.d1} stands in the side street at ${j.d}`);
  }
});
test('two houses of the row never overlap, and none looks like one of the last four beside it', () => {
  for (const side of [1, -1]) { const row = lots.filter(l => l.side === side); row.forEach((l, i) => { if (i) assert.ok(l.d0 >= row[i - 1].d1 - .01); for (let k = 1; k <= 4 && i - k >= 0; k++) if (l.d0 - row[i - k].d1 < 200) assert.notEqual(l.look, row[i - k].look, `${side} ${l.d0}`); }); }
});
test('the real parks and the 운중천 stay free of houses', () => {
  const trail = LEGS.find(l => l.kind === 'park');
  for (const w of walls) { for (const p of PARKS) if (p.side === w.side) assert.ok(w.d1 <= p.d0 || w.d0 >= p.d1); assert.ok(w.side < 0 || w.d1 < trail.d0 + 44 || w.d0 > trail.d1 - 25, `${w.d0} stands in the valley`); }
});
test('nothing of a lot reaches the pavement, and parked cars stand inside their yard and off the path', () => {
  for (const l of lots) { if (l.yard) { assert.ok(l.yard.u0 > EDGE[l.side] + 3); for (const [, u, d] of l.yard.cars) assert.ok(u > l.yard.u0 && u < l.yard.u1 && d > l.yard.d0 && d < l.yard.d1 && Math.abs(d - l.path) > 2); } for (const [u] of l.trees) assert.ok(u > EDGE[l.side] + 2); for (const [u] of l.hedge) assert.ok(u > EDGE[l.side] + 2); assert.ok(l.d0 >= 0 && l.d1 <= LAP); }
});
test('the plan is the same every time', () => { assert.deepEqual(plan(real), lots); assert.ok(BUILDINGS.length && SEE >= 45); });
