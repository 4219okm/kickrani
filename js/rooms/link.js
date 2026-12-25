/* 판교역 연결통로: the bright passage below the street from the department store to the station. Down a clean flight of steps under a glass roof, into a wide hall: walls of large pale
   panels with thin dark joints over a band of speckled granite, a polished floor of light granite in which the lamps stand upside down, a yellow line for those who feel their way, a white
   ceiling in panels with round lamps let in and a seam of light along both its edges, fat round columns with a steel foot; blue and white boards, screens behind glass, a lift. The way
   swings to the right and back to the left between the columns, then up the other steps to the square before the brick street. */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { rng } from '../tex.js';
import * as H from './homes.js';
import { tower } from './glass.js';
import { standers } from './people.js';
import { granite } from './alley.js';
import { Space, LIT, TUBE, GLOSS, clamp, lerp, smooth, say, sheet, area, arrow } from './deep.js';
const { G, W, HC, hex, mul } = KIT, R = ROOMS.find(r => r.id === 'link'), len = R.d1 - R.d0, base = u => lineAt(R, u)[1], P0 = W.PLAIN;
const Y0 = -3.4, HA = 3, TOP = Y0 + HA, X = 4.3, WX = 7.2, CO = 4.02, SOF = TOP - .3;   // the hall's floor, its height, its ceiling from the street; half the steps' width, half the hall's; to there the middle of the ceiling goes, the sides lie lower
const DOWN = [15, 26], UP = [104, 116], IN = 24.5, OUT = 105.4, A = 29.2, B = 101.2;   // the steps, where the ceiling begins and ends, where the hall is wide
const CX = 4.72, CR = .56, STEP = 8, COLS = Array.from({ length: 9 }, (_, i) => 33.2 + i * STEP);   // the columns
const EDGE = 4;   // m: so far from the pit the street is laid in the walls' material: the ground's is drawn a little nearer than it lies (js/promenade.js) and showed through the walls as a dark line
const C = {
  panel: hex('#d3d0c6'), panelD: hex('#c9c5ba'), joint: hex('#3c3a38'), gran: hex('#a7a29a'), granD: hex('#827e78'), skirt: hex('#1d1d1f'), floor: hex('#7f7d79'), floorB: hex('#767470'), floorD: hex('#565452'), ceil: hex('#dddcd7'), white: hex('#e6e5e0'), column: hex('#d9d6cd'),
  steel: hex('#b4b7b8'), steelD: hex('#5a5d60'), blk: hex('#17181a'), blue: hex('#1c4f9c'), step: hex('#a29d95'), nose: hex('#55534f'), glass: hex('#bcd3d8'), kerb: hex('#a5a29b'), asph: hex('#56565a'), line: hex('#d8d5cc') };

