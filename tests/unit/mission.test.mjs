import test from 'node:test';
import assert from 'node:assert/strict';
import { GRADE, judge, createRun, tick, handoff, fall, scrape, bank, photo, waitOn, WAITS, lost, target, splitAt, score, medalFor, finish, medalTimes as MT } from '../../js/mission.js';
import { MISSIONS, byId } from '../../js/missions.js';

const DEF = { id: 't', medals: { dev: 50, gold: 55, silver: 65, bronze: 80 }, clock: null };
const CLOCK = { ...DEF, clock: { start: 30, perfect: 5, good: 3 } };
const at = (def, t) => { const r = createRun(def); tick(r, t); return r; };

test('judge: grades by distance from the ring centre, edges included', () => {
  assert.deepEqual(GRADE, { PERFECT: .25, GOOD: .6, SLOPPY: 1.0 });
  assert.equal(judge(.25), 'PERFECT'); assert.equal(judge(.2501), 'GOOD'); assert.equal(judge(.6), 'GOOD');
  assert.equal(judge(1.0), 'SLOPPY'); assert.equal(judge(1.01), 'MISS'); assert.equal(judge(-.1), 'PERFECT');
});
test('perfectSubtractsHalfSecond', () => { const r = at(DEF, 40); handoff(r, 'PERFECT'); handoff(r, 'PERFECT'); assert.equal(score(r), 39); });
test('fallAddsThree', () => { const r = at(DEF, 40); fall(r); assert.equal(score(r), 43); assert.equal(r.falls, 1); });
test('missResetsChain', () => { const r = at(DEF, 1); handoff(r, 'PERFECT'); handoff(r, 'GOOD'); handoff(r, 'MISS'); assert.equal(r.chain, 0); assert.equal(r.bestChain, 2); assert.equal(r.next, 2); });
test('a missed customer costs 5 s', () => { const r = at(DEF, 40); handoff(r, 'MISS'); handoff(r, 'MISS'); assert.equal(score(r), 50); });
test('a banked chain takes a tenth of a second off per step, 3 s in one run at the most', () => { const r = at(DEF, 40); bank(r, 7); assert.ok(Math.abs(score(r) - 39.3) < 1e-9); bank(r, 1); assert.ok(Math.abs(score(r) - 39.3) < 1e-9, 'one move is no chain'); bank(r, 20); bank(r, 20); assert.equal(score(r), 37); });
test('no medal, and no record, unless every customer is served', () => {
  const D3 = { ...DEF, handoffs: [1, 2, 3] }, r = at(D3, 40); handoff(r, 'PERFECT'); handoff(r, 'MISS'); handoff(r, 'MISS'); const f = finish(r); assert.equal(f.failed, 'served', 'one of three'); assert.equal(f.medal, null); assert.equal(f.part, undefined);
  const q = at(D3, 40); for (const g of ['PERFECT', 'MISS', 'GOOD', 'SLOPPY']) handoff(q, g); const h = finish(q); assert.equal(h.failed, undefined); assert.equal(h.medal, 'dev'); assert.equal(h.time, 44.5);
  const s = at({ ...DEF, handoffs: [], shuttle: { windows: [0] } }, 40); assert.equal(finish(s).failed, 'served');
});
test('two thirds of the customers served is a mission finished without a medal, not a dead end, whatever stopped it', () => {
  const D3 = { ...DEF, handoffs: [1, 2, 3] }, run = (def, n, end) => { const r = at(def, 40); for (let i = 0; i < n; i++) handoff(r, 'PERFECT'); end?.(r); return finish(r); };
  const a = run(D3, 2, r => { for (let i = 0; i < WAITS; i++) handoff(r, 'MISS'); }); assert.equal(a.failed, undefined); assert.equal(a.medal, null); assert.deepEqual(a.part, { what: 'served', got: 2, of: 3 });
  assert.equal(run(D3, 1).failed, 'served'); assert.equal(run(D3, 3).part, undefined, 'all of them: a run like any other');
  const D6 = { ...DEF, handoffs: [1, 2, 3, 4, 5, 6], clock: { start: 60, perfect: 0, good: 0 } }, out = r => tick(r, 99); assert.equal(run(D6, 3, out).failed, 'clock'); assert.deepEqual(run(D6, 4, out).part, { what: 'served', got: 4, of: 6 });
  const C = { ...DEF, handoffs: [], cups: { at: [[100, 0], [200, 0], [300, 0]], need: 3 } }, c = n => { const r = at(C, 40); r.cups = n; return finish(r); }; assert.deepEqual(c(2).part, { what: 'cups', got: 2, of: 3 }); assert.equal(c(1).failed, 'cups');
});
test('the deer mission asks for one photo at least', () => { const D = { ...DEF, handoffs: [], tanDeer: [[1, 2]] }; assert.equal(finish(at(D, 40)).failed, 'photo'); const r = at(D, 40); photo(r); const f = finish(r); assert.equal(f.failed, undefined); assert.equal(f.time, 38.5); });
test('a touch along a side is a scrape: one second, no fall, and the row of hand-offs stays', () => { const r = at(DEF, 40); handoff(r, 'PERFECT'); scrape(r); scrape(r); assert.equal(score(r), 41.5); assert.equal(r.falls, 0); assert.equal(r.scrapes, 2); assert.equal(r.chain, 1); assert.equal(finish(r).scrapes, 2); });
// hs: where the customers stand, i: the one missed, end: where the run ends
test('a missed customer walks on 300 m to a place of their own, in the order of the way; past the end the end moves 100 m behind them', () => {
  assert.deepEqual(waitOn([100, 600, 1100], 0, 2000), { hs: [400, 600, 1100], end: 2000 }); assert.deepEqual(waitOn([100, 340, 580, 820], 0, 2000), { hs: [340, 460, 580, 820], end: 2000 });
  assert.deepEqual(waitOn([100, 340], 1, 700), { hs: [100, 640], end: 700 }, 'room enough before it'); assert.deepEqual(waitOn([100, 340], 1, 400), { hs: [100, 640], end: 740 }, 'the last one waits as well');
});
test('they wait only where one can stand; where the way itself ends there is nobody left', () => {
  assert.deepEqual(waitOn([100, 340], 1, 700, { ok: D => D > 700 }), { hs: [100, 720], end: 820 }); assert.equal(waitOn([100, 340], 1, 700, { last: 600 }), null); assert.equal(waitOn([100, 340], 1, 700, { ok: () => false }), null);
});
test('customers missed again and again give up: the run is over then and there, and says why', () => {
  const D3 = { ...DEF, handoffs: [1, 2, 3] }, r = at(D3, 40); for (let i = 0; i < WAITS - 1; i++) handoff(r, 'MISS'); assert.equal(r.state, 'run'); handoff(r, 'SLOPPY'); for (let i = 0; i < WAITS - 1; i++) handoff(r, 'MISS'); assert.equal(r.state, 'run', 'one served in between: they count anew');
  handoff(r, 'MISS'); assert.equal(r.state, 'fail'); assert.equal(finish(r).failed, 'served');
});
test('a run that can no longer be won says so there and then: too few cups left ahead, the last deer gone by without a picture', () => {
  const r = at({ ...DEF, cups: { at: [[100, 0], [200, 0], [300, 0], [400, 0]], need: 3 } }, 5); assert.equal(lost(r, 150), null, 'one missed, three to come'); r.cups = 1; assert.equal(lost(r, 250), null); assert.equal(lost(r, 310), 'cups'); r.cups = 2; assert.equal(lost(r, 310), null);
  const q = at({ ...DEF, tanDeer: [[100, -12], [300, -12]] }, 5); assert.equal(lost(q, 200), null); assert.equal(lost(q, 340), 'photo'); q.photos = 1; assert.equal(lost(q, 340), null); assert.equal(lost(at(DEF, 5), 9999), null);
});
test('on the way: the best medal that can still be reached and how long it lasts; the developer one is spoken of only to who has gold', () => {
  const D = { ...DEF, d0: 0, d1: 1000, medals: { dev: 25, gold: 30, silver: 35, bronze: 42 } }, r = at(D, 5); r.end = 1000;
  assert.deepEqual(target(r, 100), { medal: 'gold', left: 25 }); assert.deepEqual(target(r, 100, 'gold'), { medal: 'dev', left: 20 }); assert.deepEqual(target(r, 100, 'dev'), { medal: 'dev', left: 20 });
  r.t = 25; assert.equal(target(r, 300).medal, 'bronze', '700 m in 5 s, or in 10, will not be'); assert.equal(target(r, 900).medal, 'gold'); r.t = 41; assert.equal(target(r, 100), null); r.t = 50; assert.equal(target(r, 1000), null);
});
test('splits: the score as each customer is served; where there are none, at each quarter of the way', () => {
  const r = at({ ...DEF, d0: 0, d1: 1000, handoffs: [300, 600] }, 10); r.end = 1000; assert.equal(splitAt(r, 500), 0, 'nobody served yet'); handoff(r, 'GOOD'); assert.equal(splitAt(r, 500), 1); handoff(r, 'MISS'); assert.equal(splitAt(r, 700), 1);
  const q = at({ ...DEF, d0: 1000, d1: 2000, handoffs: [] }, 10); q.end = 2000; assert.deepEqual([1100, 1251, 1500, 1990, 2050].map(d => splitAt(q, d)), [0, 1, 2, 3, 3]);
});
test('a banked chain says how many seconds it took off, nothing once the most is reached', () => { const r = at(DEF, 40); assert.equal(bank(r, 1), 0); assert.ok(Math.abs(bank(r, 5) - .5) < 1e-9); bank(r, 20); assert.ok(Math.abs(bank(r, 20) - .5) < 1e-9); assert.equal(bank(r, 9), 0); });
test('clockFails', () => { const r = at(CLOCK, 30.01); assert.equal(r.state, 'fail'); });
test('clockAdds', () => { const r = createRun(CLOCK); handoff(r, 'PERFECT'); tick(r, 30.01); assert.equal(r.state, 'run'); });
test('medalFor', () => {
  assert.equal(medalFor(49, DEF.medals), 'dev'); assert.equal(medalFor(55, DEF.medals), 'gold');
  assert.equal(medalFor(60, DEF.medals), 'silver'); assert.equal(medalFor(81, DEF.medals), null);
});
test('finish reports the time and medal and ends the run', () => {
  const r = at(DEF, 54); handoff(r, 'PERFECT'); const f = finish(r);
  assert.equal(f.time, 53.5); assert.equal(f.medal, 'gold'); assert.equal(r.state, 'done'); assert.equal(f.grades.PERFECT, 1);
});
test('missionDefsValid', () => {
  assert.ok(MISSIONS.length >= 1); assert.equal(byId('1-1').id, '1-1');
  for (const m of MISSIONS) {
    assert.ok(m.d0 < m.d1, m.id);
    m.handoffs.forEach((h, i) => { assert.ok(h > m.d0 && h < m.d1, m.id + ' handoff in range'); if (i) assert.ok(h > m.handoffs[i - 1], m.id + ' ascending'); });
    const md = m.medals; assert.ok(md.dev < md.gold && md.gold < md.silver && md.silver < md.bronze, m.id + ' medals');
    assert.ok(m.name.ko && m.name.en && m.brief.ko && m.brief.en, m.id + ' names');
  }
});
test('missionsCarryTimeAndWeather', () => {
  for (const m of MISSIONS) {
    assert.equal(typeof m.tod, 'number', m.id + ' tod'); assert.equal(typeof m.weather, 'string', m.id + ' weather');
    assert.ok('clock' in m && 'traffic' in m, m.id + ' clock/traffic');
  }
});
test('medalTimesFromBot: the developer medal is the bot ride with every ring a PERFECT, never faster than that', () => {
  assert.deepEqual(MT(43.45, 0), { dev: 43.5, gold: 45.6, silver: 52.1, bronze: 60.8 });   // the bot already got them all
  assert.deepEqual(MT(50, 2), { dev: 49, gold: 52.5, silver: 60, bronze: 70 });          // two rings short of PERFECT
});
