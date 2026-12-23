// Zone 2, what stands and who walks beside the trail: the places that stand once fit into the valley, the boards name only public places,
// the people who are there to be seen keep off the lanes and take nothing from the dice of a mission, the bell sends walkers to the red walk.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

test('placesFitIn: every length of the valley, the special ones too, meets the next without a step, and its trail and red walk are level', () => withGame(async (p, errors) => {
  const r = await p.evaluate(async () => {
    const RV = await import('./js/riverside.js'), kind = k => k === RV.mouthK ? RV.mouthKind(8) : RV.kindOf(k), end = (K, d) => { const o = []; for (let u = -40; u <= 110; u += .5) o.push(RV.height(K, u, d)); return o; }, bad = [], names = new Set(); let level = 0;
    for (let k = -1; k < 54; k++) { const a = end(kind(k), RV.L), b = end(kind(k + 1), 0); let s = 0; a.forEach((y, i) => { s = Math.max(s, Math.abs(y - b[i])); }); if (s > 1e-6) bad.push([k, +s.toFixed(3)]);
      const K = kind(k); if (K.name) names.add(K.name); if (k !== RV.mouthK) for (let d = 0; d <= RV.L; d += 4) for (let u = -5.9; u <= 2.5; u += .7) level = Math.max(level, Math.abs(RV.height(K, u, d))); }
    return { bad, level, names: [...names] };
  });
  assert.deepEqual(r.bad, []); assert.ok(r.level < .05, 'the trail lies ' + r.level); for (const n of ['pool', 'golf1', 'golf2', 'golf3', 'clayA', 'clayD', 'court', 'square', 'crossing']) assert.ok(r.names.includes(n), n + ' of ' + r.names); assert.deepEqual(errors, []);
}));
test('boardsNamePublicPlaces: the boards every 300 m name the places ahead with the way still to go, and stand clear of the trail', () => withGame(async p => {
  const r = await p.evaluate(async () => { const S = await import('./js/tansigns.js'), K = await import('./js/tanmarks.js'); return { ways: S.DIRS.map(d => [d, S.ways(d)]), list: K.list(), u: [K.BOARD_U, K.POST_U, K.RING_U] }; });
  const ok = ['백현', '수내', '율동공원', '서현', '이매', '운중천', '판교', '야탑', '여수천', '성남'], metres = t => t.endsWith('km') ? parseFloat(t) * 1000 : parseFloat(t);
  for (const [d, l] of r.ways) { assert.ok(l.length >= 1, 'nothing to say at ' + d); for (const [a, n, m] of l) { assert.ok(ok.includes(n), n); assert.ok('↑↗↖'.includes(a)); assert.ok(metres(m) > 0, m); } }
  const of = w => r.list.filter(q => q[0] === w); assert.equal(of('km').length, 10); assert.ok(of('km').every(q => q[1] === q[2] && q[2] % 500 === 0)); assert.ok(of('dir').length >= 15 && of('ring').length >= 24);
  for (const q of r.list) assert.ok(Math.abs(q[1] - q[2]) <= 80, q.join()); for (const u of r.u) assert.ok(u < -6.2 || u > 3.05, 'in the way: ' + u);
}));
test('folkKeepOffTheLanes: those beside the trail stay on the red walk or beyond, are many in the evening and fewer in the morning, and draw no dice of the mission', () => withGame(async (p, errors) => {
  const r = await p.evaluate(async () => {
    const F = await import('./js/tanfolk.js'), { sim } = await import('./js/rng.js'), TC = await import('./js/tancheon.js'), W = TC.WATER, out = {};
    for (const id of ['T1', 'T2', 'T4', 'T5']) { __K.setAuto(true); __K.startMission(id); const seen = [], n = []; let dice = 0; const was = sim.rand; let d = __K.st.dist;
      sim.rand = () => { dice++; return was.call(sim); }; for (let i = 0; i < 60 * 30; i++) { d += .33; F.tick(d, i / 30, 1 / 30, []); if (i % 60 === 0) { const l = F.list(d); for (const [k, a, u] of l) seen.push([k, u]); n.push(l.filter(q => q[2] < -3 && q[2] > -6.2 && q[1] > 0 && q[1] < 90).length); } } sim.rand = was;
      out[id] = { dice, inWay: seen.filter(([k, u]) => u > -3.6 && u < 5).length, red: n.reduce((a, b) => a + b, 0) / n.length, seen: seen.length }; }
    return out;
  });
  for (const id in r) { assert.equal(r[id].dice, 0); assert.equal(r[id].inWay, 0, id + ' ' + JSON.stringify(r[id])); assert.ok(r[id].seen > 200, JSON.stringify(r[id])); }
  assert.ok(r.T1.red >= 7, 'on 90 m of red walk in the evening: ' + r.T1.red); assert.ok(r.T5.red < r.T1.red * .8, r.T5.red + ' in the morning'); assert.deepEqual(errors, []);
}));
test('bellToTheRedWalk: a walker at the left edge of the bike path goes over the grass to the red walk when the bell rings', () => withGame(async p => {
  const r = await p.evaluate(() => { __K.setAuto(true); __K.startMission('T1'); let w; for (let i = 0; i < 200 && !w; i++) { __K.sim(.25); w = __K.dynList.find(o => o.t === 'pwalk' && !o.dead); } for (const o of __K.dynList) if (o !== w) o.g.position.z = 60; __K.setAuto(false); w.g.position.z = -200; __K.sim(.7); __K.P.inv = 0;   // (the auto rider rings too, and a bell is quiet for .6 s after)
    w.dead = 0; w.bell = undefined; w.offT = null; w.off = -1.8; w.v = 0; w.g.position.z = -46; w.g.position.x = __K.CO.px(__K.st.dist + 46) - 1.8; __K.P.x = __K.CO.px(__K.st.dist) + .6; __K.set({ speed: 12 }); __K.ringBell(); const to = w.offT; __K.sim(2.8); return { to, off: +w.off.toFixed(2), warned: !!w.bell, z: Math.round(w.g.position.z) }; });
  assert.equal(r.warned, true); assert.equal(r.to, -4.2); assert.ok(r.off < -3.6, JSON.stringify(r));
}));
