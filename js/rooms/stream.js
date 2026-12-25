/* 운중천 징검다리: from the street down the long green bank into the valley, the offices standing in a row along its other side; right along the stream, which winds
   three times under the way: there one goes over it on two rows of squared stepping stones, from one tongue of land to the next; up over the shoulder of the bank
   and down under the girders of the street's bridge; out again round the next bend, on along the reeds. Heights: 0 the street, WL the water, the meadow about 3 m below the street. */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { World } from './world.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import * as B from './brook.js';
const { G, W, HC, hex, mul } = KIT, { lerp, sm, clamp, TAU } = GR, { C } = B, R = ROOMS.find(r => r.id === 'stream'), LEN = R.d1 - R.d0, MAP = new World(R);
const L0 = [], way = u => lineAt(R, clamp(u, 0, LEN), L0), X = u => way(u)[0], Y = u => way(u)[1], HW = u => way(u)[2];
const WL = -3.3, B0 = 222, B1 = 264, CEIL = -.35, ROAD = 1.25, GAPS = [[104.4, 118], [134, 149], [165, 181]];   // the water; the bridge, its girders' underside, the road on it; where one flies over the water
/* ---------- the lie of the land ---------- */
// the stream's middle: from under the street over to the way, along its left, then in three bows across it, and on along its right
const wave = (u, a, b, p, q) => lerp(p, q, .5 - .5 * Math.cos(Math.PI * clamp((u - a) / (b - a), 0, 1)));
const mid = u => u < 60 ? lerp(-27, -11, sm((u - 4) / 56)) : u < 96 ? -11 : u < 126 ? wave(u, 96, 126, -11, 10.6) : u < 157.4 ? wave(u, 126, 157.4, 10.6, -10.6) : u < 189 ? wave(u, 157.4, 189, -10.6, 10.6) : lerp(10.6, 9.8, sm((u - 189) / 20));
const under = u => u > B0 + .3 && u < B1 - .3;
const V = new B.Valley(R, { way, c: mid, h: u => lerp(4.2, 3.3, sm((u - 92) / 10) * (1 - sm((u - 186) / 14))), wl: WL,
  toe: (u, s) => s < 0 ? u < 168 ? 6.9 - mid(Math.min(u, 96)) : lerp(17.9, 4.5, sm((u - 168) / 24)) : lerp(4.3, 18.6, sm((u - 88) / 20)), run: (u, s) => s > 0 ? 11.8 : u > 170 ? 10.6 : 14,
  low: (u, s) => s > 0 && u < 88 || s < 0 && u > 192 ? Math.min(-.02, Y(u) - .05) : -2.95, soft: u => 1.8 * Math.max(0, Y(u) + 2.9), gap: u => GAPS.some(([a, b]) => u > a + .4 && u < b - .4) });
{ const bare = V.bare; V.bare = function (x, u) { const h = bare.call(this, x, u); return under(u) && Math.abs(x) < 30 ? Math.min(h, -.55) : h; }; }
V.skin = (x, u) => under(u) && V.dry(x, u) > .3 ? [G.SETT, mul(C.conc, .5 + .3 * GR.noise(x, u))] : null;   // no grass grows in the shade: bare blocks
export const valley = V;
const S = HM.sheet([['name', 512, 128, HM.board('운중천', '#2f5a80', '#f1efe6')], ['km', 256, 256, HM.paint(['0.8', 'km'], '#f3f0e6')], ['slow', 256, 256, HM.paint(['천', '천', '히'], '#f3f0e6')], ['bike', 128, 256, B.bikeMark], ['feet', 128, 256, B.feetMark]], 1024);

