/* 서판교 주택 거리: the streets of detached houses on the low hills in the west of 판교, plots of two or three hundred square metres, no two houses by the same hand: white render,
   long grey and ivory bricks, fair concrete, folded black metal, timber slats, upper floors that stand out over the car, roof gardens behind glass; toward the street no high walls,
   only knee-high stone, gabions and hedges, lawns with one good pine or a red maple; the cables lie in the ground. Up the first street to where it ends in public steps, over them in one
   leap down to the next; over the raised crossing, up the steep street between its granite edges to the small park on the crest and the view over the town; square to the right along
   the railing (it can be ridden), up six steps to the garden path, square to the left before a house of concrete and timber, under the bridge between two houses to the walk of planks
   that goes on up to the terraced houses. What is written of the real place: two storeys and a half, low edges, the slopes, the pine hills; the houses themselves are made up.
   Heights: 0 the lower street. A plot (site): d metres into it from the street's edge, a metres along it. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import * as H from './homes.js';
import * as GR from './greens.js';
import * as T from './glass.js';
import { door, shrub, gone, deck, frost, LAND } from './roofs.js';
const { G, W, HC, hex, mul, PANE, LAMP, GLOW } = KIT, { lerp, sm, noise, steps } = GR, R = ROOMS.find(r => r.id === 'hill'), L0 = [], Y = u => lineAt(R, u, L0)[1], any = H.any, WH = [1, 1, 1], LEG2 = 187, EDGE = 45;   // where the first street ends and the steps begin
const C = { asph: hex('#57575a'), band: hex('#8f8b84'), dark: hex('#5a5854'), pave: hex('#a39f97'), walk: hex('#aaa59b'), kerb: hex('#b1ada4'), gran: hex('#a9a59d'), frame: hex('#2e3235'), oak: hex('#a5794f'), zinc: hex('#3f4448'), steel: hex('#8f9598'), lawn: hex('#76894a'), lawn2: hex('#8a8c4c'), wood: hex('#46552f'), litter: hex('#5f5438'), soil: hex('#4a3b2c'), red: hex('#8a4a3e'), line: hex('#d6d3cb'), lamp: hex('#ffe6bd'), peb: hex('#a7a094') };
// what the houses are clad with: [layer, colour, long bricks]. w k render, g i n long bricks, c fair concrete, z d folded metal, t o boards, s granite
const M = { w: [W.STUCCO, hex('#cfccc4')], k: [W.STUCCO, hex('#b9b4a8')], g: [W.BRICK, hex('#a19d96'), 1], i: [W.BRICK, hex('#cdc1a8'), 1], n: [W.BRICK, hex('#6b6663'), 1], c: [W.CONC, hex('#a2a29d')], z: [W.SEAM, hex('#454a4e')], d: [W.SEAM, hex('#74797c')], t: [W.WOOD, hex('#a5794f')], o: [W.WOOD, hex('#76563c')], s: [W.STONE, hex('#aba79e')] };

/* ---------- what is written here ---------- */
const plate = n => ['n' + n, 90, 66, H.board(String(n), '#1f4f8f', '#f4f4f0', { round: 10, big: .74 })];
const S = H.sheet([
  ['name', 460, 92, H.board('서판교 주택 거리', '#34393b', '#efece4', { big: .6, wt: 700 })], ['park', 300, 84, H.board('어린이공원', '#5b7a4a', '#f4f1e6', { round: 8, big: .62 })], ['stairs', 240, 84, H.board('계단 주의', '#e2b32c', '#26231d', { big: .62 })], ['roof', 230, 76, H.board('테라스 ↑', '#34393b', '#efece4', { big: .6, wt: 700 })], ['garage', 330, 70, H.board('차고 앞 주차 금지', '#e9e6dd', '#a8382c', { big: .6, wt: 700 })], ['foot', 250, 76, H.board('보행자 길 ↑', '#1f4f8f', '#f4f4f0', { round: 6, big: .6 })],
  ['slow', 180, 300, H.paint(['천', '천', '히'], '#dcd8cc', { worn: 90 })], ['thirty', 200, 200, (g, w) => { g.lineWidth = w * .1; g.strokeStyle = '#c0453a'; g.fillStyle = '#e4e1d8'; g.beginPath(); g.arc(w / 2, w / 2, w * .43, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#26282b'; H.word(g, '30', 0, 0, w, w, .56, 900); }],
  ...[3, 7, 12, 15, 18, 21, 24, 27].map(plate),
  ['tact', 240, 60, (g, w, h) => { g.fillStyle = '#caa23a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 60) { g.strokeStyle = '#8a6d24'; g.lineWidth = 2; g.strokeRect(x, 0, 60, h); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.fillStyle = '#e0bd5e'; g.beginPath(); g.arc(x + 8 + i * 11, 8 + j * 11, 3.6, 0, 7); g.fill(); } } }],
  ['fang', 256, 90, (g, w, h) => { g.fillStyle = '#d8d5cc'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 64 + 6, h); g.lineTo(i * 64 + 58, h); g.lineTo(i * 64 + 32, 4); g.fill(); } }]
]);
// a band of tiles of the sheet across the way: n times the picture
function across(P, id, u0, u1, x0, x1, y, n) { const s = S(), K = P.own(s.mat, { cast: false }), [a, b, c, d] = s.uv[id]; for (let i = 0; i < n; i++) { const p = lerp(x0, x1, i / n), q = lerp(x0, x1, (i + 1) / n); K.quad([p, y(u0), P.z(u0)], [q, y(u0), P.z(u0)], [q, y(u1), P.z(u1)], [p, y(u1), P.z(u1)], 0, WH, [a, d, c, d, c, b, a, b]); } }

/* ---------- a house: volumes, openings, roofs ---------- */
// bricks of the long format: the kit's bricks drawn out to twice their length
function skin(B, x0, x1, y0, y1, z0, z1, m, c, f = 'FBRL') {
  const [L, , long] = M[m]; if (!long) return B.box(x0, x1, y0, y1, z0, z1, L, c, f); const a = .2, b = .54, uv = (p, q) => [p * a, -y0 * b, q * a, -y0 * b, q * a, -y1 * b, p * a, -y1 * b];
  for (const s of f) if (s === 'F') B.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], L, c, uv(x0, x1)); else if (s === 'B') B.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], L, c, uv(x1, x0)); else if (s === 'R') B.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], L, c, uv(z1, z0)); else B.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], L, c, uv(z0, z1));
}
// an opening from a to b in the plane of the set frame. w a window, l one with somebody at home, c without a post at its ends (it goes round the corner), v slats of timber before it, t boards, g the door of a garage, D the door of the house, b a window to the floor behind a pane of glass
function glaze(P, a, b, y0, y1, k = 'w') {
  const { H: B, D, r } = P; if (a > b) [a, b] = [b, a]; const w = b - a, q = (p, e, z, l, c, uv) => B.quad([p, y0, z], [e, y0, z], [e, y1, z], [p, y1, z], l, c, uv);
  if (k === 'D') return door(P, (a + b) / 2, y0); if (k === 't') return q(a, b, .025, W.WOOD, C.oak);
  if (k === 'g') { q(a, b, .02, W.PLAIN, hex('#565b5e')); for (let y = y0 + .4; y < y1 - .1; y += .42) D.box(a, b, y, y + .03, .02, .04, W.PLAIN, hex('#2a2d2f'), 'FT'); for (const [p, e] of [[a - .07, a], [b, b + .07]]) D.box(p, e, y0, y1 + .07, 0, .08, W.PLAIN, C.frame, 'FRL'); D.box(a, b, y1, y1 + .07, 0, .08, W.PLAIN, C.frame, 'FTD'); return; }
  if (k === 'v') { q(a, b, .02, W.WOOD, mul(C.oak, .42)); const n = Math.max(2, Math.round(w / (P.mob ? .22 : .16))); for (let i = 0; i <= n; i++) { const x = a + w * i / n; D.box(x - .032, x + .032, y0 - .04, y1 + .04, .05, .14, W.WOOD, mul(C.oak, .85 + r() * .3), 'FRL'); } return; }
  const n = Math.max(1, Math.round(w / 1.9)), lit = k === 'l'; for (let i = 0; i < n; i++) lit ? q(a + w * i / n, a + w * (i + 1) / n, .02, GLOW + W.PLAIN, [mul(hex('#7d5a34'), .7), mul(hex('#7d5a34'), .7), hex('#a87f4c'), hex('#a87f4c')]) : q(a + w * i / n, a + w * (i + 1) / n, .02, PANE, WH, H.pane(any(r, [0, 3, 4, 7])));
  for (const y of [y0 - .05, y1]) D.box(a - .05, b + .05, y, y + .05, 0, .09, W.PLAIN, C.frame, 'FTD'); for (let i = k === 'c' ? 1 : 0; i <= n - (k === 'c' ? 1 : 0); i++) { const x = a + w * i / n; D.box(x - .028, x + .028, y0, y1, 0, .08, W.PLAIN, C.frame, 'FRL'); }
  if (k === 'b') { const K = T.own(P, T.mat.pane(), { cast: false, recv: false, near: true, order: 3 }), was = K.at; K.at = B.at; K.quad([a - .1, y0 + .04, .2], [b + .1, y0 + .04, .2], [b + .1, y0 + 1.06, .2], [a - .1, y0 + 1.06, .2], 0, WH); K.at = was; D.box(a - .12, b + .12, y0 + 1.06, y0 + 1.1, .17, .23, W.PLAIN, C.steel, 'FTB'); }
}
// a pitched roof over w metres of the front of the frame f and l metres back, its ridge going back; y the height of its eaves, up how far the ridge is above them, off: the ridge out of the middle; m: the gable's wall
function gable(P, f, w, l, y, up, m, o = {}) {
  const B = P.H, a = -w / 2, b = w / 2, e = o.e ?? .14, c = (o.off || 0) * w, t = .2, col = o.c || C.zinc, wc = o.wc || M[m][1], [L, , long] = M[m], ka = up / (c - a), kb = up / (b - c), A = y - ka * e + t, E = y - kb * e + t, Q = y + up + t, z1 = e, z0 = -l - e, uv = long ? [a * .2, -y * .54, b * .2, -y * .54, c * .2, -(y + up) * .54, c * .2, -(y + up) * .54] : undefined;
  P.on(f, () => {
    B.quad([a, y, 0], [b, y, 0], [c, y + up, 0], [c, y + up, 0], L, wc, uv); B.quad([b, y, -l], [a, y, -l], [c, y + up, -l], [c, y + up, -l], L, wc, uv);
    B.quad([a - e, A, z1], [c, Q, z1], [c, Q, z0], [a - e, A, z0], W.SEAM, col); B.quad([c, Q, z1], [b + e, E, z1], [b + e, E, z0], [c, Q, z0], W.SEAM, col);
    B.quad([a - e, A - t, z1], [c, Q - t, z1], [c, Q, z1], [a - e, A, z1], W.PLAIN, mul(col, .8)); B.quad([c, Q - t, z1], [b + e, E - t, z1], [b + e, E, z1], [c, Q, z1], W.PLAIN, mul(col, .8));
    B.quad([a - e, A - t, z0], [a - e, A - t, z1], [a - e, A, z1], [a - e, A, z0], W.PLAIN, mul(col, .8)); B.quad([b + e, E - t, z1], [b + e, E - t, z0], [b + e, E, z0], [b + e, E, z1], W.PLAIN, mul(col, .8));
    if (o.sky) { const s = o.sky, at = (h, z) => s > 0 ? [lerp(c, b, h), lerp(Q, y + t, h) + .05, z] : [lerp(c, a, h), lerp(Q, y + t, h) + .05, z]; for (const z of [-l * .3, -l * .62]) s > 0 ? B.quad(at(.3, z), at(.62, z), at(.62, z - 1.1), at(.3, z - 1.1), PANE, WH, H.pane(3)) : B.quad(at(.62, z), at(.3, z), at(.3, z - 1.1), at(.62, z - 1.1), PANE, WH, H.pane(3)); }
  });
}
// a plot on side s, its street edge e metres from the middle of the way, u0 to u0 + L; turn: laid out the other way round
function site(P, s, e, u0, L, turn = 0) {
  const { H: B, K, r } = P, X = d => s * (e + d), U = a => turn ? u0 + L - a : u0 + a, lo = (a, b) => Math.min(U(a), U(b)), hi = (a, b) => Math.max(U(a), U(b)), xs = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const Q = { P, s, L, X, U, e, u0, lo, hi, xs,
    floor(d0, d1, a0, a1, y, lay, col) { const [p, q] = xs(d0, d1); P.floor(lo(a0, a1), hi(a0, a1), p, q, y, lay, col, 9); },
    // one volume. o.S: openings to the street [a, a, height, height, kind] counted from its own corner; o.F: those to the rider, counted from the street; top: peb, green, deck, none; under: it stands out, what its underside is of
    vol(d0, d1, a0, a1, y0, y1, m, o = {}) {
      const [x0, x1] = xs(d0, d1), p = lo(a0, a1), q = hi(a0, a1), c = mul(M[m][1], .95 + r() * .1), z0 = P.z(q), z1 = P.z(p), k = o.top || 'peb', up = k === 'none' || k === 'deck' ? 0 : .32; skin(B, x0, x1, y0 - (o.foot || 0), y1 + up, z0, z1, m, c);
      if (o.under) B.box(x0, x1, y0, y1, z0, z1, W[o.under] ?? W.WOOD, o.under === 'CONC' ? M.c[1] : C.oak, 'D');
      if (k !== 'none') { const cap = m === 'w' || m === 'k' || m === 'i' ? hex('#9d9a92') : C.frame; B.box(x0 - .03, x1 + .03, y1 + up, y1 + up + .06, z0 - .03, z1 + .03, W.PLAIN, cap, 'FBRL'); const flat = (e, h, l, col) => K.quad([x0 + e, h, z1 - e], [x1 - e, h, z1 - e], [x1 - e, h, z0 + e], [x0 + e, h, z0 + e], l, col); flat(-.03, y1 + up + .06, G.GRAIN, cap); flat(.18, y1 + up + .07, k === 'deck' ? G.PLANK : k === 'green' ? G.GRASS : G.PEB, k === 'deck' ? hex('#a08a6c') : k === 'green' ? C.lawn2 : C.peb);
        if (k === 'deck') { const h = y1 + .07, x = X(d0 + .14); T.guard(P, p + .1, q - .1, x, h, 1.08); T.guardX(P, x0 + .14, x1 - .14, p + .14, h, 1.08); } if (k === 'green') for (let i = 0; i < (P.mob ? 7 : 13); i++) P.L.tuft(X(d0 + .5 + r() * .7), y1 + up, P.z(lerp(p + .5, q - .5, r())), .7, .4 + r() * .4, any(r, [4, 4, 7]), [.95, 1, .75], r, .6); }
      if (o.S) { const m2 = (p + q) / 2; P.on(P.frame(s, X(d0), m2, y0), () => { for (const [a, b, h0, h1, kd] of o.S) glaze(P, -s * (U(a0 + a) - m2), -s * (U(a0 + b) - m2), h0, h1, kd); }); }
      if (o.F) { const m2 = (x0 + x1) / 2; P.on(P.frame(0, m2, p, y0), () => { for (const [a, b, h0, h1, kd] of o.F) glaze(P, X(d0 + a) - m2, X(d0 + b) - m2, h0, h1, kd); }); }
    },
    // a pitched roof on it, its gable to the street
    pitch(d0, d1, a0, a1, y, up, m, o = {}) { gable(P, P.frame(s, X(d0), (U(a0) + U(a1)) / 2, 0), Math.abs(a1 - a0), d1 - d0, y, up, m, o); },
    // ... or to the rider
    ridge(d0, d1, a0, a1, y, up, m, o = {}) { const [p, q] = xs(d0, d1); gable(P, P.frame(0, (p + q) / 2, lo(a0, a1), 0), q - p, Math.abs(a1 - a0), y, up, m, { ...o, off: (o.off || 0) * s, sky: o.sky ? -s : 0 }); },
    post(d, a, y0, y1, w = .06, c = C.frame) { P.box(B, X(d), U(a), w, w, y0, y1, W.PLAIN, c, 'FBRL'); },
    car(d, a, y, o = {}) { H.car(P, X(d), U(a), (o.out ? 1 : -1) * s * Math.PI / 2 + (r() - .5) * .05, y, o); }
  };
  return Q;
}

