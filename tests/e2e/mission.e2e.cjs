// A mission ride: mission 1-1 from its start to its end, the same traffic for the same seed, no battery,
// a fall puts the rider back 60 m and adds 3 s, a retry is quick, and the classic ride is as it was.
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
// a fall happens where the rider is: no jump 60 m back, no snap to the middle of the path. The rider slows hard, is knocked a
// little aside, and rides on through what was hit (a moment of invulnerability); still +3 s
test('fallInPlace: a crash on a mission stops the rider where they are, off-centre stays off-centre', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.startMission('1-1'); __K.P.inv = 999; __K.sim(5); __K.P.inv = 0;
    const c = __K.P.cx, x0 = c + 1.2; __K.P.x = __K.P.cx = x0; const d = __K.st.dist, v = __K.st.speed; __K.crash('ped');
    return { mode: __K.st.mode, falls: __K.run.falls, dd: __K.st.dist - d, pen: __K.run.penalty, x: __K.P.x, x0, c, v0: v, v: __K.st.speed, inv: __K.P.inv, down: __K.P.down };
  });
  assert.equal(r.mode, 'play'); assert.equal(r.falls, 1); assert.equal(r.pen, 3);
  assert.ok(Math.abs(r.dd) < 1, 'stays where it fell ' + JSON.stringify(r));
  assert.ok(Math.abs(r.x - r.x0) < 1 && Math.abs(r.x - r.c) > .5, 'not put back in the middle ' + JSON.stringify(r));
  assert.equal(r.v, 0, 'stopped ' + JSON.stringify(r)); assert.ok(r.down > .5, 'a moment to get up ' + JSON.stringify(r));
}));
test('fallBlocks: hitting a cone on a mission stops the rider in front of it; riding straight on never gets past it', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.setAuto(false); __K.startMission('1-1'); __K.P.inv = 999; __K.sim(5); __K.P.inv = 0;
    const g = __K.ACT.cone(); g.position.set(__K.P.x, __K.P.gy, -8); __K.scene.add(g); __K.dynList.push({ g, t: 'cone', v: 0, x: __K.P.x });
    let passed = false, z0 = -8, x0 = __K.P.x, back = 0, jumped = 0, vAfter = null, f0 = __K.run.falls;
    for (let i = 0; i < 240; i++) { __K.sim(1 / 60); if (z0 <= .5 && g.position.z > .5 && Math.abs(__K.P.x - g.position.x) < .55) passed = true; z0 = g.position.z;   // beside it is fine: a bend carries a rider who steers nowhere aside
      if (vAfter == null && __K.run.falls > f0) { vAfter = __K.st.speed; back = g.position.z; jumped = Math.abs(__K.P.x - x0); } x0 = __K.P.x; }
    return { passed, vAfter, back, jumped, falls: __K.run.falls - f0, z: g.position.z };
  });
  assert.ok(r.falls >= 1, 'it hit the cone ' + JSON.stringify(r));
  assert.ok(r.vAfter < .5, 'stopped at the fall ' + JSON.stringify(r));
  assert.ok(r.back < -1, 'thrown back clear of it ' + JSON.stringify(r)); assert.ok(r.jumped < .3, 'gets up where they fell, not in the middle of the way ' + JSON.stringify(r));
  assert.equal(r.passed, false, 'never rode through it ' + JSON.stringify(r));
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