/* ---------- the pieces ---------- */
const OFF = [['grid', -76, -50, 132, 152, 37], ['band', -38, -14, 130, 152, 42], ['teal', -3, 21, 131, 153, 34], ['sky', 31, 57, 129, 151, 46], ['box', 66, 88, 131, 153, 30], ['navy', 97, 124, 129, 152, 50], ['teal', 134, 156, 131, 153, 39]];
const FLATS = [[58, 74, 104, 122, 58, 1], [66, 82, 142, 160, 62, 1], [58, 74, 182, 200, 56, 4]];
function mouth(P) {
  const { H } = P; B.street(P, 0, 8, 1); P.floor(8, 13, u => X(u) - HW(u) - .4, u => X(u) + HW(u) + .4, .1, G.WEAVE, C.brick); V.ground(P, 8, 13); B.fence(P, 11, 13, u => X(u) - HW(u) - .7, u => V.top(u)); B.fence(P, 11.6, 12, () => 0, () => -9);
  HM.sign(P, S, 'name', P.frame(0, 5.9, 11.4), 0, 1.55, 1.7, .43, .05); for (const s of [-.6, .6]) H.rod([5.9 + s, 0, P.z(11.5)], [5.9 + s, 2.1, P.z(11.5)], .04, W.PLAIN, C.pole, 6); B.barrier(P, -HW(13) - .75, 12.6, -.05);
  for (const [x, u, s] of [[-9, 10.4, .95], [9.6, 10.6, 1], [18, 10.4, .9], [-19, 10.6, 1]]) GR.tree(P, x, u, .1, { s, type: 0 });
}
// down the bank on the red path, a fence on the side of the valley, stones and shrubs set into the slope on the other; the offices beyond
function down(P) {
  const a = 13, b = 58, r = P.r; B.path(P, V, a, b); V.ground(P, a, b); V.water(P, a + 2, b); B.fence(P, a, b, u => X(u) - HW(u) - .6, u => V.lie(X(u) - HW(u) - .6, u));
  B.studs(P, V, 18, b, (u, r) => 5.2 + r() * 7, 34); B.rim(P, V, 16, b, 1, { trees: 6.5 }); B.rim(P, V, a, b, -1, {}); B.riprap(P, a + 4, b, u => V.shore(u, 1) + .3, WL, 1.3, .24, .6);
  B.green(P, V, a, b, { edge: 260, reed: 300, wild: 420, brush: 160 }, { brush: s => s > 0 }); B.bushes(P, V, a + 4, b, 22, (x, u) => x < 0 || x > 8); B.azaleas(P, V, 20, 52, 1, 5.4); HM.mark(P, S, 'bike', X(18) - 1.2, 18, 1.05, 2.1, Y); HM.mark(P, S, 'feet', X(18) + 2.4, 18, .9, 1.8, Y); HM.mark(P, S, 'slow', X(41) - .9, 41, 1.7, 3.2, Y);
  B.birds(P, false, [[-12, WL, 47], [-10.6, WL, 49], [-13, WL, 50.4]], { near: 30 }); B.offices(P, MAP, 0, 150, OFF.slice(0, 4), u => u < 170, .8); B.grown(P, MAP, 40, 100, [-31, -22, -14, -5, 3, 12, 20, 28].map((x, i) => [x, 111.6 + (i * 7 % 5) * .5, .85 + (i * 3 % 5) * .08]));
}
// round the bend beside the water: a low row of rough stones holds the path; where the stream swings over, the red path turns off and up the bank
function bend(P) {
  const a = 58, b = 97, r = P.r; B.path(P, V, a, 88); V.ground(P, a, b); V.water(P, a, b); B.path(P, V, 88, b, 'walk'); fork(P, 86.5, b);
  for (let u = 60.5; u < 86.5; u += 1.75) B.block(P, -HW(u) - 1.02 + (r() - .5) * .06, u, .26, .82, Y(u) - .5, Y(u) + .34 + (r() - .5) * .05, -9, (r() - .5) * .05, mul(C.granite, .9)); P.hard(-HW(74) - 1, 73.5, .28, 13.2, WL, Y(74) + .34, 'wall');
  B.riprap(P, a, b, u => V.shore(u, 1) + .3, WL, 1.1, .26, .62); B.rim(P, V, a, b, 1, { fence: 1 }); B.rim(P, V, a, b, -1, {}); B.studs(P, V, a, 84, (u, r) => 5 + r() * 5.5, 22);
  B.green(P, V, a, b, { edge: 200, reed: 320, wild: 260, brush: 120 }, { brush: s => s > 0 }); B.bushes(P, V, a, b, 14, (x, u) => x < 0 || u > 90); B.birds(P, true, [[-9.6, WL - .06, 84, 1.2, -1]], { near: 38 }); HM.mark(P, S, 'km', X(68) - .9, 68, 1.5, 1.7, Y);
  B.facing(P, V, a, 90, -1, 12); B.flats(P, 100, 100, FLATS.slice(0, 2)); B.offices(P, MAP, 90, 330, OFF.slice(4), u => u < 262, .8);
}
// the red path goes on without the rider, along the foot of the right bank
const side = u => lerp(1.2, 20.6, sm((u - 84) / 26));
function fork(P, a, b) { const y = (x, u) => V.lie(x, u) + .05, n = Math.ceil((b - a) / 1.5); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n), e = u => Math.max(HW(u) + .35 - 6 * (1 - sm((u - 84) / 9)), side(u) - 1.5), f = u => side(u) + 1.5; if (f(q) < HW(q) + .4) continue; const l = [Math.max(HW(p) + .35, e(p)), Math.max(HW(q) + .35, e(q))]; P.K.quad([l[0], y(l[0], p), P.z(p)], [f(p), y(f(p), p), P.z(p)], [f(q), y(f(q), q), P.z(q)], [l[1], y(l[1], q), P.z(q)], G.GRAIN, C.red); } }
/* the stones: two rows of squared granite through the water, worn pale on top; the tongues of land between them are laid with big rough slabs up to a quay of blocks at the water */
function stones(P, a, b) { const r = P.r; for (let u = a + 1; u < b - .8; u += 1.42) for (const s of [-1, 1]) { const x = s * .82 + (r() - .5) * .12, v = u + (r() - .5) * .14 + s * .12, y = Math.max(WL + .3, ...[-.5, .5].flatMap(i => [-.4, .4].map(j => V.lie(x + i, v + j) + .03))); B.block(P, x, v, .52 + r() * .07, .42 + r() * .06, y - .9, y + r() * .05, WL, (r() - .5) * .14); } }
function quay(P, u, s) { const r = P.r, w = HW(u) + .5, n = 6, d = 2 * w / n; for (let i = 0; i < n; i++) B.block(P, -w + d * (i + .5), u + s * .36, d / 2 - .02, .36, WL - .6, Y(u + s) + .02, WL, 0, mul(C.granite, .84 + r() * .14)); }
function slabs(P, a, b) {
  const r = P.r, w = u => HW(u) + .1; P.floor(a, b, u => -w(u), u => w(u), u => Y(u) - .045, G.GRASS, mul(C.grass, .7), .8); for (let u = a + .04; u < b - .3;) { const l = Math.min(b - u, .85 + r() * .7), n = r() < .5 ? 4 : 5, C0 = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n + (r() - .5) * .09), e = [0, ...C0, 1]; for (let i = 0; i < n; i++) { const W0 = w(u) * 2, x0 = -w(u) + e[i] * W0 + .035, x1 = -w(u) + e[i + 1] * W0 - .035, t = .58 + r() * .32, j = () => (r() - .5) * .05; P.K.quad([x0, Y(u) + .012, P.z(u + .035)], [x1 + j(), Y(u) + .012, P.z(u + .035)], [x1, Y(u + l) + .012, P.z(u + l - .035)], [x0 + j(), Y(u + l) + .012, P.z(u + l - .035)], G.GRAIN, mul(C.granite, t)); } u += l; }
}
const swift = (x, u) => { let k = 0; for (const [a, b] of GAPS) k = Math.max(k, sm((u - a) / 2) * sm((b - u) / 2) * (1 - sm((Math.abs(x) - 1.2) / 2.6))); return k; };   // where it is squeezed between the stones
const lively = { cells: 14, step: 1.4, foam: (x, u) => clamp(swift(x, u) * .8 + .5 * Math.max(0, GR.noise(x * .6, u * .35) - .6), 0, 1), rough: (x, u) => .18 + .5 * swift(x, u) };
function tongue(P, a, b) { slabs(P, a + .7, b - .7); quay(P, a, 1); quay(P, b, -1); for (const s of [-1, 1]) for (const e of [a, b]) for (let i = 0; i < 4; i++) { const u = e + (e === a ? 1 : -1) * (.6 + i * .9 + P.r()), x = s * (HW(u) + .9 + P.r() * .7); B.boulder(P, x, u, Math.max(WL, V.lie(x, u)) - .06, .3 + P.r() * .3, { tone: .8 }); } }
function stonesA(P) {
  const a = 97, b = 141.5; V.water(P, a, b, lively); V.ground(P, a, b); slabs(P, a, 103.7); quay(P, 104.4, -1); stones(P, ...GAPS[0]); tongue(P, 118, 134); stones(P, 134, 141.5 + .6); red(P, a, b);
  B.rim(P, V, a, b, 1, {}); B.rim(P, V, a, b, -1, {}); B.riprap(P, a, b, u => V.shore(u, 1) + .3, WL, 1.6, .24, .55); B.studs(P, V, a, b, (u, r) => 23 + r() * 5, 18, .4);
  B.green(P, V, a, b, { edge: 260, reed: 560, wild: 300, brush: 160 }, { keep: off }); B.bushes(P, V, a, b, 19, (x, u, k) => off(x, u, k)); GR.willow(P, -13.4, -3, 128, 9, 4.8, B.TINT.willow, { boughs: 10, low: () => WL + .7 });
  B.birds(P, false, [[8, WL, 122], [9.6, WL, 124], [8.8, WL, 126]], { near: 36 }); B.birds(P, true, [[-9, WL - .08, 143, .4, -1]], { near: 40 }); bench(P, 20.6 - 2.6, 108, 1);
}
const off = (x, u, k = 0) => x < 0 || Math.abs(x - side(u)) > 1.9 + k;   // clear of the red path
const red = (P, a, b) => { fork(P, a, b); };
const bench = (P, x, u, s) => B.seat(P, x, u, V.lie(x, u), s);
function stonesB(P) {
  const a = 141.5, b = 194; V.water(P, a, b, lively); V.ground(P, a, b); stones(P, 134 + 7.4, 149); tongue(P, 149, 165); stones(P, ...GAPS[2]); quay(P, 181, 1); slabs(P, 181.7, b); red(P, a, b);
  B.rim(P, V, a, b, 1, {}); B.rim(P, V, a, b, -1, {}); B.riprap(P, a, b, u => V.shore(u, -1) - .3, WL, 1.6, .24, .55); B.studs(P, V, a, b, (u, r) => 23 + r() * 5, 20, .4);
  B.green(P, V, a, b, { edge: 260, reed: 600, wild: 320, brush: 180 }, { keep: off }); B.bushes(P, V, a, b, 21, (x, u, k) => off(x, u, k)); B.birds(P, false, [[-7, WL, 163], [-8.4, WL, 164.6], [-7.6, WL, 166.4]], { near: 34 }); B.flats(P, 100, 180, FLATS.slice(2));
}
// up over the shoulder of the bank, a fence toward the water, and down to the bridge
function bank(P) {
  const a = 194, b = B0; B.path(P, V, a, b, 'walk'); V.ground(P, a, b); V.water(P, a, b, { rough: () => .24 }); red(P, a, b); B.fence(P, a, b - .5, u => X(u) + HW(u) + .6, u => V.lie(X(u) + HW(u) + .6, u)); B.rim(P, V, a, b, -1, { no: u => u > 215 }); B.rim(P, V, a, b - 2, 1, { no: u => u > 214 });
  B.riprap(P, a, b, u => V.shore(u, -1) - .3, WL, .9, .28, .7); B.studs(P, V, a, b, (u, r) => -5.4 - r() * 6, 26, .36); B.green(P, V, a, b, { edge: 190, reed: 260, wild: 240, brush: 160 }, { keep: off, brush: s => s < 0 }); B.bushes(P, V, a, b - 1, 10, (x, u, k) => off(x, u, k)); B.azaleas(P, V, 198, 216, -1, 5.2); bench(P, -HW(206) - 1.15, 206.4, -1);
}
function beneath(P) {
  const a = B0, b = B1; V.ground(P, a, b); V.water(P, a - .02, b + .02, { cells: 9, step: 3, rough: () => .14, foam: () => 0 }); for (let u = a, i = 0; u < b - .1; u += 3, i++) { const t = .8 + .16 * (i % 2) + P.r() * .08; P.floor(u + .02, u + 2.98, v => X(v) - HW(v), v => X(v) + HW(v), v => Y(v) + .012, G.GRAIN, mul(C.conc, t), 1.5); } P.floor(a, b, u => X(u) - HW(u) - .1, u => X(u) + HW(u) + .1, u => Y(u) - .015, G.GRAIN, hex('#3f3f3c'), 3);
  B.bridge(P, a, b, { low: CEIL, top: ROAD, x0: -11.4, x1: 27, lampX: -3.9, cols: [[5.05, a + 3.4, 6.9], [15.6, a + 3.4, 6.9]], foot: (x, u) => Math.min(V.lie(x, u), WL) }); bench(P, -HW(240) - 1.3, 240, -1); bench(P, -HW(248) - 1.3, 248, -1); B.riprap(P, a, b, u => V.shore(u, -1) - .2, WL - .02, 1.4, .2, .4);
}
// out into the light on the dark path of the valley's upper half, round the bend; the street's houses stand beyond the bank ahead
function out(P) {
  const a = B1, b = LEN; B.path(P, V, a, b + .05, 'dark'); V.ground(P, a, b); V.water(P, a, b + .05, { rough: (x, u) => .16 + .2 * sm((u - 300) / 20) }); B.rim(P, V, a + 1.5, b, -1, { no: u => u < 272 }); B.rim(P, V, a + 1.5, b, 1, { no: u => u < 270 }); B.riprap(P, a, b, u => V.shore(u, -1) - .3, WL, 1, .26, .62);
  B.studs(P, V, a + 2, b, (u, r) => u < 306 && r() < .7 ? 19 + r() * 9 : -5.2 - r() * 5, 44, .42); B.green(P, V, a + 1, b, { edge: 280, reed: 460, wild: 380, brush: 420 }); B.bushes(P, V, a + 3, b, 21); B.azaleas(P, V, 270, 300, 1, 25); GR.willow(P, 17.6, -2.9, 312, 8.6, 4.4, B.TINT.willow, { boughs: 9, low: () => WL + .7 });
  B.facing(P, V, 276, 306, 1, 11); B.birds(P, true, [[8.6, WL - .06, 298, -.6, 1]], { near: 42 }); B.grown(P, MAP, 250, 322, [52, 60, 69, 77, 86, 95, 104].map((f, i) => [257.6 + (i * 7 % 5) * .5, f, .85 + (i * 3 % 5) * .08])); B.flats(P, 250, 290, [[-30, -10, 356, 372, 54, 1], [4, 26, 350, 368, 60, 4], [40, 58, 344, 362, 57, 1]]);
}
export const pieces = [[0, 13, mouth], [13, 58, down], [58, 97, bend], [97, 141.5, stonesA], [141.5, 194, stonesB], [194, B0, bank], [B0, B1, beneath], [B1, LEN, out]].map(([a, b, f]) => [a, b, B.finish(f)]);
export const mood = u => u > B0 - 1 && u < B1 + 1 ? { k: .33 * sm((u - B0 + 1) / 5) * sm((B1 + 1 - u) / 5), expo: 1.25, hemi: 1, env: .8, gloss: .12 } : null;
export const roof = u => u > B0 - .6 && u < B1 + .6 ? CEIL - Y(u) : undefined;
export const wet = u => GAPS.some(([a, b]) => u > a && u < b + 3) ? 1 : 0;   // where spray flies from the wheels
export const rails = [{ u: 60, len: 27, x: -4.45, h: .36, name: '물가 돌턱', kind: 'stone' }];
const seen = (u, x, o) => ({ u, x, y: V.lie(x, u) + .03, ...o });
export const folk = [...[20, 31, 44, 63, 80].map((u, i) => seen(u, V.brink(u, 1) + 2.1 + (i % 2) * .8, { v: i % 2 ? 1.2 : -1.2 })), ...[22, 38, 54, 72, 92, 112, 131, 152, 171].map((u, i) => seen(u, -V.brink(u, -1) - 2 - (i % 2) * .8, { at: i % 3 === 1 ? 'j' : 'w', v: i % 2 ? 1.3 : -1.3 })),
  ...[112, 124, 137, 150, 163, 178, 192, 208].map((u, i) => seen(u, side(u) + (i % 2 ? .7 : -.7), { at: i % 2 ? 'j' : 'w', v: i % 2 ? 1.5 : -1.2, low: 1 })), seen(110, 18, { at: 's', yaw: -1.3, low: 1 }), ...[207.8, 241.7, 249.8].map(u => seen(u, -HW(u) - 1.35, { at: 's', yaw: 1.3, low: 1 })), ...[284, 306].map((u, i) => seen(u, 32.4, { v: i ? 1.2 : -1.2 }))];
