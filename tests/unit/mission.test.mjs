import test from 'node:test';
import assert from 'node:assert/strict';
import { GRADE, judge, createRun, tick, handoff, fall, bank, photo, waitOn, score, medalFor, finish, medalTimes as MT } from '../../js/mission.js';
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
  const D3 = { ...DEF, handoffs: [1, 2, 3] }, r = at(D3, 40); handoff(r, 'PERFECT'); handoff(r, 'MISS'); handoff(r, 'GOOD'); const f = finish(r); assert.equal(f.failed, 'served'); assert.equal(f.medal, null);
  const q = at(D3, 40); for (const g of ['PERFECT', 'MISS', 'GOOD', 'SLOPPY']) handoff(q, g); const h = finish(q); assert.equal(h.failed, undefined); assert.equal(h.medal, 'dev'); assert.equal(h.time, 44.5);
  const s = at({ ...DEF, handoffs: [], shuttle: { windows: [0] } }, 40); assert.equal(finish(s).failed, 'served');
});
test('the deer mission asks for one photo at least', () => { const D = { ...DEF, handoffs: [], tanDeer: [[1, 2]] }; assert.equal(finish(at(D, 40)).failed, 'photo'); const r = at(D, 40); photo(r); const f = finish(r); assert.equal(f.failed, undefined); assert.equal(f.time, 38.5); });
test('a missed customer walks on 300 m to a place of their own, in the order of the way; past the end they are lost', () => {
  assert.deepEqual(waitOn([100, 600, 1100], 0, 2000), [400, 600, 1100]); assert.deepEqual(waitOn([100, 340, 580, 820], 0, 2000), [340, 460, 580, 820]);
  assert.deepEqual(waitOn([100, 340], 1, 700), [100, 640]); assert.equal(waitOn([100, 340], 1, 690), null);
});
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
