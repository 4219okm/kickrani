// A player's first ride: its street, made by hand (js/firstride.js), and the clear first seconds of every later one.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as FR from '../../js/firstride.js'; import { RAMPS, flightTime } from '../../js/ride.js'; import { spots } from '../../js/orders.js'; import { ROOMS, standable } from '../../js/roomplan.js';
// half the way's width there (js/course.js needs three.js, so its numbers are written down here)
const HW = [[326, 3.4], [420, 2.6], [486, 2.4], [496, 3], [506, 3.4], [546, 2.6], [650, 2.4], [700, 2.6], [1e9, 4]], hwAt = m => HW.find(q => m <= q[0])[1], at = k => FR.THINGS.filter(t => t.k === k);

test('the first ramp is as wide as the way and comes when its word has been read', () => {
  const r = RAMPS.wide, hw = hwAt(FR.RAMP); assert.ok(r.hit >= hw, `${r.hit} m of ramp on ${hw} m of way`); assert.equal(r.up, RAMPS.big.up); assert.ok(FR.RAMP / FR.PACE > 4 && FR.RAMP / FR.PACE < 6, 'reached after ' + FR.RAMP / FR.PACE);
  assert.deepEqual(at('ramp').map(t => t.m), [FR.RAMP]);
});
test('nothing stands or walks in the way until the first delivery is behind the rider, least of all where the ramp lands them', () => {
  const land = FR.RAMP + flightTime(RAMPS.wide) * 24; assert.ok(land < FR.RING - 90, 'landed with the ring still well ahead'); assert.ok(FR.RING < FR.SAFE - 100);
  for (const t of FR.THINGS) if (t.k !== 'cup' && t.k !== 'ramp') assert.ok(t.m >= FR.SAFE, `${t.k} at ${t.m}`);
});
test('cups lead from the landing over to the first ring, which stands on the right', () => {
  const g = at('cup').filter(t => t.m > FR.RAMP + 45 && t.m < FR.RING), e = spots(hwAt(FR.RING))[2]; assert.ok(g.length >= 8); assert.ok(Math.abs(g[0].u) < .2); assert.ok(Math.abs(g[g.length - 1].u - e) < .4); for (let i = 1; i < g.length; i++) assert.ok(g[i].u >= g[i - 1].u && g[i].m > g[i - 1].m);
});
test('after it one thing at a time: at most one in three seconds, never two side by side, always room beside it', () => {
  const l = FR.THINGS.filter(t => !['cup', 'ramp'].includes(t.k)); assert.ok(l.length >= 2); l.forEach((t, i) => { if (i) assert.ok(t.m - l[i - 1].m >= 60, `${t.m} after ${l[i - 1].m}`); const hw = hwAt(t.m); assert.ok(Math.abs(t.u) <= hw && hw + Math.abs(t.u) > 2.4, `${t.k} at ${t.u} of ${hw}`); assert.ok(t.m < FR.MILD); });
  assert.ok(FR.MILD / 25 > 45, 'the first three quarters of a minute');
});
test('the things are in the order of the way', () => { for (let i = 1; i < FR.THINGS.length; i++) assert.ok(FR.THINGS[i].m >= FR.THINGS[i - 1].m); });
test('the first ring stands on the right; missed, the next ones stand where the rider rides', () => {
  assert.equal(FR.ringPlace([0, 1, 2], 0, 0, 3), 2); assert.equal(FR.ringPlace([0, 1], 0, 0, 3), 1); assert.equal(FR.ringPlace([0, 1, 2], 1, -2.4, 3), 0); assert.equal(FR.ringPlace([0, 1, 2], 1, .3, 3), 1); assert.equal(FR.ringPlace([0, 2], 2, 2, 3), 2);
});
test('on every later ride nothing is met within the first six seconds, whichever way it goes', () => {
  const s = (z, v) => FR.soon({ z, v }); assert.equal(s(100, 0), true); assert.equal(s(170, 0), false); assert.equal(s(170, -5), true, 'coming nearer'); assert.equal(s(200, -5), false); assert.equal(s(100, 12), false, 'going on ahead'); assert.equal(s(-10, 0), false, 'behind');
});
test('the first room of the course has rows of its own: nothing of the first ride falls into it, nor does its ring', () => {
  const l = 7788, inside = m => ROOMS.some(r => { const d = ((m - 830) % l + l) % l; return d > r.d0 - 14 && d < r.d1 + 6 || d - l > r.d0 - 14; });
  for (const t of FR.THINGS) assert.ok(!inside(t.m), `${t.k} at ${t.m}`); assert.ok(!inside(FR.RING)); assert.ok(!standable(l - 3) && standable(l - 20), 'the lap closes in front of a room');
});
test('in the first places too one thing at a time: of what lies about there each stands alone, the building and the cups stay', () => {
  let last = -1e9; const kept = [[10, 'cone'], [10, 'cups'], [10.5, 'pallets'], [40, 'own'], [48, 'rollcage'], [71, 'cone'], [90, 'stools'], [131, 'drums']].filter(([d, k]) => { const ok = FR.alone(last, d, k); if (ok && !FR.BUILT.has(k)) last = d; return ok; });
  assert.deepEqual(kept.map(q => q[1]), ['cone', 'cups', 'own', 'cone', 'drums']);
});
