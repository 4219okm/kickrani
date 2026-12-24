/* 운중천 징검다리: off the street and down between a wall of boulders and the open valley, round the bend with the water, out over the big stepping stones in three
   leaps with the stream on both sides, up over the pebble bank and down into the dark under the road bridge, where the water throws nets of light at the
   ceiling; out again round the next bend. A cool morning: wet stone, green water, white foam. Heights: 0 the street, WL the water. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import * as TX from '../tex.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import * as B from './brook.js';
const { G, W, HC, hex, mul, LAMP } = KIT, { lerp, sm, clamp, noise, steps, TAU } = GR, { C, TINT } = B, R = ROOMS.find(r => r.id === 'stream'), LEN = R.d1 - R.d0;
const L0 = [], X = u => lineAt(R, clamp(u, 0, LEN), L0)[0], Y = u => lineAt(R, clamp(u, 0, LEN), L0)[1], HW = u => lineAt(R, clamp(u, 0, LEN), L0)[2];
const WL = -3.3, MOUTH = 13, B0 = 222, B1 = 264, FB = 141, CEIL = -.35;   // the water; where the ramp begins; the road bridge; the footbridge; the bridge's underside
export const STONES = [[118, 134], [149, 165]], PIER = [97, 104.4], LAND = 181;    // what stands in the water between the leaps
/* ---------- the lie of the land ---------- */
// the banks (left, right) and the water's edges between them: it lies on the left of the way, widens to both sides under the stones, and goes on along the right
const wallL = u => lerp(-15, -5, sm((u - 158) / 34)), wallR = u => lerp(4.7, 15, sm((u - 92) / 34));
const shoreL = u => u > B0 - 1 && u < B1 + 1 ? -4.98 : lerp(-14.4, 5.5, sm((u - 160) / 27)), shoreR = u => lerp(-5.7, 14.4, sm((u - 90) / 24));
function ground(x, u) {
  const a = Math.max(shoreL(u) - x, x - shoreR(u)), bed = WL - .55, on = Math.abs(x) < HW(u) + .5 ? Y(u) - .03 : Math.min(Y(u) - .03, lerp(Y(u), WL + .9, .55));
  if (a < 0) return lerp(WL - .1, bed, sm(-a / 1.6)); return lerp(WL - .1, on + (noise(x * .7, u * .7) - .5) * .12 * sm((Math.abs(x) - HW(u)) / 1.5), sm(a / 1.5));
}
const wood = { ...C };
const strandCol = (x, u) => { const a = Math.max(shoreL(u) - x, x - shoreR(u)), n = noise(x * .5, u * .5); return mul(GR.blend(C.bed, C.mud, sm(a / 1.4)), .75 + .5 * n); };
// the bank under and beside the trail, and the trail on it
function land(P, a, b) {
  const u0 = Math.max(a, MOUTH), us = steps(u0, b, 1.9), xs = [u => wallL(u) - .1, u => lerp(wallL(u), -HW(u), .5), u => -HW(u) - 1.4, u => -HW(u) - .5, u => -HW(u), -1.4, 0, 1.4, u => HW(u), u => HW(u) + .5, u => HW(u) + 1.4, u => lerp(HW(u) + 1.4, wallR(u), .5), u => wallR(u) + .1];
  GR.land(P, B.pebbles(P), us, xs, { t: 1, y: ground, lay: (x, u) => Math.max(shoreL(u) - x, x - shoreR(u)) > -2.6 ? 0 : null, col: strandCol });
}
// what one rides on: broad flat stones with moss between them, an edge of long pale ones
const trail = (P, a, b, o = {}) => { const st = 2.2; B.flags(P, a, b, X, u => Y(u) + .012, HW, o.tone, o.wet); for (const s of [-1, 1]) { const e = (u, i) => X(u) + s * (HW(u) + i); s > 0 ? P.floor(a, b, u => e(u, -.02), u => e(u, .3), u => Y(u) + .045, G.GRAIN, C.edge, st) : P.floor(a, b, u => e(u, .3), u => e(u, -.02), u => Y(u) + .045, G.GRAIN, C.edge, st); } };
const S = HM.sheet([['name', 512, 128, HM.board('운중천', '#2e4d57', '#f1efe6')], ['down', 512, 128, HM.board('산책로 입구', '#2e4d57', '#f1efe6')], ['flood', 256, 256, HM.board(['비 오면', '들어가지', '마세요'], '#d9b32c', '#2a2620', { round: 26 })], ['head', 512, 128, HM.board('머리 조심  2.7 m', '#e0b52e', '#23211c')], ['mural', 1024, 256, mural]], 1024);
// carp swimming up the wall under the bridge, painted long ago
function mural(g, w, h, r) { g.clearRect(0, 0, w, h); const fish = (x, y, l, c, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .3, -l * .42, l * .55, -l * .06); g.lineTo(l, -l * .3); g.lineTo(l * .86, 0); g.lineTo(l, l * .3); g.lineTo(l * .55, l * .06); g.quadraticCurveTo(-l * .3, l * .42, -l, 0); g.fill(); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-l * .5 + i * l * .24, 0, l * .16, -1.1, 1.1); g.stroke(); } g.fillStyle = '#f4f1e6'; g.beginPath(); g.arc(-l * .72, -l * .05, l * .05, 0, 7); g.fill(); g.restore(); };
  for (let k = 0; k < 5; k++) { g.strokeStyle = ['#3f7f8c', '#5a9aa0', '#2f6272'][k % 3]; g.lineWidth = 9 + r() * 7; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (.16 + .17 * k) + Math.sin(x * .018 + k * 1.7) * 12); g.stroke(); }
  for (const [x, y, l, c, a] of [[130, 90, 70, '#c9512f', .15], [330, 170, 58, '#d9a13a', -.1], [540, 84, 76, '#b8412c', .08], [740, 176, 64, '#e2ddcf', -.12], [920, 96, 62, '#d27a35', .1]]) fish(x, y, l, c, a); }

