import test from 'node:test'; import assert from 'node:assert/strict';
import { nearTier, threaded, danger, Spring, Glide, Unwind, steerPush, steerFor, scrape, cutIn, warnDue, crosses, earned } from '../../js/feel.js';

test('a pass is graded by its gap: wide, near, very near', () => {
  assert.equal(nearTier(1.2), 0); assert.equal(nearTier(.9), 1); assert.equal(nearTier(.45), 1); assert.equal(nearTier(.44), 2); assert.equal(nearTier(0), 2); assert.equal(nearTier(-.5), 0);
});
test('threading: something passed close on each side within a moment', () => {
  const L = { t: 10, side: -1 };
  assert.equal(threaded(L, 10.4, 1), true); assert.equal(threaded(L, 10.4, -1), false); assert.equal(threaded(L, 11.2, 1), false); assert.equal(threaded(null, 10, 1), false);
});
test('danger grows as a thing in the way comes nearer in time, not in metres', () => {
  const at = (z, v, gap = -.5) => danger([{ z, v, gap }]);
  assert.equal(at(60, 20), 0, 'three seconds away: nothing yet'); assert.ok(at(20, 20) > .2); assert.ok(at(10, 20) > at(20, 20)); assert.equal(at(10, 20), at(20, 40)); assert.ok(at(4, 20) > .9);
});
test('danger ignores what will pass wide, what is behind and what does not close in', () => {
  assert.equal(danger([{ z: 10, v: 20, gap: 2.5 }]), 0); assert.equal(danger([{ z: -2, v: 20, gap: -1 }]), 0); assert.equal(danger([{ z: 10, v: -1, gap: -1 }]), 0);
  assert.ok(danger([{ z: 10, v: 20, gap: .5 }]) < danger([{ z: 10, v: 20, gap: -1 }]), 'a near side pass scares less than one dead ahead'); assert.equal(danger([]), 0);
});
test('a spring kicked aside comes back to rest, the same at any frame rate', () => {
  const run = dt => { const s = new Spring(3.2, .5); s.kick(1); let m = 0; for (let t = 0; t < .3; t += dt) { s.step(dt); m = Math.max(m, Math.abs(s.x)); } const at = s.x; for (let t = 0; t < 3; t += dt) s.step(dt); return [m, at, s.x]; };
  const a = run(1 / 120), b = run(1 / 30); assert.ok(a[0] > .01); assert.ok(Math.abs(a[0] - b[0]) < a[0] * .3); assert.ok(Math.abs(a[2]) < 1e-3 && Math.abs(b[2]) < 1e-3);
  const c = new Spring(3.2, .5); c.kick(2); c.step(.25); assert.ok(Number.isFinite(c.x), 'a long frame does not blow it up');
});

const steer = (want, t, v = 0, a = 0) => { const out = []; for (let i = 0; i < t * 60; i++) { [v, a] = steerPush(v, a, typeof want === 'function' ? want(i / 60, v, out) : want, 15, 1 / 60); out.push(v); } return out; };
test('steering answers at once and then has weight: the first metres a second are quick, the rest builds up', () => {
  const r = steer(8, 1); assert.ok(r[8] > 1.4, `after .15 s ${r[8]}`); assert.ok(r[20] < 7.4, `after .35 s ${r[20]}`); assert.ok(r[50] > 7.6);
});
test('let go, the rider glides on a little; thrown over, it takes a moment', () => {
  let v = 8, a = 0, x = 0; for (let i = 0; i < 90; i++) { [v, a] = steerPush(v, a, 0, 15, 1 / 60); x += v / 60; } assert.ok(x > .9 && x < 1.9, `glides ${x}`); assert.ok(Math.abs(v) < .05);
  const o = steer(-8, 1, 8); const zero = o.findIndex(q => q < 0); assert.ok(zero > 9 && zero < 20, `through the middle after ${zero} frames`);
});
test('led to a place by the finger it stops there, without swinging past by more than a hand', () => {
  let v = 0, a = 0, x = 0, top = 0; for (let i = 0; i < 150; i++) { [v, a] = steerPush(v, a, steerFor(3 - x, 8.2, v), 15, 1 / 60); x += v / 60; top = Math.max(top, x); } assert.ok(Math.abs(x - 3) < .03, `ends at ${x}`); assert.ok(top < 3.25, `as far as ${top}`);
});

