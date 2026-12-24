// What stands in the way in the places (js/rooms/): their own rows alone. The street's spawners, and the rows of what stood there before, keep out of them.
const test = require('node:test'), assert = require('node:assert/strict'); const { withGame } = require('./lib.cjs');
test('ownThings: over two laps nothing stands in a place that is not of its own rows', () => withGame(async (p, errs) => {
  p.setDefaultTimeout(600000);
  const r = await p.evaluate(async () => { const K = __K, out = {}, seen = new WeakSet(), free = new Set(['item', 'decor', 'ramp']); window.__noauto = 1; K.tut.rides = 9; K.tut.served = true; K.seed(3); K.start(); K.airDone(); K.settle(); K.setAuto(true); let n = 0, own = 0;
    while (K.st.mode === 'play' && K.st.dist < 2 * K.CO.LOOP - 400) { K.setBatt(90); K.P.inv = 9; K.sim(.5); for (const o of K.dynList) { if (seen.has(o)) continue; seen.add(o); if (free.has(o.t)) continue; const d = K.st.dist - o.g.position.z, q = K.CO.roomAt(d, -2); if (!q) continue; n++; if (o.room) { own++; continue; } const f = Math.abs(o.g.position.x - K.CO.px(d)); if (f < K.CO.phw(d) + .5) { const k = q.id + ' ' + (o.why || o.t); out[k] = (out[k] || 0) + 1; } } }
    return { out, n, own, to: Math.round(K.st.dist), mode: K.st.mode }; });
  assert.ok(r.to > 14000, JSON.stringify(r)); assert.ok(r.own > 200, JSON.stringify(r)); assert.deepEqual(r.out, {}); assert.deepEqual(errs, []);
}));
// nobody likes to run into somebody: on the ways between the places too people come singly, and the faster the ride the wider everything stands
test('peopleApart: on the ways on foot no two people stand in the way within 90 m, and on a fast lap there is time between one thing and the next', () => withGame(async (p, errs) => {
  p.setDefaultTimeout(600000);
  const r = await p.evaluate(async () => { const K = __K, man = [], all = []; window.__noauto = 1; K.tut.rides = 9; K.tut.served = true;
    for (let s = 1; s <= 4; s++) { K.seed(s); K.start(6900); K.airDone(); K.settle(); K.setAuto(true); const seen = new WeakSet(), M = [], A = []; while (K.st.mode === 'play' && K.st.dist < 7600) { K.setBatt(90); K.P.inv = 9; K.set({ speed: 42 }); K.sim(.1); for (const o of K.dynList) { if (seen.has(o)) continue; seen.add(o); const d = K.st.dist - o.g.position.z; if (d < 7180 || d > 7600 || o.room || K.CO.roomAt(d) || !(o.path || o.t === 'cone')) continue; if (o.t === 'cone' && A.length && d - A[A.length - 1] < 6) continue; A.push(d); if (o.t === 'pwalk') M.push(d); } } man.push(M); all.push(A); }
    const gap = L => L.flatMap(a => a.sort((x, y) => x - y).slice(1).map((d, i) => Math.round(d - a[i]))); return { man: gap(man), all: gap(all), n: all.map(a => a.length), m: man.map(a => a.length) }; });
  assert.ok(r.n.every(n => n > 1), 'not empty ' + JSON.stringify(r)); assert.ok(r.m.some(n => n > 0), 'nor without people ' + JSON.stringify(r)); for (const g of r.man) assert.ok(g >= 88, 'people ' + JSON.stringify(r)); assert.ok(Math.min(...r.all) >= 30, JSON.stringify(r)); assert.deepEqual(errs, []);
}));
