import test from 'node:test';
import assert from 'node:assert/strict';
import { KEEP, NOTICE, order, plan, shift, isRetry, setRetry, notice, prize, createRide, stripText } from '../../js/events.js';
import { MISSIONS } from '../../js/missions.js';

const LOOP = 6308;
const recs = m => id => m[id] || { best: null, medal: null };
const done = (...ids) => Object.fromEntries(ids.map(id => [id, { best: 50, medal: 'bronze' }]));
const ZONE1 = ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', 'boss'];

test('order: zone 1 only, the ones not done first in unlock order', () => {
  assert.deepEqual(order(MISSIONS, recs({})).map(m => m.id), ZONE1);
  assert.deepEqual(order(MISSIONS, recs(done('1-1', '1-2'))).map(m => m.id).slice(0, 2), ['1-3', '1-4']);
});
test('order: all done: no medal first, then the lowest medal', () => {
  const r = {}; for (const id of ZONE1) r[id] = { best: 40, medal: 'gold' };
  r['1-4'] = { best: 40, medal: null }; r['1-6'] = { best: 40, medal: 'silver' };
  assert.deepEqual(order(MISSIONS, recs(r)).map(m => m.id).slice(0, 2), ['1-4', '1-6']);
});
test('plan: a fresh ride offers 1-1 on lap 1, starting no earlier than the cafe street keep-clear end', () => {
  const p = plan(MISSIONS, recs({}), 0, LOOP);
  assert.equal(p.def.id, '1-1'); assert.equal(p.lap, 0);
  assert.ok(p.at >= KEEP[1] && p.d0 >= KEEP[1], JSON.stringify(p));
  assert.equal(p.trim, KEEP[1] - 2280);
});
test('plan: 1-2 spans the cafe street: lap 1 takes the next fitting one, 1-2 comes from lap 2', () => {
  const p = plan(MISSIONS, recs(done('1-1')), 0, LOOP);
  assert.notEqual(p.def.id, '1-2'); assert.equal(p.lap, 0);
  assert.ok(p.at >= KEEP[1] || p.d1 < KEEP[0]);
  const q = plan(MISSIONS, recs(done('1-1')), 4100, LOOP);   // past every lap-1 start: 1-2 on lap 2
  assert.equal(q.def.id, '1-2'); assert.equal(q.lap, 1); assert.equal(q.at, LOOP + 870 - NOTICE); assert.equal(q.trim, 0);
});
test('plan: lap 1 never starts or spans an event inside 1700-2300, whatever is done', () => {
  const ids = ZONE1;
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    const r = {}; ids.forEach((id, i) => { if (mask & 1 << i) r[id] = { best: 40, medal: i % 2 ? 'gold' : null }; });
    for (const d of [0, 500, 1500, 2400, 4000]) {
      const p = plan(MISSIONS, recs(r), d, LOOP); if (!p || p.lap > 0) continue;
      assert.ok(p.d1 <= KEEP[0] || p.at >= KEEP[1], `${p.def.id} ${p.at}-${p.d1} from ${d}`);
    }
  }
});
test('plan: a ride that starts before the loop (exit 1, a negative distance) is on its first lap', () => {
  const p = plan(MISSIONS, recs({}), -830, 7788);
  assert.equal(p.def.id, '1-1'); assert.equal(p.lap, 0); assert.ok(p.at >= KEEP[1]);
});
test('plan: never offers an event that starts behind or right on top of the rider', () => {
  const p = plan(MISSIONS, recs({}), 2250, LOOP);   // 1-1's start is too close: it waits a lap
  assert.ok(p.at >= 2250 + 150, JSON.stringify(p));
  const q = plan(MISSIONS, recs({}), LOOP + 3000, LOOP);
  assert.equal(q.def.id, '1-1'); assert.equal(q.lap, 2); assert.equal(q.trim, 0); assert.equal(q.d0, 2 * LOOP + 2280);
});
test('shift: moves every distance of a mission by a lap, the start trimmed', () => {
  const d = MISSIONS.find(m => m.id === '1-4'), s = shift(d, LOOP, 0);
  assert.equal(s.d0, d.d0 + LOOP); assert.equal(s.d1, d.d1 + LOOP); assert.equal(s.cups.at[0][0], d.cups.at[0][0] + LOOP); assert.equal(s.cups.at[0][1], d.cups.at[0][1]);
  assert.equal(s.off, LOOP); assert.equal(s.id, '1-4'); assert.equal(d.d0, 4300, 'the original is left alone');
  const b = shift(MISSIONS.find(m => m.id === 'boss'), LOOP, 0); assert.equal(b.shuttle.d, 5550 + LOOP);
  const r = shift(MISSIONS.find(m => m.id === '1-3'), 0, 50); assert.equal(r.d0, 2300); assert.equal(r.trim, 50); assert.deepEqual(r.ramps, [2700, 3250, 3800]);
  const t = shift(MISSIONS.find(m => m.id === '1-2'), LOOP, 0); assert.equal(t.stopBuses[0], 1110 + LOOP); assert.equal(t.handoffs[0], 1050 + LOOP);
});
test('an event comes at most once in a ride; when all have come, none does', () => {
  const seen = new Set(['1-1']); assert.notEqual(plan(MISSIONS, recs({}), 0, LOOP, seen).def.id, '1-1');
  const p = plan(MISSIONS, recs({}), LOOP * 2, LOOP, new Set(ZONE1.slice(0, 6))); assert.equal(p.def.id, 'boss'); assert.equal(plan(MISSIONS, recs({}), 0, LOOP, new Set(ZONE1)), null);
});
test('a medal pays once per event and ride: a better one on a retry only the difference, and battery only the first time', () => {
  assert.deepEqual(prize('gold', null), { pts: 4000, batt: 20 }); assert.deepEqual(prize('bronze', null), { pts: 1000, batt: 20 }); assert.deepEqual(prize(null, null), { pts: 0, batt: 0 });
  assert.deepEqual(prize('gold', 'bronze'), { pts: 3000, batt: 0 }); assert.deepEqual(prize('silver', 'gold'), { pts: 0, batt: 0 }); assert.deepEqual(prize('dev', 'gold'), { pts: 0, batt: 0 });
});
test('the ride: medal, retries, and the next event', () => {
  const el = () => ({ hidden: true, textContent: '', classList: { toggle() { } } }), paid = [], begun = [], c = { list: MISSIONS, rec: recs({}), loop: 7788, dist: 0, road: () => 'x', lang: 'ko', prepare() { }, begin(d, again) { begun.push([d.id, again]); }, resume() { }, pay(p) { paid.push([p.pts, p.batt]); }, el: { banner: el(), strip: el(), text: el(), again: el() } };
  const r = createRide(c); r.reset(); r.step(.1); c.dist = 2300; r.step(.1); r.step(.1); assert.deepEqual(begun, [['1-1', false]]); r.done({ time: 60, medal: 'bronze' }); assert.match(c.el.text.textContent, /\+1,000/);
  assert.equal(r.retry(), true); r.done({ time: 50, medal: 'silver' }); assert.equal(r.retry(), true); r.done({ time: 50, medal: 'silver' }); assert.deepEqual(paid, [[1000, 20], [1000, 0]]); assert.deepEqual(begun, [['1-1', false], ['1-1', true], ['1-1', true]]);
  c.dist = 2400; for (let i = 0; i < 80; i++) r.step(.1); assert.notEqual(r.next.def.id, '1-1'); c.dist = 0; r.reset(); r.step(.1); assert.equal(r.next.def.id, '1-1', 'a new ride offers it again');
});
test('retry flag: readable by other modules', () => {
  assert.equal(isRetry, false); setRetry(true); assert.equal(isRetry, true); setRetry(false); assert.equal(isRetry, false);
});
test('notice: the banner line names the job, the road and what to do', () => {
  const d = MISSIONS[0];
  assert.equal(notice(d, '동판교로', 'ko'), '배달 요청 · 노트북 배달 — 동판교로 손님 3명');
  assert.equal(notice(d, 'Dongpangyo-ro', 'en'), 'Delivery request · Laptop Run — 3 customers on Dongpangyo-ro');
  assert.match(notice(MISSIONS.find(m => m.id === '1-4'), 'x', 'ko'), /황금 컵 5개/);
});