/* ---------- gardens and their edges ---------- */
// the edge of a plot to the street from a0 to a1; g how high its garden lies. stone: a low wall of granite and box behind it, gabion: pebbles in wire, hedge, reed: grasses behind a kerb, none
function edge(q, a0, a1, g, k = 'stone', o = {}) {
  const { P, s, X } = q, { H: B, D, K, r } = P, u0 = q.lo(a0, a1), u1 = q.hi(a0, a1), foot = u => Y(u) - .15, wide = k === 'gabion' ? .5 : .28, top = Math.max(g + .1, Math.max(Y(u0), Y(u1)) + (k === 'gabion' ? .55 : k === 'stone' ? .4 : .14)), st = P.max < 5 ? 1.5 : 3, x0 = X(0), x1 = X(wide), [p, e] = [Math.min(x0, x1), Math.max(x0, x1)];
  if (k === 'gabion') { const c = mul(C.peb, 1.02), n = Math.ceil((u1 - u0) / 2); for (let i = 0; i < n; i++) { const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), A = [x0, foot(a), P.z(a)], E = [x0, foot(b), P.z(b)], F = [x0, top, P.z(b)], H2 = [x0, top, P.z(a)]; s > 0 ? K.quad(E, A, H2, F, G.PEB, c) : K.quad(A, E, F, H2, G.PEB, c); for (const v of [a, b]) D.rod([x0 - s * .01, foot(v), P.z(v)], [x0 - s * .01, top, P.z(v)], .014, W.PLAIN, C.steel, 3); for (let y = top - .02; y > foot(a) + .1; y -= .24) D.rod([x0 - s * .01, y, P.z(a)], [x0 - s * .01, y, P.z(b)], .008, W.PLAIN, C.steel, 3); } K.quad([p, foot(u0), P.z(u0)], [e, foot(u0), P.z(u0)], [e, top, P.z(u0)], [p, top, P.z(u0)], G.PEB, c); P.floor(u0, u1, p, e, top, G.PEB, c, 9); }
  else { P.wall(u0, u1, x0, foot, () => top, s, W.STONE, M.s[1], B, st); P.box(B, (x0 + x1) / 2, (u0 + u1) / 2, wide / 2, (u1 - u0) / 2, foot(u0), top, W.STONE, M.s[1], 'F'); P.floor(u0, u1, p, e, top, G.GRAIN, C.kerb, 9); }
  const h = o.h || (k === 'hedge' ? .95 : .55), w = k === 'hedge' ? .8 : .6, d = wide + .06 + w / 2; if (k === 'hedge' || k === 'stone' && !o.bare) H.hedge(P, X(d), u0 + .1, X(d), u1 - .1, w, h, { y: top - .12, size: P.mob ? .46 : .38, sides: [-s], cell: o.cell ?? 1, tint: o.tint || [.85, .98, .72] });
  if (k === 'reed' || k === 'gabion') for (let u = u0 + .3; u < u1; u += P.mob ? .8 : .5) P.L.tuft(X(wide + .35 + r() * .4), top - .1, P.z(u), .8 + r() * .4, .6 + r() * .45, any(r, o.cells || [4, 4, 5, 7]), [1, .98, .78], r, .8);
}
const lawn = (q, d0, d1, a0, a1, y) => q.floor(d0, d1, a0, a1, y, G.GRASS, GR.blend(C.lawn, C.lawn2, q.P.r()));
// flat stones laid in the grass from the gate to the door
function path(q, list, y) { const { P } = q; for (const [d, a, w = .42] of list) P.box(P.H, q.X(d), q.U(a), .26, w, y - .05, y + .045, W.PLAIN, mul(C.gran, .9 + P.r() * .2), 'FBRLT'); }
// two slim posts, a low leaf of flat steel, the box for the letters, the blue plate with the number
function gate(q, a, y, n) {
  const { P, s, X, U } = q, { D } = P, x = X(.12); for (const v of [-.62, .62]) P.box(P.H, x, U(a + v), .05, .05, y - .3, y + 1.15, W.PLAIN, C.frame, 'FBRLT'); for (const h of [.12, 1]) P.box(D, x, U(a), .02, .57, y + h, y + h + .05, W.PLAIN, C.frame, 'FBRLT'); for (let i = 0; i < 8; i++) P.box(D, x, U(a - .5 + i * .143), .012, .02, y + .17, y + 1, W.PLAIN, C.frame, 'FBRL');
  P.box(P.H, x + s * .02, U(a + 1.05), .16, .22, y + .75, y + 1.2, W.PLAIN, hex('#a8543c'), 'FBRLT'); P.box(P.H, x + s * .02, U(a + 1.05), .05, .05, y - .3, y + .75, W.PLAIN, C.frame, 'FBRL'); H.sign(P, S, 'n' + n, P.frame(0, x + s * .02, q.lo(a + .83, a + 1.27), y), 0, .88, .26, .19, .012); H.sign(P, S, 'n' + n, P.frame(s, x - s * .14, U(a + 1.05), y), 0, .88, .28, .2, .012);
}
// one good pine, a red maple, a round bush
const pine = (P, x, u, y, h, o = {}) => GR.pine(P, x, y, u, h, { pads: 6, cards: P.mob ? 10 : 15, wide: 1.35, bend: 1.6, tint: [.72, .9, .56], up: WH, ...o });
// a tree of the city's, sc: against its full size; on phones all of one shape in two greens (each shape and each green is a draw of its own)
const tree = (P, x, u, k, y, sc) => { const t = H.tree(P, x, u, 1, P.mob ? 0 : k, y, { sc, sy: sc }); if (P.mob) t.userData.tree.lm = k ? 1 : 0; };
// a red maple (dark red the whole year): the city's own tree in other leaves
const RED = () => GR.wearing('garnet', [['color', '#8a3f32'], ['multiply', '#d8c8c0']], 0xd88876, .98), maple = (P, x, u, y, h = 3.6) => { const t = H.tree(P, x, u, 1, 1, y, { sc: h / 6.6, sy: h / 6.2 }); t.userData.tree.lm = RED(); };
const ball = (P, x, u, y, w = .5) => shrub(P, x, y, u, w, w * .8, 1);
// a lamp of the street: a slim post and a round disc
function lamp(P, x, u, y = Y(u), s = x > 0 ? -1 : 1) { const { H: B, D } = P, z = P.z(u), h = 3.7; B.rod([x, y - .1, z], [x, y + h, z], .045, W.PLAIN, C.frame, 7); B.rod([x + s * .3, y + h, z], [x + s * .3, y + h + .07, z], .3, W.PLAIN, C.frame, 14); D.box(x - .02, x + s * .3 + .02, y + h - .05, y + h, z - .03, z + .03, W.PLAIN, C.frame, 'FBTD'); const k = D.p.length / 3; for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.283; D.vert(x + s * .3 + Math.cos(a) * .24, y + h - .006, z + Math.sin(a) * .24, 0, -1, 0, C.lamp, .5, .5, LAMP); } D.vert(x + s * .3, y + h - .006, z, 0, -1, 0, C.lamp, .5, .5, LAMP); for (let i = 0; i < 12; i++) D.i.push(k + 13, k + i, k + i + 1); }

