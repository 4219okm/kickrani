import test from 'node:test'; import assert from 'node:assert/strict';
import { Orders, PAY, drain, thrift, low, FIRST, FALL, fallCost, spots, grade, clearLine, inWay, hides, atRing, meetAt, keepOff } from '../../js/orders.js';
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
// the battery goes by the metre, more the further the ride has come: standing still costs nothing, and no ride goes on for ever
// a ring comes about every 330 m
// (plain hand-offs once nearly kept it level: then every rider lasted as long, and a good one was full most of the time)
test('the battery: plain hand-offs only slow its going, perfect ones keep it level for more than a lap; at three laps nothing does', () => {
  const cost = km => 330 * drain(km * 1000); assert.ok(cost(.3) > PAY.GOOD.batt + 8 && cost(.3) < PAY.GOOD.batt + 16); assert.ok(cost(7.8) < PAY.PERFECT.batt); assert.ok(cost(23) > PAY.PERFECT.batt + 10);
  assert.ok(PAY.PERFECT.batt >= 3 * PAY.GOOD.batt, 'it is the middle of the ring that pays'); assert.ok(drain(23000) * thrift(1) * 330 > PAY.GOOD.batt * 2, 'not even in the flow for ever');
  for (let r = 0; r < 20000; r += 500) assert.ok(drain(r + 500) > drain(r));
});
test('skill buys riding time: a rider in the flow gets further on the same battery, PERFECTs in a row bring more each time, up to a limit', () => {
  assert.equal(thrift(0), 1); assert.ok(thrift(1) <= .6 && thrift(1) >= .3); assert.ok(thrift(.5) < 1 && thrift(.5) > thrift(1)); assert.equal(thrift(2), thrift(1));
  const o = new Orders(), b = Array.from({ length: 7 }, () => o.hand('PERFECT', 0, 1).batt); assert.deepEqual(b, [30, 37, 44, 51, 58, 58, 58]); o.hand('GOOD', 0, 1); assert.equal(o.hand('PERFECT', 0, 1).batt, 30, 'a new row');
});
test('a battery is always in reach: the next pick-up is one while what is left still lasts to it, up to where the ride is meant to end', () => {
  for (const r of [0, 2000, 5000, 8000]) assert.ok(low(r) > drain(r) * 340 && low(r) <= 55, r + ': ' + low(r));
  assert.ok(low(30000) <= 55);
});
test('a ring stands on the left, in the middle or on the right of the way, never twice running in one place, always within reach', () => {
  const o = new Orders(); o.reset(0, 7); const seen = []; for (let i = 0; i < 200; i++) seen.push(o.place([0, 1, 2]));
  for (let i = 1; i < 200; i++) assert.notEqual(seen[i], seen[i - 1]); for (const k of [0, 1, 2]) { const n = seen.filter(x => x === k).length; assert.ok(n > 45 && n < 90, k + ': ' + n); }
  assert.equal(o.place([seen[199]]), seen[199], 'the only free place is taken all the same'); assert.equal(o.place([]), -1);
  for (const hw of [1.3, 2.4, 4]) { const a = spots(hw); assert.equal(a.length, 3); assert.ok(a[0] < a[1] && a[1] < a[2]); assert.equal(a[1], 0); assert.ok(a[2] <= hw - .45 && a[2] - a[0] > 1.6, hw + ': ' + a); }
});
test('the same day gives the same rings', () => { const row = s => { const o = new Orders(); o.reset(0, s); return Array.from({ length: 30 }, () => [o.place([0, 1, 2]), o.gap(), o.two()].join()).join(' '); }; assert.equal(row(5), row(5)); assert.notEqual(row(5), row(6)); });
test('two rings come from the fourth order on, and not each time', () => {
  const o = new Orders(); o.reset(0, 3); assert.equal(o.two(), false); for (let i = 0; i < 3; i++) o.hand('GOOD', 0, 1); let n = 0; for (let i = 0; i < 200; i++) n += o.two(); assert.ok(n > 50 && n < 130, String(n));
});
test('the safe ring of two is a GOOD at most; the one beside the moving car pays double and 6 battery more', () => {
  assert.equal(grade(0, 'safe'), 'GOOD'); assert.equal(grade(.9, 'safe'), 'SLOPPY'); assert.equal(grade(0, 'car'), 'PERFECT'); assert.equal(grade(1.2, 'safe'), 'MISS');
  const a = new Orders().hand('PERFECT', 0, 1), b = new Orders().hand('PERFECT', 0, 1, 'car'); assert.equal(b.pts, a.pts * 2); assert.equal(b.batt, a.batt + 6);
});
test('nothing solid stands within 1.2 m of the way to a ring, from 16 m before it to 3 m after', () => {
  const c = (d, u, hx = .3, hz = .3) => ({ d, u, hx, hz }); assert.equal(clearLine([], 500, 1), true); assert.equal(clearLine([c(490, 1.4)], 500, 1), false); assert.equal(clearLine([c(490, 2.6)], 500, 1), true);
  assert.equal(clearLine([c(480, 1)], 500, 1), true); assert.equal(clearLine([c(502, 1)], 500, 1), false); assert.equal(clearLine([c(505, 1)], 500, 1), true); assert.equal(clearLine([c(484, 1, .3, 1)], 500, 1), false);
});
// d: the car, D: the ring, gap: the rider to the ring, v: the rider's speed, cv: the car's
test('a car is in the way of a ring when it would be right there as the rider comes', () => {
  assert.equal(inWay({ d: 400, D: 500, gap: 300, v: 30, cv: 10 }), true); assert.equal(inWay({ d: 470, D: 500, gap: 300, v: 30, cv: 10 }), false, 'long past it'); assert.equal(inWay({ d: 300, D: 500, gap: 300, v: 30, cv: 10 }), false, 'behind it still');
});
test('a fall costs 14, each one of a player\'s first ride 7; a second one within 20 s 22', () => {
  assert.equal(fallCost({ n: 0, since: 99 }), FALL); assert.equal(fallCost({ n: 1, since: 12 }), 22); assert.equal(fallCost({ n: 1, since: 21 }), FALL); assert.equal(fallCost({ n: 2, since: 4, was: 22 }), FALL, 'the third of a row');
  assert.equal(fallCost({ first: true, n: 2, since: 3 }), 7); assert.equal(fallCost({ first: true, n: 3, since: 3 }), 7); assert.equal(fallCost({ first: true, n: 9, since: 60 }), 7);
});
test('nothing is set out from 30 m before a ring to 14 m behind it, whichever ring of a run it is', () => {
  for (const [d, v] of [[969, false], [971, true], [1013, true], [1015, false], [1290, true]]) assert.equal(atRing(d, [1000, 1300]), v, String(d)); assert.equal(atRing(1000, []), false);
});
// from: the rider, d: where the thing is now, v: the rider's speed, ov: its own along the way (below 0: towards them)
test('something that moves is met elsewhere than where it was set out', () => {
  assert.equal(meetAt(0, 300, 30, 0), 300); assert.equal(meetAt(0, 300, 30, -10), 225); assert.equal(meetAt(100, 400, 30, 10), 550); assert.equal(meetAt(0, 300, 10, 12), Infinity, 'never caught up with');
});
test('a car hides a ring when it is between the rider and the ring, or in it, over the last 45 m', () => {
  const at = o => hides({ D: 500, gap: 280, v: 28, ...o });   // the rider at 220, there after 10 s
  assert.equal(at({ d: 400, cv: 10 }), true, 'just at the ring as the rider comes'); assert.equal(at({ d: 385, cv: 10 }), true, '15 m before it, right before the rider'); assert.equal(at({ d: 340, cv: 17 }), true);
  assert.equal(at({ d: 300, cv: 10 }), false, 'passed by the rider long before'); assert.equal(at({ d: 440, cv: 10 }), false, 'gone on past it'); assert.equal(at({ d: 497, cv: 0 }), true, 'one that stands there');
});
test('someone on foot who would stand in the ring as the rider gets there walks a little slower or faster, never back or at a run', () => {
  const at = (o, v) => o.d + v * (o.D - o.from) / o.speed;
  for (const v of [-1.25, 1.25, -3, -5]) for (let d = 150; d <= 320; d += 3) { const o = { d, v, D: 250, from: 0, speed: 32 }, w = keepOff(o); assert.ok(w / v >= .45 && w / v <= 1.65, `${v} -> ${w}`);
    if (Math.abs(at(o, v) - 250) >= 5) assert.equal(w, v, 'left alone where they are clear'); else if (Math.abs(v) > 2) assert.ok(Math.abs(at(o, w) - 250) > 4.9, `${d} ${v}: ${at(o, w)}`); else assert.ok(Math.abs(at(o, w) - 250) > Math.abs(at(o, v) - 250) - 1e-9); }
  assert.equal(keepOff({ d: 252, v: -1.2, D: 250, from: 240, speed: 32 }), -1.2, 'too late to change step');
  assert.equal(keepOff({ d: 252, v: 0, D: 250, from: 0, speed: 32 }), 0, 'who stands stays');
});