/* ---------- the pictures: 1024 x 1024 ---------- */
const BLUE = '#1c4f9c', wash = (g, w, h, a, b, t = 0) => { const q = g.createLinearGradient(0, 0, w * t, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h); };
const round = (g, c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
// a board over the way: blue with white letters; each part [what, where its middle is, size], 'up' and so on: an arrow
const board = parts => (g, w, h) => { sheet(g, w, h, BLUE); for (const [t, x, s, o] of parts) typeof t === 'number' ? arrow(g, x, h / 2, s, t, '#ffffff') : say(g, t, x, h / 2, s, '#ffffff', { w: 700, ...o }); };
// what a screen shows: nothing that says anything
const glassy = fn => (g, w, h) => { fn(g, w, h, rng(w + h)); g.fillStyle = 'rgba(255,255,255,.08)'; area(g, 'rgba(255,255,255,.09)', [[w * .15, 0], [w * .55, 0], [w * .1, h], [-w * .3, h]]); };
const SCREENS = [
  (g, w, h) => { wash(g, w, h, '#0f3f6e', '#7fc3cf'); for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(235,250,250,${.06 + i * .03})`; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, h * (.36 + i * .085) + Math.sin(x / (15 + i * 3) + i * 1.3) * (10 - i)); g.lineTo(w, h); g.fill(); } },
  (g, w, h) => { wash(g, w, h, '#f4efe6', '#d8e4e2'); [['#c9785a', .34, .3, 34], ['#e3b45c', .64, .44, 28], ['#5d8f8c', .4, .62, 40], ['#2f4f66', .72, .76, 24]].forEach(([c, x, y, r]) => { g.fillStyle = c; g.globalAlpha = .88; g.beginPath(); g.arc(w * x, h * y, r, 0, 7); g.fill(); }); g.globalAlpha = 1; },
  (g, w, h) => { wash(g, w, h, '#f7d9b8', '#9fc0d6'); [['#a9bfc6', .5], ['#7ea39a', .62], ['#567f70', .74], ['#365a50', .86]].forEach(([c, y], i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, h * y + Math.sin(x / (22 - i * 3) + i * 2) * (13 - i * 2)); g.lineTo(w, h); g.fill(); }); g.fillStyle = '#fff6e4'; g.beginPath(); g.arc(w * .68, h * .24, 13, 0, 7); g.fill(); },
  (g, w, h, r) => { wash(g, w, h, '#1b2540', '#4c5f8f'); g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${170 + r() * 80 | 0},${200 + r() * 50 | 0},240,${.25 + r() * .5})`; const x = (i + .5) * w / 26, y = h * (.2 + r() * .3); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h * (.12 + r() * .4)); g.stroke(); } }
];
const art = [
  // [name, x, y, w, h, draw]
  ['title', 0, 0, 560, 90, (g, w, h) => { sheet(g, w, h, BLUE); round(g, '#ffffff', 14, 14, 62, 62, 8); arrow(g, 45, 45, 44, Math.PI, BLUE); say(g, '판교역 연결통로', 322, h / 2, 54, '#ffffff', { w: 700 }); }],
  ['ahead', 0, 92, 700, 84, board([[0, 46, 52], ['판교역', 150, 50], ['신분당선', 352, 36], ['경강선', 520, 36], ['', 640, 20]])],
  ['back', 0, 178, 470, 84, board([[0, 46, 52], ['나가는 곳', 184, 44], ['상가 거리', 366, 38]])],
  ['lift', 472, 178, 250, 84, (g, w, h) => { sheet(g, w, h, BLUE); say(g, '승강기', 92, h / 2, 44, '#ffffff', { w: 700 }); arrow(g, 186, h / 2 - 1, 44, 0, '#ffffff'); arrow(g, 220, h / 2 + 1, 44, Math.PI, '#ffffff'); }],
  ['liftR', 724, 178, 300, 84, board([['승강기', 110, 44], [Math.PI / 2, 232, 52]])],
  // on the wall: a blue band, and over it a long white field with round ends in a blue frame, with the station's name; one way the store, the other the trains
  ['pill', 0, 264, 560, 150, (g, w, h) => { sheet(g, w, h, '#d3d0c6'); round(g, BLUE, 2, 2, w - 4, h - 4, h / 2 - 2); round(g, '#f3f3f0', 17, 17, w - 34, h - 34, h / 2 - 17); say(g, '판 교', w / 2, 60, 58, '#16181c', { w: 900 }); say(g, 'Pangyo', w / 2, 106, 27, '#3a3d44', { w: 700 }); }],
  ['store', 562, 264, 460, 84, board([[-Math.PI / 2, 54, 46], ['백화점', 178, 44]])], ['trains', 562, 350, 460, 84, board([['타는 곳', 282, 44], [Math.PI / 2, 406, 46]])],
  ['storeL', 0, 418, 460, 84, board([['백화점', 282, 44], [Math.PI / 2, 406, 46]])], ['trainsL', 462, 436, 460, 66, (g, w, h) => { g.scale(1, h / 84); board([[-Math.PI / 2, 54, 46], ['타는 곳', 178, 44]])(g, w, 84); }],
  ...SCREENS.map((fn, i) => ['s' + i, i * 134, 504, 130, 220, glassy(fn)]),
  // the way through, as a plan
  ['map', 540, 504, 230, 220, (g, w, h) => { sheet(g, w, h, '#eef0ee'); g.lineCap = g.lineJoin = 'round'; for (const [c, l, p] of [['#c9cfd0', 30, [[24, 40], [120, 40], [120, 170], [206, 170]]], ['#ffffff', 20, [[24, 40], [120, 40], [120, 170], [206, 170]]], [BLUE, 5, [[30, 40], [120, 40], [120, 170], [198, 170]]]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } for (const [x, y, a, b, c] of [[20, 74, 66, 52, '#d9c9b4'], [150, 30, 58, 60, '#c6d5dc'], [150, 104, 60, 36, '#c9d8c4'], [26, 150, 62, 44, '#d8d3ca']]) round(g, c, x, y, a, b, 6); g.fillStyle = '#c4452f'; g.beginPath(); g.arc(120, 96, 8, 0, 7); g.fill(); }],
  // the raised dots of the yellow line, one square of it: bars where one goes on, dots where one stops
  ['bars', 772, 504, 64, 64, (g, w, h) => { sheet(g, w, h, '#d9a62a'); for (let i = 0; i < 4; i++) { round(g, '#b98a1c', 7 + i * 15, 4, 9, h - 6, 4); round(g, '#eec04a', 6 + i * 15, 3, 8, h - 8, 4); } }],
  ['dots', 838, 504, 64, 64, (g, w, h) => { sheet(g, w, h, '#d9a62a'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = '#b98a1c'; g.beginPath(); g.arc(9 + i * 15.5, 10 + j * 15.5, 5, 0, 7); g.fill(); g.fillStyle = '#eec04a'; g.beginPath(); g.arc(8 + i * 15.5, 9 + j * 15.5, 4.4, 0, 7); g.fill(); } }],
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

/* ---------- parts ---------- */
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), GAP = .012;
const tones = (i, j) => .95 + ((i * 7 + j * 5 + i * j) % 5) * .02;
// polished granite in slabs; a darker one where the columns stand.
function floor(d, a, b, x1) { d.F.wet = .46; const xs = x1 > 5 ? [-x1, -5.9, -5.3, -4.15, -2.8, -1.4, 0, 1.4, 2.8, 4.15, 5.3, 5.9, x1] : span(-x1, x1, 7); d.F.run(a, b, xs.map(x => [x, 0]), G.GRAIN + GLOSS, (j, i) => mul(x1 > 5 && (j === 2 || j === 9) ? C.floorD : (j * 3 + i) % 4 ? C.floor : C.floorB, tones(j, i)), { step: 1.2, Y: base }); }
// the yellow line one feels with one's feet: bars along it, dots across where it stops
function line(d, x, a, b, name = 'bars', w = .3) { d.F.wet = .1; const n = Math.max(1, Math.round((b - a) / w / 3)), p = S.pic(name); for (let i = 0; i < n; i++) d.F.floorPic(x - w / 2, x + w / 2, lerp(a, b, i / n), lerp(a, b, (i + 1) / n), u => base(u) + .012, p); }
function dots(d, x0, x1, u, y = .013) { d.F.wet = .1; const n = Math.round((x1 - x0) / .6), p = S.pic('dots'); for (let i = 0; i < n; i++) d.F.floorPic(lerp(x0, x1, i / n), lerp(x0, x1, (i + 1) / n), u - .3, u + .3, v => base(v) + y, p); }
// a face along the way at x, seen from the middle: s the side; y from the street
const face = (K, s, x, u0, u1, y0, y1, L, c) => { const p = K.dc - u0, q = K.dc - u1; s > 0 ? K.quad([x, y0, q], [x, y0, p], [x, y1, p], [x, y1, q], L, c) : K.quad([x, y0, p], [x, y0, q], [x, y1, q], [x, y1, p], L, c); };
// a wall: skirting, two courses of speckled granite, large panels with dark joints between; from y0 (over the floor) up to h
const BANDS = [[.1, .42, 1], [.42, .84, 0]];
function wall(d, s, x, a, b, h, w = 1.6) { const K = d.S, n = Math.max(1, Math.round((b - a) / w)), m = Math.max(1, Math.round((h - .84) / .95)); for (let i = 0; i < n; i++) { face(K, s, x + s * .02, lerp(a, b, i / n), lerp(a, b, (i + 1) / n), Y0, Y0 + h, P0, C.joint); face(K, s, x - s * .006, lerp(a, b, i / n), lerp(a, b, (i + 1) / n), Y0, Y0 + .1, P0, C.skirt); }   // the dark behind is cut as the panels are, or it would stand before them where the way bends
  for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n) + GAP, q = lerp(a, b, (i + 1) / n) - GAP; for (const [y0, y1, dk] of BANDS) face(K, s, x, p, q, Y0 + y0, Y0 + y1 - GAP, W.STONE, mul(dk ? C.granD : C.gran, tones(i, dk))); for (let j = 0; j < m; j++) face(K, s, x, p, q, Y0 + lerp(.84, h, j / m) + GAP / 2, Y0 + lerp(.84, h, (j + 1) / m) - GAP / 2, GLOSS, mul((i * 3 + j) % 4 ? C.panel : C.panelD, tones(i, j))); } }
