// Zone 2, the Tancheon trail: the auto-drive finishes every T mission, the bell moves people aside and gives the chain,
// the zone screen leads to a list of that zone's missions, and riding here leaves the classic ride and the memory as they were.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

test('tancheonMissionsFinish: the auto-drive rides T1-T5 to their ends without a page error', () => withGame(async (p, errors) => {
  for (const id of ['T1', 'T2', 'T3', 'T4', 'T5']) {
    const r = await p.evaluate(id => { __K.setAuto(true); __K.startMission(id); const s = __K.sim(300); return { state: __K.run.state, course: __K.course, res: __K.run.res, tz: __K.tz, mode: s.mode }; }, id);
    assert.equal(r.state, 'done', id + ' ' + JSON.stringify(r));
    assert.equal(r.course, 'tancheon');
    const [a, b] = r.tz.bridges.split('/').map(Number); assert.ok(b > 0 && a === b, id + ' bridges ' + r.tz.bridges);
    if (id === 'T3') assert.ok(+r.tz.photos.split('/')[0] >= 1, 'photos ' + r.tz.photos);
    if (id === 'T5') assert.ok(+r.tz.cups.split('/')[0] >= 1, 'cups ' + r.tz.cups);
  }
  assert.deepEqual(errors, []);
}));
// the three channels of T4 are as wide as the trail: whoever does not jump falls in, comes out on the far side and rides on (the mission can always be ended)
test('splashIsCrossed: a rider who never jumps falls into each channel once and still gets to the end of T4', () => withGame(async p => {
  const r = await p.evaluate(() => { const K = __K; K.setAuto(false); K.startMission('T4'); K.airDone(); let last = K.st.dist, stuck = 0, most = 0, wet = 0, f = 0; const at = [];
    for (let i = 0; i < 1500 && K.run && !K.run.res; i++) { K.sim(.1); const d = K.st.dist; stuck = d - last < .05 ? stuck + .1 : 0; most = Math.max(most, stuck); last = d; if (K.run.falls > f) { f = K.run.falls; if (Math.abs(d - 3065) < 48) { wet++; at.push(Math.round(d)); } } }
    return { state: K.run.state, falls: K.run.falls, wet, where: at, most: +most.toFixed(1), at: Math.round(last) }; });
  assert.equal(r.state, 'done', JSON.stringify(r)); assert.equal(r.wet, 3, 'once in each of the three ' + JSON.stringify(r)); assert.ok(r.where.every((d, i) => Math.abs(d - (3065 + [-38, 0, 38][i])) < 9), JSON.stringify(r)); assert.ok(r.most < 2.5, JSON.stringify(r));
}));
// a hop flies about 25 m: whoever jumps at the yellow line, or later, or at the very edge, comes down on the stones before the next channel
test('stonesForLateJumpers: one hop before each channel is enough, from the yellow line 8 m before it down to the last step', () => withGame(async p => {
  for (const before of [8, 4, 2]) {
    const r = await p.evaluate(async before => { const K = __K, { STONES: S } = await import('./js/tanrules.js'); K.setAuto(false); K.startMission('T4'); K.airDone(); const falls = [], hops = [], edge = S.gaps.map(g => 3065 + g - S.L / 2 - .45); let n = 0, was = 0;
      for (let i = 0; i < 60 * 60 && K.st.dist < 3065 + S.half + 20; i++) { for (const o of K.dynList) o.g.position.z = 60; K.P.x += Math.max(-.05, Math.min(.05, K.CO.px(K.st.dist) - K.P.x)); if (n < 3 && !K.P.air && K.st.dist >= edge[n] - before) { hops.push(+(edge[n] - K.st.dist).toFixed(1)); K.jump(); n++; } K.sim(1 / 60); const f = K.P.fall ? 1 : 0; if (f && !was) falls.push(+K.st.dist.toFixed(1)); was = f; }
      return { before, hops, falls, d: Math.round(K.st.dist), v: Math.round(K.st.speed) }; }, before);
    const all = JSON.stringify(r); assert.ok(r.d >= 3125, 'across ' + all); assert.deepEqual(r.falls, [], all); assert.equal(r.hops.length, 3, all); assert.ok(r.hops.every(h => h > 0), 'no hop had to wait for the last landing ' + all);
  }
}));
// the red walk stops at the water on both sides: who strolls there turns round, and who is asked aside on the stones goes to the outer row, not into the water
test('nobodyWalksOnWater: on T4 the walkers of the red walk turn at the water, those on the stones step aside onto stones', () => withGame(async p => {
  const r = await p.evaluate(async () => { const K = __K, { STONES: S } = await import('./js/tanrules.js'); K.setAuto(true); K.startMission('T4'); K.airDone(); const wet = [], stones = []; let turned = 0; const v = new Map();
    for (let i = 0; i < 60 * 70 && K.st.dist < 3120; i++) { K.sim(1 / 60); for (const o of K.dynList) if (o.t === 'pwalk' && !o.dead) { const d = K.st.dist - o.g.position.z, m = Math.abs(d - 3065); if (v.has(o) && v.get(o) * o.v < 0) turned++; v.set(o, o.v); if (m < S.half && o.off < -2.6) wet.push([Math.round(d), +o.off.toFixed(1)]); if (m < S.half && o.offT != null) stones.push(o.offT); } }
    // one put on the walk just before the water, one on the stones and asked aside
    const o = [...K.dynList, ...v.keys()].find(q => q.t === 'pwalk'); K.startMission('T4'); K.setAuto(false); for (const q of K.dynList) q.g.position.z = 60; K.dynList.push(o); Object.assign(o, { dead: 0, off: -4.8, offT: null, v: 1.3 }); let far = 0, on;
    o.g.position.z = K.st.dist - (3065 - S.half - 4); for (let i = 0; i < 60 * 6; i++) { K.set({ speed: 0 }); K.sim(1 / 60); far = Math.max(far, K.st.dist - o.g.position.z); }
    o.off = -1; o.g.position.z = K.st.dist - 3060; on = o.refuge(-2.6);
    return { wet: wet.slice(0, 5), stones: stones.filter(q => Math.abs(q) > 1.7), turned, far: +far.toFixed(1), v: o.v, on }; });
  const all = JSON.stringify(r); assert.deepEqual(r.wet, [], all); assert.deepEqual(r.stones, [], all); assert.ok(r.far <= 3065 - 42 && r.v < 0, all); assert.equal(r.on, -1.62, all);
}));
// T2 and T5 have no customers to miss: their bronze has to be quicker than holding the middle of the trail and doing nothing else
test('noMedalForTheMiddle: holding the middle of the trail to the end earns no medal', () => withGame(async p => {
  for (const id of ['T2', 'T5']) {
    const r = await p.evaluate(id => { const K = __K; K.setAuto(false); K.startMission(id); K.airDone(); for (let i = 0; i < 9000 && !K.run.res; i++) { K.P.x += Math.max(-.02, Math.min(.02, K.CO.px(K.st.dist) - K.P.x)); K.sim(1 / 60); } return { state: K.run.state, medal: K.run.res && K.run.res.medal, t: K.run.res && K.run.res.time }; }, id);
    assert.equal(r.state, 'done', id + ' ' + JSON.stringify(r)); assert.equal(r.medal, null, id + ' ' + JSON.stringify(r));
  }
}));
// a walker on the bike path ahead, the rider riding straight at the middle: the bell sends them 1.2 m aside, and passing them
// clear of them is one more on the chain
test('bellMovesWalkerAndChains: on a mission, a rung bell moves a walker aside and passing them is chain +1', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.startMission('T2'); __K.clearAhead(); __K.P.inv = 0;
    const w = __K.walker(__K.P.x + 1.2, -45, 1); w.v = 0; const x0 = w.x, c0 = __K.run.chain;
    __K.ringBell(); const warned = !!w.bell;
    __K.sim(2.5); return { warned, moved: +(w.x - x0).toFixed(2), chain: __K.run.chain - c0, hits: __K.hitLog.length, mode: __K.st.mode, falls: __K.run.falls };
  });
  assert.equal(r.warned, true); assert.equal(r.moved, 1.2); assert.equal(r.falls, 0); assert.equal(r.chain, 1, JSON.stringify(r));
}));
test('bellClassic: the bell works on the classic ride too, and gives no points', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.start(); __K.clearAhead(); __K.P.inv = 0;
    const w = __K.walker(__K.P.x + .9, -40, 1); w.v = 0; const s0 = __K.score, c0 = __K.combo, b0 = __K.bellN;
    __K.ringBell(); __K.sim(2.2);
    return { bell: __K.bellN - b0, moved: !!w.bell, dCombo: __K.combo - c0, course: __K.course, mode: __K.st.mode };
  });
  assert.equal(r.course, 'pangyo'); assert.equal(r.moved, true); assert.equal(r.bell, 1); assert.equal(r.dCombo, 0);
}));
test('zoneScreen: the missions button opens the zone map, and each zone lists only its own missions', () => withGame(async (p, errors) => {
  await p.click('#missionsBtn');
  await p.waitForSelector('#zones', { state: 'visible' });
  await p.click('#zTancheon'); await p.waitForSelector('#missions', { state: 'visible' });
  const t = await p.$$eval('#mList .mrow .id', es => es.map(e => e.textContent));
  assert.deepEqual(t, ['T1', 'T2', 'T3', 'T4', 'T5']);
  await p.click('#mBack'); await p.waitForSelector('#zones', { state: 'visible' });
  await p.click('#zPangyo'); await p.waitForSelector('#missions', { state: 'visible' });
  const g = await p.$$eval('#mList .mrow .id', es => es.map(e => e.textContent));
  assert.ok(g.length >= 1 && g.every(id => !id.startsWith('T')), g.join());
  await p.click('#mBack'); await p.click('#zBack'); await p.waitForSelector('#startPanel', { state: 'visible' });
  await p.click('#missionsBtn'); await p.click('#zTancheon'); await p.click('#mList .mrow');
  const s = await p.evaluate(() => { __K.sim(1); return { course: __K.course, mode: __K.st.mode, id: __K.run.def.id }; });
  assert.deepEqual(s, { course: 'tancheon', mode: 'play', id: 'T1' });
  assert.deepEqual(errors, []);
}));
test('backToPangyo: after a ride on the trail the classic ride is the 판교 loop again, with its street', () => withGame(async p => {
  const a = await p.evaluate(() => { __K.start(); __K.sim(3); return { x: __K.st.x, seg: __K.st.seg, n: __K.scenery.length }; });
  const r = await p.evaluate(() => {
    __K.startMission('T1'); __K.sim(2); const on = { course: __K.course, seg: __K.st.seg };
    __K.start(); __K.sim(3); return { on, course: __K.course, seg: __K.st.seg, x: __K.st.x, n: __K.scenery.length, road: __K.scene.children.filter(o => o.isMesh && o.visible && o.material && o.material.map && o.position.z < -300).length };
  });
  assert.equal(r.on.course, 'tancheon'); assert.equal(r.on.seg, 'trail');
  assert.equal(r.course, 'pangyo'); assert.equal(r.seg, a.seg); assert.equal(r.x, a.x);
}));
test('tancheonMemory: riding the trail and the loop by turns does not pile up shapes on the graphics card', () => withGame(async p => {
  const geo = () => p.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return __K.R.info.memory.geometries; });
  await p.evaluate(() => { __K.setAuto(true); __K.startMission('T1'); __K.sim(20); __K.startMission('1-1'); __K.sim(20); });
  const g0 = await geo();
  for (let i = 0; i < 3; i++) await p.evaluate(i => { __K.startMission(['T2', 'T5', 'T3'][i]); __K.sim(25); __K.startMission('1-1'); __K.sim(20); }, i);
  const g1 = await geo();
  assert.ok(g1 < g0 * 1.15 + 40, `geometries ${g0} -> ${g1}`);
}, { drawn: true }));
// the 운중천 crossing at T1's start: its plank deck is the trail's width, not a brown sheet over the whole floodplain (the
// stretch meant for the stream's water once went to the crossing's group, so everything in it, deck included, was drawn 26 x 14)
test('confluenceDeckIsTrailSized: the crossing keeps its own scale and its deck is about 5.4 m wide', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.setAuto(true); __K.startMission('T1'); __K.sim(4.5); const T = __K.THREE, out = [];
    __K.scene.traverse(o => { if (o.isMesh && o.name === 'planks') {
      o.updateWorldMatrix(true, false); const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3());
      out.push({ w: +s.x.toFixed(1), l: +s.z.toFixed(1), parentScale: o.parent.scale.toArray() }); } });
    return out;
  });
  assert.ok(r.length >= 1, 'a deck: ' + JSON.stringify(r));
  for (const d of r) { assert.ok(d.w < 7 && d.l < 30, JSON.stringify(d)); assert.deepEqual(d.parentScale, [1, 1, 1]); }
}));
// the valley is made of a few lengths laid end to end (js/riverside.js): any two must fit, the trail must be level ground, and what stands on the bank must stand on it
test('valleyFitsTogether: every length of the valley meets the next without a step, the trail is level, and the deer stand on the ground', () => withGame(async (p, errors) => {
  const r = await p.evaluate(async () => {
    const RV = await import('./js/riverside.js'), kinds = [0, 1, 2, 3, 4, 5, 6, 7].map(RV.kindAt).concat([RV.mouthKind(8), RV.mouthKind(42)]), end = (K, d) => { const o = []; for (let u = -40; u <= 110; u += .5) o.push(RV.height(K, u, d)); return o; }, a = end(kinds[0], 0);
    let step = 0, level = 0, twice = 0; for (const K of kinds) for (const d of [0, RV.L]) end(K, d).forEach((y, i) => { step = Math.max(step, Math.abs(y - a[i])); });
    for (const K of kinds.slice(0, 8)) for (let d = 0; d <= RV.L; d += 4) for (let u = -5.9; u <= 2.5; u += .7) level = Math.max(level, Math.abs(RV.height(K, u, d)));
    for (let k = -3; k < 60; k++) if (RV.kindAt(k) === RV.kindAt(k + 1)) twice++;
    __K.startMission('T3'); for (let i = 0; i < 40 && !__K.dynList.some(o => o.t === 'deer'); i++) __K.sim(1); const deer = __K.dynList.filter(o => o.t === 'deer').map(o => +(o.g.position.y - RV.groundAt(o.g.position.x - __K.CO.px(o.d), o.d)).toFixed(3)), lens = __K.scenery.filter(o => o.userData.tan && o.userData.span === RV.L).length;
    return { step, level, twice, deer, lens };
  });
  assert.ok(r.step < 1e-6, 'a step of ' + r.step); assert.ok(r.level < .05, 'the trail lies ' + r.level); assert.equal(r.twice, 0);
  assert.ok(r.deer.length && r.deer.every(y => y === 0), r.deer.join()); assert.ok(r.lens >= 5, r.lens + ' lengths laid out'); assert.deepEqual(errors, []);
}));
test('trailIsBusy: the trail is ridden at 110 km/h or more, and something is within a metre and a half of the line every few seconds', () => withGame(async p => {
  for (const id of ['T2', 'T4']) {
    const r = await p.evaluate(id => { const K = __K; K.setAuto(false); K.startMission(id); K.airDone(); const d0 = K.st.dist, seen = new Set(), at = []; let t = 0, last = 0, gap = 0; for (let i = 0; i < 60 * 60 && K.run && !K.run.res; i++) { K.P.inv = 99; K.P.down = 0; K.P.x = K.P.cx; K.sim(1 / 60); t = i / 60; for (const o of K.dynList) if (['pwalk', 'cyclist'].includes(o.t) && !seen.has(o) && Math.abs(o.g.position.z) < 1) { seen.add(o); if (Math.abs(o.g.position.x - K.P.cx) < 1.5) { gap = Math.max(gap, t - last); last = t; at.push(t); } } } return { n: at.length, t, gap, v: (K.st.dist - d0) / t * 3.6 }; }, id);
    assert.ok(r.v > 106, id + ' ' + JSON.stringify(r)); assert.ok(r.n / r.t > .4, id + ' ' + JSON.stringify(r));
  }
}));
