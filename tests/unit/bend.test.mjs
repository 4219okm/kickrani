import test from 'node:test'; import assert from 'node:assert/strict';
import { Way, REACH, CELL, BACK, NODES } from '../../js/bend.js';
const W = new Way([[800, 1800], [2200, 4200], [4900, 6300]], 7788);
const drawn = (d, s, k = 0) => { const n = [], c = W.nodes(d, n), u = (s + BACK + c) / CELL, i = Math.floor(u), t = u - i; return n[i * 2 + k] * (1 - t) + n[i * 2 + 2 + k] * t; };
test('where nothing bends the way is straight on, and it starts and ends a bend without a kink', () => {
  assert.equal(W.heading(400), 0); assert.equal(W.curve(2000), 0); for (const d of [800, 1800, 2200, 4200]) assert.ok(Math.abs(W.heading(d + .5) - W.heading(d - .5)) < 1e-3); const n = []; W.nodes(100, n); assert.ok(n.length === NODES * 2 && n.every(v => v === 0));
});
test('it does bend: enough to see, never so far that the street turns away', () => {
  let h = 0, c = 0, g = 0; for (let d = 0; d < 7788; d += 5) { h = Math.max(h, Math.abs(W.heading(d))); c = Math.max(c, Math.abs(W.curve(d))); g = Math.max(g, Math.abs(W.grade(d))); }
  assert.ok(h > .15 && h < .32, `heading ${h}`); assert.ok(c > .0018 && c < .0055, `curve ${c}`); assert.ok(g > .025 && g < .06, `grade ${g}`);
});
test('the drawn bend is the real one, near by and at the horizon, and nothing moves at the rider', () => {
  let e = 0, o = 0; for (let d = 800; d < 6300; d += 13) { o = Math.max(o, Math.abs(drawn(d, 0)), Math.abs(drawn(d, 0, 1))); for (let s = -35; s <= REACH; s += 15) e = Math.max(e, Math.abs(drawn(d, s) - W.off(d, s)[0]), Math.abs(drawn(d, s, 1) - W.off(d, s)[1])); } assert.ok(o < 1e-9, `at the rider ${o}`); assert.ok(e < .2, `error ${e}`);
});
test('coming nearer, a thing is not seen to shake: its drawn place follows the way\'s own turning', () => {
  const D = 3000; let m = 0; for (let d = 2700; d < 2990; d += .5) { const a = drawn(d, D - d), b = drawn(d + .5, D - d - .5), want = W.off(d + .5, D - d - .5)[0] - W.off(d, D - d)[0]; m = Math.max(m, Math.abs(b - a - want)); } assert.ok(m < .03, `shake ${m}`);
});
test('a point of the street stands still while the rider comes to it: its bearing changes only by the way\'s own turning', () => {
  // world position from d: heading and offset put back; must be the same from everywhere
  const D = 3000, at = d => { const s = D - d, o = W.off(d, s)[0]; return W.X[0] + o + W.at(W.X, d)[0] + W.heading(d) * s; }; const a = at(2700); for (const d of [2750, 2850, 2950, 2999]) assert.ok(Math.abs(at(d) - a) < 1e-6);
});
test('over the end of a lap the way goes on', () => { const w = new Way([[0, 7788]], 7788); const a = w.off(7700, 200)[0]; assert.ok(Number.isFinite(a) && Math.abs(a) < 60); assert.ok(Math.abs(w.off(7787.9, 1)[0]) < .1); });
