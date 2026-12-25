/* 사옥 벽돌길: the first room of a lap, between the office houses of the valley as they stand there. Over the crossing onto the red-brick way with its dark bands, a tan
   pierced front on the left, sheer glass on the right, benches, clipped hedges and young trees on their three poles; straight ahead the house with the great opening in its middle,
   before which the way turns right and climbs a ramp onto the timber deck. Over the delivery lane in one leap, round to the left among the planters, off the deck's edge and out
   under a house that stands on slanted columns. What does not follow the way is given in metres of the map (MAP: X to the right, F ahead, as the way starts). */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { World, towers } from './world.js';
import * as FC from '../facade.js';
import * as CITY from '../city.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import * as T from './glass.js';
import { brick, seat, lamp, young } from './shore.js';
import { standers } from './people.js';
const { G, W, HC, hex, mul, LAMP, GLOW, CLOTH } = KIT, { steps, clamp, noise } = GR, R = ROOMS.find(r => r.id === 'offices'), LEN = R.d1 - R.d0;
const L0 = [], Y = u => lineAt(R, clamp(u, 0, LEN), L0)[1], MAP = new World(R), [X2, F2] = MAP.at(92), [X3, F3] = MAP.at(168);   // the second leg runs along +X at F2, the third along +F at X3
const UP = 2.6, RAMP = [74, 86], GAP = [98.2, 110], EDGE = 155, ST = LEN - 11, LANE = [98.8, 109.4], SOF = 10.6, WIDE = 5.4;   // the deck's height, its ramp, the lane one leaps over, its end; the street beyond; the underside of the raised house; half the brick way
const C = { slab: hex('#a9a69e'), pave: hex('#b4aa9c'), brick: hex('#a9705c'), band: hex('#5c5a5a'), kerb: hex('#b9b4a8'), stone: hex('#c4c0b6'), white: hex('#dfe3e4'), steel: hex('#9aa1a5'), dark: hex('#2b2f33'), deck: hex('#8b6547'), wood: hex('#a5733f'), conc: hex('#a3a199'), asph: hex('#5c5c60'), line: hex('#dedacd'), gold: hex('#c9a53a'), grass: hex('#77924a'), warm: hex('#ffe3b4'), sof: hex('#c9ccca'), pole: hex('#23272a') };
const S = HM.sheet([['name', 512, 128, HM.board('사옥 벽돌길', '#2f3a3f', '#f1efe6')], ['info', 256, 256, HM.board(['안내'], '#1f5f6b', '#f4f2ea', { round: 20 })], ['cafe', 512, 128, HM.board('구내 카페', '#3b2c22', '#f3e3c4')], ['lunch', 512, 128, HM.board('구내식당', '#d8d4c8', '#33383b')], ['a', 128, 128, HM.board('A동', '#2f3a3f', '#f1efe6')], ['b', 128, 128, HM.board('B동', '#2f3a3f', '#f1efe6')], ['c', 128, 128, HM.board('C동', '#2f3a3f', '#f1efe6')],
  ['up', 128, 256, (g, w, h) => { g.strokeStyle = '#f3f0e6'; g.lineWidth = 20; g.lineJoin = 'miter'; for (const y of [.3, .58, .86]) { g.beginPath(); g.moveTo(w * .14, h * y); g.lineTo(w / 2, h * (y - .2)); g.lineTo(w * .86, h * y); g.stroke(); } }], ['slow', 256, 256, HM.paint(['천', '천', '히'], '#f3f0e6')], ['load', 512, 256, HM.paint(['하역 차로'], '#e7c04a')]], 1024);
const flat = (Q, x0, x1, f0, f1, y, L, c, k = Q.K) => k.quad([x0, y, -f0], [x1, y, -f0], [x1, y, -f1], [x0, y, -f1], L, c), slab = (Q, k, x0, x1, f0, f1, y0, y1, L, c, f = 'FBRLT') => k.box(x0, x1, y0, y1, -f1, -f0, L, c, f);
const on = (X, F, n0, n1) => { const q = MAP.from(X, F, n0, n1); return [q[0], q[1], q[2]]; };