// the way in for the car: level before the house, at its edge as high as the street is there; the garden is cut out round it (ground)
function drive(q, a0, a1, dep, y) {
  const { P, X } = q, K = P.K, u0 = q.lo(a0, a1), u1 = q.hi(a0, a1), n = 4, h = (d, u) => d < 0 ? Y(u) + .035 : y + .015; q.hole = [u0, u1, dep]; for (let i = 0; i < n; i++) { const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), D = [-.03, 1.5, dep]; for (let j = 0; j < 2; j++) { const v = [[D[j], a], [D[j + 1], a], [D[j + 1], b], [D[j], b]].map(([d, u]) => [X(d), h(d, u), P.z(u)]); q.s > 0 ? K.quad(...v, G.GRAIN, C.walk) : K.quad(v[1], v[0], v[3], v[2], G.GRAIN, C.walk); } }
}
/* ---------- six houses; b: the height of their ground floor, y: of the drive before the car ---------- */
// a white box that stands out over the car
function over(q, b, y, o = {}) {
  const [lower, upper] = o.m || ['g', 'w'], { P } = q; drive(q, 0, 5.5, 5.9, y); q.vol(.5, 5.9, -.05, .2, y - .2, b + 2.9, 'c', { top: 'none' }); q.vol(5.8, 11.5, .2, 5.5, y - .2, b + 2.9, lower, { top: 'none', S: [[.5, 1.6, .15, 2.3, 'D'], [2.4, 4.6, 1.5, 2.2, 'w']] });
  q.vol(3.3, 11.5, 5.5, 12.4, b, b + 2.9, lower, { foot: 1.5, top: 'deck', S: [[1, 5.9, .08, 2.45, 'b']] }); q.vol(.45, 10.4, -.15, 8.5, b + 2.9, b + 6.1, upper, { under: 1, top: 'peb', S: [[.06, 4.2, .7, 2.5, 'c'], [5.6, 7.9, .3, 2.7, 'v']], F: [[.06, 2.6, .7, 2.5, 'c'], [5, 5.7, .4, 2.6, 'w']] });
  q.vol(3.4, 9.4, 1.4, 6.6, b + 6.1, b + 8.6, 'z', { S: [[.8, 3.6, .5, 2.1, 'l']], F: [[1, 3, .6, 1.9, 'w']] }); q.car(3, 2.9, y + .02, { out: o.out, kind: o.car }); q.post(.75, 5.3, y - .1, b + 2.9, .07);
}
// black metal under a steep roof, its gable to the street, on a floor of pale long bricks; the car stands under a slab of concrete
function steep(q, b, y, o = {}) {
  const [lower, mid, front] = o.m || ['i', 'z', 'z']; q.vol(2.8, 11.6, .2, 7.9, b, b + 2.9, lower, { foot: 1.5, top: 'none', S: [[.7, 1.8, .05, 2.3, 'D'], [2.7, 7, .08, 2.45, 'w']], F: [[1.4, 3.6, .9, 2.3, 'w']] }); q.vol(1.1, 11.2, .3, 7.4, b + 2.9, b + 5.2, mid, { under: 1, top: 'none', F: [[1.2, 4.4, .6, 2, 'w']] });
  q.pitch(1.1, 11.2, .3, 7.4, b + 5.2, 2.9, front, { c: o.roof }); { const { P, s, U, X } = q, m = (U(.3) + U(7.4)) / 2; P.on(P.frame(s, X(1.1), m, b + 2.9), () => { glaze(P, -1.75, 1.75, .25, 3.3, o.lit ? 'l' : 'w'); glaze(P, -3.2, -2.1, .25, 2.2, 'v'); }); }
  q.vol(4, 11, 7.9, 12.6, b, b + 2.7, lower, { foot: 1.5, top: 'deck', S: [[.4, 4, .1, 2.3, 'w']] }); drive(q, 7.8, 13, 5.2, y); q.vol(.1, 4, 7.6, 13.1, y + 2.45, y + 2.65, 'c', { under: 'CONC', top: 'none' }); { const { P } = q, [x0, x1] = q.xs(.1, 4), z0 = P.z(q.hi(7.6, 13.1)), z1 = P.z(q.lo(7.6, 13.1)); P.K.quad([x0, y + 2.66, z1], [x1, y + 2.66, z1], [x1, y + 2.66, z0], [x0, y + 2.66, z0], G.GRAIN, C.gran); }
  for (const a of [7.9, 12.8]) q.post(.35, a, y - .1, y + 2.45); q.car(2.9, 10.4, y + .02, { out: o.out, kind: o.car });
}
// a long house of fair concrete over a garage of granite; steps up to a garden that lies higher
function long(q, b, y, o = {}) {
  const { P } = q, h = b + 1.1; drive(q, .3, 6, 1.4, y); q.vol(1.3, 10, 0, 6.3, y - .2, b + 2.6, 's', { top: 'none', S: [[.7, 5.5, .22, 2.5, 'g']] }); H.sign(P, S, 'garage', P.frame(q.s, q.X(1.3), q.U(3.1), y), 0, 2.36, 1.5, .3, .05);
  q.vol(.35, 9.5, -.1, 7.6, b + 2.6, b + 5.8, o.m || 'c', { under: 'CONC', top: 'green', S: [[.5, 5.2, .85, 2.35, 'w'], [5.7, 7.3, .3, 2.8, 'v']], F: [[.8, 4.2, .85, 2.35, 'w'], [5.6, 6.2, .4, 2.7, 'w']] }); q.vol(3.6, 11, 6.3, 13.4, h, h + 3, 'w', { foot: 2.6, top: 'none', S: [[1, 2, .05, 2.3, 'D'], [2.6, 6.4, .08, 2.5, 'b']] }); q.vol(4.2, 11, 7.6, 13, h + 3, h + 5.6, 't', { S: [[.7, 4.4, .4, 2.2, 'w']] });
  for (let i = 0; i < 7; i++) q.vol(.5 + i * .3, 3.7, 6.5, 7.8, y - .3, y + (h - y) * (i + 1) / 7, 's', { top: 'none' }); { const [x0, x1] = q.xs(.5, 3.7); for (let i = 0; i < 7; i++) { const [p, e] = q.xs(.5 + i * .3, i === 6 ? 3.7 : .8 + i * .3); P.floor(q.lo(6.5, 7.8), q.hi(6.5, 7.8), p, e, y + (h - y) * (i + 1) / 7, G.GRAIN, C.kerb, 9); } P.D.rod([q.X(.5), y + 1.1, P.z(q.U(7.75))], [q.X(2.5), h + 1, P.z(q.U(7.75))], .022, W.PLAIN, C.frame, 5); for (const [d, k] of [[.5, .1], [1.5, .55], [2.5, 1]]) P.D.rod([q.X(d), y, P.z(q.U(7.75))], [q.X(d), y + 1.1 + (h - y - .1) * (k - .1) / .9, P.z(q.U(7.75))], .018, W.PLAIN, C.frame, 4); }
  return h;
}
// two bodies of grey long bricks, one tall, one low, a timber room between them, a roof terrace, a court with a maple
function bricks(q, b, o = {}) {
  const [m1, m2] = o.m || ['g', 'w']; q.vol(1.7, 10.6, 0, 5.9, b, b + 6.2, m1, { foot: 1.5, S: [[.5, 1, .5, 5.4, 'w'], [1.9, 5.2, .1, 2.45, 'w'], [1.9, 5.2, 3.5, 5.3, 'v']], F: [[.8, 3.6, 3.4, 5.3, 'w'], [.8, 1.3, .5, 2.4, 'w'], [4.2, 7, .9, 2.3, 'w']] });
  q.vol(3.4, 10.6, 5.9, 11.6, b, b + 2.9, 't', { foot: 1.5, top: 'deck', S: [[.4, 1.4, .05, 2.3, 'D'], [2, 5.3, .08, 2.5, o.lit ? 'l' : 'b']] }); q.vol(5.6, 11, 5.9, 10.6, b + 2.9, b + 5.8, m2, { S: [[.6, 4, .1, 2.3, 'w']] }); q.vol(1.2, 1.75, 1.6, 5.5, b + 2.75, b + 2.95, 'c', { top: 'none', under: 'CONC' }); q.vol(1.2, 1.75, 1.6, 1.75, b, b + 2.75, 'c', { top: 'none' });
}
// white walls under one long dark roof that runs with the street; a bay of timber
function roofed(q, b, y, o = {}) {
  const [m, bay] = o.m || ['w', 't'], a1 = o.a1 || 9.6; q.vol(2.1, 10.4, 0, a1, b, b + 4.7, m, { foot: 1.5, top: 'none', S: [[.6, 1.6, .05, 2.3, 'D'], [4.8, 8.6, .08, 2.45, 'b'], [.9, 1.8, 3.2, 4.4, 'w']], F: [[1, 3.8, .9, 2.4, 'w'], [1.2, 3, 3.3, 4.6, 'w'], [5.2, 6, 3.3, 4.6, 'w']] }); q.ridge(2.1, 10.4, 0, a1, b + 4.7, 2.6, m, { off: -.16, sky: 1, c: o.roof, wc: M[m][1], e: .3 });
  q.vol(.9, 2.2, 3.1, 6.6, b + 2.8, b + 5.1, bay, { under: 1, S: [[.3, 3.2, .35, 2, 'w']], F: [[.2, 1, .35, 2, 'w']] }); if (!o.bare) { drive(q, a1 + .3, q.L - .1, 6, y); q.car(3.1, (a1 + .3 + q.L) / 2, y + .02, { out: o.out, kind: o.car }); }
}
// one of those further back: a body or two under a flat or a pitched roof, few parts. x, u: its middle
const BACK = ['w', 'w', 'k', 'g', 'i', 'n', 'c', 'd'];
function plain(P, x, u, w, l, y, n = 2, o = {}) {
  const { H: B, K, r } = P, m = o.m || any(r, BACK), c = mul(M[m][1], .92 + r() * .12), h = y + n * 2.9, pt = o.pitch ?? r() < .5, f = P.frame(0, x, u - l / 2, 0), s = x > 0 ? 1 : -1, g = (F, W2) => P.on(F, () => { const k = Math.max(1, Math.round(W2 / 3.6)); for (let j = 0; j < Math.min(n, 2); j++) for (let i = 0; i < k; i++) { if (r() < .16) continue; const e = (i - (k - 1) / 2) * W2 / k, t = h - 2.35 - j * 2.9, v = any(r, [.6, 1.1, 1.3]); B.quad([e - v, t, .03], [e + v, t, .03], [e + v, t + 1.6, .03], [e - v, t + 1.6, .03], PANE, WH, H.pane(any(r, [0, 3, 4, 7]))); } });
  skin(B, x - w / 2, x + w / 2, y - (o.foot ?? 2), h + (pt ? 0 : .35), P.z(u + l / 2), P.z(u - l / 2), m, c); g(P.frame(0, x, u - l / 2, 0), w); if (o.side !== 0) g(P.frame(s, x - s * w / 2, u, 0), l);
  if (pt) gable(P, f, w, l, h, 1.9 + r() * .8, m, { c: any(r, [C.zinc, hex('#5a5f62'), hex('#6b5f57')]), wc: c, off: (r() - .5) * .3 }); else { K.quad([x - w / 2, h + .36, P.z(u - l / 2)], [x + w / 2, h + .36, P.z(u - l / 2)], [x + w / 2, h + .36, P.z(u + l / 2)], [x - w / 2, h + .36, P.z(u + l / 2)], any(r, [G.PEB, G.GRAIN, G.GRASS]), any(r, [C.peb, C.pave, C.lawn2])); if (r() < .7) { const q = .3 + r() * .25, m2 = any(r, BACK), e = (r() - .5) * w * .3; skin(B, x + e - w * q / 2, x + e + w * q / 2, h + .3, h + 2.7, P.z(u + l * .3), P.z(u - l * .15), m2, M[m2][1]); P.K.quad([x + e - w * q / 2, h + 2.7, P.z(u - l * .15)], [x + e + w * q / 2, h + 2.7, P.z(u - l * .15)], [x + e + w * q / 2, h + 2.7, P.z(u + l * .3)], [x + e - w * q / 2, h + 2.7, P.z(u + l * .3)], G.PEB, C.peb); } if (o.sun) H.solar(P, x, u - l * .3, h + .36, 3, 1); }
}

