/* 판교역 공중 보행로: the walk in the air that rings the square before the station. In over the paved square, between the glass houses of the exits, the low glass
   pyramid over the hall below and beds of dry grass, under the ring; then up onto it, three quarters of a circle on a broad brown deck with clear glass on
   both sides; over the lane just ridden, over the open court to the ring's next stretch, round the lift house and down the stairs before the store.
   The deck lies on a tube of green glass with white ribs; a second one, in silver diamonds with one long window, joins it at a round tower of glass.
   The way curls over itself, so all that stands beside it is built on the map (world.js) and hung on that stretch of the way from which it is seen. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import * as TX from '../tex.js';
import * as CITY from '../city.js';
import * as FC from '../facade.js';
import * as LM from '../landmark.js';
import * as H from './homes.js';
import * as T from './glass.js';
import { World, towers } from './world.js';
const { G, W, HC, hex, mul, PANE, LAMP, GLOW } = KIT, R = ROOMS.find(r => r.id === 'bridge'), len = R.d1 - R.d0, WHITE = [1, 1, 1], DK = [.42, .41, .42], TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const C = { pave: hex('#b5afa4'), pale: hex('#c9c4b8'), dark: hex('#6a6663'), stripe: hex('#bdb8ae'), yel: hex('#c99b2c'), deck: hex('#7d655c'), drain: hex('#c8c8c4'), white: hex('#d9dcda'), rim: hex('#c6cccd'), stone: hex('#aaa69c'), granite: hex('#8c8983'), beige: hex('#c3b79f'), black: hex('#25282b'), col: hex('#4a4e52'), glass: hex('#4f8a80'), dglass: hex('#22312f'), dry: hex('#a48a5a'), soil: hex('#6a5743'), lamp: hex('#ffe2b4'), red: hex('#6d2424'), grey: hex('#8b9092') };
const Y = u => lineAt(R, u)[1], E = 4.8, RIM = .62, [GAP] = R.leaps, STAIR = [261, 282];   // half the deck's width, the white edge beyond it; the gap; the stairs
const MAP = new World(R), LANE = MAP.at(200)[1], LEG3 = MAP.at(290)[0];   // F of the leg over the court, X of the last leg
const X4 = X => 200 + MAP.at(200)[0] - X, F4 = F => F - LANE;   // u and x on the leg over the court of what is at X, F of the map
const UNDER = 120;   // from where on the square is seen from above
// the deck's outer edge: twice it widens to a terrace, on which the skylights and the lift house stand. And how deep the tube under it hangs: over the lane it lifts itself
const bay = u => 4.6 * sm(94, 104, u) * (1 - sm(150, 162, u)) + 6.8 * sm(220, 230, u) * (1 - sm(249, 258, u)), left = u => E + bay(u), side = s => s > 0 ? () => E : left;
const depth = u => { const X = Math.abs(MAP.at(u)[0]); return u > 150 && u < 215 ? lerp(1.36, 3.3, sm(6.4, 14, X)) : 3.3; };
const some = (r, a) => a[Math.floor(r() * a.length)];

/* ---------- its own materials ---------- */
const once = {}, make = (k, f) => once[k] || (once[k] = f()), canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const byNight = (m, day, night) => { m.emissiveIntensity = day; CITY.night.mats.push({ userData: { lamp: 1 }, set emissiveIntensity(v) { m.emissiveIntensity = lerp(day, night, Math.min(1, v)); } }); return m; };
// the ring's flank: panes 1.2 m wide of green glass, a white rib every 9.6 m, behind it the gallery's floor, its lamps, a wall of dull colours. 9.6 x 3.3 m a tile
const FLANK = () => make('flank', () => { const tile = dark => canvas(1024, 352, (g, w, h) => { const r = TX.rng(31), q = g.createLinearGradient(0, 0, 0, h); (dark ? [[0, '#1d2320'], [.14, '#fff1d6'], [.3, '#c9b48c'], [.74, '#8f7a58'], [.8, '#3a3a30'], [1, '#0c1211']] : [[0, '#a4c4ba'], [.12, '#6f9f93'], [.4, '#47796f'], [.76, '#3a675f'], [.79, '#93ada5'], [.84, '#5f9186'], [1, '#83ada2']]).forEach(e => q.addColorStop(...e)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.globalAlpha = dark ? .5 : .3; g.fillStyle = some(r, ['#8b5a52', '#5f7f9a', '#a98a4c', '#6f8f63', '#7a6a8a', '#b9b2a0']); g.beginPath(); g.ellipse(r() * w, h * (.36 + r() * .3), 12 + r() * 30, 14 + r() * 26, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    if (!dark) { for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(214,236,232,${.05 + r() * .1})`; g.fillRect(i * w / 8, 0, w / 8, h); } g.fillStyle = 'rgba(232,246,244,.1)'; for (const x of [90, 470, 760]) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 120, 0); g.lineTo(x + 230, 0); g.lineTo(x + 110, h); g.fill(); } }
    for (let i = 0; i < 8; i++) { g.fillStyle = dark ? '#000' : '#1b3431'; g.fillRect(i * w / 8 - 3, 0, 6, h); g.fillStyle = dark ? '#000' : 'rgba(220,238,234,.5)'; g.fillRect(i * w / 8 + 3, 0, 2, h); } g.fillStyle = dark ? '#000' : '#1b3431'; g.fillRect(0, h * .5, w, 5); g.fillStyle = dark ? '#2a2a28' : '#dfe5e3'; g.fillRect(0, 0, 26, h); g.fillStyle = dark ? '#111' : '#9fb0ad'; g.fillRect(26, 0, 6, h); });
  const map = tile(0), em = tile(1); for (const t of [map, em]) t.repeat.set(1 / 9.6, 1 / 3.3); return byNight(new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, vertexColors: true, roughness: .24, metalness: .08, envMapIntensity: .8 }), .0, .62); });
// the square's paving: grey-beige slabs of 90 x 45 cm, no two of quite the same tone. 3.6 m a tile
const PAVE = () => make('pave', () => { const map = canvas(512, 512, (g, w) => { const r = TX.rng(61), a = w / 4, b = w / 8; g.fillStyle = '#77736b'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = 158 + r() * 26, k = r() * 6; for (const q of x < 0 ? [] : y % 2 && x === 3 ? [0, -4] : [0]) { g.fillStyle = `rgb(${v | 0},${v - 3 - k * .4 | 0},${v - 13 - k | 0})`; g.fillRect((x + q + (y % 2) * .5) * a + 1.5, y * b + 1.5, a - 3, b - 3); } } for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? `rgba(60,56,50,${r() * .12})` : `rgba(240,236,226,${r() * .14})`; g.fillRect(r() * w, r() * w, 1 + r() * 2, 1 + r() * 2); } }); map.repeat.set(1 / 3.6, 1 / 3.6); return new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .85, envMapIntensity: .8 }); }), pv = Q => Q.own(PAVE(), { cast: false });
// what is seen of it from below: pale square panels full of small lamps. A little light of its own by day, or it would be a black lid over the square. 2.4 m a tile
const SOFFIT = () => make('soffit', () => { const n = 256, draw = (bg, line, dot) => canvas(n, n, (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, w); g.fillStyle = line; for (const q of [0, w / 2]) { g.fillRect(q, 0, 3, w); g.fillRect(0, q, w, 3); } g.fillStyle = dot; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc((x + .5) * w / 8, (y + .5) * w / 8, 4.2, 0, 7); g.fill(); } }), map = draw('#cfc6b6', '#8d857a', '#f2ece0'), em = draw('#8d8a84', '#5a5854', '#ffffff'); for (const t of [map, em]) t.repeat.set(1 / 2.4, 1 / 2.4); return byNight(new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xfff2e0, vertexColors: true, roughness: .7 }), .5, .42); });
const S0 = H.sheet([
  ['exit', 512, 96, (g, w, h) => { g.fillStyle = '#23282b'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9a63a'; g.fillRect(14, 14, 68, 68); g.fillStyle = '#23282b'; H.word(g, '1', 14, 14, 68, 68, .92, 800); g.fillStyle = '#eef0ee'; H.word(g, '판교역', 96, 0, 190, h, .62, 700); g.fillStyle = '#b9c0c0'; H.word(g, 'Pangyo Station', 290, 0, 214, h, .4, 600); }],
  ['exit2', 512, 96, (g, w, h) => { g.fillStyle = '#23282b'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9a63a'; g.fillRect(14, 14, 68, 68); g.fillStyle = '#23282b'; H.word(g, '2', 14, 14, 68, 68, .92, 800); g.fillStyle = '#eef0ee'; H.word(g, '판교역', 96, 0, 190, h, .62, 700); g.fillStyle = '#b9c0c0'; H.word(g, 'Pangyo Station', 290, 0, 214, h, .4, 600); }],
  ['pylon', 96, 640, (g, w, h) => { g.fillStyle = '#23272a'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9a63a'; H.word(g, '1', 0, 30, w, 84, .95, 800); g.fillStyle = '#eef0ee'; [...'판교역'].forEach((t, i) => H.word(g, t, 0, 150 + i * 76, w, 76, .84, 700)); g.strokeStyle = '#d9a63a'; g.lineWidth = 6; g.beginPath(); g.moveTo(26, 440); g.lineTo(68, 440); g.moveTo(54, 424); g.lineTo(70, 440); g.lineTo(54, 456); g.stroke(); g.fillStyle = '#23272a'; g.fillRect(0, 480, w, 160); }],
  ['train', 128, 128, (g, w) => { g.fillStyle = '#e9ebe8'; g.fillRect(0, 0, w, w); g.fillStyle = '#4b5559'; g.beginPath(); g.roundRect(34, 22, 60, 72, 14); g.fill(); g.fillStyle = '#e9ebe8'; g.fillRect(44, 36, 40, 24); for (const x of [48, 80]) { g.beginPath(); g.arc(x, 78, 5, 0, 7); g.fill(); } g.strokeStyle = '#4b5559'; g.lineWidth = 6; g.beginPath(); g.moveTo(44, 98); g.lineTo(32, 112); g.moveTo(84, 98); g.lineTo(96, 112); g.stroke(); }],
  ['lift', 128, 256, (g, w, h) => { g.fillStyle = '#2b3134'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef0ee'; H.word(g, '승강기', 0, 10, w, 60, .7, 700); g.strokeStyle = '#eef0ee'; g.lineWidth = 7; g.strokeRect(28, 92, 72, 126); for (const [y, s] of [[132, -1], [176, 1]]) { g.beginPath(); g.moveTo(64, y + s * 16); g.lineTo(46, y - s * 6); g.lineTo(82, y - s * 6); g.fill(); } }],
  ['up', 200, 300, (g, w) => { g.fillStyle = '#eceae2'; for (const y of [0, 100, 200]) { g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w, y + 62); g.lineTo(w, y + 100); g.lineTo(w / 2, y + 38); g.lineTo(0, y + 100); g.lineTo(0, y + 62); g.fill(); } }]
]);
let lit = null; const S = () => { const s = S0(); if (!lit) { lit = s; s.mat.emissive = new THREE.Color(0xffffff); s.mat.emissiveMap = s.mat.map; byNight(s.mat, .05, .3); } return s; };   // the boards shine a little after dark

/* ---------- parts ---------- */
// a strip along the way whose edge lines run at (x0, y0) and (x1, y1), each a number or a function of u; seen from its left hand side going from the first to the second. v: its own picture, metres down from the first line
function band(P, K, a, b, x0, y0, x1, y1, L, c, step = P.max, v = null) { const F = v => typeof v === 'function' ? v : () => v, [A, B, D, H] = [x0, y0, x1, y1].map(F), n = Math.max(1, Math.ceil((b - a) / step - .001)), V = v && v.map(F); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), zp = P.z(p), zq = P.z(q); K.quad([A(p), B(p), zp], [D(p), H(p), zp], [D(q), H(q), zq], [A(q), B(q), zq], L, c, V ? [p, V[0](p), p, V[1](p), q, V[1](q), q, V[0](q)] : undefined); } }
const lay = (P, a, b, x0, x1, y, c = WHITE, step) => band(P, pv(P), a, b, x0, y, x1, y, 0, c, step);   // paving along the way
const flat = (Q, X0, X1, F0, F1, y, L, c, K = Q.K) => K.quad([X0, y, Q.z(F0)], [X1, y, Q.z(F0)], [X1, y, Q.z(F1)], [X0, y, Q.z(F1)], L, c);   // level ground on the map
// a round wall, smooth, its picture in metres; out: 1 seen from outside
function round(Q, K, X, F, r0, r1, y0, y1, n, L, c, k = 1) { const z = Q.z(F), o = K.p.length / 3, sl = (r0 - r1) / Math.max(.01, y1 - y0), m = Math.hypot(1, sl); for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = Math.sin(a), e = Math.cos(a), u = a * r0 / k; K.vert(X + e * r0, y0, z - s * r0, e / m, sl / m, -s / m, c, u, -y0 / k, L); K.vert(X + e * r1, y1, z - s * r1, e / m, sl / m, -s / m, c, u, -y1 / k, L); } for (let i = 0; i < n; i++) { const q = o + i * 2; K.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
// the edge of the deck from a to b on the side s: a white kerb that falls away outward, clear glass on it, below it the flank of the tube: green glass, bulging, to the ground where the ring climbs out of it
function flank(P, a, b, s, o = {}) {
  const B = P.H, e = side(s), y = k => u => Y(u) + k, X = k => u => s * (e(u) + k), f = (K, x0, y0, x1, y1, L, c, v) => s > 0 ? band(P, K, a, b, x0, y0, x1, y1, L, c, P.max, v) : band(P, K, a, b, x1, y1, x0, y0, L, c, P.max, v && [v[1], v[0]]);
  if (s > 0) band(P, B, a, b, X(0), y(0), X(0), y(.16), LAMP, C.lamp); else band(P, B, a, b, X(0), y(.16), X(0), y(0), LAMP, C.lamp);   // its inner face is a line of light after dark
  f(B, X(0), y(.16), X(.3), y(.19), W.PLAIN, C.white); f(B, X(.3), y(.19), X(RIM), y(.0), W.PLAIN, C.white); f(B, X(RIM), y(0), X(RIM), y(-.16), W.PLAIN, C.rim);
  if (!o.bare) T.guard(P, a, b, X(.16), y(.17), 1.06, { len: 1.7 });
  const d = u => Math.max(.02, Math.min(depth(u), Y(u) + .03) - .16), low = u => Y(u) - .16 - d(u), k = u => Math.min(1, d(u) / 2.6), gl = P.own(FLANK(), { cast: false }), at = [[0, 0], [.42, .3], [.4, .62], [.1, .87]];
  for (let i = 0; i < 3; i++) { const [p, q] = [at[i], at[i + 1]]; f(gl, X(0) && (u => s * (e(u) + RIM + p[0] * k(u))), u => Y(u) - .16 - d(u) * p[1], u => s * (e(u) + RIM + q[0] * k(u)), u => Y(u) - .16 - d(u) * q[1], 0, WHITE, [u => d(u) * p[1], u => d(u) * q[1]]); }
  f(B, u => s * (e(u) + RIM + .1 * k(u)), u => Y(u) - .16 - d(u) * .87, u => s * (e(u) + RIM - .7 * k(u)), low, W.PLAIN, C.rim);
}
// the deck from a to b: brown boards across the walk, a thin white drain over it now and then, both edges, the lamps' panels below
function deck(P, a, b, o = {}) {
  const K = P.K, y = u => Y(u) + .02, r = TX.rng(Math.round(a * 13 + 7)), n = Math.round((b - a) / 1.2); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), c = mul(C.deck, .84 + r() * .3); K.quad([-left(p), y(p), P.z(p)], [E, y(p), P.z(p)], [E, y(q), P.z(q)], [-left(q), y(q), P.z(q)], G.PLANK, c, [p / 1.2, -left(p) / 1.2, p / 1.2, E / 1.2, q / 1.2, E / 1.2, q / 1.2, -left(q) / 1.2]); }
  for (let u = Math.ceil((a + .5) / 9.6) * 9.6; u < b - 1.4; u += 9.6) K.quad([-left(u), y(u) + .012, P.z(u)], [E, y(u + 1.1) + .012, P.z(u + 1.1)], [E, y(u + 1.22) + .012, P.z(u + 1.22)], [-left(u), y(u + .12) + .012, P.z(u + .12)], G.GRAIN, C.drain);
  for (const s of [-1, 1]) flank(P, a, b, s, { bare: o.bare }); if (Y(b) > 3.4) { const q = Math.max(a, [...Array(40)].map((_, i) => a + (b - a) * i / 40).find(u => Y(u) > 3.4) ?? a), so = P.own(SOFFIT(), { cast: false }), lo = u => Y(u) - .03 - depth(u) + .03; band(P, so, q, b, u => E + RIM - .7, lo, u => -(left(u) + RIM - .7), lo, 0, WHITE, P.max, [u => E, u => -left(u)]); }
}
// a leg of the ring: thick, dark, leaning, a white collar where it meets the belly
function leg(Q, X, F, y1, dx = 0, df = 0, r = .58) { const z = Q.z(F), p = t => [X + dx * (1 - t), y1 * t, z - df * (1 - t)]; Q.H.rod(p(-.01), p(1), r, W.PLAIN, C.col, 14); Q.H.rod(p(1 - .42 / y1), p(1), r * 1.14, W.PLAIN, C.white, 14); }
// a skylight: a white ring, green glass in it, its lid tilted
function skylight(Q, x, u, y, r, tilt = .16) { const { H: B } = Q; round(Q, B, x, u, r, r * .95, y, y + .56, 20, W.PLAIN, C.white); const z = Q.z(u), g = mul(C.glass, 1.05), n = 20, p = (q, h) => i => { const a = i / n * TAU; return [x + Math.cos(a) * q, h + Math.sin(a) * tilt * q, z - Math.sin(a) * q]; }, A = p(r * .95, y + .56), D = p(r * .8, y + .6); for (let i = 0; i < n; i++) B.quad(A(i), A(i + 1), D(i + 1), D(i), W.PLAIN, C.white); const c = [x, y + .78, z]; for (let i = 0; i < n; i += 2) B.quad(c, D(i), D(i + 1), D(i + 2), PANE, mul(g, .9 + (i % 4) * .06)); }
// a clover-shaped cage of upright rods round a duct
function clover(Q, x, u, y, c, h = 2.4, R0 = 1.25) { const { H: B, D } = Q, z = Q.z(u), n = Q.mob ? 30 : 45, at = i => { const a = i / n * TAU, r = R0 * (1 + .2 * Math.cos(a * 3)); return [x + Math.cos(a) * r, z - Math.sin(a) * r]; }; for (let i = 0; i < n; i++) { const [a, b] = at(i), [e, f] = at(i + 1); D.box(a - .035, a + .035, y, y + h, b - .035, b + .035, W.PLAIN, c, 'FBRL'); for (const q of [.06, h]) B.rod([a, y + q, b], [e, y + q, f], .05, W.PLAIN, c, 4); } round(Q, B, x, u, R0 * .66, R0 * .66, y, y + h * .92, 10, W.PLAIN, mul(C.grey, .7)); }
// a bed of dry grass and low shrubs with a pale rim; pts: its corners on the map, h: the rim's height
function bed(Q, pts, h = .34, o = {}) {
  const { H: B, K, L } = Q, r = TX.rng(Math.round(pts[0][0] * 7 + pts[0][1] * 13 + 900)), n = pts.length, area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - p[1] * q[0]; }, 0), V = area > 0 ? pts : [...pts].reverse(), y = o.y || 0, m = [0, 1].map(k => V.reduce((s, p) => s + p[k], 0) / n), t = .16, inn = V.map(p => p.map((v, k) => v + (m[k] - v) * Math.min(.4, t * 2 / Math.hypot(p[0] - m[0], p[1] - m[1]))));
  for (let i = 0; i < n; i++) { const p = V[i], q = V[(i + 1) % n], a = inn[i], b = inn[(i + 1) % n]; B.quad([p[0], y, Q.z(p[1])], [q[0], y, Q.z(q[1])], [q[0], y + h, Q.z(q[1])], [p[0], y + h, Q.z(p[1])], W.STONE, C.pale); B.quad([p[0], y + h, Q.z(p[1])], [q[0], y + h, Q.z(q[1])], [b[0], y + h, Q.z(b[1])], [a[0], y + h, Q.z(a[1])], W.PLAIN, C.pale); }
  for (let i = 1; i < n - 1; i++) { const q = [V[0], V[i], V[i + 1]].map(p => [p[0], y + h - .05, Q.z(p[1])]); K.quad(q[0], q[1], q[2], q[2], G.GRASS, C.soil); }
  const N = Math.round(Math.abs(area) / 2 * (o.dens ?? 2.4)), pick = () => { const i = 1 + Math.floor(r() * (n - 2)); let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; } return [0, 1].map(k => inn[0][k] + (inn[i][k] - inn[0][k]) * a + (inn[i + 1][k] - inn[0][k]) * b); };
  for (let i = 0; i < N; i++) { const [X, F] = pick(), v = .7 + r() * .4, k = r(); k < .72 ? L.tuft(X, y + h - .08, Q.z(F), .7 + r() * .5, .5 + r() * .5, 4, [1.05 * v, .86 * v, .52 * v], r, .3) : L.dome(X, y + h + .12, Q.z(F), .5, .42, .5, 9, 1, .4, r, { base: -.4, seg: 5, ring: 2, tint: k < .86 ? [.8, .72, .42] : [.66, .8, .44] }); }
}
// a street lamp of the square: a slim dark post, two flat arms
function lamp(Q, X, F, y = 0, along = 0) { const { H: B, D } = Q, z = Q.z(F), h = 5.2; B.rod([X, y, z], [X, y + h, z], .06, W.PLAIN, C.black, 7, .045); const a = along ? [0, 1] : [1, 0]; for (const s of [-1, 1]) { const x0 = X + a[0] * s * .1, x1 = X + a[0] * s * 1, f0 = F + a[1] * s * .1, f1 = F + a[1] * s; B.box(Math.min(x0, x1) - .05, Math.max(x0, x1) + .05, y + h - .08, y + h, Q.z(Math.max(f0, f1)) - .05, Q.z(Math.min(f0, f1)) + .05, W.PLAIN, C.black, 'FBRLT'); D.box(X + a[0] * s * .75 - .12, X + a[0] * s * .75 + .12, y + h - .1, y + h - .08, Q.z(F + a[1] * s * .75) - .12, Q.z(F + a[1] * s * .75) + .12, LAMP, C.lamp, 'D'); } }
const cube = (Q, X, F, y = 0) => Q.box(Q.H, X, F, .24, .24, y, y + .44, W.STONE, C.black);
const plant = (Q, X, F, s = 1, kind = 0, y = 0) => H.tree(Q, X, F, s, kind, y);

/* ================= the square ================= */
const PYR = [16.4, 19], HOLE = 8.4, DRUM = [-14.5, 66.2];   // the pyramid's middle, half the side of the sunken yard it stands in; the round tower
// a house over the stairs to the trains: a foot of granite, green glass, a flat white roof, its mouth toward the rider
function exit(Q, x0, x1, f0, f1, id) {
  const { H: B, D, K } = Q, h = 3.3, z0 = Q.z(f1), z1 = Q.z(f0), xs = (x0 + x1) / 2, n = Math.round((f1 - f0) / 1.6), gl = Q.own(FLANK(), { cast: false }), dark = hex('#30393b');
  for (const [x, s] of [[x0, 'L'], [x1, 'R']]) { B.box(x - .14, x + .14, 0, .82, z0, z1, W.STONE, C.granite, 'FBRLT'); const q = s === 'R' ? [[x, .82, z1], [x, .82, z0], [x, h, z0], [x, h, z1]] : [[x, .82, z0], [x, .82, z1], [x, h, z1], [x, h, z0]], u0 = .6, u1 = u0 + f1 - f0; gl.quad(...q, 0, [.8, 1, .95], s === 'R' ? [u0, 2.5, u1, 2.5, u1, .3, u0, .3] : [u1, 2.5, u0, 2.5, u0, .3, u1, .3]); for (let i = 0; i <= n; i++) { const z = lerp(z1, z0, i / n); D.box(x - .05, x + .05, .82, h, z - .04, z + .04, W.PLAIN, dark, 'FBRL'); } }
  B.box(x0, x1, 0, h, z0 - .1, z0, W.STONE, C.granite, 'FB'); B.box(x0 - .5, x1 + .5, h, h + .34, z0 - .5, z1 + 1.1, W.PLAIN, C.white, 'FBRLTD'); D.box(x0 + .3, x1 - .3, h - .03, h - .01, z0 + .4, z1 - .2, GLOW, C.lamp, 'D');
  // the mouth: steps going down into the light, a handrail in the middle
  K.quad([x0 + .14, .015, z1 + .3], [x1 - .14, .015, z1 + .3], [x1 - .14, .015, z0], [x0 + .14, .015, z0], G.GRAIN, [.045, .05, .05]); for (let i = 0; i < 7; i++) flat(Q, x0 + .16, x1 - .16, f0 + i * .34, f0 + i * .34 + .28, .03, G.GRAIN, mul(C.stone, .95 - i * .13)); B.quad([x0 + .14, 0, z0 + 3], [x1 - .14, 0, z0 + 3], [x1 - .14, h, z0 + 3], [x0 + .14, h, z0 + 3], W.PLAIN, [.1, .12, .11]);
  B.box(x0 - .1, x1 + .1, h - .62, h, z1 - .06, z1 + .04, W.PLAIN, C.black, 'FBRLD'); H.sign(Q, S, id, Q.frame(0, xs, f0 - .05), 0, h - .58, Math.min(3.1, x1 - x0), .56, .03); D.rod([xs, 0, z1 - .2], [xs, .95, z1 - .2], .03, W.PLAIN, HC.zinc, 5); D.rod([xs, .95, z1 - .2], [xs, .3, z1 - 2.4], .03, W.PLAIN, HC.zinc, 5);
}
// the low pyramid of glass over the hall below, in a yard sunk into the square: pale rim, clear rail
function pyramid(Q, far) {
  const { K, H: B } = Q, [cx, cf] = PYR, h = HOLE, y0 = -1.1, r = TX.rng(9), z = Q.z(cf); flat(Q, cx - h, cx + h, cf - h, cf + h, y0, G.SLAB, C.granite); for (const [a, b, s] of [[[-h, -h], [h, -h], 0], [[h, -h], [h, h], 1], [[h, h], [-h, h], 2], [[-h, h], [-h, -h], 3]]) B.quad([cx + b[0], y0, z - b[1]], [cx + a[0], y0, z - a[1]], [cx + a[0], .4, z - a[1]], [cx + b[0], .4, z - b[1]], W.STONE, C.stone);
  const w = .85; for (const [x0, x1, f0, f1] of [[-h - w, h + w, -h - w, -h], [-h - w, h + w, h, h + w], [-h - w, -h, -h, h], [h, h + w, -h, h]]) B.box(cx + x0, cx + x1, 0, .4, z - f1, z - f0, W.STONE, C.pale, 'FBRLT');
  if (!far) { for (const s of [-1, 1]) { T.guard(Q, cf - h - .4, cf + h + .4, cx + s * (h + .4), .4, 1, { len: 2 }); T.guardX(Q, cx - h - .4, cx + h + .4, cf + s * (h + .4), .4, 1); } }
  // four faces of small panes, no two of quite the same green, white bars between
  const a = 6.9, top = 3.2, b0 = -.35, n = 7, pt = (k, i, j) => { const t = j / n, e = a * (1 - t), x = (i / n * 2 - 1) * a, q = clamp(x, -e, e), p = [[q, -e], [e, q], [-q, e], [-e, -q]][k]; return [cx + p[0], lerp(b0, top, t), z - p[1]]; };
  for (let k = 0; k < 4; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const A = pt(k, i, j), D = pt(k, i + 1, j), e = pt(k, i + 1, j + 1), f = pt(k, i, j + 1); if (Math.hypot(A[0] - D[0], A[2] - D[2]) < .05) continue; const v = .86 + r() * .3 + j * .03; B.quad(A, D, e, f, W.PLAIN, [.3 * v, .47 * v, .42 * v]); }
  for (let k = 0; k < 4; k++) { for (let j = 0; j <= n; j++) { const e = a * (1 - j / n), y = lerp(b0, top, j / n) + .02, c = [[-e, -e], [e, -e], [e, e], [-e, e]], p = c[k], q = c[(k + 1) % 4]; if (e > .1) B.rod([cx + p[0], y, z - p[1]], [cx + q[0], y, z - q[1]], j ? .035 : .09, W.PLAIN, C.white, 4); } for (let i = 1; i < n; i++) { const x = (i / n * 2 - 1) * a, t = 1 - Math.abs(x) / a, e = Math.abs(x), p = [[x, -a], [a, x], [-x, a], [-a, -x]][k], q = [[x, -e], [e, x], [-x, e], [-e, -x]][k]; B.rod([cx + p[0], b0 + .02, z - p[1]], [cx + q[0], lerp(b0, top, t) + .02, z - q[1]], .03, W.PLAIN, C.white, 4); } const c = [[-a, -a], [a, -a], [a, a], [-a, a]][k]; B.rod([cx + c[0], b0, z - c[1]], [cx, top + .03, z], .06, W.PLAIN, C.white, 5); }
}
// the second tube: silver diamonds, one long window pointed at both ends, thick leaning legs. It leaves the round tower and runs off into the houses on the left
const TUBE = [[-14.5, 66], [-19.5, 60.5], [-28, 57.2], [-39, 56.4], [-50, 58.6], [-62, 64]].map(([x, f]) => new THREE.Vector3(x, 0, f)), CURVE = new THREE.CatmullRomCurve3(TUBE, false, 'centripetal');
function whale(Q) {
  const M = LM.mats(), sk = Q.own(M.skin, {}), gl = Q.own(FLANK(), {}), n = Q.mob ? 16 : 24, m = Q.mob ? 14 : 20, L = CURVE.getLength(), wd = 3.3, hh = 2.7, yc = 5.8, st = i => { const t = i / n, p = CURVE.getPointAt(t), d = CURVE.getTangentAt(t); return [p.x, p.z, d.z, -d.x]; }, pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), sec = a => [wd * pw(Math.cos(a), .8), hh * pw(Math.sin(a), .8)], nor = a => { const c = pw(Math.cos(a), 1.2) / wd, s = pw(Math.sin(a), 1.2) / hh, l = Math.hypot(c, s) || 1; return [c / l, s / l]; };
  { const o = sk.p.length / 3, K = sk; for (let i = 0; i <= n; i++) { const [X, F, nx, nf] = st(i); for (let j = 0; j <= m; j++) { const a = j / m * TAU - Math.PI / 2, [x, y] = sec(a), [p, q] = nor(a); K.vert(X + nx * x, yc + y, Q.z(F + nf * x), nx * p, q, -nf * p, WHITE, L * i / n / 6.4, -j / m * 18 / 4.8, 0); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; K.i.push(a, b + 1, b, a, a + 1, b + 1); } }
  // the window, on the side of the square (left as the tube runs): it lies a hair proud of the metal, in a dark reveal
  const N = Q.mob ? 18 : 26, t0 = .1, t1 = .86, on = (t, dy, out) => { const p = CURVE.getPointAt(t), d = CURVE.getTangentAt(t), x = -(wd * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(dy / hh), 2.5)), .4) + out); return [p.x + d.z * x, yc + dy, Q.z(p.z - d.x * x)]; }, tall = i => 1.12 * Math.pow(Math.sin(Math.PI * clamp(i / N, 0, 1)), .55), mid = i => .15 - .1 * i / N;
  for (let i = 0; i < N; i++) { const a = lerp(t0, t1, i / N), b = lerp(t0, t1, (i + 1) / N), p = tall(i), q = tall(i + 1), u0 = L * a, u1 = L * b; for (const [e, f] of [[-1, 0], [0, 1]]) gl.quad(on(b, mid(i + 1) + e * q, .03), on(a, mid(i) + e * p, .03), on(a, mid(i) + f * p, .03), on(b, mid(i + 1) + f * q, .03), 0, [.42, .5, .58], [u1, 1.55 - e * q, u0, 1.55 - e * p, u0, 1.55 - f * p, u1, 1.55 - f * q]);
    for (const [e, c] of [[1, hex('#20262a')], [-1, hex('#c9d0d3')]]) Q.H.quad(...(e > 0 ? [on(b, mid(i + 1) + q, .045), on(a, mid(i) + p, .045), on(a, mid(i) + p + .13, .05), on(b, mid(i + 1) + q + .13, .05)] : [on(b, mid(i + 1) - q - .1, .05), on(a, mid(i) - p - .1, .05), on(a, mid(i) - p, .045), on(b, mid(i + 1) - q, .045)]), W.PLAIN, c); }
  for (const [t, s] of [[.3, 1], [.52, -1], [.76, 1]]) { const p = CURVE.getPointAt(t), d = CURVE.getTangentAt(t); leg(Q, p.x + d.z * .9 * s, p.z - d.x * .9 * s, yc - hh + .25, d.z * 1.1 * s, -d.x * 1.1 * s, .5); }
}
// all of the square as it lies on the map. far: how it is seen again from the ring (js/bend.js shows only what is before the rider: so it hangs on the way twice)
function square(Q, far) {
  const { K, H: B, D } = Q, [cx, cf] = PYR, h = HOLE, X0 = -62, X1 = 66;
  for (const [a, b, e, f] of [[X0, cx - h, 0, 84.5], [cx + h, X1, 0, 84.5], [cx - h, cx + h, 0, cf - h], [cx - h, cx + h, cf + h, 84.5]]) flat(Q, a, b, e, far && f > 80 ? 73.2 : f, 0, 0, WHITE, pv(Q));
  // dark paving with thin pale lines on the left; the yellow line for those who cannot see, round its corners
  flat(Q, -40, -5.6, 27, 60, .012, 0, DK, pv(Q)); for (let F = 29.4; F < 60; F += 2.4) flat(Q, -40, -5.6, F, F + .14, .022, G.GRAIN, C.stripe);
  for (const [a, b, e, f] of [[4.05, 4.35, 0, 70], [4.35, 8, 34, 34.3], [-16, 4.05, 31, 31.3], [4.35, 8, 47, 47.3]]) flat(Q, a, b, e, f, .024, G.GRAIN, C.yel);
  pyramid(Q, far); whale(Q); exit(Q, 8, 12.4, 45, 55, 'exit'); exit(Q, -20.4, -16.2, 20, 29, 'exit2');
  { const M = LM.mats(), gl = new FC.Build(), wh = new FC.Build(); LM.drum(DRUM[0], -DRUM[1], 0, 10, gl, wh, 3); for (const m of [gl.mesh(M.glass, false, false), wh.mesh(M.white, false, false)]) Q.add.push(m); }
  // beds, lamps, seats, young trees
  bed(Q, [[-6.4, 8], [-6.4, 17.5], [-14, 12]], .34); bed(Q, [[6.4, 35], [15.5, 38], [6.4, 42]], .34); bed(Q, [[-6.3, 42], [-6.3, 53], [-12.4, 49]], .34); bed(Q, [[33, 14], [40, 20], [33, 36]], .34);
  for (const [X, F, s] of [[-11.6, 12.2, .72], [10, 38.2, .7], [35.4, 23, .95], [33, 46, 1], [-24, 13, .95], [-33, 9, 1], [38, 60, 1.1], [28, 58, .95]]) plant(Q, X, F, s); for (const [X, F] of [[5.7, 33], [-6.1, 27], [5.7, 57.6], [-6.4, 56], [30.6, 38]]) lamp(Q, X, F);
  // the low wall of stone with a garden on it, by the ring
  B.box(8.6, 20, 0, 2.7, Q.z(69), Q.z(62), W.STONE, C.beige, 'FBRLT'); B.box(8.4, 20.2, 2.7, 2.86, Q.z(69.2), Q.z(61.8), W.PLAIN, C.pale, 'FBRLT'); { const r = TX.rng(5); for (let X = 9.4; X < 19.6; X += 1.1) for (const F of [63, 65.5, 68]) Q.L.dome(X, 3, Q.z(F), .75, .5, .8, 9, 1, .45, r, { base: -.3, seg: 5, ring: 2, tint: [.7, .85, .5] }); }
  if (far) return; for (const [X, F] of [[6, 43.4], [6.7, 43.9], [-6.9, 22], [-6.9, 23.4], [6, 59], [6.6, 60]]) cube(Q, X, F);
  // the exit's post by the way: dark, its head lit
  { const X = 6.3, F = 5.2, z = Q.z(F); B.box(X - .3, X + .3, 0, 4.4, z - .3, z + .3, W.PLAIN, C.black, 'FBRL'); B.box(X - .3, X + .3, 4.4, 5, z - .3, z + .3, LAMP, hex('#e9ebe8'), 'FBRLT'); H.sign(Q, S, 'pylon', Q.frame(0, X, F - .3), 0, .55, .58, 3.8, .015); H.sign(Q, S, 'train', Q.frame(0, X, F - .3), 0, 4.42, .56, .56, .015); }
  // the lift beside it: green glass in a dark frame
  { const x = -7.6, F = 20 - 14.6, z = Q.z(F); B.box(x - 1.1, x + 1.1, .3, 3, z - 1.1, z + 1.1, PANE, mul(C.glass, 1), 'FBRL'); B.box(x - 1.2, x + 1.2, 0, .3, z - 1.2, z + 1.2, W.STONE, C.granite, 'FBRLT'); B.box(x - 1.25, x + 1.25, 3, 3.25, z - 1.25, z + 1.25, W.PLAIN, C.black, 'FBRLTD'); for (const a of [-1.1, 1.1]) for (const b of [-1.1, 1.1]) B.box(x + a - .07, x + a + .07, 0, 3, z + b - .07, z + b + .07, W.PLAIN, C.black, 'FBRL'); H.sign(Q, S, 'lift', Q.frame(0, x + .55, F - 1.12), 0, 1.3, .5, 1, .02); }
}
const O = (x0, x1, f0, f1, h, seed, fam) => { FC.init(false); return FC.office([x0, -f1, x1, -f1, x1, -f0, x0, -f0], h, seed, fam, { rich: false, out: 1.4 }); }, FT = (x0, x1, f0, f1, h, seed, v) => FC.flats([x0, -f1, x1, -f1, x1, -f0, x0, -f0], h, seed, v, false).g;
// the houses to both sides of the square: they are seen from it and again from the ring
const beside = Q => [O(-80, -46, 2, 34, 48, 71, 'sky'), O(44, 72, 14, 48, 44, 72, 'navy')];
function entry(P) {
  P.floor(0, .5, -6, 6, .015, G.GRAIN, C.pale); MAP.build(P, 0, 84, Q => { square(Q, 0); towers(Q, beside(Q)); }, { show: u => u < UNDER, recv: true, cast: true });
  P.hard(10.2, 50, 2.3, 5.2, 0, 3.4, 'wall'); P.hard(6.3, 5.2, .32, .32, 0, 5, 'pole');
}

/* ================= 66 to 176: under the ring, up onto it and round ================= */
const MID = (() => { const [a, b] = [112, 143].map(u => MAP.at(u)), n = a => [Math.cos(a[2]), -Math.sin(a[2])], p = n(a), q = n(b), d = p[0] * q[1] - p[1] * q[0], t = ((b[0] - a[0]) * q[1] - (b[1] - a[1]) * q[0]) / d; return [a[0] + p[0] * t, a[1] + p[1] * t]; })();   // the middle of the curl on the map
function curl(P, a, b) {
  deck(P, Math.max(a, 84), b); lay(P, Math.max(a, 83), b, -26, 6.5, 0, WHITE, 3); lay(P, Math.max(a, 96), b, -60, -26, 0, WHITE, 6);
  // on the terrace: skylights, a cage round a duct, a bed of grass, a seat
  const on = (x, u, f) => { if (u > a && u <= b) f(x, u, Y(u) + .02); };
  on(-7, 107, (x, u, y) => skylight(P, x, u, y, 1.7)); on(-7.3, 113, (x, u, y) => skylight(P, x, u, y, 1.2)); on(-7.5, 121, (x, u, y) => clover(P, x, u, y, C.white)); on(-6.9, 131, (x, u, y) => skylight(P, x, u, y, 1.9)); on(-7.4, 138, (x, u, y) => clover(P, x, u, y, C.red, 2.2, 1.05)); on(-7, 146, (x, u, y) => skylight(P, x, u, y, 1.5));
}
const ring1 = P => { curl(P, 66, 126); town(P); };
function ring2(P) {
  curl(P, 126, 176); for (const [X, F, dx, df] of [[MAP.at(136)[0] - 2, MAP.at(136)[1], 1.2, 0], [MAP.at(150)[0], MAP.at(150)[1] + 1, .6, -1], [15.5, LANE + 1.6, .8, 1], [13, LANE - 2.2, .8, -1]]) MAP.build(P, 126, 172, Q => leg(Q, X, F, 3.2, dx, df), { cast: true });
  // in the middle of the circle young trees in a round bed: it hangs on the curl's end, from there on it is seen last
  MAP.build(P, 100, 176, Q => { const [X, F] = MID, z = Q.z(F); pv(Q).disc(X, .004, z, 11, 0, C.pave, 24); round(Q, Q.H, X, F, 4.4, 4.4, 0, .42, 24, W.STONE, C.pale); Q.K.disc(X, .4, z, 4.35, G.GRASS, C.soil, 24); const r = TX.rng(17); for (let i = 0; i < 46; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 4; Q.L.tuft(X + Math.cos(a) * q, .36, z + Math.sin(a) * q, .8, .55 + r() * .5, 4, [1.02, .84, .5], r, .3); } });
  for (const [dx, df, s] of [[0, 1.6, 1.15], [-2.4, -1, .95], [2.3, -1.4, 1.05]]) { const [x, u] = MAP.from(MID[0] + dx, MID[1] + df, 126, 172); H.tree(P, x, u, s, 0, .3); }
  below(P);
}
// the town round the ring, on the map
function town(P) {
  MAP.build(P, 84, 150, Q => { towers(Q, [O(-34, 14, 146, 172, 46, 11, 'navy'), O(28, 52, 134, 156, 66, 12, 'teal'), O(50, 76, 88, 118, 74, 13, 'check'), FT(58, 74, 58, 74, 58, 14, 1)]); flat(Q, 40, 120, 60, 200, -.02, 0, WHITE, pv(Q)); for (const [X, F, s] of [[8, 126, 1.2], [16, 130, 1.1], [24, 127, 1.3], [33, 123, 1.1], [41, 116, 1.2], [46, 107, 1.1]]) plant(Q, X, F, s); });
}
// the square and the offices one has come from (js/rooms/offices.js), once the rider is up
function below(P) {
  MAP.build(P, 146, 188, Q => { square(Q, 1); flat(Q, -60, 60, -11, 0, .0, G.ASPH, hex('#5a5b5e')); flat(Q, -60, 70, -98, -11, -.01, 0, WHITE, pv(Q)); flat(Q, -5.4, 5.4, -34, -11, .0, G.WEAVE, hex('#a9705c'));
    const up = O(-10.6, 14.6, -28.7, -11.5, 24, 351, 'teal'); for (const m of (up.g || up).children) m.geometry.translate(0, 10.6, 0); towers(Q, [...beside(Q), up, O(14.6, 43.7, -65.7, -11.5, 57, 351, 'teal'), O(-28.3, -11.7, -39.7, -12.7, 63, 357, 'band'), FT(-2, 30, -112, -98, 54, 21, 2)]); }, { show: u => u >= UNDER });
}

/* ================= 176 to 222: over the open court, from one stretch of the ring to the next ================= */
// where a stretch ends the tube is closed by a pane in a white frame; a strip of yellow studs before the edge
function close(P, u, s) {
  const { H: B } = P, y = Y(u), z = P.z(u), d = depth(u), gl = P.own(FLANK(), { cast: false }), w = E + RIM, pts = [[w, -.05], [w + .42, -.16 - d * .3], [w + .4, -.16 - d * .62], [w + .1, -.16 - d * .87], [w - .7, -d]]; for (let i = 0; i < 4; i++) { const [p, q] = [pts[i], pts[i + 1]], Q = [[-q[0], y + q[1], z], [q[0], y + q[1], z], [p[0], y + p[1], z], [-p[0], y + p[1], z]], t = [-q[0], -q[1], q[0], -q[1], p[0], -p[1], -p[0], -p[1]]; s > 0 ? gl.quad(Q[1], Q[0], Q[3], Q[2], 0, WHITE, t) : gl.quad(...Q, 0, WHITE, t); }
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) B.rod([e * pts[i][0], y + pts[i][1], z], [e * pts[i + 1][0], y + pts[i + 1][1], z], .13, W.PLAIN, C.white, 6); B.rod([-w, y - .05, z], [w, y - .05, z], .13, W.PLAIN, C.white, 6); B.rod([-w + .7, y - d, z], [w - .7, y - d, z], .13, W.PLAIN, C.white, 6);
  P.floor(s > 0 ? u - .75 : u + .1, s > 0 ? u - .1 : u + .75, -E, E, y + .034, G.GRAIN, C.yel); for (const e of [-1, 1]) { B.rod([e * (E + .16), y + .16, z], [e * (E + .16), y + 1.36, z], .07, W.PLAIN, C.white, 8); B.rod([e * (E + .16), y + 1.2, z], [e * (E + .16), y + 1.3, z], .085, GLOW, C.lamp, 8); }
}
// the steel handrail inside the glass, right where it can be ridden (rails, below)
function handrail(P, a, b, h, x = 3.6) {
  const st = T.own(P, T.mat.steel(), {}), m = Math.round((b - a) / 2.1), at = i => lerp(a, b, i / m), top = i => [x, Y(at(i)) + h, P.z(at(i))]; for (let i = 0; i <= m; i++) { st.rod([x, Y(at(i)), P.z(at(i))], top(i), .028, 0, C.rim, 5); if (i < m) st.rod(top(i), top(i + 1), .04, 0, C.rim, 7); }
}
function court(P) {
  const { K, H: B, D } = P, [a, b] = [GAP[0] + .15, GAP[1] - .15], y = Y(200), across = (x0, x1, u0, u1, h, L, c) => K.quad([x0, h, P.z(u0)], [x1, h, P.z(u0)], [x1, h, P.z(u1)], [x0, h, P.z(u1)], L, c);
  deck(P, 176, a); deck(P, b, 222); handrail(P, 178, 194, .9); close(P, a, 1); close(P, b, -1); H.mark(P, S, 'up', 0, 192.4, 2.6, 3.9, y + .05);
  // its ground: the square goes on under the ring, dark with thin lines, to the trees and the street behind
  lay(P, 176, 222, -4.2, 62, 0); lay(P, 186, 222, -30, -4.2, -.012); lay(P, 196, 212, -3.6, 26, .012, DK); for (let x = -1.2; x < 26; x += 2.4) across(x, x + .14, 196, 212, .022, G.GRAIN, C.stripe); across(62, 96, 176, 222, -.02, G.ASPH, hex('#5a5b5e'));
  // round beds in the court, seats round them
  for (const [x, u, r0] of [[0, 203.5, 2.3], [11, 200, 2], [12, 209, 2.2], [24, 204, 2.4]]) { round(P, B, x, u, r0, r0, 0, .44, 20, W.STONE, C.pale); K.disc(x, .4, P.z(u), r0 - .02, G.GRASS, C.soil, 20); for (let i = 0; i < 16; i++) { const t = P.r() * TAU, q = Math.sqrt(P.r()) * (r0 - .4); P.L.tuft(x + Math.cos(t) * q, .36, P.z(u) + Math.sin(t) * q, .7, .5 + P.r() * .4, 4, [1.02, .84, .5], P.r, .3); } if (x) H.tree(P, x, u, .95, 0, .4); else P.L.dome(x, .8, P.z(u), 1.2, .8, 1.2, 26, 6, .5, P.r, { base: -.4, seg: 7, ring: 3 }); }
  for (let x = 36; x < 60; x += 8) for (const u of [184, 198, 212]) H.tree(P, x, u, 1.1, 0, 0); for (const [x, u] of [[8, 196], [8, 213], [18, 205]]) lamp(P, x, u); for (const [x, u] of [[4, 201], [4, 202], [15, 204], [16, 206], [7, 205]]) cube(P, x, u);
  for (const [x, u, s] of [[2.4, 190, 1], [-2.4, 190, -1], [2.4, 216, 1], [-2.4, 216, -1]]) { const z = P.z(u); P.H.rod([x + s * .9, 0, z], [x, 3.2, z], .56, W.PLAIN, C.col, 14); P.H.rod([x + s * .1, 2.8, z], [x, 3.2, z], .64, W.PLAIN, C.white, 14); }
}

/* ================= 222 to 322: round the lift house, down the stairs, the store's square ================= */
const LIFT = [-8, 239];   // x and u of the lift house on the terrace
function corner(P) {
  const { H: B, D } = P, y = Y(240) + .02, [x, u] = LIFT, r0 = 2.7, gl = P.own(FLANK(), { cast: false }); deck(P, 222, 262); for (const [e, v] of [[0, 228], [0, 250]]) { const z = P.z(v); B.rod([e - 1.6, 0, z], [e - .4, 3.2, z], .56, W.PLAIN, C.col, 14); B.rod([e - .55, 2.8, z], [e - .4, 3.2, z], .64, W.PLAIN, C.white, 14); }
  // the lift house: a round wall of dark glass, a flat white lid that stands out over it
  round(P, gl, x, u, r0, r0, y, y + 3.1, 28, 0, [.5, .56, .56]); round(P, B, x, u, r0 + .03, r0 + .03, y, y + .22, 28, W.PLAIN, C.rim); round(P, B, x, u, r0 + .7, r0 + .7, y + 3.1, y + 3.5, 28, W.PLAIN, C.white); P.H.disc(x, y + 3.5, P.z(u), r0 + .7, W.PLAIN, C.white, 28); { const n = 28, z = P.z(u), p = (q, i) => { const a = i / n * TAU; return [x + Math.cos(a) * q, y + 3.1, z - Math.sin(a) * q]; }; for (let i = 0; i < n; i++) B.quad(p(r0, i), p(r0, i + 1), p(r0 + .7, i + 1), p(r0 + .7, i), W.PLAIN, C.rim); }
  P.on(P.frame(-1, x + r0 - .02, u, y), () => { B.box(-1.05, 1.05, 0, 2.3, -.3, .08, W.PLAIN, C.white, 'FRLT'); B.box(-.9, .9, 0, 2.16, 0, .1, PANE, mul(C.dglass, 1.4), 'F'); D.box(-.02, .02, 0, 2.16, .1, .115, W.PLAIN, HC.zinc, 'F'); }); H.sign(P, S, 'lift', P.frame(-1, x + r0 - .02, u, y), 1.45, 1.1, .4, .8, .1);
  skylight(P, -8.2, 231.2, y, 1.2); skylight(P, -7.8, 247.4, y, 1.45); clover(P, -9.6, 251.4 - 17, y, C.white, 2.2, .8);
  // ground: the outer side, and what lies inside the corner
  lay(P, 222, 262, -60, 5, 0, WHITE, 4); MAP.build(P, 214, 262, Q => { flat(Q, LEG3 + 4, X4(222), LANE + 4, LANE + 26, .0, 0, WHITE, pv(Q)); });
  // west of it: the town
  MAP.build(P, 218, 262, Q => { towers(Q, [O(LEG3 - 52, LEG3 - 28, LANE - 26, LANE + 2, 58, 31, 'check'), O(LEG3 - 50, LEG3 - 30, LANE + 12, LANE + 34, 34, 32, 'band'), FT(LEG3 - 48, LEG3 - 34, LANE - 72, LANE - 36, 58, 33, 3)]); for (const [X, F, s] of [[-14, -16, 1.2], [-20, -8, 1.1], [-22, 2, 1.2], [-21, 12, 1.1], [-6, -20, 1.1], [4, -22, 1.1]]) plant(Q, LEG3 + X, LANE + F, s); });
}
function stairs(P) {
  const { K, H: B, D, L, r } = P, [a, b] = STAIR, n = 38, wide = E;   // steps of 17 cm
  for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), y = Y(q) + .02, z0 = P.z(p), z1 = P.z(q); K.quad([-wide, y, z0], [wide, y, z0], [wide, y, z1], [-wide, y, z1], G.GRAIN, mul(C.stone, .95 + (i % 2) * .06)); K.quad([-wide, y + .004, z1 + .08], [wide, y + .004, z1 + .08], [wide, y + .004, z1], [-wide, y + .004, z1], G.GRAIN, mul(C.dark, .8)); }
  P.floor(a - .6, a - .02, -E, E, Y(a) + .035, G.GRAIN, C.yel); P.floor(b + .1, b + .7, -E, E, .03, G.GRAIN, C.yel);
  for (const s of [-1, 1]) { const f = (x0, y0, x1, y1, c) => s > 0 ? band(P, B, a, b, s * x0, y0, s * x1, y1, W.PLAIN, c) : band(P, B, a, b, s * x1, y1, s * x0, y0, W.PLAIN, c), y = k => u => Y(u) + k; f(E, y(.3), E + .4, y(.3), C.white); s > 0 ? band(P, B, a, b, E, y(-.2), E, y(.3), W.PLAIN, C.white) : band(P, B, a, b, -E, y(.3), -E, y(-.2), W.PLAIN, C.white); f(E + .4, y(.3), E + .4, y(-.2), C.white); T.guard(P, a, b, s * (E + .2), y(.3), .95, { len: 1.7 });
    // beds that go down with it, step by step, grass and clipped shrubs in them
    for (let i = 0; i < 6; i++) { const p = lerp(a, b, i / 6), q = lerp(a, b, (i + 1) / 6), h = Y(q) + .12, [e, g] = s > 0 ? [E + .4, E + 3.8] : [-E - 3.8, -E - .4]; B.box(e, g, 0, h, P.z(q), P.z(p), W.STONE, C.beige, 'FBRLT'); if (h < .3) continue; for (let u = p + .4; u < q - .1; u += .8) for (const t of [.25, .75]) { const x = lerp(e, g, t), v = .8 + r() * .3; (i + (t > .5)) % 2 ? L.dome(x, h + .12, P.z(u), .72, .5, .5, 12, 1, .4, r, { base: -.3, seg: 5, ring: 2, tint: [.66 * v, .84 * v, .46 * v] }) : L.tuft(x, h - .05, P.z(u), .9, .8, 4, [1.02 * v, .84 * v, .5 * v], r, .3); } } }
  // the handrail that divides the flight
  handrail(P, 262, 281, .85);
}
// the house where cars are kept: storeys of dark slots behind a lattice of white triangles
function carhouse(P) {
  const { H: B } = P, x = -21, u0 = 266, u1 = 312, h = 13.4, n = 10, m = 4, w = (u1 - u0) / n, v = (h - 3.2) / m, W1 = (q, y0, y1, L, c) => P.wall(u0, u1, q, y0, y1, -1, L, c, B, 60); W1(x - .6, 0, h, W.PLAIN, hex('#565c5f')); for (let j = 1; j <= m; j++) W1(x - .5, 3.2 + j * v - .9, 3.2 + j * v, W.CONC, hex('#b3b0a7')); W1(x - .2, 2.7, 3.3, W.PLAIN, C.white); W1(x - .45, 0, 2.7, PANE, C.dglass);
  P.box(B, x - 10.6, u0 + .1, 10, .1, 0, h, W.STONE, C.beige, 'F'); P.box(B, x - 10, u0 + 23, 9.8, 23, h - .1, h, W.PLAIN, C.grey, 'T'); P.box(B, x - .3, u0 + 23, .3, 23, h - .3, h + .1, W.PLAIN, C.white, 'FBRT');
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const y0 = 3.3 + j * v, y1 = y0 + v, p = u0 + i * w, q = p + w, bar = (ua, ya, ub, yb) => B.rod([x - .22, ya, P.z(ua)], [x - .22, yb, P.z(ub)], .13, W.PLAIN, C.white, 4); (i + j) % 2 ? (bar(p, y0, (p + q) / 2, y1), bar((p + q) / 2, y1, q, y0)) : (bar(p, y1, (p + q) / 2, y0), bar((p + q) / 2, y0, q, y1)); }
}
function forecourt(P) {
  const { K, H: B, D } = P; band(P, K, 261.9, STAIR[0] + .01, -E, Y(262) + .02, E, Y(262) + .02, G.PLANK, C.deck); lay(P, 262, len, -50, 48, 0, WHITE, 12); lay(P, STAIR[1], len, -20.4, -9.4, .012, DK, 12); for (let u = 284; u < len; u += 2.4) P.floor(u, u + .14, -20.4, -9.4, .022, G.GRAIN, C.stripe); P.floor(STAIR[1] + .7, len, 4.3, 4.6, .024, G.GRAIN, C.yel, 12);
  stairs(P); carhouse(P); bed(P, [[-6.4, 287], [-6.4, 297], [-13, 292]], .34); bed(P, [[-6.4, 302], [-6.4, 313], [-13.6, 306]], .34); bed(P, [[6.4, 286], [13, 292], [6.4, 298]], .34); bed(P, [[6.6, 303], [14, 308], [6.6, 313]], .34);
  for (const [x, u, s] of [[-8.8, 292, .8], [-9, 307, .85], [-16.6, 282, .95], [-16.8, 299, 1], [8.8, 292, .8], [9.4, 308, .85], [18, 284, 1], [20, 298, 1.05], [19, 314, 1], [28, 290, 1.1], [29, 306, 1.1], [15, 270, 1], [24, 274, 1.05], [-13, 272, 1]]) H.tree(P, x, u, s, 0, 0); for (const [x, u] of [[-5.9, 284.6], [5.9, 285], [-5.9, 300], [5.9, 301.5], [-5.9, 317], [5.9, 318]]) lamp(P, x, u);
  for (const u of [299, 300, 316]) cube(P, 6.2, u); T.bench(P, -5.9, 299.4 + 5, 2.4, 0); H.tower(P, null, 290, [-66, -48, 268, 312], 60, 41, 2); H.towersUp(P);
}

export const pieces = [[0, 66, entry], [66, 126, ring1], [126, 176, ring2], [176, 222, court], [222, 262, corner], [262, 322, forecourt]].map(([a, b, f]) => [a, b, f]);

/* ---------- light, people, edges ---------- */
export const mood = () => null;
export const roof = u => u > 71.6 && u < 83.4 ? 5 : undefined;
export const rails = [{ u: 178, len: 16, x: 3.6, h: .9, name: '보행로 난간', kind: 'steel', rise: 1 }, { u: 262, len: 19, x: 3.6, h: .85, name: '계단 난간', kind: 'steel', rise: 1 }];
export const folk = [
  { u: 6, x: 7.6, v: -1.1 }, { u: 20.4, x: 9.6, at: 's', yaw: -1.4 }, { u: 26.6, x: 5.6, at: 's', yaw: 1.8 }, { u: 44, x: 6.4, v: 1.2 }, { u: 33, x: -5.9, at: 's', yaw: 1.4 }, { u: 58, x: -6.6, v: -1.1 }, { u: 64, x: 6.6, at: 's', yaw: -1.2 }, { u: 12, x: -5.6, v: 1.1 },
  { u: 110, x: -6.2, y: Y(110), at: 's', yaw: 1.2 }, { u: 126, x: -6.4, y: Y(126), at: 's', yaw: 1.5 }, { u: 142, x: -6, y: Y(142), at: 's', yaw: 1.3 }, { u: 236, x: -4.4, y: Y(236), at: 's', yaw: -1.2 }, { u: 244, x: -6.2, y: Y(244), at: 's', yaw: 1.8 },
  { u: 200, x: 6, y: 0, at: 's', yaw: 1, low: 1 }, { u: 206, x: 9, y: 0, lo: 6, hi: 24, low: 1 }, { u: 212, x: 14, y: 0, at: 's', yaw: -1, low: 1 },
  { u: 289, x: -5.6, at: 's', yaw: 1.2 }, { u: 296, x: 7.4, at: 's', yaw: -.6 }, { u: 303, x: 8, v: -1.1 }, { u: 313, x: -7, v: 1.2 }, { u: 316, x: 7, at: 's', yaw: -1.2 }
];

/* ---------- what is in the way ---------- */
export const things = {};
export function rows(r, lap) {
  const out = [], q = () => r() < .5 ? 1 : -1, any = a => a[Math.floor(r() * a.length)];
  { const s = lap ? q() : -1; out.push([13, 'cups', 0, { n: 4 }], [30, 'planter', s * 2.3], [29.4, 'cups', -s * 1.2, { n: 5 }]); if (lap) out.push([47, any(['planter', 'walk', 'board']), -s * 2.3], [46.4, 'cups', s * 1.2, { n: 5 }], [64, any(['walk', 'robot']), s * 2.4]); }
  out.push([68, 'cups', 0, { n: 4 }], [104, 'cups', 1.6, { n: 6, gap: 2.8 }], [148, 'cups', 1.6, { n: 6, gap: 2.8 }]); if (lap) { const s = q(); out.push([127, any(['planter', 'walk', 'robot']), s * 2.2], [126, 'cups', -s * 1.4, { n: 5 }]); }
  { const s = lap ? q() : -1; out.push([183, 'planter', s * 2.4], [182.6, 'cups', -s * 1.3, { n: 4 }]); } out.push([203, 'cups', 0, { n: 6, gap: 2.2, hop: 1 }], [216, 'cups', 0, { n: 3 }], [236, 'cups', 1.4, { n: 5, gap: 2.8 }], [271, 'cups', 0, { n: 5, gap: 2.4, hop: 1 }]);
  { const s = q(); out.push([305, any(['planter', 'robot', 'board']), s * 2.5], [304, 'cups', -s * 1.3, { n: 5 }]); }
  return out;
}
export const en = { '보행로 난간': 'Skywalk rail', '계단 난간': 'Stair rail', '승강기': 'Lift' };
