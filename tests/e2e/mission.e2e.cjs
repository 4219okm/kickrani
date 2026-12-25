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
    const c = __K.P.cx, x0 = c + 1.2; __K.P.x = x0; const d = __K.st.dist, v0 = __K.st.speed; __K.crash('ped'); let worst = 0, was = v0, t = 0, slid = null;
    while (__K.P.down > 0 && t < 5) { clear(); __K.sim(1 / 60); t += 1 / 60; worst = Math.max(worst, was - __K.st.speed); was = __K.st.speed; if (slid === null && __K.st.speed === 0) slid = t; }
    return { mode: __K.st.mode, falls: __K.run.falls, dd: __K.st.dist - d, pen: __K.run.penalty, x: __K.P.x - __K.P.cx, v0, worst, slid, t, v: __K.st.speed, inv: __K.P.inv };
  });
  assert.equal(r.mode, 'play'); assert.equal(r.falls, 1); assert.equal(r.pen, 3); const all = JSON.stringify(r);
  assert.ok(r.dd > 4 && r.dd < 9, 'thrown on ' + all); assert.ok(r.x > 1 && r.x < 2.6, 'not put back in the middle ' + all);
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
// rides mission id, the rings hit (hit(i): the i-th ring met, counted from 0) or missed by 3 m, untouchable; until the end of the run, at most sec seconds
const rideRings = (p, id, hit, sec = 160) => p.evaluate(([id, hit, sec]) => {
  const K = __K, h = new Function('i', 'return ' + hit); K.setAuto(false); K.startMission(id); let i = -1, last = null; const ends = [], run = K.run;
  for (let k = 0; k < sec * 60 && run.state !== 'done'; k++) { K.P.inv = 99; if (K.hand && K.hand !== last) { last = K.hand; i++; } if (K.hand && !K.hand.judged) K.P.x = h(i) ? K.hand.x : K.hand.x + (K.hand.x > K.P.cx ? -3 : 3); else if (id !== '1-1') K.P.x = K.P.cx + 1.6; K.sim(1 / 60); if (ends[ends.length - 1] !== run.end) ends.push(run.end); }
  return { res: run.res, ends, d: K.st.dist, d1: run.def.d1, grades: run.grades };
}, [id, hit, sec]);
test('missionScrape: a touch along a car\'s side on a mission costs one second and some speed, never a fall', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K; K.setAuto(false); K.startMission('1-1'); K.P.inv = 99; K.sim(5); K.P.inv = 0; for (const o of K.dynList) o.g.position.z = 60;
    const c = K.spawnTraffic(true, -14, 0), v0 = K.st.speed; let low = v0; for (let i = 0; i < 150; i++) { for (const o of K.dynList) if (o !== c) o.g.position.z = 60; if (!K.run.scrapes) K.P.x = c.g.position.x + c.g.userData.w / 2 + (c.g.position.z < -1 ? .9 : .12); K.sim(1 / 60); low = Math.min(low, K.st.speed); }
    return { scrapes: K.run.scrapes, falls: K.run.falls, pen: K.run.penalty, low: low / v0, batt: K.batt };
  });
  assert.deepEqual([r.scrapes, r.falls, r.pen, r.batt], [1, 0, 1, 100]); assert.ok(r.low < .9, JSON.stringify(r));
}));
test('missedWaitsFurtherOn: a customer missed right before the end waits behind it, the end moves on, and the run can still be won', () => withGame(async p => {
  const r = await rideRings(p, '1-1', 'i < 2 || i > 3'); assert.equal(r.grades.MISS, 2, JSON.stringify(r)); assert.ok(!r.res.failed, JSON.stringify(r)); assert.ok(r.ends.length === 2 && r.ends[1] > r.d1 + 200, JSON.stringify(r)); assert.ok(r.d >= r.ends[1]);
}));
test('lostSaysSo: customers missed again and again, or too few golden cups left ahead: the run ends there and says why', () => withGame(async p => {
  const a = await rideRings(p, '1-1', 'false'); assert.equal(a.res.failed, 'served', JSON.stringify(a)); assert.equal(a.grades.MISS, 4); const b = await rideRings(p, '1-4', 'true'); assert.equal(b.res.failed, 'cups', JSON.stringify(b)); assert.ok(b.d < b.d1 - 400, 'not at its end only: ' + b.d);
}));
test('ringsKeptClear: on a mission nothing stands or crosses right before a customer, nor just behind', () => withGame(async p => {
  const r = await p.evaluate(() => { const K = __K, bad = [], seen = new Set(), T = ['cone', 'fence', 'jersey', 'ped', 'ramp', 'gorani']; K.setAuto(false); let n = 0;
    for (const id of ['1-1', '1-5', '1-2']) { K.startMission(id); const run = K.run, hs = run.hs.slice(); for (let i = 0; i < 60 * 45 && run.state !== 'done'; i++) { K.P.inv = 99; if (K.hand && !K.hand.judged) K.P.x = K.hand.x; K.sim(1 / 60); if (i % 20) continue; for (const o of K.dynList) if (T.includes(o.t) && !o.mf && !(o.t === 'ped' && !o.jay) && !seen.has(o)) { seen.add(o); n++; const D = K.st.dist - o.g.position.z; if (hs.some(h => D > h - 29 && D < h + 13)) bad.push([id, o.t, Math.round(D)]); } } }
    return { bad, n }; });
  assert.ok(r.n > 20, 'something was set out: ' + r.n); assert.deepEqual(r.bad, []);
}));
test('flowOnMissions: the flow and the pushes speed a mission up as well, half as much as the free ride', () => withGame(async p => {
  const r = await p.evaluate(() => { const K = __K, top = (go, d) => { go(); K.setAuto(false); K.set({ dist: d }); let v = 0; for (let i = 0; i < 360; i++) { K.P.inv = 99; K.MV.flow = K._f; K.clearAhead(); K.sim(1 / 60); v = K.st.speed; } return v; };
    const m = f => { K._f = f; return top(() => K.startMission('1-1'), 2500); }, c = f => { K._f = f; return top(() => { K.start(2350); K.RIDE.off(); }, 2500); }; return { m: m(1) - m(0), c: c(1) - c(0) }; });
  assert.ok(r.m > 5 && r.m < 9, JSON.stringify(r)); assert.ok(r.c > 11, JSON.stringify(r));
}));
test('missionHud: the next customer\'s plate as on the free ride, the medal still in reach with its seconds, rewards in seconds, and the gap to the best run', () => withGame(async p => {
  // the line of words is moved on with the ride's own seconds, not the clock's: the mission's text stands there at once and makes room after its five seconds
  const b = await p.evaluate(() => { const K = __K; localStorage.setItem('x', 1); K.setAuto(false); K.startMission('1-1'); const text = [K.ML.now, ...K.ML.q].find(m => m && m.kind === 'news'), out = { text: text && text.t, from: -1, to: 0 }; K.settle(); K.run.was = [99, 99, 99];
    for (let i = 0; i < 60 * 40 && !(K.hand && K.hand.D - K.st.dist < 200 && i > 60 * 6); i++) { K.P.inv = 99; K.clearAhead(); K.sim(1 / 60); const n = K.ML.tick(1 / 60); if (n && n.t === out.text) { if (out.from < 0) out.from = i / 60; out.to = i / 60; } } return out; });
  assert.ok(b.text && b.from >= 0 && b.from < .1, 'the text is there from the first moment ' + JSON.stringify(b)); assert.ok(b.to > 2 && b.to < 5.2, 'and gone after five seconds ' + JSON.stringify(b));
  await p.waitForFunction(() => __K.hudText.some(t => /^\d+m$/.test(t)) && __K.hud.some(e => e.k === 'medal' && e.medal === 'gold'), null, { timeout: 20000 });   // a frame has to be drawn, however slow the machine
  const r = await p.evaluate(() => { const K = __K; for (let i = 0; i < 60 * 12 && !K.run.next; i++) { K.P.inv = 99; K.clearAhead(); if (K.hand) K.P.x = K.hand.x; K.sim(1 / 60); } return { pops: K.pops.map(q => q.t), gap: K.run.gap && K.run.gap.v }; });
  assert.ok(r.pops.includes('완벽 -0.5초'), JSON.stringify(r)); assert.ok(!r.pops.some(t => /\+\d/.test(t)), 'no points on a mission ' + r.pops); assert.ok(r.gap < 0); await p.waitForFunction(() => __K.hudText.some(t => /^최고보다 -\d/.test(t)), null, { timeout: 20000 });
}, { viewport: { width: 390, height: 780 } }));
test('mostServedIsFinished: with two of three customers a mission is finished without a medal, the page says how many, and the next one opens', () => withGame(async p => {
  const r = await rideRings(p, '1-1', 'i < 2'); assert.equal(r.res.failed, undefined, JSON.stringify(r)); assert.deepEqual(r.res.part, { what: 'served', got: 2, of: 3 }); assert.equal(r.res.medal, null);
  await p.waitForFunction(() => !document.getElementById('result').hidden, null, { timeout: 60000 });   // the first picture after so long a ride takes its time on a busy machine
  const q = await p.evaluate(() => ({ t: document.getElementById('rTitle').textContent, m: document.getElementById('rMedal').textContent, next: !document.getElementById('rNextMission').hidden, fail: document.getElementById('result').classList.contains('fail'), save: JSON.parse(localStorage.getItem('kickrani-save1')).m['1-1'] }));
  assert.equal(q.t, '배달 완료!'); assert.equal(q.m, '손님 2/3 · 모두 전달하면 메달'); assert.equal(q.next, true); assert.equal(q.fail, false); assert.deepEqual([q.save.best, q.save.medal, q.save.done], [null, null, 1]);
}));
test('fallClearsPraise: a fall takes the good words off the screen; only its own line is left', () => withGame(async p => {
  const r = await p.evaluate(() => { const K = __K; K.start(2400); K.airDone(); K.RIDE.off(); K.setAuto(false); K.sim(2); K.clearAhead(); K.popSide('초근접!', '#fff', 1); K.pop('완벽한 전달! +900', '#9dff3a'); K.P.inv = 0; K.hitBy('fence'); return { side: K.sideWord, pops: K.pops.map(q => q.t) }; });
  assert.equal(r.side, null); assert.equal(r.pops.length, 1, JSON.stringify(r)); assert.doesNotMatch(r.pops[0], /전달/);
}));