/* ---------- the ground ---------- */
// the street from a to b: how it is paved, its edges of small granite blocks; walk: a pavement on the right
function street(P, a, b, k = 'pave', o = {}) {
  const y = h => u => Y(u) + h, st = P.max < 5 ? 1.5 : Math.abs(Y(b) - Y(a)) > .1 ? 2 : 6; P.floor(a, b, -3.42, 3.42, y(.02), k === 'asph' ? G.ASPH : k === 'sett' ? G.SETT : G.WEAVE, k === 'asph' ? C.asph : k === 'sett' ? C.walk : C.pave, st);
  P.floor(a, b, -3.76, -3.35, y(.03), G.SETT, C.band, st); if (o.walk) { P.floor(a, b, 3.35, 3.55, y(.07), G.GRAIN, C.kerb, st); P.wall(a, b, 3.35, y(0), y(.07), 1, W.PLAIN, C.kerb, P.D, st); P.floor(a, b, 3.55, 5.02, y(.07), G.SETT, C.walk, st); } else P.floor(a, b, 3.35, 3.76, y(.03), G.SETT, C.band, st);
  if (k !== 'asph') for (let u = Math.ceil(a / 6) * 6; u < b - .4; u += 6) P.floor(u, u + .3, -3.35, 3.35, y(.028), G.SETT, C.dark, 9);
}
// the ground of a plot from u0 to u1, y high, out to x1; the granite that holds it to the street, round the drive, and where it stands higher than the last one (from)
function ground(q, u0, u1, y, from = null, x1 = 32) {
  const { P, s, e, hole: o } = q, c = GR.blend(C.lawn, C.lawn2, P.r()), B = P.H, st = P.max < 5 ? 1.5 : 3, f = (a, b, d) => b > a + .01 && P.floor(a, b, s > 0 ? e + d : -x1, s > 0 ? x1 : -e - d, y, G.GRASS, c, 9), wall = (a, b, d, lo) => b > a + .01 && P.wall(a, b, s * (e + d), lo, () => y + .02, s, W.STONE, M.s[1], B, st), foot = u => Math.min(y, Y(u) - .1);
  if (o) { const [a, b, d] = o; f(u0, a, 0); f(a, b, d); f(b, u1, 0); wall(u0, a, .02, foot); wall(b, u1, .02, foot); wall(a, b, d, u => Math.min(y, Y(a) - .4)); const [p, r] = [s * e, s * (e + d)].sort((v, w) => v - w); B.box(p, r, Math.min(y, Y(a) - .4), y + .02, P.z(b) - .01, P.z(b), W.STONE, M.s[1], 'F'); } else { f(u0, u1, 0); wall(u0, u1, .02, foot); }
  if (from !== null && y > from) { const p = s > 0 ? e : -x1, r = s > 0 ? x1 : -e; P.box(B, (p + r) / 2, u0 + .15, (r - p) / 2, .15, from - .4, y + .12, W.STONE, M.s[1], 'F'); P.floor(u0 - .02, u0 + .3, p, r, y + .12, G.GRAIN, C.kerb, 9); }
}
const manhole = (P, x, u) => P.D.disc(x, Y(u) + .034, P.z(u), .36, W.PLAIN, hex('#3f4143'), 14);
// the hill of pines behind the houses, on the metres of the first leg; n: how many pines
const RISE = (x, u) => (noise(x * .05 + 7, u * .05) - .5) * 3 + 21 * sm((-x - 44) / 62);
function wood(P, a, b, n) {
  const r = P.r, xs = [-128, -104, -84, -68, -56, -46, -36]; GR.land(P, P.K, steps(a, b, 9), xs, { y: (x, u) => Math.max(.2, RISE(x, u)) + (x > -40 ? 0 : .3), col: (x, u) => mul(GR.blend(C.wood, C.litter, noise(x * .1, u * .1) * .7), .75 + .4 * noise(x * .4, u * .4)), lay: () => G.GRASS });
  for (let i = 0; i < n; i++) { const u = lerp(a, b, (i + r()) / n), x = -48 - r() * r() * 66, y = RISE(x, u), h = 8 + r() * 4.5; GR.pine(P, x, y, u, h, { pads: 4, cards: 7, sides: 4, wide: 1.7, bend: 1.3, lean: (r() - .5) * 2, tint: [.6, .78, .46] }); if (r() < .6) P.L.dome(x + 3 - r() * 6, y, P.z(u + 2), 2 + r() * 1.4, 1.6 + r(), 2 + r(), 9, 1, 1.5, r, { seg: 5, ring: 2, base: -.3, tint: [.6, .74, .46] }); }
}

/* ================= 0-46: the first street, up to where it ends (one piece with the next) ================= */
const EL = 3.78, ER = 5.04;
function first(P) {
  const { r } = P; P.floor(-6, 0, -30, 30, -.02, G.GRASS, C.lawn, 9); street(P, -.05, 35, 'pave', { walk: 1 }); across(P, 'tact', 1.2, 1.7, -3.3, 3.3, u => Y(u) + .04, 11); H.mark(P, S, 'thirty', 0, 9, 1.7, 2.6, .045);
  { const f = P.frame(0, 4.25, 3.2, .07); for (const x of [3.45, 5.05]) P.box(P.H, x, 3.25, .035, .035, .05, 2.55, W.PLAIN, C.frame, 'FBRL'); H.sign(P, S, 'name', f, 0, 1.95, 1.7, .34, .01); }
  // left: white over grey brick; a tall house of two bodies with its red maple
  { const g = .5, q = site(P, -1, EL, 1.6, 13.2); over(q, g, .1, { m: ['g', 'w'], car: 1 }); lawn(q, .3, 3.3, 5.5, 13.2, g + .03); edge(q, 5.7, 8.2, g, 'stone'); gate(q, 9, g - .1, 7); edge(q, 10.2, 13.6, g, 'stone'); path(q, [[1, 9.1], [1.7, 9.2], [2.4, 9], [3, 8.7]], g + .03); pine(P, q.X(1.7), q.U(11.6), g, 6.4, { lean: 1.1 }); ball(P, q.X(1.4), q.U(6.6), g); ground(q, -.05, 15.6, g); }
  { const g = 1.15, q = site(P, -1, EL, 16.8, 13.4); bricks(q, g, { m: ['n', 'w'], lit: 1 }); lawn(q, .3, 3.4, 0, 13.4, g + .03); edge(q, -.9, 5.8, g, 'gabion'); gate(q, 6.7, g - .25, 12); edge(q, 7.9, 13.8, g, 'hedge'); path(q, [[1, 6.8], [1.8, 6.9], [2.6, 6.7]], g + .03); maple(P, q.X(1.9), q.U(9.8), g, 4); for (const [d, a] of [[1.2, 1.4], [1.5, 3.2]]) ball(P, q.X(d), q.U(a), g, .42); ground(q, 15.6, 31, g, .5); }
  // right: under one dark roof; fair concrete over its garage
  { const g = .22, q = site(P, 1, ER, -.4, 13.4); roofed(q, g, .12, { car: 1, out: 1 }); lawn(q, .3, 2, 0, 9.5, g + .03); edge(q, -.3, 1.6, g, 'reed'); gate(q, 2.4, g - .05, 3); edge(q, 3.6, 9.6, g, 'stone', { tint: [.95, 1, .7] }); path(q, [[.9, 1.9], [1.6, 1.4]], g + .03); ground(q, -.05, 13.4, g); }
  { const g = .5, q = site(P, 1, ER, 14, 13.6, 1); const h = long(q, g, .35); lawn(q, .5, 3.6, 7.8, 13.6, h + .02); edge(q, 7.9, 14.1, h, 'stone', { cell: 2, tint: [1, .95, .95] }); pine(P, q.X(2.2), q.U(11.8), h, 5.6, { lean: -.9 }); ball(P, q.X(1.6), q.U(9), h, .45); ground(q, 13.4, 28, g, .22); }
  lamp(P, 4.75, 13.6); lamp(P, -4.15, 15.6, Y(15.6)); lamp(P, 4.75, 28.2); manhole(P, 1.4, 14); manhole(P, -.8, 24);
  for (const [x, u, k, sc, y] of [[-5.6, 31.6, 1, .72, 1.2], [6.4, .4, 0, .62, .2], [7.4, 13.6, 2, .7, .4]]) tree(P, x, u, k, y, sc);
  for (const [x, u, w, l, n, m] of [[-24, 7, 10, 11, 2, 'g'], [-25, 23, 11, 12, 2, 'w'], [25, 7, 11, 11, 2, 'i'], [26, 22, 10, 12, 3, 'w'], [40, 14, 12, 12, 3, 'k']]) plain(P, x, u, w, l, .3, n, { m, side: 1 }); wood(P, -8, 35, P.mob ? 8 : 13);
}
// ... the last houses, the small court before the steps, nine steps down to the next street, its houses
function second(P) {
  const { H: B, D, r } = P; street(P, 35, EDGE - .9, 'pave', { walk: 1 }); P.floor(EDGE - .9, EDGE, -EL, ER, u => 1.52, G.SETT, C.walk, 9); across(P, 'tact', EDGE - .85, EDGE - .3, -3.6, 4.8, () => 1.545, 14);
  // the flight: granite, a rail of steel to both sides, one along the wall
  const N = 9, t = .5, end = EDGE + N * t; for (let i = 0; i < N; i++) { const u = EDGE + i * t, y = 1.52 * (1 - (i + 1) / N) + .012; B.box(-EL, ER, y - .3, y, P.z(u + t), P.z(u), W.STONE, mul(M.s[1], .98 + (i % 2) * .06), 'TB'); P.floor(u + t - .07, u + t - .01, -EL, ER, y + .006, G.GRAIN, C.dark, 9); }
  for (const x of [-3.62, 3.62, 4.9]) { const p = [[x, 2.44, EDGE - .5], [x, 2.44, EDGE], [x, .95, end], [x, .95, end + .5]].map(([a, b, c]) => [a, b, P.z(c)]); for (let i = 0; i < 3; i++) { B.rod(p[i], p[i + 1], .026, W.PLAIN, C.steel, 6); D.rod([p[i][0], p[i][1] - .42, p[i][2]], [p[i + 1][0], p[i + 1][1] - .42, p[i + 1][2]], .014, W.PLAIN, C.steel, 4); } for (const [u, y] of [[EDGE - .5, 1.5], [EDGE + 1.5, 1.02], [EDGE + 3, .52], [end + .5, 0]]) D.rod([x, y, P.z(u)], [x, y + .93, P.z(u)], .022, W.PLAIN, C.steel, 5); }
  { const f = P.frame(0, 4.25, EDGE - 1.5, 1.5); D.rod([4.25, 1.5, P.z(EDGE - 1.46)], [4.25, 3.7, P.z(EDGE - 1.46)], .03, W.PLAIN, C.steel, 6); H.sign(P, S, 'stairs', f, 0, 1.75, 1.05, .37, 0); }
  // left: black metal over ivory brick, up to the wall that holds the upper street; right: white over ivory
  { const g = 1.75, q = site(P, -1, EL, 31.6, 13.2); steep(q, g, 1.1, { m: ['i', 'z', 't'], car: 0, lit: 1 }); lawn(q, .3, 2.8, 0, 7.6, g + .03); edge(q, -.4, 3, g, 'hedge'); gate(q, 3.9, g - .2, 15); edge(q, 5, 7.4, g, 'hedge'); path(q, [[.9, 3.8], [1.7, 3.3], [2.4, 2.4]], g + .03); ground(q, 31, EDGE, g, 1.15); }
  { const g = 1.2, q = site(P, 1, ER, 28.8, 13); over(q, g, .75, { m: ['i', 'w'], out: 1, car: 0 }); lawn(q, .3, 3.3, 5.6, 13, g + .03); edge(q, 5.8, 9.4, g, 'reed'); gate(q, 10.3, g - .1, 18); edge(q, 11.4, 13.4, g, 'reed'); ground(q, 28, 42.4, g, .5); }
  ground(site(P, 1, ER, 42.4, 3.6), 42.4, EDGE, 1.55, 1.2); T.bench(P, 5.9, 43.7, 1.7, 1.56); pine(P, 7.2, 44, 1.5, 7, { lean: -1.4 }); for (const u of [42.7, 44.7]) ball(P, 6.2, u, 1.5, .4);
  for (const [s, x0, x1] of [[-1, -32, -EL], [1, ER, 32]]) { B.box(x0, x1, -.4, s < 0 ? 1.78 : 1.56, P.z(EDGE + .3), P.z(EDGE), W.STONE, M.s[1], 'BT'); P.wall(EDGE, end, s < 0 ? -EL : ER, -.2, u => Math.max(.5, 1.95 - (u - EDGE) * .33), s, W.STONE, M.s[1], B, 1.2); }
  // the next street, two and a half metres lower than the first house's garden
  street(P, end, 72.6, 'asph', { walk: 1 }); H.mark(P, S, 'slow', 1.7, 60, 1.2, 3, .045); manhole(P, -1.2, 57); manhole(P, .6, 68.6); across(P, 'tact', end + .4, end + .95, -3.6, 4.8, () => .075, 14);
  { const g = .4, q = site(P, -1, EL, 47, 13); const h = long(q, g, .1, { m: 'k' }); lawn(q, .5, 3.6, 7.8, 13, h + .02); edge(q, 7.9, 13.5, h, 'stone'); maple(P, q.X(1.9), q.U(10.4), h, 3.4); ground(q, EDGE, 60.6, g); }
  { const g = .3, q = site(P, -1, EL, 61, 11, 1); roofed(q, g, .1, { m: ['i', 'o'], a1: 7.6, bare: 1, roof: hex('#5a5f62') }); lawn(q, .3, 2, 0, 11, g + .03); edge(q, .1, 5.2, g, 'hedge'); gate(q, 6.2, g - .05, 21); edge(q, 7.3, 11, g, 'hedge'); pine(P, q.X(1.7), q.U(9.8), g, 6, { lean: 1 }); ground(q, 60.6, 72, g); }
  { const g = .3, q = site(P, 1, ER, 47.4, 12.4); bricks(q, g, { m: ['g', 'd'] }); lawn(q, .3, 3.4, 0, 12.4, g + .03); edge(q, -.8, 5.6, g, 'stone'); gate(q, 6.4, g - .05, 24); edge(q, 7.4, 12.5, g, 'reed'); ball(P, q.X(1.3), q.U(2.2), g); ball(P, q.X(1.7), q.U(3.4), g, .36); ground(q, EDGE, 60, g); }
  { const g = .3, q = site(P, 1, ER, 60.2, 11.8); steep(q, g, .1, { m: ['g', 'w', 'w'], out: 1, car: 0 }); lawn(q, .3, 2.8, 0, 7.6, g + .03); edge(q, 0, 7.4, g, 'stone', { cell: 3, tint: [1, .95, .92] }); ground(q, 60, 72, g); }
  lamp(P, 4.75, 41.6); lamp(P, -4.1, 60.7, .1); lamp(P, 4.75, 60); for (const [x, u, k, sc, y] of [[-5.4, 44.2, 0, .66, 1.7], [6.2, 59.4, 1, .7, .3], [-9, 60.4, 2, .8, .4], [8, 71.6, 0, .8, .3]]) tree(P, x, u, k, y, sc);
  for (const [x, u, w, l, n, m] of [[-26, 40, 11, 11, 2, 'i'], [-25, 55, 10, 11, 2, 'w'], [26, 38, 11, 11, 2, 'g'], [25, 53, 10, 12, 2, 'k'], [27, 66, 11, 9, 2, 'n'], [41, 44, 12, 14, 3, 'w']]) plain(P, x, u, w, l, u < EDGE ? 1.4 : .3, n, { m }); wood(P, 35, 72, P.mob ? 9 : 14);
}

