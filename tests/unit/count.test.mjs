// 3, 2, 1, go before a mission, after a retry and after a pause (js/count.js)
import test from 'node:test'; import assert from 'node:assert/strict';
import { Count, BEAT, QUICK, EASE } from '../../js/count.js';
const run = (c, sec, dt = 1 / 60) => { const said = []; let k = 0; for (let t = 0; t < sec - 1e-9; t += dt) { const s = c.tick(dt); if (s !== null) said.push(s); k += c.k * dt; } return { said, k }; };
test('nothing counts and the world runs at its own pace until it is asked for', () => { const c = new Count(); assert.equal(c.held, false); assert.equal(c.k, 1); assert.deepEqual(run(c, 5).said, []); assert.equal(c.n, 0); });
test('the world stands still while it counts; each number is said once, then go', () => {
  const c = new Count(); c.go(BEAT); assert.equal(c.held, true); assert.equal(c.n, 3); const r = run(c, 3 * BEAT - .05); assert.deepEqual(r.said, [3, 2, 1]); assert.equal(r.k, 0, 'no way ridden, no time on the clock'); assert.equal(c.n, 1);
  assert.deepEqual(run(c, .1).said, [0]); assert.equal(c.held, false); assert.equal(c.n, 0); assert.deepEqual(run(c, 3).said, []);
});
test('it sets off softly: slow at first, at its full pace within half a second', () => { const c = new Count(); c.go(QUICK); run(c, 3 * QUICK + 1 / 60); assert.ok(c.k < .3, c.k); let was = c.k; for (let i = 0; i < 20; i++) { c.tick(1 / 60); assert.ok(c.k >= was); was = c.k; } run(c, EASE); assert.equal(c.k, 1); });
test('a card waits for a hand however long, then the count begins; stopped, all is as if it had not been', () => {
  const c = new Count(); c.hold(); assert.equal(c.card, true); assert.deepEqual(run(c, 30).said, []); assert.equal(c.held, true); assert.equal(c.n, 0); c.go(); assert.equal(c.card, false); assert.equal(c.n, 3); c.stop(); assert.equal(c.held, false); assert.equal(c.k, 1); assert.deepEqual(run(c, 3).said, []);
});
test('a retry waits less than a second and a half, the first start no longer than the camera needs', () => { assert.ok(3 * QUICK < 1.5); assert.ok(3 * BEAT <= 2.4); });
