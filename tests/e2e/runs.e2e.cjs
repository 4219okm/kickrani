// The runs of the new places picked from the list of missions: the first group on the zone page, open from the start, ridden through the rooms.
const { test } = require('node:test'), assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');
const go = (p, f, a) => p.evaluate(f, a);
const ride = (p, id) => go(p, id => { const K = __K; if (id) { K.openMission(id); document.getElementById('cGo').click(); } for (let i = 0; i < 100 && !(K.run && K.run.t > 0); i++) K.sim(.05); K.setAuto(true); let i = 0; for (; i < 1800 && K.st.mode === 'play' && K.run.state === 'run'; i++) K.sim(.05); K.setAuto(false); return { mode: K.st.mode, state: K.run.state, id: K.run.def.id, served: K.run.next, hs: K.run.hs.length, cups: K.run.cups }; }, id);
test('runList: the places come first on the zone page, all ten runs open, each with its picture and its medal times', () => withGame(async (p, errors) => {
  await p.click('#missionsBtn'); await p.waitForSelector('#zones', { state: 'visible' });
  assert.deepEqual(await p.$$eval('#zones .zcards button', es => es.map(e => e.id)), ['zRide', 'zPangyo', 'zTancheon']);
  await p.click('#zRide'); await p.waitForSelector('#missions', { state: 'visible' });
  const rows = await p.$$eval('#mList .mrow', es => es.map(e => [e.querySelector('.id').textContent, e.getAttribute('aria-disabled') === 'true', e.querySelector('.pic canvas').toDataURL('image/jpeg', .3).length]));
  assert.deepEqual(rows.map(r => r[0]), ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10']); assert.ok(rows.every(r => !r[1])); assert.ok(new Set(rows.map(r => r[2])).size >= 9, 'a painting of its own each');
  await p.click('#mBack'); assert.equal(await go(p, () => document.activeElement.id), 'zRide'); assert.deepEqual(errors, []);
}));
test('runRide: a delivery and a cup run go through the rooms at the hours of the places, end with a result, can be ridden again and lead on to the next', () => withGame(async (p, errors) => {
  const a = await ride(p, 'R3'); assert.deepEqual([a.mode, a.state, a.id, a.hs], ['over', 'done', 'R3', 4], JSON.stringify(a));
  await p.waitForSelector('#result', { state: 'visible' }); const s = await go(p, () => ({ rooms: __K.CO.roomsOn(), tod: window.__tod === undefined, page: !document.getElementById('result').hidden, next: document.getElementById('rNextMission').textContent })); assert.ok(s.rooms && s.tod && s.page && s.next, JSON.stringify(s));
  await p.click('#rAgain'); const b = await ride(p); assert.deepEqual([b.state, b.id], ['done', 'R3']); await p.waitForSelector('#result', { state: 'visible' });
  await p.click('#rNextMission'); await p.click('#cGo'); const c = await ride(p); assert.deepEqual([c.state, c.id], ['done', 'R4']); assert.ok(c.cups >= 1, JSON.stringify(c)); assert.deepEqual(errors, []);
}));
test('runMissed: a customer of a run ridden past waits further on, never beyond the places, and the run comes to its end', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, out = []; for (const id of ['R1', 'R5', 'R7', 'R9']) { K.openMission(id); document.getElementById('cGo').click(); for (let i = 0; i < 100 && !(K.run && K.run.t > 0); i++) K.sim(.05); K.setAuto(true); let i = 0; for (; i < 2400 && K.st.mode === 'play' && K.run.state === 'run'; i++) { K.P.inv = 9; if (K.hand && !K.hand.judged && Math.abs(K.hand.x - K.P.x) < 9 && K.st.dist > K.hand.D - 3) K.hand.x += 9; K.sim(.05); } out.push([id, K.run.state, Math.round(K.st.dist - K.run.def.d1)]); K.setAuto(false); } return out; });
  for (const [id, state, on] of r) { assert.notEqual(state, 'run', id); assert.ok(on <= 510, `${id} ended ${on} m past its goal`); }
}));