/* ---------- the pieces ---------- */
function mouth(P) {
  const { K, H, D } = P; B.street(P, 0, 8, 1); P.floor(8, MOUTH, u => X(u) - HW(u) - .4, u => X(u) + HW(u) + .4, .13, G.WEAVE, C.walk);
  // two pillars of stone, the stream's name between them on a beam; the railings that keep people from the edge
  for (const s of [-1, 1]) { P.box(H, s * 4.5, 12, .42, .42, 0, 3.5, W.STONE, C.cope, 'FBRLT'); P.box(H, s * 4.5, 12, .5, .5, 3.5, 3.66, W.STONE, mul(C.cope, .8), 'FBRLTD'); P.hard(s * 4.5, 12, .42, .42, 0, 3.6, 'pole'); } P.box(H, 0, 12, 4.5, .16, 3.72, 4.32, W.WOOD, C.wood, 'FBTD'); HM.sign(P, S, 'name', P.frame(0, 0, 11.84), 0, 3.76, 1.9, .5, .02);
  HM.sign(P, S, 'flood', P.frame(0, 5.7, 11), 0, 1.5, .8, .8, .03); H.rod([5.7, 0, P.z(11.05)], [5.7, 2.3, P.z(11.05)], .035, W.PLAIN, C.rail, 6); P.railingX = 0;
  for (const [a, b] of [[-15.5, -5], [5, 15]]) for (let x = a; x < b; x += 2) { H.rod([x, .13, P.z(12.4)], [x, 1.2, P.z(12.4)], .035, W.PLAIN, C.rail, 5); for (const y of [.5, .85, 1.2]) D.rod([x, y, P.z(12.4)], [Math.min(b, x + 2), y, P.z(12.4)], .022, W.PLAIN, C.rail, 4); }
  H.quad([-4.4, WL - 1, P.z(MOUTH - .01)], [-58, WL - 1, P.z(MOUTH - .01)], [-58, .1, P.z(MOUTH - .01)], [-4.4, .1, P.z(MOUTH - .01)], W.CONC, C.conc); GR.tree(P, -9, 11, .1, { s: 1 }); GR.tree(P, 9, 11, .1, { s: 1.05 }); GR.tree(P, 18, 11, .1, { s: .95 });
}
// down: boulders on the right, on the left a railing and the valley
function ramp(P, a, b) {
  const { H, L } = P, r = P.r; trail(P, a, b); land(P, a, b);
  B.bank(P, a, b, 4.6, u => Y(u) - .1, .02, 1, { cope: 1 }); P.hard(4.85, (a + b) / 2, .3, (b - a) / 2, WL, 1.2, 'wall'); B.top(P, a, b, 1, 5.1, 7.6, 30, { trees: 7 });
  // its own wall down to the stream, the railing on it
  B.bank(P, a, b, u => -HW(u) - .45, WL - .5, u => Y(u) + .1, 1, { green: 4 }); P.hard(-HW(30) - .75, (a + b) / 2, .12, (b - a) / 2, WL, 1.2, 'fence'); B.railing(P, a, 46, u => -HW(u) - .72, u => Y(u) + .24);
  far(P, a, b); for (let u = a + 3; u < b; u += 6) L.tuft(-HW(u) - 1.6, WL - .1, P.z(u + r() * 3), .8, 1 + r() * .7, r() < .3 ? 6 : 1, [.62, .8, .38], r, .7); GR.willow(P, -9.5, WL + .2, 41, 9, 4.2, TINT.willow, { boughs: 9, strands: 9, low: (x, u) => Math.abs(x) < 4.6 ? Y(u) + 3.2 : WL + .6 });
}
// the bank across the water, its walk and trees; the houses behind
function far(P, a, b, o = {}) { B.bank(P, a, b, wallL, WL - .4, .02, -1); B.riprap(P, a, b, u => wallL(u) + .9, WL, 1.4, .25, .7); B.top(P, a, b, -1, u => wallL(u) - .3, u => wallL(u) - 3.4, -40, { trees: 7, ...o }); }
const stream = (P, a, b, o = {}) => B.water(P, a, b, shoreL, shoreR, WL, { cells: 8, foam: (x, u) => Math.max(0, .5 - Math.abs(Math.min(x - shoreL(u), shoreR(u) - x)) * .8) * noise(x, u * .7), rough: (x, u) => .1 + .5 * sm((noise(u * .11, 3) - .45) * 4), ...o });
function down(P) { ramp(P, 13, 58); stream(P, 13.05, 58); B.birds(P, false, [[-8, WL, 32], [-9.4, WL, 33.6], [-7.6, WL, 35], [-10.4, WL, 36]], { near: 30 });
  B.flats(P, 0, 40, [[-62, -44, 20, 34, 52, 1], [24, 40, 22, 36, 24, 2]]); }