test('a car is scraped along its side, but run into at its back', () => {
  assert.equal(scrape(1.0, 1.2, 0, 2.3), true); assert.equal(scrape(1.0, 1.2, -2.0, 2.3), true); assert.equal(scrape(1.0, 1.2, -2.7, 2.3), false, 'its back corner'); assert.equal(scrape(.2, 1.2, -2.0, 2.3), false, 'well inside');
});
// z: metres ahead, v: how fast it closes in
test('a warning comes by the time left, not by the metres: 1.6 s before, at any speed', () => {
  assert.equal(warnDue(45, 53), true); assert.equal(warnDue(80, 53), true, '190 km/h: 1.5 s'); assert.equal(warnDue(90, 53), false); assert.equal(warnDue(45, 20), false); assert.equal(warnDue(31, 20), true); assert.equal(warnDue(-3, 20), false); assert.equal(warnDue(10, 0), false);
});
test('who crosses is warned of only when they will be on the way as the rider gets there', () => {
  assert.equal(crosses(7, -1.5, 45, 30, -4.3, 4.3), false, 'still on the pavement then'); assert.equal(crosses(5, -1.5, 45, 30, -4.3, 4.3), true); assert.equal(crosses(-15, 1.5, 45, 30, -4.3, 4.3), false); assert.equal(crosses(-3, -1.5, 45, 30, -4.3, 4.3), false, 'over by then');
});
// z: metres from the rider to its middle, half: half its length, v: how fast the rider closes in
test('a car begins to cut in between 3 and 1.6 s before the rider is there: the blinking can be read', () => {
  assert.equal(cutIn(30, 2.3, 40), false, '.7 s: too late'); assert.equal(cutIn(70, 2.3, 40), true); assert.equal(cutIn(120, 2.3, 40), true); assert.equal(cutIn(130, 2.3, 40), false, 'too early to matter'); assert.equal(cutIn(30, 2.3, 14), true); assert.equal(cutIn(30, 2.3, 0), false);
});
test('no close call is paid for the first three seconds after a fall', () => { assert.equal(earned(20, 18), false); assert.equal(earned(20.9, 18), false); assert.equal(earned(21, 18), true); assert.equal(earned(5, -99), true); });
test('Glide: there without a jump and without swinging past, the same at any number of pictures a second', () => {
  const run = hz => { const g = new Glide(11); let was = 0, most = 0, top = 0; for (let i = 0; i < hz; i++) { const x = g.to(1, 1 / hz); most = Math.max(most, x - was); top = Math.max(top, x); was = x; } return { most, top, end: was }; };
  const a = run(60), b = run(120); assert.ok(a.most < .08 && a.top <= 1, JSON.stringify(a)); assert.ok(a.end > .999 && Math.abs(a.end - b.end) < 1e-3, JSON.stringify([a, b]));
});
test('Unwind: a turn finished ends where it began, one cut off comes home the short way within half a second, neither in one picture', () => {
  const run = cut => { const u = new Unwind(); let was = 0, most = 0; for (let i = 0; i < 90; i++) { const t = i / 30, a = t < cut ? 2 * Math.PI * t : 0, x = u.step(a, t < cut, 1 / 60); let d = x - was; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; most = Math.max(most, Math.abs(d)); was = x; } return { most, end: was }; };
  for (const cut of [1, .6, .3]) { const r = run(cut); assert.ok(r.most < .75 && Math.abs(r.end) < .02, cut + JSON.stringify(r)); }
});
