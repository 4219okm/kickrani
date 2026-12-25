/* 킥라니 — the rooms the free ride goes through (js/roomplan.js says where; js/rooms/<id>.js what each looks like and what is met in it).
   What they share: the plot a piece of a room is built on (the cafe street's kit of layered materials, js/promenade.js: a whole piece is four or
   five draws), the hooks that keep the old street out of them, the light inside, and the rows of things in the rider's way.

   A room's module: export const pieces = [[u0, u1, build(P)], ...] (metres from the room's start), optionally
     rows(rnd, lap) -> [[u, kind, off, opts], ...]   what stands or moves in the way (see roomThing in js/main.js); a row that would come into sight too late (js/roomsight.js: less than
                                                     1.2 s at the pace ridden there, behind a corner, over a crest) is put further on or left out. opts.told: it announces itself; opts.show: 1 it is the room's surprise, there on every second visit only
     places: [[u0, u1], ...]      where a row may stand anywhere across the way: then the second and third lap have rows of their own there (js/roomsets.js, which has them for most rooms)
     mood(u) -> { k, expo, fog, near, far, env, hemi, sun, lamp } or null: how closed in it is there and how it is lit
     roof(u) -> the ceiling's height above the ground, or undefined
     rails: [{ u, len, x, h, name, kind }]         edges to slide along (already drawn by the room): x from the way's middle, h over it; rise: 1 it is ridden onto from the front
     folk: [{ u, x, y, at, yaw, v, lo, hi }]       people who only make up the crowd (never in the riders' way): at 's' stands, 'w' walks, 'j' jogs, 'e' elderly;
                                                   v along the way, or lo..hi: goes to and fro across; low: 1 stands below the riders' way, where it leaps
     bank(u, x) -> [height, slope]: sides that rise like a pipe's, ridden up
     things: { id: ... } more of what is in js/rooms/things.js; en: { '한국어': 'English' } for every text of its own */
import * as THREE from 'three';
import * as CO from './course.js';
import { ROOMS, lineAt } from './roomplan.js';
import { lay } from './roomsight.js'; import { setOf, vary, fewer, harvest, clearAt } from './roomsets.js'; import { SHOWS, stage, sweep, isOn, EN as SAYS } from './surprise.js'; import { make as show } from './roomshows.js'; import { tight } from './tightline.js';
import { KIT } from './promenade.js';
import * as BEND from './bend.js';
import * as TX from './tex.js';
import * as offices from './rooms/offices.js';
import * as alley from './rooms/alley.js';
import * as estate from './rooms/estate.js';
import * as garage from './rooms/garage.js';
import * as hill from './rooms/hill.js';
import * as roofs from './rooms/roofs.js';
import * as park from './rooms/park.js';
import * as under from './rooms/under.js';
import * as site from './rooms/site.js';
import * as stream from './rooms/stream.js';
import * as weir from './rooms/weir.js';
import * as campus from './rooms/campus.js';
import * as sky from './rooms/sky.js';
import * as sunken from './rooms/sunken.js';
import * as grove from './rooms/grove.js';
import * as metro from './rooms/metro.js';
import * as shore from './rooms/shore.js';
import * as link from './rooms/link.js';
import * as mall from './rooms/mall.js';
import * as bridge from './rooms/bridge.js';
import { THINGS } from './rooms/things.js'; import { init as fleet } from './rooms/fleet.js';

const MAKERS = { offices, alley, estate, garage, hill, roofs, park, under, site, stream, weir, campus, sky, sunken, grove, metro, shore, link, bridge, mall };
for (const k in MAKERS) Object.assign(THINGS, MAKERS[k].things || {});
// what the rooms say, in English (js/i18n.js)
export const EN = Object.assign({}, SAYS, ...Object.values(MAKERS).map(m => m.en || {}), ...Object.values(THINGS).map(t => t.en ? { [t.say]: t.en[0], [t.why[0]]: t.en[1], [t.why[1]]: t.en[2] } : {}));
let MOB = false, SETS = null;
const ROOM = Object.fromEntries(ROOMS.map(r => [r.id, r]));
export const at = d => CO.roomAt(d);
// how far d is into its room
export const into = (r, d) => CO.wrap(d) - r.d0;