/* ================= 72-114: the raised crossing, the steep street ================= */
function third(P) {
  const { K, r } = P, a = 72.6, b = 84.4; P.floor(a, b, -70, 62, .012, G.ASPH, C.asph, 3); for (const [p, q, y] of [[a - .6, a, .09], [b, b + .6, .09]]) for (const [x0, x1] of [[-70, -EL], [ER, 62]]) { P.floor(p, q, x0, x1, y, G.SETT, C.walk, 9); K.box(x0, x1, 0, y, P.z(b + .01), P.z(b), G.GRAIN, C.kerb, 'F'); }
  P.floor(b, 85.05, -EL, ER, .012, G.ASPH, C.asph, 9);
  // red blocks, zebra stripes on them, white teeth before it
  P.floor(74.4, 82.6, -3.9, 5, .034, G.SETT, C.red, 9); for (let x = -3.5; x < 4.6; x += .95) P.floor(76.4, 80.6, x, x + .5, .046, G.GRAIN, C.line, 9); across(P, 'fang', 73.1, 74.1, -3.3, 3.3, () => .04, 2); across(P, 'fang', 82.9, 83.9, -3.3, 3.3, () => .04, 2);
  for (const x of [-68, 5.6]) P.floor(78.4, 78.55, x, x < 0 ? -4.5 : 60, .03, G.GRAIN, C.line, 9); for (const [x, u, y, o] of [[-13, 74, 0, { kind: 1 }], [-19, 74, 0, { kind: 2 }], [-12, 83, 1, { kind: 2 }], [12, 74, 1, { kind: 1 }], [24, 83, 0, { kind: 1 }]]) H.car(P, x, u, Math.PI / 2 * (y ? 1 : -1), .02, o);
  // houses along it
  for (const [x, u, w, l, n, m, pitch] of [[-16.5, 92, 10, 11, 2, 'w', 1], [-29, 92.5, 10.4, 11, 2, 'n', 0], [-42, 92, 11, 11, 2, 'i', 1], [-29, 65, 10, 9, 2, 'k', 0], [21, 92.5, 10, 11, 2, 'g', 1], [34, 92, 11, 11, 3, 'w', 0], [47, 92.5, 10, 11, 2, 'i', 1], [40, 65, 11, 9, 2, 'd', 1]]) plain(P, x, u, w, l, .3, n, { m, pitch: !!pitch, side: 0 }); for (const s of [-1, 1]) for (const [p, q] of [[10, 22], [24, 44]]) H.hedge(P, s * p, 85.6, s * q, 85.6, .7, .9, { y: .1, sides: [-1], size: .5, tint: [.85, .98, .72] });
  for (const [x, u, k, sc] of [[-23, 86.4, 1, .85], [15, 86.6, 0, .85], [28, 86.4, 2, .9], [-36, 86.6, 0, .9], [18, 71.4, 1, .8], [-21, 71.4, 2, .8]]) tree(P, x, u, k, .1, sc); lamp(P, -4.6, 72.3, .09); lamp(P, 5.6, 84.8, .09); lamp(P, -26, 84.8, .09, 1); lamp(P, 30, 72.2, .09);
  // up between granite edges
  street(P, 85, 114, 'asph'); for (const u of [90, 97, 104]) P.floor(u, u + .5, -3.35, 3.35, v => Y(v) + .03, G.SETT, C.band, 9); H.mark(P, S, 'slow', -1.6, 91.4, 1.2, 3, u => Y(u) + .05); manhole(P, 1.5, 100.6);
  { const g = 1.6, q = site(P, -1, EL, 86.4, 13); over(q, g, .45, { m: ['i', 'k'], car: 1 }); lawn(q, .3, 3.3, 5.5, 13, g + .03); edge(q, 5.7, 8.6, g, 'gabion'); gate(q, 9.5, g - .1, 21); edge(q, 10.6, 13.6, g, 'gabion'); pine(P, q.X(1.8), q.U(7.4), g, 5.8, { lean: 1 }); ball(P, q.X(1.4), q.U(11.8), g, .42); ground(q, 85, 100, g, .1); }
  { const g = 3.2, q = site(P, -1, EL, 100.8, 12.4); bricks(q, g, { m: ['c', 'w'], lit: 1 }); lawn(q, .3, 3.4, 0, 12.4, g + .03); edge(q, -.8, 5.8, g, 'stone'); gate(q, 6.7, g - .2, 27); edge(q, 7.8, 13.1, g, 'stone', { cell: 2, tint: [1, .95, .95] }); maple(P, q.X(1.9), q.U(9.9), g, 3.8); ball(P, q.X(1.5), q.U(1.6), g, .45); ground(q, 100, 114, g, 1.6); }
  { const g = .95, q = site(P, 1, EL, 86, 12.6); steep(q, g, 1.3, { m: ['n', 'w', 'w'], car: 0, roof: hex('#4a4644') }); lawn(q, .3, 2.8, 0, 7.6, g + .03); edge(q, -.6, 3.2, g, 'hedge'); gate(q, 4.1, g - .1, 12); edge(q, 5.2, 7.5, g, 'hedge'); ground(q, 85, 99, g, .1); }
  { const g = 2.75, q = site(P, 1, EL, 99.6, 13, 1); roofed(q, g, 2, { m: ['g', 't'], car: 2, a1: 8.8 }); lawn(q, .3, 2, 0, 8.8, g + .03); edge(q, 0, 3.4, g, 'stone'); gate(q, 4.3, g, 15); edge(q, 5.4, 8.7, g, 'stone'); pine(P, q.X(1.4), q.U(7.3), g, 5.4, { lean: -.8 }); ground(q, 99, 113.4, g, .95); }
  lamp(P, -4.15, 100.2); lamp(P, 4.15, 99.2); for (const [x, u, k, sc, y] of [[-5.6, 85.6, 2, .7, .3], [5.4, 98.9, 1, .72, 1.2], [-6.2, 113.4, 0, .74, 3.2]]) tree(P, x, u, k, y, sc); for (const [x, u, w, l, n, m] of [[-26, 107, 11, 10, 2, 'g'], [26, 107, 11, 11, 2, 'i']]) plain(P, x, u, w, l, 2.6, n, { m }); wood(P, 72, 116, P.mob ? 9 : 14);
}

