// how whatever moves by itself carries itself in the picture (js/carry.js): nothing at a stroke, the same at any rate of pictures, the feet with the ground
import test from 'node:test'; import assert from 'node:assert/strict';
import { glide, spring, setOff, laneAt, LANE, follow, before, corner, gait, WALK, RUN, wrap, carry, chassis } from '../../js/carry.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ''} ${a} against ${b}`);

test('glideTurnsWithoutASnapOrAnOvershoot: a turn right round takes its time, never faster than asked, and is the same at 30, 60 and 120 pictures a second', () => {
  const at = {}; for (const hz of [30, 60, 120]) { const s = { x: 0, v: 0 }; let was = 0, most = 0; for (let i = 0; i < hz; i++) { glide(s, Math.PI, 9, 1 / hz, 5.5); most = Math.max(most, (s.x - was) * hz); assert.ok(s.x >= was - 1e-9 && s.x <= Math.PI + 1e-9); was = s.x; if (i === hz / 2 - 1) at[hz] = s.x; } assert.ok(most <= 5.6, 'rate ' + most); near(s.x, Math.PI, .04); }
  near(at[30], at[120], .12, 'half way'); near(at[60], at[120], .06, 'half way');
});
test('springSettles: a body leans over, swings back a little and is still, whatever the pictures do', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 30, .1]) { const s = { x: 0, v: 0 }; let most = 0; for (let t = 0; t < 3; t += dt) { spring(s, .05, 8.5, .5, dt); most = Math.max(most, s.x); } near(s.x, .05, .001); assert.ok(most > .05 && most < .064, 'over by ' + most); }
});
test('setOffIsSoftAndLosesNothing: whoever sets off starts from nothing and is where they would have been a second later', () => {
  assert.equal(setOff(0, .2), 0); assert.ok(setOff(1 / 60, .2) < .002); for (const k of [.12, .22]) { near(setOff(1.6, k), 1.6, .012); let worst = 0; for (let t = 0; t < 2; t += .01) { worst = Math.max(worst, t - setOff(t, k)); assert.ok(setOff(t + .01, k) >= setOff(t, k)); } assert.ok(worst < k * .4); }
});
test('laneChangeEndsWhereItDid: over the line at the moment it was at a steady 2.6 m/s, no more than a hand and a half from it on the way, without a jerk at either end', () => {
  const old = t => Math.min(1, Math.max(0, (t - .9) * 2.6 / 3)); near(laneAt(.9 + 1.5 / 2.6), .5, .01); let worst = 0; for (let t = 0; t < 3; t += .01) worst = Math.max(worst, Math.abs(laneAt(t) - old(t)) * 3); assert.ok(worst < .25, 'metres off ' + worst);
  assert.equal(laneAt(LANE.from), 0); assert.equal(laneAt(LANE.from + LANE.t), 1); assert.ok(laneAt(LANE.from + .05) * 3 / .05 < .05);
});
test('followBrakesInTime: a car that comes up behind a slower one slows evenly, never into it, and comes to the place behind it that it always came to', () => {
  for (const [v, w] of [[15, 9], [15, 11], [10, 7], [14, 4]]) { let a = v, gap = 40, hard = 0, b = v, old = 40, off = 0; for (let t = 0; t < 30; t += 1 / 60) { const n = follow(a, w, gap, 1 / 60); hard = Math.max(hard, (a - n) * 60); a = n; gap += (w - a) / 60; if (old < 5 && b > w) b = w; old += (w - b) / 60; if (v - w <= 6) off = Math.max(off, Math.abs(gap - old)); assert.ok(gap > 2, `${v} behind ${w}: ${gap}`); } near(a, w, .01); near(gap, old, .3, 'the place it always came to'); assert.ok(off < 1, 'metres from where it was at a stroke ' + off); assert.ok(hard < 9, 'brakes ' + hard); }
  assert.equal(follow(8, 9, 3, 1 / 60), 8, 'not slower than the one ahead'); assert.equal(before(13, 6, 40), 13); near(before(13, 6, 0), 6, 1e-9);
});
test('cornerNeverGoesBack: a car drawn into a side street slows in the bend and is never drawn backwards', () => {
  let was = 0, slow = 1; for (let q = 0; q < 40; q += .1) { const c = corner(q); if (q) { assert.ok(c > was); slow = Math.min(slow, (c - was) / .1); } was = c; } assert.ok(slow > .45 && slow < .6); near(corner(40), 35, 1e-9);
});
test('feetGoWithTheGround: standing, walking and running, each at its own pace, and nobody hops between two', () => {
  assert.equal(gait(0, .9, 'walk')[0], 'idle'); assert.equal(gait(1.3, .9, 'idle')[0], 'walk'); near(gait(1.3, .9, 'walk')[1] * WALK * .9, 1.3, 1e-9); assert.equal(gait(3, .9, 'run')[0], 'run'); near(gait(3, .9, 'run')[1] * RUN * .9, 3, 1e-9);
  assert.equal(gait(2.1, .9, 'run')[0], 'run'); assert.equal(gait(2.1, .9, 'walk')[0], 'walk');
});
// a stand-in for a thing of the street: only what carry() asks of it
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
function thing(t, u, yaw = 0) { return { t, g: { position: v3(0, 0, -30), rotation: { x: 0, y: yaw, z: 0 }, visible: true, userData: u } }; }
const car = () => { const W = [-1.3, 1.3].flatMap(z => [-1, 1].map(x => ({ position: v3(x * .8, .33, z), rotation: { x: 0, y: 0, z: 0 } }))), body = {}, g = { children: [body, ...W], add() { } }; const u = { len: 4.5, w: 1.8, wheels: W, tailF: [{ userData: {}, scale: { x: 1.1, setScalar(k) { this.x = k; } } }] }; g.userData = u; chassis(g, { rotation: { x: 0, y: 0, z: 0 }, position: v3(), l: [], add(k) { this.l.push(k); } }); return thing('car', u); };
test('carNosesIntoItsLaneAndLeans: its heading comes from the way it goes, without a jump; the body goes over to the outside, the front wheels steer and all roll as far as the road goes by', () => {
  for (const hz of [60, 120]) { const o = car(), u = o.g.userData, C = u.chassis; assert.equal(C.l.length, 1, 'the wheels stay on the road'); let was = 0, step = 0, yaw = 0, over = [0, 0], steer = 0; const w0 = u.wheels[0].rotation.x; let rolled = 0, wr = w0;
    for (let i = 0; i < hz * 3; i++) { const t = i / hz, d = 12 * t; o.g.position.x = laneAt(t) * 3; o.g.position.z = 100 - d - 100 - 20; o.g.rotation.y = 0; carry(o, d - d - 20 + 0, 1 / hz, 0); const y = o.g.rotation.y; step = Math.max(step, Math.abs(y - was)); was = y; yaw = Math.min(yaw, y); over = [Math.min(over[0], C.rotation.z), Math.max(over[1], C.rotation.z)]; steer = Math.max(steer, Math.abs(u.wheels[0].rotation.y)); if (i) { rolled += wrap(u.wheels[0].rotation.x - wr); } wr = u.wheels[0].rotation.x; assert.equal(u.wheels[2].rotation.y, 0, 'the back wheels do not steer'); }
    assert.ok(yaw < -.15 && yaw > -.31, 'heading ' + yaw); assert.ok(step * 57.3 * hz / 60 < 1.6, 'degrees a picture ' + step * 57.3); assert.ok(over[1] > .015 && over[0] < -.015, 'leans both ways ' + over); assert.ok(steer > .02); near(-rolled * .33, 12 * (hz * 3 - 1) / hz, .9, 'rolled'); near(o.g.rotation.y, 0, .01); }
});
test('carDivesAndLightsItsBrakes: nose down while it slows, level again after, the lamps on for as long and a moment more', () => {
  const o = car(), u = o.g.userData; let v = 13, d = 0, low = 0, lit = 0; for (let i = 0; i < 300; i++) { if (i > 60 && v > 6) v -= 5 / 60; d += v / 60; o.g.position.z = -d; o.g.rotation.y = 0; if (o.g.position.z < -170) break; carry(o, 0, 1 / 60, 0); low = Math.min(low, u.chassis.rotation.x); if (u.lit) lit++; if (i === 55) assert.ok(!u.lit && Math.abs(u.chassis.rotation.x) < .004, 'steady: level and dark'); }
  assert.ok(low < -.015, 'dives ' + low); assert.ok(lit > 60 && lit < 130, 'lit for ' + lit); assert.ok(!u.lit); near(u.chassis.rotation.x, 0, .003); near(u.tailF[0].scale.x, 1.1, 1e-9);
});