// the same standing across the way, seen by who comes (f 1) or by who looks back
function across(d, x0, x1, u, h, f) { const K = d.S, z = K.dc - u, n = Math.max(1, Math.round((x1 - x0) / 1.45)), q = (p, r, y0, y1, e, L, c) => f > 0 ? K.quad([p, y0, z + e], [r, y0, z + e], [r, y1, z + e], [p, y1, z + e], L, c) : K.quad([r, y0, z - e], [p, y0, z - e], [p, y1, z - e], [r, y1, z - e], L, c); q(x0, x1, Y0, Y0 + h, -.012, P0, C.joint); for (let i = 0; i < n; i++) { const p = lerp(x0, x1, i / n) + GAP, r = lerp(x0, x1, (i + 1) / n) - GAP; for (const [y0, y1, dk] of BANDS) q(p, r, Y0 + y0, Y0 + y1 - GAP, 0, W.STONE, dk ? C.granD : C.gran); for (let j = 0; j < 2; j++) q(p, r, Y0 + lerp(.84, h, j / 2) + GAP / 2, Y0 + lerp(.84, h, (j + 1) / 2) - GAP / 2, 0, GLOSS, mul(C.panel, tones(i, j))); } }
// a ceiling of white panels at y, x0 to x1
function panels(d, a, b, x0, x1, y, nx) { const K = d.S, n = Math.max(1, Math.round((b - a) / 1.6)), z = u => K.dc - u; for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); K.quad([x0, y + .02, z(p)], [x0, y + .02, z(q)], [x1, y + .02, z(q)], [x1, y + .02, z(p)], P0, C.joint); }
  for (let i = 0; i < n; i++) for (let j = 0; j < nx; j++) { const p = lerp(a, b, i / n) + GAP, q = lerp(a, b, (i + 1) / n) - GAP, e = lerp(x0, x1, j / nx) + GAP, f = lerp(x0, x1, (j + 1) / nx) - GAP; K.quad([e, y, z(p)], [e, y, z(q)], [f, y, z(q)], [f, y, z(p)], W.PLAIN, mul(C.ceil, tones(i, j))); } }
