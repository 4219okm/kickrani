/* 운중천 여울: on through the green valley on the dark path between new reeds and last year's, under a side street's bridge, round a bend: a weir of natural stone and
   concrete lies across the stream, white water coming down its three steps, a fish ladder at its left end and between the two the ramp its keepers use. Up that, over the open water
   behind the crest, and across the wide still pool on a low concrete ford a hand above it; the way turns up out of the valley toward the offices. Heights: 0 the street, WL and WH the water below and above. */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { World } from './world.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import * as B from './brook.js';
const { G, W, hex, mul } = KIT, { lerp, sm, clamp, noise } = GR, { C } = B, R = ROOMS.find(r => r.id === 'weir'), LEN = R.d1 - R.d0, MAP = new World(R);
const L0 = [], way = u => lineAt(R, clamp(u, 0, LEN), L0), X = u => way(u)[0], Y = u => way(u)[1], HW = u => way(u)[2];
const WL = -3.3, WH = -.9, B0 = 44, B1 = 55.4, CEIL = -.35, SLAB = [106, 124], RAMP = 124, EDGE = 142, LIP = 143.4, FORD = [157, 203], END = 306;   // the water below and above; the bridge; the slab over the ladder's outflow; the ramp, the weir's crest, the ford
/* ---------- the lie of the land ---------- */
const left = u => u < LIP ? lerp(5.4, -6.6, sm((u - 99) / 13)) : u < 246 ? lerp(-9, -15.2, sm((u - 194) / 20)) : lerp(-15.2, -41, sm((u - 246) / 48));
const right = u => u < 186 ? lerp(14.2, 15.4, sm((u - 100) / 20)) : u < 246 ? lerp(15.4, -4.9, sm((u - 186) / 20)) : lerp(-4.9, -26, sm((u - 246) / 48));   // the water's edges
const V = new B.Valley(R, { way, c: u => (left(u) + right(u)) / 2, h: u => (right(u) - left(u)) / 2, skew: () => 1, wl: u => u < LIP ? WL : WH, top: u => 1.5 * sm((u - 128) / 34) * (1 - sm((u - 238) / 44)),
  toe: (u, s) => s < 0 ? u < LIP ? lerp(4.5, 9.2, sm((u - 98) / 14)) : 2.8 - left(u) : u < 186 ? right(u) + 3 : lerp(18.4, 4.6, sm((u - 186) / 20)), run: (u, s) => s < 0 ? u < 112 ? 11 : 12 : u < 196 ? 12 : 10.6,
  low: (u, s) => s < 0 ? u < 100 ? Y(u) - .05 : u < LIP ? lerp(-2.95, -.4, sm((u - 118) / 24)) : lerp(-.55, -.1, sm((u - 246) / 30)) : u < LIP + 3 ? lerp(-2.95, -.55, sm((u - 134) / 12)) : u < 206 ? -.55 : Math.min(-.02, Y(u) - .05), gap: u => u > EDGE + .4 && u < FORD[0] - .4 });