// the bend: the water runs round its outside; straight ahead the far bank, its trees, the flats behind them; the last stones by the way are cut as seats
function bend(P) {
  const a = 58, b = 97; trail(P, a, b); land(P, a, b); stream(P, a, b); far(P, a, b); B.bank(P, a, b, wallR, u => Y(u) - .1, .02, 1); P.hard(4.95, 75, .3, 17, WL, 1.2, 'wall'); B.top(P, a, b, 1, u => wallR(u) + .4, u => wallR(u) + 2.6, u => wallR(u) + 3.9, { trees: 6, back: 0 });
  for (let u = a + 1.5; u < b - 8; u += 2.9) { const x = -HW(u) - .85; B.flat(P, x, u, .45, .62 + P.r() * .3, Y(u) - .3, Y(u) + .34, { n: 7 }); } P.hard(-HW(74) - .85, 74, .45, 15, WL, Y(74) + .34, 'wall');
  B.birds(P, true, [[-8.2, WL - .06, 84, 1.2, -1]], { near: 38 }); B.riprap(P, a, b, u => shoreR(u) - .6, WL, 1.1); P.L.r = 0;
  B.spires(P, 48, 74, 97, -30, 30); B.flats(P, 48, 74, [[-30, -10, 176, 192, 54, 1], [30, 50, 160, 176, 60, 3]]);
}
// the stones: broad slabs in rows with the water running between them, then a gap one has to fly over, and small ones in it that only the brave step on
function slabs(P, u0, u1) { const r = P.r; for (let u = u0 + .1, j = 0; u < u1 - .6; j++) { const l = 1.7 + r() * .55, m = Math.min(u + l, u1) - u, w = HW(u), n = j % 2 ? 2 : 3, W = (w * 2 + .5) / n; for (let i = 0; i < n; i++) B.flat(P, -w - .25 + W * (i + .5) + (r() - .5) * .08, u + m / 2 + (r() - .5) * .16, W * .49, m * .5 - .02, WL - .6, Y(u) + (r() - .5) * .035, { n: 10, wet: WL + .16 }); u += m + .14; } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) B.boulder(P, s * (HW(u0) + 1 + r() * 1.6), lerp(u0, u1, r()), WL - .05, .4 + r() * .4, { tone: .6 }); }
const gapStones = (P, u0, u1) => { const r = P.r; for (let u = u0 + 1.8; u < u1 - 1.2; u += 2.5) B.flat(P, (r() - .5) * 2.6, u, .55, .5, WL - .6, WL + .06 + r() * .1, { n: 8, wet: WL + .3, tone: .7 }); };
const nearStone = (x, u) => { let k = 0; for (const [a, b] of [PIER, ...STONES]) for (const e of [a, b]) k = Math.max(k, (1 - Math.abs(u - e) / 2.6) * sm((HW(u) + 1.4 - Math.abs(x)) / 1)); return Math.max(0, k); };
const lively = { cells: 16, step: 1.3, foam: (x, u) => clamp(nearStone(x, u) * .95 + Math.max(0, noise(x * .6, u * .35) - .62) * 1.6, 0, 1), rough: (x, u) => .32 + .6 * nearStone(x, u) };
// people sit on the steps down to the water; reeds in the shallows
function seats(P, a, b) { const n = 5; for (let i = 0; i < n; i++) { const x = u => wallR(u) - .5 - (n - 1 - i) * .85, y = WL + .25 + i * .52; P.wall(a, b, x, i ? y - .52 : WL - .5, y, 1, W.STONE, mul(C.cope, .8 + .06 * (i % 2)), P.H, 5); P.floor(a, b, x, u => x(u) + .85, y, G.GRAIN, mul(C.cope, .95), 5); } }
function reeds(P, a, b, at, n, o = {}) { GR.herbs(P, F => { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, r()), [x, y, h] = at(u, r); const v = .5 + r() * .35; F.tuft(x, y - .05, P.z(u), .7 + r() * .5, h * (.7 + r() * .6), r() < (o.plume ?? .2) ? 6 : Math.floor(r() * 4), [v * .55, v * .92, v * .36], r() * 3.14, (r() - .5) * .22); } }, 90); }
// a heap of boulders in the stream with a willow on it that hangs over the way
function isle(P, x, u, s) { const r = P.r; for (let i = 0; i < 9; i++) B.boulder(P, x + (r() - .5) * 3, u + (r() - .5) * 4.4, WL, .5 + r() * .6, { tone: 1 }); GR.willow(P, x - s * .4, WL + .5, u, 9.4, 6.4, s > 0 ? TINT.willow : [1.02, .98, .42], { boughs: 12, strands: 11, lean: s * 2.2, low: X0 => Math.abs(X0) < 4.3 ? Y(u) + 3.1 + r() * .5 : WL + .5 }); reeds(P, u - 2.6, u + 2.6, () => [x + (r() - .5) * 3.6, WL, 1.4], 40); }
function stonesA(P) {
  const a = 97, b = 141.5, r = P.r; stream(P, a, b, lively); land(P, a, 112); far(P, a, b, { trees: 9 }); trail(P, a, a + .6); slabs(P, ...PIER); gapStones(P, 104.4, 118); slabs(P, ...STONES[0]); gapStones(P, 134, 141.5);
  B.bank(P, a, 122, wallR, WL - .4, .02, 1); B.top(P, a, b, 1, u => wallR(u) + .4, u => wallR(u) + 3.6, 40, { trees: 8 }); seats(P, 122, b); P.box(P.H, 13.2, 121.9, 2.3, .15, WL - .5, .1, W.STONE, C.cope, 'F'); P.hard(9, 100, .5, 6, WL, 1, 'wall');
  reeds(P, 100, 122, (u, r) => { const x = shoreR(u) - .3 + r() * 1.8; return [x, Math.max(WL - .1, ground(x, u)), 1.5]; }, 130); reeds(P, 97, b, (u, r) => [-13.9 + r() * r() * 2.4, WL - .1, 1.7], 200); GR.willow(P, -12.6, WL + .1, 114, 10, 5, TINT.willow, { boughs: 10, strands: 10, low: () => WL + .5 });
  B.birds(P, false, [[6.8, WL, 124], [8, WL, 125.4], [7.4, WL, 127], [9.4, WL, 128], [-7, WL, 131], [-8.4, WL, 132]], { near: 36 }); B.birds(P, true, [[-6.4, WL - .08, 122, .4, -1]], { near: 40 }); B.flats(P, 100, 120, [[44, 62, 112, 128, 60, 4]]); isle(P, -7.9, 127, 1);
}
// the white footbridge over the middle of it, people leaning on its rail
function footbridge(P, u) { const { K, H, D } = P, y = x => .25 + 1.15 * (1 - (x / 16) ** 2), w = 1.35, n = 20, c = hex('#c9cfcd'); for (let i = 0; i < n; i++) { const p = lerp(-16, 16, i / n), q = lerp(-16, 16, (i + 1) / n), z0 = P.z(u - w), z1 = P.z(u + w); K.quad([p, y(p), z0], [q, y(q), z0], [q, y(q), z1], [p, y(p), z1], G.PLANK, C.wood); H.quad([q, y(q) - .3, z0], [p, y(p) - .3, z0], [p, y(p) - .3, z1], [q, y(q) - .3, z1], W.SEAM, mul(c, .8));
  for (const [z, s] of [[z0, 1], [z1, -1]]) { const e = [[p, y(p) - .34, z], [q, y(q) - .34, z], [q, y(q) + .06, z], [p, y(p) + .06, z]]; s > 0 ? H.quad(...e, W.PLAIN, c) : H.quad(e[1], e[0], e[3], e[2], W.PLAIN, c); H.rod([p, y(p) + 1.1, z], [q, y(q) + 1.1, z], .04, W.PLAIN, c, 5); for (const h of [.35, .7]) D.rod([p, y(p) + h, z], [q, y(q) + h, z], .016, W.PLAIN, c, 3); H.box(p - .03, p + .03, y(p), y(p) + 1.1, z - .03, z + .03, W.PLAIN, c, 'FBRL'); } }
  // the bow it hangs from
  const at = i => { const t = i / 16, x = lerp(-15.5, 15.5, t); return [x, .2 + 5.2 * Math.sin(t * Math.PI), 0]; }; for (const s of [-1, 1]) { const z = P.z(u + s * 1.5); for (let i = 0; i < 16; i++) { const p = at(i), q = at(i + 1); H.rod([p[0], p[1], z], [q[0], q[1], z], .13, W.PLAIN, c, 7); if (i && p[1] > y(p[0]) + 1.2) D.rod([p[0], p[1], z], [p[0], y(p[0]), z], .018, W.PLAIN, HC.zinc, 4); } } for (const i of [4, 8, 12]) { const p = at(i); H.rod([p[0], p[1], P.z(u - 1.5)], [p[0], p[1], P.z(u + 1.5)], .08, W.PLAIN, c, 6); } }