// a round lamp let into a ceiling: its ring, its light
function lampRound(d, x, y, u, r = .12) { const n = d.P.mob ? 10 : 14, z = d.S.dc - u, P = (i, q) => [x + Math.cos(i / n * 6.2832) * q, z + Math.sin(i / n * 6.2832) * q]; for (let i = 0; i < n; i += 2) { const [a, b, c] = [i, i + 1, i + 2].map(j => P(j, r)); d.S.quad([x, y - .012, z], [a[0], y - .012, a[1]], [b[0], y - .012, b[1]], [c[0], y - .012, c[1]], TUBE, [.36, .345, .31]); } for (let i = 0; i < n; i++) { const a = P(i, r), b = P(i + 1, r), a1 = P(i, r + .055), b1 = P(i + 1, r + .055); d.N.quad([a[0], y - .014, a[1]], [a1[0], y - .014, a1[1]], [b1[0], y - .014, b1[1]], [b[0], y - .014, b[1]], P0, C.steel); } }
// over the hall: the middle in five panels, the lower sides, the seam of light between them
function over(d, a, b) { const K = d.S, z = u => K.dc - u; panels(d, a, b, -CO, CO, TOP, 5); for (const s of [-1, 1]) { const [x0, x1] = s > 0 ? [CO, WX] : [-WX, -CO]; panels(d, a, b, x0, x1, SOF, 2); const n = Math.round((b - a) / 2.6); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); face(K, s, s * CO, p, q, SOF, TOP - .13, P0, C.white); face(K, s, s * (CO + .1), p, q, TOP - .13, TOP, P0, C.white); { const xa = Math.min(s * (CO - .012), s * (CO + .11)), xb = Math.max(s * (CO - .012), s * (CO + .11)); K.quad([xa, TOP + .012, z(p)], [xa, TOP + .012, z(q)], [xb, TOP + .012, z(q)], [xb, TOP + .012, z(p)], LIT, C.white); } face(K, s, s * (CO + .03), p, q, TOP - .125, TOP - .06, TUBE, [.3, .285, .25]); } }
  for (let u = A + .8 + 1.6; u < B - .6; u += 3.2) if (u >= a && u < b) for (const x of [-1.61, 1.61]) lampRound(d, x, TOP, u); for (const u of SIDE) if (u >= a && u < b) for (const s of [-1, 1]) for (const e of [-1.6, 1.6]) lampRound(d, s * 6.2, SOF, u + e, .1); }
