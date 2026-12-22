// the stream valley's numbers (js/streamway.js): what the ride and the scenery both stand on
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../../js/streamway.js';
import { layout } from '../../js/lines.js';

test('the trail leaves the pavement and comes back to it at the pavement\'s height, without a jump', () => {
  for (const d of [W.IN, W.OUT]) { assert.ok(Math.abs(W.x(d) - 7.7) < 1e-6); assert.ok(Math.abs(W.y(d) - .16) < 1e-6); }
  for (let d = W.IN; d < W.OUT; d++) {
    assert.ok(Math.abs(W.x(d + 1) - W.x(d)) < .52, 'sideways at ' + d);        // no steeper than the way it had before
    assert.ok(Math.abs(W.y(d + 1) - W.y(d)) < .1, 'height at ' + d);
    assert.ok(Math.abs(W.y(d + 1) - 2 * W.y(d) + W.y(d - 1)) < .012, 'a crest that throws the rider at ' + d);
  }
});
test('it drops two to three metres into the valley and runs above the water', () => {
  let lo = 9; for (let d = W.IN; d < W.OUT; d++) lo = Math.min(lo, W.y(d));
  assert.ok(lo < -2 && lo > -3.1, 'lowest ' + lo);
  for (const p of W.LINE) if (p.d > W.IN && p.d < W.OUT) assert.ok(W.y(p.d) - p.y > .4 || p.x < W.EDGE + 3, 'wet wheels at ' + p.d);
});
test('the water is five to nine metres wide and keeps off the trail, but for the one crossing', () => {
  for (const p of W.LINE) {
    if (p.s > 24) assert.ok(p.w * 2 > 5 && p.w * 2 < 9.6, 'width ' + p.w * 2);
    if (p.d > W.PORTAL + 14 && p.d < W.CROSS - 16) assert.ok(W.x(p.d) - p.x - p.w > W.HALF + 1, 'at ' + p.d);
  }
});
test('the ground meets the pavement and the trail, and is carved under the water', () => {
  for (let d = W.G0 + 4; d < W.G1; d += 7) assert.ok(Math.abs(W.ground(W.EDGE + .3, d)) < .35 || W.water(W.EDGE + .3, d).a < 6, 'kerb at ' + d);
  for (let d = W.IN + 40; d < W.OUT - 40; d += 5) { if (Math.abs(d - W.CROSS) < 14) continue; for (const o of [-2.2, 0, 2.2]) { const g = W.y(d) - W.ground(W.x(d) + o, d); assert.ok(g > .02 && g < .12, `trail at ${d}: ${g}`); } }
  for (const p of W.LINE) if (p.x > W.EDGE + 1 && p.x < 200) assert.ok(W.ground(p.x, p.d) < p.y - .3);
});
test('the foot bridges pass well over the rider, even in a jump', () => {
  for (const b of W.BRIDGES) { const s = W.span(b); for (const o of [-2.2, 0, 2.2]) assert.ok(s.y(W.x(b) + o) - .34 - W.y(b) > 3.9); }
});
test('the old line, by which the trees\' dice are thrown, is still what it was', () => {
  const f = Math.fround, sm = t => t * t * (3 - 2 * t);
  assert.equal(W.was(W.D0 + 25), f(7.7 * sm(.5))); assert.equal(W.was(W.IN + 25), f(7.7 + 16.3 * sm(.5)));
  const i = W.IN + 50 + 200, q = 200; assert.equal(W.was(i), f(24 + 7 * Math.sin(q / 42) + 2.5 * Math.sin(q / 17 + 1)));
  assert.equal(W.was(W.D1), f(0));
});
test('no ramp throws the rider into a foot bridge, no log rail runs into the rails of the crossing', () => {
  const CO = { S: s => 9000 + s, SEGS: [{ d0: 0, d1: 9, kind: 'ramp', bridge: 1 }, { d0: W.IN + 50, d1: W.OUT - 50, kind: 'park', wig: 1 }] };   // the stretch as js/course.js lays it
  const L = layout(CO).filter(f => f.d > W.IN && f.d < W.OUT), R = L.filter(f => f.k === 'ramp'), G = L.filter(f => f.kind === 'log'); assert.ok(R.length && G.length);
  for (const f of R) for (const b of W.BRIDGES) assert.ok(b < f.d - 3 || b > f.d + 48, `ramp ${f.d}, bridge ${b}`);
  for (const f of G) assert.ok(f.d + f.len < W.CROSS - 11 || f.d > W.CROSS + 11, 'log rail ' + f.d);
});
test('what crosses the trail stands on it, also over the stream', () => {
  for (let d = W.IN; d < W.OUT; d += 1) for (const o of [-2.2, 0, 2.2]) assert.ok(Math.abs(W.footing(W.x(d) + o, d) + .07 - W.y(d)) < .12, `at ${d}: ${W.footing(W.x(d) + o, d) - W.y(d)}`);
});
