/* 토끼굴, as people here call them: the plain tunnel for walkers and bicycles under a main road. Down a ramp between low walls to a portal clad in granite, a bar against vans across it, a
   stainless rail on top, ivy and shrubs on the banks where the traffic goes by overhead; inside a box of painted concrete with one band of colour, two rows of strip lamps, a lane in dull
   red for the bicycles and grey blocks for those on foot, a grating along each wall; round a square corner, where the foot of the walls is filled out with concrete (bank) and a round mirror
   hangs; a few metres open to the sky between the two carriageways; a second box, tiled, and round the other corner; up again between low walls, along the hand rail. */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { rng } from '../tex.js';
import { Space, LIT, TUBE, GLOSS, ART, clamp, lerp, smooth, say, sheet, area } from './deep.js';
import * as HM from './homes.js';
import * as GR from './greens.js';
import * as T from './glass.js';
const { G, W, HC, hex, mul, LAMP } = KIT, R = ROOMS.find(r => r.id === 'under'), len = R.d1 - R.d0, TAU = Math.PI * 2;
const base = u => lineAt(R, clamp(u, 0, len))[1], IN = 20, OUT = 190, UP = 207, J0 = 112, J1 = 126;   // the first portal, the last; where the ramp is up again; the opening between the carriageways
const X0 = 3.55, H0 = 3, CH = .3, ROAD = 3.2;   // half the box's width, its height, its cut upper corners; how high the road over it lies
const C = {
  paint: hex('#c9c7bb'), paint2: hex('#bdbbb0'), band: hex('#4f7480'), foot: hex('#6d6c67'), ceil: hex('#c2c1b9'), conc: hex('#a5a39a'), concD: hex('#84827a'), tile: hex('#d9dbd3'), tile2: hex('#5f8471'), grout: hex('#8f9089'),
  red: hex('#7a483f'), line: hex('#cfccc1'), pave: hex('#928f87'), gut: hex('#85837b'), steel: hex('#b9bec0'), steelD: hex('#5d6468'), blk: hex('#1c1d1f'), orange: hex('#c4672a'), yel: hex('#c9a02c'), granite: hex('#aeaaa1'), graniteL: hex('#bfbbb2'),
  grass: hex('#7d9447'), grass2: hex('#5f7d3a'), leaf: [hex('#4d7434'), hex('#5f8a3e'), hex('#3b5f2b')], bark: hex('#4b3f2c'), asph: hex('#5d5c5e'), block: hex('#a39d93') };

/* ---------- the foot of the walls in the two corners: a curve of concrete up to them, which a wheel can take ---------- */
const F0 = 1.7, BR = 3.2, FLAT = [0, 0], BK = [0, 0], swell = (u, a, b) => smooth((u - a + 6) / 8) * (1 - smooth((u - b + 2) / 6));
const lift = u => u < 119 ? swell(u, 78, 106) : swell(u, 138, 166);
const curve = x => { const a = clamp(Math.abs(x) - F0, 0, X0 - F0); return BR - Math.sqrt(BR * BR - a * a); };
export function bank(u, x) { const k = lift(u), a = Math.min(Math.abs(x) - F0, X0 - F0); if (k <= 0 || a <= 0) return FLAT; BK[0] = k * curve(x); BK[1] = Math.sign(x) * k * a / Math.sqrt(BR * BR - a * a); return BK; }

