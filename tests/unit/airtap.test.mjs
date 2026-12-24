import test from 'node:test'; import assert from 'node:assert/strict'; import { AirTap, ASKS } from '../../js/airtap.js'; import { Lesson } from '../../js/hudkit.js';
const store = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) }; };
test('the tap that takes off is not the tap in the air; the one after it is, once and for good', () => {
  const s = store(), a = new AirTap(s); assert.equal(a.due, true); a.step(false, false); assert.equal(a.step(true, true), false, 'took off with it'); assert.equal(a.due, true); assert.equal(a.step(true, false), false);
  assert.equal(a.step(true, true), true); assert.equal(a.due, false); assert.equal(a.step(true, true), false, 'only the first one is news'); assert.equal(new AirTap(s).due, false, 'kept for the next visit');
});
test('a tap on the ground or on a small hop is none', () => { const a = new AirTap(store()); for (let i = 0; i < 9; i++) a.step(false, true); assert.equal(a.due, true); });
test('once in a leap, and three leaps in all for one who does not care for it; also over visits', () => {
  const s = store(); let n = 0; for (let visit = 0; visit < 6; visit++) { const a = new AirTap(s); a.step(true, false); if (a.due && !a.here) { a.ask(); n++; } assert.equal(a.here, n <= ASKS && a.here); a.step(true, false); a.step(false, false); assert.equal(a.here, false); } assert.equal(n, ASKS);
});
test('a store that throws or holds rubbish does no harm', () => { const a = new AirTap({ getItem() { throw 1; }, setItem() { throw 1; } }); a.ask(); assert.equal(a.due, true); const b = new AirTap({ getItem: () => 'x', setItem() { } }); assert.equal(b.due, true); });
test('the hint slows time like the flick, never stands with it or before the first lesson is over, and goes with the tap or the landing', () => {
  const l = new Lesson(); l.begin(1); assert.equal(l.ramp('tap'), false); l.begin(2); assert.equal(l.ramp('tap'), true); assert.equal(l.slow, .4); assert.ok(l.airtap > 0); assert.equal(l.flick, 0); l.real(.2, true, false); assert.ok(l.airtap > .2); l.real(.02, true, true); assert.equal(l.airtap, 0); assert.equal(l.slow, 1);
  assert.equal(l.ramp(), true, 'the flick keeps its own turn'); assert.ok(l.flick > 0); assert.equal(l.airtap, 0); l.begin(9); assert.equal(l.ramp('tap'), true, 'on any later ride'); l.real(.1, false, false); assert.equal(l.airtap, 0);
});