/* ---------- the houses. up: how high its foot hangs over the street ---------- */
const house = (k, x0, x1, f0, f1, h, seed, up = 0) => { const g = FC.office([x0, -f1, x1, -f1, x1, -f0, x0, -f0], h, seed, k, { rich: false, road: [-1, 0], ends: true }); if (up) for (const m of (g.g || g).children) m.geometry.translate(0, up, 0); return g; };
// a piece's houses and what belongs to them, all that wear the same in one mesh: few draws
const stand = (P, n0, n1, list, more) => { FC.init(P.mob); return MAP.build(P, n0, n1, Q => { towers(Q, list.map(a => house(...a))); if (more) more(Q); }); };
const kind = (P, t) => P.mob ? 0 : t;   // a phone draws one kind of tree
// the paved ground between them, in cells of the map; mine(u): whose piece it is
function ground(P, a, b, x0, x1, f0, f1) {
  const plaza = (X, F) => X > -12 && X < 36 && F > 44 && F < 79; MAP.build(P, Math.max(0, a - 10), Math.min(LEN, b + 10), Q => GR.land(Q, Q.K, steps(f0, f1, 4), steps(x0, x1, 4), { y: () => -.012, t: 3, col: (x, f) => mul(plaza(x, f) ? C.brick : C.slab, .84 + .3 * noise(x * .13, f * .13)), lay: (x, f) => { const u = MAP.from(x, f, 0, LEN)[1]; return u >= a && u < b ? plaza(x, f) ? G.WEAVE : G.SLAB : null; } }), { recv: true });
}
/* ---------- small things ---------- */
// a rail with panes: white posts, glass, a round bar on top; y may follow the ramp
const rail = (P, a, b, x, y, h = 1.02) => T.guard(P, a, b, x, y, h, { c: C.white, len: 1.9 });
// after dark: warm light lying on the ground
const pool = (P, x, u, w, l, y = .05) => P.own(CITY.C.poolMat, { cast: false, recv: false, near: true, order: 2 }).quad([x - w, y, P.z(u - l)], [x + w, y, P.z(u - l)], [x + w, y, P.z(u + l)], [x - w, y, P.z(u + l)], 0, [1, 1, 1], [0, 0, 1, 0, 1, -1, 0, -1]);
// a tree in the paving: an iron grate round its foot
const street = (P, x, u, y = 0, s = .85, type = 0) => { P.floor(u - .7, u + .7, x - .7, x + .7, y + .03, G.GRAIN, C.dark); for (let i = 0; i < 6; i++) P.floor(u - .62 + i * .22, u - .56 + i * .22, x - .62, x + .62, y + .036, G.GRAIN, C.steel); GR.tree(P, x, u, y, { s, type: kind(P, type), bg: 0 }); };
// a round planter of stone with something clipped in it, and maybe a pine; it stands at (X, F) of the map
function tub(P, X, F, r0, h, n0, n1, pine = 0, y = 0) { const [x, u] = on(X, F, n0, n1), z = P.z(u), { H, L, r } = P; H.rod([x, y, z], [x, y + h, z], r0 * .94, W.STONE, C.stone, 18, r0); H.disc(x, y + h - .03, z, r0 - .14, W.PLAIN, hex('#3a3026'), 16); H.rod([x, y + h - .02, z], [x, y + h + .02, z], r0, W.STONE, mul(C.stone, 1.08), 18); L.dome(x, y + h + .1, z, r0 * .8, .42, r0 * .8, P.mob ? 16 : 30, 1, .34, r, { seg: 8, ring: 3, tint: [.72, .9, .5] }); if (pine) HM.pine(P, x, u, pine, y + h - .1, { lean: .09 }); }
// a long planter on the deck: x0..x1, u0..u1 along the way
const box = (P, x0, x1, u0, u1, y, what = 'mix', o = {}) => T.bed(P, x0, x1, u0, u1, y, .46, what, { c: C.stone, d: P.mob ? 1.2 : 2.4, n: 60, tall: .5, ...o });
// cafe tables with somebody at them
const table = (P, x, u, y, k = 0) => { HM.prop(P, ['pmA', 'pmB', 'pmC'][k % 3], x, u, y, k * 1.3, 70); if (!P.mob || k % 2 === 0) HM.prop(P, 'pmSit' + (k % 3), x, u, y, k * 1.3, 60); };
const bollard = (P, x, u) => { P.H.rod([x, 0, P.z(u)], [x, .82, P.z(u)], .07, W.PLAIN, C.steel, 10); P.H.rod([x, .68, P.z(u)], [x, .74, P.z(u)], .075, W.PLAIN, C.dark, 10); };