/* ---------- pictures ---------- */
const ivy = (g, w, h) => { sheet(g, w, h, '#2a3c1d'); const r = rng(17); for (let i = 0; i < 620; i++) { const x = r() * w, y = r() * h, s = 5 + r() * 6, a = r() * TAU, k = i / 620, v = 24 + k * 20 + r() * 12; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(${88 + r() * 24},${34 + r() * 16}%,${v * .8}%)`; g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * .5, -s * .5, s, -s * .3); g.lineTo(s * .45, s * .2); g.lineTo(s * .4, s * .8); g.lineTo(0, s * .55); g.lineTo(-s * .4, s * .8); g.lineTo(-s * .45, s * .2); g.lineTo(-s, -s * .3); g.quadraticCurveTo(-s * .5, -s * .5, 0, -s); g.fill(); g.strokeStyle = 'rgba(200,214,160,.3)'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, -s * .8); g.lineTo(0, s * .5); g.stroke(); g.restore(); } };
const art = [
  ['tile', 0, 0, 192, 192, (g, w, h) => { sheet(g, w, h, '#8d8e88'); const r = rng(5), n = 6, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 214 + r() * 22 | 0; g.fillStyle = `rgb(${v},${v + 1},${v - 3})`; g.fillRect(i * s + 1.2, j * s + 1.2, s - 2.4, s - 2.4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(i * s + 2, j * s + 2, s - 4, 1.6); } }],
  ['grate', 194, 0, 64, 192, (g, w, h) => { sheet(g, w, h, '#17181a'); g.fillStyle = '#878c8c'; for (let y = 2; y < h; y += 8) g.fillRect(4, y, w - 8, 3.4); g.fillStyle = '#9a9e9d'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); }],
  ['ivy', 260, 0, 256, 256, ivy],
  ['bell', 520, 0, 96, 128, (g, w, h) => { sheet(g, w, h, '#b3322a'); say(g, '비상벨', w / 2, 24, 27, '#fff', { w: 800 }); g.fillStyle = '#e9e7e0'; g.beginPath(); g.arc(w / 2, 74, 26, 0, 7); g.fill(); g.fillStyle = '#a92a22'; g.beginPath(); g.arc(w / 2, 74, 18, 0, 7); g.fill(); say(g, 'SOS', w / 2, 114, 18, '#fff'); }],
  ['slow', 620, 0, 288, 88, (g, w, h) => { sheet(g, w, h, '#1f5595'); g.strokeStyle = '#e8edf2'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); say(g, '자전거 서행', w / 2, h / 2, 42, '#f2f5f7', { w: 700 }); }],
  ['mir', 620, 92, 96, 96, (g, w, h) => { sheet(g, w, h, '#aeb0aa'); area(g, '#7e4339', [[34, 52], [47, 52], [w * .4, h], [0, h]]); area(g, '#8f8d86', [[47, 52], [64, 52], [w, h], [w * .4, h]]); area(g, '#cfcfc7', [[0, 0], [w, 0], [64, 44], [34, 44]]); area(g, '#f7f7f2', [[24, 0], [30, 0], [44, 44], [42, 44]]); area(g, '#f7f7f2', [[66, 0], [72, 0], [56, 44], [54, 44]]); g.fillStyle = '#2c2d2e'; g.fillRect(36, 40, 26, 14); }]
];
// what stands out of doors: the blue board with the place's name, the round sign for those on foot and on bicycles, the bar against vans
const OD = HM.sheet([
  ['name', 512, 96, (g, w, h) => { g.fillStyle = '#1f5595'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8edf2'; g.lineWidth = 4; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#f2f5f7'; HM.word(g, '토끼굴 지하보도', 20, 0, w - 40, h, .56, 700); }],
  ['share', 128, 128, (g) => { g.fillStyle = '#e9ebec'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.fillStyle = '#1f5fa8'; g.beginPath(); g.arc(64, 64, 59, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; for (const x of [42, 86]) { g.beginPath(); g.arc(x, 88, 13, 0, 7); g.stroke(); } const l = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }; l([42, 88], [53, 68], [76, 68], [86, 88]); l([53, 68], [64, 88], [76, 68], [73, 61], [81, 61]); l([48, 64], [58, 64]); g.beginPath(); g.arc(64, 17, 6, 0, 7); g.fill(); l([64, 27], [64, 40]); l([64, 40], [57, 54]); l([64, 40], [71, 54]); l([54, 36], [64, 29], [74, 36]); }],
  ['limit', 1000, 44, (g, w, h) => { g.fillStyle = '#d3a92c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1c1d'; for (const s of [0, 1]) for (let i = 0; i < 9; i++) area(g, '#1b1c1d', [[s * 600 + i * 44, h], [s * 600 + i * 44 + 20, h], [s * 600 + i * 44 + 42, 0], [s * 600 + i * 44 + 22, 0]]); HM.word(g, '높이제한 2.5m', 400, 0, 200, h, .7); }]
], 1024);

/* ---------- light: strip lamps, and the day at the two ends and in the opening ---------- */
const LX = 1.75, S = new Space({ id: 'under', art: { size: 1024, list: art }, ground: base, head: .9, reach: 8, rows: [[-LX, .07, 3, .46], [LX, .07, 3, .46]], rowH: H0, rowK: 3,
  dayCol: [2.6, 2.55, 2.4],
  amb(x, yr, u, nx, ny, nz, o) { const open = u < IN - .01 || u > OUT + .01 || u > J0 + .01 && u < J1 - .01, k = open ? .035 : (ny < -.5 ? .2 : ny > .5 ? .15 : .165) * (Math.abs(ny) < .7 ? 1 - .36 * Math.exp(-yr * 2.2) : 1); o[0] = k * 1.02; o[1] = k; o[2] = k * .94; },
  day(x, yr, u, nx, ny, nz) {
    const up = ny > .5; if (u < IN - .01) return up ? .6 : .42; if (u > OUT + .01) return (up ? .74 : Math.abs(nx) > .5 ? .46 : .42) * (.62 + .38 * smooth((u - OUT) / 7));
    if (u > J0 - .01 && (u < J1 + .01 || yr > H0 + .04 && u < J1 + 9)) { const e = u > J1 ? 1 : .6 + .4 * smooth((u - J0) / 3) * smooth((J1 - u) / 3), h = .62 + .38 * clamp(yr / 3, 0, 1); return e * (up ? .8 : ny < -.5 ? .18 : nz > .5 ? .52 * h : (nx > 0 ? .62 : .44) * h); }
    const f = up ? .5 : ny < -.5 ? .13 : .27, a = u < J0 ? Math.exp(-(u - IN) / 4.5) + Math.exp(-(J0 - u) / 4.5) : Math.exp(-(u - J1) / 4.5) + Math.exp(-(OUT - u) / 5); return f * a; } });
for (const [a, b] of [[IN + 1, J0 - .8], [J1 + .8, OUT - .6]]) for (let n = Math.round((b - a) / 6), i = 0; i < n; i++) for (const x of [-LX, LX]) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); S.lamp([x, base(p) + H0 - .13, p], [x, base(q) + H0 - .13, q], [.47, .46, .42], 7.5, .12); }   // counted as one long lamp each: with the gaps between them the walls blinked as one rode by
for (const x of [-3.2, 3.2]) S.lamp([x, base(119) + 2.1, 119], null, [1.5, 1.4, 1.2], 7);
S.lamp([-3.4, 2.6, 199], null, [2, 1.85, 1.6], 11);

/* ---------- parts of the box ---------- */
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
// a face whose front is to be seen by the rider at u0, whichever way round its corners are given; uv: two numbers a corner
function see(K, dc, u0, q, L, c, uv) { const [a, b, p] = q, e1 = b.map((v, i) => v - a[i]), e2 = p.map((v, i) => v - a[i]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], ok = n[0] * -a[0] + n[1] * (base(u0) + 1.9 - a[1]) + n[2] * (dc - u0 - a[2]) > 0; K.quad(...(ok ? q : [q[1], q[0], q[3], q[2]]), L, c, uv && (ok ? uv : [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]])); }
// walls and ceiling from a to b. col(part, side): 0 the foot, 1 the lower wall, 2 its band, 3 the line over that, 4 the upper wall, 5 the cut corner, 6 the ceiling
const WALL = [0, .13, 1.14, 1.36, 1.42, 2.1, H0 - CH], PART = [0, 1, 2, 3, 4, 4, 5, 6, 6];
function shell(d, a, b, L, col, h0 = 0) {
  const side = WALL.slice(h0).map(y => [X0, y]), half = [...side, [X0 - CH, H0], [1.7, H0], [0, H0]], pts = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])], n = half.length - 1, part = j => PART[(j < n ? j : 2 * n - 1 - j) + h0], N = pts.length - 1;
  d.S.run(a, b, pts, Array.from({ length: N }, (_, j) => L(part(j))), (j, i) => mul(col(part(j)), .955 + ((i * 7 + j * 5) % 7) * .013), { step: 1.4, Y: base });
}
const painted = p => p === 0 ? C.foot : p === 2 ? C.band : p === 3 ? C.paint2 : p > 4 ? C.ceil : C.paint;
// tiles from the floor to the cut corner, a band of green ones at the height of a hand
function tiles(d, a, b) {
  const K = d.S, t = .6, uv = S.pic('tile'), n = Math.round((b - a) / t), hs = [0, .2, .8, 1.1, 1.3, 1.9, H0 - CH], v = y => lerp(uv[3], uv[1], ((y - .2) / t % 1 + 1) % 1 || (y > .2 ? 1 : 0)); d.S.wet = 0;
  for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), y0 = base(p), y1 = base(q); for (let j = 0; j < hs.length - 1; j++) { const h = hs[j], e = hs[j + 1], c = j === 0 ? C.foot : j === 3 ? C.tile2 : mul(C.tile, .96 + ((i * 5 + j * 3) % 5) * .02), k = (e - h) / t, v0 = j === 0 ? uv[1] + (uv[3] - uv[1]) * .333 : uv[3], v1 = v0 + (uv[1] - uv[3]) * Math.min(1, k); for (const s of [-1, 1]) { const x = s * X0; if (s > 0) K.quad([x, y1 + h, K.dc - q], [x, y0 + h, K.dc - p], [x, y0 + e, K.dc - p], [x, y1 + e, K.dc - q], ART + GLOSS, c, [uv[2], v0, uv[0], v0, uv[0], v1, uv[2], v1]); else K.quad([x, y0 + h, K.dc - p], [x, y1 + h, K.dc - q], [x, y1 + e, K.dc - q], [x, y0 + e, K.dc - p], ART + GLOSS, c, [uv[0], v0, uv[2], v0, uv[2], v1, uv[0], v1]); } } }
  // over them the painted corner and ceiling
  const pts = [[X0, H0 - CH], [X0 - CH, H0], [1.7, H0], [0, H0], [-1.7, H0], [-X0 + CH, H0], [-X0, H0 - CH]]; d.S.run(a, b, pts, W.CONC, (j, i) => mul(C.ceil, .96 + ((i * 7 + j * 5) % 6) * .014), { step: 1.4, Y: base });
}
// the floor: gutter, red lane between white lines on the left, blocks on the right
const LANE = [[-X0, 'gut'], [-3.2, 'line'], [-3.08, 'red'], [-1.7, 'red'], [-.24, 'line'], [-.12, 'gut'], [.04, 'pave'], [1.7, 'pave'], [3.2, 'gut'], [X0]], SOLE = { gut: G.GRAIN, line: G.GRAIN, red: G.ASPH, pave: G.WEAVE };
function floor(d, a, b) { d.F.wet = 0; d.F.run(a, b, LANE.map(([x]) => [x, 0]), LANE.slice(0, -1).map(q => SOLE[q[1]]), (j, i) => mul(C[LANE[j][1]], .95 + ((i * 7 + j * 3) % 5) * .025), { step: 1.2, Y: base }); }
// the grating over the drain, along both walls
function drain(d, a, b) { const n = Math.round(b - a), p = S.pic('grate'); d.F.wet = 0; for (let i = 0; i < n; i++) for (const s of [-1, 1]) d.F.floorPic(s * 3.375 - .12, s * 3.375 + .12, lerp(a, b, i / n), lerp(a, b, (i + 1) / n), u => base(u) + .012, p, [.8, .8, .8]); }
// the foot of the walls filled out with concrete, as bank() has it
function fillet(d, a, b) {
  const K = d.F, n = Math.round((b - a) / 1.2), foot = k => X0 - (X0 - F0) * Math.min(1, Math.sqrt(k) * 1.15); K.wet = 0;
  for (let i = 0; i < n; i++) { const u0 = lerp(a, b, i / n), u1 = lerp(a, b, (i + 1) / n), k0 = lift(u0), k1 = lift(u1), f0 = foot(k0), f1 = foot(k1), y = (x, u, k) => base(u) + .008 + k * curve(x); if (k0 + k1 < .004) continue;
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const at = (t, f, u, k) => { const x = lerp(f, X0, t / 4); return [s * x, y(x, u, k), K.dc - u]; }, q = [at(j, f0, u0, k0), at(j + 1, f0, u0, k0), at(j + 1, f1, u1, k1), at(j, f1, u1, k1)]; K.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), G.GRAIN, mul(C.conc, .93 + ((i * 5 + j * 3) % 5) * .03)); }
    paint(d, .1, [.06 - f0, u0], [.06 - f1, u1]); }
}
// white paint on the red lane: lines of width w through the points [x, u]
function paint(d, w, ...P) { const K = d.F; K.wet = 0; for (let i = 0; i < P.length - 1; i++) { const [a, p] = P[i], [b, q] = P[i + 1], l = Math.hypot(b - a, q - p) || 1, nx = (q - p) / l * w / 2, nu = -(b - a) / l * w / 2, at = (x, u) => [x, base(u) + .014, K.dc - u]; K.quad(at(a - nx, p - nu), at(a + nx, p + nu), at(b + nx, q + nu), at(b - nx, q - nu), G.GRAIN, C.line); } }
// a bicycle as it is painted there, drawn out along the way; over it an arrow
function bike(d, u, x = -1.66) { const k = 1.7, at = ([a, b]) => [x + a, u + b * k], ring = c => paint(d, .07, ...Array.from({ length: 11 }, (_, i) => at([c + Math.cos(i / 10 * TAU) * .29, .3 + Math.sin(i / 10 * TAU) * .29]))), l = (...p) => paint(d, .075, ...p.map(at)); ring(-.44); ring(.44); l([-.44, .3], [-.2, .72], [.26, .72], [.44, .3]); l([-.2, .72], [.02, .3], [.26, .72], [.2, .92], [.36, .92]); l([-.44, .3], [.02, .3]); l([-.32, .84], [-.1, .84]); paint(d, .12, [x, u + 2.5], [x, u + 3.7]); for (const s of [-1, 1]) paint(d, .12, [x + s * .34, u + 3.1], [x, u + 3.8]); }
// a strip lamp under the ceiling: its white tray, the tube's cover
function lamps(d, a, b) { const n = Math.round((b - a) / 3); for (let i = 0; i < n; i++) { const u = lerp(a, b, (i + .5) / n), y = base(u) + H0, t = (base(u + .7) - base(u - .7)) / 2; for (const x of [-LX, LX]) { const K = d.S, z = K.dc - u, q = (dx, dy, e) => [x + dx, y + dy + e * t, z - e * .7]; for (const [w, h0, h1, L, c] of [[.11, -.05, 0, 0, C.paint], [.07, -.105, -.05, TUBE, [.62, .61, .56]]]) { K.quad(q(-w, h0, 1), q(w, h0, 1), q(w, h0, -1), q(-w, h0, -1), L, c); K.quad(q(-w, h0, -1), q(w, h0, -1), q(w, h1, -1), q(-w, h1, -1), L, c); K.quad(q(w, h0, -1), q(w, h0, 1), q(w, h1, 1), q(w, h1, -1), L, c); K.quad(q(-w, h0, 1), q(-w, h0, -1), q(-w, h1, -1), q(-w, h1, 1), L, c); } } } }
// the pipe that feeds them, a box in it now and then; the joints between the lengths the box was cast in
function pipe(d, a, b, x = 2.55) { const { N } = d, q = u => [x, base(u) + H0 - .035, N.dc - u], n = Math.ceil((b - a) / 3); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), e = lerp(a, b, (i + 1) / n); N.rod(q(p), q(e), .022, 0, C.steel, 4); N.box(x - .05, x + .05, base(p) + H0 - .02, base(p) + H0, N.dc - p - .02, N.dc - p + .02, 0, C.steelD, 'FDRL'); if (i % 4 === 2) N.box(x - .11, x + .11, base(p) + H0 - .1, base(p) + H0, N.dc - p - .11, N.dc - p + .11, 0, C.paint2, 'FDRL'); } }
function joint(d, u) { const { N } = d, z = N.dc - u, y = base(u), e = .008, w = .02, c = C.concD; for (const s of [-1, 1]) N.quad(...(s > 0 ? [[X0 - e, y + .13, z - w], [X0 - e, y + .13, z + w], [X0 - e, y + H0 - CH, z + w], [X0 - e, y + H0 - CH, z - w]] : [[e - X0, y + .13, z + w], [e - X0, y + .13, z - w], [e - X0, y + H0 - CH, z - w], [e - X0, y + H0 - CH, z + w]]), 0, c); N.quad([CH - X0, y + H0 - e, z - w], [X0 - CH, y + H0 - e, z - w], [X0 - CH, y + H0 - e, z + w], [CH - X0, y + H0 - e, z + w], 0, c); }
// a plate on the wall of side s
function plate(d, s, u0, u1, h0, h1, name) { const x = s * (X0 - .035), y = base((u0 + u1) / 2); d.N.wallPic(s, x, u0, u1, y + h0, y + h1, S.pic(name)); d.N.box(Math.min(x, s * X0), Math.max(x, s * X0), y + h0 - .015, y + h1 + .015, d.N.dc - u1 - .015, d.N.dc - u0 + .015, 0, C.steelD, 'FT'); }
// the round mirror that shows what comes round the corner
function mirror(d, x, h, u, s) { const { S: K } = d, z = K.dc - u, y = base(u) + h, r = .38, n = 14, cs = Math.cos(s * .7), sn = Math.sin(s * .7), p = S.pic('mir'), k = K.p.length / 3, put = (t, q, c, col, L) => { const a = Math.cos(t) * q, b = Math.sin(t) * q; K.vert(x + a * cs + c * sn, y + b, z - a * sn + c * cs, sn, 0, cs, col, lerp(p[0], p[2], .5 + a / r / 2), lerp(p[1], p[3], .5 - b / r / 2), L); }; put(0, 0, .1, [.8, .8, .8], ART); for (const [q, c, col, L] of [[r, .03, [.7, .7, .7], ART], [r, .03, C.orange, 0], [r + .06, 0, mul(C.orange, .8), 0]]) for (let i = 0; i <= n; i++) put(i / n * TAU, q, c, col, L); const a = k + 1, b = a + n + 1, e = b + n + 1; for (let i = 0; i < n; i++) K.i.push(k, a + i, a + i + 1, b + i, e + i, e + i + 1, b + i, e + i + 1, b + i + 1); d.N.rod([x, y, z], [x + s * -.45, y + .1, z - .2], .022, 0, C.steelD, 5); }
// where water has come down a wall
function stains(d, a, b, n) { const r = d.r, K = d.N; for (let i = 0; i < n; i++) { const s = r() < .5 ? -1 : 1, u = lerp(a, b, r()), x = s * (X0 - .006), t = H0 - CH - .02, c = r() < .5 ? hex('#d8d6cb') : hex('#b3b0a5'); for (let j = 0, m = 2 + r() * 3; j < m; j++) { const v = u + (j - m / 2) * .07, w = .012 + r() * .022, l = .3 + r() * 1, q = [[x, base(v) + t - l, K.dc - v - w * .5], [x, base(v) + t - l, K.dc - v + w * .5], [x, base(v) + t, K.dc - v + w], [x, base(v) + t, K.dc - v - w]]; K.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), W.CONC, c); } } }

/* ---------- what drives overhead: lorries, a coach, cars, one mesh for each way that comes round again ---------- */
function traffic(P, y, u, v, n, L, seed) {
  const K = new KIT.Kit(KIT.WT), r = rng(seed), s = Math.sign(v), gl = hex('#23292f'), cs = ['#c9c8c2', '#5b6f86', '#7c3f36', '#d5d3cc', '#3a4148', '#8d9296', '#5f7560'];
  for (let i = 0; i < n; i++) { const x = (i + r() * .5) * L / n, c = hex(cs[Math.floor(r() * cs.length)]), k = r(), B = (a, b, y0, y1, col, w = 1.2) => K.box(x + Math.min(s * a, s * b), x + Math.max(s * a, s * b), y0, y1, -w, w, W.PLAIN, col, 'FBRLT'), wheel = (a, q) => { for (const z of [-q, q]) K.rod([x + s * a, .48, z - .12], [x + s * a, .48, z + .12], .48, W.PLAIN, C.blk, 9); };
    if (k < .34) { B(-5.4, 2.7, 1.05, 3.6, c); B(3, 5, .6, 3, hex('#cfcec8')); B(4.2, 5.03, 1.85, 2.75, gl, 1.21); B(-5.4, 4.9, .55, 1, C.blk, 1); wheel(-3.6, 1.05); wheel(3.6, 1.05); } else if (k < .46) { B(-5.8, 5.8, .5, 3.3, hex('#c7cbc9')); B(-5.5, 5.83, 1.75, 2.85, gl, 1.215); wheel(-3.4, 1.05); wheel(3.6, 1.05); } else { B(-2.2, 2.2, .3, .92, c, .9); B(-1.5, 1.1, .92, 1.45, gl, .8); wheel(-1.35, .8); wheel(1.35, .8); } }
  const m = K.mesh(KIT.M.wall, false), o = P.stand(m, 0, y, u); let t = r() * L; P.tick((q, dt) => { t = ((t + v * dt) % L + L) % L; o.position.x = t - L * (s > 0 ? 1 : 0) + (s > 0 ? -L * 0 : -L * .5) - (s > 0 ? L * .25 : L * .25); });
}
// a rail of steel plate on posts, along x at height y
function barrier(K, D, x0, x1, y, z, f = 1) { for (let x = x0; x < x1; x += 8) { const q = Math.min(x1, x + 8); for (const [a, b] of [[.42, .52], [.62, .72]]) K.quad([x, y + a, z], [q, y + a, z], [q, y + b, z + .05 * f], [x, y + b, z + .05 * f], 0, C.steel); K.quad([x, y + .52, z], [q, y + .52, z], [q, y + .62, z - .03 * f], [x, y + .62, z - .03 * f], 0, mul(C.steel, .7)); } for (let x = x0; x < x1; x += 4) D.box(x - .05, x + .05, y - .1, y + .74, z - .16, z - .06, 0, C.steelD, 'FRL'); }

/* ---------- the street, the bank, the portal ---------- */
const BANK = [[14.6, .14], [17, .9], [20, 1.9], [23, 2.85], [25.2, ROAD]], rise = u => { for (let i = 0; i < 4; i++) { const [p, a] = BANK[i], [q, b] = BANK[i + 1]; if (u <= q) return lerp(a, b, clamp((u - p) / (q - p), 0, 1)); } return ROAD; };
const wing = u => u < IN ? lerp(8.4, 4.75, (u - 14.6) / (IN - 14.6)) : u < 20.4 ? 4.75 : 0;   // half of what the wing walls leave open
function front(P, d) {
  const { K, H, D, L, r } = P, z = u => P.z(u), FAR = 90, y0 = base(IN), dc = P.dc;
  P.floor(-.05, 11.4, -FAR, FAR, .008, G.ASPH, C.asph, 5); for (const x of [-FAR, 5.2]) P.floor(5.5, 5.66, x, x + FAR - 5.2, .02, G.GRAIN, C.line); for (let x = -3.6; x < 3.6; x += .9) P.floor(6.6, 10.4, x, x + .45, .018, G.GRAIN, C.line);
  for (const s of [-1, 1]) { P.floor(11.4, 11.65, s > 0 ? 3.95 : -FAR, s > 0 ? FAR : -3.95, .15, G.GRAIN, HC.stone); P.floor(11.65, 14.62, s > 0 ? 3.95 : -FAR, s > 0 ? FAR : -3.95, .15, G.WEAVE, C.block); P.floor(14.6, IN, u => s > 0 ? 3.95 : -wing(u), u => s > 0 ? wing(u) : -3.95, .15, G.WEAVE, C.block, 1.8); }
  P.floor(11.3, 12.05, -3.95, 3.95, .01, G.SETT, hex('#8f8a80'));
  // the grass of the bank, from the wing walls outward and over the portal
  const us = [14.6, 16, 17.4, 18.8, 20, 20.41, 22, 23.6, 25.2], out = [0, 2.2, 5, 9, 16, 28, 48, 90], g = (x, u) => rise(u) + (GR.noise(x * .3, u * .3) - .5) * .3 * GR.sm((Math.abs(x) - 5) / 3) * (u < 25 && u > 14.8 ? 1 : 0), tone = (x, u) => mul(GR.blend(C.grass, C.grass2, GR.noise(x * .2 + 5, u * .4)), .86 + .3 * GR.noise(x * .9, u * .9));
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < out.length - 1; j++) for (const s of [-1, 1]) { const a = us[i], b = us[i + 1], xa = Math.max(wing(a), 0) + out[j], xb = Math.max(i === 4 ? 4.75 : wing(b), 0) + out[j], xc = Math.max(i === 4 ? 4.75 : wing(b), 0) + out[j + 1], xd = wing(a) + out[j + 1], q = [[s * xa, g(xa * s, a), z(a)], [s * xd, g(xd * s, a), z(a)], [s * xc, g(xc * s, b), z(b)], [s * xb, g(xb * s, b), z(b)]]; K.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), G.GRASS, tone(s * xa, a)); }
  // the wing walls, falling with the bank, a coping on them; ivy over the coping
  const wy = u => rise(u) + .28 + .82 * GR.sm((u - 17) / 3); for (const s of [-1, 1]) { const n = 5; for (let i = 0; i < n; i++) { const a = lerp(14.6, IN, i / n), b = lerp(14.6, IN, (i + 1) / n), p = [s * wing(a), z(a)], q = [s * lerp(8.4, 4.75, (b - 14.6) / (IN - 14.6)), z(b)], e = s * .32; see(H, dc, 9, [[p[0], .1, p[1]], [q[0], .1, q[1]], [q[0], wy(b), q[1]], [p[0], wy(a), p[1]]], W.STONE, mul(C.granite, .94 + r() * .1)); see(H, dc, 9, [[p[0] - e * .2, wy(a) + .1, p[1]], [q[0] - e * .2, wy(b) + .1, q[1]], [q[0] - e * .2, wy(b), q[1]], [p[0] - e * .2, wy(a), p[1]]], W.PLAIN, C.graniteL); H.quad(...(s > 0 ? [[p[0] - e * .2, wy(a) + .1, p[1]], [p[0] + e, wy(a) + .1, p[1]], [q[0] + e, wy(b) + .1, q[1]], [q[0] - e * .2, wy(b) + .1, q[1]]] : [[p[0] + e, wy(a) + .1, p[1]], [p[0] - e * .2, wy(a) + .1, p[1]], [q[0] - e * .2, wy(b) + .1, q[1]], [q[0] + e, wy(b) + .1, q[1]]]), W.PLAIN, C.graniteL); if (i !== 1) T.vine(P, (p[0] + q[0]) / 2 - s * .05, (wy(a) + wy(b)) / 2 - .12, (p[1] + q[1]) / 2, .42, .34 + r() * .2, .6, P.mob ? 16 : 26, 1, .3, [.62, .8, .42]); } }
  // the portal: two piers and a lintel of granite, a coping, a rail against falling
  const zf = z(IN), zb = z(IN - .3), top = 3.05, hy = y0 + H0; for (const s of [-1, 1]) { H.box(Math.min(s * X0, s * 4.8), Math.max(s * X0, s * 4.8), y0 - .1, top, zf - .5, zb, W.STONE, C.granite, 'FRL'); const q = [[s * X0, hy - CH, zb], [s * X0, hy, zb], [s * (X0 - CH), hy, zb]]; see(H, dc, 9, [q[0], q[1], q[2], q[2]], W.STONE, C.granite); }
  H.box(-X0, X0, hy, top, zf - .5, zb, W.STONE, C.granite, 'FD'); H.box(-5, 5, top, top + .2, zf - .5, zb + .1, W.STONE, C.graniteL, 'FTRLD');
  for (let x = -4.8; x < 4.9; x += 1.6) D.rod([x, top + .2, zf - .1], [x, top + 1.3, zf - .1], .022, W.PLAIN, C.steel, 5); for (const h of [.55, .9, 1.3]) D.rod([-4.8, top + h, zf - .1], [4.8, top + h, zf - .1], h > 1 ? .028 : .014, W.PLAIN, C.steel, 5);
  HM.sign(P, OD, 'name', P.frame(0, 0, IN - .3), 0, hy + .3, 2.9, .54, .03); H.box(-1.5, 1.5, hy + .27, hy + .87, zb, zb + .02, W.PLAIN, C.steelD, 'FTRLD');
  HM.sign(P, OD, 'limit', P.frame(0, 0, IN - .62), 0, y0 + 2.6, 5.4, .24, .05, [1, 1, 1], { near: true }); H.box(-2.72, 2.72, y0 + 2.6, y0 + 2.84, z(IN - .62) - .03, z(IN - .62) + .045, W.PLAIN, C.yel, 'BTDRL'); for (const x of [-2.3, 0, 2.3]) D.rod([x, y0 + 2.84, z(IN - .62)], [x, hy + .25, zb], .012, W.PLAIN, C.steelD, 3);
  { const x = 4.45, u = 15.4; H.rod([x, .1, z(u)], [x, 2.75, z(u)], .035, W.PLAIN, C.steel, 7); HM.sign(P, OD, 'share', P.frame(0, x, u), 0, 2.05, .62, .62, .05); H.rod([x, 2.36, z(u) + .02], [x, 2.36, z(u) + .04], .32, W.PLAIN, C.steelD, 18); }
  for (const s of [-1, 1]) { H.box(s * 4.2 - .13, s * 4.2 + .13, hy + .02, hy + .16, zb, zb + .22, W.PLAIN, C.steelD, 'FTRL'); H.box(s * 4.2 - .1, s * 4.2 + .1, hy - .01, hy + .02, zb + .03, zb + .2, LAMP, hex('#fff2dc'), 'DF'); }
  // beside the ramp: the pavement's edge, its wall, stainless rails
  for (const s of [-1, 1]) { P.wall(12, IN, s * X0, base, .17, s, W.CONC, C.conc, H, 1.6); P.floor(12, IN - .3, s > 0 ? X0 - .03 : -3.97, s > 0 ? 3.97 : .03 - X0, .19, G.GRAIN, C.graniteL, 4); see(H, dc, 5, [[s * (X0 - .03), .1, z(12)], [s * 3.97, .1, z(12)], [s * 3.97, .19, z(12)], [s * (X0 - .03), .19, z(12)]], W.PLAIN, C.graniteL); for (let u = 12.4; u < IN - .3; u += 1.45) H.rod([s * 3.76, .18, z(u)], [s * 3.76, 1.2, z(u)], .024, W.PLAIN, C.steel, 6); for (const h of [.55, .87, 1.2]) H.rod([s * 3.76, h, z(12.3)], [s * 3.76, h, z(IN - .3)], h > 1 ? .03 : .016, W.PLAIN, C.steel, h > 1 ? 7 : 4); P.hard(s * 3.72, 12.2, .18, .2, 0, 1.4, 'wall'); }
  // shrubs on the bank: box, spiraea in leaf, a few azaleas; tufts in the grass; trees up at the road
  for (let i = 0; i < (P.mob ? 26 : 36); i++) { const s = i % 2 ? 1 : -1, u = 15.6 + r() * 8.4, x = wing(Math.min(u, 20)) + 1 + r() * r() * 26, q = .45 + r() * .5, k = i % 9 === 4 ? 2 : i % 9 === 7 ? 3 : 1; L.dome(s * x, g(s * x, u) + q * .2, z(u), q * 1.35, q * .9, q * 1.2, P.mob ? 13 : 17, k, .48, r, { seg: 6, ring: 2, tint: k > 1 ? [.92, .86, .9] : [.6 + r() * .22, .86, .46] }); }
  for (let i = 0; i < 60; i++) { const s = r() < .5 ? -1 : 1, u = 14.9 + r() * 10, x = wing(Math.min(u, 20)) + .8 + r() * r() * 30, v = .6 + r() * .4; L.tuft(s * x, g(s * x, u) - .05, z(u), .5 + r() * .4, .3 + r() * .35, 4, [v * .72, v, v * .45], r); }
  for (const [x, u, s] of [[-10.5, 23.4, .8], [12.5, 23.8, .86], [-21, 23.6, .95], [24, 23.4, .9], [-34, 23.8, 1], [37, 23.6, .95]]) GR.tree(P, x, u, rise(u) - .1, { s, type: P.mob ? 0 : Math.abs(x) % 2 | 0, lm: GR.FRESH() });
  // the road above: its kerb and steel rail, lamps, what drives there; pale flats beyond
  H.box(-FAR, FAR, ROAD - .4, ROAD + .16, z(25.7), z(25.2), W.CONC, C.conc, 'FT'); barrier(H, D, -FAR, FAR, ROAD + .1, z(25.35)); for (const x of [-46, -14, 18, 50]) { H.rod([x, ROAD, z(26.2)], [x, ROAD + 8.6, z(26.2)], .09, W.PLAIN, HC.zinc, 6, .06); H.rod([x, ROAD + 8.55, z(26.2)], [x, ROAD + 9, z(28.4)], .045, W.PLAIN, HC.zinc, 5); H.box(x - .13, x + .13, ROAD + 8.92, ROAD + 9.02, z(28.9), z(28), W.PLAIN, HC.zinc); D.box(x - .1, x + .1, ROAD + 8.9, ROAD + 8.92, z(28.8), z(28.1), LAMP, hex('#fff2dc'), 'D'); }
  traffic(P, ROAD + .05, 29.5, 12, 8, 190, 5); traffic(P, ROAD + .05, 34.5, -11, 8, 190, 9);
  for (const [i, q] of [[-74, -52, 92, 114, 58], [-34, -14, 104, 126, 66], [26, 46, 96, 118, 54], [62, 84, 88, 110, 62]].entries()) HM.tower(P, 60, 60, q.slice(0, 4), q[4], 71 + i * 9, 1);
}

/* ---------- between the carriageways: open to the sky, walls with ivy over them, banks of shrubs up to the other road ---------- */
const hold = Math.min;
function court(P, d) {
  const { S: K, N } = d, r = d.r, y = base(119), dc = K.dc, z = u => dc - u, WH = 2.25, uv = S.pic('ivy'), bit = () => { const w = (uv[2] - uv[0]) * .45, a = uv[0] + r() * (uv[2] - uv[0]) * .5, b = uv[1] + r() * (uv[3] - uv[1]) * .5; return [a, b + w, a + w, b + w, a + w, b, a, b]; }, tone = () => { const v = .8 + r() * .4; return [v, v, v * .9]; };
  const leaf = (x, h, u) => { const w = .05 + r() * .06, c = C.leaf[Math.floor(r() * 3)], X = x > 0 ? -1 : 1, a = (r() - .5) * .1; X && N.quad(...(x > 0 ? [[x, h - w * .3, z(u) - w], [x + a * .4, h - w * 1.7, z(u)], [x, h - w * .3, z(u) + w], [x - .03, h + w * .8, z(u)]] : [[x, h - w * .3, z(u) + w], [x - a * .4, h - w * 1.7, z(u)], [x, h - w * .3, z(u) - w], [x + .03, h + w * .8, z(u)]]), 0, c); };
  for (const s of [-1, 1]) {
    // the wall, its coping, ivy hanging over it in tongues
    const w = [[X0, 0], [X0, .13], [X0, .8], [X0, 1.5], [X0, WH]], W0 = s > 0 ? w : w.map(([x, h]) => [-x, h]).reverse(); K.run(J0, J1, W0, W.CONC, (j, i) => mul((s > 0 ? j : 3 - j) === 0 ? C.foot : C.conc, .94 + ((i * 5 + j * 3) % 5) * .03), { step: 1.4, Y: base }); const x1 = s * (X0 - .06), x2 = s * (X0 + .3); see(K, dc, 119, [[x1, y + WH, z(J0)], [x1, y + WH, z(J1)], [x1, y + WH + .16, z(J1)], [x1, y + WH + .16, z(J0)]], W.CONC, mul(C.conc, 1.1)); K.quad(...(s > 0 ? [[x1, y + WH + .16, z(J0)], [x2, y + WH + .16, z(J0)], [x2, y + WH + .16, z(J1)], [x1, y + WH + .16, z(J1)]] : [[x2, y + WH + .16, z(J0)], [x1, y + WH + .16, z(J0)], [x1, y + WH + .16, z(J1)], [x2, y + WH + .16, z(J1)]]), W.CONC, mul(C.conc, 1.1));
    const n = 28; for (let i = 0; i < n; i++) { const a = lerp(J0, J1, i / n), b = lerp(J0, J1, (i + 1) / n), t = GR.noise(i * .33 + s * 7, 3.3), l = Math.max(0, (t - .3) * 3); if (l < .15) continue; const m = Math.ceil(l / .6), x = s * (X0 - .1); for (let j = 0; j < m; j++) { const h1 = WH + .2 - l * j / m, h0 = WH + .2 - l * (j + 1) / m; K.wallPic(s, x, a, b, y + h0, y + h1, [bit()].map(q => [q[0], q[5], q[2], q[1]])[0], tone(), 0); } for (let j = 0; j < 9; j++) leaf(s * (X0 - .11 - r() * .05), y + WH + .2 - l + (r() - .4) * .3, lerp(a, b, r())); }
    // the bank above it, up to the median
    const xs = [X0 + .3, 5.2, 6.8, 8.6, 10.6], ys = [WH + .1, 3.3, 4.6, 5.9, 6.7], m = 8, bump = (i, j) => i && i < 4 ? (GR.noise(i * 1.7 + s * 3, j * .9) - .5) * .7 : 0; for (let j = 0; j < m; j++) for (let i = 0; i < 4; i++) { const a = lerp(J0, J1, j / m), b = lerp(J0, J1, (j + 1) / m), q = [[s * xs[i], y + ys[i] + bump(i, j), z(a)], [s * xs[i + 1], y + ys[i + 1] + bump(i + 1, j), z(a)], [s * xs[i + 1], y + ys[i + 1] + bump(i + 1, j + 1), z(b)], [s * xs[i], y + ys[i] + bump(i, j + 1), z(b)]]; K.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), ART, tone(), bit()); }
    for (let i = 0; i < 9; i++) { const u = lerp(J0 + .8, J1 - .8, r()), k = r(), x = lerp(X0 + .9, 8.8, k); shrub(K, s * x, y + lerp(WH + .3, 5.9, k * k * .4 + k * .6), u, .5 + r() * .55, bit, r); }
  }
  // the second box's face, a coping on it; over that a bank and the other carriageway's rail
  const zf = z(J1), wall = (x0, x1, h0, h1) => { const n = Math.ceil((x1 - x0) / 1.8), m = Math.ceil((h1 - h0) / 1.2); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) K.quad([lerp(x0, x1, i / n), y + lerp(h0, h1, j / m), zf], [lerp(x0, x1, (i + 1) / n), y + lerp(h0, h1, j / m), zf], [lerp(x0, x1, (i + 1) / n), y + lerp(h0, h1, (j + 1) / m), zf], [lerp(x0, x1, i / n), y + lerp(h0, h1, (j + 1) / m), zf], W.CONC, mul(C.conc, .97 + ((i + j) % 3) * .03)); };
  wall(-X0, X0, H0, 4.1); for (const s of [-1, 1]) { wall(hold(s * X0, s * 7.2), Math.max(s * X0, s * 7.2), 0, 4.1); K.quad(...(s > 0 ? [[X0 - CH, y + H0, zf], [X0, y + H0 - CH, zf], [X0, y + H0, zf], [X0, y + H0, zf]] : [[-X0, y + H0 - CH, zf], [CH - X0, y + H0, zf], [-X0, y + H0, zf], [-X0, y + H0, zf]]), W.CONC, C.conc); } K.box(-7.4, 7.4, y + 4.1, y + 4.32, zf - .3, zf + .14, W.CONC, mul(C.conc, 1.1), 'FTD');
  const us = [J1 + .3, J1 + 2, J1 + 3.8, J1 + 5.4], hs = [4.3, 5.1, 6.1, 6.75]; for (let i = 0; i < 3; i++) for (let j = -6; j < 6; j++) { const a = j * 1.8, b = a + 1.8, e = (k, x) => k && k < 3 ? (GR.noise(x * .5, k * 2.1) - .5) * .7 : 0; K.quad([a, y + hs[i] + e(i, a), z(us[i])], [b, y + hs[i] + e(i, b), z(us[i])], [b, y + hs[i + 1] + e(i + 1, b), z(us[i + 1])], [a, y + hs[i + 1] + e(i + 1, a), z(us[i + 1])], ART, tone(), bit()); }
  for (let i = 0; i < 12; i++) shrub(K, -9 + i * 1.6 + r(), y + 4.7 + r() * 1.2, J1 + 1.4 + r() * 2.4, .45 + r() * .5, bit, r); { const Z = zf + .155, n = 30, L = i => { const t = GR.noise(i * .37 + 2, 8.1); return Math.min(1.05, Math.max(0, (t - .36) * 2.9) * (.4 + 1.1 * GR.noise(i * 1.9, 1.3))); };   // it hangs over the coping in tongues, ragged below
    for (let i = 0; i < n; i++) { const a = -7.2 + i * .48, b = a + .48, l = L(i), k = L(i + 1), t = y + 4.36; if (l + k < .2) continue; const q = bit(), c = tone(); K.quad([a, t - l, Z], [b, t - k, Z], [b, t, Z], [a, t, Z], ART, c, q);
      for (let j = 0; j < 7; j++) { const e = (j + r() * .8) / 7.4, x = lerp(a, b, e), h = t - lerp(l, k, e) + (r() - .35) * .1, w = .035 + r() * .035; N.quad([x - w, h, Z + .01], [x, h - w * 1.7, Z + .02], [x + w, h, Z + .01], [x, h + w * 1.3, Z + .005], 0, C.leaf[Math.floor(r() * 3)]); } } }
  barrier(N, N, -14, 14, y + 6.8, z(J1 + 5.4)); traffic(P, ROAD + .05, J1 + 9, 12, 7, 170, 13); traffic(P, ROAD + .05, J1 + 13.4, 10, 7, 170, 21);
  for (const s of [-1, 1]) { const x = s * (X0 - .02); K.box(Math.min(x, x - s * .12), Math.max(x, x - s * .12), y + 2.0, y + 2.16, z(119.2), z(118.8), TUBE, [.4, .37, .32], 'FBRLD'); }
}
// a low shrub with the ivy's leaves: half a ball, a little uneven
function shrub(K, x, y, u, q, bit, r) { const n = 7, m = 3, k = K.p.length / 3, z = K.dc - u, uv = bit(), v = .75 + r() * .5, c = [v * .95, v, v * .7], f = r() * 6; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, b = j / m * 1.45, e = 1 + .16 * Math.sin(a * 3 + f + j), X = Math.cos(a) * Math.cos(b), Z = Math.sin(a) * Math.cos(b), Y = Math.sin(b); K.vert(x + X * q * 1.25 * e, y + Y * q * .95 * e - .1, z + Z * q * 1.25 * e, X, Y, Z, c, lerp(uv[0], uv[2], (i * 2 / n) % 1.001), lerp(uv[1], uv[5], j / m), ART); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i; K.i.push(a, a + n + 1, a + n + 2, a, a + n + 2, a + 1); } }

/* ---------- up into the open again ---------- */
function out(P, d) {
  const { K, H, D, L, r } = P, z = u => P.z(u), Q = d.S; floor(d, OUT, UP); drain(d, OUT, UP - 1);
  for (const s of [-1, 1]) {
    const n = 12; for (let i = 0; i < n; i++) { const a = lerp(OUT, UP, i / n), b = lerp(OUT, UP, (i + 1) / n), m = i < 8 ? 2 : 1; for (let j = 0; j < m; j++) { const h = (u, t) => lerp(base(u), .32, t), q = [[s * X0, h(a, j / m), z(a)], [s * X0, h(b, j / m), z(b)], [s * X0, h(b, (j + 1) / m), z(b)], [s * X0, h(a, (j + 1) / m), z(a)]]; Q.quad(...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), W.CONC, mul(C.conc, .95 + ((i + j) % 3) * .03)); } }
    H.box(Math.min(s * (X0 - .04), s * 3.95), Math.max(s * (X0 - .04), s * 3.95), .02, .36, z(UP + .3), z(OUT), W.STONE, C.graniteL, 'FBRLT'); for (let u = OUT + .4; u < UP; u += 1.65) D.rod([s * 3.75, .34, z(u)], [s * 3.75, 1.36, z(u)], .022, W.PLAIN, C.steel, 5); for (const h of [.72, 1.02, 1.36]) H.rod([s * 3.75, h, z(OUT)], [s * 3.75, h, z(UP + .2)], h > 1.3 ? .028 : .014, W.PLAIN, C.steel, h > 1.3 ? 6 : 4);
    P.floor(OUT - 5, len + .05, s > 0 ? 3.9 : -46, s > 0 ? 46 : -3.9, .05, G.GRASS, C.grass, 7); T.hedge(P, s > 0 ? 4.35 : -5.25, s > 0 ? 5.25 : -4.35, OUT - 1, UP - 1, .05, .95, [.66, .86, .48]);
    for (let i = 0; i < 7; i++) T.vine(P, s * (X0 - .02), .16, z(OUT + 1 + i * 2.1 + r()), .12, .3 + r() * .16, .7, P.mob ? 14 : 22, 1, .28, [.6, .78, .42]);
  }
  P.floor(UP - .02, len + .05, -4.1, 4.1, u => base(u) + .02, G.WEAVE, C.block, 3); for (const s of [-1, 1]) P.floor(UP - .02, len + .05, s > 0 ? 4.1 : -4.26, s > 0 ? 4.26 : -4.1, .07, G.GRAIN, C.graniteL, 5);
  for (const [x, u, s] of [[-7.6, 196, .9], [7.8, 200, .95], [-8.2, 206, 1], [8, 211, .9], [-7.4, 216, .95], [13.5, 194, 1.05], [-14, 201, 1.1], [14.6, 206, 1], [-15, 213, 1.05]].slice(0, P.mob ? 4 : 9)) GR.tree(P, x, u, .02, { s, type: P.mob ? 0 : u % 2, lm: u % 3 ? GR.FRESH() : undefined });
  for (const [x, u] of [[-4.75, 199], [4.85, 214]]) { const s = x > 0 ? -1 : 1; H.rod([x, 0, z(u)], [x, .5, z(u)], .09, W.PLAIN, C.steelD, 8, .07); H.rod([x, .5, z(u)], [x, 3.9, z(u)], .055, W.PLAIN, C.steelD, 7); H.box(Math.min(x, x + s * .95), Math.max(x, x + s * .95), 3.9, 3.99, z(u) - .1, z(u) + .1, W.PLAIN, C.steelD); D.box(Math.min(x + s * .35, x + s * .9), Math.max(x + s * .35, x + s * .9), 3.87, 3.9, z(u) - .08, z(u) + .08, LAMP, hex('#fff2dc'), 'D'); }
  for (let i = 0; i < 30; i++) { const s = r() < .5 ? -1 : 1, v = .62 + r() * .36; L.tuft(s * (5.5 + r() * r() * 12), .02, z(OUT + r() * 29), .45, .2 + r() * .26, Math.floor(r() * 4), [v * .78, v, v * .46], r); }
}

/* ---------- the pieces ---------- */
export const pieces = [
  [0, 50, P => { S.dig(P, d => { front(P, d); floor(d, 12, 50); drain(d, IN, 50); shell(d, IN, 50, () => W.STUCCO, painted); lamps(d, 21, 50); pipe(d, IN, 50); for (const u of [30, 42]) joint(d, u); bike(d, 24.5); stains(d, 22, 50, 7);
    // where the ramp ends a grating right across it
    d.F.floorPic(-3.2, 3.2, 43.2, 43.55, u => base(u) + .016, S.pic('grate'), [.7, .7, .7]); }); HM.towersUp(P); }],
  [50, 112, P => S.dig(P, d => { floor(d, 50, J0); drain(d, 50, 70); shell(d, 50, J0, () => W.STUCCO, painted); fillet(d, 71, 111.2); lamps(d, 50, 110.6); pipe(d, 50, J0); for (const u of [54, 66, 78, 90, 102]) joint(d, u);
    plate(d, 1, 53, 53.5, 1.42, 2.06, 'bell'); d.N.box(X0 - .1, X0, base(56) + 1.45, base(56) + 1.8, d.N.dc - 56.28, d.N.dc - 56, 0, C.paint2, 'FRLTD'); plate(d, -1, 66.4, 68.6, 1.55, 2.2, 'slow'); mirror(d, -3.0, 2.2, 96, 1); bike(d, 58); stains(d, 50, J0, 14); })],
  [112, 170, P => S.dig(P, d => { floor(d, J0, 170); drain(d, J0, 130); court(P, d); tiles(d, J1, 170); fillet(d, 131.2, 171.2); lamps(d, J1 + 1, 170); pipe(d, J1, 170); for (const u of [138, 150, 162]) joint(d, u); mirror(d, 3.0, 2.2, 156, -1); plate(d, -1, 129.4, 131.6, 1.55, 2.2, 'slow'); bike(d, 114.5); })],
  [170, 220, P => S.dig(P, d => { floor(d, 170, OUT); drain(d, 172, OUT); tiles(d, 170, OUT); lamps(d, 170, OUT); pipe(d, 170, OUT); joint(d, 174); plate(d, 1, 172, 172.5, 1.42, 2.06, 'bell'); bike(d, 178);
    // the hand rail, polished by hands: to be ridden
    const { S: K, N } = d; for (let u = RAIL.u; u < RAIL.u + RAIL.len - .1; u += 1.5) { const q = v => [RAIL.x, base(v) + RAIL.h - .04, K.dc - v]; K.rod(q(u), q(Math.min(RAIL.u + RAIL.len, u + 1.5)), .035, GLOSS, hex('#d3d7d7'), 7); N.rod([RAIL.x, base(u + .7) + RAIL.h - .06, N.dc - u - .7], [X0, base(u + .7) + RAIL.h - .16, N.dc - u - .7], .016, 0, C.steelD, 4); } out(P, d); })]
];

/* ---------- light, ceilings, the edge to slide along ---------- */
export const roof = u => u > IN && u < OUT ? u > J0 && u < J1 ? 5.5 : H0 - .06 : undefined;
export const mood = u => u > IN + 1 && u < OUT + 3 ? { k: 1, abs: 1, expo: 1.3, env: .24, hemi: 1.05, tint: 0xf2f1ea, lamp: { gap: 3, y: 2.6, k: 4, far: 10, col: 0xfff3e0 }, ...(u > 160 ? { out: OUT + 3 - u, reach: lerp(120, 460, smooth((u - 160) / 24)) } : { fog: 0x75746d, near: 50, far: 240 }) } : null;
const RAIL = { u: 176, len: 24, x: 2.95, h: .95 };
export const rails = [{ ...RAIL, name: '벽 손잡이', kind: 'steel' }];
export const en = { '벽 손잡이': 'Wall handrail', '맞은편 자전거!': 'Bike coming!' };

/* ---------- what is in the way ---------- */
export const things = {
  bollard: { dim: [.1, .1, .85], n: 1, say: '볼라드에 부딪힘', why: ['볼라드 충돌', '굴다리 입구의 볼라드 사이는 가운데로 지나가세요.'], en: ['Hit a bollard', 'Hit a bollard', 'Go through the middle, between the bollards at the way in.'], make(K) { K.rod([0, 0, 0], [0, .04, 0], .13, 0, HC.zinc, 10); K.rod([0, 0, 0], [0, .84, 0], .06, 0, HC.zinc, 10); K.rod([0, .84, 0], [0, .87, 0], .06, 0, HC.zinc, 10, .03); for (const y of [.52, .68]) K.rod([0, y, 0], [0, y + .08, 0], .064, 0, C.yel, 10); } },
  sandbag: { dim: [.85, .32, .5], n: 2, say: '모래주머니에 걸림', why: ['모래주머니에 걸림', '물막이 모래주머니는 낮아서 뛰어넘을 수 있어요.'], en: ['Tripped on sandbags', 'Tripped on sandbags', 'The sandbags against flooding are low enough to jump.'], make(K, r) { const bag = (x, y, z, w) => { const c = mul(hex('#b9ab86'), .85 + r() * .25), k = K.p.length / 3, n = 8, m = 4; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = i / m * Math.PI, b = j / n * TAU, q = Math.sin(a) ** .55; K.vert(x + Math.cos(a) * w, y + .125 + Math.sin(b) * q * .125, z + Math.cos(b) * q * .2, Math.cos(a) * .5, Math.sin(b) * q, Math.cos(b) * q, c, i, j, 0); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = k + i * (n + 1) + j; K.i.push(a, a + n + 1, a + n + 2, a, a + n + 2, a + 1); } }; bag(-.42, 0, 0, .4); bag(.42, 0, .04, .4); bag(0, .22, .02, .42); bag(-.3, 0, .26, .36); bag(.4, 0, .3, .36); } }
};
const cyclist = (v, off) => ({ ACT, CITY }) => { const g = ACT.cyclist('any', CITY.PROPS && CITY.PROPS.pubbike), face = v > 0 ? 0 : Math.PI; g.rotation.y = face; return { g, t: 'cyclist', why: 'cyclist', v, off, face, path: 1 }; };
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)], sd = () => any([-1, 1]); let s = sd();
  out.push([12.6, 'bollard', -1.25, { turn: 0 }], [12.6, 'bollard', 1.25, { turn: 0 }], [25, 'cups', 0, { n: 4 }]);
  out.push([36, 'cups', -s * 1.7, { n: 4 }]); s = -s; out.push([53, 'own', s * 1.5, { make: cyclist(-3.4, s * 1.5), told: '맞은편 자전거!', toward: 3.4 }], [54, 'cups', -s * 1.8, { n: 4 }]);
  out.push([73, 'sandbag', 0, { turn: 0 }]);   // in the middle, before the corner: over it, or round it
  for (const [u, x, n] of [[79, -2.5, 5], [97, -2.75, 9], [133, 2.4, 5], [153, 2.75, 9]]) out.push([u, 'cups', x, { n, gap: 2.2, y: bank(u, x)[0] }]);   // the outer side of each corner, up the foot of the wall
  s = sd(); out.push([89, 'walk', 1.7, { to: 1, stand: r() < .5 }], [120, 'cups', -s * 1.2, { n: 3 }], [149, r() < .5 ? 'sandbag' : 'walk', -1.7, { to: -1 }]);   // both in the first of a corner, where they are seen from the straight
  s = sd(); out.push([188, 'cups', 2.95, { n: 6, gap: 2.4, y: .95 }], [198, 'own', -1.6, { make: cyclist(-3.2, -1.6), told: '맞은편 자전거!', toward: 3.2 }], [213, 'cups', s * .8, { n: 4 }]); return out;
}
export const folk = [{ u: 13.4, x: 12, y: .15, lo: 9, hi: 30 }, { u: 13, x: -7, y: .15, at: 's' }, { u: 13.6, x: -18, y: .15, lo: -34, hi: -10 }, { u: 215, x: -5.4, y: .05, at: 's' }];