const under = u => u > B0 + .3 && u < B1 - .3;
{ const bare = V.bare; V.bare = function (x, u) { const h = bare.call(this, x, u); return under(u) && Math.abs(x) < 30 ? Math.min(h, -.55) : h; }; }
V.skin = (x, u) => under(u) && V.dry(x, u) > .3 ? [G.SETT, mul(C.conc, .5 + .3 * noise(x, u))] : null;
export const valley = V;
const S = HM.sheet([['km', 256, 256, HM.paint(['1.2', 'km'], '#f3f0e6')], ['bike', 128, 256, B.bikeMark], ['feet', 128, 256, B.feetMark], ['up', 512, 128, HM.board('분당내곡로', '#2f5a80', '#f1efe6')]], 1024);
const fence = (P, a, b, s) => { const x = u => X(u) + s * (HW(u) + .6); B.fence(P, a, b, x, u => V.lie(x(u), u)); };
const clear = (x, u, k) => Math.abs(x - X(u)) > HW(u) + 1 + k;   // off the way
/* ---------- the pieces ---------- */
const OFF = [['navy', -127, -100, 9, 32, 50], ['teal', -90, -68, 11, 33, 38], ['grid', -2, 24, 145, 167, 40], ['sky', -36, -12, 144, 167, 47], ['box', -70, -48, 145, 167, 31], ['band', -105, -81, 144, 168, 42]];
const kerb = (P, a, b, s) => { const r = P.r; for (let u = a + .6; u < b - .4; u += 2.7) { const x = X(u) + s * (HW(u) + .76), y = Y(u); P.box(P.H, x, u + .5, .12, .5, y - .02, y + .3, W.CONC, mul(hex('#b3b1a8'), .85 + r() * .3), 'FRLT'); } };
// a slab of concrete on low walls, joints across it every three metres, wet: its two sides stand in the water
function slab(P, a, b, wl) { const { H } = P, k = B.fordKit(P), e = .92, n = Math.max(1, Math.round((b - a) / 1.5)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), y = Y(p) + .012, z = Y(q) + .012, l = u => X(u) - HW(u) - e, r = u => X(u) + HW(u) + e, t = .88 + P.r() * .14, A = P.room.d0; k.quad([l(p), y, P.z(p)], [r(p), y, P.z(p)], [r(q), z, P.z(q)], [l(q), z, P.z(q)], 0, [t, t, t], [l(p), A + p, r(p), A + p, r(q), A + q, l(q), A + q]); }
  for (const s of [-1, 1]) P.wall(a, b, u => X(u) + s * (HW(u) + e), wl - .4, u => Y(u) + .012, -s, W.CONC, [mul(C.conc, .5), mul(C.conc, .5), mul(C.conc, .95), mul(C.conc, .95)], H, 6); }
