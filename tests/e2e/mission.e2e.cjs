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
test('fallInPlace: a crash on a mission slows the rider where they are, off-centre stays off-centre', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.startMission('1-1'); __K.P.inv = 999; __K.sim(5); __K.P.inv = 0;
    const c = __K.P.cx, x0 = c + 1.2; __K.P.x = __K.P.cx = x0; const d = __K.st.dist, v = __K.st.speed; __K.crash('ped');
    return { mode: __K.st.mode, falls: __K.run.falls, dd: __K.st.dist - d, pen: __K.run.penalty, x: __K.P.x, x0, c, v0: v, v: __K.st.speed, inv: __K.P.inv };
  });
  assert.equal(r.mode, 'play'); assert.equal(r.falls, 1); assert.equal(r.pen, 3);
  assert.ok(Math.abs(r.dd) < 1, 'stays where it fell ' + JSON.stringify(r));
  assert.ok(Math.abs(r.x - r.x0) < 1 && Math.abs(r.x - r.c) > .5, 'not put back in the middle ' + JSON.stringify(r));
  assert.ok(r.v < r.v0 * .5, 'slowed ' + JSON.stringify(r)); assert.ok(r.inv > 1, 'a moment to ride through');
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
  await p.waitForSelector('#again', { state: 'visible', timeout: 5000 }); await p.click('#again');
  const r = await p.evaluate(() => { __K.sim(2); return { d: __K.st.dist, mode: __K.st.mode }; });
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
  await p.evaluate(() => __K.start()); await p.waitForTimeout(500);   // drawn at least once
  const r = await p.evaluate(() => {
    const gs = __K.far.map(f => f.geometry); for (const g of gs) g.addEventListener('dispose', () => g._gone = 1);
    __K.startMission('1-1');
    return { n: gs.length, freed: gs.filter(g => g._gone).length };
  });
  assert.ok(r.n > 10); assert.equal(r.freed, r.n);
}));
