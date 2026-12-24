import './rooms-node.mjs'; import test from 'node:test'; import assert from 'node:assert/strict';
const B = await import('../../js/bend.js'), RP = await import('../../js/roomplan.js'), { World } = await import('../../js/rooms/world.js');
// a way that curls round by three quarters of a circle (the ramp of js/rooms/bridge.js), and what is built beside it on the map
const R = RP.ROOMS.find(r => r.id === 'bridge'), W = new B.Way([], 7788, { turns: RP.cornersOf([]) }), one = new B.Way([], 7788, { turns: RP.cornersOf([], [R]) }), M = new World(R), [u0, u1, rad] = R.corners[0];
test('the sun stays where it is on the straight way before and after a curl, on every lap', () => {
  assert.ok(Math.abs(rad) > Math.PI); for (const lap of [0, 1, 3]) for (const u of [0, 20, 60, 270, 290, 310]) { const d = lap * 7788 + R.d0 + u, a = W.skyTurn(d), b = W.skyTurn(d + 1); assert.ok(Math.abs(Math.sin(a / 2)) < Math.sin(.35), `u ${u} lap ${lap}: ${(a * 57.3).toFixed(0)}`); assert.ok(Math.abs(a - b) < .012, `u ${u}: a jerk of ${(a - b).toFixed(3)}`); }
  for (let d = 0; d < 7788; d++) assert.ok(Math.abs(W.slow(d + 1) - W.slow(d)) < .02, `evened bearing at ${d}`); assert.ok(Math.abs(W.slow(7788 + 300) - W.slow(300) - (W.T - rad / Math.abs(rad) * 2 * Math.PI)) < .02);
});
// where the point (x, u) of the room is on the map as the shader draws it from a rider at ru
const drawn = (x, u, ru) => { const d = R.d0 + ru, n = new Float32Array(B.NODES * 4), c = one.nodes(d, n), v = (u - ru + B.BACK + c) / B.CELL, q = Math.max(0, Math.min(B.NODES - 1.001, v)), i = Math.floor(q), t = q - i, m = k => n[i * 4 + k] * (1 - t) + n[i * 4 + 4 + k] * t, a = m(3), i0 = Math.max(0, i - 1), i1 = Math.min(B.NODES - 1, i + 2);
  const k0 = (n[i * 4 + 7] - n[i0 * 4 + 3]) / ((i + 1 - i0) * 4), k1 = (n[i1 * 4 + 3] - n[i * 4 + 3]) / ((i1 - i) * 4), X = B.inner(x, k0 + (k1 - k0) * t), r = (v - q) * 4, px = m(0) + X * Math.cos(a) + r * Math.sin(a), pf = m(2) - X * Math.sin(a) + r * Math.cos(a), h = one.heading(d); return [px * Math.cos(h) + pf * Math.sin(h) + one.at(one.X, d) - one.at(one.X, R.d0), pf * Math.cos(h) - px * Math.sin(h) + one.at(one.F, d) - one.at(one.F, R.d0)]; };
test('what is given on the map is drawn there, from wherever the rider sees it', () => {
  for (const [X, F, n0, n1, from] of [[-25, 200, 176, 222, [0, 60, 150, 200]], [20, 150, 84, 150, [0, 60, 100]], [0, 30, 146, 188, [130, 150, 170]], [20, 30, 146, 188, [130, 160]], [-74, 80, 226, 256, [60, 150, 240]]]) { const [x, u] = M.from(X, F, n0, n1); for (const ru of from) { const p = drawn(x, u, ru), e = Math.hypot(p[0] - X, p[1] - F); assert.ok(e < .4, `${X}, ${F} from ${ru}: ${e.toFixed(2)} m off`); } }
});
test('the ramp comes round over the way it left, high enough to ride under, and nowhere else', () => {
  const at = u => M.at(u), y = u => RP.lineAt(R, u)[1]; let met = 0; for (let a = 0; a < u0; a += 1) for (let b = u1 - 20; b < R.d1 - R.d0; b += 1) { const p = at(a), q = at(b); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 7) { met++; assert.ok(y(b) - y(a) - 1.5 > 3.6, `${a} under ${b}: ${(y(b) - y(a)).toFixed(1)}`); } } assert.ok(met > 0);
});
