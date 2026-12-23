// Zone 1 (판교역) missions 1-2 .. boss: golden cups, tricks, the rush clock's failure, unlocking, badges, the bus at its stop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, tick, handoff, finish, cup, trick, isUnlocked } from '../../js/mission.js';
import { MISSIONS, byId } from '../../js/missions.js';
import { makeBadges } from '../../js/badges.js';
import { stopBus, ringBeside } from '../../js/mfeat-logic.js';

const DEF = { id: 't', medals: { dev: 50, gold: 55, silver: 65, bronze: 80 }, clock: null };
const CUPS = { ...DEF, cups: { at: [1, 2, 3, 4, 5], need: 3, badge: 5 } };
const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) }; };

test('cupTakesOneSecond: a golden cup takes 1 s off and is counted', () => {
  const r = createRun(DEF); tick(r, 40); cup(r); cup(r);
  assert.equal(r.cups, 2); assert.equal(finish(r).time, 38);
});
test('trickTakesTwoSeconds: a trick in a cup ring takes 2 s off (instead of the cup\'s 1 s), and counts the cup', () => {
  const r = createRun(DEF); tick(r, 40); trick(r);
  assert.equal(r.cups, 1); assert.equal(r.tricks, 1); assert.equal(finish(r).time, 38);
});
test('cupsNeeded: reaching the end with fewer cups than needed is a failure, no medal; with two of the three it is finished, without one', () => {
  const r = createRun(CUPS); tick(r, 40); cup(r); const f = finish(r); assert.equal(f.failed, 'cups'); assert.equal(f.medal, null);
  const q = createRun(CUPS); tick(q, 40); cup(q); cup(q); const g = finish(q); assert.equal(g.failed, undefined); assert.equal(g.medal, null); assert.deepEqual(g.part, { what: 'cups', got: 2, of: 3 });
});
test('cupsBadge: three cups complete the mission, five earn the badge', () => {
  const r3 = createRun(CUPS); tick(r3, 40); for (let i = 0; i < 3; i++) cup(r3); const f3 = finish(r3);
  assert.equal(f3.failed, undefined); assert.equal(f3.badge, false); assert.equal(f3.cups, 3);
  const r5 = createRun(CUPS); tick(r5, 40); for (let i = 0; i < 5; i++) cup(r5); assert.equal(finish(r5).badge, true);
});
test('clockFailResult: a run whose clock ran out finishes as a failure with no medal', () => {
  const r = createRun({ ...DEF, clock: { start: 30, perfect: 5, good: 3 } }); tick(r, 31); assert.equal(r.state, 'fail');
  const f = finish(r); assert.equal(f.failed, 'clock'); assert.equal(f.medal, null);
});
test('rushClock: PERFECT +5 s, GOOD +3 s on 1-5', () => {
  const r = createRun(byId('1-5')); handoff(r, 'PERFECT'); handoff(r, 'GOOD'); assert.equal(r.clock, 44);
});
test('unlockChain: a mission opens when the one before it in its zone is done; the first is always open; dev opens all', () => {
  const list = MISSIONS.filter(m => m.zone === 'pangyo'), done = new Set(['1-1']);
  assert.equal(isUnlocked(list, 0, id => done.has(id)), true);
  assert.equal(isUnlocked(list, 1, id => done.has(id)), true);
  assert.equal(isUnlocked(list, 2, id => done.has(id)), false);
  assert.equal(isUnlocked(list, list.length - 1, () => false, true), true);
  const boss = list.findIndex(m => m.id === 'boss'); assert.equal(list[boss - 1].id, '1-6');
});
test('badgesPersist: a badge is kept on the device and survives a throwing store', () => {
  const st = mem(); makeBadges(st).set('1-4'); assert.equal(makeBadges(st).has('1-4'), true); assert.equal(makeBadges(st).has('1-2'), false);
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  const b = makeBadges(bad); b.set('1-4'); assert.equal(b.has('1-4'), true);
});
test('busPullsIn: a bus nearing its stop signals, slows to a stop there, waits, then signals out and leaves', () => {
  const s = { D: 0, v: 8, phase: 'drive', wait: 0 }, stopD = 60, ev = [];
  for (let i = 0; i < 60 * 30; i++) { const e = stopBus(s, stopD, 1 / 60); if (e) ev.push(e); s.D += s.v / 60; }
  assert.deepEqual(ev, ['in', 'out']);
  assert.ok(s.D > stopD + 20, 'left the stop ' + s.D);
  const s2 = { D: 0, v: 8, phase: 'drive', wait: 0 }; let stoppedAt = null;
  for (let i = 0; i < 60 * 20 && stoppedAt == null; i++) { stopBus(s2, stopD, 1 / 60); s2.D += s2.v / 60; if (s2.phase === 'wait') stoppedAt = s2.D; }
  assert.ok(Math.abs(stoppedAt - stopD) < 1.5, 'stops at its stop ' + stoppedAt);
});
test('ringBeside: the shuttle\'s ring hangs beside its window, clear of its side by more than a GOOD', () => {
  const x = ringBeside(3, 2.5); assert.ok(3 - 1.25 - x > .6 + .3, 'clear of the side ' + x);
  assert.ok(3 - x < 2.6, 'near the window ' + x);
});
test('pangyoMissionsDefs: 1-1..1-6 and the boss, own seeds, sky presets, clock only on 1-5, the cups on 1-4', () => {
  const ids = MISSIONS.filter(m => m.zone === 'pangyo').map(m => m.id);
  assert.deepEqual(ids, ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', 'boss']);
  const seeds = new Set(MISSIONS.map(m => m.seed)); assert.equal(seeds.size, MISSIONS.length);
  const SKY = ['oct-clear', 'late-summer-evening', 'winter-sunset', 'equinox-gold', 'cherry-morning', 'morning-fog', 'monsoon-drizzle', 'city-night'];
  for (const m of MISSIONS) if (m.sky) assert.ok(SKY.includes(m.sky), m.id + ' sky');
  assert.equal(byId('1-6').sky, 'winter-sunset'); assert.ok(byId('1-6').tod > .55 && byId('1-6').tod < .66, '1-6 sunset tod');
  assert.equal(byId('1-2').handoffs.length, 6);
  assert.deepEqual(byId('1-5').clock, { start: 36, perfect: 5, good: 3 });
  for (const m of MISSIONS) if (m.id !== '1-5') assert.equal(m.clock, null, m.id);
  assert.equal(byId('1-4').cups.at.length, 5); assert.equal(byId('1-4').cups.need, 3); assert.equal(byId('1-4').cups.badge, 5);
  assert.ok(byId('1-3').ramps.length >= 2); assert.ok(byId('boss').shuttle);
});
test('badgesSurviveThrowingStorageGetter', async () => {
  const { makeBadges } = await import('../../js/badges.js');
  const d = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try { const b = makeBadges(); b.set('1-4'); assert.equal(b.has('1-4'), true); }
  finally { if (d) Object.defineProperty(globalThis, 'localStorage', d); else delete globalThis.localStorage; }
});
