import test from 'node:test'; import assert from 'node:assert/strict';
import { Slide, SLIDE, cornerOf, outward } from '../../js/slide.js';
const DT = 1 / 60, ride = (s, sec, o) => { let e = null; for (let i = 0; i < Math.round(sec * 60); i++) e = s.step(DT, { k: .06, v: 28, want: 0, ground: true, ...o }) || e; return e; };
test('only a square corner is slid round: a road that sways is not', () => { assert.equal(cornerOf(.005), 0); assert.equal(cornerOf(-.012), 0); assert.equal(cornerOf(.05), 1); assert.equal(cornerOf(-.05), -1); });
test('a bend carries the rider outward, a square corner harder, never faster than they can steer against it', () => {
  assert.ok(outward(4, false) > 0 && outward(-4, false) < 0); assert.ok(outward(55, true) > outward(4, false)); for (const g of [5, 20, 60, 200]) for (const c of [true, false]) assert.ok(Math.abs(outward(g, c)) <= 3); assert.equal(outward(0, true), 0);
});
test('held into the corner the scooter steps out, let go it comes back', () => {
  const s = new Slide(); ride(s, .3, { want: 4 }); assert.ok(s.on > .95 && s.dir === 1 && s.yaw > .3); ride(s, .5, { want: 0 }); assert.ok(s.on < .05); ride(s, .3, { want: -4 }); assert.equal(s.on, 0);   // steering out of it is no slide
  const l = new Slide(); ride(l, .3, { k: -.06, want: -4 }); assert.ok(l.on > .95 && l.dir === -1 && l.yaw < -.3);
});
test('a corner held all the way pays best, half of it a little, a touch nothing; it is paid once, at its end', () => {
  const run = hold => { const s = new Slide(); assert.equal(ride(s, hold, { want: 4 }), null); assert.equal(ride(s, 1 - hold, { want: 0 }), null); const e = ride(s, .2, { k: 0 }); assert.equal(ride(s, 1, { k: 0 }), null); return e; };
  const a = run(.95), b = run(.5), c = run(.1); assert.equal(a.level, 2); assert.equal(b.level, 1); assert.equal(c, null); assert.ok(a.kick > b.kick && a.pts > b.pts && b.kick > 0);
});
test('it scrubs off speed while it lasts and gives back more than that at the end', () => {
  const s = new Slide(); let lost = 0; for (let i = 0; i < 60; i++) { s.step(DT, { k: .06, v: 28, want: 4, ground: true }); lost += s.drag * DT; } const e = ride(s, .1, { k: 0 }); assert.ok(lost > 2 && lost < 7, `${lost}`); assert.ok(e.kick >= lost, `${e.kick} for ${lost}`);
});
test('in the air, on foot and hardly rolling nothing slides', () => { for (const o of [{ ground: false }, { v: 6 }]) { const s = new Slide(); assert.equal(ride(s, .8, { want: 4, ...o }), null); assert.equal(s.on, 0); assert.equal(s.drag, 0); } });
test('two corners one after the other the other way round are two slides', () => { const s = new Slide(); ride(s, .9, { want: 4 }); const e = s.step(DT, { k: -.06, v: 28, want: -4, ground: true }); assert.equal(e.level, 2); ride(s, .3, { k: -.06, want: -4 }); assert.equal(s.dir, -1); });
