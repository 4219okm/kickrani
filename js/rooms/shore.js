/* 운중천 둔치: from the pavement before the offices over the street and down the park's slope on its red path, in under the white cable footbridge, round the bend
   between the ball court and the lawn, up a timber deck and over the stream in one leap, and up the far bank toward the towers at the station. All of it is as it
   lies there: the office row on the north side, the big road on its own bridge to the west, the stream crossing under both. Everything that does not follow the
   way is given in metres of the map (MAP: X to the right, F ahead, as the way starts). Heights: 0 the street, LOW the meadow, WL the water. */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { World, towers } from './world.js';
import * as FC from '../facade.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import * as B from './brook.js';
const { G, W, HC, hex, mul, LAMP } = KIT, { lerp, sm, clamp, noise, steps } = GR, R = ROOMS.find(r => r.id === 'shore'), LEN = R.d1 - R.d0;
const L0 = [], X = u => lineAt(R, clamp(u, 0, LEN), L0)[0], Y = u => lineAt(R, clamp(u, 0, LEN), L0)[1], HW = u => lineAt(R, clamp(u, 0, LEN), L0)[2];
const MAP = new World(R), [X2, F2] = MAP.at(88), LOW = -2.95, WL = -3.45;   // where the second leg begins: it runs on toward -X at F2
const FOOT = 34, MAST = -33, DECK = [88, 101], WET = [102, 113], HIGH = -1.7;   // the footbridge's F and its mast's X; the timber deck, how high it ends; the gap over the water
const ROAD = [97, 119], TOP = 162;   // the big road, F; where the far bank is as high as the street
const C = { red: hex('#a4604c'), walk: hex('#b3a794'), line: hex('#e4e0d4'), kerb: hex('#b9b4a8'), brown: hex('#6e4a35'), deck: hex('#8b6547'), white: hex('#dfe3e4'), grass: hex('#77924a'), dry: hex('#93924f'), mud: hex('#6f6550'), brick: hex('#a9705c'), band: hex('#5c5a5a'), conc: hex('#a3a199'), rail: hex('#4b5459'), pole: hex('#23272a') };
/* ---------- the lie of the land, on the map ---------- */
const wind = F => { const q = F - F2; return 3.4 * Math.sin(q * .052) * sm(Math.abs(q) / 16); };
const north = F => X2 - (WET[0] - 88) - .4 + wind(F), south = F => X2 - (WET[1] - 88) + .4 + wind(F);   // the water's two edges
const dry = (x, f) => Math.max(x - north(f), south(f) - x);   // metres from the water (below 0: in it)
const land = (x, f) => {   // the meadow and what rises round it: the offices' side, the far bank, the big road, the street one comes from
  const d = dry(x, f), side = Math.max(sm((f - 83) / 13), 1 - sm((f - 10) / 15)) * sm((d - 1.5) / 6), up = Math.max(sm((x + 9) / 15), sm((X2 - 38 - x) / 36), side), h = lerp(LOW, 0, up) + (noise(x * .16, f * .16) - .5) * .5 * (1 - up) + (noise(x * .7, f * .7) - .5) * .1;
  return d < 0 ? lerp(WL - .12, WL - .6, sm(-d / 1.8)) : lerp(WL - .12, Math.min(h, 0), sm(d / 2.6));
};
const own = u => u < 86 || u > 114 ? Y(u) : LOW, lie = (x, u, mx, mf) => { const s = Math.abs(x - X(u)) - HW(u), h = land(mx, mf); if (u < 9 || u > 181) return h; const k = sm((s - .4) / 5), y = lerp(own(u) - .05, h, k); return u > 99 && u < 116 ? Math.min(h, y) : y; };
const tone = (mx, mf) => { const d = dry(mx, mf), n = noise(mx * .23, mf * .23), m = noise(mx * 1.1 + 9, mf * 1.1); return mul(GR.blend(C.mud, GR.blend(C.grass, C.dry, n * .8), sm((d - .6) / 2)), .78 + .36 * m); };
// the ground that hangs on the way from n0 to n1, all but a strip along the way itself, which strip() lays
const COURT = [-36.5, -15, 39.5, 61];
function ground(P, n0, n1, x0, x1, f0, f1, o = {}) {
  MAP.build(P, n0, n1, Q => GR.land(Q, Q.K, steps(f0, f1, 2.5), steps(x0, x1, 2.5), { y: (x, f) => x > COURT[0] - 1 && x < COURT[1] + 1 && f > COURT[2] - 1 && f < COURT[3] + 1 ? LOW - .12 : land(x, f) - .02, col: tone, lay: (x, f) => { const q = MAP.from(x, f, 0, LEN); return dry(x, f) < -2.6 || Math.abs(q[0]) < 8.4 && q[1] > 9 || (o.mine && !o.mine(x, f, q)) ? null : G.GRASS; } }), { recv: true });
}
function strip(P, a, b) {
  const at = (x, u) => { const [mx, mf, h] = MAP.at(u); return [mx + x * Math.cos(h), mf - x * Math.sin(h)]; }, e = u => X(u), w = u => HW(u);
  const xs = [() => -10.6, () => -8.2, u => Math.max(-10.5, e(u) - w(u) - 2.6), u => e(u) - w(u) - 1.2, u => e(u) - w(u) - .3, u => e(u) - w(u) + .3, u => e(u), u => e(u) + w(u) - .3, u => e(u) + w(u) + .3, u => e(u) + w(u) + 1.2, u => Math.min(12, e(u) + w(u) + 2.6), () => 12.4].map(f => u => clamp(f(u), -10.6, 12.4));
  GR.land(P, P.K, steps(a, b, 1.9), xs, { y: (x, u) => lie(x, u, ...at(x, u)), col: (x, u) => tone(...at(x, u)), lay: (x, u) => dry(...at(x, u)) < -2.4 ? null : G.GRASS });
}
/* ---------- the way: red for wheels, pale for feet, a white line between, as along every stream in town ---------- */
function path(P, a, b) {
  const st = 1.9, y = u => Y(u) + .012, m = u => X(u) + HW(u) * .42, l = u => X(u) - HW(u), r = u => X(u) + HW(u); P.floor(a, b, l, m, y, G.GRAIN, C.red, st); P.floor(a, b, m, r, y, G.GRAIN, C.walk, st);
  P.floor(a, b, u => m(u) - .05, u => m(u) + .05, u => y(u) + .008, G.GRAIN, C.line, st); for (const [p, q] of [[u => l(u) - .16, l], [r, u => r(u) + .16]]) P.floor(a, b, p, q, u => Y(u) + .05, G.GRAIN, C.kerb, st);
  for (let u = Math.ceil(a / 4.5) * 4.5; u < b - 1.6; u += 4.5) P.floor(u, u + 1.8, v => (l(v) + m(v)) / 2 - .05, v => (l(v) + m(v)) / 2 + .05, v => y(v) + .008, G.GRAIN, C.line, st);
}
// two rails of round timber on posts, as the park has them
function fence(P, a, b, x, y = u => Y(u) - .1) { const n = Math.max(1, Math.round((b - a) / 1.9)); for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n), v = lerp(a, b, Math.min(n, i + 1) / n), p = [x(u), y(u), P.z(u)], q = [x(v), y(v), P.z(v)]; P.H.rod([p[0], p[1] - .2, p[2]], [p[0], p[1] + 1, p[2]], .075, W.WOOD, C.brown, 7); if (i < n) for (const h of [.48, .84]) P.H.rod([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .048, W.WOOD, mul(C.brown, 1.12), 6); } }
export const seat = (P, x, u, y, s) => { const { H, r } = P; for (let i = 0; i < 4; i++) P.box(H, x - .21 + i * .14, u, .058, .88, y + .4, y + .45, W.WOOD, mul(hex('#8a4f38'), .9 + r() * .25)); for (const e of [-.94, .94]) P.box(H, x, u + e, .3, .07, y, y + .62, W.STONE, C.kerb); for (const q of [.58, .74]) P.box(H, x + s * .27, u, .025, .88, y + q, y + q + .1, W.WOOD, hex('#8a4f38')); };   // red-brown slats between grey ends; s: the side its back is on
export const lamp = (P, x, u, y, s) => { const { H, D } = P, z = P.z(u); H.rod([x, y - .1, z], [x, y + 4.4, z], .055, W.PLAIN, C.pole, 7); H.box(Math.min(x, x - s * .9), Math.max(x, x - s * .9), y + 4.32, y + 4.4, z - .07, z + .07, W.PLAIN, C.pole); D.box(Math.min(x - s * .3, x - s * .85), Math.max(x - s * .3, x - s * .85), y + 4.29, y + 4.32, z - .05, z + .05, LAMP, hex('#fff0cf'), 'D'); };
// young trees tied to three poles each
export const young = (P, x, u, y, s = .72) => { GR.tree(P, x, u, y, { s, bg: 1, type: P.mob ? 0 : undefined }); const z = P.z(u); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; P.D.rod([x + Math.cos(a) * .75, y - .1, z + Math.sin(a) * .75], [x + Math.cos(a) * .09, y + 1.5, z + Math.sin(a) * .09], .028, W.WOOD, hex('#a5845c'), 5); } };
const S = HM.sheet([['name', 512, 128, HM.board('운중천', '#2e4d57', '#f1efe6')], ['bike', 128, 256, (g, w, h) => { g.strokeStyle = '#f3f0e6'; g.lineWidth = 9; g.lineCap = 'round'; for (const y of [.26, .74]) { g.beginPath(); g.arc(w / 2, h * y, 34, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(w / 2, h * .26); g.lineTo(w * .62, h * .5); g.lineTo(w / 2, h * .74); g.lineTo(w * .4, h * .5); g.lineTo(w * .62, h * .36); g.moveTo(w * .4, h * .5); g.lineTo(w * .62, h * .5); g.moveTo(w * .3, h * .22); g.lineTo(w * .62, h * .3); g.stroke(); }],
  ['feet', 128, 256, (g, w, h) => { g.fillStyle = '#f7f4ea'; g.beginPath(); g.arc(w / 2, h * .16, 17, 0, 7); g.fill(); g.strokeStyle = '#f7f4ea'; g.lineCap = 'round'; g.lineWidth = 20; g.beginPath(); g.moveTo(w / 2, h * .3); g.lineTo(w / 2, h * .56); g.stroke(); g.lineWidth = 13; g.beginPath(); g.moveTo(w / 2, h * .56); g.lineTo(w * .3, h * .86); g.moveTo(w / 2, h * .56); g.lineTo(w * .7, h * .84); g.moveTo(w / 2, h * .32); g.lineTo(w * .26, h * .5); g.moveTo(w / 2, h * .32); g.lineTo(w * .74, h * .48); g.stroke(); }],
  ['slow', 256, 256, HM.paint(['천', '천', '히'], '#f3f0e6')], ['flood', 256, 256, HM.board(['비 오면', '들어가지', '마세요'], '#d9b32c', '#2a2620', { round: 26 })]], 1024);
const flat = (Q, x0, x1, f0, f1, y, L, c) => Q.K.quad([x0, y, -f0], [x1, y, -f0], [x1, y, -f1], [x0, y, -f1], L, c);
const studs = (P, a, b, at, n, k = .3) => { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, (i + r()) / n), [x, y] = at(u, r); B.boulder(P, x, u, y, k * (.7 + r() * .8), { n: 6, tone: .95 }); } };
const reeds = (P, a, b, at, n, o = {}) => GR.herbs(P, F => { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, r()), [x, y, h] = at(u, r); if (h < .05) continue; const v = .5 + r() * .4, g = r() < (o.gold ?? .35); F.tuft(x, y - .06, P.z(u), .75 + r() * .6, h * (.7 + r() * .6), r() < (o.plume ?? .4) ? 6 : Math.floor(r() * 4), g ? [.9 * v, .78 * v, .48 * v] : [v * .55, v * .92, v * .36], r() * 3.14, (r() - .5) * .25); } }, o.far || 95);