/* ---------- 0-41: over the crossing and in between the two houses ---------- */
function gate(P) {
  const { H, r } = P; P.floor(0, 9, -72, 62, .008, G.ASPH, C.asph, 4); for (let x = -70; x < 60; x += 7.4) if (Math.abs(x + 1.8) > 6.4) P.floor(4.43, 4.57, x, x + 3.6, .02, G.GRAIN, C.gold, 60); for (let i = 0; i < 9; i++) P.floor(.8, 8.2, -4.2 + i * .98, -3.7 + i * .98, .022, G.GRAIN, C.line, 9);
  for (const [a, b] of [[-72, -WIDE], [WIDE, 62]]) { P.floor(9, 12.2, a, b, .13, G.WEAVE, C.brick, 6); H.box(a, b, 0, .13, P.z(9) - .02, P.z(9) + .02, W.PLAIN, C.kerb, 'F'); H.box(a, b, 0, .13, P.z(12.2) - .02, P.z(12.2) + .02, W.PLAIN, C.kerb, 'B'); } for (const s of [-1, 1]) P.box(H, s * WIDE, 10.6, .02, 1.6, 0, .13, W.PLAIN, C.kerb, s > 0 ? 'L' : 'R');
  brick(P, 9, 41, WIDE); ground(P, 0, 41, -56, 56, 12.2, 80.2); for (const x of [-5, -3.9, 3.9, 5]) bollard(P, x, 10.2);
  for (const s of [-1, 1]) {
    T.hedge(P, s > 0 ? 6.3 : -7.4, s > 0 ? 7.4 : -6.3, 14, 40.6, 0, .72, [.7, .92, .5]); T.bed(P, s > 0 ? 7.7 : -11.6, s > 0 ? 11.6 : -7.7, 13.6, 41, 0, .3, 'grass', { c: C.kerb, w: .14, n: P.mob ? 30 : 90, d: 1, tall: .22 }); P.floor(13.8, 40.8, s > 0 ? 7.9 : -11.4, s > 0 ? 11.4 : -7.9, .27, G.GRASS, C.grass, 9);
    for (let i = 0; i < 4; i++) street(P, s * 5.85, 16.4 + i * 7.4, 0, .8 + r() * .14, 0); for (let i = 0; i < 3; i++) GR.tree(P, s * 9.8, 18 + i * 10 + (s > 0 ? 3 : 0), .25, { s: 1.02 + r() * .2, type: kind(P, s > 0 ? 0 : 3) });
    for (let i = 0; i < 3; i++) seat(P, s * 4.95, 20.1 + i * 7.4, 0, s); for (const u of [13.4, 27.6]) { lamp(P, s * 5.95, u + (s > 0 ? 0 : 5), 0, s); pool(P, s * 4.6, u + (s > 0 ? 0 : 5), 2.6, 3); }
  }
  // the name of the place on a slab of its own; the way in
  P.box(H, -6.5, 12.9, .9, .12, 0, 1.7, W.STONE, C.dark); HM.sign(P, S, 'name', P.frame(0, -6.5, 12.77), 0, .95, 1.62, .4, .02); HM.sign(P, S, 'info', P.frame(0, -6.5, 12.77), 0, .3, .5, .5, .02); HM.mark(P, S, 'slow', 0, 39.4, 1.7, 3, .035);
  // left: the tan house, pierced like a honeycomb, a white roof held out over its foot; right the glass one (piece 41) with its cafe
  stand(P, 0, 58, [['box', -46, -15.4, 13, 62, 41, 305], ['band', -92, -58, 8, 52, 47, 311], ['band', 62, 88, 18, 50, 62, 317]], Q => { slab(Q, Q.H, -15.4, -11.9, 15, 58, 5.3, 5.75, W.PLAIN, C.white, 'FBRLTD'); for (let f = 17; f < 58; f += 5.6) { Q.H.rod([-12.4, 0, -f], [-12.4, 5.3, -f], .16, W.PLAIN, C.white, 10); slab(Q, Q.D, -14.2, -13.2, f + 1.6, f + 2.4, 5.24, 5.3, GLOW, C.warm, 'D'); } });
  P.on(P.frame(-1, -11.86, 24), () => H.box(-2.5, 2.5, 5.2, 5.95, -.06, .04, W.PLAIN, C.dark, 'FTDRL'), [H]); HM.sign(P, S, 'lunch', P.frame(-1, -11.8, 24), 0, 5.24, 2.7, .66, .03);
  // the glass bridge from house to house overhead
  bridge(P, 30.5, 34.6, 12.2, 15.8);
}
// a bridge of glass across the way: a white floor and roof, panes between, lights and a handrail inside
function bridge(P, u0, u1, y0, y1) {
  const { H, D } = P, a = -15.4, b = 13.6, z0 = P.z(u1), z1 = P.z(u0), pane = T.own(P, T.mat.pane(), { cast: false, recv: false, order: 3 }); H.box(a, b, y0 - .5, y0, z0, z1, W.SEAM, C.white, 'FBTD'); H.box(a, b, y1, y1 + .35, z0 - .15, z1 + .15, W.PLAIN, C.white, 'FBTD');
  for (const z of [z0, z1]) { pane.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], 0, [1, 1, 1]); for (let x = a; x <= b + .1; x += 2.9) H.rod([x, y0, z], [x, y1, z], .07, W.PLAIN, C.white, 6); for (let x = a; x < b - .1; x += 5.8) { H.rod([x, y0, z], [x + 2.9, y1, z], .05, W.PLAIN, C.white, 5); H.rod([x + 2.9, y1, z], [x + 5.8, y0, z], .05, W.PLAIN, C.white, 5); } D.rod([a, y0 + 1.05, z], [b, y0 + 1.05, z], .03, W.PLAIN, C.steel, 5); }
  for (let x = a + 1.4; x < b; x += 2.9) D.box(x - .7, x + .7, y1 - .06, y1 - .02, (z0 + z1) / 2 - .12, (z0 + z1) / 2 + .12, GLOW, C.warm, 'FBD');
}
/* ---------- 41-86: before the house with the opening, round to the right, up the ramp ---------- */
function turn(P) {
  const { H, D, r } = P; brick(P, 41, RAMP[0] + .1, WIDE); ground(P, 41, 86, -56, 56, 12.2, 80.2);
  // its foot: broad steps, the glass hall behind them; pines and tubs before it, three poles with plain flags
  MAP.build(P, 38, 104, Q => { for (let i = 0; i < 4; i++) slab(Q, Q.H, -10 - i * -.4, 12 - i * .4, 76.4 + i * .6, 80, i * .15, i * .15 + .15, W.STONE, mul(C.stone, .92 + i * .04), 'FBRLT'); for (const [x, c] of [[-17, '#2f6f8f'], [-14.4, '#e6e4da'], [-11.8, '#4f8a5b']]) { Q.H.rod([x, 0, -75.5], [x, 11, -75.5], .07, W.PLAIN, C.steel, 8, .045); const k = hex(c); for (const s of [0, 1]) { const p = [[x + .06, 10.7, -75.5], [x + .06, 9.3, -75.5], [x + 1, 9.15, -75.3 - s * .02], [x + 1, 10.6, -75.3], [x + 2, 9.35, -75.66], [x + 2, 10.8, -75.66]]; s ? (Q.D.quad(p[2], p[1], p[0], p[3], CLOTH, k), Q.D.quad(p[4], p[2], p[3], p[5], CLOTH, k)) : (Q.D.quad(p[1], p[2], p[3], p[0], CLOTH, k), Q.D.quad(p[2], p[4], p[5], p[3], CLOTH, k)); } } });
  for (const [X, F, q, h, p] of [[-7.4, 67.5, 1.7, .55, 8.4], [-2.2, 72.6, 1.25, .5, 0], [15.6, 73.2, 1.7, .55, 7.6], [23.4, 72.4, 1.25, .5, 0], [-9.4, 57.6, 1.25, .5, 6.6], [9.4, 52.4, 1.3, .5, 6.4]]) tub(P, X, F, q, h, 41, 90, p); for (const [X, F, s, t] of [[-18, 66, 1.1, 0], [-22, 73, 1, 3], [28.5, 73.6, .95, 0], [-26, 58, 1.1, 0], [12.4, 55.8, .7, 0]]) { const [x, u] = on(X, F, 41, 90); street(P, x, u, 0, s, t); }
  for (const s of [-1, 1]) for (const u of [44.4]) lamp(P, s * 6, u, 0, s); { const [x, u] = on(4.6, 71, 41, 90); lamp(P, x, u, 0, -1); pool(P, x, u, 3.4, 3.4); }
  // the ramp: pale concrete with dark strips to stop one slipping, walls that grow with it, a rail each side
  const y = u => Y(u), w = 4.55; P.floor(RAMP[0], RAMP[1], -w, w, u => y(u) + .014, G.GRAIN, C.conc, 1); for (let u = RAMP[0] + 1; u < RAMP[1] - .4; u += 1.15) P.floor(u, u + .16, -3.4, 3.4, v => y(v) + .024, G.GRAIN, C.dark, .2); HM.mark(P, S, 'up', 0, 80.6, 1.8, 2.8, u => y(u) + .034);
  for (const s of [-1, 1]) { P.wall(RAMP[0], RAMP[1], s * w, -.05, y, -s, W.STONE, C.stone); P.floor(RAMP[0], RAMP[1], s > 0 ? w - .3 : -w, s > 0 ? w : -w + .3, u => y(u) + .06, G.GRAIN, C.kerb, 1); rail(P, RAMP[0] + 1, RAMP[1], s * (w - .16), y); }
  for (const s of [-1, 1]) { T.bed(P, s > 0 ? 5.3 : -9.2, s > 0 ? 9.2 : -5.3, 80, 86, 0, .4, 'bloom', { c: C.stone, n: P.mob ? 16 : 40 }); GR.tree(P, s * 7.4, 83.4, .3, { s: 1, type: 0 }); }
  standers(P, [[-4.6, 64.8, 2.5, 0], [-5.4, 65.4, -.6, 1], [3.6, 73.6, 3, 2], [4.6, 74.4, .4, 1], [-9.8, 62, 1.7, 4]].map(([X, F, a, k]) => { const q = on(X, F, 41, 90); return [q[0], 0, q[1], a - q[2], k]; }));
}
/* ---------- 86-122: on the deck, the lane, on again ---------- */
function deck(P) {
  const { H, D, r } = P, w = 4.75; ground(P, 86, 122, 12, 68, 12.2, 109);
  for (const [a, b] of [[RAMP[1], GAP[0]], [GAP[1], 122]]) { boards(P, a, b, w);
    for (const s of [-1, 1]) { P.wall(a, b, s * (w - .12), 0, UP - .34, -s, W.STONE, mul(C.dark, 1.5)); P.wall(a, b, s * w, UP - .36, UP + .02, -s, W.PLAIN, C.white); for (let u = a + .9; u < b - 1; u += 3) T.strip(P, s * (w - .1) - .02, s * (w - .1) + .02, .5, 1.9, u, u + 2.1, [1, .86, .62], s > 0 ? 'R' : 'L', true);
      box(P, s > 0 ? 3.95 : -w + .06, s > 0 ? w - .06 : -3.95, a + .5, b - (b > 100 ? 0 : 1.6), UP, s > 0 ? 'mix' : 'grass'); rail(P, a + .4, b - (b > 100 ? .1 : .5), s * 3.8, UP, .8); } }
  // the two edges one leaps from and to: a yellow line, a steel lip, what holds them
  for (const [u, f, e] of [[GAP[0], 'B', -1], [GAP[1], 'F', 1]]) { P.box(H, 0, u + e * .06, w, .06, UP - .5, UP + .03, W.PLAIN, C.white, 'FBT'); P.box(H, 0, u + e * .5, w - .2, .1, 0, UP - .4, W.STONE, mul(C.dark, 1.5), 'FB'); P.floor(Math.min(u + e * .12, u + e * .62), Math.max(u + e * .12, u + e * .62), -3.7, 3.7, UP + .034, G.GRAIN, C.gold); }
  for (const u of [90, 95]) HM.mark(P, S, 'up', 0, u, 1.9, 3, UP + .032);
  // the lane for deliveries, from the street on the right through to the next block: two ways, pavements, cars that pass below
  P.floor(LANE[0], LANE[1], -62, 54, .01, G.ASPH, C.asph, 4); for (const [a, b] of [[LANE[0], LANE[0] + 2], [LANE[1] - 2, LANE[1]]]) P.floor(a, b, -62, 54, .13, G.WEAVE, C.pave, 9); for (const u of [LANE[0] + 2, LANE[1] - 2]) P.box(H, -4, u, 58, .06, 0, .14, W.PLAIN, C.kerb, 'FBT'); for (let x = -60; x < 52; x += 6) if (Math.abs(x + 1.5) > 5.6) P.floor(104.03, 104.17, x, x + 3, .024, G.GRAIN, C.line); for (let i = 0; i < 6; i++) P.floor(101.2 + i * .98, 101.7 + i * .98, -3.4, 3.4, .026, G.GRAIN, C.line, 9);
  T.lane(P, 102.4, .01, 6.5, 96, P.mob ? 2 : 3, 1); T.lane(P, 105.8, .01, -7.5, 96, P.mob ? 2 : 3, 2); HM.mark(P, S, 'load', 14, 102.4, 3.6, 1.6, .03); for (const [x, u] of [[-9, 99.6], [10.5, 99.6], [-10.5, 108.6], [9.5, 108.6], [22, 108.6], [-24, 99.6]]) lamp(P, x, u, .13, x > 0 ? 1 : -1);
  for (const [x, u, s] of [[-15.5, 99.7, .85], [16.5, 99.7, .9], [-17.5, 108.5, .9], [15.5, 108.5, .85], [-27, 108.5, 1], [28, 99.7, 1]]) young(P, x, u, .12, s);
  standers(P, [[-2.9, .13, 99.7, 1.8, 0], [-2.1, .13, 99.9, -1.2, 1], [1.5, .13, 108.4, -.3, 2], [2.2, .13, 108.5, .5, 1], [3, .13, 108.3, -.6, 0], [-1.2, .13, 108.6, .2, 3], [6.8, .13, 99.8, 2.4, 4], [-7, .13, 108.4, .4, 0]]);
  // beside the deck, down on the ground: lawns with trees whose crowns come up to the rail
  for (const s of [-1, 1]) { for (const [a, b] of [[87, 97.4], [111.4, 121.6]]) { T.bed(P, s > 0 ? 5.6 : -10.8, s > 0 ? 10.8 : -5.6, a, b, 0, .4, 'mix', { c: C.kerb, n: P.mob ? 18 : 46, d: 1 }); P.floor(a + .2, b - .2, s > 0 ? 5.8 : -10.6, s > 0 ? 10.6 : -5.8, .36, G.GRASS, C.grass, 9); for (let u = a + 2; u < b; u += 5) GR.tree(P, s * (7.4 + r()), u, .3, { s: 1.1 + r() * .2, type: kind(P, s > 0 ? 0 : 3), bg: 0 }); } }
  // on the left the house with the opening: two halves, what joins them high up, the hall at its foot. On the right the sheer glass one
  stand(P, 14, 108, [['code', -36, -10, 80, 106, 56, 331], ['code', 12, 37.4, 80, 106, 56, 331], ['code', -10, 12, 81, 105, 20, 331, 36], ['sky', -10, 12, 82.6, 104, 11.5, 337], ['sky', 13.6, 38.4, 13.4, 51.4, 57, 341]], Q => { for (let x = -10; x < 12; x += 2.75) for (let f = 81; f < 105; f += 4) Q.H.quad([x, 36, -f - 4], [x + 2.75, 36, -f - 4], [x + 2.75, 36, -f], [x, 36, -f], W.SEAM, C.sof);
    slab(Q, Q.H, 11.2, 13.7, 17, 47, 4.4, 4.75, W.PLAIN, C.dark, 'FBRLTD'); for (let f = 19; f < 47; f += 5) slab(Q, Q.D, 11.8, 12.6, f, f + 1.2, 4.36, 4.4, GLOW, C.warm, 'D'); });
  T.strip(P, -4.6, 4.6, UP - .5, UP - .44, GAP[1] - .02, GAP[1], [1, .9, .7], 'F', true);
}
// the deck's boards: laid across the way, each a little other than the next, white steel along both edges
function boards(P, a, b, w) { const r = P.r, n = P.mob ? 1.2 : .6; for (let u = a; u < b - .01; u += n) P.floor(u, Math.min(b, u + n), -w, w, UP + .012, G.PLANK, mul(C.deck, .86 + r() * .26), 9); for (const s of [-1, 1]) P.floor(a, b, s > 0 ? 3.36 : -3.44, s > 0 ? 3.44 : -3.36, UP + .024, G.GRAIN, C.line); }
/* ---------- 122-190: the deck round to the left, off its edge, out under the raised house ---------- */
function out(P) {
  const { H, D, K, r } = P, w = 4.75; ground(P, 122, LEN, 48, 132, 24, 109); boards(P, 122, EDGE, w); for (const u of [127, 134, 141, 148]) HM.mark(P, S, 'up', 0, u, 1.6, 2.5, UP + .03);
  // left: rail and planters; below them trees
  P.wall(122, EDGE, -w, UP - .36, UP + .02, 1, W.PLAIN, C.white); P.wall(122, EDGE, -w + .3, 0, UP - .34, 1, W.STONE, mul(C.dark, 1.5)); rail(P, 122, EDGE - .4, -3.95, UP, .95); for (const [a, b] of [[122.4, 129], [131, 138], [140, 147], [149, 154]]) box(P, -w + .06, -4.08, a, b, UP, 'grass', { n: 30 });
  for (const [X, F, s] of [[72.6, 76.4, 1.15], [76.6, 83.4, 1.05], [67.4, 74, 1.1], [77.4, 91, 1]]) { const [x, u] = on(X, F, 110, 180); GR.tree(P, x, u, 0, { s, type: 0, bg: 0 }); }
  // the outer corner: the deck runs on to the raised house, with a cafe's tables, tubs, benches; its rail
  const X1 = X3 + 13.4, F0 = F2 - 4.75, F1 = 88.4; MAP.build(P, 112, 166, Q => { const n = 2.8, own = (x, f) => MAP.from(x, f, 112, 166); for (let x = X1; x > 62; x -= n) for (let f = F0; f < F1; f += n) { const g = Math.min(F1, f + n), q = own(x - n / 2, (f + g) / 2); if (q[0] < 3.4 || q[1] > EDGE + 2) continue; flat(Q, x - n, x, f, g, UP - .012, G.PLANK, mul(C.deck, .84 + r() * .2)); }
    slab(Q, Q.H, 64, X1 + .1, F0 - .1, F0, UP - .36, UP + .02, W.PLAIN, C.white, 'FBT'); slab(Q, Q.H, X1, X1 + .1, F0, F1, UP - .36, UP + .02, W.PLAIN, C.white, 'RLT'); slab(Q, Q.H, X3 + w, X1 + .1, F1, F1 + .1, UP - .5, UP + .02, W.PLAIN, C.white, 'FBT'); slab(Q, Q.H, X3 + w, X1, F1 - .4, F1 - .3, 0, UP - .4, W.STONE, mul(C.dark, 1.5), 'B');
    const G1 = T.own(Q, T.mat.pane(), { cast: false, recv: false, near: true, order: 3 }), bar = (a, b) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.9); for (let i = 0; i < n; i++) { const p = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], q = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n]; G1.quad([p[0], UP + .06, -p[1]], [q[0], UP + .06, -q[1]], [q[0], UP + 1, -q[1]], [p[0], UP + 1, -p[1]], 0, [1, 1, 1]); Q.H.rod([p[0], UP + 1.04, -p[1]], [q[0], UP + 1.04, -q[1]], .03, W.PLAIN, C.white, 5); Q.H.rod([p[0], UP, -p[1]], [p[0], UP + 1.04, -p[1]], .028, W.PLAIN, C.white, 5); } };
    bar([66, F0 + .2], [X1 - .1, F0 + .2]); bar([X1 - .1, F0 + .2], [X1 - .1, F1 - .2]); bar([X1 - .1, F1 - .2], [X3 + w + .2, F1 - .2]);
    // the raised house: its underside with lines of light, the slanted columns, the glass hall between them
    for (let x = X3 - 10.6; x < X1 + 1; x += 3) for (let f = 91; f < 108; f += 3.4) Q.H.quad([x, SOF, -f - 3.4], [x + 3, SOF, -f - 3.4], [x + 3, SOF, -f], [x, SOF, -f], W.SEAM, C.sof); for (let f = 92.7; f < 108; f += 3.4) slab(Q, Q.D, X3 - 9, X1, f - .09, f + .09, SOF - .05, SOF - .01, GLOW, C.warm, 'FBD');
    for (const f of [94, 105]) { T.vee(Q, X3 - 7.4, f, 0, SOF, 1.7, 0, C.white, .36); T.vee(Q, X3 + 8, f, 0, SOF, 1.7, 0, C.white, .36); } for (const f of [66, 78]) T.vee(Q, X1 + 3.2, f, 0, SOF, 0, 3.4, C.white, .4); });
  stand(P, 100, LEN, [['teal', X3 - 10.6, X1 + 1.2, 91, 108.2, 24, 351, SOF], ['teal', X1 + 1.2, 128, 54, 108.2, 47, 351, SOF], ['teal', X1 + 6, 127, 57, 107, 11.4, 353], ['band', 56, 72.6, 80, 107, 63, 357], ['grid', 55.6, 101, 20, 51, 44, 359]]);
  for (const [X, F, k] of [[89.6, 63.6, 0], [94, 67.6, 1], [93.4, 73.6, 2], [92.8, 80.4, 3], [79.4, 61.9, 4]]) { const [x, u] = on(X, F, 112, 166); table(P, x, u, UP, k); } for (const [X, F, q] of [[96, 62, 1], [96.4, 71, .9], [96.2, 85.6, 1], [72.6, 61.6, .8], [84.4, 61.6, .85]]) tub(P, X, F, q, .5, 112, 166, X > 90 ? 3.4 : 0, UP);
  P.floor(EDGE - .6, EDGE - .1, -w + .2, 3.7, UP + .034, G.GRAIN, C.gold); P.box(H, 0, EDGE - .06, w, .06, UP - .5, UP + .03, W.PLAIN, C.white, 'FBT'); P.box(H, 0, EDGE - .4, w - .2, .08, 0, UP - .4, W.STONE, mul(C.dark, 1.5), 'B');
  // down on the brick again, under the house and out to the street
  brick(P, EDGE, ST - 3, WIDE); for (const u of [160.4, 166]) HM.mark(P, S, 'up', 0, u, 1.7, 2.6, .034); for (const s of [-1, 1]) { T.hedge(P, s > 0 ? 6 : -6.9, s > 0 ? 6.9 : -6, 163.4, 174.4, 0, .6, [.7, .92, .5]); seat(P, s * 4.95, 170, 0, s); lamp(P, s * 5.8, 176.4, 0, s); pool(P, s * 4.4, 176, 2.6, 2.6); bollard(P, s * 4.3, 178.4); bollard(P, s * 5.2, 178.4); }
  HM.sign(P, S, 'cafe', P.frame(0, 9.2, 162.9), 0, UP + 1.5, 2.6, .64, .03); P.on(P.frame(0, 9.2, 162.9), () => H.box(-1.4, 1.4, UP + 1.44, UP + 2.2, -.06, .02, W.PLAIN, C.dark, 'FBRLTD'), [H]); for (const x of [8, 10.4]) H.rod([x, 0, P.z(162.94)], [x, UP + 2.2, P.z(162.94)], .04, W.PLAIN, C.dark, 5);
  P.floor(ST, LEN + .05, -72, 62, .008, G.ASPH, C.asph, 4); for (const [a, b] of [[-72, -WIDE], [WIDE, 62]]) { P.floor(ST - 3, ST, a, b, .13, G.WEAVE, C.brick, 6); H.box(a, b, 0, .13, P.z(ST) - .02, P.z(ST) + .02, W.PLAIN, C.kerb, 'B'); H.box(a, b, 0, .13, P.z(ST - 3) - .02, P.z(ST - 3) + .02, W.PLAIN, C.kerb, 'F'); } P.floor(ST - 3, ST, -WIDE, WIDE, .006, G.WEAVE, C.brick, 2); for (let i = 0; i < 9; i++) P.floor(ST + .8, LEN - .8, -4.2 + i * .98, -3.7 + i * .98, .022, G.GRAIN, C.line, 9);
  standers(P, [[88.4, 62.4, 2.6, 0], [89.2, 61.9, -.4, 1], [95.4, 77.4, 1.6, 2], [70.6, 61.8, .3, 1]].map(([X, F, a, k]) => { const q = on(X, F, 112, 166); return [q[0], UP, q[1], a - q[2], k]; }));
}
const finish = f => P => { f(P); GR.done(P, GR.leafy('brook', 0xffffff)); HM.towersUp(P); };
export const pieces = [[0, 41, gate], [41, 86, turn], [86, 122, deck], [122, LEN, out]].map(([a, b, f]) => [a, b, finish(f)]);

