import test from 'node:test'; import assert from 'node:assert/strict';
import { nearTier, threaded, danger, Spring } from '../../js/feel.js';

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