/* ================= 114-160: the small park, the crest, the bend with the view ================= */
const out = u => { const t = sm((u - 127) / 8) * sm((165 - u) / 7); return -(3.65 + 4.4 * t); };
// what one slides along: a sill of granite, panes, a rail of steel at .95
function brink(P, a, b, x) {
  const { H: B, D } = P, st = P.max < 5 ? 1.5 : 1.9; P.wall(a, b, u => x(u) + .14, u => Y(u) - .1, u => Y(u) + .2, -1, W.STONE, M.s[1], B, 1.5); P.wall(a, b, u => x(u) - .14, u => Y(u) - 4.6, u => Y(u) + .2, 1, W.STONE, M.s[1], B, 1.5); P.floor(a, b, u => x(u) - .17, u => x(u) + .17, u => Y(u) + .2, G.GRAIN, C.kerb, 1.5);
  const n = Math.round((b - a) / st); T.sheet(P, a, b, x, u => Y(u) + .24, u => Y(u) + .9); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); B.rod([x(p), Y(p) + .95, P.z(p)], [x(q), Y(q) + .95, P.z(q)], .036, W.PLAIN, C.steel, 6); D.box(x(p) - .02, x(p) + .02, Y(p) + .2, Y(p) + .93, P.z(p) - .035, P.z(p) + .035, W.PLAIN, C.steel, 'FBRL'); }
}
function crest(P) {
  const { H: B, D, K, r } = P; street(P, 114, 160.05, 'pave'); P.floor(114, 131, -34, -EL, u => Y(u) - .02, G.GRASS, C.lawn, 9); P.floor(126, 164, u => out(u), -3.7, u => Y(u) + .024, G.SETT, C.walk, 1.5); brink(P, 127, 165, out);
  // left before it: a slope of grasses and round pines instead of a house, so that the view opens; a bench of timber at the rail, the great pine beside it
  { const q = site(P, -1, EL, 114.4, 12); edge(q, 0, 11.6, 3.25, 'reed', { cells: [4, 4, 7, 5, 4] }); for (const [d, a, h] of [[2.6, 2.2, 6.4], [3.6, 6, 7.4], [2.4, 9.6, 5.8]]) pine(P, q.X(d), q.U(a), 3.2, h, { lean: .8 }); for (const [d, a] of [[1.4, 3.6], [1.7, 7.6], [4.2, 3.8]]) ball(P, q.X(d), q.U(a), 3.2, .55); }
  pine(P, -6.5, 136.6, Y(136), 8.6, { lean: 1.6, wide: 1.5 }); for (const u of [143, 151.6]) T.bench(P, -6.2, u, 2.2, Y(u) + .03, { back: -1 }); lamp(P, -4.6, 129.6); lamp(P, -4.4, 160.5);
  // right: the children's park, on the inside of the bend: rubber, swings, a small house on legs with a slide, its sign, box round it
  const y = 3.34; P.floor(113.4, 131.4, EL, 17, y - .04, G.GRASS, C.lawn, 9); P.floor(115, 128.6, EL + 1.2, 13.4, y, G.ASPH, hex('#b08e62'), 9); P.floor(118.4, 124, EL + 2.2, 11, y + .012, G.ASPH, hex('#7f9a8a'), 9); { const q = site(P, 1, EL, 113.6, 18); edge(q, 0, 4.4, y, 'stone', { h: .5 }); edge(q, 8, 17.6, y, 'stone', { h: .5 }); }
  { const f = P.frame(0, 4.9, 118.1, y); for (const x of [4.25, 5.55]) P.box(B, x, 118.16, .04, .04, y, y + 1.75, W.WOOD, C.oak, 'FBRL'); H.sign(P, S, 'park', f, 0, 1.2, 1.5, .42, .02); }
  { const v = 126, x = 8.4, z = P.z(v), c = hex('#4f6f86'); for (const s of [-2.3, 2.3]) for (const e of [-.9, .9]) B.rod([x + s, y, z + e], [x + s, y + 2.4, z], .045, W.PLAIN, c, 6); B.rod([x - 2.4, y + 2.4, z], [x + 2.4, y + 2.4, z], .05, W.PLAIN, c, 6); const q = [0, 1].map(() => new KIT.Kit(KIT.WT)); [-1.05, 1.05].forEach((s, i) => { const k = q[P.mob ? 0 : i], c = P.mob ? s : 0; for (const e of [-.22, .22]) k.rod([c + e, -1.85, 0], [c + e, 0, 0], .012, W.PLAIN, HC.zinc, 3); k.box(c - .24, c + .24, -1.9, -1.85, -.13, .13, W.PLAIN, HC.black, 'FBRLTD'); }); const L = q.filter(k => k.i.length).map((k, i) => P.stand(k.mesh(KIT.M.wall, !P.mob), P.mob ? x : x - 1.05 + i * 2.1, y + 2.36, v)); let t = 0; P.tick((u, dt) => { t += dt; L.forEach((m, i) => { m.rotation.x = i ? .1 * Math.sin(t * 2.3 + 1) : .22 * Math.sin(t * 2.2); }); }); }
  { const x = 8.2, u = 120.8, z = P.z(u), w = .8, h = 1.35; for (const a of [-1, 1]) for (const b of [-1, 1]) P.box(B, x + a * w, u + b * w, .06, .06, y, y + 2.9, W.WOOD, C.oak, 'FBRL'); P.box(B, x, u, w + .05, w + .05, y + h - .1, y + h, W.WOOD, C.oak, 'FBRLTD'); for (const q of [1.6, 1.9, 2.2]) { P.box(D, x, u - w, w, .03, y + q - .1, y + q + .1, W.WOOD, C.oak, 'FB'); P.box(D, x + w, u, .03, w, y + q - .1, y + q + .1, W.WOOD, C.oak, 'RL'); } gable(P, P.frame(0, x, u - w - .1, 0), 1.9, 1.8, y + 2.9, .7, 't', { c: hex('#8a4a3e'), e: .1 }); const S2 = hex('#c9a13a'); B.quad([x - w, y + .3, z + .34], [x - w, y + h, z + .34], [x - w, y + h, z - .34], [x - w - .01, y + .3, z - .34], W.PLAIN, S2); B.quad([x - w - 2.1, y + .28, z + .32], [x - w, y + h, z + .32], [x - w, y + h, z - .32], [x - w - 2.1, y + .28, z - .32], W.PLAIN, S2); for (const e of [-.34, .34]) B.rod([x - w - 2.1, y + .42, z + e], [x - w, y + h + .16, z + e], .05, W.PLAIN, S2, 5); }
  T.bench(P, 12, 119, 2, y); T.bench(P, 12, 123.4, 2, y); for (const [x, u, k, sc] of [[6, 129.8, 1, .74], [14, 116, 0, .9], [14.6, 124.6, 2, .9], [5.9, 114.6, 0, .6]]) tree(P, x, u, k, y, sc);
  // round the inside of the bend: low granite, a bed of grasses, box
  P.wall(131.2, 160, EL, u => Y(u) - .2, u => Y(u) + .42, 1, W.STONE, M.s[1], B, 1.5); P.floor(131.2, 160, EL, EL + .3, u => Y(u) + .42, G.GRAIN, C.kerb, 1.5); P.floor(131.2, 160, EL + .3, 9, u => Y(u) + .36, G.GRASS, C.lawn, 2); for (let u = 132; u < 159; u += P.mob ? 1.1 : .7) P.L.tuft(4.5 + r() * .5, Y(u) + .34, P.z(u), .85, .55 + r() * .35, any(r, [4, 4, 7, 5]), [1, .98, .76], r, .7); for (let u = 134; u < 158; u += 4) ball(P, 5.9 + r() * .5, u, Y(u) + .36, .5);
  // the pine hill across the valley and the houses at its foot, square to the next leg; the first of the roofs below
  H.rigid(P, LEG2, 160, () => { P.floor(70, 159, -50, -4.2, .04, G.GRASS, C.lawn, 9); GR.land(P, P.K, steps(96, 141, 7.5), [-5, 1, 5, 9, 13, 18], { y: (x, u) => .04 + 3.2 * sm((x - 1) / 14), col: (x, u) => mul(GR.blend(C.lawn2, C.wood, noise(x * .3, u * .3)), .85 + .3 * noise(x, u)), lay: () => G.GRASS }); below(P, [[-17, 152.6, 10, 10, -2.6, 2, 'i', 1], [-17.4, 139.6, 10, 10, -2.6, 2, 'w', 0], [-28, 152, 11, 12, .1, 2, 'k', 0], [-28.5, 137, 11, 11, .1, 2, 'g', 1], [-43, 148, 12, 12, .1, 2, 'w', 1], [-43, 133, 12, 11, .1, 2, 'n', 0], [-29, 122, 11, 11, .1, 2, 'w', 1], [-44, 118, 12, 11, .1, 2, 'i', 0]]); far(P, 67, 160, P.mob ? 16 : 28); });
}
const below = (P, list) => { for (const [x, u, w, l, y, n, m, pitch] of list) plain(P, x, u, w, l, y, n, { m, pitch: !!pitch, foot: .5, sun: !pitch && u % 2 > .5, side: 1 }); };
// the ground beside the second leg, in its metres: low by the street of the houses below, up again to the garden of the last bend, and to the pines, where the next place's hill (LAND) begins at x -62.5
const lie = (x, u) => Math.max(.05, LAND(u - 232.55, -66.55 - x) * Math.max(sm((-x - 50) / 12), sm((u - 187) / 12)));
const wild = (x, u) => mul(GR.blend(GR.blend(C.lawn2, C.lawn, noise(x * .1, u * .1)), GR.blend(C.wood, C.litter, noise(x * .1, u * .1) * .6), sm((-x - 54) / 12)), .75 + .4 * noise(x * .4, u * .4));
// the foot of the hill, and the pines on it
function far(P, a, b, n) { const r = P.r; GR.land(P, P.K, steps(a, b, 7), [-63, -60, -57, -53, -48], { y: lie, col: wild, lay: () => G.GRASS });
  for (let i = 0; i < n; i++) { const u = lerp(a + 14, 146, (i + r()) / n), x = -64 - r() * r() * 74; GR.pine(P, x, lie(x, u), u, 8.5 + r() * 4, { pads: 4, cards: 7, sides: 4, wide: 1.8, bend: 1.3, lean: (r() - .5) * 2, tint: [.6, .78, .46] }); } }

/* ================= 160-216: along the edge, up the six steps ================= */
function terrace(P) {
  const { H: B, D, r } = P; street(P, 160, 188.4, 'pave'); street(P, 188.4, 190, 'sett'); street(P, 194, 216.05, 'sett'); brink(P, 165, 213, () => -3.65); P.floor(160, 216, -3.8, -3.6, u => Y(u) + .02, G.GRAIN, C.kerb, 3);
  // six steps of granite, a smooth strip for wheels up their middle, warning tiles before and after, a rail on the right
  for (let i = 0; i < 6; i++) { const u = 190 + i * 4 / 6, y = i < 5 ? 5 + .9 * (i + 1) / 6 - .03 : 5.912; for (const [p, q] of [[-3.6, -.8], [.8, 3.76]]) { B.box(p, q, y - .3, y + .01, P.z(u + 4 / 6), P.z(u), W.STONE, mul(M.s[1], 1.02), 'FT'); P.box(D, (p + q) / 2, u + .05, (q - p) / 2, .035, y + .008, y + .018, W.PLAIN, C.dark, 'FT'); } } P.floor(189.8, 194.1, -.8, .8, u => Y(u) + .024, G.GRAIN, C.kerb, 1); for (const x of [-.8, .8]) P.wall(190, 194, x, u => Y(u) - .2, u => Y(u) + .03, x < 0 ? 1 : -1, W.PLAIN, C.kerb, B, 1);
  across(P, 'tact', 189, 189.6, -3.3, 3.3, () => 5.045, 11); across(P, 'tact', 194.4, 195, -3.3, 3.3, () => 5.945, 11); { const x = 3.6, p = [[x, 5.92, 189.4], [x, 5.92, 190], [x, 6.84, 194], [x, 6.84, 194.6]].map(([a, b, c]) => [a, b, P.z(c)]); for (let i = 0; i < 3; i++) B.rod(p[i], p[i + 1], .026, W.PLAIN, C.steel, 6); for (const q of p) D.rod([q[0], q[1] - .93, q[2]], q, .022, W.PLAIN, C.steel, 5); for (const e of [-3.3, 3.42]) { P.box(B, e, 188.2, .07, .07, 5, 5.8, W.PLAIN, C.frame, 'FBRLT'); } }
  { const f = P.frame(0, 4.25, 188.9, 5); D.rod([4.25, 5, P.z(188.94)], [4.25, 7.5, P.z(188.94)], .03, W.PLAIN, C.steel, 6); H.sign(P, S, 'foot', f, 0, 2.05, 1.05, .33, 0); }
  // right, uphill: gardens held by granite, one step above the other, a house over its garage, a black gable; past the steps a lawn as high as the path
  const step = (q, a0, a1, g, k, o) => { edge(q, a0, a1, g, k, o); };
  { const g = 4.9, q = site(P, 1, EL, 160.4, 13.6); const h = long(q, 3.9, 3.7, { m: 'w' }); lawn(q, .5, 3.6, 7.8, 13.6, h + .02); step(q, 7.9, 14, h, 'stone'); pine(P, q.X(2), q.U(11.2), h, 5.6, { lean: -1 }); ground(q, 159, 174.4, g, 3.2, 26); }
  { const g = 6, q = site(P, 1, EL, 175, 12.8); steep(q, g, 5.02, { m: ['g', 'z', 'z'], lit: 1, car: 0 }); lawn(q, .4, 2.8, 0, 7.6, g + .03); step(q, -.5, 7.4, g, 'gabion'); ball(P, q.X(1.5), q.U(2), g); ball(P, q.X(1.8), q.U(5.6), g, .4); ground(q, 174.4, 189.4, g, 4.9, 26); }
  { const g = 5.98, q = site(P, 1, EL, 195.4, 13); bricks(q, g, { m: ['i', 'w'] }); lawn(q, .3, 3.4, -.6, 21, g + .02); edge(q, -1, 1.4, g, 'reed'); edge(q, 13.4, 20.4, g, 'hedge', { h: .7 }); path(q, [[.4, 7.2], [1.1, 7.3], [1.8, 7.1], [2.5, 6.9]], g + .03); maple(P, q.X(2.2), q.U(10.6), g, 4); maple(P, q.X(4.6), q.U(16.4), g, 3.4); pine(P, q.X(3), q.U(19.6), g, 6.6, { lean: -1 }); ground(q, 189.4, 217, g, 5, 26); }
  lamp(P, 4.15, 174.4); lamp(P, 4.15, 195); lamp(P, 4.15, 209.4); for (const [x, u, k, sc, y] of [[6, 189.8, 1, .74, 5.6], [5.8, 174.9, 0, .66, 5.8]]) tree(P, x, u, k, y, sc); manhole(P, 1.2, 168); manhole(P, -1, 184);
  for (const [x, u, w, l, n, m] of [[24, 166, 11, 12, 2, 'k'], [24, 181, 10, 12, 2, 'w'], [25, 198, 11, 13, 2, 'n']]) plain(P, x, u, w, l, 6, n, { m });
  // left, downhill: a planted slope, roofs, a street with its cars, more roofs, the wood
  const bank = (x, u) => lerp(Y(u) - .5, lie(x, u), sm((-3.9 - x) / 7)); GR.land(P, P.K, steps(160, 216, 4), [-63, -60, -57, -53, -48, -34, -22, -11, -8.6, -6.4, -3.9], { y: bank, col: (x, u) => x > -30 ? mul(GR.blend(C.lawn2, C.wood, noise(x * .5, u * .3) * sm((x + 16) / 4)), .8 + .3 * noise(x, u)) : wild(x, u), lay: () => G.GRASS }); P.floor(150, 188, -22.6, -18.6, .1, G.ASPH, C.asph, 9); for (let i = 0; i < (P.mob ? 12 : 22); i++) { const x = -4.9 - r() * 3.4, u = 160 + r() * 54; ball(P, x, u, bank(x, u), .6 + r() * .4); }
  below(P, [[-13.4, 166.5, 9.6, 11, -2.6, 2, 'n', 1], [-13.2, 180, 9.6, 11, -2.3, 2, 'w', 0], [-29, 167, 11, 12, .1, 2, 'w', 1], [-29.4, 182, 11, 12, .1, 2, 'g', 0], [-44, 163, 12, 12, .1, 2, 'g', 0], [-44, 178, 12, 11, .1, 2, 'k', 1]]);
  { const q = site(P, -1, 7.6, 200, 13); bricks(q, 5.6, { m: ['g', 'k'] }); ball(P, -7, 201.4, 5.6, .6); ball(P, -6.6, 209, 5.6, .5); }
  for (const [x, u, k, sc] of [[-17, 174, 0, .7], [-15, 189.6, 1, .7], [-26, 196, 2, .8], [-36.6, 174.6, 1, .9], [-36.4, 189.8, 0, .9], [-40, 200, 2, .9], [-8.6, 173.6, 2, .5]]) tree(P, x, u, k, bank(x, u), sc); for (const u of [164, 170, 177.4]) H.car(P, -21.6, u, 0, .12, { kind: 0 }); 
}

