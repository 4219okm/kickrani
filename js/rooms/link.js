/* 판교역 연결통로: the bright passage below the street from the department store to the station. Down a clean flight of steps under a glass roof, into a wide hall: walls of large pale
   panels with thin dark joints over a band of speckled granite, a polished floor of light granite in which the lamps stand upside down, a yellow line for those who feel their way, a white
   ceiling in panels with round lamps let in and a seam of light along both its edges, fat round columns with a steel foot; blue and white boards, screens behind glass, a lift. The way
   swings to the right and back to the left between the columns, then up the other steps to the square before the brick street. */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import * as H from './homes.js';
import { tower } from './glass.js';
import { standers } from './people.js';
import { granite } from './alley.js';
import { C, BLUE, PICS, SCREENS, GAP, board, glassy, round, span, tones, parts } from './station.js';
import { Space, LIT, TUBE, GLOSS, clamp, lerp, smooth, say, sheet, arrow } from './deep.js';
const { G, W, HC, hex, mul } = KIT, R = ROOMS.find(r => r.id === 'link'), len = R.d1 - R.d0, base = u => lineAt(R, u)[1], P0 = W.PLAIN;
const Y0 = -3.4, HA = 3, TOP = Y0 + HA, X = 4.3, WX = 7.2, CO = 4.02, SOF = TOP - .3;   // the hall's floor, its height, its ceiling from the street; half the steps' width, half the hall's; to there the middle of the ceiling goes, the sides lie lower
const DOWN = [15, 26], UP = [104, 116], IN = 24.5, OUT = 105.4, A = 29.2, B = 101.2;   // the steps, where the ceiling begins and ends, where the hall is wide
const CX = 4.72, CR = .56, STEP = 8, COLS = Array.from({ length: 9 }, (_, i) => 33.2 + i * STEP);   // the columns
const EDGE = 4;   // m: so far from the pit the street is laid in the walls' material: the ground's is drawn a little nearer than it lies (js/promenade.js) and showed through the walls as a dark line

