// The battery's gauge (js/gauge.js): how far it still reaches is what the ride will really do, and a loss is seen.
import test from 'node:test'; import assert from 'node:assert/strict';
import { range, far, Gauge, LOW } from '../../js/gauge.js'; import { drain } from '../../js/orders.js';
const ride = (b, m0) => { let m = 0; while (b > 0) { b -= drain(m0 + m); m++; } return m; };
test('the metres it shows are the metres it lasts', () => {
  for (const [b, m] of [[100, 0], [100, 3000], [42, 800], [7, 5000], [1, 0]]) assert.ok(Math.abs(range(b, m) - ride(b, m)) < 4, `${b} % after ${m} m: ${range(b, m)} and really ${ride(b, m)}`);
  assert.equal(range(0, 100), 0); assert.ok(range(50, 4000) < range(50, 0), 'further on it lasts less');
  assert.equal(far(1643), '1.6km'); assert.equal(far(998), '1.0km'); assert.equal(far(643), '640m'); assert.equal(far(3), '0m');
});
test('a loss stands in it for a moment and then runs out; what rides away by the metre is no loss; more is there at once', () => {
  const g = new Gauge(); for (let b = 100; b > 90; b -= .02) { g.tick(b, 1 / 60); assert.ok(g.s - b < .1); }
  g.tick(83, 1 / 60); assert.ok(g.s > 89.9); for (let i = 0; i < 30; i++) g.tick(83, 1 / 60); assert.ok(g.s > 89.9, 'half a second later'); for (let i = 0; i < 60; i++) g.tick(83, 1 / 60); assert.equal(g.s, 83);
  g.tick(100, 1 / 60); assert.equal(g.s, 100);
});
test('red when little is left, or when it does not reach the next customer', () => {
  const g = new Gauge(); assert.equal(g.low(LOW - 1, 0), true); assert.equal(g.low(LOW + 1, 0), false); assert.equal(g.low(25, 0, 300), false); assert.equal(g.low(25, 9000, 330), true);
});