/* ================= 216-246: the bend before the house of concrete and timber ================= */
function corner(P) {
  const { H: B, D, r } = P, y = 5.9; street(P, 216, 246.05, 'sett'); P.floor(214, 247, -30, -EL, y - .03, G.GRASS, C.lawn, 2); P.floor(214, 247, EL + .28, 9, y + .02, G.GRASS, C.lawn, 1.5);
  // inside the bend: a low hedge, a lawn, one maple
  P.wall(214.6, 246, -EL, y - .2, y + .3, -1, W.STONE, M.s[1], B, 1.5); P.floor(214.6, 246, -EL - .28, -EL, y + .3, G.GRAIN, C.kerb, 1.5); H.hedge(P, -4.45, 215, -4.45, 245, .7, .5, { y: y + .1, size: P.mob ? .46 : .38, sides: [1], tint: [.85, .98, .72] }); maple(P, -7.4, 231, y, 4); ball(P, -5.8, 224, y); ball(P, -6, 238, y, .42);
  // outside: the lawn runs up to it; paving under the rider's line
  P.wall(214, 243, EL, y - .3, y + .34, 1, W.STONE, M.s[1], B, 1.5); P.floor(214, 243, EL, EL + .3, y + .34, G.GRAIN, C.kerb, 1.5); for (let u = 215; u < 242; u += P.mob ? 1 : .6) P.L.tuft(EL + .7 + r() * .5, y + .2, P.z(u), .9, .55 + r() * .4, any(r, [4, 4, 5, 7]), [1, .98, .76], r, .8);
  H.rigid(P, LEG2, 229, () => { const f = u => P.frame(0, 0, u, y), v = (x0, x1, u0, u1, y0, y1, m, o) => { const q = { s: 1 }; skin(B, x0, x1, y0, y1 + .3, P.z(u1), P.z(u0), m, M[m][1]); B.box(x0 - .03, x1 + .03, y1 + .3, y1 + .36, P.z(u1) - .03, P.z(u0) + .03, W.PLAIN, C.frame, 'FBRLT'); if (o && o.D) B.box(x0, x1, y0, y1, P.z(u1), P.z(u0), W.WOOD, C.oak, 'D'); if (o && o.F) P.on(P.frame(0, 0, u0, y0), () => { for (const g of o.F) glaze(P, ...g); }); };
    P.floor(214, 262, EL, 40, y - .02, G.GRASS, C.lawn, 9); P.floor(236, 262, -22, EL, y - .02, G.GRASS, C.lawn, 9);
    // the ground floor back in the shade, timber and glass; a long body of fair concrete over it that stands out toward the rider; a box of folded metal on top, a roof garden before it
    v(-9.4, 8.6, 243.6, 252, y, y + 3, 'o', { F: [[-8.6, -3.2, .06, 2.6, 'l'], [-2.8, 1.6, 0, 2.7, 'v'], [2.2, 3.4, .02, 2.3, 'D'], [4, 8, .06, 2.6, 'w']] }); v(-12, 6.4, 241.2, 251, y + 3, y + 6.4, 'c', { D: 1, F: [[-11.9, -5.6, .7, 2.7, 'c'], [-3.6, -.6, .4, 3, 'v'], [.6, 5.4, .7, 2.7, 'w']] }); v(-7, 2.6, 244.6, 251, y + 6.4, y + 9.1, 'z', { F: [[-6, -1.4, .3, 2.3, 'l'], [.4, 1.8, .3, 2.3, 'v']] });
    B.quad([-12, y + 3, P.z(251)], [-12, y + 3, P.z(241.2)], [-12, y + 6.7, P.z(241.2)], [-12, y + 6.7, P.z(251)], W.CONC, M.c[1]); T.guardX(P, -11.8, 6.2, 241.4, y + 6.74, 1.05); for (let i = 0; i < 12; i++) P.L.tuft(-11.4 + i * 1.5, y + 6.7, P.z(242), .8, .5 + r() * .5, any(r, [4, 7, 5]), [1, 1, .75], r, .6);
    // its pine, stones in the lawn, a low wall of dry stone to the path; what stands beside it
    pine(P, -7.4, 238.4, y, 7.8, { lean: 1.8, wide: 1.5 }); pine(P, 8.4, 239.6, y, 6.2, { lean: -.8 }); for (const [x, u, w] of [[-4.6, 238.6, .5], [-3.4, 239.4, .35], [3.2, 238.6, .55], [4.4, 237.6, .4]]) ball(P, x, u, y, w); for (let i = 0; i < 6; i++) P.box(B, 2.7 - i * .1, 236.9 + i * 1.05, .45, .3, y, y + .05, W.PLAIN, mul(C.gran, .9 + r() * .2), 'FBRLT');
    plain(P, 18, 247, 11, 11, y - .2, 2, { m: 'w', pitch: true, side: 1 }); plain(P, 19, 231, 10, 11, y, 2, { m: 'n', pitch: false }); plain(P, 32, 240, 12, 12, y - .5, 2, { m: 'i' }); });
  lamp(P, 4.2, 229); lamp(P, -4.2, 244.8);
}

/* ================= 246-292: between the last houses, under their bridge, up the planks ================= */
function last(P) {
  const { H: B, D, r } = P, y = 5.86; street(P, 246, 275, 'sett'); P.floor(244, 293, -34, -EL, y - .05, G.GRASS, C.lawn, 9); P.floor(244, 293, EL, 34, y - .05, G.GRASS, C.lawn, 9);
  // left: two houses close to the path, their upper floors over its edge; right: the garden wall one slides along, a garden, a house further back
  { const q = site(P, -1, EL, 246.8, 13); edge(q, -.6, 13.2, y, 'reed'); q.vol(1.5, 10, 0, 12.4, y, y + 2.9, 'n', { top: 'none', foot: 1, S: [[1, 2, .05, 2.3, 'D'], [3, 7.4, .08, 2.5, 'b'], [8.6, 11.4, .1, 2.6, 'v']], F: [[1, 3.4, .9, 2.4, 'w']] }); q.vol(.3, 9.4, -.2, 12.8, y + 2.9, y + 6.2, 'w', { under: 1, S: [[.06, 4.6, .6, 2.6, 'c'], [6, 7, .3, 2.8, 'v'], [8, 12, .6, 2.6, 'w']], F: [[.06, 3, .6, 2.6, 'c'], [4.6, 5.4, .4, 2.7, 'w']] }); q.vol(3, 8.6, 3, 9, y + 6.2, y + 8.8, 'z', { S: [[.6, 4.4, .3, 2.1, 'w']], F: [[1, 3.6, .4, 2, 'l']] }); }
  { const q = site(P, -1, EL, 261, 13); edge(q, 0, 13.4, y, 'hedge', { h: .6 }); q.vol(1.7, 10, 0, 12, y, y + 2.9, 'c', { top: 'none', foot: 1, S: [[1, 5, .08, 2.5, 'w'], [6, 7, .05, 2.3, 'D'], [8, 11, 1, 2.4, 'w']] }); q.vol(.5, 9.6, .4, 12, y + 2.9, y + 5.4, 't', { under: 1, top: 'none', S: [[1, 3.4, .5, 2, 'w'], [4.6, 7.6, .3, 2.3, 'b'], [9, 10.6, .5, 2, 'w']] }); q.pitch(.5, 9.6, .4, 12, y + 5.4, 2.8, 't', { off: -.14 }); }
  { const x = 3.74, c = M.s[1]; P.wall(247, 275, x, y - .3, y + .8, 1, W.STONE, c, B, 4); P.box(B, x + .15, 247, .15, .05, y - .2, y + .8, W.STONE, c, 'F'); P.floor(247, 275, x - .04, x + .36, y + .8, G.GRAIN, C.kerb, 9); for (let u = 247.4; u < 275; u += 2.3) D.box(x - .15, x + .1, y + .86, y + .89, P.z(u) - .02, P.z(u) + .02, W.PLAIN, C.steel, 'FBT'); B.rod([3.6, Y(248) + .95, P.z(247.4)], [3.6, Y(274) + .95, P.z(274.6)], .034, W.PLAIN, C.steel, 6); }
  { const q = site(P, 1, 7.4, 247.6, 13, 1); P.floor(247, 275, EL + .3, 10, y + .55, G.GRASS, C.lawn, 9); roofed(q, y + .5, y + .5, { m: ['w', 'o'], bare: 1, a1: 12.6 }); }
  { const q = site(P, 1, 6.2, 261.4, 13); q.vol(.6, 9, 0, 12, y + .5, y + 3.4, 'g', { top: 'deck', S: [[1, 5.4, .1, 2.5, 'l'], [7, 11, .9, 2.3, 'w']], F: [[1, 4, .8, 2.3, 'w']] }); q.vol(3.8, 9.4, 1.6, 10, y + 3.4, y + 6.4, 'z', { S: [[.8, 4.6, .1, 2.3, 'w'], [5.6, 7.6, .3, 2.5, 'v']], F: [[1, 3.6, .5, 2.2, 'w']] }); }
  for (const [x, u] of [[4.9, 251], [5.1, 256.4], [4.9, 266], [5.2, 271.4]]) ball(P, x, u, y + .55, .5); maple(P, 5.6, 253.6, y + .5, 3.6); pine(P, 5.4, 260.2, y + .5, 6, { lean: -1 }); for (let u = 262; u < 275; u += P.mob ? 1.1 : .7) P.L.tuft(4.4 + r() * .4, y + .52, P.z(u), .8, .45 + r() * .4, any(r, [7, 4, 5]), [1, 1, .8], r, .6);
  // the bridge from one house to the roof terrace of the other: steel, boards beneath, panes to both sides
  { const u0 = 264.4, u1 = 266, h = y + 3.44; P.floor(u0, u1, -4.4, 6.9, h + .02, G.PLANK, hex('#a08a6c'), 9); B.box(-4.4, 6.9, h - .3, h, P.z(u1), P.z(u0), W.PLAIN, C.frame, 'FB'); B.box(-4.4, 6.9, h - .28, h - .27, P.z(u1), P.z(u0), W.WOOD, C.oak, 'D'); for (const u of [u0 + .05, u1 - .05]) T.guardX(P, -4.3, 6.8, u, h + .02, 1.08); for (const x of [-2.4, 0, 2.4]) P.box(D, x, (u0 + u1) / 2, .2, .06, h - .31, h - .28, LAMP, C.lamp, 'D'); }
  // the walk of planks on its white steel, as the terraced houses have it
  const Y2 = u => Y(u); deck(P, 275, 292.05, -3.78, 3.78, u => Y(u) + .02); across(P, 'tact', 273.6, 274.3, -3.3, 3.3, u => Y(u) + .045, 11); for (const s of [-1, 1]) { P.wall(275, 292, s * 3.84, u => y - .3, u => Y2(u) + .05, -s, W.PLAIN, hex('#cfccc4'), B, 9); P.wall(275, 292, s * 3.84, u => y - .3, u => Y2(u) + .05, s, W.PLAIN, hex('#cfccc4'), B, 9); frost(P, 275.3, 292, s * 3.8, Y2); }
  { P.box(D, -4.6, 274.9, .035, .035, y, y + 2.3, W.PLAIN, C.frame, 'FBRL'); H.sign(P, S, 'roof', P.frame(0, -4.6, 274.85, y), 0, 1.85, 1.25, .42, 0); }
  { const q = site(P, -1, 5.4, 277, 13); steep(q, y, y, { m: ['g', 'w', 'w'], roof: hex('#5a5f62'), car: 2 }); } { const q = site(P, 1, 6, 277.6, 13); over(q, y, y, { m: ['i', 'k'], out: 1, car: 2 }); } pine(P, -5, 276, y, 6.6, { lean: 1 }); pine(P, 5.2, 291, y, 6, { lean: -1 }); lamp(P, 4.3, 275.4, y + .5); if (!P.mob) for (const [x, u, k, sc] of [[-6.4, 260.4, 0, .7], [8.6, 276, 1, .8]]) tree(P, x, u, k, y, sc);
  for (const [x, u, w, l, n, m] of [[-24, 254, 11, 12, 2, 'k'], [-25, 270, 10, 12, 2, 'g'], [27, 254, 11, 12, 2, 'i'], [28, 270, 11, 12, 2, 'w']]) plain(P, x, u, w, l, y - 1, n, { m });
}

