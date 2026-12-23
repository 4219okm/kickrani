import test from 'node:test'; import assert from 'node:assert/strict';
import { Way, REACH, CELL, BACK, NODES, inner } from '../../js/bend.js';
const Q = Math.PI / 2;
const W = new Way([[800, 1800], [2200, 4200], [4900, 6300]], 7788);                                  // roads that sway
const C = new Way([], 7788, { turns: [[1062, 1092, Q], [1170, 1200, -Q], [3000, 3400, -Math.PI]] });   // square corners and a long half turn
// what is drawn s metres ahead of a rider at d: the line through the nodes ([right, up, ahead, turned by])
const drawn = (w, d, s, k = 0) => { const n = [], c = w.nodes(d, n), u = (s + BACK + c) / CELL, i = Math.floor(u), t = u - i; return n[i * 4 + k] * (1 - t) + n[i * 4 + 4 + k] * t; };
test('where nothing bends the way is straight on, and it starts and ends a bend without a kink', () => {
  assert.equal(W.heading(400), 0); assert.equal(W.curve(2000), 0); for (const d of [800, 1800, 2200, 4200]) assert.ok(Math.abs(W.heading(d + .5) - W.heading(d - .5)) < 1e-3);
  const n = []; W.nodes(100, n); assert.equal(n.length, NODES * 4); for (let i = 0; i < NODES; i++) { assert.ok(Math.abs(n[i * 4]) < 1e-9 && Math.abs(n[i * 4 + 1]) < 1e-9 && Math.abs(n[i * 4 + 3]) < 1e-9); assert.ok(Math.abs(n[i * 4 + 2] - (i * CELL - BACK)) < 1e-6); }
});
test('it does bend: enough to see, never so far that the street turns away', () => {
  let h = 0, c = 0, g = 0; for (let d = 0; d < 7788; d += 5) { h = Math.max(h, Math.abs(W.heading(d))); c = Math.max(c, Math.abs(W.curve(d))); g = Math.max(g, Math.abs(W.grade(d))); }
  assert.ok(h > .15 && h < .32, `heading ${h}`); assert.ok(c > .0018 && c < .0055, `curve ${c}`); assert.ok(g > .025 && g < .06, `grade ${g}`);
});
test('a corner turns by just what it says, and is over where it says', () => {
  assert.equal(C.heading(1062), 0); assert.ok(Math.abs(C.heading(1092) - Q) < 1e-9); assert.ok(Math.abs(C.heading(1077) - Q / 2) < 1e-6); assert.ok(Math.abs(C.heading(1200)) < 1e-9); assert.ok(Math.abs(C.heading(7788) + Math.PI) < 1e-9);
});
for (const [name, w, a, b] of [['swaying roads', W, 800, 6300], ['square corners', C, 980, 1260]]) {
  test(`the drawn bend is the real one, near by and at the horizon, and nothing moves at the rider (${name})`, () => {
    let e = 0, o = 0, t = 0; for (let d = a; d < b; d += w === C ? 1.7 : 13) { for (const k of [0, 1, 2]) o = Math.max(o, Math.abs(drawn(w, d, 0, k))); t = Math.max(t, Math.abs(drawn(w, d, 0, 3))); for (let s = -35; s <= REACH; s += 15) { const f = w.off(d, s); for (const k of [0, 1, 2]) e = Math.max(e, Math.abs(drawn(w, d, s, k) - f[k])); } }
    assert.ok(o < 1e-9, `at the rider ${o}`); assert.ok(e < (w === C ? 2 : .2), `error ${e}`); assert.ok(t < (w === C ? .04 : .001), `turned at the rider ${t}`);
  });
  test(`coming nearer, a thing is not seen to shake: its drawn place follows the way's own turning (${name})`, () => {
    const D = w === C ? 1230 : 3000; let m = 0; for (let d = D - 290; d < D - 10; d += .5) for (const k of [0, 2]) { const a = drawn(w, d, D - d, k), b = drawn(w, d + .5, D - d - .5, k), want = w.off(d + .5, D - d - .5)[k] - w.off(d, D - d)[k]; m = Math.max(m, Math.abs(b - a - want)); } assert.ok(m < (w === C ? .7 : .03), `shake ${m}`);
  });
  test(`a point of the street stands still while the rider comes to it (${name})`, () => {   // turned back into the world: the same place from everywhere
    const D = w === C ? 1230 : 3000, at = d => { const [r, , f] = w.off(d, D - d), h = w.heading(d), c = Math.cos(h), s = Math.sin(h); return [w.at(w.X, d) + r * c + f * s, w.at(w.F, d) - r * s + f * c]; }, a = at(D - 300);
    for (const u of [250, 150, 50, 1]) at(D - u).forEach((v, i) => assert.ok(Math.abs(v - a[i]) < 1e-6));
  });
}
test('the view swings round a square corner evenly: how fast it turns never jumps', () => {
  const far = d => { const n = []; C.nodes(d, n); return n[(NODES - 1) * 4 + 3]; }, w = []; for (let d = 1050; d < 1105; d += .47) w.push(far(d) - C.at(C.H, Math.floor(d / CELL) * CELL + REACH + 16)); let j = 0, top = 0;
  for (let i = 2; i < w.length; i++) { const a = (w[i] - w[i - 1]) / .47, b = (w[i - 1] - w[i - 2]) / .47; j = Math.max(j, Math.abs(a - b)); top = Math.max(top, Math.abs(a)); } assert.ok(j < top * .22, `jump ${j} of ${top}`);
});
test('over the end of a lap the way goes on, whole turns further round', () => {
  const w = new Way([[0, 7788]], 7788), a = w.off(7700, 200)[0]; assert.ok(Number.isFinite(a) && Math.abs(a) < 60); assert.ok(Math.abs(w.off(7787.9, 1)[0]) < .1);
  assert.ok(Math.abs(C.heading(7788 + 1092) - (Q - Math.PI)) < 1e-9);
});
test('on the inner side of a sharp corner nothing is drawn beyond the corner\'s own middle, and nothing changes where it is gentle', () => {
  assert.equal(inner(5, .02), 5); assert.equal(inner(-30, .07), -30); let was = 0; for (let x = 0; x < 80; x += 1) { const y = inner(x, .07); assert.ok(y >= was && y < 1 / .07, `${x} ${y}`); was = y; }
});
