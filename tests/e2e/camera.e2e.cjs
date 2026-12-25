// The riding camera sits low behind the rider and looks along the road: the backs of the cars and the people ahead are seen
// at eye level, not from above. (It used to hang 4 m up looking down at the road, like a shooter.)
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

// ride a clear road for a moment, let the camera settle, and say where things are in the picture (x, y from -1 to 1, y up)
const view = (p, speed, boost) => p.evaluate(([speed, boost]) => {
  const K = __K, T = K.THREE, P = K.P, v = new T.Vector3();
  K.start(0); K.clearAhead(); K.sim(1); if (speed) K.set({ speed, boost: boost || 0 }); K.clearAhead();
  for (let i = 0; i < 360; i++) K.camStep(1 / 60);   // past the opening swoop, and settled
  K.rider.root.position.set(P.x, P.gy + P.y, 0);   // no frame has been drawn since the title screen, which stands on the square's slab
  for (let i = 0; i < 120; i++) K.rider.pose(1 / 60, { lean: 0, airborne: false, boost: !!boost, crouch: Math.max(0, Math.min(.3, (K.st.speed - 14) / 46)), push: 0, tuck: 0, slide: 0 });   // and settled into the ride: as they stood when the page came up their head was a centimetre higher or lower, by chance
  K.scene.updateMatrixWorld(true); K.cam.updateMatrixWorld(true);
  const at = (x, y, z) => { v.set(x, y, z).project(K.cam); return [+v.x.toFixed(4), +v.y.toFixed(4)]; };   // four places: the margins below are a few thousandths
  const fwd = K.cam.getWorldDirection(new T.Vector3()), top = K.rider.b.HeadTop_End.getWorldPosition(new T.Vector3());
  return { up: +(K.cam.position.y - P.gy).toFixed(2), back: +K.cam.position.z.toFixed(2), fy: +fwd.y.toFixed(3),
    helmet: at(top.x, top.y + .06, top.z), wheel: at(P.x, P.gy, top.z + .5),
    low15: at(P.x, P.gy + 1, -15), low25: at(P.x, P.gy + 1, -25), carRoof: at(P.x + 3.2, P.gy + 1.5, -20), carRoofFar: at(P.x + 3.2, P.gy + 1.5, -24.8), horizon: at(P.x + 3.2, P.gy + 1.5, -400) };
}, [speed, boost]);