/* ---------- the pictures: 1024 x 1024 ---------- */
const art = [
  // [name, x, y, w, h, draw]
  ['title', 0, 0, 560, 90, (g, w, h) => { sheet(g, w, h, BLUE); round(g, '#ffffff', 14, 14, 62, 62, 8); arrow(g, 45, 45, 44, Math.PI, BLUE); say(g, '판교역 연결통로', 322, h / 2, 54, '#ffffff', { w: 700 }); }],
  ['ahead', 0, 92, 700, 84, board([[0, 46, 52], ['판교역', 150, 50], ['신분당선', 352, 36], ['경강선', 520, 36], ['', 640, 20]])],
  ['back', 0, 178, 470, 84, board([[0, 46, 52], ['나가는 곳', 184, 44], ['상가 거리', 366, 38]])],
  ['lift', 472, 178, 250, 84, (g, w, h) => { sheet(g, w, h, BLUE); say(g, '승강기', 92, h / 2, 44, '#ffffff', { w: 700 }); arrow(g, 186, h / 2 - 1, 44, 0, '#ffffff'); arrow(g, 220, h / 2 + 1, 44, Math.PI, '#ffffff'); }],
  ['liftR', 724, 178, 300, 84, board([['승강기', 110, 44], [Math.PI / 2, 232, 52]])],
  // on the wall: a blue band, and over it a long white field with round ends in a blue frame, with the station's name; one way the store, the other the trains
  ['pill', 0, 264, 560, 150, PICS.pill],
  ['store', 562, 264, 460, 84, board([[-Math.PI / 2, 54, 46], ['백화점', 178, 44]])], ['trains', 562, 350, 460, 84, board([['타는 곳', 282, 44], [Math.PI / 2, 406, 46]])],
  ['storeL', 0, 418, 460, 84, board([['백화점', 282, 44], [Math.PI / 2, 406, 46]])], ['trainsL', 462, 436, 460, 66, (g, w, h) => { g.scale(1, h / 84); board([[-Math.PI / 2, 54, 46], ['타는 곳', 178, 44]])(g, w, 84); }],
  ...SCREENS.map((fn, i) => ['s' + i, i * 134, 504, 130, 220, glassy(fn)]),
  // the way through, as a plan
  ['map', 540, 504, 230, 220, (g, w, h) => { sheet(g, w, h, '#eef0ee'); g.lineCap = g.lineJoin = 'round'; for (const [c, l, p] of [['#c9cfd0', 30, [[24, 40], [120, 40], [120, 170], [206, 170]]], ['#ffffff', 20, [[24, 40], [120, 40], [120, 170], [206, 170]]], [BLUE, 5, [[30, 40], [120, 40], [120, 170], [198, 170]]]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } for (const [x, y, a, b, c] of [[20, 74, 66, 52, '#d9c9b4'], [150, 30, 58, 60, '#c6d5dc'], [150, 104, 60, 36, '#c9d8c4'], [26, 150, 62, 44, '#d8d3ca']]) round(g, c, x, y, a, b, 6); g.fillStyle = '#c4452f'; g.beginPath(); g.arc(120, 96, 8, 0, 7); g.fill(); }],
  ['bars', 772, 504, 64, 64, PICS.bars], ['dots', 838, 504, 64, 64, PICS.dots],
  ['call', 904, 504, 40, 80, (g, w, h) => { sheet(g, w, h, '#23272b'); for (const [y, a] of [[24, 0], [56, Math.PI]]) { g.fillStyle = '#e8ecec'; g.beginPath(); g.arc(20, y, 12, 0, 7); g.fill(); arrow(g, 20, y, 15, a, '#23272b'); } }]
];

/* ---------- light: the round lamps in the ceiling, the seams of light along it, the day down both flights of steps ---------- */
const S = new Space({ id: 'link', art: { size: 1024, list: art }, ground: base, head: .5, reach: 9, rows: [[-CO, .05, 6, 1, 0], [CO, .05, 6, 1, 0], [0, .1, 3.2, .3, A + 1.6]], rowH: HA, rowK: 3.6, rowCol: [1, .97, .9], dayCol: [2.5, 2.5, 2.45], shiny: u => u > DOWN[1] - 1 && u < UP[0] + .5,
  amb(x, yr, u, nx, ny, nz, o) { if (u < IN - .02 || u > OUT + .02) { o[0] = .03; o[1] = .03; o[2] = .032; return; } const side = clamp((Math.abs(x) - 4.4) / 2.6, 0, 1), k = (ny < -.5 ? .3 : ny > .5 ? .2 : .22) * (Math.abs(ny) < .7 ? 1 - .34 * Math.exp(-yr * 2.4) : 1) * (1 - .22 * side); o[0] = k * 1.02; o[1] = k; o[2] = k * .95; },
  day(x, yr, u, nx, ny, nz) { if (u < IN) return (ny > .5 ? .62 : nz > .5 ? .5 : .4) * (1 - .4 * smooth((u - 14) / 11)); if (u > OUT) return (ny > .5 ? .75 : nz > .5 ? .42 : .5) * (.6 + .4 * smooth((u - OUT) / 9)); const f = ny > .5 ? .5 : ny < -.5 ? .1 : nz > .5 ? .3 : .22; return f * Math.exp(-(u - IN) / 4) + (ny > .5 ? .7 : ny < -.5 ? .16 : nz < -.5 ? .5 : .34) * Math.exp(-(OUT - u) / 6); } });
for (let u = A; u < B - .5; u += 6) for (const s of [-1, 1]) S.lamp([s * (CO - .12), TOP - .14, u], [s * (CO - .12), TOP - .14, Math.min(B, u + 6)], [.34, .33, .31], 7, .8);
for (const [a, b] of [[IN + .6, A], [B, OUT - .3]]) for (const x of [-1.6, 1.6]) S.lamp([x, TOP - .08, a], [x, TOP - .08, b], [.36, .35, .325], 8, .2);
for (let u = A; u < B - .5; u += 6.4) S.lamp([0, TOP - .08, u], [0, TOP - .08, Math.min(B, u + 6.4)], [.34, .33, .305], 8, .1);
const SIDE = COLS.slice(0, -1).map(u => u + STEP / 2); for (const u of SIDE) for (const s of [-1, 1]) S.lamp([s * 6.2, SOF - .06, u], null, [2.2, 2.1, 1.9], 5.4, .02);   // one over the side ways in each bay: a pool on floor and wall
S.lamp([0, 3.3, 13], [0, 3.3, 25], [1.2, 1.15, 1.05], 10, .3); S.lamp([0, 3.2, 107], [0, 3.2, 119], [1.2, 1.15, 1.05], 11, .3);   // under the glass over the steps

/* ---------- parts: most of them the station's (station.js) ---------- */
const { tiles, line, dots, face, wall, across, panels, lampRound, column, hung, flat, screen, bench, steps, sides, canopy } = parts({ S, base, Y0, X, WX, SOF, TOP, CR });
// the floor: a darker slab where the columns stand
const floor = (d, a, b, x1) => x1 > 5 ? tiles(d, a, b, [-x1, -5.9, -5.3, -4.15, -2.8, -1.4, 0, 1.4, 2.8, 4.15, 5.3, 5.9, x1], j => j === 2 || j === 9) : tiles(d, a, b, span(-x1, x1, 7));
// over the hall: the middle in five panels, the lower sides, the seam of light between them
function over(d, a, b) { const K = d.S, z = u => K.dc - u; panels(d, a, b, -CO, CO, TOP, 5); for (const s of [-1, 1]) { const [x0, x1] = s > 0 ? [CO, WX] : [-WX, -CO]; panels(d, a, b, x0, x1, SOF, 2); const n = Math.round((b - a) / 2.6); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); face(K, s, s * CO, p, q, SOF, TOP - .13, P0, C.white); face(K, s, s * (CO + .1), p, q, TOP - .13, TOP, P0, C.white); { const xa = Math.min(s * (CO - .012), s * (CO + .11)), xb = Math.max(s * (CO - .012), s * (CO + .11)); K.quad([xa, TOP + .012, z(p)], [xa, TOP + .012, z(q)], [xb, TOP + .012, z(q)], [xb, TOP + .012, z(p)], LIT, C.white); } face(K, s, s * (CO + .03), p, q, TOP - .125, TOP - .06, TUBE, [.3, .285, .25]); } }
  for (let u = A + .8 + 1.6; u < B - .6; u += 3.2) if (u >= a && u < b) for (const x of [-1.61, 1.61]) lampRound(d, x, TOP, u); for (const u of SIDE) if (u >= a && u < b) for (const s of [-1, 1]) for (const e of [-1.6, 1.6]) lampRound(d, s * 6.2, SOF, u + e, .1); }
