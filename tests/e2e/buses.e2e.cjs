// The buses on the road: not only the red express but the city bus, the coach and the small village bus, each hit as big as it is drawn.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

test('busKinds: every kind of bus comes along, about one vehicle in seven in all', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, n = {}; K.seed(3); K.start(0);
    for (let i = 0; i < 500; i++) { K.clearAhead(); const o = K.spawnTraffic(true, -60, [-3, 0, 3][i % 3]); if (!o) continue; const k = o.t === 'bus' ? o.g.userData.bus : 'other'; n[k] = (n[k] || 0) + 1; }
    return n;
  });
  for (const k of ['red', 'city', 'seat', 'village']) assert.ok(r[k] >= 5, `${k}: ${r[k]} of 500`);
  const all = r.red + r.city + r.seat + r.village; assert.ok(all > 45 && all < 100, all + ' buses of 500 cars');
}));

test('busVillage: the village bus is smaller, and is as wide, long and high to hit as it looks', () => withGame(async p => {
  const r = await p.evaluate(() => {
    const K = __K, T = K.THREE, size = k => { const g = K.ACT.bus(null, k); g.updateMatrixWorld(true); const m = g.children.filter(c => c.isMesh)[0], b = new T.Box3().setFromObject(m), s = b.getSize(new T.Vector3()); return { x: s.x, y: b.max.y, z: s.z, len: g.userData.len, w: g.userData.w, h: g.userData.h, wheels: g.userData.wheels.length }; };
    return { red: size('red'), village: size('village') };
  });
  assert.ok(r.village.len < 9 && r.red.len > 11, `${r.village.len} m and ${r.red.len} m`);
  for (const k of ['red', 'village']) { assert.ok(Math.abs(r[k].z - r[k].len) < .3 && Math.abs(r[k].y - r[k].h) < .15, k + ' ' + JSON.stringify(r[k])); assert.equal(r[k].wheels, 4); }
}));

test('busReason: the end of a ride names the bus that was hit', () => withGame(async p => {
  const hit = k => p.evaluate(async k => { const K = __K; K.start(0); K.sim(4); K.clearAhead(); const g = K.ACT.bus(null, k); K.crash('bus', { t: 'bus', g }); for (let i = 0; i < 300; i++) K.crashStep(1 / 60); return document.getElementById('over').textContent; }, k);
  assert.match(await hit('village'), /마을버스/); assert.match(await hit('city'), /시내버스/); assert.match(await hit('red'), /광역버스/);
}));
