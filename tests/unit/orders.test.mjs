import test from 'node:test'; import assert from 'node:assert/strict';
import { Orders, PAY, drain, FIRST } from '../../js/orders.js';
test('a customer is planned only where one can stand, and only once in sight', () => {
  const o = new Orders(); o.reset(-830); assert.equal(o.plan(-830, 100, () => true), null); assert.equal(o.plan(-830, 340, () => true), -830 + FIRST);
  o.reset(0); const D = o.plan(0, 400, d => d > 260); assert.ok(D > 260 && D <= 400);
});
test('after a hand-off the next one stands the gap further on; a customer left behind is not planned behind the rider', () => {
  const o = new Orders(); o.reset(0); o.hand('GOOD', 170, 250); assert.equal(o.next, 420); assert.equal(o.done, 1); assert.ok(o.plan(900, 340, () => true) >= 990);
});
test('perfect hand-offs in a row pay more, a sloppy one ends the row, a miss pays nothing', () => {
  const o = new Orders(); const a = o.hand('PERFECT', 0, 1), b = o.hand('PERFECT', 0, 1), c = o.hand('PERFECT', 0, 1); assert.ok(b.pts > a.pts && c.pts > b.pts && c.batt > a.batt); assert.equal(c.run, 3);
  assert.equal(o.hand('SLOPPY', 0, 1).run, 0); assert.equal(o.best, 3); assert.deepEqual(o.hand('MISS', 0, 1).batt, 0); assert.equal(o.done, 4); assert.equal(o.missed, 1);
});
test('the battery: a good hand-off about every 280 m keeps it level for a while, then the ride asks for perfect ones', () => {
  const cost = (r, v) => 280 / v * drain(r, v); assert.ok(cost(300, 26) < PAY.GOOD.batt); assert.ok(cost(9000, 40) < PAY.PERFECT.batt + 2); assert.ok(cost(3000, 30) > PAY.SLOPPY.batt);
});