function stonesB(P) {
  const a = 141.5, b = 194, r = P.r; stream(P, a, b, lively); land(P, 158, b); gapStones(P, a, 149); slabs(P, ...STONES[1]); gapStones(P, 165, 178); far(P, a, b, { trees: 8 }); footbridge(P, FB + 1.8); seats(P, a, 176); P.box(P.H, 13.2, 176.1, 2.3, .15, WL - .5, .1, W.STONE, C.cope, 'B'); B.bank(P, 176, b, wallR, WL - .4, .02, 1); B.top(P, a, b, 1, u => wallR(u) + .4, u => wallR(u) + 3.6, 44, { trees: 8 });
  trail(P, 179, b); for (let u = 178.4, i = 0; i < 3; i++) B.flat(P, -2.4 + i * 2.4, u, 1.15, .8, WL - .5, Y(181) + .02, { wet: WL + .15 }); reeds(P, 166, b, (u, r) => { const x = shoreL(u) - .1 - r() * 1.6; return [Math.abs(x) < HW(u) + .5 ? -HW(u) - .9 - r() : x, WL + .1, 1.3]; }, 120); reeds(P, a, b, (u, r) => [14 - r() * r() * 1.8, WL - .1, u > 176 ? 1.6 : .01], 90);
  P.hard(-6.4, 186, .6, 8, WL, 1.2, 'wall'); GR.willow(P, -8.6, WL + .3, 176, 9.5, 4.4, TINT.willow, { boughs: 10, strands: 9, low: (x, u) => Math.abs(x) < 4.4 ? Y(u) + 3.3 : WL + .7 }); B.birds(P, false, [[7, WL, 170], [8.4, WL, 171.5], [6.6, WL, 173], [9, WL, 174]], { near: 34 }); B.flats(P, 160, 170, [[-58, -40, 160, 176, 56, 2]]); isle(P, 7.9, 158, -1);
}
// over the pebble bank and down under the road
function bank(P) {
  const a = 194, b = B0, { H, D, K } = P, r = P.r; trail(P, a, b); land(P, a, b); stream(P, a, b, { foam: (x, u) => .8 * Math.max(0, noise(x * .7, u * .5) - .55), rough: () => .45 }); B.bank(P, a, b, wallL, u => Math.min(Y(u), -2.4) - .3, .02, -1); P.hard(-5.3, (a + b) / 2, .3, (b - a) / 2, WL, 1.2, 'wall'); B.top(P, a, b, -1, u => wallL(u) - .4, u => wallL(u) - 3.2, -36, { trees: 7 }); B.bank(P, a, b, wallR, WL - .4, .02, 1); B.top(P, a, b, 1, u => wallR(u) + .4, u => wallR(u) + 3.6, 40, { trees: 7 }); B.riprap(P, a, b, u => shoreL(u) - .5, u => WL + .05, .8, .2, .5);
  reeds(P, a, b, (u, r) => [-HW(u) - .75 - r() * .5, Y(u) - .1, .7], 60); reeds(P, a, b, (u, r) => [14.2 - r() * r() * 2, WL - .1, 1.6], 90);
  // the bridge's near face: its beam, the railing and lamps of the road on it, the plate that tells how high it is
  face(P, B0, 1); HM.sign(P, S, 'head', P.frame(0, 0, B0 - .72), 0, CEIL + .16, 2.6, .5, .02);
}
const DECK = 1.55;   // the road's height
function face(P, u, s) { const { H, K, D } = P, z = P.z(u), k = s > 0 ? 'F' : 'B', c = hex('#a5a49d'); H.box(-24, 24, CEIL, DECK, z - .6, z + .6, W.CONC, c, 'FBD'); H.box(-24, 24, DECK - .25, DECK + .05, z - .72, z + .72, W.PLAIN, mul(c, 1.1), 'FBTD'); void k; for (let x = -24; x <= 24; x += 2) H.box(x - .05, x + .05, DECK, DECK + 1.1, z - .05, z + .05, W.PLAIN, C.rail, 'FBRL'); for (const y of [.35, .7, 1.1]) H.rod([-24, DECK + y, z], [24, DECK + y, z], .035, W.PLAIN, C.rail, 5); for (let i = 0; i < 7; i++) { const x = -21 + i * 7 + P.r(); D.box(x - .03, x + .06, CEIL - .02, CEIL + .9 + P.r() * .5, z + s * .605, z + s * .61, W.PLAIN, hex('#5d594e'), k); } }
// the dark: beams overhead one after another, the water beside, its light on everything
function under(P) {
  const a = B0, b = B1, lamp = u => 1 + Math.max(0, 1 - Math.abs(((u - a - 6 + 4.5) % 9 + 9) % 9 - 4.5) / 4.2), half = v => 1 + (v - 1) * .3, N = P.own(B.netsM(), { cast: true }), { H, D } = P, r = P.r; for (let u = a - .6; u < b; u += 2.02) for (let i = 0; i < 2; i++) { const w = HW(u) + .06; B.flat(P, (i - .5) * w + (r() - .5) * .06, u + 1, w * .5 - .02, .98, WL - .5, Y(u + 1) + (r() - .5) * .02, { n: 8, wet: WL + .12, tone: .9 + r() * .3 }); } P.K.quad([-5, WL - .5, P.z(a)], [HW(a) + 3, WL - .5, P.z(a)], [HW(b) + 3, WL - .5, P.z(b)], [-5, WL - .5, P.z(b)], G.PEB, C.bed); stream(P, a - .02, b + .02, { cells: 10, step: 2, wide: 9, rough: () => .2, foam: () => 0 });
  // the walls at both ends of the beams, the ceiling between them; g: how much of the water's light reaches it
  for (let u = a; u < b - .1; u += 3) { const p = lamp(u), q = lamp(u + 3); P.wall(u, Math.min(b, u + 3), -5.05, WL - .5, CEIL, -1, 0, [[1, .55, half(p)], [1, .55, half(q)], [1, .9, q], [1, .9, p]], N, 3); } P.wall(a, b, 15.2, WL - .6, CEIL, 1, 0, [[.6, 1.2, 1], [.6, 1.2, 1], [1, 1, 1], [1, 1, 1]], N, 3); P.hard(-5.3, (a + b) / 2, .3, (b - a) / 2, WL, 1, 'wall');
  for (const s of [0]) for (let u = a; u < b - .1; u += 3) if (Math.abs(u + 1.5 - 243) > 1.7) { const z0 = P.z(u), z1 = P.z(Math.min(b, u + 3)); const p = lamp(u), q = lamp(u + 3), y = CEIL + .55; N.quad([-5.1, y, z1], [2, y, z1], [2, y, z0], [-5.1, y, z0], 0, [[.8, .75, q], [.8, .92, half(q)], [.8, .92, half(p)], [.8, .75, p]]); N.quad([2, y, z1], [15.3, y, z1], [15.3, y, z0], [2, y, z0], 0, [[.8, .92, half(q)], [.8, 1.25, 1], [.8, 1.25, 1], [.8, .92, half(p)]]); void s; }
  for (let u = a + 2.4; u < b - 1; u += 3.35) if (Math.abs(u - 243) > 1.6) { const z = P.z(u), l = lamp(u); for (const [p, q] of [[z + .27, 1], [z - .27, -1]]) { const e = [[-5.1, CEIL, p], [15.3, CEIL, p], [15.3, CEIL + .56, p], [-5.1, CEIL + .56, p]], t = [[.9, .5, l], [.9, 1, 1], [.7, .8, 1], [.7, .4, l]]; q > 0 ? N.quad(...e, 0, t) : N.quad(e[1], e[0], e[3], e[2], 0, [t[1], t[0], t[3], t[2]]); } N.quad([-5.1, CEIL, z - .27], [15.3, CEIL, z - .27], [15.3, CEIL, z + .27], [-5.1, CEIL, z + .27], 0, [[1, .7, l], [1, 1.5, 1], [1, 1.5, 1], [1, .7, l]]); }
  // round columns between the way and the water, wet at their feet, a yellow band to be seen by
  for (let u = a + 4; u < b; u += 7.2) { const z = P.z(u), x = 5.0; N.rod([x, WL - .6, z], [x, CEIL, z], .42, 0, [.95, 1.1, 1], 14); H.rod([x, -2.5, z], [x, -2.2, z], .43, W.PLAIN, hex('#c79d2c'), 14); P.hard(x, u, .42, .42, WL, CEIL, 'pole'); N.rod([12.6, WL - .6, z], [12.6, CEIL, z], .42, 0, [.8, 1.3, 1], 12); }
  // where the two halves of the bridge part, day falls in, and ivy hangs down
  for (const [u, q] of [[241.3, 1], [244.7, -1]]) { const z = P.z(u); q > 0 ? H.quad([15.3, CEIL, z], [-5.1, CEIL, z], [-5.1, DECK, z], [15.3, DECK, z], W.CONC, C.conc) : H.quad([-5.1, CEIL, z], [15.3, CEIL, z], [15.3, DECK, z], [-5.1, DECK, z], W.CONC, C.conc); }
  for (const [x, w] of [[-2.6, 2.2], [2.4, 2.8], [8.5, 3]]) GR.shaft(P, [x + 1.1, DECK + .6, P.z(242.4)], [x, WL + .2, P.z(243.6)], w, .16, 0xdff0e4); for (let i = 0; i < 26; i++) { const x = -4.6 + r() * 19, u = r() < .5 ? 241.45 : 244.55, l = .5 + r() * 1.2, y = Math.abs(x) < 3.6 ? CEIL + .25 : CEIL - .1 - r() * .6; for (let k = 0; k < 4; k++) P.L.card([x + (r() - .5) * .3, lerp(DECK, y, (k + .5) / 4), P.z(u)], [.16, 0, 0], [0, l * .22, 0], [1, 7][k % 2], [.4, .62, .3], [0, .5, .8], .3); }
  HM.sign(P, S, 'mural', P.frame(-1, -4.96, 233), 0, WL + .75, 12, 1.9, .02, [.85, .85, .85]); HM.sign(P, S, 'mural', P.frame(-1, -4.96, 254), 0, WL + .75, 12, 1.9, .02, [.85, .85, .85]);
  for (let u = a + 6; u < b; u += 9) { P.box(H, -4.9, u, .1, .5, CEIL - .5, CEIL - .38, W.PLAIN, HC.zinc, 'FBRLTD'); P.box(D, -4.78, u, .03, .45, CEIL - .5, CEIL - .4, LAMP, hex('#ffe9c0'), 'R'); } B.riprap(P, a, b, -4.6, WL - .1, 1.6, .18, .36);
}
// out into the light: the bend, with the bank across the water straight ahead, and a willow over the way
function out(P) {
  const a = B1, b = LEN + .05, r = P.r; trail(P, a, b); land(P, a, b); stream(P, a, b, { rough: (x, u) => .16 + .5 * sm((u - 300) / 20), foam: (x, u) => .7 * Math.max(0, noise(x * .7, u * .5) - .6) }); face(P, B1, -1); B.bank(P, a, b, -5, u => Y(u) - .1, .02, -1); P.hard(-5.3, (a + b) / 2, .3, (b - a) / 2, WL, 1.2, 'wall'); B.top(P, a, b, -1, -5.4, -7.4, u => u > 272 && u < 308 ? -8.4 : -34, { trees: 6, back: 0 });
  B.bank(P, a, b, 15, WL - .4, .02, 1); B.top(P, a, b, 1, 15.4, 18.6, 40, { trees: 7 }); B.riprap(P, a, b, 14, WL, 1.2, .25, .7); reeds(P, a, b, (u, r) => [r() < .5 ? HW(u) + .9 + r() * .8 : 14.2 - r() * r() * 1.6, WL + .02, r() < .5 ? .9 : 1.5], 240); GR.willow(P, -6.5, .1, 310, 8, 4.6, TINT.willow, { boughs: 9, strands: 9, low: (x, u) => Math.abs(x) < 4.6 ? Y(u) + 3.1 : -1.6, lean: 1.2 });
  B.birds(P, true, [[8.6, WL - .06, 296, -.6, 1], [10.4, WL - .06, 314, .9, 1]], { near: 42 }); for (const [x, u] of [[9, 288], [7.4, 304], [11, 281]]) B.flat(P, x, u, 1 + r() * .5, .8, WL - .6, WL + .2 + r() * .15, { wet: WL + .12 });
  B.spires(P, 266, 290, 314, -24, 30, 3.8, 13); B.flats(P, 266, 292, [[-26, -6, 380, 396, 58, 3]]);
}
export const pieces = [[0, MOUTH, mouth], [MOUTH, 58, down], [58, 97, bend], [97, 141.5, stonesA], [141.5, 194, stonesB], [194, B0, bank], [B0, B1, under], [B1, LEN, out]].map(([a, b, f]) => [a, b, B.finish(f)]);
export const mood = u => u > B0 - 1 && u < B1 + 1 ? { k: .78 * sm((u - B0 + 1) / 5) * sm((B1 + 1 - u) / 5), expo: 1.3, hemi: 1, env: .8, gloss: .3 } : null;
export const roof = u => u > B0 - .6 && u < B1 + .6 && Math.abs(u - 243) > 1.7 ? CEIL - Y(u) : Math.abs(u - FB - 1.8) < 1.5 ? 1.05 - Y(u) : undefined;
export const wet = u => u > PIER[0] && u < LAND + 3 || u > B0 && u < B1 ? 1 : 0;   // where spray flies from the wheels
export const rails = [{ u: 60, len: 27, x: -4.45, h: .36, name: '물가 돌턱', kind: 'stone' }];
export const folk = [...[[18, 6.4], [30, 6.2], [41, 6.6]].map(([u, x], i) => ({ u, x, y: .13, v: i % 2 ? 1.2 : -1.2 })), ...[20, 34, 49, 66, 78, 90, 104, 118].map((u, i) => ({ u, x: -17 - (i % 2), y: .13, at: i % 3 === 1 ? 'j' : 'w', v: i % 2 ? 1.3 : -1.3 })), ...[124, 126.4, 129, 133, 137, 144, 147, 153, 157, 161, 168].map((u, i) => ({ u, x: 11.4 + (i % 3) * .85, y: WL + .25 + (1 + i % 3) * .52 - .02, at: 's', yaw: -1.57, low: 1 })), ...[0, 1, 2].map(i => ({ u: FB + 1.2 + i * .5, x: -4 + i * 5, y: 1.36, lo: -9 + i, hi: 9 - i, low: 1 })), { u: FB + 1.1, x: 2.4, y: 1.4, at: 's', yaw: 0, low: 1 }, ...[200, 214, 280, 300].map((u, i) => ({ u, x: 17.4, y: .13, v: i % 2 ? 1.2 : -1.2 }))];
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
  out.push([200, 'cups', any(LN), { n: 3 }]); { const h = any([0, 1, 2]); put(208, h, ['river', 'drift', 'river']); if (r() < .4) out.push([208, 'drift', LN[h], { turn: 0 }]); } { const h = any([0, 1, 2]); put(238, h, ['river', 'drift', 'floodgate']); put(256, h === 1 ? any([0, 2]) : 1, ['walk', 'floodgate']); } out.push([268, 'cups', 0, { n: 3 }], [290, 'cups', -1.3, { n: 4 }]); return out;
}
void THREE; void TX; void wood;
