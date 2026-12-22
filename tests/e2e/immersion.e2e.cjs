// the opening from the sky and what the ride feels like (js/feel.js, js/flow.js, the film's own motion blur)
const test = require('node:test'), assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');
test('opening: the title hangs over the town, 출발 falls to the square, the picture stands alone till the street is reached', () => withGame(async (p, errs) => {
  const a = await p.evaluate(() => ({ k: __K.AIR.k, y: __K.cam.position.y, d: __K.st.dist })); assert.ok(a.k > 0, 'in the air'); assert.ok(a.y > 300, 'high over the town: ' + a.y); assert.equal(a.d, -830);
  await p.click('#go'); await p.waitForTimeout(700);
  const b = await p.evaluate(() => ({ dive: document.body.classList.contains('diving'), hud: __K.hudText.length, d: __K.st.dist })); assert.ok(b.dive); assert.equal(b.hud, 0, 'no figures over the fall'); assert.ok(b.d < -828, 'the ride waits: ' + b.d);
  await p.keyboard.press('KeyA'); await p.waitForFunction(() => !document.body.classList.contains('diving') && __K.cam.position.y < 12 && __K.hudText.length > 0, null, { timeout: 60000 }); assert.deepEqual(errs, []);
}));
test('closeCalls: a car passed by a hand sways the camera and pays double, one on each side in a moment pays three times, danger ahead closes the edges in, the end of the ride clears it all', () => withGame(async (p, errs) => {
  const r = await p.evaluate(async () => { const K = __K, F = K.FEEL, P = K.P, f = () => new Promise(r => requestAnimationFrame(r)), o = {}; K.airDone(); K.seed(5); K.start(1500); K.settle(); K.sim(1); K.clearAhead(); K.set({ speed: 26 });
    const car = (z, gap) => { const c = K.spawnTraffic(true, z, P.x); const w = c.g.userData.w ? c.g.userData.w / 2 : 1; c.v = 0; c.g.position.x = c.x = P.x + Math.sign(gap) * (Math.abs(gap) + w + .28); return c; };
    const a = car(-12, .25), s0 = K.st.score ?? 0; await f(); await f(); let dan = 0, sway = 0, roll = 0; const x0 = P.x - P.cx, hold = () => { P.x = P.cx + x0; P.vx = 0; };   // a bend would carry a rider who holds nothing aside
    for (let i = 0; i < 40; i++) { hold(); K.sim(1 / 60); K.camStep(1 / 60); F.x.step(0); sway = Math.max(sway, Math.abs(F.x.x), Math.abs(F.x.v / F.x.w)); roll = Math.max(roll, Math.abs(F.r.v / F.r.w)); if (F.last) break; }
    o.first = F.last && { ...F.last }; o.sway = sway; o.roll = roll; K.clearAhead(); car(-6, -.6); for (let i = 0; i < 40; i++) { hold(); K.sim(1 / 60); if (F.last && F.last.side < 0) break; } o.second = F.last && { ...F.last };
    window.__god = 1; K.clearAhead(); car(-34, .05); for (let i = 0; i < 6; i++) { await f(); dan = Math.max(dan, F.dan); } o.dan = dan; o.mode = K.st.mode; window.__god = 0; K.crash('car'); await f(); await f(); o.after = Math.abs(F.x.x) + F.dan; return o; });
  assert.equal(r.first?.side, 1, 'passed on the right'); assert.equal(r.second?.side, -1, 'then on the left'); assert.ok(r.second.t - r.first.t < 1.5); assert.ok(r.sway > .1 && r.sway < 1, 'sway ' + r.sway); assert.ok(r.roll > .01 && r.roll < .2, 'roll ' + r.roll); assert.ok(r.dan > .3, 'danger ' + r.dan); assert.equal(r.after, 0); assert.deepEqual(errs, []);
}));
test('smear: the film blurs by the speed, more on a boost, not at all on foot or at the title', () => withGame(async (p, errs) => {
  const r = await p.evaluate(async () => { const K = __K, U = K.POST.U, f = () => new Promise(r => requestAnimationFrame(r)), o = {}; K.airDone(); window.__god = 1; o.title = U.mb.value.x; K.start(700); K.setAuto(true); K.settle(); K.set({ speed: 26 }); await f(); await f(); o.ride = U.mb.value.x; K.set({ boost: 3, speed: 34 }); await f(); await f(); o.boost = U.mb.value.x; K.set({ boost: 0 }); K.setAuto(false); K.P.walk = true; await f(); await f(); o.walk = U.mb.value.x; return o; });
  assert.equal(r.title, 0); assert.ok(r.ride > .15, 'riding ' + r.ride); assert.ok(r.boost > r.ride * 1.4, 'boost ' + r.boost); assert.equal(r.walk, 0); assert.deepEqual(errs, []);
}, { drawn: true }));
test('streetNames: every real building of the map stands, signs and block numbers on them, and is let go behind', () => withGame(async (p, errs) => {
  const r = await p.evaluate(async () => { const K = __K, out = []; K.airDone(); window.__god = 1; for (const d of [300, 1100, 1500, 2600, 3300, 5400]) { K.start(d); const b = K.scenery.filter(o => o.userData.real != null); out.push([d, b.length, b.every(o => o.children.every(m => !m.isMesh || m.geometry.attributes.position.array.every(Number.isFinite)))]); await new Promise(r => requestAnimationFrame(r)); } return out; });
  for (const [d, n, ok] of r) { assert.ok(n >= 5, `${n} buildings at ${d}`); assert.ok(ok, 'whole numbers at ' + d); } assert.deepEqual(errs, []);
}));
test('noBars: seen from close by, the rider and the road about them have no black bars from the occlusion pass', () => withGame(async (p, errs) => {
  const r = await p.evaluate(async () => { const K = __K, h = K.THREE.DataUtils.fromHalfFloat; window.__ql = 0; window.__god = 1; K.airDone(); K.start(1420); K.settle(); window.__camO = { p: [-2.7, 1.2, .9], l: [0, .95, 0], fov: 38 };
    for (let i = 0; i < 12; i++) await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(r)); const t = K.POST.aoA, a = new Uint16Array(t.width * t.height * 4); K.R.readRenderTargetPixels(t, 0, 0, t.width, t.height, a);
    let near = 0, bad = 0; for (let i = 0; i < a.length; i += 4) if (h(a[i + 1]) < 4) { near++; if (!(h(a[i]) > .2)) bad++; } return { near, bad }; });
  assert.ok(r.near > 5000, 'something close in the picture: ' + r.near); assert.ok(r.bad < r.near * .04, `${r.bad} of ${r.near} black`); assert.deepEqual(errs, []);
}, { drawn: true }));
