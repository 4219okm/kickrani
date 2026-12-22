// A mission ride: mission 1-1 from its start to its end, the same traffic for the same seed, no battery,
// a fall throws the rider off where they are and adds 3 s, a retry is quick, and the classic ride is as it was.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

test('missionRunsToEnd: the auto-drive rides mission 1-1 to its end, with all three hand-offs graded', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.setAuto(true); __K.startMission('1-1'); __K.sim(150);
    const g = __K.run.grades; return { state: __K.run.state, n: g.PERFECT + g.GOOD + g.SLOPPY + g.MISS, g, dist: __K.st.dist };
  });
  assert.equal(r.state, 'done', JSON.stringify(r));
  assert.ok(r.n >= 3, JSON.stringify(r.g));
}));
test('missionDeterministic: the same mission twice sets out the same traffic in its first minute', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const once = () => { __K.spawnLog.length = 0; __K.startMission('1-1'); __K.P.inv = 999; __K.sim(60); return JSON.stringify(__K.spawnLog); };
    return [once(), once()];
  });
  assert.ok(r[0].length > 100);
  assert.equal(r[0], r[1]);
}));
test('noBatteryDrainInMission: the battery stays full on a mission', () => withGame(async p => {
  const b = await p.evaluate(() => { __K.startMission('1-1'); __K.P.inv = 999; __K.sim(120); return __K.batt; });
  assert.equal(b, 100);
}));
// a fall happens where the rider is: no jump 60 m back, no snap to the middle of the path, and no stop from one picture to the next.
// The rider is thrown on 5 to 8 m, gets up there and rides on within 1.7 s, with two seconds in which nothing hurts; still +3 s
test('fallInPlace: a crash on a mission throws the rider on, off-centre stays off-centre, and they are off again within 1.7 s', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.setAuto(false); __K.startMission('1-1'); __K.P.inv = 999; __K.sim(5); __K.P.inv = 0; const clear = () => { for (const o of __K.dynList) o.g.position.z = 60; }; clear();
    const c = __K.P.cx, x0 = c + 1.2; __K.P.x = __K.P.cx = x0; const d = __K.st.dist, v0 = __K.st.speed; __K.crash('ped'); let worst = 0, was = v0, t = 0, slid = null;
    while (__K.P.down > 0 && t < 5) { clear(); __K.sim(1 / 60); t += 1 / 60; worst = Math.max(worst, was - __K.st.speed); was = __K.st.speed; if (slid === null && __K.st.speed === 0) slid = t; }
    return { mode: __K.st.mode, falls: __K.run.falls, dd: __K.st.dist - d, pen: __K.run.penalty, x: __K.P.x - __K.P.cx, v0, worst, slid, t, v: __K.st.speed, inv: __K.P.inv };
  });
  assert.equal(r.mode, 'play'); assert.equal(r.falls, 1); assert.equal(r.pen, 3); const all = JSON.stringify(r);
  assert.ok(r.dd > 4 && r.dd < 9, 'thrown on ' + all); assert.ok(Math.abs(r.x - 1.2) < 1 && Math.abs(r.x) > .5, 'not put back in the middle ' + all);
  assert.ok(r.worst < r.v0 * .15 && r.slid > .3 && r.slid < .6, 'braked over about .45 s ' + all); assert.ok(r.t > .9 && r.t < 1.6, 'up again ' + all); assert.ok(r.v > 5, 'rolling ' + all); assert.ok(r.inv > 1.8 && r.inv < 2.2, all);
}));
test('fallBlocks: what is hit on a mission is never ridden through: a fence throws the rider back, a cone goes flying', () => withGame(async p => {
  const run = t => p.evaluate(t => {
    __K.setAuto(false); __K.startMission('1-1'); __K.P.inv = 999; __K.sim(5); __K.P.inv = 0; for (const o of __K.dynList) o.g.position.z = 60;
    const g = t === 'cone' ? __K.ACT.cone() : __K.ACT.barrierFence(), hx = t === 'cone' ? .25 : 2.85; g.position.set(__K.P.x + (t === 'cone' ? 0 : .6), __K.P.gy, -8); __K.scene.add(g); const o = { g, t, v: 0, x: g.position.x }; __K.dynList.push(o);
    let passed = false, z0 = -8, x0 = __K.P.x, jumped = 0, f0 = __K.run.falls, falls = 0;
    for (let i = 0; i < 240; i++) { for (const q of __K.dynList) if (q !== o) q.g.position.z = 60; __K.sim(1 / 60); if (!o.dead && z0 <= .3 && g.position.z > .3 && Math.abs(__K.P.x - g.position.x) < hx + .2) passed = true; z0 = g.position.z;
      jumped = Math.max(jumped, Math.abs(__K.P.x - x0)); x0 = __K.P.x; if (__K.run.falls > f0) falls = __K.run.falls - f0; }
    return { t, passed, jumped, falls, flew: !!o.dead, z: g.position.z };
  }, t);
  for (const t of ['fence', 'cone']) { const r = await run(t), all = JSON.stringify(r);
    assert.equal(r.falls, 1, 'one fall, not one after another ' + all); assert.equal(r.passed, false, 'never rode through it ' + all); assert.equal(r.flew, t === 'cone', all);
    assert.ok(r.jumped < .3, 'moved aside in steps, never in one leap ' + all); assert.ok(r.z > 1, 'and on past it ' + all); }
}));
test('fallTwice: two falls add 6 s and keep the rider at or past the start', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.startMission('1-1'); const d0 = __K.run.def.d0; __K.set({ dist: d0 + 20 }); __K.crash('car'); __K.P.inv = 0; __K.crash('car');
    return { d: __K.st.dist, d0, pen: __K.run.penalty, falls: __K.run.falls };
  });
  assert.ok(r.d >= r.d0); assert.equal(r.pen, 6); assert.equal(r.falls, 2);
}));
test('retryUnderOneSecond: a retry has the rider riding again within a second', () => withGame(async p => {
  const ms = await p.evaluate(() => {
    __K.startMission('1-1'); __K.P.inv = 999; __K.sim(3);
    const t0 = performance.now(); __K.retryMission(); return __K.st.mode === 'play' ? performance.now() - t0 : 1e9;
  });
  assert.ok(ms < 1000, ms + ' ms');
}));
test('classicUnchanged: a crash on the classic ride still ends it', () => withGame(async p => {
  const r = await p.evaluate(() => { __K.start(); __K.crash('car'); return { mode: __K.st.mode, run: __K.run }; });
  assert.equal(r.mode, 'over'); assert.equal(r.run, null);
}));
test('classicFromButton: "ride again" on the result panel starts the classic ride from the start line', () => withGame(async (p, errors) => {
  await p.evaluate(() => { __K.start(); __K.crash('car'); });
  await p.waitForSelector('#again', { state: 'visible', timeout: 30000 }); await p.click('#again');
  const r = await p.evaluate(() => { __K.sim(2); return { d: __K.st.dist - __K.CO.START, mode: __K.st.mode }; });
  assert.ok(Number.isFinite(r.d) && r.d > 10 && r.d < 120, 'dist ' + r.d);
  assert.deepEqual(errors, []);
}));
// the best run is still kept (the save's ghost track), but no see-through rider rides along: players took it for a second rider
test('noGhostOnSecondRun: after one finished ride, the next ride shows no ghost and the best track is still saved', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.setAuto(true); __K.startMission('1-1'); __K.sim(150); const done = __K.run.state;
    __K.startMission('1-1'); __K.sim(2); const g = __K.ghost; let shown = false;
    __K.scene.traverse(o => { if (o.userData && o.userData.ghost && o.visible) shown = true; });
    return { done, vis: !!g && g.visible && !!g.parent, shown, saved: !!localStorage.getItem('kickrani-ghost-1-1') || Object.keys(localStorage).some(k => /ghost/i.test(k)) };
  });
  assert.equal(r.done, 'done');
  assert.equal(r.vis, false, JSON.stringify(r)); assert.equal(r.shown, false);
  assert.ok(r.saved, 'best track saved ' + JSON.stringify(r));
}));
test('restartFreesFarTowers: a new ride gives back the shapes of the last ride\'s distant towers', () => withGame(async p => {
  await p.evaluate(() => __K.startMission('T1')); await p.waitForTimeout(500);   // drawn at least once (the 판교 loop has none of its own: js/skycity.js stands there)
  const r = await p.evaluate(() => {
    const gs = __K.far.map(f => f.geometry); for (const g of gs) g.addEventListener('dispose', () => g._gone = 1);
    __K.startMission('1-1');
    return { n: gs.length, freed: gs.filter(g => g._gone).length };
  });
  assert.ok(r.n > 10); assert.equal(r.freed, r.n);
}));
