import test from 'node:test'; import assert from 'node:assert/strict';
import { gather, CAP } from '../../js/cups.js';
const cup = (x, z, o = {}) => ({ t: 'item', kind: 'coffee', g: { visible: true, position: { x, y: 1, z }, rotation: { y: 0 }, scale: { x: 1 }, userData: { fx: { s: 1.5, rs: .8, h: 1.4, r: .7, on: true, low: -.9 } } }, ...o });
const store = () => ({ near: new Float32Array(CAP * 16), far: new Float32Array(CAP * 16), last: new Float32Array(CAP * 16), halo: new Float32Array(CAP * 16), glow: new Float32Array(CAP * 16), ring: new Float32Array(CAP * 16) }), I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], cam = { x: 0, z: 4 };
test('every cup on the way is drawn once: close by in full, farther off the plainer one, with its two lights and its ring', () => {
  const s = store(), n = gather([cup(1, -5), cup(2, -15), cup(0, -90), cup(0, -20)], cam, I, 10, s); assert.deepEqual(n, { near: 1, far: 2, last: 1, halo: 4, glow: 4, ring: 4 });
  assert.deepEqual([...s.near.slice(12, 16)], [1, 1, -5, 1]); assert.deepEqual([...s.last.slice(12, 15)], [0, 1, -90]); assert.ok(Math.abs(s.halo[0] - 1.4) < 1e-6 && Math.abs(s.ring[13] - .1) < 1e-6, 'the ring lies on the ground');
});
test('what is taken, hidden or no cup is not drawn, and one that shrinks before the lens has no ring', () => {
  const s = store(), hid = cup(1, -5), small = cup(1, 2); hid.g.visible = false; small.g.scale.x = .4; small.g.userData.fx.on = false;
  assert.deepEqual(gather([hid, cup(0, -9, { kind: 'batt' }), cup(0, -9, { t: 'cone' }), small], cam, I, 10, s), { near: 1, far: 0, last: 0, halo: 1, glow: 1, ring: 0 }); assert.ok(Math.abs(s.near[0] - .4) < 1e-6 && Math.abs(s.halo[0] - .56) < 1e-6);
});
test('it turns about its upright axis with the model put in its place first', () => {
  const c = cup(0, -5), s = store(), at = [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 1, 0, 0, 1]; c.g.rotation.y = Math.PI / 2; gather([c], cam, at, 10, s);
  assert.ok(Math.abs(s.near[12]) < 1e-6 && Math.abs(s.near[14] + 6) < 1e-6, 'one metre aside in the model is one metre ahead after a quarter turn'); assert.ok(Math.abs(s.near[2] + 2) < 1e-6);
});
test('more cups than there is room for: the rest is left out', () => { const s = store(), n = gather(Array.from({ length: CAP + 9 }, (_, i) => cup(0, -i)), cam, I, 10, s); assert.equal(n.halo, CAP); assert.equal(n.near + n.far + n.last, CAP); });
test('what the lens does not see is not drawn', () => { const s = store(), n = gather([cup(0, -5), cup(40, -5)], cam, I, 10, s, (x, y, z) => x < 20); assert.equal(n.near, 1); assert.equal(n.halo, 1); });
