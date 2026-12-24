// What makes a ride a game with an end (js/orders.js, js/rings.js, js/laps.js, js/events.js): the battery by the metre, the rings' places, two rings,
// falls on a first ride, laps, the events' pay and what a retry of one costs, today's best.
const test = require('node:test'), assert = require('node:assert/strict'); const { withGame } = require('./lib.cjs');
const go = (p, f, a) => p.evaluate(f, a), old = { init: () => localStorage.setItem('kickrani-rides', '5') };

test('batteryByTheMetre: standing still costs nothing, a kilometre more the later it comes, and an empty battery banks the chain', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, out = {}; K.start(1000); K.airDone(); K.setAuto(false); const km = m => { K.RS.m = m; K.setBatt(100); const a = K.st.dist; for (let i = 0; i < 300; i++) { K.P.inv = 99; K.clearAhead(); if (K.hand) K.P.x = K.hand.x + 1.5; K.sim(1 / 60); } return (100 - K.batt) / (K.st.dist - a) * 1000; }; out.a = km(0); out.b = km(12000);
    K.clearAhead(); K.setBatt(.01); K.MV.reset(); K.MV.add('near', 'a', 500); K.MV.add('ramp', 'b', 500); const s = K.score; K.sim(.5); out.gain = K.score - s; out.mode = K.st.mode; return out; });
  assert.ok(r.a > 48 && r.a < 66, 'first km ' + r.a); assert.ok(r.b > r.a * 1.5, 'thirteenth km ' + r.b);   // more from the start than it was, growing more slowly: PERFECTs and the flow are what keep it up (js/orders.js)
  assert.equal(r.mode, 'over'); assert.ok(r.gain >= 2000, 'banked ' + r.gain);
}, old));
test('ringsAskWhere: rings come in all three places with nothing solid before them, and one who stays in one place misses most', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, seen = [], hits = { L: 0, M: 0, R: 0 }; let n = 0, close = 9; for (const d of [-830, 1200, 4800]) { K.seed(d + 900); K.start(d); K.airDone(); K.setAuto(false); let last = null; for (let i = 0; i < 60 * 50; i++) { K.P.inv = 99; K.setBatt(90); if (K.hand && K.hand.free && K.hand !== last && !K.run) { const h = last = K.hand, hw = K.CO.phw(h.D), u = h.x - K.CO.px(h.D); n++; seen.push(h.k); if (Math.abs(u + hw - .8) < 1) hits.L++; if (Math.abs(u) < 1) hits.M++; if (Math.abs(u - hw + .8) < 1) hits.R++; for (const o of K.scenery) for (const c of o.userData.cols || []) { const z = K.st.dist - o.position.z - (c.z || 0), x = o.position.x + (c.x || 0) - K.CO.px(z); if (z + c.hz > h.D - 16 && z - c.hz < h.D + 3) close = Math.min(close, Math.abs(x - u) - c.hx); } } K.sim(1 / 60); if (K.run) break; } } return { n, seen, hits, close }; });
  assert.ok(r.n >= 10, JSON.stringify(r)); for (const k of [0, 1, 2]) assert.ok(r.seen.includes(k), 'place ' + k); for (const k in r.hits) assert.ok(r.hits[k] / r.n < .55, k + ' ' + JSON.stringify(r)); assert.ok(r.close >= 1.19, 'solid at ' + r.close);
}, old));
test('twoRings: from the fourth order on sometimes a safe ring and one beside a moving car; the car\'s pays double and more battery', () => withGame(async p => {
  const r = await go(p, () => { const K = __K; let pair = null, before = 0; for (let s = 1; s < 9 && !pair; s++) { K.seed(s); K.start(2900); K.airDone(); K.setAuto(false); for (let i = 0; i < 60 * 40 && !pair; i++) { K.P.inv = 99; K.setBatt(60); const h = K.hand; if (h && h.car) { if (K.OR.done < 3) before++; pair = h; break; } if (h && !h.judged) K.P.x = h.x; K.sim(1 / 60); if (K.run) break; } }
    if (!pair) return null; const c = pair.car, o = { kind: pair.kind, n: K.OR.done, before, v: c.o.v }; let got = 0; for (let i = 0; i < 60 * 30 && !got; i++) { K.P.inv = 99; K.setBatt(50); K.P.x = c.x; const b = K.OR.done; K.sim(1 / 60); if (K.OR.done > b) got = K.batt - 50; else if (c.gone || c.judged) break; } return { ...o, got, both: pair.judged && c.judged }; });
  assert.ok(r, 'a pair came'); assert.equal(r.kind, 'safe'); assert.ok(r.n >= 3 && r.before === 0 && r.v > 0); assert.ok(r.got > 14, JSON.stringify(r)); assert.ok(r.both);
}, old));
test('firstRideFalls: 3 battery for each fall of a player\'s first ride', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, out = []; K.start(1000); K.airDone(); K.setAuto(false); K.sim(1); for (let i = 0; i < 4; i++) { K.clearAhead(); K.setBatt(80); K.P.inv = 0; K.hitBy('car'); out.push(Math.round(80 - K.batt)); K.sim(1); } return out; }); assert.deepEqual(r, [3, 3, 3, 3]);
}));
test('lapDone: once round is 5,000 points, one short line and more on the road; the third lap brings rain', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, L = K.CO.LOOP; K.start(1000); K.airDone(); K.setAuto(false); const s = K.score; K.lapDone(); const a = { got: K.score - s, lap: K.RS.lap }; K.lapDone(); return { ...a, w: K.st.weather, third: K.RS.lap }; }); assert.deepEqual(r, { got: 5000, lap: 2, w: 'rain', third: 3 });
}, old));
test('eventPays: an event keeps the battery running, its medal pays once, and a retry gives points only for a better medal', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, out = {}; K.seed(3); K.start(1500); K.airDone(); K.setAuto(false); let i = 0; const ride = (n, hit) => { for (i = 0; i < n * 60; i++) { K.P.inv = 99; if (K.batt < 40 && !out.low) K.setBatt(60); if (K.hand && !K.hand.judged) K.P.x = hit ? K.hand.x : K.hand.x + (K.hand.x > K.P.cx ? -2.4 : 2.4); K.sim(1 / 60); if (!K.run && out.on) return; if (K.run) out.on = 1; } };
    while (!K.run && i++ < 60 * 90) { K.P.inv = 99; K.setBatt(90); K.sim(1 / 60); } if (!K.run) return null; out.id = K.run.def.id; out.on = 1; const b0 = K.batt; for (let k = 0; k < 120; k++) { K.P.inv = 99; K.sim(1 / 60); } out.drained = b0 - K.batt; ride(120, true); out.medal = K.RIDE.last && document.getElementById('evText').textContent;
    out.can = K.RIDE.canRetry; const s = K.score, b = K.batt; K.RIDE.retry(); out.again = K.run.again; for (let k = 0; k < 600; k++) { K.P.inv = 99; if (K.hand && !K.hand.judged) K.P.x = K.hand.x; K.sim(1 / 60); } out.same = K.score - s; out.up = K.batt - b; K.setBatt(.05); K.sim(1); out.end = K.st.mode; out.run = !!K.run; return out; });
  assert.ok(r, 'an event came'); assert.ok(r.drained > 1, JSON.stringify(r)); assert.ok(r.can && r.again, JSON.stringify(r)); assert.ok(Math.abs(r.same) < 1, 'a retry earned ' + r.same); assert.ok(r.up <= 0, 'and battery ' + r.up); assert.equal(r.end, 'over'); assert.equal(r.run, false);
}, old));
test('sameStreetToday: two rides on one day have the same traffic, and the end panel tells today\'s best from the best of all time', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, row = () => { K.start(); K.airDone(); K.setAuto(false); const n = K.dynList.map(o => o.t + o.g.position.z.toFixed(1)).join(); return n; }; const a = row(), b = row(); for (let i = 0; i < 120; i++) { K.P.inv = 99; K.sim(1 / 60); } K.crash('car'); return { same: a === b, len: a.length, all: K.REC.all, today: K.REC.today, last: K.lastRide }; });
  assert.ok(r.same && r.len > 40); assert.equal(r.all, 900000); assert.ok(r.today < 900000); assert.equal(r.last.newAll, false); assert.equal(r.last.newToday, true); assert.equal(await go(p, () => document.getElementById('best').textContent), '오늘 최고 기록!'); assert.match(await go(p, () => document.getElementById('toNext').textContent), /^다음 장소까지 [\d.]+k?m$/);   // the end page gives the score once; the places and the way to the next one took the room of the other figures
}, { init: () => { localStorage.setItem('kickrani-rides', '5'); localStorage.setItem('kickrani-best3', '900000'); } }));
// what crosses the road, comes at the rider or changes lanes is told by the time that is left, with the side it comes from
test('warnedInTime: a jaywalker and a wrong-way bike are warned of about 1.6 s before, with their side; a car cuts in 1.6 to 3 s ahead', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, out = {}, fresh = s => { K.seed(s || 1); K.start(2400); K.airDone(); K.RIDE.off(); K.setAuto(false); K.sim(3); K.clearAhead(); for (const o of K.dynList) o.g.position.z = 60; K.set({ warn: '' }); };
    const watch = (o, f) => { for (let i = 0; i < 60 * 12; i++) { K.P.inv = 99; for (const q of K.dynList) if (q !== o) q.g.position.z = 60; K.P.x = K.P.cx; K.P.vx = 0; if (K.hand) K.hand.judged = true; K.sim(1 / 60); const v = f(o); if (v) return v; } };
    fresh(); { const g = K.ACT.person('office', 'idle'); g.position.set(7, .16, -170); K.scene.add(g); const o = { g, t: 'ped', v: 0, x: 7, dir: -1, walk: 1.5, go: 0, jay: 1 }; K.dynList.push(o); out.ped = watch(o, o => K.warning && /무단횡단/.test(K.warning.t) && { t: -o.g.position.z / K.st.speed, s: K.warning.s }); }
    fresh(); { const o = K.bikeAt(-330, -3); out.bike = watch(o, o => K.warning && /역주행/.test(K.warning.t) && { t: -o.g.position.z / (K.st.speed - o.v), s: K.warning.s }); }
    const cut = []; for (let k = 0; k < 10; k++) { fresh(k + 1); const o = K.spawnTraffic(true, -200, 0); o.t = 'taxi'; const t = watch(o, o => o.lc === 1 ? (-o.g.position.z - o.g.userData.len / 2) / (K.st.speed - o.v) : o.g.position.z > 0 ? -1 : 0); cut.push(t); } out.cut = cut; return out; });
  assert.ok(r.ped.t > 1.3 && r.ped.t < 1.65, JSON.stringify(r)); assert.equal(r.ped.s, 1); assert.ok(r.bike.t > 1.4 && r.bike.t < 1.65, JSON.stringify(r)); assert.equal(r.bike.s, -1);
  const c = r.cut.filter(t => t > 0); assert.ok(c.length >= 6, JSON.stringify(r)); for (const t of c) assert.ok(t > 1.55 && t < 3.05, JSON.stringify(r));
}, old));
test('noPayAfterFall: for three seconds after a fall no close call is paid, nor for the car that was hit', () => withGame(async p => {
  const r = await go(p, () => { const K = __K; K.start(2400); K.airDone(); K.RIDE.off(); K.setAuto(false); K.sim(3); const pass = () => { K.clearAhead(); for (const o of K.dynList) o.g.position.z = 60; const c = K.spawnTraffic(true, -9, 0); c.v = 0; let n = 0; const add = K.MV.add; K.MV.add = function (k, ...a) { if (/near|between/.test(k)) n++; return add.call(this, k, ...a); }; for (let i = 0; i < 90; i++) { K.P.inv = 99; K.P.x = c.g.position.x + c.g.userData.w / 2 + .6; K.sim(1 / 60); } K.MV.add = add; return n; };
    const before = pass(); K.clearAhead(); K.setBatt(90); K.P.inv = 0; K.hitBy('fence'); for (let i = 0; i < 90; i++) { K.clearAhead(); K.sim(1 / 60); } const soon = pass(); for (let i = 0; i < 120; i++) { K.clearAhead(); K.sim(1 / 60); } return { before, soon, later: pass() }; });
  assert.deepEqual(r, { before: 1, soon: 0, later: 1 });
}, old));
test('surprises: after a minute and a half something of its own comes up between the events, each kind can be laid out, said and ridden to its end', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, out = {}; for (const k of ['cups', 'gates', 'jump', 'bikes', 'cars', 'deer', 'rush']) { K.start(4900); K.airDone(); K.RIDE.off(); K.setAuto(false); K.sim(1); K.actLog.length = 0; K.AC.force(k); let said = '', n = 0, rush = 0; for (let i = 0; i < 60 * 25; i++) { K.P.inv = 99; K.setBatt(90); K.sim(1 / 60); if (K.AC.cur && K.AC.cur.said) said = 1; if (K.hand && K.hand.rush) rush = 1; if (K.actLog.length && !K.AC.cur && (k !== 'rush' || rush)) break; } out[k] = [K.actLog[0] && K.actLog[0].k, said || rush, !!K.AC.cur]; } return out; });
  for (const k in r) assert.deepEqual(r[k], [k, 1, false], JSON.stringify(r));
  // over two laps: the missions' street has room for several, the free ride's course (a place of its own every few seconds) for one at least
  for (const [rooms, least] of [[0, 2], [1, 1]]) { const s = await go(p, rooms => { const K = __K; K.seed(7); rooms ? K.start() : K.start(-829); K.airDone(); K.setAuto(true); window.__god = 1; const at = []; for (let i = 0; i < 60 * 330 && K.RS.lap < 2; i++) { const n = K.actLog.length; K.setBatt(90); K.sim(1 / 60); if (K.actLog.length > n) at.push([K.actLog[n].k, i / 60 | 0, !!K.run]); } window.__god = 0; return at; }, rooms);
    assert.ok(s.length >= least, rooms + JSON.stringify(s)); assert.ok(s[0][1] > 70, 'none in the first minute ' + JSON.stringify(s)); assert.ok(s.every(e => !e[2]), 'none inside an event'); }
}, old));
test('hallIsASlalom: the department store is ridden at about 95 km/h between rows of stands and shoppers, with the clear line open from door to door; the car-free street has more to steer round', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, out = { v: [], block: 0, near: 0, rows: 0 }; K.seed(5); K.start(200); K.airDone(); K.RIDE.off(); K.setAuto(false); const seen = new Set(), clear = new Map();
    for (let i = 0; i < 60 * 40 && K.st.dist < 745; i++) { K.P.inv = 99; K.setBatt(90); const d = K.st.dist;
      const row = K.HALL.find(h => h > d), cup = row && K.dynList.find(o => o.t === 'item' && o.kind === 'coffee' && Math.abs(d - o.g.position.z - row) < 1); if (cup) { clear.set(row, cup.g.position.x); K.P.x += Math.max(-.075, Math.min(.075, cup.g.position.x - K.P.x)); } else K.P.x = K.P.cx;
      K.sim(1 / 60); if (d > 570 && d < 740) { out.v.push(K.st.speed * 3.6); for (const o of K.dynList) if (['kiosk', 'planter', 'pwalk'].includes(o.t) && Math.abs(o.g.position.z) < 1 && !seen.has(o)) { seen.add(o); const g = Math.abs(o.g.position.x - K.P.x) - (o.t === 'pwalk' ? .3 : .75) - .28; if (g < 0) out.block++; if (g < 2.4) out.near++; } } }
    out.rows = clear.size; out.v = out.v.reduce((a, b) => a + b, 0) / out.v.length; return out; });
  assert.equal(r.rows, 6, JSON.stringify(r)); assert.equal(r.block, 0, 'the line of the cups is clear ' + JSON.stringify(r)); assert.ok(r.near >= 6, JSON.stringify(r)); assert.ok(r.v > 90 && r.v < 125, JSON.stringify(r));
}, old));
test('ringRoomInTime: a car makes room before a ring while it is far off, never in the last second and a half before the rider', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, out = []; window.__god = 1; for (const t of [1.1, 4]) for (const seed of [1, 2, 3]) { K.seed(seed); K.start(2400); K.airDone(); K.RIDE.off(); K.setAuto(false);
      const clr = o => { for (const q of K.dynList) if (q !== o) q.g.position.z = 60; K.P.inv = 99; }; let n = 0; const H = () => K.hand && !K.hand.judged && K.hand.D - K.st.dist; while (!(H() > 50 && H() < 120) && n++ < 4000) { clr(); K.sim(1 / 60); }
      const h = K.hand, o = K.spawnTraffic(true, -200, 0); if (!h || !o) continue; o.t = 'car'; o.lc = 2; o.v = 12; o.x = o.tx = o.g.position.x = [-3, 0, 3].reduce((a, l) => Math.abs(l - h.x) < Math.abs(a - h.x) ? l : a);
      const ahead = () => (-o.g.position.z - o.g.userData.len / 2) / (K.st.speed - o.v); o.g.position.z = -o.g.userData.len / 2 - t * (K.st.speed - o.v); let at = 0; for (let i = 0; i < 30 && !at; i++) { clr(o); K.sim(1 / 60); if (o.lc === 1) at = +ahead().toFixed(2); } out.push({ t, seed, at, m: Math.round(h.D - K.st.dist) }); }
    window.__god = 0; return out; });
  const all = JSON.stringify(r), near = r.filter(o => o.t < 2), far = r.filter(o => o.t > 2); assert.ok(near.length >= 2 && far.length >= 2, all); for (const o of near) assert.equal(o.at, 0, 'moved over right before the rider ' + all); assert.ok(far.some(o => o.at > 3), 'and it still makes room in time ' + all);
}, old));
test('eventRingsOpen: on the new course no customer of a timed delivery stands right behind something solid, nor on the far side of the cups that lead there', () => withGame(async (p, errs) => {
  const r = await p.evaluate(async () => { const K = __K, out = { rings: 0, shut: [], away: [] }, RR = await import('./js/roomruns.js'); window.__god = 1; window.__rooms = 1; K.airDone(); K.tut.served = true;
    for (const n of [1, 2]) for (const seed of [5, 6]) for (const m of RR.runs(n, 0)) { if (!m.handoffs.length) continue; K.seed(seed); K.start(m.d0 - 190); K.tut.rides = n; K.setAuto(true); let last = null, t = 0;
      while (K.dist < m.d1 && t++ < 60 * 40) { K.setBatt(100); K.P.inv = 9; K.sim(1 / 60); const H = K.hand; if (!H || H.judged || H === last || !K.run) continue; if (H.D - K.dist > 45) continue; last = H; out.rings++;
        const at = o => K.dist - o.g.position.z, off = (x, d) => x - K.CO.px(d), u = off(H.x, H.D);
        for (const o of K.dynList) { if (o.dead || o.hid || o.path || o.v || !o.room) continue; const d = at(o); if (d > H.D - 14 && d < H.D + 2 && Math.abs(off(o.g.position.x, d) - u) < 1.2 + (o.hx || .3)) out.shut.push([m.id, seed, Math.round(H.D), o.t, Math.round(d - H.D)]); }
        const c = K.dynList.filter(o => !o.dead && o.t === 'item' && Math.abs(at(o) - H.D) < 12).map(o => off(o.g.position.x, at(o))); if (c.length && c.every(x => x * u < 0 && Math.abs(x) > 1)) out.away.push([m.id, seed, Math.round(H.D)]); } }
    window.__god = 0; K.setAuto(false); return out; });
  assert.ok(r.rings > 30, 'rings ' + r.rings); assert.deepEqual(r.shut, []); assert.deepEqual(r.away, []); assert.deepEqual(errs, []);
}));
test('ringsClear: on three days\' whole rides nobody is in a customer\'s ring as the rider gets there, and no car drives before it over the last 45 m', () => withGame(async (p, errs) => {
  const r = await p.evaluate(() => { const K = __K, out = { rings: 0, men: [], cars: [] }; window.__god = 1; K.tut.rides = 5; K.tut.served = true;
    for (const day of [11, 13, 17]) { K.seed(day * 7919 + 13); K.start(); K.settle(); K.setAuto(true); let last = null, t = 0;
      for (let i = 0; i < 60 * 300 && K.st.dist < 6900; i++) { K.setBatt(90); K.P.inv = 9; K.sim(1 / 60); const H = K.hand; if (!H || H.judged) continue; const D = K.st.dist, m = H.D - D; if (H !== last) { last = H; out.rings++; t = 0; }
        for (const e of K.dynList) { if (e.dead || e.hid || !e.g.visible || H.car && e === H.car.o) continue; const z = -e.g.position.z, dx = Math.abs(e.g.position.x - H.x), car = ['car', 'taxi', 'bus'].includes(e.t);
          if (car && dx < e.g.userData.w / 2 + .5 && m > 8 && m < 45 && z > 3 && z < m + 3) { if (++t === 12) out.cars.push([day, e.t, Math.round(H.D), e.lc, e.cups]); }
          if (!car && ['pwalk', 'bike', 'robot', 'ped', 'gorani', 'walker'].includes(e.t) && Math.abs(m) < 1 && Math.abs(z) < 3 && dx < 1.25) out.men.push([day, e.t, Math.round(H.D)]); } } }
    window.__god = 0; K.setAuto(false); return out; });
  assert.ok(r.rings > 60, 'rings ' + r.rings); assert.deepEqual(r.men, []); assert.ok(r.cars.length <= 1, JSON.stringify(r.cars)); assert.deepEqual(errs, []);
}));