// fewer draws: the rails' steel goes into the piece's own small things, on phones the stems of the pines into its walls (as reddish wood)
const thrift = P => { const own = P.own, red = hex('#8a5a42'), stem = Object.create(P.H); stem.vert = (x, y, z, a, b, c, t, u, v) => P.H.vert(x, y, z, a, b, c, mul(red, t[0] * .9), u * 4, v, W.WOOD); P.own = (m, o) => m === T.mat.steel() ? P.D : P.mob && m === GR.bark() ? stem : own.call(P, m, o); };
const finish = (f, at) => P => { thrift(P); f(P); H.carsUp(P); gone(P, P.mob ? P.b + 10 : at); GR.done(P, GR.leafy('brook', 0xffffff)); };
export const pieces = [[0, 72, P => { first(P); second(P); }, 104], [72, 114, third, 146], [114, 160, crest, 232], [160, 216, terrace, 246], [216, 292, P => { corner(P); last(P); }, 326]].map(([a, b, f, at]) => [a, b, H.tidy(finish(f, at))]);
export const roof = u => u > 263.4 && u < 267 ? 3.1 : undefined;   // under the bridge between the last houses
export const rails = [{ u: 164, len: 48, x: -3.65, h: .95, name: '전망 길 난간', kind: 'steel', rise: 1 }, { u: 248, len: 26, x: 3.6, h: .95, name: '정원 담장', kind: 'steel', rise: 1 }];
export const folk = [
  { u: 20.4, x: 4.3, at: 's', yaw: 2.6 }, { u: 62, x: 4.4, lo: 3.9, hi: 4.8 }, { u: 84.8, x: -9, y: .09, at: 's', yaw: 3 }, { u: 85, x: 11, y: .09, lo: 7, hi: 20 }, { u: 116.6, x: 10.4, y: 3.34, at: 's', yaw: 2.4 }, { u: 124, x: 10, y: 3.34, at: 's', yaw: -.6 },
  { u: 140, x: -6.4, at: 'e', lo: -7.4, hi: -6 }, { u: 148, x: -6.8, at: 's', yaw: 2.4 }, { u: 157, x: -6, at: 's', yaw: -1.6 }, { u: 205, x: 6.6, y: 6, at: 's', yaw: 1.2 }
];

/* ---------- what is in the way ---------- */
export const things = {
  doorstep: { dim: [.75, .32, .5], n: 3, say: '택배 상자에 부딪힘', why: ['택배 상자 충돌', '문 앞에 내려 둔 상자는 뛰어넘을 수 있어요.'], en: ['Hit the parcels', 'Hit the parcels', 'The boxes left at the gate can be jumped.'], make(K, r) { for (const [x, w, h] of [[-.44, .3, .3 + r() * .1], [.16, .28, .24 + r() * .14], [.58, .16, .2]]) { const c = mul(hex('#a9814f'), .85 + r() * .3); K.box(x - w, x + w, 0, h, -.28, .28, W.PLAIN, c, 'FBRLT'); K.box(x - .03, x + .03, .01, h + .003, -.283, .283, W.PLAIN, hex('#c9b48a'), 'FBT'); K.box(x + w * .3, x + w * .8, h * .3, h * .7, .28, .283, W.PLAIN, hex('#d9d6cd'), 'F'); } const c = mul(hex('#b08a58'), .9 + r() * .2); K.box(-.6, -.2, .3 + r() * .02, .48, -.2, .2, W.PLAIN, c, 'FBRLT'); } },
  recycle: { dim: [.62, .45, .72], n: 2, say: '분리수거함에 부딪힘', why: ['분리수거함 충돌', '내놓은 분리수거함은 옆으로 비켜 가세요.'], en: ['Hit the recycling boxes', 'Hit the recycling boxes', 'Go round the boxes put out for recycling.'], make(K, r) { [hex('#5f7f8f'), hex('#6f8a5f'), hex('#8f8a80')].forEach((c, i) => { const x = -.4 + i * .4, h = .5 + (i % 2) * .06; K.box(x - .18, x + .18, .02, h, -.3, .3, W.PLAIN, c, 'FBRL'); K.box(x - .195, x + .195, h, h + .04, -.315, .315, W.PLAIN, mul(c, .8), 'FBRLT'); K.box(x - .12, x + .12, h * .45, h * .72, .3, .304, W.PLAIN, hex('#d9d6cd'), 'F'); for (let k = 0; k < 3; k++) { const X = x - .1 + r() * .2, Z = -.18 + k * .18; K.rod([X, h + .02, Z], [X + .03, h + .16 + r() * .05, Z], .04, W.PLAIN, any(r, [hex('#8fa9a0'), hex('#c9c4b6'), hex('#6f8f6a')]), 6, .02); } }); } },
  barrow: { dim: [.5, .8, .8], n: 2, say: '정원 손수레에 부딪힘', why: ['정원 손수레 충돌', '흙을 나르던 손수레예요. 옆으로 돌아가세요.'], en: ['Hit a wheelbarrow', 'Hit a wheelbarrow', 'Somebody is planting: go round the wheelbarrow.'], make(K, r) { const c = hex('#4f6f5a'); K.quad([-.28, .34, .36], [.28, .34, .36], [.4, .66, .5], [-.4, .66, .5], W.PLAIN, c); K.quad([.28, .34, -.3], [-.28, .34, -.3], [-.4, .66, -.52], [.4, .66, -.52], W.PLAIN, c); K.quad([.28, .34, .36], [.28, .34, -.3], [.4, .66, -.52], [.4, .66, .5], W.PLAIN, c); K.quad([-.28, .34, -.3], [-.28, .34, .36], [-.4, .66, .5], [-.4, .66, -.52], W.PLAIN, c); K.quad([-.36, .6, .46], [.36, .6, .46], [.36, .6, -.47], [-.36, .6, -.47], W.PLAIN, C.soil); for (const x of [-.22, .22]) { K.rod([x, .32, -.55], [x * 1.5, .62, .85], .022, W.WOOD, C.oak, 5); K.rod([x, 0, .36], [x, .36, .3], .018, W.PLAIN, HC.zinc, 5); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283; K.rod([0, .2 + Math.sin(a) * .17, -.62 + Math.cos(a) * .17], [0, .2 + Math.sin(b) * .17, -.62 + Math.cos(b) * .17], .035, W.PLAIN, HC.black, 5); } for (let i = 0; i < 5; i++) { const x = -.2 + (i % 3) * .2, z = -.25 + Math.floor(i / 3) * .34; for (let k = 0; k < 4; k++) { const a = r() * 6.28; K.rod([x, .6, z], [x + Math.cos(a) * .1, .74 + r() * .06, z + Math.sin(a) * .1], .014, W.PLAIN, any(r, [hex('#6f8f3f'), hex('#84a04e')]), 3); } K.rod([x, .7, z], [x, .78, z], .05, W.PLAIN, any(r, [hex('#a85a7a'), hex('#c9a13a'), hex('#7a6a9a')]), 6, .02); } } },
  boxball: { dim: [.46, .46, 1.2], n: 2, say: '큰 화분에 부딪힘', why: ['큰 화분 충돌', '회양목 화분은 무거워요. 옆으로 돌아가세요.'], en: ['Hit a big planter', 'Hit a big planter', 'The planter is heavy: go round it.'], make(K, r) { const c = any(r, [hex('#8f8f8a'), hex('#5a5e60')]); K.box(-.38, .38, 0, .56, -.38, .38, W.CONC, c, 'FBRL'); K.box(-.4, .4, .5, .57, -.4, .4, W.CONC, mul(c, 1.08), 'FBRL'); K.box(-.36, .36, .5, .53, -.36, .36, W.PLAIN, C.soil, 'T'); for (const [y0, y1, a, b] of [[.54, .66, .2, .36], [.66, .84, .36, .4], [.84, 1.02, .4, .32], [1.02, 1.14, .32, .16]]) K.rod([0, y0, 0], [0, y1, 0], a, W.PLAIN, mul(hex('#56703a'), .7 + y1 * .4), 11, b); K.disc(0, 1.14, 0, .16, W.PLAIN, hex('#6a8446'), 11); for (let i = 0; i < 40; i++) { const a = r() * 6.28, v = r() * 1.7 - .6, m = Math.cos(v) * .4, x = Math.cos(a) * m, z = Math.sin(a) * m, y = .84 + Math.sin(v) * .3; K.rod([x, y, z], [x * 1.05, y + .03, z * 1.05], .045, W.PLAIN, mul(hex('#66823f'), .8 + r() * .5), 4, .02); } } },
  mower: { dim: [.52, .58, .46], n: 1, say: '로봇 잔디깎이에 부딪힘', why: ['로봇 잔디깎이 충돌', '마당을 빠져나온 로봇이에요. 넓은 쪽으로 비켜 가세요.'], en: ['Hit a robot mower', 'Hit a robot mower', 'It has got out of its garden: go round on the wide side.'], make(K) { const c = hex('#d2cfc6'), d = hex('#2f3336'), o = hex('#c9662c'), f = [[.38, .12, .56], [.38, .12, -.52], [.3, .32, -.44], [.27, .37, .42]], L = f.map(([x, y, z]) => [-x, y, z]);
    K.quad(...f, W.PLAIN, c); K.quad(L[1], L[0], L[3], L[2], W.PLAIN, c); K.quad(L[0], f[0], f[3], L[3], W.PLAIN, c); K.quad(f[1], L[1], L[2], f[2], W.PLAIN, d); K.quad(L[3], f[3], f[2], L[2], W.PLAIN, c); K.box(-.13, .13, .34, .4, -.24, .2, W.PLAIN, o, 'FBRLT'); K.box(-.3, .3, .15, .19, .55, .575, W.PLAIN, d, 'FT');
    for (const s of [-1, 1]) { K.rod([s * .36, .17, -.3], [s * .5, .17, -.3], .17, W.PLAIN, d, 13); K.rod([s * .5, .17, -.3], [s * .52, .17, -.3], .17, W.PLAIN, mul(d, 1.6), 13, .05); K.rod([s * .33, .06, .4], [s * .4, .06, .4], .06, W.PLAIN, d, 8); K.box(s * .2 - .05, s * .2 + .05, .27, .3, .5, .53, LAMP, C.lamp, 'FT'); }
    K.rod([0, .4, -.18], [0, 1, -.18], .012, W.PLAIN, d, 4); for (const [a, b] of [[0, .3], [.3, 0]]) K.quad([a, .98, -.18], [b, .98, -.18], [b, .78, -.18], [a, .78, -.18], W.PLAIN, o); } }
};
export function rows(r) {
  const s = () => r() < .5 ? 1 : -1, low = ['doorstep', 'recycle'], out = [[4, 'cups', 0, { n: 4 }]];
  { const q = s(); out.push([27, any(r, low), q * 1.9], [27.5, 'cups', -q * 1.3, { n: 5 }]); if (r() < .6) out.push([29, 'walk', q * 2.2, { stand: 1 }]); out.push([51, 'cups', 0, { n: 5, gap: 2, hop: 1 }], [66, any(r, ['doorstep', 'boxball', 'cone']), -q * 1.9], [66.4, 'cups', q * 1.3, { n: 4 }]); }
  out.push([83.5, 'cups', 0, { n: 4 }]); { const q = s(); out.push([94, any(r, ['doorstep', 'recycle', 'cone']), q * 1.9], [96, 'cups', -q * 1.4, { n: 5 }]); if (r() < .6) out.push([103, 'walk', q * 2.4, { stand: 1 }]); out.push([105, any(r, ['barrow', 'boxball', 'recycle']), -q * 1.9]); }
  out.push([116.6, 'cups', 0, { n: 5, gap: 2.2, hop: 1 }], [144, any(r, ['boxball', 'doorstep']), -1.9], [145, 'cups', 1.3, { n: 6, gap: 2.6 }]); { const q = s(); out.push([175, 'cups', -q * 1.3, { n: 4 }]); } out.push([183, 'cups', 0, { n: 4, gap: 2, hop: 1 }], [201, 'cups', 0, { n: 7, gap: 2.4, hop: 1 }]);
  { const q = s(); out.push([211, any(r, ['barrow', 'boxball', 'cone']), q * 1.9], [212, 'cups', -q * 1.3, { n: 4 }]); } out.push([229, 'cups', -1.3, { n: 6, gap: 2.6 }]); { const q = s(); out.push([259, 'cups', -q * 1.5, { n: 5 }], [277.5, any(r, ['barrow', 'recycle']), q * 2.05]); } out.push([280, 'cups', 0, { n: 5 }]);
  return out;
}
export const en = { '서판교 주택 거리': 'West Pangyo Houses', '어린이공원': "Children's park", '계단 주의': 'Mind the steps', '테라스 ↑': 'Terraces ↑', '차고 앞 주차 금지': 'Garage: no parking', '보행자 길 ↑': 'Footpath ↑', '전망 길 난간': 'View walk railing', '정원 담장': 'Garden wall' };
