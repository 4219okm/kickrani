// Zone 1 (판교역) missions 1-2 .. boss in the browser: the bot finishes each with a medal, 1-5 fails when its clock runs out,
// 1-4's badge, 1-3's trick, 1-2's buses at their stops, the boss's moving ring, the locks on the list.
// One page for all of them (opening the game is the slow part).
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

test('pangyoMissions', t => withGame(async (p, errors) => {
  for (const id of ['1-2', '1-3', '1-4', '1-5', '1-6', 'boss']) {
    await t.test(`botFinishes ${id}: the auto-drive rides it to the end, with a medal, no page errors`, async () => {
      const r = await p.evaluate(id => { __K.setAuto(true); __K.startMission(id); __K.sim(200); __K.setAuto(false); const R = __K.run; return { state: R.state, res: R.res, t: R.t }; }, id);
      assert.equal(r.state, 'done', JSON.stringify(r));
      assert.ok(!r.res.failed && r.res.medal, JSON.stringify(r.res));
      assert.ok(r.t >= 45 && r.t <= 120, id + ' lasts ' + r.t);
      assert.deepEqual(errors, []);
    });
  }
  await t.test('sameTrafficTwice 1-2: its buses and traffic come out the same each try', async () => {
    const r = await p.evaluate(() => {
      const once = () => { __K.spawnLog.length = 0; __K.setAuto(true); __K.startMission('1-2'); __K.P.inv = 999; __K.sim(30); __K.setAuto(false); return JSON.stringify(__K.spawnLog); };
      return [once(), once()];
    });
    assert.ok(r[0].length > 100); assert.equal(r[0], r[1]);
  });
  await t.test('busAtStop 1-2: a bus signals into the kerb lane, stands at its stop, then signals out', async () => {
    const r = await p.evaluate(() => {
      __K.setAuto(true); __K.startMission('1-2'); __K.P.inv = 999; const seen = { wait: null, blink: false, out: false };
      for (let i = 0; i < 60 * 30; i++) {
        __K.sim(1 / 60); const s = __K.MFX.pieces.find(q => q.k === 'stop' && q.o);
        if (!s) continue; const g = s.o.g;
        if (g.userData.blink.some(b => b.visible)) seen.blink = true;
        if (s.s.phase === 'wait' && !seen.wait) seen.wait = { x: g.position.x, v: s.o.v, D: s.s.D, stopD: s.stopD };
        if (s.s.phase === 'out' && seen.wait) { seen.out = true; break; }
      }
      __K.setAuto(false); return seen;
    });
    assert.ok(r.wait, JSON.stringify(r)); assert.ok(Math.abs(r.wait.x - 3) < .1 && r.wait.v === 0 && Math.abs(r.wait.D - r.wait.stopD) < 2, JSON.stringify(r.wait));
    assert.ok(r.blink && r.out, JSON.stringify(r));
  });
  await t.test('trickInHoop 1-3: the ramp, an air jump at the top, through the golden-cup ring over the bus: 2 s off', async () => {
    const r = await p.evaluate(() => {
      __K.startMission('1-3'); __K.P.inv = 999; const ramp = __K.MFX.pieces.find(q => q.k === 'ramp'), hoop = __K.MFX.pieces.find(q => q.k === 'hoop');
      __K.set({ dist: ramp.D - 60 }); __K.P.inv = 999;
      for (let i = 0; i < 600 && !__K.P.air; i++) { __K.P.x = ramp.ramp.position.x; __K.P.vx = 0; __K.sim(1 / 60); }
      for (let i = 0; i < 240 && !hoop.got; i++) { if (__K.P.vy < .5 && __K.P.jumps === 1) { __K.P.vy = 6.8; __K.P.jumps = 2; } __K.sim(1 / 60); }
      return { got: hoop.got, tricks: __K.run.tricks, cups: __K.run.cups, bonus: __K.run.bonus, falls: __K.run.falls };
    });
    assert.deepEqual(r, { got: true, tricks: 1, cups: 1, bonus: 2, falls: 0 });
  });
  await t.test('allCupsBadge 1-4: five golden cups take 5 s off, finish it and earn the badge shown on the list', async () => {
    const r = await p.evaluate(() => {
      __K.startMission('1-4'); __K.P.inv = 999;
      for (let i = 0; i < 60 * 150 && __K.run.state === 'run'; i++) {
        const c = __K.MFX.pieces.find(q => q.k === 'cup' && !q.got); if (c && c.cup.position.z > -30) { __K.P.x = c.x; __K.P.vx = 0; } __K.P.inv = 999;
        __K.sim(1 / 60);
      }
      return { res: __K.run.res, has: __K.BD.has('1-4') };
    });
    assert.equal(r.res.cups, 5); assert.equal(r.res.badge, true); assert.equal(r.has, true); assert.ok(!r.res.failed);
    await p.waitForSelector('#result', { state: 'visible', timeout: 60000 });
    assert.match(await p.textContent('#rGrades'), /5\/5/);
    await p.keyboard.press('Escape'); await p.waitForSelector('#missions', { state: 'visible' });
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('#mList .mrow')].filter(b => b.querySelector('.badge')).map(b => b.querySelector('.id').textContent).join()), '1-4');
    await p.click('#mBack');
  });
  await t.test('rushFails 1-5: idle, four customers missed in a row end the run before its clock does; with the clock at 0 it is a failure with no medal, the result says so, and retry rides again', async () => {
    const idle = await p.evaluate(() => {
      __K.setAuto(false); __K.startMission('1-5');
      for (let i = 0; i < 60 * 40 && __K.run.state === 'run'; i++) { __K.P.x = -3.5; __K.P.inv = 999; __K.sim(1 / 60); }
      return { res: __K.run.res, clock: __K.run.clock };
    });
    assert.equal(idle.res.failed, 'served'); assert.equal(idle.res.medal, null); assert.equal(idle.res.grades.MISS, 4); assert.ok(idle.clock > 0, 'clock ' + idle.clock);
    const r = await p.evaluate(() => {
      __K.setAuto(false); __K.startMission('1-5'); __K.P.inv = 999;
      for (let i = 0; i < 60 * 40 && __K.run.state === 'run'; i++) { __K.run.missed = 0; __K.P.x = -3.5; __K.P.inv = 999; __K.sim(1 / 60); }   // the customers here wait for ever: only the clock can end it
      return { res: __K.run.res, t: __K.run.t, clock: __K.run.clock };
    });
    assert.equal(r.res.failed, 'clock'); assert.equal(r.res.medal, null); assert.equal(r.clock, 0);
    assert.ok(r.t > 35 && r.t < 37.5, 't ' + r.t);   // 36 s, and no hand-off earned more
    await p.waitForSelector('#result', { state: 'visible', timeout: 60000 });
    assert.match(await p.textContent('#rTitle'), /시간 초과/);
    assert.equal(await p.evaluate(() => document.getElementById('result').classList.contains('fail')), true);
    const s0 = await p.evaluate(() => __K.starts); await p.click('#rAgain');
    assert.deepEqual(await p.evaluate(() => [__K.st.mode, __K.run.state, __K.run.def.id, Math.round(__K.run.clock)]), ['play', 'run', '1-5', 36]);
    assert.equal(await p.evaluate(() => __K.starts) - s0, 1);
    assert.equal(await p.evaluate(() => document.getElementById('mClock').hidden), false);
  });
  await t.test('movingRing boss: the ring goes along with the shuttle and is judged where it is now', async () => {
    const r = await p.evaluate(() => {
      __K.setAuto(true); __K.startMission('boss'); __K.P.inv = 999; let first = null;
      for (let i = 0; i < 60 * 80 && !first; i++) { __K.sim(1 / 60); const h = __K.hand; if (h && h.ring.position.z > -200) first = { D: h.D, x: h.x, h }; }
      __K.setAuto(false);
      for (let i = 0; i < 60 * 20 && !first.h.judged; i++) { __K.P.x = __K.hand.x; __K.P.vx = 0; __K.P.inv = 999; __K.sim(1 / 60); }   // held on the ring, he cannot steer round the cars: what is asked here is the ring, not his luck with them
      const h = first.h, sh = __K.MFX.pieces.find(q => q.k === 'shuttle');
      return { moved: h.D - first.D, x0: first.x, x1: h.x, g: { ...__K.run.grades }, busX: sh.o && sh.o.g.position.x, ringX: h.ring.position.x };
    });
    assert.ok(r.moved > 10, 'the ring moved on with the bus: ' + r.moved);
    assert.equal(r.g.PERFECT, 1, JSON.stringify(r));
    assert.ok(Math.abs(r.ringX - r.x1) < 1e-6 && r.busX - r.x1 > 2, JSON.stringify(r));
    assert.ok(Math.abs(r.x1 - r.x0) > 2, 'judged where the ring is now, after the shuttle moved over a lane: ' + JSON.stringify(r));
  });
  await t.test('locks: without dev mode only the first mission is open on a fresh device; the boss follows 1-6', async () => {
    const r = await p.evaluate(() => {
      __K.setDevOpen(false); __K.renderList();
      const rows = [...document.querySelectorAll('#mList .mrow')].map(b => [b.querySelector('.id').textContent, b.getAttribute('aria-disabled') === 'true']);
      __K.setDevOpen(true); return rows;
    });
    const done = new Set(r.filter(([, d]) => !d).map(([id]) => id));
    assert.ok(done.has('1-1'));
    assert.equal(r.length, 7); assert.equal(r[6][0], '보스');
    // every open row but the first follows a done one: the rides above recorded 1-2, 1-3, 1-4, 1-6 and the boss but no 1-1
    assert.deepEqual(r.map(([, d]) => d), [false, true, false, false, false, false, false]);
  });
  assert.deepEqual(errors, []);
}));
test('nobodyInAWall: those who walk the square and the cafe street stay off walls, seats, tables, posts, water and the riders\' way, however long they walk', () => withGame(async (p, errs) => {
  const r = await p.evaluate(() => { const K = __K, E = K.CROWDENV, out = {}; for (const d of [-780, -600, -400, 1880, 2040]) { K.start(d); K.airDone(); K.settle(); K.sim(.2); const D = K.st.dist; let bad = [], n = 0; K.CROWD.clear(); for (let i = 0; i <= 900; i++) { K.CROWD.tick(D, i / 20, 1 / 20, E); if (i % 300) continue; for (const o of K.CROWD.all()) { n++; if (!E.clear(o.x, o.d, .3)) bad.push([+o.x.toFixed(1), +o.d.toFixed(1)]); } } out[d] = { n, bad }; } return out; });
  for (const d in r) { assert.deepEqual(r[d].bad, [], 'at ' + d); assert.ok(r[d].n > (d === '-400' ? 0 : 60), d + ': ' + r[d].n); } assert.deepEqual(errs, []);
}));
