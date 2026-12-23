// How the ride moves on the screen: even from frame to frame whatever the screen's rate, and sideways like something that
// leans into its turns, not in jerks. Runs the game's real loop under a clock of our own (the frames' times are exactly what we say).
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

const init = () => {
  if (location.hash !== '#dev') return;
  let now = 0, q = [], on = false; const raf = window.requestAnimationFrame.bind(window), pn = performance.now.bind(performance);
  window.__clock = { start() { now = pn(); on = true; }, frame(ms) { now += ms; const c = q; q = []; for (const f of c) f(now); } };
  performance.now = () => on ? now : pn();
  window.requestAnimationFrame = f => on ? (q.push(f), 1) : raf(t => on ? q.push(f) : f(t));
};
// frames of `ms` each on a clear road; drive says how it is steered. A row a frame: time, how far along and how far aside the rider
// is drawn, the same for the game's own state, lean, heading, and the rider's place in the picture
const film = (p, ms, drive, frames) => p.evaluate(async ([ms, drive, frames]) => {
  const K = __K, P = K.P, v = new K.THREE.Vector3(), rows = [], { px } = await import('/js/course.js');
  window.__ql = 5; K.seed(7); K.start(0); K.R.setSize(64, 36, false); K.clearAhead(); K.sim(4); K.clearAhead(); for (let i = 0; i < 300; i++) K.camStep(1 / 60);
  __clock.start(); await new Promise(r => setTimeout(r, 150));
  if (drive === 'auto') { K.set({ dist: 900 }); K.setAuto(true); }
  let t = 0;
  for (let i = -20; i < frames; i++) {   // a few frames first: the clock's start
    t += ms / 1000; const s = t % 1.6;
    if (drive === 'keys') { K.keys.ArrowRight = s > .3 && s < .7 ? 1 : 0; K.keys.ArrowLeft = s > 1.1 && s < 1.5 ? 1 : 0; }
    if (drive !== 'auto') K.clearAhead();
    __clock.frame(ms); if (i < 0) continue; if (K.st.mode !== 'play') break;
    K.scene.updateMatrixWorld(true); K.cam.updateMatrixWorld(true);
    v.setFromMatrixPosition(K.rider.root.matrixWorld);
    const z = K.st.dist - v.z, x = v.x - px(z); v.y += 1; v.project(K.cam);
    rows.push({ t, z, x, vx: P.vx, lean: P.lean, yaw: K.rider.root.rotation.y, sx: v.x });
  }
  return rows;
}, [ms, drive, frames]);
const rate = (rows, k) => rows.slice(1).map((r, i) => (r[k] - rows[i][k]) / (r.t - rows[i].t));
const jumps = a => a.slice(1).map((x, i) => Math.abs(x - a[i]));
const max = a => Math.max(...a), rms = a => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);

for (const hz of [30, 45, 60, 120]) test(`rideEven ${hz} Hz: the ride moves evenly from frame to frame, ahead and aside`, () => withGame(async p => {
  const r = await film(p, 1000 / hz, 'keys', Math.round(hz * 3.2));
  assert.ok(max(jumps(rate(r, 'z'))) < 1, `forward speed jumps ${max(jumps(rate(r, 'z'))).toFixed(1)} m/s between frames`);
  // the sideways speed changes by no more than a hard but steady push does in one frame (or in one of the game's steps, 1/60 s)
  assert.ok(max(jumps(rate(r, 'x'))) < 40 / Math.min(hz, 60), `sideways speed jumps ${max(jumps(rate(r, 'x'))).toFixed(2)} m/s between frames`);
}, { init, viewport: { width: 480, height: 270 } }));

test('rideLeans: the scooter tips into a turn before it goes there, and far enough to be seen', () => withGame(async p => {
  const r = await film(p, 1000 / 60, 'keys', 192), acc = jumps(r.map(x => x.vx)).map(x => x * 60);
  assert.ok(max(acc) < 40, `pushed aside at ${max(acc).toFixed(0)} m/s2`);
  const i0 = r.findIndex(x => Math.abs(x.lean) > .02), i1 = r.findIndex(x => Math.abs(x.x - r[0].x) > .06);
  assert.ok(i0 >= 0 && i0 <= i1, `leans at frame ${i0}, has moved 6 cm at frame ${i1}`);
  const top = max(r.map(x => Math.abs(x.lean))); assert.ok(top > .24 && top < .72, `leans ${(top * 57.3).toFixed(0)} degrees at the most`);
  const right = r.reduce((a, b) => b.vx > a.vx ? b : a); assert.ok(right.lean < -.1 && right.yaw < -.06, `going right it leans right (${right.lean.toFixed(2)}) and heads right (${right.yaw.toFixed(2)})`);
}, { init, viewport: { width: 480, height: 270 } }));