for (const [name, viewport] of [['landscape', { width: 1280, height: 720 }], ['portrait', { width: 390, height: 844 }]]) {
  test(`rideCameraLow ${name}: the camera rides low behind the rider and looks along the road`, () => withGame(async p => {
    const r = await view(p);
    assert.ok(r.up > 1.7 && r.up < 2.6, `camera ${r.up} m above the road`);
    assert.ok(r.back > 3 && r.back < 6, `camera ${r.back} m behind the rider`);
    assert.ok(r.fy > -.07 && r.fy < .02, `looks along the road, not down at it: ${r.fy}`);
  }, { viewport }));
  test(`rideCameraRider ${name}: the whole rider is in the picture, below the middle`, () => withGame(async p => {
    const r = await view(p);
    assert.ok(Math.abs(r.helmet[0]) < .5 && r.helmet[1] < -.02 && r.helmet[1] > -.5, 'helmet at ' + r.helmet);
    assert.ok(r.wheel[1] > -.92, 'wheels in the picture: ' + r.wheel);
  }, { viewport }));
  test(`rideCameraAhead ${name}: something a metre tall straight ahead shows over the rider's helmet`, () => withGame(async p => {
    const r = await view(p);
    assert.ok(r.low15[1] > r.helmet[1] + .004, `15 m ahead: its top at ${r.low15[1]}, the helmet at ${r.helmet[1]}`);
    assert.ok(r.low25[1] > r.helmet[1] + .012, `25 m ahead: its top at ${r.low25[1]}, the helmet at ${r.helmet[1]}`);
  }, { viewport }));
  test(`rideCameraCars ${name}: a car in the next lane is seen from behind, at eye level`, () => withGame(async p => {
    const r = await view(p);
    // from 4 m up its roof sat well below the horizon and was seen from above; now it is near the horizon and edge-on
    assert.ok(r.horizon[1] - r.carRoof[1] < .055, `roof ${r.horizon[1] - r.carRoof[1]} of the picture below the horizon`);
    assert.ok(r.carRoofFar[1] - r.carRoof[1] < .009, `its roof is seen edge-on: ${r.carRoofFar[1] - r.carRoof[1]} of the picture deep`);
  }, { viewport }));
}
test('rideCameraBoost: at top speed with a boost the camera is still low and the rider still in the picture', () => withGame(async p => {
  const r = await view(p, 52, 3);
  assert.ok(r.up > 1.3 && r.up < 2.2, `camera ${r.up} m above the road`);   // the faster, the lower, as behind a downhill board
  assert.ok(r.helmet[1] < .09 && r.wheel[1] > -.95, `helmet ${r.helmet}, wheel ${r.wheel}`);
}));
test('rideCameraClear: the camera is never inside a bus the rider has just pulled in front of', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, P = K.P; K.start(0); K.clearAhead(); K.sim(1); K.clearAhead();
    for (let i = 0; i < 240; i++) K.camStep(1 / 60);
    const o = K.spawnTraffic(true, 9, P.x); o.t = 'bus'; delete o.g.userData.len;   // 12 m of bus from 3 m behind the rider: right where the camera rides
    for (let i = 0; i < 90; i++) K.camStep(1 / 60);
    return { cam: K.cam.position.x - o.g.position.x, up: K.cam.position.y - P.gy };
  });
  assert.ok(Math.abs(r.cam) > 1.6 || r.up > 3.9, `camera ${r.cam} m from the middle of the bus, ${r.up} m up`);
}));
test('rideCameraRamp: climbing the overpass ramp the camera stays above the rider, not down at the wheels', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, P = K.P; window.__god = 1; K.seed(1234); K.setAuto(true); K.start(0); K.sim(1); for (let i = 0; i < 200; i++) K.camStep(1 / 60);
    let low = 9, top = 0, n = 0, airT = 1;   // a hop's landing takes the camera a moment: not what this is about
    for (let i = 0; i < 1500 && K.st.dist < 420; i++) { K.sim(1 / 60); K.camStep(1 / 60); airT = P.air ? 0 : airT + 1 / 60; if (K.st.seg === 'ramp' && airT > .5) { n++; const up = K.cam.position.y - P.gy; low = Math.min(low, up); top = Math.max(top, up); } }
    return { low: +low.toFixed(2), top: +top.toFixed(2), n };
  });
  assert.ok(r.n > 30, 'rode the ramp: ' + r.n);
  assert.ok(r.low > 1.5 && r.top < 2.9, `camera ${r.low} to ${r.top} m above the rider's wheels on the ramp`);
}));
test('ringGoneOncePassed: the hand-off ring and its light pillar are not drawn once ridden through (they would sweep through the camera)', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K; window.__god = 1; K.setAuto(true); K.startMission('1-1');
    for (let i = 0; i < 3600 && !(K.hand && K.hand.judged); i++) K.sim(1 / 60);
    const r = K.hand ? { judged: K.hand.judged, z: +K.hand.ring.position.z.toFixed(2), shown: K.hand.ring.visible } : null;
    if (r) { K.hand.D += 100; K.sim(1 / 60); r.again = K.hand.ring.visible; }   // ahead again, as the shuttle's ring is after a miss
    return r;
  });
  assert.ok(r && r.judged, 'rode through a ring: ' + JSON.stringify(r));
  assert.equal(r.shown, false, 'ring still drawn at z ' + r.z);
  assert.equal(r.again, true, 'a ring that is ahead again is drawn');
}));
test('rideCameraSmooth: squeezing past a bus the camera eases aside, it does not jump', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, P = K.P; K.start(0); K.clearAhead(); K.sim(1); K.clearAhead();
    for (let i = 0; i < 240; i++) K.camStep(1 / 60);
    const o = K.spawnTraffic(true, -14, P.x + 1.6); o.t = 'bus'; delete o.g.userData.len;   // a bus 1.6 m to the side: a near miss
    let step = 0, last = K.cam.position.x, min = 9;
    for (let i = 0; i < 200; i++) { o.g.position.z += .25; K.camStep(1 / 60); const x = K.cam.position.x; step = Math.max(step, Math.abs(x - last)); last = x;
      if (Math.abs(o.g.position.z - K.cam.position.z) < 6) min = Math.min(min, Math.abs(x - o.g.position.x)); }
    return { step: +step.toFixed(3), min: +min.toFixed(2) };
  });
  assert.ok(r.step < .2, `the camera moved ${r.step} m sideways in one frame`);
  assert.ok(r.min > 1.5, `and stayed ${r.min} m from the middle of the bus`);
}));
test('rideCameraOverRamp: riding by close beside the big ramp on the square, the camera goes over its boards with room, not a hand above them', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, P = K.P, D = K.CO.S(74); window.__god = 1; K.tut.rides = 5; K.setAuto(false); K.start(D - 45); K.settle(); for (let i = 0; i < 200; i++) K.camStep(1 / 60); let low = 9, step = 0, last = null, n = 0, up = 0;
    for (let i = 0; i < 60 * 3; i++) { P.x = K.CO.px(K.st.dist) - 1.4; P.vx = 0;   // on its left: the camera rides a step to the rider's right, so it is over the boards
      K.sim(1 / 60); K.camStep(1 / 60); const o = K.dynList.find(q => q.r && Math.abs(q.g.position.z) < 30); if (!o) continue; if (P.air || K.RD.ramp) up = 1;
      const c = K.cam.position, u = c.z - o.g.position.z; if (last !== null) step = Math.max(step, Math.abs(c.y - last)); last = c.y; if (u < 0 || u > o.r.len || Math.abs(c.x - o.x) > o.r.half + .4) continue; n++; low = Math.min(low, c.y - P.gy - o.r.h * (1 - u / o.r.len)); }
    return { low, step, n, up };
  });
  const all = JSON.stringify(r); assert.ok(r.n > 5 && !r.up, 'by it, with the camera over it ' + all); assert.ok(r.low > .7, 'over the boards ' + all); assert.ok(r.step < .12, 'and smoothly ' + all);
}, { viewport: { width: 390, height: 844 } }));
test('rideCameraFall: coming down with a rider who falls beside a car, the camera is eased off it, never thrown aside in one frame', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, P = K.P, out = []; for (const dx of [.2, .9, -.6]) { K.start(2700); K.setAuto(false); K.settle(); let o; for (let i = 0; i < 40; i++) { const n = new Set(K.dynList); K.spawnTraffic(true, -300, 0); o = K.dynList.find(q => !n.has(q)); if (o && o.t === 'car') break; if (o) o.g.position.z = 60; }
      const clr = () => { for (const q of K.dynList) if (q !== o && q.t !== 'ramp') q.g.position.z = 60; }; o.lc = 2; o.g.position.z = -300; for (let i = 0; i < 40; i++) { clr(); K.sim(1 / 60); } for (let i = 0; i < 200; i++) K.camStep(1 / 60); P.inv = 0; o.x = o.tx = o.g.position.x = P.x + dx; o.g.position.z = -12; o.v = 11;
      let step = 0, last = K.cam.position.x, fell = 0; for (let i = 0; i < 220; i++) { clr(); K.sim(1 / 60); K.camStep(1 / 60); if (P.fall) fell = 1; const x = K.cam.position.x; step = Math.max(step, Math.abs(x - last)); last = x; } out.push({ dx, fell, step: +step.toFixed(3) }); }
    return out;
  });
  assert.ok(r.some(o => o.fell), JSON.stringify(r)); for (const o of r) assert.ok(o.step < .2, 'moved aside in one frame ' + JSON.stringify(r));
}, { viewport: { width: 390, height: 844 } }));
test('rideCameraTurn: where the way swings into the store door the rider stays in the picture on a phone', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, P = K.P, v = new K.THREE.Vector3(); window.__god = 1; K.seed(2); K.setAuto(true); K.start(0); K.set({ dist: K.CO.LOOP + 482 });
    for (let i = 0; i < 200; i++) K.camStep(1 / 60);
    let worst = 0, n = 0, y0 = null, w0 = null, jolt = 0; const f = new K.THREE.Vector3();
    for (let i = 0; i < 900 && K.st.dist < K.CO.LOOP + 592; i++) { K.sim(1 / 60); K.camStep(1 / 60); K.cam.updateMatrixWorld(true);
      K.cam.getWorldDirection(f); const y = Math.atan2(f.x, -f.z); if (y0 !== null) { const w = (y - y0) * 60; if (w0 !== null) jolt = Math.max(jolt, Math.abs(w - w0)); w0 = w; } y0 = y;   // how much the turning speed changes from one picture to the next
      v.set(P.x, P.gy + P.y + 1.2, 0).project(K.cam); worst = Math.max(worst, Math.abs(v.x)); if (K.st.seg === 'door') n++; }
    return { worst: +worst.toFixed(2), n, jolt: +jolt.toFixed(2) };
  });
  assert.ok(r.n > 20, 'rode through the door: ' + r.n); assert.ok(r.jolt < .4, 'its turning gathers and dies away, it does not stop dead: ' + r.jolt);
  assert.ok(r.worst < .75, `the rider got to ${r.worst} of the way to the edge of the picture`);
}, { viewport: { width: 390, height: 844 } }));