// narrow, before and behind it
function neck(d, a, b) { panels(d, a, b, -X, X, TOP, 5); for (const x of [-1.72, 1.72]) for (let u = a + .8; u < b; u += 1.6) lampRound(d, x, TOP, u, .1); for (const s of [-1, 1]) wall(d, s, s * X, a, b, HA); }
// the lift: a frame of steel in the wall, two leaves with a pane each, the light of the car behind them; the board over it, the post to call it
function lift(d, s, u) { const { S: K, N } = d, z = K.dc - u, x = s * (WX - .14), box = (x0, x1, y0, y1, a, b, L, c, f) => K.box(Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), Y0 + y0, Y0 + y1, z + a, z + b, L, c, f), In = s > 0 ? 'L' : 'R';
  box(WX - .3, WX, 0, 2.62, -1.5, -.96, GLOSS, C.steel, In + 'FBT'); box(WX - .3, WX, 0, 2.62, .96, 1.5, GLOSS, C.steel, In + 'FBT'); box(WX - .3, WX, 2.14, 2.62, -.96, .96, GLOSS, C.steel, In + 'D'); box(WX - .06, WX, .01, 2.14, -.96, .96, P0, C.blk, In);
  for (const e of [-1, 1]) { const a = e < 0 ? -.94 : .012, b = e < 0 ? -.012 : .94; for (const [p, q, y0, y1] of [[a, b, .02, .5], [a, b, 1.96, 2.12], [a, a + .2, .5, 1.96], [b - .2, b, .5, 1.96]]) box(WX - .17, WX - .15, y0, y1, p, q, GLOSS, mul(C.steel, .92), In); face(K, s, s * (WX - .155), u - b + .2, u - a - .2, Y0 + .5, Y0 + 1.96, LIT, hex('#dfe6e2')); }
  flat(d, s, u - .72, u + .72, 2.2, 2.56, 'lift', LIT, [1.1, 1.1, 1.1], WX - .31); { const X0 = s * (WX - .62), q = z + 1.7; N.box(X0 - .07, X0 + .07, Y0, Y0 + 1.1, q - .05, q + .05, P0, C.steel, 'FBRLT'); K.wallPic(s, X0 - s * .075, u - 1.7 - .045, u - 1.7 + .045, Y0 + .85, Y0 + 1.06, S.pic('call'), [1, 1, 1], LIT); }
  d.F.wet = .1; for (let i = 0; i < 4; i++) d.F.floorPic(Math.min(s * 6.05, s * 6.55), Math.max(s * 6.05, s * 6.55), u - 1 + i * .5, u - .5 + i * .5, v => base(v) + .013, S.pic('dots')); }