/* ---------- light, edges, people ---------- */
export const mood = () => null;
export const roof = u => u > 30.2 && u < 34.9 ? 11.6 : u > 172.8 - 12 && u < 178.6 ? SOF - .1 : undefined;
export const rails = [{ u: 87, len: 10.6, x: 3.8, h: .8, name: '데크 난간', kind: 'steel', rise: 1 }];
export const folk = [
  { u: 10.6, x: -10, y: .13, lo: -24, hi: -7 }, { u: 10.9, x: 14, y: .13, lo: 7.4, hi: 24 }, { u: 11.2, x: 9, y: .13, lo: 7, hi: 30 },
  { u: 24, x: -4.6, y: 0, v: 1.2, low: 1 }, { u: 33, x: 4.7, y: 0, v: -1.25 }, { u: 40, x: -4.7, y: 0, v: -1.2 }, ...[[-4.95, 27.5, 1.57], [4.95, 20.1, -1.57]].map(([x, u, yaw]) => ({ u, x, y: .45, at: 's', yaw, low: 1 })),
  { u: 99.8, x: -9, y: .13, lo: -26, hi: -5 }, { u: 108.4, x: 8, y: .13, lo: 5, hi: 26 }, { u: 100, x: 12, y: .13, lo: 5.4, hi: 28 },
  { u: 166, x: 4.6, y: 0, v: 1.2 }, { u: 172, x: -4.7, y: 0, v: -1.2 }, { u: 177.6, x: 9, y: .13, lo: 6.4, hi: 20 }, { u: 177.4, x: -9, y: .13, lo: -22, hi: -6.4 }
];
/* ---------- what is in the way ---------- */
export const things = {
  planter: { dim: [.62, .32, .72], n: 3, say: '화분에 걸림', why: ['긴 화분에 걸림', '낮은 화분은 뛰어넘거나 옆으로 비켜 가세요.'], en: ['Caught on a planter', 'Caught on a planter', 'A low planter can be jumped, or go round.'], make(K, r) { K.box(-.6, .6, 0, .44, -.24, .24, W.STONE, C.stone, 'FBRL'); K.box(-.62, .62, .4, .46, -.26, .26, W.STONE, mul(C.stone, 1.08), 'FBRLT'); for (let i = 0; i < 7; i++) { const x = -.48 + i * .16, h = .16 + r() * .14, c = mul(hex(i % 3 ? '#5d7f38' : '#b9566a'), .8 + r() * .4); K.rod([x, .44, (r() - .5) * .2], [x + (r() - .5) * .08, .46 + h, (r() - .5) * .22], .1, W.PLAIN, c, 6, .05); } } },
  parcels: { dim: [.6, .42, 1.15], n: 2, say: '택배 상자에 부딪힘', why: ['택배 상자 충돌', '쌓아 둔 택배는 높아요. 옆으로 돌아가세요.'], en: ['Hit the parcels', 'Hit the parcels', 'The parcels are stacked high: go round.'], make(K, r) { K.box(-.56, .56, .1, .16, -.38, .38, W.PLAIN, C.steel, 'FBRLTD'); for (const [x, z] of [[-.46, -.3], [.46, -.3], [-.46, .3], [.46, .3]]) K.rod([x - .03, .06, z], [x + .03, .06, z], .06, W.PLAIN, C.dark, 8); for (const [x0, x1, y0, y1, z0, z1] of [[-.52, .06, .16, .56, -.34, .3], [.09, .52, .16, .48, -.3, .34], [-.44, .3, .56, .88, -.3, .26], [-.3, .16, .88, 1.14, -.2, .22], [.32, .52, .48, .7, -.2, .2]]) { const c = mul(hex('#b48a5c'), .85 + r() * .28); K.box(x0, x1, y0, y1, z0, z1, W.PLAIN, c, 'FBRLT'); K.box((x0 + x1) / 2 - .03, (x0 + x1) / 2 + .03, y0, y1 + .004, z0 - .004, z1 + .004, W.PLAIN, mul(hex('#d8c39a'), 1), 'FBT'); } } }
};
export function rows(r, lap) {
  const out = [], q = () => r() < .5 ? 1 : -1, any = a => a[Math.floor(r() * a.length)], still = ['planter', 'parcels', 'board', 'parkbench'];
  // one thing at a time, where it is seen in time (js/roomsight.js), the clear way shown by its cups; the first time through a little less
  { const s = lap ? q() : 1; out.push([15, 'cups', 0, { n: 3 }], [28.6, any(['parcels', 'planter']), s * 2.35], [28, 'cups', -s * 1.1, { n: 5 }]); if (lap) { if (r() < .5) out.push([19.6, any(still), -s * 2.35]); out.push([50.4, any(['planter', 'parkbench', 'board']), -2.4]); } }
  out.push([57, 'cups', 1.5, { n: 6, gap: 2.8 }], [80, 'cups', 0, { n: 4, gap: 2.6 }], [104.4, 'cups', 0, { n: 6, gap: 2.2, hop: 1 }]);
  out.push([127.2, any(['planter', 'parkbench', 'board']), 2.4], [131, 'cups', -1.4, { n: 7, gap: 2.8 }], [160.4, 'cups', 0, { n: 5, gap: 2.3, hop: 1 }]);
  // the way out stands between two things, wide apart
  out.push([180.4, any(['parcels', 'planter']), -2.75], [180.4, any(['board', 'planter', 'parkbench']), 2.75], [178, 'cups', 0, { n: 4 }]);
  return out;
}
export const en = { '사옥 벽돌길': 'Office Row', '데크 난간': 'Deck rail', '구내 카페': 'Staff cafe', '구내식당': 'Canteen', '안내': 'Information' };
