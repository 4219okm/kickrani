import test from 'node:test'; import assert from 'node:assert/strict';
import { Moves, carveLevel, railCatch, FLOW } from '../../js/moves.js';

const run = (m, sec, o = {}) => { const ev = []; for (let t = 0; t < sec - 1e-9; t += 1 / 60) ev.push(...m.step(1 / 60, { lat: 0, ground: true, ...o })); return ev; };

test('a move opens a chain, each more adds one to its multiplier, and the chain is banked when nothing follows', () => {
  const m = new Moves(); m.add('near', '초근접', 100); m.add('spin', '360 스핀', 120);
  assert.equal(m.n, 2); assert.equal(m.pot, 220);
  const ev = run(m, FLOW.window + .1); const b = ev.find(e => e.k === 'bank');
  assert.equal(b.pts, 440); assert.equal(m.n, 0); assert.equal(m.pot, 0);
});
test('the same move again and again is worth less each time', () => {
  const m = new Moves(); m.add('near', 'a', 100); m.add('near', 'a', 100); m.add('near', 'a', 100);
  assert.ok(m.pot < 300 && m.pot > 150, String(m.pot)); assert.equal(m.n, 3);
});
test('the chain does not run out in the air or on a rail', () => {
  const m = new Moves(); m.add('near', 'a', 100);
  assert.ok(!run(m, FLOW.window * 2, { ground: false }).some(e => e.k === 'bank')); assert.equal(m.n, 1);
  assert.ok(run(m, FLOW.window + .1).some(e => e.k === 'bank'));
});
test('a trick turns once round, and landed after it is clean; landed in the middle of it is a wobble that loses the chain', () => {
  const m = new Moves(); assert.equal(m.trick('spinR'), true); run(m, m.T.spinR.t + .05, { ground: false });
  let e = m.land(1.2); assert.equal(e.k, 'clean'); assert.equal(m.n, 1); assert.ok(Math.abs(m.yaw) < 1e-6 || Math.abs(Math.abs(m.yaw) - Math.PI * 2) < 1e-6);
  const w = new Moves(); w.add('near', 'a', 100); w.trick('flip'); run(w, w.T.flip.t * .4, { ground: false });
  e = w.land(1); assert.equal(e.k, 'wobble'); assert.equal(w.n, 0); assert.equal(w.pot, 0);
});
test('tricks taken one after another add up to a bigger name', () => {
  const m = new Moves(); m.trick('spinR'); run(m, m.T.spinR.t + .02, { ground: false }); m.trick('spinR'); run(m, m.T.spinR.t + .02, { ground: false });
  const e = m.land(1.6); assert.equal(e.name, '720 스핀');
});
test('a trick asked for while one is turning waits for its end; a third is not kept', () => {
  const m = new Moves(); assert.equal(m.trick('spinR'), true); assert.equal(m.trick('flip'), true); assert.equal(m.trick('grab'), false);
  run(m, m.T.spinR.t + .1, { ground: false }); assert.equal(m.now, 'flip');
});
test('a wide carve charges and pays out when it is let go or turned over; a small swerve does not', () => {
  const m = new Moves(); run(m, 1, { lat: .95 }); assert.ok(carveLevel(m.carve) >= 2);
  const e = run(m, .2, { lat: -.9 }).find(e => e.k === 'carve'); assert.ok(e.level >= 2); assert.ok(e.kick > 0);
  const s = new Moves(); run(s, .15, { lat: .9 }); assert.ok(!run(s, .3).some(e => e.k === 'carve'));
});
test('flow rises with moves, falls when nothing happens, and is lost to a wobble', () => {
  const m = new Moves(); for (let i = 0; i < 9; i++) m.add('near' + i, 'a', 50); const f = m.flow; assert.ok(f > .5 && f <= 1);
  run(m, 12); assert.ok(m.flow < f); const g = m.flow; m.trick('flip'); run(m, .1, { ground: false }); m.land(.5); assert.ok(m.flow < g);
});
test('a rail is caught from above and close by, not from under or from far aside', () => {
  const r = { x: 4, y: .8 };
  assert.equal(railCatch(r, 4.3, 1.0, -3), true); assert.equal(railCatch(r, 4.3, 1.0, 3), false);
  assert.equal(railCatch(r, 2.2, 1.0, -3), false); assert.equal(railCatch(r, 4, .1, -3), false);
});
test('a grind pays by the metre and closes as one move', () => {
  const m = new Moves(); m.grindOn('난간'); const ev = []; for (let i = 0; i < 60; i++) ev.push(...m.step(1 / 60, { lat: 0, ground: false, grind: 25 / 60 }));
  const e = m.grindOff(); assert.equal(e.k, 'grind'); assert.ok(Math.abs(e.m - 25) < .5); assert.ok(e.pts > 200); assert.equal(m.n, 1);
});
