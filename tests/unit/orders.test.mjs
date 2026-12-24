import test from 'node:test'; import assert from 'node:assert/strict';
import { Orders, PAY, drain, thrift, settle, low, FIRST, FALL, EASY, EASY_RIDES, GENTLE, SIPS, CLEAN, ROW, STUMBLE, Falls, spots, grade, clearLine, inWay, hides, atRing, meetAt, keepOff } from '../../js/orders.js';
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
test('the battery: plain hand-offs only slow its going, perfect ones in the flow keep it level for a lap; at three laps nothing does', () => {
  const cost = km => 330 * drain(km * 1000); assert.ok(cost(.3) > PAY.GOOD.batt + 6 && cost(.3) < PAY.GOOD.batt + 16); assert.ok(cost(7.8) * thrift(.7) < PAY.PERFECT.batt + ROW.add, 'a rider who hits their middle twice running is well in the flow'); assert.ok(cost(23) > PAY.PERFECT.batt + 10);
  assert.ok(PAY.PERFECT.batt >= 3 * PAY.GOOD.batt, 'it is the middle of the ring that pays'); assert.ok(drain(23000) * thrift(1) * 330 > PAY.GOOD.batt * 2, 'not even in the flow for ever');
  for (let r = 0; r < 20000; r += 500) assert.ok(drain(r + 500) > drain(r));
});
test('skill buys riding time: a rider in the flow gets further on the same battery, PERFECTs in a row bring more each time, up to a limit', () => {
  assert.equal(thrift(0), 1); assert.ok(thrift(1) <= .6 && thrift(1) >= .25); assert.ok(thrift(.5) < 1 && thrift(.5) > thrift(1)); assert.equal(thrift(2), thrift(1));
  const o = new Orders(), b = Array.from({ length: 7 }, () => o.hand('PERFECT', 0, 1).batt); assert.deepEqual(b, [13, 18, 23, 28, 33, 33, 33]); o.hand('GOOD', 0, 1); assert.equal(o.hand('PERFECT', 0, 1).batt, 13, 'a new row');
});
test('a newcomer gets to the good places: on the first three rides the battery goes more slowly, as far as the hill, and never jumps in what it costs', () => {
  const last = (ride, falls) => { let b = 100, m = 0; for (; b > 0; m += 10) { b -= 10 * drain(m, ride); if (falls && m % 250 === 0) b -= EASY[ride - 1]; } return m; };
  assert.ok(last(1, 0) > 3000 && last(1, 1) > 2000, `${last(1, 0)} ${last(1, 1)}`); assert.ok(last(1, 1) > last(2, 1) && last(2, 1) > last(3, 1));
  for (let m = 0; m < 6000; m += 50) for (const r of [1, 2, 3]) { assert.ok(drain(m + 50, r) - drain(m, r) < .005); assert.ok(drain(m, r) <= drain(m)); } assert.equal(drain(GENTLE.to + GENTLE.over, 1), drain(GENTLE.to + GENTLE.over)); assert.equal(drain(0, 4), drain(0)); assert.ok(SIPS.n * 20 > SIPS.batt * 10);
});
test('staying up buys time, but not for ever: what it brings is a fraction of what the way costs', () => { const s = 28 * CLEAN.s * drain(3000); assert.ok(CLEAN.batt > s * .1 && CLEAN.batt < s * .3, String(s)); });
test('what the flow saves goes slowly after a fall: the battery does not run three times as fast from one moment to the next', () => {
  let e = 0; for (let i = 0; i < 300; i++) e = settle(e, 1, 1 / 60); assert.ok(e > .9, 'soon there'); for (let i = 0; i < 360; i++) e = settle(e, 0, 1 / 60); assert.ok(e > .55, `six seconds after a fall ${e}`); for (let i = 0; i < 2400; i++) e = settle(e, 0, 1 / 60); assert.ok(e < .05, 'and gone in the end');
});
test('the drain climbs more slowly from the twelfth kilometre on: out there one fall took half a battery in 12 s', () => {
  assert.ok(drain(12000) - drain(6000) > 2 * (drain(18000) - drain(12000))); assert.ok(drain(20000) < 2.5 * drain(0)); assert.ok(drain(20000) > drain(12000));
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
test('the safe ring of two is a GOOD at most; the one beside the moving car pays double and 4 battery more', () => {
  assert.equal(grade(0, 'safe'), 'GOOD'); assert.equal(grade(.9, 'safe'), 'SLOPPY'); assert.equal(grade(0, 'car'), 'PERFECT'); assert.equal(grade(1.2, 'safe'), 'MISS');
  const a = new Orders().hand('PERFECT', 0, 1), b = new Orders().hand('PERFECT', 0, 1, 'car'); assert.equal(b.pts, a.pts * 2); assert.equal(b.batt, a.batt + 4);
});
test('nothing solid stands within 1.2 m of the way to a ring, from 16 m before it to 3 m after', () => {
  const c = (d, u, hx = .3, hz = .3) => ({ d, u, hx, hz }); assert.equal(clearLine([], 500, 1), true); assert.equal(clearLine([c(490, 1.4)], 500, 1), false); assert.equal(clearLine([c(490, 2.6)], 500, 1), true);
  assert.equal(clearLine([c(480, 1)], 500, 1), true); assert.equal(clearLine([c(502, 1)], 500, 1), false); assert.equal(clearLine([c(505, 1)], 500, 1), true); assert.equal(clearLine([c(484, 1, .3, 1)], 500, 1), false);
});
// d: the car, D: the ring, gap: the rider to the ring, v: the rider's speed, cv: the car's
test('a car is in the way of a ring when it would be right there as the rider comes', () => {
  assert.equal(inWay({ d: 400, D: 500, gap: 300, v: 30, cv: 10 }), true); assert.equal(inWay({ d: 470, D: 500, gap: 300, v: 30, cv: 10 }), false, 'long past it'); assert.equal(inWay({ d: 300, D: 500, gap: 300, v: 30, cv: 10 }), false, 'behind it still');
});
// (was: 14, and 22 for a second one within 20 s, so that two stumbles took 36 and three 50: half a battery to nothing in 12 s. Now a stumble costs once)
test('a fall costs FALL, those of a player\'s first rides less; a row of them has a limit: no more than a third of the battery in 12 s', () => {
  const F = new Falls(), run = (at, ride) => { F.reset(); return at.map(t => F.add(t, ride)); }; assert.deepEqual(run([0]), [FALL]); assert.deepEqual(run([0, 13, 26]), [FALL, FALL, FALL]); for (const n of [1, 2, 3]) assert.deepEqual(run([5, 6, 60], n), [EASY[n - 1], EASY[n - 1], EASY[n - 1]]); assert.deepEqual(run([5], EASY_RIDES + 1), [FALL]); F.reset(); assert.equal(F.next(5, 1, 3000), EASY[0]); assert.equal(F.next(5, 1, 6000), FALL, 'beyond the first places a fall costs what it costs'); assert.ok(EASY[0] < EASY[1] && EASY[1] < EASY[2] && EASY[2] < FALL); assert.equal(run([5], 0)[0], EASY[0], 'before the first is counted');
  assert.deepEqual(run([0, 3]), [FALL, STUMBLE.most - FALL]); assert.equal(run([0, 3, 6])[2], STUMBLE.least); assert.ok(run([0, 11, 22])[2] > FALL * .6, 'who falls all the time pays for it');
  for (const every of [3.4 /* no sooner: down and guarded for so long */, 4, 5, 6.5, 9, 11]) { const at = Array.from({ length: 30 }, (_, i) => i * every), c = run(at); for (let i = 0; i < 30; i++) { let n = 0; for (let j = i; j < 30 && at[j] < at[i] + 12; j++) n += c[j]; const metres = 24 * Math.max(0, 12 - 1.7 * Math.ceil(12 / every)); assert.ok(n <= 27 && n + metres * drain(3000) <= 36, `a fall every ${every} s: ${n} and ${(metres * drain(3000)).toFixed(0)} for the way`); } }
  F.reset(); assert.equal(F.next(0), FALL); F.add(0); assert.equal(F.next(1), STUMBLE.most - FALL); assert.equal(F.next(1), STUMBLE.most - FALL, 'asking costs nothing');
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
