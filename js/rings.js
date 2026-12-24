/* 킥라니 — where the rings of the orders stand (the rules: js/orders.js): on the left, in the middle or on the right of the way, never with
   something solid just before or after them; and the ring that goes along beside a moving car, with a safe one at the kerb.
   main.js hands over what it owns through ctx: scene, the moving things, the scenery, the rider's distance; it judges and pays. */
import * as HO from './handoff.js';
import { spots, clearLine, hides, meetAt } from './orders.js';
const STILL = new Set(['cone', 'fence', 'jersey', 'ramp', 'kiosk', 'planter']), CARS = new Set(['car', 'taxi', 'bus']), CROSS = new Set(['ped', 'gorani']);   // CROSS: they may be anywhere across the way
const held = o => o.room && !o.path && !o.v;   // what a room has standing in its way
export function createRings(c) {
  const { CO, scene, DIM } = c;
  // what stands still near distance D, seen from the middle of the way
  function solids(D) {
    const out = [], add = (x, d, hx, hz) => { if (Math.abs(d - D) < 40) out.push({ d, u: x - CO.px(d), hx, hz }); };
    for (const o of c.scenery) { const cs = o.userData.cols; if (cs && !o.userData.ghost) for (const q of cs) add(o.position.x + (q.x || 0), c.dist - o.position.z - (q.z || 0), q.hx, q.hz); }
    for (const o of c.dyn) if ((STILL.has(o.t) || held(o)) && !o.dead) { const s = o.r ? [o.r.half, o.r.len / 2] : DIM[o.t] || [1.2, 1.4]; add(o.g.position.x, c.dist - o.g.position.z - (o.r ? o.r.len / 2 : 0), s[0], s[1]); }   // a ramp's lip is its origin (js/ride.js)
    return out;
  }
  // who will be near D, or drive before it, just as the rider gets there
  function movers(D, but) {
    const out = [], v = Math.max(24, c.speed), gap = D - c.dist;
    for (const o of c.dyn) {
      const s = DIM[o.t]; if (!s || o === but || o.dead || o.hid || held(o) || STILL.has(o.t) || o.t === 'oncoming' || o.t === 'waiting') continue; const d = c.dist - o.g.position.z, u = (o.x ?? o.g.position.x) - (o.path ? CO.px(d) : CO.px(D));
      if (CARS.has(o.t)) { if (hides({ d, D, gap, v, cv: o.v || 0 })) for (const x of o.lc === 1 ? [u, u + o.tx - o.x] : [u]) out.push({ d: D, u: x, hx: .7, hz: 0 }); }
      else { const m = meetAt(c.dist, d, v, o.v || 0); if (Math.abs(m - D) < 40) out.push({ d: m, u, hx: CROSS.has(o.t) ? 9 : .3, hz: 5 }); }
    }
    return out;
  }
  // the places at D a ring can take (0 left, 1 middle, 2 right); all: nor where someone or a car (but not `but`) would be in it then
  function free(D, all, but) { const s = all ? solids(D).concat(movers(D, but)) : solids(D), u = spots(CO.phw(D)); return [0, 1, 2].filter(k => clearLine(s, D, u[k])); }
  // the places at D for a customer of a run through the rooms: on the side the cups there lead to, where they lead to one
  function led(D) { const f = free(D), u = spots(CO.phw(D)); let s = 0, n = 0; for (const o of c.dyn) { if (o.t !== 'item' || o.dead) continue; const d = c.dist - o.g.position.z; if (Math.abs(d - D) < 14) { s += o.g.position.x - CO.px(d); n++; } }
    const side = f.filter(k => k !== 1), to = n && Math.abs(s / n) > 1 ? side.filter(k => u[k] * s > 0) : []; return to.length ? to : side.length ? side : f; }
  // a ring at D in place k, its customer at the edge of the way on that side (on the road always at the kerb)
  function put(D, k, kind) {
    const side = k === 0 && !CO.onRoad(D) ? -1 : 1, ring = HO.makeRing(kind === 'rush' ? 'car' : undefined), post = HO.makePost(side), cx = CO.px(D), e = CO.phw(D);
    const h = { D, k, ring, post, x: cx + spots(e)[k], judged: false, kind };
    ring.position.set(h.x, CO.py(D), c.dist - D); post.position.set(cx + side * (e + .35), CO.py(D) + (CO.segAt(D).way || CO.segAt(D).room ? 0 : .16), c.dist - D);
    scene.add(ring, post); c.warm(ring); c.warm(post); return h;
  }
  // a car ahead going the rider's way that they come up with somewhere between `from` and `to` metres on: {o, D, off}, off: the ring beside it.
  // One in the kerb lane would stand in front of the safe ring: it moves over to the middle one (over)
  function car(from, to, speed, ok) {
    for (const o of c.dyn) {
      if (o.t !== 'car' || o.dead || o.hid || o.lc === 1 || o.cups || !(o.v > 0) || !CO.onRoad(c.dist - o.g.position.z)) continue;
      const z = -o.g.position.z, v = Math.max(speed, 22); if (z < 40 || o.v > v - 6) continue;
      const D = c.dist + z * v / (v - o.v); if (D < c.dist + from || D > c.dist + to || !ok(D) || !CO.onRoad(D - 60) || !CO.onRoad(D + 60) || !free(D, 1, o).includes(2)) continue;
      const over = o.x > 1; if (over && !c.spotFree(0, -z - 7, -z + 7, 1.2, 'solid')) continue;
      return { o, D, over, off: (o.x < -1 ? 1 : -1) * ((o.g.userData.w || 1.9) / 2 + .95) };
    }
    return null;
  }
  // the ring beside car q.o: it goes along with it (follow, once a step). gone: the car is no longer there to follow
  function beside(q) { const ring = HO.makeRing('car'); if (q.over) { q.o.tx = 0; q.o.lc = 1; q.o.blinkT = 0; } else q.o.lc = 2; scene.add(ring); c.warm(ring); const r = { ...q, ring, judged: false, gone: false }; follow(r); return r; }
  function follow(r) {
    const g = r.o.g, d = c.dist - g.position.z; r.z = g.position.z; if (r.o.dead || r.o.off || !c.dyn.includes(r.o) || !CO.onRoad(d)) { r.gone = true; r.ring.visible = false; return; }
    r.x = g.position.x + r.off; r.ring.position.set(r.x, CO.py(d), r.z); r.ring.visible = !r.judged;
  }
  return { free, led, put, car, beside, follow };
}