function lane(P) {
  const a = 0, b = 62; B.path(P, V, a, b, 'dark'); V.ground(P, a, b); V.water(P, a, b); for (const s of [-1, 1]) B.rim(P, V, a, b, s, { no: u => u > B0 - 7 && u < B1 + 5 });
  B.riprap(P, a, b, u => V.shore(u, -1) - .3, WL, 1, .26, .6); B.studs(P, V, a, b, (u, r) => -5.4 - r() * 6, 24, .36); B.green(P, V, a, b, { edge: 380, reed: 560, wild: 340, brush: 640 }, { keep: (x, u) => !under(u) }); B.bushes(P, V, a, b, 21, (x, u) => Math.abs(u - 50) > 9);
  B.bridge(P, B0, B1, { low: CEIL, top: 1.05, x0: -10.8, x1: 24.6, lampX: -3.9, net: .2, cols: [[4.95, B0 + 2.6, 6.2], [15.2, B0 + 2.6, 6.2]], foot: (x, u) => Math.min(V.lie(x, u), WL) });
  HM.mark(P, S, 'bike', X(9) - 1.2, 9, 1.05, 2.1, Y); HM.mark(P, S, 'feet', X(9) + 2.35, 9, .9, 1.8, Y); HM.mark(P, S, 'km', X(28) - .9, 28, 1.5, 1.7, Y); B.birds(P, false, [[8, WL, 30], [9.6, WL, 31], [7.6, WL, 33]], { near: 32 }); B.seat(P, -HW(18) - 1.2, 18, V.lie(-4.4, 18), -1);
  B.flats(P, 0, 30, [[52, 68, 8, 26, 58, 1], [54, 72, 62, 80, 60, 3]]); B.offices(P, MAP, 0, 140, OFF.slice(0, 4), u => u < 176, -.8);
}
// the bend: the bank rises close by on the left, the stream spreads on the right into the basin below the weir
function bend(P) {
  const a = 62, b = SLAB[0]; B.path(P, V, a, b, 'dark'); V.ground(P, a, b); V.water(P, a, b, { rough: (x, u) => .16 + .3 * sm((u - 84) / 22) }); B.rim(P, V, a, b, -1, {}); B.rim(P, V, a, b, 1, {}); B.studs(P, V, a, b, (u, r) => -5.4 - r() * 6, 34, .4); B.riprap(P, a, 100, u => V.shore(u, -1) - .3, WL, .9, .28, .7);
  B.green(P, V, a, b, { edge: 260, reed: 460, wild: 320, brush: 300 }); B.bushes(P, V, a, b, 16); B.facing(P, V, 68, 100, 1, 12); B.birds(P, true, [[8.4, WL - .06, 99, 2.2, 1]], { near: 36 }); B.grown(P, MAP, 40, 110, [-22, -13, -5, 4, 12, 21, 30].map((x, i) => [x, 124 + (i * 7 % 5) * .5, .85 + (i * 3 % 5) * .08])); for (let i = 0; i < 9; i++) { const u = lerp(74, 104, P.r()); B.boulder(P, lerp(7.6, 13.4, P.r()), u, WL - .1, .3 + P.r() * .45, { tone: .75 }); }
}
// the weir: three steps of stone, each with a sheet of water over it; the ladder for the fish, pool above pool; the ramp between them
const STEPS = 3, DU = 2.7, DY = (WH - WL) / STEPS, X0 = 3.75, X1 = 15.6, LX = [-6.35, -3.75];
function weir(P) {
  const a = SLAB[0], b = LIP, { H, D } = P, r = P.r, boil = (x, u) => sm((u - 122) / 14) * sm((x - 2) / 3) + (x < 0 ? sm((u - 108) / 12) * .8 : 0); V.ground(P, a, b); slab(P, a, RAMP, WL); kerb(P, a, RAMP, 1); kerb(P, a, RAMP, -1);
  V.water(P, a, b, { cells: 16, step: 1.6, foam: (x, u) => clamp(boil(x, u) * (.5 + noise(x * .9, u * .6)), 0, 1), rough: (x, u) => .28 + .55 * boil(x, u) }); B.rim(P, V, a, b, -1, {}); B.rim(P, V, a, b, 1, {});
  // the ramp, ribbed across so that wheels hold; its two sides, a steel rail along each
  P.floor(RAMP, EDGE, -3.72, 3.72, u => Y(u) + .012, G.GRAIN, mul(C.conc, .86), 3); for (let u = RAMP + .25; u < EDGE - .1; u += .42) P.floor(u, u + .07, -3.3, 3.3, v => Y(v) + .018, G.GRAIN, mul(C.conc, .56), 1); for (const s of [-1, 1]) { P.wall(RAMP, EDGE, s * 3.74, WL - .4, u => Y(u) + .02, -s, W.CONC, [mul(C.conc, .45), mul(C.conc, .45), C.conc, C.conc], H, 3); B.tube(P, RAMP + .4, EDGE - .3, () => s * 3.6, Y); P.hard(s * 3.75, (RAMP + EDGE) / 2, .1, 9, WL, 0, 'fence'); } P.box(H, 0, LIP - .7, 3.74, .7, WL, Y(EDGE) - .03, W.CONC, mul(C.conc, .9), 'T');
  const K = B.rocks(P), stone = (k, q) => mul(C.rock, k * (.85 + q * .3)); for (let i = 0; i < STEPS; i++) { const u = LIP - i * DU, y1 = WH - i * DY, y0 = y1 - DY; for (let x = X0; x < X1 - .05; x += 1.48) { const w = Math.min(1.48, X1 - x), q = r(); K.quad([x, y0 - .3, P.z(u)], [x + w, y0 - .3, P.z(u)], [x + w, y1 - .05, P.z(u)], [x, y1 - .05, P.z(u)], 0, stone(.42, q)); if (i) K.quad([x, y1 - .05, P.z(u)], [x + w, y1 - .05, P.z(u)], [x + w, y1 - .05, P.z(u + DU)], [x, y1 - .05, P.z(u + DU)], 0, stone(.5, q)); }
    B.fall(P, X0, X1, u - .02, y0 + .02, y1, .32, { w: x => .06 * Math.sin(x * 2.1 + i) }); if (i) B.sheet(P, X0, X1, u, u + DU, y1); for (let x = X0 + .4 + r(); x < X1; x += 1 + r() * 1.1) B.boulder(P, x, u + .1 - r() * .7, y1 - .32, .34 + r() * .26, { n: 6, tone: .85 + r() * .3 }); for (let x = X0 + 1; x < X1; x += 3.4) B.mist(P, x + r(), u - .9, y0 - .1, 5, 1.2 + r() * .5, .5); }
  for (let i = 0; i < 16; i++) B.boulder(P, lerp(X0 + .5, X1 + .6, r()), lerp(127, LIP - STEPS * DU + 1.4, Math.sqrt(r())), WL - .1, .28 + r() * .5, { tone: .6 + r() * .2 });
  // the ladder: eight pools between two walls, cross walls with a notch now on the left, now on the right
  const n = 8, d = (LIP - RAMP - 1) / n, h = (WH - WL) / n, wall = mul(C.conc, .95); for (let i = 0; i < n; i++) { const u = RAMP + 1 + i * d, y = WL + h * (i + 1), c = i % 2, x0 = LX[0] + (c ? 1.5 : 0), x1 = LX[1] - (c ? 0 : 1.5); B.sheet(P, LX[0], LX[1], u + .1, u + d, y - .06, .75); B.fall(P, x0, x1, u, y - h - .06, y - .06, .22); P.box(H, (c ? LX[0] + .75 : LX[1] - .75), u + .06, .75, .09, y - h - .4, y + .14, W.CONC, wall, 'FT'); P.box(H, (x0 + x1) / 2, u + .08, (x1 - x0) / 2, .06, y - h - .4, y - .1, W.CONC, mul(wall, .5), 'F'); }
  H.quad([LX[0], WL - .3, P.z(RAMP + 1)], [LX[1], WL - .3, P.z(RAMP + 1)], [LX[1], WH - .3, P.z(LIP)], [LX[0], WH - .3, P.z(LIP)], W.CONC, mul(C.conc, .3)); const up = u => lerp(WL + .8, WH + .55, clamp((u - RAMP - 1) / (LIP - RAMP - 1), 0, 1)); P.wall(RAMP - .6, LIP + .4, LX[0], WL - .4, up, -1, W.CONC, wall, H, 3); P.wall(RAMP - .6, LIP + .4, LX[0] - .32, WL - .4, up, 1, W.CONC, wall, H, 3); P.floor(RAMP - .6, LIP + .4, LX[0] - .32, LX[0], up, G.GRAIN, mul(C.conc, 1.1), 3); P.box(H, LX[0] - .16, RAMP - .6, .16, .02, WL - .4, up(RAMP), W.CONC, wall, 'F');
  // the wing wall at the other end, the staff on it that tells how high the water stands
  P.box(H, X1 + .25, 140, .25, 6.4, WL - .5, .35, W.CONC, mul(C.conc, 1.02), 'FLT'); for (let i = 0; i < 9; i++) D.box(X1 - .03, X1 + .01, WL + .1 + i * .3, WL + .24 + i * .3, P.z(134.4), P.z(134.05), W.PLAIN, i % 2 ? hex('#cfccc2') : hex('#2f5f86'), 'L'); D.box(X1 + .1, X1 + .34, WL + .05, WL + 2.8, P.z(133.58) - .01, P.z(133.58) + .02, W.PLAIN, hex('#dcd9ce'), 'F'); for (let i = 0; i < 9; i++) D.box(X1 + (i % 2 ? .1 : .22), X1 + (i % 2 ? .22 : .34), WL + .1 + i * .3, WL + .25 + i * .3, P.z(133.57), P.z(133.55), W.PLAIN, i > 6 ? hex('#b23a2a') : hex('#2f5f86'), 'F');
  B.green(P, V, a, b, { reed: 380, wild: 260 }, { keep: (x, u) => u < 122 ? Math.abs(x) > 5.4 : x < -7.2 || x > X1 + .8 }); B.bushes(P, V, a, b, 8, (x, u) => u < 128 || x < -9.5 || x > 18); B.studs(P, V, a, b, (u, r) => (r() < .5 ? -10.4 - r() * 6 : 19.5 + r() * 6), 26, .42); B.birds(P, true, [[11.4, WH - .1, LIP + .7, 1.2, 1]], { near: 38 });
}
// above it: two rows of stones for those on foot over the open water, then the ford, straight across the pool to the other bank
function pool(P) {
  const a = LIP, b = 200, r = P.r; V.ground(P, a, b); B.water(P, a, b, u => left(u) - 1.2, u => right(u) + 1.2, WH, { cells: 14, step: 1.8, foam: (x, u) => { const e = Math.abs(Math.abs(x) - HW(u) - .9); return clamp((u > FORD[0] ? .5 * Math.max(0, 1 - e / .7) * noise(u * 1.7, 3) : .55 * sm((3.4 - Math.abs(x)) / 2)) + (u < LIP + 1 && x > 3 ? .7 : 0), 0, 1); }, rough: (x, u) => .1 + .3 * sm((152 - u) / 8) });
  for (let u = LIP + 1.1; u < FORD[0] - .9; u += 1.42) for (const s of [-1, 1]) B.block(P, s * .82 + (r() - .5) * .12, u + s * .12, .52 + r() * .07, .42 + r() * .06, WH - .5, WH + .26 + r() * .05, WH, (r() - .5) * .14);
  slab(P, FORD[0], b, WH); kerb(P, FORD[0], b, 1); kerb(P, FORD[0], b, -1); P.box(P.H, 0, FORD[0] - .01, HW(FORD[0]) + .92, .02, WH - .5, Y(FORD[0]) + .012, W.CONC, mul(C.conc, 1.05), 'F'); for (const s of [-1, 1]) P.box(P.H, s * (HW(157) + .76), FORD[0] + .5, .16, .16, Y(158), Y(158) + .9, W.CONC, mul(C.conc, 1.15), 'FRLT');
  B.rim(P, V, a, b, -1, {}); B.rim(P, V, a, b, 1, { no: u => u > 190 }); B.studs(P, V, a, b, (u, r) => { const s = r() < .4 ? -1 : 1; return s * (V.toe(u, s) + r() * 8); }, 46, .46); for (const s of [-1, 1]) B.riprap(P, a, b, u => V.shore(u, s) + s * .4, WH - .05, 1.1, .24, .6, clear);
  B.green(P, V, a, b, { reed: 700, wild: 320 }, { keep: (x, u) => Math.abs(x) > HW(u) + 1.3 }); B.bushes(P, V, a, b, 21); B.birds(P, false, [[-6.4, WH, 176], [-7.8, WH, 177], [-6.8, WH, 179], [9.4, WH, 172], [10.4, WH, 173.4]], { near: 34 }); GR.willow(P, -13, -.4, 186, 9.4, 5, B.TINT.willow, { boughs: 10, low: () => WH + .5 });
  B.flats(P, 160, 200, [[-26, -6, 292, 308, 60, 1], [10, 30, 296, 314, 64, 4], [44, 62, 286, 304, 58, 1]]); B.offices(P, MAP, 100, 326, OFF.slice(4), null, 0);
}
// the bend out of the valley: a bank set with stones close by on the right, the pool narrowing on the left
function turn(P) {
  const a = 200, b = 246; V.ground(P, a, b); slab(P, a, FORD[1], WH); B.path(P, V, FORD[1], b, 'dark'); V.water(P, a, b, { rough: () => .14 }); fence(P, 206, b, -1); B.rim(P, V, a, b, 1, {}); B.rim(P, V, a, b, -1, {}); B.studs(P, V, 202, b, (u, r) => 5.3 + r() * 8, 52, .44); B.riprap(P, a, b, u => V.shore(u, 1) - .2, WH - .05, .8, .26, .6, clear);
  B.green(P, V, a, b, { edge: 240, reed: 340, wild: 320, brush: 200 }, { keep: (x, u) => u > 206 || Math.abs(x) > 4.6, brush: s => s > 0 }); B.bushes(P, V, a, b, 15); B.facing(P, V, 204, 236, -1, 12); B.grown(P, MAP, 196, 262, [66, 75, 83, 92, 100, 109, 117, 126].map((f, i) => [-176.4 - (i * 7 % 5) * .5, f, .85 + (i * 3 % 5) * .08])); B.birds(P, true, [[-7.4, WH - .05, 238, 1, -1]], { near: 34 }); HM.mark(P, S, 'bike', X(212) - 1.2, 212, 1.05, 2.1, Y); HM.mark(P, S, 'feet', X(212) + 2.4, 212, .9, 1.8, Y);
}
// up between the grasses to the street; the stream goes off to the left and in under it
function climb(P) {
  const a = 246, b = END; B.path(P, V, a, b, 'dark'); V.ground(P, a, b); V.water(P, a, b); fence(P, a, b - 1, -1); fence(P, 262, b - 1, 1); B.rim(P, V, a, b, 1, { fence: 0, no: () => 1 }); B.green(P, V, a, b, { edge: 420, reed: 300, wild: 460 }); B.bushes(P, V, a, b - 2, 22, (x, u) => Math.abs(x) > 7.4); B.studs(P, V, a, b, (u, r) => (r() < .6 ? 1 : -1) * (5 + r() * 4), 26, .34);
  B.flats(P, 250, 270, [[-78, -60, 246, 264, 58, 1], [-82, -64, 292, 310, 62, 4]]);
  for (const s of [-1, 1]) for (let u = s < 0 ? 267 : 251; u < b - 1; u += 7.6 + P.r() * 1.8) { const x = s * (HW(u) + 3 + P.r() * .5); GR.tree(P, x, u, V.lie(x, u), { s: .82 + P.r() * .24, type: P.mob ? 0 : Math.floor(P.r() * 3) }); }   // small-leaved trees on both sides, their crowns meeting overhead
  B.azaleas(P, V, 254, 300, 1, 4.5); for (const u of [262, 292]) B.lamp(P, HW(u) + 1.15, u, V.lie(HW(u) + 1.2, u), 1);
}
function gate(P) {
  const a = END, b = LEN + .05, { H } = P; V.ground(P, a, LEN - 11); B.path(P, V, a, LEN - 14, 'dark'); P.floor(LEN - 14, LEN - 11, -5, 5, .1, G.WEAVE, C.brick, 6); B.street(P, LEN - 11, b, 0); const z = P.z(LEN - 13.6); H.box(-45, -22, -.55, .5, z - .2, z + .2, W.CONC, C.conc, 'FT'); H.quad([-45, WH - .5, z - .1], [-22, WH - .5, z - .1], [-22, -.55, z - .1], [-45, -.55, z - .1], W.PLAIN, [.012, .014, .014]); V.water(P, a, LEN - 13.7, {});
  HM.sign(P, S, 'up', P.frame(0, 5.6, LEN - 12), 0, 1.55, 1.7, .43, .05); for (const s of [-.6, .6]) H.rod([5.6 + s, 0, P.z(LEN - 11.9)], [5.6 + s, 2.1, P.z(LEN - 11.9)], .04, W.PLAIN, C.pole, 6); B.barrier(P, -HW(END) - .8, a + 1, 0); for (const [x, u, s] of [[-9, 4, .95], [9.4, 4.4, 1], [17, 5, .9], [-17, 5, 1]]) B.young(P, x, a + u, .05, s); B.green(P, V, a, LEN - 14, { edge: 60, wild: 60 });
}
export const pieces = [[0, 62, lane], [62, SLAB[0], bend], [SLAB[0], LIP, weir], [LIP, 200, pool], [200, 246, turn], [246, END, climb], [END, LEN, gate]].map(([a, b, f]) => [a, b, B.finish(f)]);
export const mood = u => u > B0 - 1 && u < B1 + 1 ? { k: .22 * sm((u - B0 + 1) / 3) * sm((B1 + 1 - u) / 3), expo: 1.15, hemi: 1, env: .9, gloss: 0 } : null;
export const roof = u => u > B0 - .5 && u < B1 + .5 ? CEIL - Y(u) : undefined;
export const wet = u => u > SLAB[0] && u < SLAB[1] || u > EDGE && u < FORD[1] + 1 ? 1 : 0;
const seen = (u, x, o) => ({ u, x, y: V.lie(x, u) + .1, ...o }), up = (u, s) => s * (V.brink(u, s) + 2.2);
export const folk = [...[12, 28, 66, 90, 116, 134, 158, 178].map((u, i) => seen(u, up(u, 1) + (i % 2) * .8, { v: i % 2 ? 1.2 : -1.3, at: i % 3 === 2 ? 'j' : 'w' })), ...[8, 24, 70, 92, 118, 138, 160, 184].map((u, i) => seen(u, up(u, -1) - (i % 2) * .8, { v: i % 2 ? 1.2 : -1.2 })), seen(19.6, -HW(18) - 1.3, { at: 's', yaw: 1.3, low: 1 }), ...[216, 236, 256, 282].map((u, i) => seen(u, up(u, 1), { v: i % 2 ? 1.2 : -1.2 })), { u: 308.6, x: -9, y: .12, lo: -18, hi: -6.4 }, { u: 309.4, x: 10, y: .12, lo: 6.4, hi: 18 }];
const box = (K, x0, x1, y0, y1, z0, z1, c, l = W.PLAIN, f = 'FBRLT') => K.box(x0, x1, y0, y1, z0, z1, l, c, f);
export const things = {
  mown: { dim: [.5, .36, .6], n: 3, say: '풀 자루에 걸림', why: ['풀 자루에 걸림', '둔치 풀을 베어 담은 자루예요. 뛰거나 비켜 가세요.'], en: ['Caught on a sack of cut grass', 'Caught on a sack of cut grass', 'The banks have just been mown. Jump the sack or go round it.'], make(K, r) {   // a white sack, full, its neck tied, grass sticking out of it
    const n = 10, c = hex('#c9c6b8'), V0 = Array.from({ length: n }, () => .88 + r() * .2), ring = (y, q, k = 1) => V0.map((v, i) => { const t = i / n * 6.2832; return [Math.cos(t) * .47 * v * q, y, Math.sin(t) * .33 * v * q * k]; }), L = [ring(0, .86), ring(.16, 1.04), ring(.36, .98), ring(.5, .62), ring(.55, .2)]; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; K.quad(L[j][q], L[j][i], L[j + 1][i], L[j + 1][q], W.STUCCO, mul(c, [.6, .92, 1.05, .85][j] * (.92 + r() * .14))); }
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, l = .1 + r() * .16; K.quad([Math.cos(a) * .05 - .012, .5, Math.sin(a) * .05], [Math.cos(a) * .05 + .012, .5, Math.sin(a) * .05], [Math.cos(a) * l + .006, .56 + r() * .12, Math.sin(a) * l], [Math.cos(a) * l - .006, .56 + r() * .12, Math.sin(a) * l], W.PLAIN, mul(hex('#7f9a3c'), .7 + r() * .6)); } box(K, -.09, .09, .5, .53, -.07, .07, hex('#3f5f8a'), W.PLAIN, 'FBRL'); } }
};
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)], LN = [-2.3, 0, 2.3]; let was = 1;
  const put = (u, list, o = {}) => { const c = was === 1 ? any([0, 2]) : r() < .6 ? 1 : 2 - was; was = c; for (const i of [0, 1, 2]) if (i !== c) { const k = any(list); out.push(k === 'walk' ? [u + 1.4, 'walk', LN[i], { to: r() < .5 ? 1 : -1, who: 'park', jog: r() < .4 }] : [u + (r() - .5) * 1.6, k, LN[i] + (r() - .5) * .3, { turn: (r() - .5) * .4 }]); } if (r() < (o.hop ?? .3)) out.push([u, 'mown', LN[c], { turn: 0 }]); out.push([u, 'cups', LN[c], { n: 4 }]); };
  put(24, ['cone', 'walk', 'mown']); put(44, ['walk', 'mown']); if (r() < .5) out.push([62, 'pbike', any([-2, 2]), { v: 5 }]); out.push([84, 'cups', -1.6, { n: 4 }]); put(112, ['cone', 'river', 'walk'], { hop: 0 });
  for (let i = 0; i < 5; i++) { const t = i / 4; out.push([EDGE + 1 + t * 14, 'cups', 0, { n: 1, y: .5 + 4.4 * t * (1 - t) }]); } put(180, ['river', 'cone', 'drift']); out.push([196, 'cups', any(LN), { n: 3 }]); out.push([222, 'cups', 1.6, { n: 4 }]); put(254, ['walk', 'mown']); put(274, ['walk', 'cone'], { hop: 0 }); put(294, ['mown', 'walk']); return out;
}