// narrow, before and behind it
function neck(d, a, b) { panels(d, a, b, -X, X, TOP, 5); for (const x of [-1.72, 1.72]) for (let u = a + .8; u < b; u += 1.6) lampRound(d, x, TOP, u, .1); for (const s of [-1, 1]) wall(d, s, s * X, a, b, HA); }
// a round column clad in pale panels, dark joints round it and up it, a foot of steel
function column(d, x, u) { const { S: K, N } = d, z = K.dc - u, h = SOF - Y0, n = d.P.mob ? 12 : 18; K.rod([x, Y0, z], [x, Y0 + .16, z], CR + .035, GLOSS, C.steel, n); K.disc(x, Y0 + .16, z, CR + .035, P0, C.steel, n); K.rod([x, Y0 + .16, z], [x, SOF, z], CR, GLOSS, mul(C.column, tones(1, Math.round(u))), n); for (let i = 1; i < 4; i++) { const y = Y0 + .16 + (h - .16) * i / 4; N.rod([x, y - .007, z], [x, y + .007, z], CR + .003, P0, C.joint, n); } for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .3, c = Math.cos(a), s = Math.sin(a), q = CR + .003, e = .007; N.quad([x + c * q + s * e, Y0 + .17, z + s * q - c * e], [x + c * q - s * e, Y0 + .17, z + s * q + c * e], [x + c * q - s * e, SOF, z + s * q + c * e], [x + c * q + s * e, SOF, z + s * q - c * e], P0, C.joint); } }
// a board that hangs over the way
function hung(d, name, u, x0, x1, h = .44) { const { S: K, N } = d, y0 = TOP - .1 - h, z = K.dc - u; K.box(x0 - .04, x1 + .04, y0 - .04, y0 + h + .04, z - .12, z - .01, GLOSS, C.blue, 'FBRLTD'); K.signPic(x0, x1, y0, y0 + h, u, S.pic(name), [1.12, 1.12, 1.12], LIT); for (const x of [lerp(x0, x1, .15), lerp(x0, x1, .85)]) N.rod([x, y0 + h, z - .06], [x, TOP, z - .06], .016, P0, C.steelD, 4); }
// something flat on a wall, cut up so that it follows a bend
function flat(d, s, u0, u1, y0, y1, name, kind = 0, col = [1, 1, 1], x = WX) { const p = S.pic(name), n = Math.max(1, Math.round((u1 - u0) / 1.2)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; d.S.wallPic(s, s * x, lerp(u0, u1, a), lerp(u0, u1, b), Y0 + y0, Y0 + y1, s > 0 ? [lerp(p[2], p[0], b), p[1], lerp(p[2], p[0], a), p[3]] : [lerp(p[0], p[2], a), p[1], lerp(p[0], p[2], b), p[3]], col, kind); } }
// a screen behind glass in a frame of dark steel
function screen(d, s, u, name, w = 1.12, y0 = .62, y1 = 2.44) { const { S: K } = d, x = WX - .1, z = K.dc - u, a = Math.min(s * x, s * WX), b = Math.max(s * x, s * WX); K.box(a, b, Y0 + y0 - .07, Y0 + y1 + .07, z - w / 2 - .07, z + w / 2 + .07, GLOSS, C.steelD, (s > 0 ? 'L' : 'R') + 'FBT'); flat(d, s, u - w / 2, u + w / 2, y0, y1, name, LIT, [1.02, 1.02, 1.02], x - .006); }
// a bench of steel and wood along the wall
function bench(d, s, u, l = 1.8) { const { N } = d, z = N.dc - u, x = s * (WX - .32); for (let i = 0; i < 3; i++) N.box(x - .2 + i * .135, x - .2 + i * .135 + .12, Y0 + .42, Y0 + .46, z - l / 2, z + l / 2, P0, C.steel, 'FBRLT'); for (const e of [-.7, .7]) N.box(x - .18, x + .18, Y0, Y0 + .42, z + e - .025, z + e + .025, P0, C.steelD, 'FBRL'); }
// the lift: a frame of steel in the wall, two leaves with a pane each, the light of the car behind them; the board over it, the post to call it
function lift(d, s, u) { const { S: K, N } = d, z = K.dc - u, x = s * (WX - .14), box = (x0, x1, y0, y1, a, b, L, c, f) => K.box(Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), Y0 + y0, Y0 + y1, z + a, z + b, L, c, f), In = s > 0 ? 'L' : 'R';
  box(WX - .3, WX, 0, 2.62, -1.5, -.96, GLOSS, C.steel, In + 'FBT'); box(WX - .3, WX, 0, 2.62, .96, 1.5, GLOSS, C.steel, In + 'FBT'); box(WX - .3, WX, 2.14, 2.62, -.96, .96, GLOSS, C.steel, In + 'D'); box(WX - .06, WX, .01, 2.14, -.96, .96, P0, C.blk, In);
  for (const e of [-1, 1]) { const a = e < 0 ? -.94 : .012, b = e < 0 ? -.012 : .94; for (const [p, q, y0, y1] of [[a, b, .02, .5], [a, b, 1.96, 2.12], [a, a + .2, .5, 1.96], [b - .2, b, .5, 1.96]]) box(WX - .17, WX - .15, y0, y1, p, q, GLOSS, mul(C.steel, .92), In); face(K, s, s * (WX - .155), u - b + .2, u - a - .2, Y0 + .5, Y0 + 1.96, LIT, hex('#dfe6e2')); }
  flat(d, s, u - .72, u + .72, 2.2, 2.56, 'lift', LIT, [1.1, 1.1, 1.1], WX - .31); { const X0 = s * (WX - .62), q = z + 1.7; N.box(X0 - .07, X0 + .07, Y0, Y0 + 1.1, q - .05, q + .05, P0, C.steel, 'FBRLT'); K.wallPic(s, X0 - s * .075, u - 1.7 - .045, u - 1.7 + .045, Y0 + .85, Y0 + 1.06, S.pic('call'), [1, 1, 1], LIT); }
  d.F.wet = .1; for (let i = 0; i < 4; i++) d.F.floorPic(Math.min(s * 6.05, s * 6.55), Math.max(s * 6.05, s * 6.55), u - 1 + i * .5, u - .5 + i * .5, v => base(v) + .013, S.pic('dots')); }

