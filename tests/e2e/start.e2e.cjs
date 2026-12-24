// The ride starts at 판교역 exit 1: the square, the pond park, the offices' pavement, then 판교역로 where the loop begins (js/course.js, js/plaza.js)
const test = require('node:test'), assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

test('titleAtExit1: the first screen stands on the station square with its towers and exit 1 around', () => withGame(async (p, errs) => {
  const r = await p.evaluate(() => { const K = __K; return { d: K.st.dist, seg: !!K.CO.segAt(K.st.dist).pl, y: K.P.gy, exit: K.scenery.some(o => o.userData.exit1), towers: K.scenery.filter(o => o.userData.tower).length, cars: K.dynList.filter(o => ['car', 'taxi', 'bus', 'oncoming'].includes(o.t)).length }; });
  assert.equal(r.d, -830); assert.ok(r.seg); assert.ok(Math.abs(r.y - .6) < .01, 'on the slab: ' + r.y); assert.ok(r.exit, 'exit 1'); assert.ok(r.towers >= 4, r.towers + ' towers'); assert.equal(r.cars, 0);
  const t = await p.evaluate(async () => { __K.start(); await new Promise(r => setTimeout(r, 400)); return __K.hudText.slice(); });
  assert.equal(t.filter((s, i) => /^[\d.]+k?m$/.test(s) && !/공원$/.test(t[i + 1] || '')).length, 1, 'one distance besides the map\'s own to the next stop, how far the battery reaches: ' + t.join('|')); assert.deepEqual(errs, []);
}));
test('squareStands: glass towers about the square, the white ring over it, the ribbon clear of the way', () => withGame(async (p, errs) => {
  const r = await p.evaluate(async () => { const K = __K, key = m => m && m.customProgramCacheKey ? String(m.customProgramCacheKey()) : '', keys = o => { const l = new Set(); o.traverse(c => c.isMesh && [c.material].flat().forEach(m => l.add(key(m)))); return [...l]; };
    const rb = K.scenery.find(o => o.userData.ribbon), tw = K.scenery.filter(o => o.userData.tower), { materials } = await import('/js/facade.js'), glass = new Set(materials().map(key));
    return { towers: tw.length, bare: tw.filter(o => !keys(o).some(k => k && glass.has(k))).length, ring: K.scenery.some(o => keys(o).includes('litwhite')), ribbon: rb && Math.abs(rb.position.x) - 2.4, exit: K.scenery.find(o => o.userData.exit1).children.length }; });
  assert.ok(r.towers >= 4, r.towers + ' towers'); assert.equal(r.bare, 0, 'towers without a front'); assert.ok(r.ring, 'the ring stands'); assert.ok(r.ribbon > 5, 'clear of the way: ' + r.ribbon); assert.ok(r.exit < 16, r.exit + ' meshes in the exit'); assert.deepEqual(errs, []);
}));
test('rideThrough: from exit 1 to the loop on its own: square, bridge, boardwalk, pavement, road; no car on the square', () => withGame(async (p, errs) => {
  const r = await p.evaluate(() => {
    const K = __K, CO = K.CO, out = [];
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      K.seed(seed); K.start(); K.setAuto(true); const zones = []; let cars = 0, hi = 0, low = 9;
      for (let i = 0; i < 900 && K.st.mode === 'play' && K.st.dist < 60; i++) {
        K.sim(1 / 15); const d = K.st.dist, z = K.st.zone; if (zones[zones.length - 1] !== z) zones.push(z);
        if (CO.inPlaza(d)) { hi = Math.max(hi, K.P.gy); }
        for (const o of K.dynList) if (['car', 'taxi', 'bus', 'oncoming'].includes(o.t) && Math.abs(o.g.position.x) < 20 && CO.inPlaza(d - o.g.position.z, -12)) cars++;
      }
      out.push({ seed, mode: K.st.mode, d: Math.round(K.st.dist), zones, cars, hi: +hi.toFixed(2), places: K.PL.list.filter(q => q.at + CO.START < 60).map(q => q.p.name) });
    }
    return out;
  });
  for (const o of r) {
    assert.equal(o.mode, 'play', JSON.stringify(o)); assert.ok(o.d >= 60, JSON.stringify(o)); assert.equal(o.cars, 0, JSON.stringify(o)); assert.ok(o.hi > 1.5, 'over the bridge');
    assert.deepEqual(o.zones, ['판교역 광장', '봇들저류지공원', '테크노밸리 사옥 앞', ...o.places.length ? o.places : ['판교역로']], JSON.stringify(o));   // then the ride's own places there (js/roomplan.js)
  }
  assert.deepEqual(errs, []);
}));
test('lapComesBack: at the end of a lap the road leads back to the square, the cars turn off before it', () => withGame(async (p, errs) => {
  for (const rooms of [false, true]) { const r = await p.evaluate(rooms => {   // the missions' street, and the free ride, which comes back up out of the station
    const K = __K, CO = K.CO; window.__god = 1; K.seed(11); if (rooms) { K.start(); K.set({ dist: 6308 + 60 }); } else K.start(6308 + 60); K.setAuto(true); let cars = 0, seen = 0;
    for (let i = 0; i < 700 && K.st.mode === 'play' && K.st.dist < CO.PLAZA.d0 + 60; i++) { K.sim(1 / 15); K.P.inv = 1;
      for (const o of K.dynList) if (['car', 'taxi', 'bus', 'oncoming'].includes(o.t)) { seen++; if (Math.abs(o.g.position.x) < 20 && CO.inPlaza(K.st.dist - o.g.position.z, -12)) cars++; } }
    return { rooms, on: CO.roomsOn(), cars, seen, zone: K.st.zone, d: K.st.dist, lapStart: CO.LOOP + CO.START };
  }, rooms);
  assert.equal(r.on, rooms); assert.equal(r.cars, 0, JSON.stringify(r)); if (!rooms) assert.ok(r.seen > 50, 'there was traffic'); assert.equal(r.zone, '판교역 광장', JSON.stringify(r)); }
  assert.deepEqual(errs, []);
}));
test('wheelEffects: a light behind the wheel while riding, sparks and a mark in a hard turn, longer and brighter on a boost, none on foot', () => withGame(async (p, errs) => {
  const r = await p.evaluate(async () => {
    const K = __K, wait = ms => new Promise(r => setTimeout(r, ms)), W = () => ({ ...K.wheels }), out = {};
    window.__god = 1; K.seed(3); K.start(0); K.clearAhead(); K.set({ speed: 30 }); await wait(1500); out.ride = W();
    K.set({ boost: 4 }); await wait(900); out.boost = W();
    K.set({ boost: 0 }); let mark = 0, sparks = 0;
    for (let i = 0; i < 6; i++) { K.keys.ArrowRight = i % 2 === 0; K.keys.ArrowLeft = i % 2 === 1; K.set({ speed: 34 }); for (const d = K.st.dist; K.st.dist - d < 24;) await new Promise(r => requestAnimationFrame(r));   /* 0.7 s of riding, however few frames that is here */ const w = W(); mark = Math.max(mark, w.mark); sparks = Math.max(sparks, w.sparks); }
    K.keys.ArrowRight = K.keys.ArrowLeft = false; out.turn = { mark, sparks };
    K.P.walk = true; for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r)); out.walk = W(); return out;   /* four pictures, however long they take here */
  });
  assert.ok(r.ride.trail > .005 && r.ride.trail < .3, JSON.stringify(r)); assert.ok(r.boost.trail > r.ride.trail + .3 && r.boost.sparks > 0, JSON.stringify(r)); assert.ok(r.turn.mark > .3, JSON.stringify(r)); assert.equal(r.walk.trail, 0, JSON.stringify(r)); assert.deepEqual(errs, []);
}));