/* ---------- a plot: u metres from the room's start, x to the right of the way's straight line, y up from the street ---------- */
const { G, W, HC, hex, mul } = KIT;
export class Plot {
  constructor(room, a, b, i) {
    this.room = room; this.a = a; this.b = b; this.dc = Math.round((a + b) / 2); this.mob = MOB; this.r = TX.rng(4000 + room.d0 + i * 71);
    this.K = new KIT.Kit(KIT.GT); this.H = new KIT.Kit(KIT.WT); this.D = new KIT.Kit(KIT.WT); this.GL = new KIT.Kit(KIT.WT); this.L = new KIT.Leaves(); this.K.shift = this.dc % 48;
    this.solid = []; this.mine = []; this.ticks = []; this.extra = []; this.add = []; this.n = 0;
    this.max = (room.corners || []).some(([p, q]) => q > a - 6 && p < b + 6) ? 2.6 : (room.swing || []).some(([p, q]) => q > a - 6 && p < b + 6) ? 4 : 9;   // how long a piece may be along the way before it gets a joint: short in a corner
  }
  z(u) { return this.dc - u; }
  line(u) { return lineAt(this.room, u); }
  // a frame for what is built with a front (its x along the front, its z out of it). s: 1 it stands on the right and looks left, -1 the other way,
  // 0 it stands across the way and looks at the rider, 2 it looks the way the rider goes
  frame(s, x, u, y = 0) { const z = this.z(u); return s === 1 ? { x, y, z, ux: 0, uz: 1, wx: -1, wz: 0 } : s === -1 ? { x, y, z, ux: 0, uz: -1, wx: 1, wz: 0 } : s === 0 ? { x, y, z, ux: 1, uz: 0, wx: 0, wz: 1 } : { x, y, z, ux: -1, uz: 0, wx: 0, wz: -1 }; }
  on(f, fn, kits = [this.H, this.D, this.GL, this.K]) { const was = kits.map(k => k.at); for (const k of kits) k.at = f; fn(); kits.forEach((k, i) => { k.at = was[i]; }); }
  // one of the cafe street's houses: design i (js/promenade.js DESIGNS) with the changes o, its front at frame f, W metres wide
  house(f, i, o = {}) {
    const g = o.sign ?? Math.floor(this.r() * KIT.SIGNS.length), h = { ...KIT.DESIGNS[i % KIT.DESIGNS.length], sign: g, trade: KIT.TRADE_OF[g][0], i, gh: 3.6, fh: 3.05, ...o };
    KIT.house({ K: this.H, D: this.D, GL: this.GL, L: this.L }, f, h, this.room.d0 + this.a * 7 + this.n++); return h;
  }
  // level ground between two lines across the way. x0, x1: numbers or functions of u; y: a number or a function of u
  floor(u0, u1, x0, x1, y, layer, col, step = 0) {
    const n = Math.max(1, Math.ceil((u1 - u0) / (step || this.max))), F = v => typeof v === 'function' ? v : () => v, X0 = F(x0), X1 = F(x1), Y = F(y);
    for (let k = 0; k < n; k++) { const p = u0 + (u1 - u0) * k / n, q = u0 + (u1 - u0) * (k + 1) / n; this.K.quad([X0(p), Y(p), this.z(p)], [X1(p), Y(p), this.z(p)], [X1(q), Y(q), this.z(q)], [X0(q), Y(q), this.z(q)], layer, col); }
  }
  // the same seen from below (a ceiling), of the walls' material
  roof(u0, u1, x0, x1, y, layer, col, step = 0) {
    const n = Math.max(1, Math.ceil((u1 - u0) / (step || this.max))), F = v => typeof v === 'function' ? v : () => v, X0 = F(x0), X1 = F(x1), Y = F(y);
    for (let k = 0; k < n; k++) { const p = u0 + (u1 - u0) * k / n, q = u0 + (u1 - u0) * (k + 1) / n; this.H.quad([X0(q), Y(q), this.z(q)], [X1(q), Y(q), this.z(q)], [X1(p), Y(p), this.z(p)], [X0(p), Y(p), this.z(p)], layer, col); }
  }
  // a wall along the way at x, seen from side s (1: it stands on the right, seen from the left)
  wall(u0, u1, x, y0, y1, s, layer, col, kit = this.H, step = 0) {
    const n = Math.max(1, Math.ceil((u1 - u0) / (step || this.max))), F = v => typeof v === 'function' ? v : () => v, X = F(x), A = F(y0), B = F(y1);
    for (let k = 0; k < n; k++) { const p = u0 + (u1 - u0) * k / n, q = u0 + (u1 - u0) * (k + 1) / n, a = [X(p), A(p), this.z(p)], b = [X(q), A(q), this.z(q)], c = [X(q), B(q), this.z(q)], d = [X(p), B(p), this.z(p)]; s > 0 ? kit.quad(b, a, d, c, layer, col) : kit.quad(a, b, c, d, layer, col); }
  }
  // a box: middle (x, u), half sizes, from y0 to y1; f: which of its faces are drawn
  box(kit, x, u, hx, hz, y0, y1, layer, col, f = 'FBRLT') { const z = this.z(u); kit.box(x - hx, x + hx, y0, y1, z - hz, z + hz, layer, col, f); }
  // something hard: middle (x, u), half sizes, its foot and its top (metres above the street), the word for running into it
  hard(x, u, hx, hz, y0, y1, why = 'furn') { this.solid.push({ x, u, hx, hz, y0, y1, why }); }
  // a kit of its own for a material of its own (a THREE.MeshStandardMaterial with ordinary uv: 1 = a metre, or what quad is given); one mesh. o: cast, recv, near (only close by), order
  own(mat, o = {}) { let k = this.mine.find(q => q.mat === mat); if (!k) this.mine.push(k = { mat, o, K: new KIT.Kit(Array(32).fill(1)) }); return k.K; }
  // called every step while the piece is in the street, with the rider's distance from the room's start and the seconds gone by
  tick(fn) { this.ticks.push(fn); }
  // anything of three.js that stands at (x, y, u); kept with the piece
  stand(o, x, y, u) { o.position.set(x, y, this.z(u)); this.add.push(o); return o; }
  // a cable from a to b ([x, y, u]) that hangs through by sag
  cable(a, b, sag = .5, r = .018, c = HC.black, n = 7) {
    let p = null; for (let i = 0; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), this.z(a[2] + (b[2] - a[2]) * t)]; if (p) this.D.rod(p, q, r, W.PLAIN, c, 3); p = q; }
  }
  done() {
    const M = KIT.M, g = new THREE.Group(), near = new THREE.Group(), far = new THREE.Group(), max = this.max;
    const put = (m, to, o) => { if (!m) return; if (o) Object.assign(m, o); m.geometry = BEND.split(m.geometry, max); m.geometry.computeBoundingSphere(); to.add(m); };
    put(this.K.mesh(M.ground, true), g); put(this.H.mesh(M.wall, true), g); put(this.D.mesh(M.wall, false), near); put(this.GL.mesh(M.glass, false, false), near, { renderOrder: 2 }); put(this.L.mesh(M.leaf, true), near); put(this.L.thin().mesh(M.leaf, false), far);
    for (const { mat, o, K } of this.mine) { const m = K.mesh(mat, o.cast ?? true, o.recv ?? true); if (!m) continue; const t = m.geometry.attributes.tx.array, n = t.length / 3, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = t[i * 3]; uv[i * 2 + 1] = -t[i * 3 + 1]; } m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); put(m, o.near ? near : g, o.order ? { renderOrder: o.order } : null); }
    for (const o of this.add) g.add(o);
    if (this.ticks.length) { let was = 0; const d0 = this.room.d0, T = this.ticks; g.userData.tick = d => { const now = performance.now() / 1000, dt = Math.min(.05, now - was); was = now; const u = CO.wrap(d - d0 + 300) - 300; for (const f of T) f(u, dt); }; }
    const lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(far, MOB ? 75 : 120); g.add(lod);
    Object.assign(g.userData, { reuse: 1, baked: 1, own: 1, room: this.room.id, span: (this.b - this.a) / 2 + 2 });
    g.traverse(o => { o.userData.cut = 1; o.userData.room = 1; if (o.geometry) o.geometry.userData.shared = 1; });
    // what is hard stands by itself, near its own place along the way (the game looks only at what is within a few metres)
    const extra = this.solid.map(s => { const o = new THREE.Object3D(); o.position.x = s.x; Object.assign(o.userData, { room: 1, road: 1, reuse: 1, baked: 1, cols: [{ hx: s.hx, hz: s.hz, h: s.y1 - s.y0, fl: s.y0, why: s.why }] }); return [o, this.dc - s.u]; });
    for (const e of this.extra) { e[0].userData.room = 1; extra.push([e[0], this.dc - e[1]]); }
    return { g, d0: this.room.d0 + this.dc, extra, room: 1 };
  }
}