/* ---------- the steps ---------- */
// treads with a dark nose, risers where they are seen (going up)
function steps(d, [a, b]) {
  const n = Math.round((b - a) / .42), rise = base(b) > base(a), K = d.F, h = (base(b) - base(a)) / n; for (let i = 0; i < n; i++) { const u0 = lerp(a, b, i / n), u1 = lerp(a, b, (i + 1) / n), y = lerp(base(a), base(b), (i + (rise ? 1 : 0)) / n) - (rise ? .06 : .02), z0 = K.dc - u0, z1 = K.dc - u1, v = mul(C.step, .94 + (i * 5 % 3) * .03), m = 3; K.wet = 0; for (let j = 0; j < m; j++) { const p = lerp(-X, X, j / m), q = lerp(-X, X, (j + 1) / m); K.quad([p, y, z0], [q, y, z0], [q, y, z1], [p, y, z1], G.GRAIN, v); const e = rise ? z0 : z1 + .06, f = rise ? z0 - .06 : z1; K.quad([p, y + .004, e], [q, y + .004, e], [q, y + .004, f], [p, y + .004, f], G.GRAIN, C.nose); if (rise) d.S.quad([p, y - h, z0], [q, y - h, z0], [q, y, z0], [p, y, z0], W.STONE, mul(C.step, .86)); } }
}
// the sides of a flight, up to the street and a parapet over it: granite at the foot, panels, a double rail of steel
function sides(d, P, a, b, y1 = 1) { const { S: K, N } = d, { H: B } = P, z = u => K.dc - u, top = y1 + 1.14; for (const s of [-1, 1]) { const n = Math.round((b - a) / 1.45); for (let i = 0; i < n; i++) { const u0 = lerp(a, b, i / n), u1 = lerp(a, b, (i + 1) / n), x = s * X, q = (lo, hi, L, c, e = 0) => { if (hi(u0) - lo(u0) < .02) return; const g = e ? GAP : 0, A0 = [x + s * (e ? 0 : .012), lo(u0) + g, z(u0 + g)], E = [A0[0], lo(u1) + g, z(u1 - g)], F = [A0[0], hi(u1), z(u1 - g)], D = [A0[0], hi(u0), z(u0 + g)]; s > 0 ? K.quad(E, A0, D, F, L, c) : K.quad(A0, E, F, D, L, c); }, t = () => top;
      q(u => base(u) - .1, t, P0, C.joint); q(u => base(u) - .1, u => base(u) + .7, W.STONE, mul(C.gran, tones(i, 1)), 1); q(u => base(u) + .7, u => Math.min(top, base(u) + 1.75), GLOSS, mul(C.panel, tones(i, 2)), 1); q(u => Math.min(top, base(u) + 1.75), t, GLOSS, mul(C.panel, tones(i, 3)), 1); }
    const x0 = Math.min(s * (X + .02), s * (X + .26)), x1 = Math.max(s * (X + .02), s * (X + .26)); B.box(x0, x1, 0, top, z(b), z(a), W.STONE, C.panel, s > 0 ? 'FRB' : 'FLB'); B.box(x0 - .05, x1 + .04, top, top + .08, z(b) - .04, z(a) + .04, P0, C.steel, 'FTRLB');
    for (const h of [.66, .92]) for (let i = 0; i < n; i++) { const u0 = lerp(a, b, i / n), u1 = lerp(a, b, (i + 1) / n), x = s * (X - .14); K.rod([x, base(u0) + h, z(u0)], [x, base(u1) + h, z(u1)], .024, GLOSS, C.steel, 6); if (h > .7 && i % 2) N.rod([x, base(u0) + h, z(u0)], [s * X, base(u0) + h - .3, z(u0)], .014, P0, C.steel, 4); } } }