/* ---------- the white footbridge: a bowed deck with nets for railings, hung from a mast like an A; it runs along X at FOOT ---------- */
const bow = x => .12 + 2.5 * Math.pow(Math.max(0, Math.sin(Math.PI * clamp((19 - x) / 116, 0, 1))), .8);
// one stretch of it, from xa down to xb; at(x, y, s): the point x along it, s metres to the side; K: ground, H: walls
function span(Q, xa, xb, at) {
  const n = Math.ceil((xa - xb) / 4), w = 1.7, { K, H, D } = Q; for (let i = 0; i < n; i++) { const p = lerp(xa, xb, i / n), q = lerp(xa, xb, (i + 1) / n), y = bow(p), z = bow(q); K.quad(at(q, z, -w), at(p, y, -w), at(p, y, w), at(q, z, w), G.GRAIN, C.walk); H.quad(at(q, z - .36, w), at(p, y - .36, w), at(p, y - .36, -w), at(q, z - .36, -w), W.SEAM, mul(C.white, .85));
    H.quad(at(q, z - .4, -w), at(p, y - .4, -w), at(p, y + .1, -w), at(q, z + .1, -w), W.PLAIN, C.white); H.quad(at(p, y - .4, w), at(q, z - .4, w), at(q, z + .1, w), at(p, y + .1, w), W.PLAIN, C.white);
    for (const s of [-w, w]) { H.rod(at(p, y + 1.2, s), at(q, z + 1.2, s), .045, W.PLAIN, C.white, 5); for (const h of Q.mob ? [.62] : [.35, .62, .89]) D.rod(at(p, y + h, s), at(q, z + h, s), .012, W.PLAIN, C.rail, 3); for (const t of [0, .5]) { const v = lerp(p, q, t), e = bow(v); H.rod(at(v, e, s), at(v, e + 1.2, s), .032, W.PLAIN, C.white, 4); } } }
}
function mast(Q, at, foot) {   // two legs that meet, the V below the deck they stand on, the cables fanning out to both sides
  const { H, D } = Q, top = 19.5, tip = at(MAST - 1.6, top, 0); for (const s of [-1, 1]) { H.rod(at(MAST, foot, s * 1.2), at(MAST, bow(MAST) - .3, s * 3.3), .42, W.PLAIN, C.white, 10, .34); H.rod(at(MAST, bow(MAST) - .4, s * 3.3), tip, .34, W.PLAIN, C.white, 10, .17); }
  H.rod(at(MAST, bow(MAST) - .5, -3.4), at(MAST, bow(MAST) - .5, 3.4), .24, W.PLAIN, C.white, 8); H.rod(at(MAST - .8, 10, -1.62), at(MAST - .8, 10, 1.62), .14, W.PLAIN, C.white, 7); H.rod(at(MAST, foot - .5, 0), at(MAST, foot + .35, 0), 2.1, W.CONC, C.conc, 14, 1.8);
  for (const d of [-1, 1]) for (let i = 1; i <= 6; i++) { const x = MAST + d * (4 + i * 5.2), y = top - 1.2 - (6 - i) * 1.15, k = (y - bow(MAST)) / (top - bow(MAST)); if (x > 6) continue; for (const s of [-1, 1]) D.rod(at(MAST - 1.6 * k, y, s * 3.3 * (1 - k)), at(x, bow(x) + .1, s * 1.7), .034, W.PLAIN, C.white, Q.mob ? 3 : 4); }
}
/* ---------- the pieces ---------- */
// the street with its crossing, and the pavement on the other side
function mouth(P) {
  const { H } = P, x0 = 7.4, dip = k => u => Math.min(k, Y(u) + k); for (const [a, b] of [[-70, 4], [11.4, 60]]) P.floor(0, 7, a, b, .008, G.ASPH, hex('#66666a'), 4); P.floor(0, 7, 4, 11.4, dip(.008), G.ASPH, hex('#66666a'), 1); for (let x = -68; x < 60; x += 7.4) if (Math.abs(x - x0 + 1.8) > 5) P.floor(3.43, 3.57, x, x + 3.6, .02, G.GRAIN, hex('#c9a53a'), 60); for (let i = 0; i < 8; i++) P.floor(.5, 6.5, x0 - 3.6 + i * .94, x0 - 3.12 + i * .94, dip(.022), G.GRAIN, C.line, 1);
  for (const [a, b] of [[-70, 4], [11.4, 60]]) { P.floor(7, 10, a, b, .13, G.WEAVE, C.brick, 6); H.box(a, b, 0, .13, P.z(7) - .02, P.z(7) + .02, W.PLAIN, C.kerb, 'F'); } P.floor(7, 10, 4, 11.4, u => Y(u) + .008, G.GRAIN, C.kerb, .8);
  P.floor(10, 26, 11, 60, .02, G.GRASS, C.grass, 8); for (const x of [16, 25, 34, 44]) young(P, x, 12.4, .02, .8); for (const x of [-8, -19, -31]) young(P, x, 8.9, .1, .8);
  HM.sign(P, S, 'name', P.frame(0, 13.2, 11.2), 0, 1.5, 1.9, .5, .05); H.rod([13.2, 0, P.z(11.3)], [13.2, 2.1, P.z(11.3)], .05, W.PLAIN, C.pole, 6); HM.sign(P, S, 'flood', P.frame(0, 2.6, 11.4), 0, 1.3, .7, .7, .05); H.rod([2.6, -.4, P.z(11.5)], [2.6, 2.05, P.z(11.5)], .035, W.PLAIN, C.pole, 6);
}
// down the slope, the offices up on the right, the meadow and the court on the left, the footbridge overhead
function slope(P) {
  const a = 10, b = 46, r = P.r; path(P, a, b); strip(P, a - 1, b); ground(P, 0, 60, X2 + 1.6, 10.2, 9, 97, { mine: (x, f, q) => q[1] < 66 }); fence(P, 15, b, u => X(u) - HW(u) - .55);
  MAP.build(P, 0, 96, Q => { const [x0, x1, f0, f1] = COURT, y = LOW + .02, g = hex('#4d7a55'), c = hex('#a5533f'); flat(Q, x0, x1, f0, f1, y, G.GRAIN, g); flat(Q, x0 + 3.4, x1 - 3.4, f0 + 2.6, f1 - 2.6, y + .012, G.GRAIN, c);
    const [a0, a1, b0, b1] = [x0 + 3.4, x1 - 3.4, f0 + 2.6, f1 - 2.6], l = (p, q, u, v) => flat(Q, p, q, u, v, y + .024, G.GRAIN, C.line); l(a0, a1, b0, b0 + .09); l(a0, a1, b1 - .09, b1); l(a0, a0 + .09, b0, b1); l(a1 - .09, a1, b0, b1); for (const s of [0, 1]) { const m = (a0 + a1) / 2, e = s ? b1 - 5.8 : b0, h = s ? b1 : b0 + 5.8; l(m - 2.4, m - 2.31, e, h); l(m + 2.31, m + 2.4, e, h); l(m - 2.4, m + 2.4, s ? e : h - .09, s ? e + .09 : h);
      const z = s ? -(f1 - 1.2) : -(f0 + 1.2), d = s ? 1 : -1; Q.H.rod([m, y, z], [m, y + 3.2, z], .09, W.PLAIN, C.pole, 7); Q.H.rod([m, y + 3.2, z], [m, y + 3.3, z + d * 1.1], .06, W.PLAIN, C.pole, 6); Q.H.box(m - .9, m + .9, y + 2.85, y + 3.95, z + d * 1.1 - .03, z + d * 1.1 + .03, W.PLAIN, C.white); Q.H.box(m - .3, m + .3, y + 3, y + 3.45, z + d * 1.135 - .005, z + d * 1.135 + .005, W.PLAIN, c); Q.H.rod([m, y + 3.04, z + d * 1.4], [m, y + 3.07, z + d * 1.4], .23, W.PLAIN, hex('#d8642c'), 9); }
    for (const [p, q, u, v] of [[x0, x1, f0, f0], [x1, x1, f0, f1], [x0, x0, f0, f1]]) { const m = Math.round(Math.hypot(q - p, v - u) / 3.6); for (let i = 0; i <= m; i++) { const X0 = lerp(p, q, i / m), F0 = lerp(u, v, i / m); Q.H.rod([X0, y, -F0], [X0, y + 3.6, -F0], .045, W.PLAIN, hex('#3d6b4c'), 5); if (i < m) for (const h of [.1, 1.2, 2.4, 3.6]) Q.D.rod([X0, y + h, -F0], [lerp(p, q, (i + 1) / m), y + h, -lerp(u, v, (i + 1) / m)], h > 3 ? .035 : .014, W.PLAIN, hex('#3d6b4c'), 4); } } }, { recv: true });
  // the cutting's right side is studded with stones, shrubs above them
  studs(P, 15, b, (u, r) => { const x = X(u) + HW(u) + .7 + r() * 3; return [x, lie(x, u, x, u) - .05]; }, 46); reeds(P, 13, b, (u, r) => { const x = X(u) + HW(u) + .5 + r() * 4; return [x, lie(x, u, x, u), .55]; }, 170, { plume: .1, gold: .15 }); reeds(P, 13, b, (u, r) => { const x = X(u) - HW(u) - .9 - r() * 3; return [x, lie(x, u, x, u), .45]; }, 120, { plume: .1, gold: .15 });
  for (let u = 14; u < b; u += 2.1) { const x = 9.4 + r() * 1.2, q = .5 + r() * .4; P.L.dome(x, q * .45, P.z(u), q * 1.2, q, q * 1.2, 20, 1 + (r() < .3), .4, r, { seg: 5, ring: 2, tint: [.62, .8, .42] }); }
  HM.mark(P, S, 'bike', X(17) - 1.2, 17, 1.05, 2.1, Y); HM.mark(P, S, 'feet', X(17) + 2.35, 17, .9, 1.8, Y); HM.mark(P, S, 'slow', X(39) - .9, 39, 1.8, 3.4, Y);
  span(P, 19, -26, (x, y, s) => [x, y, P.z(FOOT + s)]); for (const x of [9.4, -12]) { P.H.rod([x, land(x, FOOT) - .3, P.z(FOOT)], [x, bow(x) - .3, P.z(FOOT)], .3, W.CONC, C.conc, 10, .36); P.H.box(x - .3, x + .3, bow(x) - .62, bow(x) - .34, P.z(FOOT) - 1.3, P.z(FOOT) + 1.3, W.CONC, C.conc, 'FBRLD'); } P.hard(9.4, FOOT, .3, .3, -3, 1, 'pole');
  // up on the right: pavement, a row of trees, the offices one after another
  P.floor(26, 70, 10, 60, .02, G.GRASS, C.grass, 9); P.floor(8, 96, 14.5, 20.5, .05, G.WEAVE, C.brick, 9); for (let u = 14; u < 62; u += 8.5) young(P, 12.6, u, .02, .85 + r() * .2); for (let u = 20; u < 70; u += 17) lamp(P, 14, u, .03, -1); row(P);
}
// the houses along the north side, as they stand there one beside the other: a pale grid, bands, dark glass, pale blue, perforated tan, dark blue. They stand square, whatever the way does
function row(P) { FC.init(P.mob); MAP.build(P, 0, 74, Q => towers(Q, [['grid', -26, 0, 41], ['band', 5, 27, 47], ['teal', 33, 55, 38], ['sky', 60, 80, 52], ['box', 86, 106, 44], ['navy', 112, 138, 58]].map(([k, f0, f1, h], i) => { const x0 = 25 + (i % 3) * 1.6; return FC.office([x0, -f1, x0 + 24, -f1, x0 + 24, -f0, x0, -f0], h, 210 + i * 7, k, { rich: false, road: [-1, 0], ends: true }); })), { show: u => u < 84 }); }
// round the bend: a long low wall of stone to sit on, on its inner side; ahead the big road on its bank, trees before it and the flats beyond
function bend(P) {
  const a = 46, b = 88, r = P.r; path(P, a, b); strip(P, a, b); ground(P, 52, LEN, -119, 12.7, 9, 97, { mine: (x, f, q) => x < X2 + 1.6 || q[1] >= 66 });
  for (let u = 51; u < 85.5; u += 2.3) { const c = mul(C.kerb, .92 + r() * .12); P.box(P.H, -4.5, u + 1.12, .28, 1.13, Y(u) - .2, Y(u) + .42, W.STONE, c); } P.hard(-4.5, 68.6, .28, 17.4, LOW - 1, Y(68) + .42, 'wall'); fence(P, a, 50, u => -HW(u) - .55); fence(P, 52, b, u => HW(u) + .7);
  reeds(P, a, b, (u, r) => { const x = HW(u) + 1.1 + r() * 5, [mx, mf, h] = MAP.at(u), q = lie(x, u, mx + x * Math.cos(h), mf - x * Math.sin(h)); return [x, q, .5]; }, 190, { plume: .12, gold: .2 }); HM.mark(P, S, 'bike', -1, 60, 1.05, 2.1, Y); HM.mark(P, S, 'feet', 2.5, 60, .9, 1.8, Y);
  for (const [x, u] of [[6.4, 55], [6.6, 82]]) lamp(P, x, u, Y(u) - .1, 1);
  road(P); HM.rigid(P, 20, 62, () => { for (const [x, u, s] of [[-14, 88, 1.1], [-5, 90, .95], [4, 87.5, 1.15], [13, 90, 1], [-21, 91, .9]]) GR.tree(P, x, u, land(x, u) - .1, { s, type: x === 4 && !P.mob ? 3 : 0 }); }); B.flats(P, 20, 64, [[-58, -36, 150, 166, 58, 1], [-26, -4, 158, 174, 62, 1], [8, 30, 148, 164, 55, 1], [42, 64, 156, 172, 60, 1]]);
}
// the big road on the west side: a bank, brick pavement, its railing, lamps, traffic; where the stream passes, a bridge
function road(P) {
  HM.rigid(P, 130, 92, () => { const { H, K, D } = P, x0 = ROAD[0] - F2, x1 = ROAD[1] - F2, U = X => 88 + X2 - X, u0 = U(58), u1 = U(-119), w0 = U(north(ROAD[0]) + 3), w1 = U(south(ROAD[0]) - 3); K.quad([x0, 0, P.z(u0)], [x0 + 4, 0, P.z(u0)], [x0 + 4, 0, P.z(u1)], [x0, 0, P.z(u1)], G.WEAVE, C.brick); K.quad([x0 + 4, -.1, P.z(u0)], [x1, -.1, P.z(u0)], [x1, -.1, P.z(u1)], [x0 + 4, -.1, P.z(u1)], G.ASPH, hex('#66666a')); K.quad([x1, 0, P.z(u0)], [x1 + 90, 0, P.z(u0)], [x1 + 90, 0, P.z(u1)], [x1, 0, P.z(u1)], G.GRASS, C.grass);
    for (const x of [x0 + 10.6, x0 + 11]) K.quad([x, -.08, P.z(u0)], [x + .14, -.08, P.z(u0)], [x + .14, -.08, P.z(u1)], [x, -.08, P.z(u1)], G.GRAIN, hex('#c9a53a'));
    for (let u = u0; u < u1 - .1; u += 3) { const v = Math.min(u1, u + 3); H.rod([x0 + .25, 1.12, P.z(u)], [x0 + .25, 1.12, P.z(v)], .05, W.PLAIN, C.rail, 5); D.rod([x0 + .25, .6, P.z(u)], [x0 + .25, .6, P.z(v)], .025, W.PLAIN, C.rail, 4); H.box(x0 + .19, x0 + .31, 0, 1.12, P.z(u) - .06, P.z(u) + .06, W.PLAIN, C.rail, 'FBRL'); }
    // the bridge: its girder, a pier in the water, the dark under it
    H.box(x0 - .5, x0 + .1, -1.15, .12, P.z(w1), P.z(w0), W.CONC, C.conc, 'FBRLD'); H.quad([x0 + 6, WL - .5, P.z(w1)], [x0 + 6, WL - .5, P.z(w0)], [x0 + 6, 0, P.z(w0)], [x0 + 6, 0, P.z(w1)], W.PLAIN, [.012, .015, .016]); for (const w of [w0, w1]) H.box(x0 - .2, x0 + 6, WL - .5, -.6, P.z(w) - .5, P.z(w) + .5, W.CONC, mul(C.conc, .8), 'FBL'); H.box(x0, x0 + 6, WL - .6, -1, P.z((w0 + w1) / 2) - .55, P.z((w0 + w1) / 2) + .55, W.CONC, mul(C.conc, .85), 'FBL');
    for (let u = u0 + 8; u < u1; u += 24) { const z = P.z(u); H.rod([x0 + 3.4, 0, z], [x0 + 3.4, 8.4, z], .1, W.PLAIN, HC.zinc, 7, .06); H.rod([x0 + 3.4, 8.4, z], [x0 + 6.2, 8.7, z], .05, W.PLAIN, HC.zinc, 5); } });
}
// up the deck and over the water
const PLANK = u => Y(u) + .02;
function deck(P) {
  const a = 88, b = 118, { K, H } = P, r = P.r, w = 3.62; strip(P, a, b); P.floor(a, DECK[0] + .4, u => -HW(u), u => HW(u), u => Y(u) + .012, G.GRAIN, C.red, 1); span(P, -26, -96, bridgeAt(P)); mast(P, bridgeAt(P), LOW); for (const x of [-60, -78]) H.rod([FOOT - F2, land(x, FOOT) - .4, P.z(88 + X2 - x)], [FOOT - F2, bow(x) - .3, P.z(88 + X2 - x)], .3, W.CONC, C.conc, 10, .36);
  for (let u = DECK[0]; u < DECK[1] - .05; u += .3) { const v = u + .28, c = mul(C.deck, .82 + r() * .34); K.quad([-w, PLANK(u), P.z(u)], [w, PLANK(u), P.z(u)], [w, PLANK(v), P.z(v)], [-w, PLANK(v), P.z(v)], G.PLANK, c, [0, u, 6, u, 6, v, 0, v]); }
  for (const s of [-1, 1]) { H.quad([s * w, PLANK(DECK[0]) - .3, P.z(s > 0 ? DECK[0] : DECK[1])], [s * w, PLANK(s > 0 ? DECK[1] : DECK[0]) - .3, P.z(s > 0 ? DECK[1] : DECK[0])], [s * w, PLANK(s > 0 ? DECK[1] : DECK[0]), P.z(s > 0 ? DECK[1] : DECK[0])], [s * w, PLANK(s > 0 ? DECK[0] : DECK[1]), P.z(s > 0 ? DECK[0] : DECK[1])], W.WOOD, mul(C.brown, .9)); fence(P, DECK[0] + .4, DECK[1] - .2, () => s * (w - .1), PLANK); P.hard(s * (w + .05), 94.5, .1, 6.4, LOW, HIGH + 1, 'fence'); for (const u of [93, 96.6, 100.4]) H.rod([s * 3.1, LOW - .8, P.z(u)], [s * 3.1, PLANK(u) - .1, P.z(u)], .14, W.WOOD, C.brown, 7); }
  H.box(-w, w, HIGH - .32, HIGH + .02, P.z(DECK[1]) - .06, P.z(DECK[1]) + .04, W.WOOD, C.brown, 'FBD');
  // the stream: it comes from the east under the street and goes on west under the big road
  MAP.build(P, 86, LEN, Q => { B.water(Q, 6, ROAD[0] + 7, f => south(f) - 1.1, f => north(f) + 1.1, WL, { cells: 7, step: 3, rough: () => .16, foam: (x, f) => .5 * Math.max(0, noise(x * .5, f * .3) - .62) }); });
  // its banks: stones at the edge, reeds, willows; a flat stone or two for the bold in the gap
  const E = (s, x) => 88 + X2 - (s > 0 ? south(F2 + x) : north(F2 + x)); for (let x = -58; x < 23; x += 1.5) for (const s of [-1, 1]) if (r() < .7) B.boulder(P, x + r(), E(s, x) + s * (.1 + r() * .5), WL + .02, .22 + r() * .34, { n: 6, tone: .85 }); for (const [x, u] of [[-1.6, 105.4], [1.2, 108.2], [-.8, 110.6]]) B.flat(P, x, u, .75, .6, WL - .5, WL + .12, { n: 8, wet: WL + .3 });
  bankReeds(P, E, -58, 23, P.mob ? 260 : 520); for (const [x, s, h, k] of [[-13, -1, 9, 4.6], [-27, 1, 8.4, 4.4], [12.5, 1, 9.4, 4.8], [15.5, -1, 8, 4], [-46, -1, 9, 4.6]]) GR.willow(P, x, LOW, E(s, x) + s * 2.6, h, k, x < -20 ? [1.02, .98, .46] : B.TINT.willow, { boughs: 10, low: (X0, u) => Math.abs(X0) < 4.8 ? Y(clamp(u, 88, 124)) + 3.4 : WL + .7 });
  B.birds(P, false, [[-9, WL, 106], [-10.6, WL, 107.4], [-8, WL, 109], [8.4, WL, 107]], { near: 34 }); B.birds(P, true, [[-17, WL - .1, 104.4, 1.2, -1]], { near: 40 });
}
const bridgeAt = P => (x, y, s) => [FOOT - F2 + s, y, P.z(88 + X2 - x)];
const bankReeds = (P, E, x0, x1, n) => reeds(P, x0, x1, (x, r) => { const s = r() < .5 ? -1 : 1, u = E(s, x) + s * r() * r() * 3.4; return Math.abs(x) < 4.6 ? [0, 0, 0] : [x, u, 1.5]; }, 0) || GR.herbs(P, F => { const r = P.r; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), s = r() < .5 ? -1 : 1, u = E(s, x) + s * (r() * r() * 4.2 - .4); if (Math.abs(x) < 4.7) continue; const v = .5 + r() * .4, g = r() < .35, y = land(X2 - (u - 88), F2 + x); F.tuft(x, Math.max(WL - .1, y) - .08, P.z(u), .8 + r() * .6, 1 + r() * .95, r() < .45 ? 6 : Math.floor(r() * 4), g ? [.9 * v, .78 * v, .48 * v] : [v * .55, v * .92, v * .36], r() * 3.14, (r() - .5) * .25); } }, 100);
// the far bank, up to the street: the lawn gives way to brick, the first houses stand on both sides
function far(P) {
  const a = 118, b = LEN + .05, r = P.r; strip(P, a, 166); path(P, 113.6, 157); fence(P, 119, 158, u => -HW(u) - .55); fence(P, 119, 158, u => HW(u) + .7);
  brick(P, 157, b, 4.4); P.floor(TOP - 2, b, -72, -4.4, -.005, G.GRASS, C.grass, 9); P.floor(TOP - 2, b, 4.4, ROAD[0] - F2, -.005, G.GRASS, C.grass, 9);
  reeds(P, a, 158, (u, r) => { const s = r() < .5 ? -1 : 1, x = s * (HW(u) + 1.1 + r() * 4), [mx, mf] = [X2 - (u - 88), F2 + x]; return [x, lie(x, u, mx, mf), .5]; }, 190, { plume: .12, gold: .2 }); for (const [x, u, s] of [[-9.5, 130, 1], [-12, 141, .9], [9.6, 136, 1.05], [13, 126, .9], [-10, 152, 1], [10.6, 149, 1], [-24, 136, 1.1], [-33, 147, 1], [19, 144, 1]]) GR.tree(P, x, u, land(X2 - (u - 88), F2 + x) - .05, { s, type: u % 3 || P.mob ? 0 : 3 }); for (const s of [-1, 1]) for (const u of [163, 171, 179]) young(P, s * 6.4, u, 0, .85);
  for (const [x, u, s] of [[-5.6, 160.6, -1], [5.6, 167, 1], [-5.6, 175, -1]]) seat(P, x, u, 0, s); for (const u of [124, 146, 168]) lamp(P, HW(u) + 1.5, u, own(u) - .05, 1); HM.mark(P, S, 'bike', -1.1, 122, 1.05, 2.1, Y); HM.mark(P, S, 'feet', 2.45, 122, .9, 1.8, Y);
  studs(P, 120, 156, (u, r) => { const s = r() < .5 ? -1 : 1, x = s * (HW(u) + 1.2 + r() * 2.6); return [x, lie(x, u, X2 - (u - 88), F2 + x) - .06]; }, 30, .26);
}
// red brick with bands of dark grey, as the ways between the offices are laid (js/rooms/offices.js goes on with it)
export function brick(P, a, b, w, y = () => 0) { P.floor(a, b, -w, w, u => y(u) + .012, G.WEAVE, C.brick, 3); for (let u = Math.ceil((a + P.room.d0) / 6) * 6 - P.room.d0; u < b - .5; u += 6) P.floor(u, u + .5, -w, w, v => y(v) + .02, G.GRAIN, C.band, 2); for (const s of [-1, 1]) P.floor(a, b, s > 0 ? w - .35 : -w, s > 0 ? w : -w + .35, v => y(v) + .022, G.GRAIN, C.band, 3); }
export const pieces = [[0, 10, mouth], [10, 46, slope], [46, 88, bend], [88, 118, deck], [118, LEN, far]].map(([a, b, f]) => [a, b, B.finish(f)]);
export const mood = () => null;
export const roof = u => Math.abs(u - FOOT) < 1.9 ? bow(X(u)) - .36 - Y(u) : undefined;
export const wet = u => u > WET[0] && u < WET[1] + 2 ? 1 : 0;
export const rails = [{ u: 52, len: 32, x: -4.5, h: .42, name: '물가 돌의자', kind: 'stone' }];
export const folk = [
  { u: 20, x: 17, y: .05, v: 1.2 }, { u: 31, x: 18.4, y: .05, v: -1.2 }, { u: 44, x: 16.2, y: .05, v: 1.3 }, { u: 57, x: 17.6, y: .05, v: -1.1 },
  ...[0, 1, 2, 3].map(i => ({ u: FOOT - .6 + (i % 2) * 1.2, x: -4 - i * 5, y: bow(-4 - i * 5) + .02, lo: -24 + i, hi: 12 - i, low: 1 })), ...[[-28, 44], [-23, 50], [-20, 46], [-26, 56]].map(([X0, F0], i) => { const q = MAP.from(X0, F0, 0, 96); return { u: q[1], x: q[0], y: LOW + .05, at: i === 1 ? 's' : 'j', v: i % 2 ? 1.2 : -1.2, low: 1 }; }),
  ...[126, 137, 150].map((u, i) => ({ u, x: (i % 2 ? 1 : -1) * 6.2, y: 0, at: 's', yaw: i, low: 1 })).filter(q => q.u > 170), { u: 160.6, x: -5.6, y: .45, at: 's', yaw: 1.57, low: 1 }, { u: 165, x: 6.4, y: 0, v: 1.2 }, { u: 174, x: -6.6, y: 0, v: -1.2 }
];
const box = (K, x0, x1, y0, y1, z0, z1, c, l = W.PLAIN, f = 'FBRLT') => K.box(x0, x1, y0, y1, z0, z1, l, c, f);
export const things = {
  parkbench: { dim: [.95, .3, .46], n: 2, say: '벤치에 걸림', why: ['벤치에 걸림', '등받이 없는 벤치는 뛰어넘을 수 있어요.'], en: ['Caught on a bench', 'Caught on a bench', 'A bench without a back can be jumped.'], make(K, r) { for (let i = 0; i < 4; i++) box(K, -.86, .86, .4, .455, -.24 + i * .125, -.13 + i * .125, mul(hex('#8a4f38'), .88 + r() * .26), W.WOOD, 'FBRLTD'); for (const s of [-1, 1]) box(K, s * .9 - .06, s * .9 + .06, 0, .47, -.28, .28, C.kerb, W.STONE); } }
};
export const en = { '물가 돌의자': 'Stone seat by the water' };
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)], LN = [-2.2, 0, 2.2], put = (u, open, list) => { for (const i of [0, 1, 2]) if (i !== open) { const k = any(list); out.push(k === 'walk' ? [u + 1.2, 'walk', LN[i], { to: r() < .5 ? 1 : -1, who: 'park', jog: r() < .5 ? 1 : 0 }] : [u + (r() - .5) * 1.4, k, LN[i] + (r() - .5) * .2, { turn: (r() - .5) * .3 }]); } out.push([u, 'cups', LN[open], { n: 4 }]); };
  put(32, any([0, 1, 2]), ['walk', 'parkbench', 'river']); out.push([62, 'cups', any([-1.6, 1.6]), { n: 6, gap: 2.8 }], [93, 'cups', 0, { n: 3 }]); for (let i = 0; i < 4; i++) { const t = i / 3; out.push([103.4 + t * 8, 'cups', 0, { n: 1, y: 1.6 + 2.8 * t * (1 - t) - .5 * t }]); }
  put(132, any([0, 1, 2]), ['river', 'drift']); put(156, any([0, 2]), ['walk', 'parkbench', 'river']); out.push([172, 'cups', any(LN), { n: 4 }]); return out;
}