/* ---------- the pieces, for main.js PIECES: made one at a time before they are needed, shown again each lap ---------- */
export function init({ mob }) {
  MOB = mob; SETS = []; fleet(mob);
  for (const r of [...ROOMS].sort((p, q) => CO.wrap(p.d0 - CO.START) - CO.wrap(q.d0 - CO.START))) (MAKERS[r.id].pieces || []).forEach(([a, b, make], i) => { const s = { r, a, b, make, i, o: null }; SETS.push(s); });   // in the order a ride from the start comes to them: so they are made
  return SETS.map(s => ({ d: s.r.d0 + s.a, room: 1, make: () => made(s) }));
}
function made(s) { if (!s.o) { const p = new Plot(s.r, s.a, s.b, s.i); s.make(p); s.o = p.done(); } return s.o; }
// makes the next piece that is still missing; false: all are there
// (the first piece of the green rooms paints their pictures: half a second's work, so it is not left for the ride)
const LONG = { park: 1, grove: 1 };
export function prepare() { const s = SETS && KIT.M && (SETS.find(q => !q.o && !q.i && LONG[q.r.id]) || SETS.find(q => !q.o)); if (!s) return false; made(s); return s.o; }

/* ---------- keeping the old street out ---------- */
// what main.js puts into the street (place): nothing of it where a room is, nor within reach of one
export const shut = (o, d) => !o.userData.room && !!CO.roomAt(d, 2.5);
export const near = (d0, d1) => { for (let d = d0; ; d = Math.min(d1, d + 6)) { if (CO.roomAt(d)) return true; if (d >= d1) return false; } };
// is it below the street there, or about to be: then no town is drawn (its ground would lie over the way down)
export const deep = d => { if (!CO.roomsOn()) return false; for (const r of ROOMS) if (r.deep) { const w = CO.wrap(d); if (w > r.d0 + r.deep[0] - (r.deep[2] ?? 90) && w < r.d0 + r.deep[1]) return true; } return false; };
// a room that begins on the pavement (enter): our cars, turning off before it, would cross the riders' way, so that none go there from the pond's street on
export const foot = d => { if (!CO.roomsOn()) return false; const w = CO.wrap(d); return ROOMS.some(r => r.enter && w > r.d0 - 170 && w < r.d1); };
// where cars leave the road: the street across a room's near end (ours), and at its far end (those that come toward the rider)
export const ends = oncoming => { if (!CO.roomsOn()) return []; const o = [], by = (a, b) => (a - b) % CO.LOOP === 0; for (const r of ROOMS) if (r.street !== 0 && (oncoming ? !ROOMS.some(q => by(q.d0, r.d1)) : !ROOMS.some(q => by(q.d1, r.d0)))) o.push(oncoming ? r.d1 - 6 : r.d0 + 6); return o; };