// a roof of glass on white steel over a flight, from a to b, y high; sign: the board on its front
function canopy(P, d, a, b, y, sign) { const { H: B } = P, z = u => P.z(u), K = d.S, w = X + .14, white = hex('#dfe1df'); for (const u of [a + .25, (a + b) / 2, b - .25]) { for (const s of [-1, 1]) B.box(s * w - .07, s * w + .07, 2.1, y, z(u) - .07, z(u) + .07, P0, white, 'FBRL'); B.box(-w, w, y - .14, y, z(u) - .05, z(u) + .05, P0, white, 'FBD'); }
  { const n = Math.round((b - a) / 1.6); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const u0 = K.dc - lerp(a, b, j / n) - .02, u1 = K.dc - lerp(a, b, (j + 1) / n) + .02, x0 = lerp(-w, w, i / 4) + .02, x1 = lerp(-w, w, (i + 1) / 4) - .02; K.quad([x1, y + .02, u0], [x0, y + .02, u0], [x0, y + .02, u1], [x1, y + .02, u1], P0, mul(C.glass, .92 + ((i + j) % 2) * .08)); } } B.box(-w - .3, w + .3, y + .03, y + .12, z(b) - .2, z(a) + .2, P0, white, 'FBRLT');
  if (sign) { K.signPic(-2.7, 2.7, y - .02, y + .85, a - .24, S.pic(sign)); B.box(-2.76, 2.76, y - .08, y + .91, z(a) - .1, z(a) + .22, P0, C.blue, 'FBRLTD'); } }

