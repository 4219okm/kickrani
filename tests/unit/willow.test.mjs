// the willows by the water (js/willow.js), in numbers: how many triangles one may cost on a phone, that every twig springs from a bough, and that none hangs into the way
import test from 'node:test'; import assert from 'node:assert/strict'; import './rooms-node.mjs';
const { Willows } = await import('../../js/willow.js');
const at = (S, i) => S.p.slice(i * 3, i * 3 + 3), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// the bunches of a mesh: runs of vertices whose metres of twig (aH.x) grow from 0; a bough's vertices all have 0
const bunches = S => { const out = []; for (let i = 0; i + 3 < S.p.length / 3; i += 1) if (S.h[i * 3] === 0 && S.h[i * 3 + 3] === 0 && S.h[i * 3 + 6] > 0) { let j = i + 2; while (S.h[j * 3] > 0) j++; out.push([i, j]); i = j - 1; } return out; };
const seeds = Array.from({ length: 12 }, (_, i) => ({ x: i * 3.1 - 14, y: .1, z: i * 7.7, h: 7.6 + i * .3, reach: 3.8 + i * .2, lean: (i % 3 - 1) * 1.4, boughs: 9 + i % 5 }));

test('a willow costs at most 2.5k triangles near by and 500 far off, its stem (48) included', () => {
  for (const o of seeds) { const W = new Willows(); W.plant(o); assert.ok(W.near.i.length / 3 + 48 <= 2500, `near ${W.near.i.length / 3}`); assert.ok(W.far.i.length / 3 + 48 <= 500, `far ${W.far.i.length / 3}`); assert.ok(W.near.i.length / 3 > 1200); }
});
test('every bunch of twigs springs from a bough, none starts in the air', () => {
  for (const o of seeds.slice(0, 4)) { const W = new Willows(), st = W.plant(o), S = W.near, n = S.p.length / 3, B = bunches(S), leaf = new Uint8Array(n); for (const [a, b] of B) leaf.fill(1, a, b); assert.ok(B.length > 100); const wood = [st.pts[3]]; for (let i = 0; i < n; i++) if (!leaf[i]) wood.push(at(S, i));
    // the boughs' vertices stand up to 1.7 m apart along them: half of that and a little
    for (const [a] of B) { const p = at(S, a).map((v, k) => (v + at(S, a + 1)[k]) / 2); assert.ok(Math.min(...wood.map(w => dist(w, p))) < 1, `${p.map(v => v.toFixed(1))}`); } }
});
test('no twig hangs lower than it may, and their lengths differ', () => {
  for (const o of seeds.slice(0, 6)) { const W = new Willows(); W.plant({ ...o, low: () => 3.2 }); const S = W.near, len = []; for (const [a, b] of bunches(S)) { for (let i = a; i < b; i++) assert.ok(at(S, i)[1] > 3, `${at(S, i)[1]}`); len.push(S.h[(b - 1) * 3]); } assert.ok(Math.max(...len) > 2 * Math.min(...len)); }
});
