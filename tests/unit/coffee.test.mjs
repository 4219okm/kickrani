import test from 'node:test';
import assert from 'node:assert/strict';
import * as CP from '../../js/coffeeplan.js';

const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), m }; };

test('first ride plays the cinematic, a seen one or a retry goes quick', () => {
  assert.equal(CP.decide({ seen: false, retry: false }), 'cine');
  assert.equal(CP.decide({ seen: true, retry: false }), 'quick');
  assert.equal(CP.decide({ seen: false, retry: true }), 'quick');
  assert.equal(CP.decide({ seen: false, retry: false, auto: true }), 'quick');   // the auto-drive never stops for a show
});
test('seen is kept on the device', () => {
  const st = mem(); const a = CP.makeSeen(st); assert.equal(a.get(), false); a.set();
  assert.equal(a.get(), true); assert.equal(CP.makeSeen(st).get(), true); a.reset(); assert.equal(CP.makeSeen(st).get(), false);
});
test('seen survives a store that throws, and remembers for the session', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  const s = CP.makeSeen(bad); assert.equal(s.get(), false); s.set(); assert.equal(s.get(), true); s.reset(); assert.equal(s.get(), false);
});
test('seen survives a localStorage getter that throws', () => {
  const d = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try { const s = CP.makeSeen(); assert.equal(s.get(), false); s.set(); assert.equal(s.get(), true); }
  finally { if (d) Object.defineProperty(globalThis, 'localStorage', d); else delete globalThis.localStorage; }
});
test('retry: a restart after a crash, or the ride events flag', () => {
  assert.equal(CP.isRetry({ prevMode: 'over' }), true);
  assert.equal(CP.isRetry({ prevMode: 'title' }), false);
  assert.equal(CP.isRetry({ prevMode: 'title', flag: true }), true);
  assert.equal(CP.isRetry({ prevMode: 'title', flag: 'yes' }), false);   // only a real true counts
});
test('only on the first lap of a classic ride, riding, on the cafe street', () => {
  const ok = { run: null, zone2: false, walk: false, air: false, done: false, d: 1900, loop: 6308, mode: 'play' };
  assert.equal(CP.eligible(ok), true);
  assert.equal(CP.eligible({ ...ok, run: {} }), false);
  assert.equal(CP.eligible({ ...ok, zone2: true }), false);
  assert.equal(CP.eligible({ ...ok, walk: true }), false);
  assert.equal(CP.eligible({ ...ok, done: true }), false);
  assert.equal(CP.eligible({ ...ok, d: 1700 }), false);
  assert.equal(CP.eligible({ ...ok, d: 2240 }), false);
  assert.equal(CP.eligible({ ...ok, d: 1900 + 6308 }), false);   // the second lap
  assert.equal(CP.eligible({ ...ok, mode: 'over' }), false);
});
test('the timeline: shots in order, 8 to 10 seconds, with the cuts under a fade', () => {
  const tl = CP.timeline(1.6);
  assert.deepEqual(tl.list.map(p => p.k), ['brake', 'off', 'walkin', 'counter', 'hand', 'leave', 'out', 'mount', 'ride']);
  assert.ok(tl.total >= 8 && tl.total <= 10.2, String(tl.total));
  for (let i = 1; i < tl.list.length; i++) assert.equal(tl.list[i].t0, tl.list[i - 1].t1);
  assert.equal(CP.at(tl, 0).k, 'brake'); assert.equal(CP.at(tl, tl.total + 1).k, 'end');
  const h = tl.list.find(p => p.k === 'hand'); assert.equal(CP.at(tl, (h.t0 + h.t1) / 2).k, 'hand'); assert.ok(Math.abs(CP.at(tl, (h.t0 + h.t1) / 2).u - .5) < 1e-9);
  // black at each cut between the street and the cafe, clear in the middle of the shots
  for (const k of ['counter', 'out']) assert.ok(CP.cineFade(tl, tl.list.find(p => p.k === k).t0) > .95, k);
  for (const k of ['brake', 'hand', 'mount']) { const p = tl.list.find(q => q.k === k); assert.equal(CP.cineFade(tl, (p.t0 + p.t1) / 2), 0, k); }
  assert.ok(CP.cineFade(tl, tl.total - .01) > .9);   // out to black before the ride takes over
  assert.equal(CP.inside(tl, tl.list.find(p => p.k === 'hand').t0), true);
  assert.equal(CP.inside(tl, .5), false);
});
test('the quick version: a 0.6 s fade, the jump at its darkest', () => {
  assert.equal(CP.QUICK, .6);
  assert.equal(CP.quickFade(0), 0); assert.equal(CP.quickFade(.3), 1); assert.ok(CP.quickFade(.59) < .1); assert.equal(CP.quickFade(.6), 0);
  assert.ok(CP.QUICK_JUMP > .25 && CP.QUICK_JUMP < .35);
});
test('braking eases to a stop at the door', () => {
  assert.equal(CP.brake(0), 0); assert.equal(CP.brake(1), 1);
  assert.ok(CP.brake(.5) > .5);   // fast first, slow at the end
  assert.ok(Math.abs(CP.brakeTime(17.6, 22) - 1.6) < 1e-9);
});