/* ---------- the pieces ---------- */
function way(P, d) {
  const { K, H: B, D, L, r } = P, { S: k } = d, z = u => P.z(u), FAR = 105, slab = hex('#a59e94');
  // the street that crosses, a pavement, the steps in it; the town's own ground is not there
  P.floor(-.05, 9, -FAR, FAR, .008, G.ASPH, C.asph, 5); for (const x of [-FAR, 5.2]) for (const u of [4.3, 4.62]) P.floor(u, u + .14, x, x + FAR - 5.2, .02, G.GRAIN, hex('#e0b52a')); for (let x = -3.6; x < 3.6; x += .9) P.floor(5.4, 8.6, x, x + .45, .018, G.GRAIN, C.line); for (const s of [-1, 1]) { const a = s > 0 ? 4.4 : -FAR, b = s > 0 ? FAR : -4.4; P.floor(9, 9.25, a, b, .15, G.GRAIN, C.kerb); K.box(Math.min(a, b), Math.max(a, b), 0, .15, z(9.1) - .1, z(9), G.GRAIN, C.kerb, 'F'); P.floor(9.25, 46, s > 0 ? X + EDGE : -FAR, s > 0 ? FAR : -X - EDGE, .15, G.SLAB, slab, 9); B.box(Math.min(s * (X + .2), s * (X + EDGE)), Math.max(s * (X + .2), s * (X + EDGE)), 0, .15, z(46), z(9.25), W.CONC, slab, 'T'); }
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
