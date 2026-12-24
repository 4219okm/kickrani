// The crash ends in a slowed-down somersault before the result panel; the riding text stays out of the middle of the view;
// picking something up shows on its gauge, not as words across the road.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

const crashAndFly = p => p.evaluate(() => {
  __K.start(); __K.clearAhead(); __K.sim(.5, 1 / 60); __K.crash('car');
  const out = [];
  for (let i = 0; i < 150; i++) { __K.crashStep(1 / 60); const c = __K.cine; out.push({ t: c.t, rot: c.rot, y: c.y, z: c.z }); }   // 2.5 s as the player sees it
  return { out, mode: __K.st.mode, gy: __K.P.gy };
});

test('crashSomersault: the rider flies forward and turns over once', () => withGame(async p => {
  const r = await crashAndFly(p);
  assert.equal(r.mode, 'over');
  const last = r.out[r.out.length - 1], top = Math.max(...r.out.map(o => o.y));
  assert.ok(last.rot <= -2 * Math.PI, 'turns a full circle: ' + last.rot);
  assert.ok(last.rot > -3 * Math.PI, 'only once: ' + last.rot);
  assert.ok(last.z < -3, 'thrown forward: ' + last.z);
  assert.ok(top > r.gy + 2, 'into the air: ' + top);
  assert.ok(last.y < r.gy + .6, 'ends on the ground: ' + last.y);
}));
test('crashIntoPerson: no somersault over someone on foot: the rider tips over to the free side, never head down, and ends beside them', () => withGame(async p => {
  const r = await p.evaluate(() => [.2, -.35].map(dx => {
    const K = __K, P = K.P, v = new K.THREE.Vector3(); K.start(); K.clearAhead(); K.sim(.5, 1 / 60); const g = new K.THREE.Object3D(); g.position.set(P.x + dx, P.gy, -.6); K.crash('shopper', { g, t: 'pwalk', why: 'shopper' });
    let low = 9, near = 9; const at = n => K.rider.b[n].getWorldPosition(v).clone();
    for (let i = 0; i < 150; i++) { K.crashStep(1 / 60); K.rider.model.updateMatrixWorld(true); const h = at('Head'), f = at('LeftFoot'); low = Math.min(low, h.y - f.y); near = Math.min(near, Math.hypot(h.x - g.position.x, h.z - g.position.z)); }
    return { low: +low.toFixed(2), near: +near.toFixed(2), side: Math.sign(at('Head').x - g.position.x) === -Math.sign(dx) };
  }));
  for (const o of r) { assert.ok(o.low > -.4, 'head down ' + JSON.stringify(r)); assert.ok(o.near > .3, 'its head by them ' + JSON.stringify(r)); assert.ok(o.side, JSON.stringify(r)); }
}));
test('crashSlowMotion: the first part of the flight runs slower than real time', () => withGame(async p => {
  const r = await crashAndFly(p);
  const early = r.out[29];   // half a second as the player sees it
  assert.ok(early.t < .3, 'slowed: ' + early.t);
  const late = r.out[149].t - r.out[119].t;   // the last half second runs at full speed again
  assert.ok(late > .45, 'back to normal speed: ' + late);
}));
test('crashPanelWaits: the result panel lets the crash be seen first', () => withGame(async p => {
  await p.evaluate(() => { __K.start(); __K.clearAhead(); __K.crash('car'); });
  await p.waitForTimeout(700);
  assert.equal(await p.evaluate(() => document.getElementById('over').hidden), true);
  await p.waitForTimeout(1500);
  assert.equal(await p.evaluate(() => document.getElementById('over').hidden), false);
}));
test('crashRestartRestores: a new ride puts the rider back on the scooter', () => withGame(async p => {
  const ok = await p.evaluate(() => { __K.start(); __K.crash('car'); for (let i = 0; i < 60; i++) __K.crashStep(1 / 60); __K.start(); return __K.rider.model.parent === __K.rider.root; });
  assert.equal(ok, true);
}));

for (const [name, viewport] of [['portrait', { width: 390, height: 844 }], ['landscape', { width: 844, height: 390 }], ['desktop', { width: 1280, height: 800 }]]) {
  test(`textOffCentre ${name}: notices and warnings stay out of the middle of the view`, () => withGame(async p => {
    const r = await p.evaluate(async () => {
      __K.start(); __K.LES.end(); __K.clearAhead(); __K.hud.length = 0; __K.ML.clear(); __K.pop('아슬아슬! +100', '#7ff0ff', 1.15);
      await new Promise(r => setTimeout(r, 400)); __K.set({ warn: '고라니 출몰!' }); await new Promise(r => setTimeout(r, 400));   // one after the other: there is one line for them all
      return { hud: __K.hud.filter(h => h.k === 'line'), W: innerWidth, H: innerHeight };
    });
    const marks = r.hud;
    assert.ok(marks.some(h => h.kind === 'points') && marks.some(h => h.kind === 'warn'), 'both drawn: ' + JSON.stringify(r.hud.slice(-12)));
    // the middle of the view: the road ahead and the rider, the central part of the screen
    for (const h of marks) assert.ok(h.y < r.H * .3 || h.y > r.H * .8 || h.x1 < r.W * .3 || h.x0 > r.W * .7, `${h.k} at x ${h.x0}..${h.x1}, y ${h.y} of ${r.W}x${r.H}`);
  }, { viewport }));
}
test('itemPickupFx: a battery shows as a glow and an icon flying to its gauge, with no line across the road', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.start(); __K.clearAhead(); __K.set({ speed: 20 }); __K.pops.length = 0;
    __K.addItem('batt', __K.P.x, 1, -5); __K.sim(.6, 1 / 60);
    return { fly: __K.fly.map(f => f.k), edge: __K.edge, pops: __K.pops.map(p => p.t) };
  });
  assert.deepEqual(r.fly, ['batt']);
  assert.ok(r.edge > 0, 'edge glow: ' + r.edge);
  assert.ok(!r.pops.some(t => t.includes('배터리')), 'no notice line: ' + r.pops);
}));
test('crashLandsOnTheGround: after the crash tumble no part of the rider is under the road (the head and hands sank into it)', () => withGame(async p => {
  const low = await p.evaluate(() => { __K.start(); __K.sim(4); __K.crash('car'); const v = new __K.THREE.Vector3(), b = __K.rider.b; let m = Infinity, who = '';
    for (let i = 0; i < 240; i++) { __K.crashStep(1 / 60); if (i > 60) { __K.scene.updateMatrixWorld(true); for (const n in b) { const r = /Head/.test(n) ? .1 : .05, y = b[n].getWorldPosition(v).y - r - __K.P.gy; if (y < m) { m = y; who = n; } } } }
    return [+m.toFixed(3), who]; });
  assert.ok(low[0] >= -0.02, `${low[1]} is ${-low[0]} m under the road`);
}));
