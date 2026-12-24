// The square corners of the new course ask for a hand: let go, the scooter runs wide, scrapes along the outer wall and loses pace, but nobody falls; pushed
// into the corner it slides round, off the inner kerb, and is out of it faster. And light things a rider falls over fly off, the rider slides on.
const test = require('node:test'), assert = require('node:assert/strict'); const { withGame } = require('./lib.cjs');
const phone = { viewport: { width: 390, height: 844 } };
// from d on, held: metres [from, to, side]; the worst of what was seen
const ride = (p, d, end, held) => p.evaluate(([d, end, held]) => {
  const K = __K, P = K.P, v = new K.THREE.Vector3(), key = (n, on) => { K.keys[n] = on ? 1 : 0; }; window.__rooms = 1; K.airDone(); K.setAuto(false); K.seed(1); K.start(d); K.settle(); K.clearAhead(); if (d < 1100) K.set({ speed: 27 }); for (let i = 0; i < 90; i++) K.camStep(1 / 60);
  const o = { rooms: K.CO.roomsOn(), falls: 0, seen: 0, v0: K.st.speed, low: 99, out: 0, in: 0, t: 0 }; let was = 0;
  for (let i = 0; i < 900 && K.st.dist < end; i++) {
    const m = K.st.dist, s = held.reduce((q, [a, b, k]) => m > a && m < b ? k : q, 0); key('ArrowLeft', s < 0); key('ArrowRight', s > 0); if (i % 15 === 0) K.clearAhead(); K.sim(1 / 60); K.camStep(1 / 60); o.t += 1 / 60;
    if (P.fall && !was) o.falls++; was = !!P.fall; o.low = Math.min(o.low, K.st.speed); const u = P.x - P.cx; o.out = Math.min(o.out, u); o.in = Math.max(o.in, u);
    K.cam.updateMatrixWorld(true); v.set(P.x, P.gy + P.y + 1, 0).project(K.cam); if (i > 30) o.seen = Math.max(o.seen, Math.abs(v.x));
  }
  key('ArrowLeft', 0); key('ArrowRight', 0); o.v1 = K.st.speed; o.hw = K.CO.phw(end); return o;
}, [d, end, held]);
test('cornerAsks: hands off, a corner costs pace and never a fall; held into, it is ridden off the inner kerb and left faster', () => withGame(async p => {
  const none = await ride(p, 1044, 1108, []), held = await ride(p, 1044, 1108, [[1060, 1090, 1]]), all = JSON.stringify({ none, held });
  assert.ok(none.rooms, all); assert.equal(none.falls + held.falls, 0, all); assert.ok(none.low < none.v0 * .93, 'wide, it costs pace ' + all); assert.ok(none.out < -(none.hw - .7), 'out to the edge ' + all); assert.ok(none.low > 12, 'at worst slowly ' + all);
  assert.ok(held.v1 > none.v1 + 1.5 && held.t < none.t, 'the slide pays ' + all); assert.ok(held.in < held.hw - .6, 'not onto the inner kerb ' + all);
}, phone));
test('riderInPicture: thrown from side to side as hard as it goes, through corners and out of them, the rider never leaves the picture of a phone', () => withGame(async p => {
  for (const [d, e, l] of [[1010, 1120, [[1012, 1030, 1], [1030, 1056, -1], [1056, 1092, 1], [1092, 1120, -1]]], [1290, 1400, [[1300, 1340, 1], [1340, 1375, -1], [1375, 1400, 1]]], [4300, 4420, [[4305, 4340, 1], [4340, 4380, -1], [4380, 4420, 1]]]]) {
    const r = await ride(p, d, e, l); assert.ok(r.seen < .75, `${d}: ${JSON.stringify(r)}`); }
}, phone));
test('lightThings: a rider who falls over a stack of crates slides on five metres and more, and the crates burst; nobody is ever thrown', () => withGame(async p => {
  const r = await p.evaluate(() => { const K = __K, P = K.P; window.__rooms = 1; K.airDone(); K.setAuto(false); K.seed(1); K.start(1006); K.settle(); K.clearAhead(); K.set({ speed: 28 }); P.inv = 0;
    const g = new K.THREE.Group(); g.position.set(P.x - P.cx + K.CO.px(K.st.dist + 7) + .2, P.gy, -7); K.scene.add(g); const o = { room: 1, g, t: 'crates', v: 0, x: g.position.x, hx: .62 }; K.dynList.push(o); let d0 = 0, t = 0, d1 = 0, most = 0, was = 28;
    for (let i = 0; i < 200; i++) { K.sim(1 / 60); if (P.fall && !d0) { d0 = K.st.dist; was = K.st.speed; } if (d0 && P.fall) { t += 1 / 60; if (P.fall.t < .7) { d1 = K.st.dist; most = Math.max(most, was - K.st.speed); was = K.st.speed; } } } return { fell: !!d0, slid: d1 - d0, t, most, dead: !!o.dead }; });
  const all = JSON.stringify(r); assert.ok(r.fell && r.dead, all); assert.ok(r.slid > 4.5 && r.slid < 9, 'slides on ' + all); assert.ok(r.t > 1 && r.t < 1.6, 'up again soon ' + all); assert.ok(r.most < 6, 'the pace goes in a slide, not in one picture ' + all);
}, phone));