const box = (K, x0, x1, y0, y1, z0, z1, c, l = W.PLAIN, f = 'FBRLT') => K.box(x0, x1, y0, y1, z0, z1, l, c, f);
export const things = {
  drift: { dim: [1.0, .4, .42], n: 3, say: '떠내려온 나무에 걸림', why: ['떠내려온 나무에 걸림', '큰물에 밀려온 나무예요. 낮으니 뛰어넘으세요.'], en: ['Caught on driftwood', 'Caught on driftwood', 'High water left it there. It is low: jump it.'], make(K, r) { K.rod([-.96, .14, .06], [.1, .2, -.06], .13, W.WOOD, hex('#8a7a62'), 8, .11); K.rod([.1, .2, -.06], [.98, .13, .12], .11, W.WOOD, hex('#8a7a62'), 8, .05); for (let i = 0; i < 6; i++) { const x = -.7 + i * .27; K.rod([x, .18, 0], [x + .2 - r() * .4, .3 + r() * .14, (r() - .5) * .7], .028, W.WOOD, hex('#75664f'), 4, .01); } for (let i = 0; i < 9; i++) { const x = (r() - .5) * 1.7, z = (r() - .5) * .5; K.quad([x - .14, .24, z], [x + .14, .2, z + .05], [x + .1, .05, z + .16], [x - .18, .06, z + .12], W.PLAIN, mul(hex('#6d6a3a'), .7 + r() * .5)); } } },
  floodgate: { dim: [.72, .28, 1.05], n: 2, say: '침수 차단대에 부딪힘', why: ['침수 차단대 충돌', '물이 불면 길을 막는 차단대예요. 옆 칸으로 비켜 가세요.'], en: ['Hit a flood barrier', 'Hit a flood barrier', 'It closes the path when the water rises. Take the next lane.'], make(K) { for (const s of [-1, 1]) { K.rod([s * .62, 0, 0], [s * .62, 1.02, 0], .045, W.PLAIN, HC.steel, 7); box(K, s * .62 - .2, s * .62 + .2, 0, .06, -.26, .26, hex('#3b4144')); } for (const y of [.42, .84]) for (let i = 0; i < 6; i++) box(K, -.62 + i * .2067, -.62 + (i + 1) * .2067, y, y + .15, -.02, .02, i % 2 ? hex('#d8d5cc') : hex('#c23f2c'), W.PLAIN, 'FBTD'); } },
  river: { dim: [.62, .5, .62], n: 3, say: '강돌에 부딪힘', why: ['강돌 충돌', '물가에 굴러 온 돌은 뛰거나 비켜 가세요.'], en: ['Hit a river stone', 'Hit a river stone', 'Jump the stones that rolled up the bank, or go round.'], make(K, r) { const n = 9, a = r() * 6, V = Array.from({ length: n }, () => .84 + r() * .26), ring = (y, q) => V.map((v, i) => { const t = a + i / n * TAU; return [Math.cos(t) * .62 * v * q, y, Math.sin(t) * .48 * v * q]; }), L = [ring(0, .96), ring(.24, 1.02), ring(.46, .78), ring(.58, .4)], c = hex('#8f8b80'); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; K.quad(L[j][q], L[j][i], L[j + 1][i], L[j + 1][q], W.STUCCO, mul(c, [.55, .9, 1.05][j])); } for (let i = 0; i < n; i++) K.quad(L[3][(i + 1) % n], L[3][i], [0, .61, 0], [0, .61, 0], W.STUCCO, mul(c, 1.15)); } }
};
export const en = { '물가 돌턱': 'Waterside stones' };
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)], LN = [-2.2, 0, 2.2], put = (u, open, list, o = {}) => { for (const i of [0, 1, 2]) if (i !== open) { const k = any(list); out.push(k === 'walk' ? [u + 1.2, 'walk', LN[i], { to: r() < .5 ? 1 : -1, who: 'park' }] : [u + (r() - .5) * 1.6, k, LN[i] + (r() - .5) * .24, { turn: (r() - .5) * .3 }]); } out.push([u, 'cups', LN[open], { n: 4, ...o }]); };
  put(31, any([0, 1, 2]), ['walk', 'floodgate', 'walk']); if (r() < .5) out.push([49, 'pbike', any([-1.9, 1.9]), { v: 5 }]); out.push([72, 'cups', 1.4, { n: 4 }]);
  // over the water: a bow of cups for every leap
  for (const [a, y0, s] of [[104, 0, 0], [134, 0, any([-1.5, 1.5])], [165, 0, 0]]) for (let i = 0; i < 4; i++) { const t = i / 3; out.push([a + 2 + t * 11, 'cups', s, { n: 1, y: .55 + y0 + 3.1 * t * (1 - t) }]); }
  out.push([200, 'cups', any(LN), { n: 3 }]); { const h = any([0, 1, 2]); put(208, h, ['river', 'drift', 'river']); if (r() < .4) out.push([208, 'drift', LN[h], { turn: 0 }]); } { const h = any([0, 1, 2]); put(238, h, ['river', 'drift']); put(256, h === 1 ? any([0, 2]) : 1, ['walk', 'river']); } out.push([268, 'cups', 0, { n: 3 }], [290, 'cups', -1.3, { n: 4 }]); return out;
}