/* ---------- light and ceilings ---------- */
export function moodAt(d) { const r = CO.roomAt(d), m = r && MAKERS[r.id].mood; return m ? m(into(r, d)) : null; }
export function wetAt(d) { const r = CO.roomAt(d), m = r && MAKERS[r.id].wet; return m ? m(into(r, d)) : 0; }   // 0..1: how much water lies on the way
export function roofAt(d) { const r = CO.roomAt(d), m = r && MAKERS[r.id].roof; return m ? m(into(r, d)) : undefined; }

/* ---------- what is in the way ---------- */
// the rows of all rooms between two distances: [d, kind, off, opts]; drawn anew each lap
const LAID = new Map(), ceil = d => { const h = roofAt(d); return h === undefined ? undefined : CO.py(d) + h; };
// how big each kind is (js/main.js DIM, for what is not in js/rooms/things.js)
export const SIZE = { cone: [.25, .25, .8], walk: [.3, .3, 1.8], pbike: [.4, 1, 1.7], robot: [.3, .38, .9], car: [.95, 2.4, 1.5], own: [.8, .8, 1.3], ...Object.fromEntries(Object.entries(THINGS).map(([k, t]) => [k, t.dim])) };
const KINDS = new Map(), kindsOf = r => { if (!KINDS.has(r.id)) KINDS.set(r.id, harvest(Array.from({ length: 12 }, (_, s) => MAKERS[r.id].rows(TX.rng(s * 97 + 5), s % 3)))); return KINDS.get(r.id); };
export function rows(a, b, seed, first = false) {
  const out = []; if (!CO.roomsOn()) return out; const lap = CO.LOOP;
  for (let k = Math.floor(a / lap); k <= Math.floor(b / lap); k++) for (const r of ROOMS) {
    const d0 = r.d0 + k * lap; if (d0 > b || r.d1 + k * lap < a || !MAKERS[r.id].rows) continue;
    const key = r.id + k + '/' + seed + (first ? 'f' : ''); if (!LAID.has(key)) { if (LAID.size > 24) LAID.clear(); const i = ROOMS.indexOf(r), dice = TX.rng(seed * 71 + k * 389 + r.d0), on = isOn(i, seed, k), own = stage(r, MAKERS[r.id].rows(TX.rng(seed * 31 + k * 977 + r.d0), k), on, dice() < .5 ? 1 : -1).map(q => q[1] === 'own' && q[3].show && !q[3].make ? [q[0], q[1], q[2], { ...q[3], make: c => show(c, q[3]) }] : q), all = fewer(r, vary(r, own, setOf(i, seed, k, first), { kinds: kindsOf(r), places: MAKERS[r.id].places, dims: SIZE, ceil, rnd: dice, clear: on && SHOWS[r.id]?.clear }), { kinds: kindsOf(r), dims: SIZE, ceil, rnd: TX.rng(seed * 101 + k * 37 + r.d0) }), l = lay(r, on ? sweep(r.id, all) : all, SIZE, ceil); LAID.set(key, [...l, ...tight(r, l, SIZE, TX.rng(seed * 53 + k * 131 + r.d0))].sort((p, q) => p[0] - q[0])); }
    for (const [u, ...x] of LAID.get(key)) { const d = d0 + u; if (d > a && d <= b) out.push([d, ...x]); }
  }
  return out;
}
// where a golden cup of a timed run goes at d, meant for x: beside what stands there on this lap
export function clearX(d, x, seed) { const r = CO.roomsOn() && CO.roomAt(d); if (!r) return x; const u = into(r, d); return clearAt(r, u, x, rows(d - 9, d + 9, seed).map(([D, ...q]) => [u + D - d, ...q]), SIZE); }
// the edges to slide along near a distance, as js/lines.js has them
let RAILS = null;
export function rails(dist) {
  if (!CO.roomsOn()) return []; if (!RAILS) RAILS = ROOMS.flatMap(r => (MAKERS[r.id].rails || []).map(q => ({ k: 'rail', kind: q.kind || 'steel', name: q.name, d: r.d0 + q.u, len: q.len, off: q.x, h: q.h, made: q.rise ? 1 : 0 }))).sort((a, b) => a.d - b.d);
  const w = CO.wrap(dist), lap = dist - w, out = []; for (const q of RAILS) if (q.d < w + 30 && q.d + q.len > w - 5) out.push({ ...q, d: q.d + lap }); return out;
}
// the crowd's places between two distances
export function folk(a, b) { const r = CO.roomAt((a + b) / 2), out = []; if (r) for (const f of MAKERS[r.id].folk || []) { const lap = Math.floor(a / CO.LOOP) * CO.LOOP, d = r.d0 + f.u + lap; if (d >= a && d < b) out.push({ ...f, d, y: f.y ?? CO.py(d) }); } return out; }
// the sides of a way that rise like a pipe's (a room's bank(u, x)): how high the ground is there over its middle and how steep, x to the right of the way's line
const LEVEL = [0, 0]; export function bankAt(d, x) { const r = CO.roomAt(d), m = r && MAKERS[r.id].bank; return m ? m(into(r, d), x) : LEVEL; }
// is there a gap under the rider at d: how far it still is to its other side, the least they leave the edge with (m/s up), and how long the slow motion is
export function leap(d) { const r = CO.roomAt(d); if (!r || !r.leaps) return null; const u = into(r, d); for (const [a, b, lift = 0, slow = .3] of r.leaps) if (u >= a - 1 && u < b) return { id: r.id + a, left: b - u, lift, slow }; return null; }
export { ROOM as BY_ID, KIT };