/* ---------- the pieces ---------- */
function way(P, d) {
  const { K, H: B, D, L, r } = P, { S: k } = d, z = u => P.z(u), FAR = 105, slab = hex('#a59e94');
  // the street that crosses, a pavement, the steps in it; the town's own ground is not there
  P.floor(-.05, 9, -FAR, FAR, .008, G.ASPH, C.asph, 5); for (const x of [-FAR, 5.2]) for (const u of [4.3, 4.62]) P.floor(u, u + .14, x, x + FAR - 5.2, .02, G.GRAIN, hex('#e0b52a')); for (let x = -3.6; x < 3.6; x += .9) P.floor(5.4, 8.6, x, x + .45, .018, G.GRAIN, C.line); for (const s of [-1, 1]) { const a = s > 0 ? 4.4 : -FAR, b = s > 0 ? FAR : -4.4; P.floor(9, 9.25, a, b, .15, G.GRAIN, C.kerb); K.box(Math.min(a, b), Math.max(a, b), 0, .15, z(9.1) - .1, z(9), G.GRAIN, C.kerb, 'F'); P.floor(9.25, 46, s > 0 ? X + EDGE : -FAR, s > 0 ? FAR : -X - EDGE, .15, G.SLAB, slab, 9); B.box(Math.min(s * (X + .2), s * (X + EDGE)), Math.max(s * (X + .2), s * (X + EDGE)), 0, .15, z(46), z(9.25), W.CONC, slab, 'T'); B.box(Math.min(s * 4.4, s * (X + .2)), Math.max(s * 4.4, s * (X + .2)), 0, .15, z(12.7), z(9.25), W.CONC, slab, s > 0 ? 'LT' : 'RT'); }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) granite(P)([[-4.4 + i * 4.4, 9 + j * 3], [i * 4.4, 9 + j * 3], [i * 4.4, 12 + j * 3.02], [-4.4 + i * 4.4, 12 + j * 3.02]], .026); dots(d, -X + .1, X - .1, 13.7, .04); P.floor(IN + EDGE, 46, -X - .3, X + .3, .15, G.SLAB, slab, 9); B.box(-X - .3, X + .3, 0, .15, z(IN + EDGE), z(IN + .1), W.CONC, slab, 'T');
  steps(d, DOWN); sides(d, P, 12.6, IN + .1); canopy(P, d, 12.2, IN + 1.2, 3.75, 'title'); floor(d, DOWN[1], A, X); dots(d, -X + .1, X - .1, DOWN[1] + .5); line(d, 2.55, DOWN[1] + .8, A);
  // the wall over the way in, up to the roof's glass
  { const zl = k.dc - IN; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x0 = lerp(-X, X, i / 6) + GAP, x1 = lerp(-X, X, (i + 1) / 6) - GAP, y0 = lerp(TOP, 3.72, j / 3) + GAP, y1 = lerp(TOP, 3.72, (j + 1) / 3) - GAP; k.quad([x0, y0, zl], [x1, y0, zl], [x1, y1, zl], [x0, y1, zl], GLOSS, mul(C.panel, tones(i, j))); } k.quad([-X, TOP, zl - .012], [X, TOP, zl - .012], [X, 3.74, zl - .012], [-X, 3.74, zl - .012], P0, C.joint);
    k.signPic(-2.9, 2.9, TOP + .16, TOP + .86, IN - .12, S.pic('ahead'), [1.1, 1.1, 1.1], LIT); k.box(-2.95, 2.95, TOP + .11, TOP + .91, zl + .01, zl + .1, P0, C.blue, 'FRLTD'); }
  neck(d, IN, A);
  // over it stands a house; trees, bikes, a hedge about the way in
  tower(P, -30, 27, 31, 62, 30, 'code', { rich: !P.mob, door: 0 }); tower(P, -92, -38, 24, 56, 42, 'sky', { door: 1 }); tower(P, 36, 92, 22, 58, 36, 'band', { door: -1 }); for (const [x, u] of [[-8.6, 13], [8.8, 12.6], [-16, 13.4], [17, 13], [-26, 14], [28, 14.4], [-38, 13.6], [40, 13]]) H.tree(P, x, u, 1, Math.floor(r() * 3), .15, { sc: .8 + r() * .25 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) L.dome(s * (5.5 + i * .1), .5, z(15 + i * 1.6), .6, .5, .85, 16, 1, .3, r, { seg: 6, ring: 3, tint: [.95, 1.05, .85] }); for (let i = 0; i < 5; i++) { const x = 11 + i * .7; D.rod([x, .15, z(16)], [x, .95, z(16)], .03, P0, HC.steel, 5); D.rod([x, .95, z(16)], [x, .95, z(16.8)], .03, P0, HC.steel, 5); D.rod([x, .95, z(16.8)], [x, .15, z(16.8)], .03, P0, HC.steel, 5); }
}
// a stretch of the hall
function hall(P, d, a, b) {
  floor(d, a, b, WX); over(d, a, b); line(d, 2.55, a, b); for (const s of [-1, 1]) wall(d, s, s * WX, a, b, SOF - Y0); for (const u of COLS) if (u >= a && u < b) for (const s of [-1, 1]) column(d, s * CX, u);
  const on = u => u >= a && u < b; [[37.2, 1, 's0'], [37.2, -1, 's2'], [38.7, -1, 'map'], [53.2, -1, 's1'], [61.2, 1, 's3'], [62.6, 1, 's0'], [69.2, -1, 's3'], [85.2, 1, 's1'], [77.2, -1, 's0'], [93.2, 1, 's2']].forEach(([u, s, n]) => { if (on(u)) screen(d, s, u, n, n === 'map' ? 1.5 : 1.12); }); for (const [u, s] of [[46.4, 1], [57.2, -1], [85.4, -1], [93.2, -1]]) if (on(u)) bench(d, s, u);
  // the station's name on the wall. Who looks at the left wall has the trains at the right hand, at the right wall at the left
  for (const [u, s] of [[45.2, -1], [53.2, 1], [87.2, -1]]) if (on(u)) { for (const [e, n] of [[-1, 'store'], [1, 'trains']]) flat(d, s, u + e * 2.075 - 1.025, u + e * 2.075 + 1.025, 1.5, 1.92, n + (s > 0 ? 'L' : ''), 0, [1, 1, 1], WX - .03); flat(d, s, u - 1.2, u + 1.2, 1.39, 2.03, 'pill', 0, [1, 1, 1], WX - .06); }
  if (on(36)) hung(d, 'ahead', 36, -2.6, 1.0); if (on(66)) { hung(d, 'ahead', 66, -3.2, .4); hung(d, 'liftR', 66, 1, 2.6); } if (on(75)) lift(d, 1, 74.6); if (on(92)) hung(d, 'back', 92, -1.3, 1.3, .46);
}
// up again, the brick street in the opening
function out(P, d) {
  const { K, H: B, D, L, r } = P, { S: k } = d, z = u => P.z(u), FAR = 105; floor(d, B0, UP[0] + .1, X); neck(d, B0, OUT); line(d, 2.55, B0, UP[0] - .9); dots(d, -X + .1, X - .1, UP[0] - .6);
  // what the floor's mirror shows of the steps: their faces, hanging down below it (nothing else of them is there, and the sky showed)
  k.mir = 0; for (let i = 0; i < 6; i++) { const zz = z(UP[0] + .12 + i * .02), y1 = Y0 - .01 - i * .56, y0 = y1 - .56; for (let j = 0; j < 2; j++) k.quad([-X - .4, y0 + j * .28, zz], [X + .4, y0 + j * .28, zz], [X + .4, y0 + j * .28 + .28, zz], [-X - .4, y0 + j * .28 + .28, zz], W.STONE, mul(C.step, j ? .95 : .7)); } k.mir = 1;
  steps(d, UP); sides(d, P, OUT, UP[1] + 1.4); canopy(P, d, 112.6, 119.6, 3.6);
  // the square before the brick street: its granite, trees and stone beds at the sides
  const lay = granite(P), c = hex('#b9b5ad'), q = (x0, x1, u0, u1) => { const n = Math.ceil((x1 - x0) / 6), m = Math.ceil((u1 - u0) / 6); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = lerp(x0, x1, i / n), s = lerp(x0, x1, (i + 1) / n), a = lerp(u0, u1, j / m), b = lerp(u0, u1, (j + 1) / m); lay([[p, a], [s, a], [s, b], [p, b]], .012); } };
  for (const s of [-1, 1]) { q(s > 0 ? X + EDGE : -70, s > 0 ? 70 : -X - EDGE, OUT - 6, UP[1] + 1.5); B.box(Math.min(s * (X + .2), s * (X + EDGE)), Math.max(s * (X + .2), s * (X + EDGE)), 0, .012, z(UP[1] + 1.5), z(OUT - 6), W.CONC, c, 'T'); } q(-70, 70, UP[1] + 1.5, len); q(-X, X, UP[1], UP[1] + 1.5); dots(d, -X + .1, X - .1, UP[1] + .7, .03);
  tower(P, -66, -18, 96, 128, 26, 'band', { door: 1 }); tower(P, 18, 64, 98, 129, 34, 'sky', { rich: !P.mob, door: -1 }); for (const [x, u] of [[-8.6, 110], [-9.4, 121], [9.2, 113], [9.8, 124.4], [-13, 129], [14, 130]]) H.tree(P, x, u, 1, Math.floor(r() * 3), .02, { sc: .8 + r() * .3 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) L.dome(s * 5.6, .4, z(106 + i * 1.5), .65, .55, .85, 14, 1, .3, r, { seg: 6, ring: 3, tint: [.95, 1.05, .85] });
  for (const [x, u] of [[-6.7, 124], [-6.7, 126.6], [6.9, 121.4]]) { B.box(x - .5, x + .5, .02, .5, z(u) - .9, z(u) + .9, W.STONE, C.gran, 'FBRLT'); L.dome(x, .74, z(u), .46, .4, .82, 26, 1, .22, r, { seg: 7, ring: 3, tint: [1.05, 1.15, .75] }); P.hard(x, u, .5, .9, 0, .9, 'furn'); }
}
const B0 = B, some = (P, list) => standers(P, list.filter((q, i) => !P.mob || i % 3 !== 2).map(([x, u, a, k]) => [x, Y0, u, a, k]), 2.2);
export const pieces = [[0, A, way], [A, 65.2, (P, d) => { hall(P, d, A, 65.2); across(d, -WX, -X, A, SOF - Y0, -1); across(d, X, WX, A, SOF - Y0, -1); some(P, [[-6.2, 38.4, 1.4, 0], [6.3, 47.2, -1.5, 1], [6.1, 60.8, -1.3, 4]]); }],
  [65.2, B, (P, d) => { hall(P, d, 65.2, B); across(d, -WX, -X, B, SOF - Y0, 1); across(d, X, WX, B, SOF - Y0, 1); some(P, [[5.9, 73.8, 1.5, 3], [6.1, 75.4, 1.7, 0], [-6.2, 77.6, -1.5, 2], [6.2, 92.6, 1.2, 1]]); }], [B, len, out]].map(([a, b, f]) => [a, b, P => S.dig(P, d => f(P, d))]);