test('rideAuto: the auto-drive steers in one line too, not in steps', () => withGame(async p => {
  const r = await film(p, 1000 / 60, 'auto', 600), j = jumps(rate(r, 'x')).map(x => x * 60);
  assert.ok(max(r.map(x => Math.abs(x.vx))) > .8, 'it did steer');
  assert.ok(max(j) < 45, `pushed aside at ${max(j).toFixed(0)} m/s2`);
}, { init, viewport: { width: 480, height: 270 } }));

test('rideTouch: the scooter goes to where the finger points and settles there', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, P = K.P; K.start(0); K.clearAhead(); K.sim(1); K.clearAhead(); const h = document.getElementById('hud'), b = document.getElementById('box').clientWidth, x0 = P.x - P.cx;
    h.setPointerCapture = () => {}; const ev = (t, x) => h.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: 100, bubbles: true }));
    ev('pointerdown', b / 2); ev('pointermove', b / 2 + b * .2); let top = 0, at = -1;
    for (let i = 0; i < 90; i++) { K.clearAhead(); K.sim(1 / 60); const x = P.x - P.cx - x0; top = Math.max(top, x); if (at < 0 && x > 1.8) at = i; }
    ev('pointerup', b / 2); return { top, at, end: P.x - P.cx - x0 };
  });
  assert.ok(Math.abs(r.end - 2) < .05, `2 m to the right: ended ${r.end}`); assert.ok(r.top < 2.12, `overshoot ${r.top}`); assert.ok(r.at < 45, `there after ${r.at} frames`);
}));
// a finger on the picture: ev(type, x, y, id); step(n, each) rides n frames on an empty street
const hands = p => p.evaluate(() => {
  const K = __K, h = document.getElementById('hud'); h.setPointerCapture = () => {}; window.__god = 1;
  window.fresh = () => { K.start(1000); K.setAuto(false); K.clearAhead(); K.sim(1); K.clearAhead(); K.P.inv = 99; window.b = document.getElementById('box').clientWidth; return K.P.x - K.P.cx; };
  window.ev = (t, x, y = 400, id = 1) => h.dispatchEvent(new PointerEvent('pointer' + t, { pointerId: id, clientX: x, clientY: y, bubbles: true }));
  window.step = (n, each) => { for (let i = 0; i < n; i++) { K.P.inv = 99; K.clearAhead(); K.sim(1 / 60); if (each) each(i); } return K.P.x - K.P.cx; };
});
const sleep = ms => `new Promise(r => setTimeout(r, ${ms}))`;
test('rideSwipeKept: a lifted swipe is ridden to its end, whether the finger lay still first or another one is set down', () => withGame(async p => {
  await hands(p);
  const r = await p.evaluate(async sleep => {
    const swipe = () => { ev('down', b / 2); for (let i = 1; i <= 5; i++) { ev('move', b / 2 + b * .2 * i / 5); step(1); } };
    let x0 = fresh(); swipe(); await eval(sleep); ev('up', b * .7); const rest = step(60) - x0;
    x0 = fresh(); swipe(); ev('up', b * .7); step(3); ev('down', b * .8, 400, 2); step(6); ev('up', b * .8, 400, 2); const second = step(60) - x0;
    return { rest, second };
  }, sleep(130));
  assert.ok(Math.abs(r.rest - 2) < .12, 'the finger lay still before it was lifted: ' + r.rest); assert.ok(Math.abs(r.second - 2) < .12, 'a second finger: ' + r.second);
}));
test('rideAirFlick: a trick flicked sideways in the air leaves the steering where it was', () => withGame(async p => {
  await hands(p);
  const r = await p.evaluate(async sleep => {
    const K = __K, P = K.P, x0 = fresh(); ev('down', b / 2); for (let i = 1; i <= 5; i++) ev('move', b / 2 + b * .15 * i / 5);
    P.vy = 13; P.y = .01; P.air = true; P.jumps = 1; K.RD.air = 0; K.RD.big = 1; step(6); await eval(sleep);
    for (let i = 1; i <= 5; i++) ev('move', b * .65 - b * .3 * i / 5); const trick = K.MV.now; step(120); const x = P.x - P.cx - x0; ev('up', b * .35); return { trick, x };
  }, sleep(180));
  assert.ok(r.trick, 'the flick is a trick'); assert.ok(Math.abs(r.x - 1.5) < .15, 'where the finger had steered it before, 1.5 m: ' + r.x);
}));
test('rideJumpSoon: a jump pressed just before the wheels are down is jumped as they touch', () => withGame(async p => {
  await hands(p);
  const r = await p.evaluate(() => {
    const K = __K, P = K.P, go = at => { fresh(); K.jump(); step(4); K.jump(); let n = 0; while (P.air && !(P.vy < 0 && P.y < -P.vy * at) && n++ < 200) step(1); K.jump(); let up = 0; step(20, () => { up = Math.max(up, P.vy); }); return up; };
    return { soon: go(.07), early: go(.3) };
  });
  assert.ok(r.soon > 3, '70 ms before: ' + r.soon);
}));