/* ---------- light, ceilings ---------- */
export const roof = u => u > IN && u < OUT ? TOP - base(u) - .1 : undefined;
export const mood = u => u > IN - 1 && u < OUT + 3 ? { k: 1, abs: 1, expo: 1.2, env: .3, hemi: 1.5, tint: 0xfdf8ee, lamp: { gap: 3.2, y: 2.8, k: 4, far: 11, col: 0xfff0d8 }, ...(u > 84 ? { out: OUT + 3 - u, reach: lerp(130, 480, clamp((u - 84) / 18, 0, 1) ** 2) } : { fog: 0xb9b5ab, near: 60, far: 260 }) } : null;
export const en = {};

/* ---------- what is in the way ---------- */
export const things = {
  // a stand with the plan of the passage
  totem: { dim: [.42, .22, 1.62], n: 1, say: '안내판에 부딪힘', why: ['안내판 충돌', '세워 둔 안내판은 높아요. 옆으로 돌아가세요.'], en: ['Hit an information stand', 'Hit an information stand', 'The stand is too high to jump: go round.'], make(K) {
    K.box(-.4, .4, 0, .05, -.22, .22, P0, C.steelD, 'FBRLT'); for (const x of [-.32, .32]) K.box(x - .025, x + .025, .05, 1.6, -.025, .025, P0, C.steel, 'FBRLT'); K.box(-.38, .38, .5, 1.56, -.035, .035, P0, C.blue, 'FBRLT'); K.box(-.34, .34, .54, 1.34, .036, .04, P0, C.white, 'F'); for (const [x0, x1, y0, y1, c] of [[-.28, -.05, 1.0, 1.26, '#d9c9b4'], [.06, .28, 1.02, 1.28, '#c6d5dc'], [-.28, -.06, .62, .84, '#c9d8c4'], [.05, .28, .6, .86, '#d8d3ca'], [-.3, .3, .9, .95, '#1c4f9c'], [-.02, .02, .58, 1.3, '#1c4f9c'], [-.26, .1, 1.4, 1.48, '#f1efe9']]) K.box(x0, x1, y0, y1, .041, .044, P0, hex(c), 'F'); } }
};
export function rows(r, lap) {
  const out = [], any = a => a[Math.floor(r() * a.length)];
  // down the steps, in the first bend and up again stand cups only: what lies there is not seen in time (js/roomsight.js). First one thing at the left, then a row of low
  // things with a wide lane beside it, or to be jumped
  out.push([20.6, 'cups', 0, { n: 5, gap: 2.6, y: 1.5 }], [46, 'cups', 1.3, { n: 7, gap: 2.8 }]);
  out.push([74, any(['sweeper', 'totem', 'case']), -2.7], [74, 'cups', lap ? 1.4 : .6, { n: 5, gap: 2.8 }]);
  for (const x of [2.85, 1.55, .25]) out.push([92, x > 1 && x < 2 ? 'case' : 'wetsign', x]); out.push([92, 'cups', -2.2, { n: 5, gap: 2.8 }]);
  out.push([110, 'cups', 0, { n: 4, gap: 2.6 }], [125, 'cups', 0, { n: 4, gap: 2.8 }]); return out;
}
export const folk = [
  { u: 11, x: -13, y: .15, lo: -34, hi: -5.4 }, { u: 11.4, x: 12, y: .15, lo: 5.4, hi: 34 }, { u: 128, x: 10, y: .02, lo: 5, hi: 30 }, { u: 129, x: -12, y: .02, lo: -30, hi: -5 },
  { u: 42, x: -5.95, y: Y0, v: 1.2 }, { u: 50, x: 5.95, y: Y0, v: -1.2 }, { u: 66, x: -5.95, y: Y0, v: -1.15 }, { u: 84, x: 5.95, y: Y0, v: 1.25 }, { u: 57.2, x: -6.75, y: Y0, at: 's', yaw: 1.5 }
];
