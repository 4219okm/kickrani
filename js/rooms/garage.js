/* 지하주차장: the car park under the flats. A ramp under a frosted roof drops away between striped walls; down there it is dark, then the eyes come
   round: polished green floor, tubes rushing overhead, cars in their bays between numbered columns. Right at the lifts, over a hump, half a turn down
   the spiral to B2, where it is wet and the lamps only wake as somebody comes, past the barrier and up the long ramp into a white glare: the cafe street. */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { rng } from '../tex.js';
import * as FL from './fleet.js';
import { Space, LIT, TUBE, GLOSS, ART, clamp, lerp, smooth, say, sheet, area, arrow, runner } from './deep.js';
const { G, W, HC, hex, mul } = KIT, R = ROOMS.find(r => r.id === 'garage');
const y0 = u => lineAt(R, u)[1], base = u => u > 126 && u < 132 ? -4.2 : y0(u);   // the floor, without the hump
const HI = 12, IN = 31, OUT = 258, HO = 280, RH = 3.05;   // the frosted roof over the way down, the lid of the car park, the roof over the way up; how high those roofs are over the street
const H = 3.15, BEAM = 2.74, LAMP = 2.6, STEP = 5.4, FIRST = 5, TUBEL = 2.5, WX = 3.78;   // over the floor: the slab, the beams, the lamps; from lamp to lamp; the ramps' walls
const C = {
  aisle: hex('#9aa39e'), bayB: hex('#3f8262'), bayC: hex('#55718c'), bayD: hex('#6b7076'), line: hex('#e3c13a'), white: hex('#d9dad4'), wall: hex('#c4c8c2'), low: { B: hex('#4d8f72'), C: hex('#c9793a'), D: hex('#3f6ea3') }, ceil: hex('#a5a7a3'), beam: hex('#b4b6b1'), conc: hex('#8d8d89'), red: hex('#a83428'), blue: hex('#3b6ea5'), duct: hex('#a9b0b3'), tray: hex('#6b7276'), yel: hex('#e0b52a'), blk: hex('#1c1d1f'), ramp: hex('#9b5a48'), rampB: hex('#86493a'), tube: [.93, 1, 1], glass: hex('#0d1215'), lamp: hex('#c9cdd0'), steel: hex('#8d9698')
};
const BG = { B: '#2f7d5c', C: '#d9772e', D: '#2c66a8' };

/* ---------- the room's picture: 1024 x 1024 ---------- */
const art = []; { let i = 0; for (const z of 'BCD') for (let n = 1; n <= 5; n++, i++) art.push([z + n, (i % 10) * 100, Math.floor(i / 10) * 130, 100, 130, (g, w, h) => { sheet(g, w, h, BG[z]); say(g, z, w / 2, h * .3, 66, '#fff', { w: 900 }); say(g, n, w / 2, h * .74, 62, '#fff', { w: 900 }); }]); }
const way = (name, x, a) => [name, x, 312, 256, 64, (g, w, h) => { sheet(g, w, h, '#f0f2ee'); g.fillStyle = '#1d7a46'; g.fillRect(0, 0, 74, h); arrow(g, 37, h / 2, 46, a, '#fff'); say(g, '나가는 곳', 164, 26, 34, '#20262a', { w: 900 }); say(g, 'WAY OUT', 164, 51, 16, '#5a646a'); }];
art.push(['haz', 512, 132, 512, 32, (g, w, h) => { sheet(g, w, h, '#e3b62a'); for (let i = -1; i < 9; i++) area(g, '#191a1b', [[i * 64, h], [i * 64 + 32, h], [i * 64 + 64, 0], [i * 64 + 32, 0]]); }],
  ['bend', 512, 166, 256, 94, (g, w, h) => { sheet(g, w, h, '#b3261d'); for (let i = 0; i < 3; i++) area(g, '#f4f2ec', [[i * 84 + 58, 8], [i * 84 + 84, 8], [i * 84 + 44, h / 2], [i * 84 + 84, h - 8], [i * 84 + 58, h - 8], [i * 84 + 18, h / 2]]); }],
  ['title', 0, 262, 512, 96, (g, w, h) => { sheet(g, w, h, '#1f4fa0'); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(14, 14, 68, 68, 12); g.fill(); say(g, 'P', 48, 49, 62, '#1f4fa0', { w: 900 }); say(g, '지하주차장', 268, 40, 50, '#fff', { w: 900 }); say(g, '입구 IN', 268, 79, 20, '#cfe0ff'); area(g, '#ffd23f', [[438, 30], [488, 30], [463, 70]]); }],
  ['limit', 512, 262, 512, 48, (g, w, h) => { sheet(g, w, h, '#e3b62a'); for (const s of [0, 1]) for (let i = 0; i < 3; i++) area(g, '#191a1b', [[s * 400 + i * 44, h], [s * 400 + i * 44 + 20, h], [s * 400 + i * 44 + 42, 0], [s * 400 + i * 44 + 22, 0]]); say(g, '높이제한 2.3m', w / 2, h / 2, 34, '#191a1b', { w: 900 }); }],
  ['exit', 768, 166, 256, 94, (g, w, h) => { sheet(g, w, h, '#0f8a4b'); runner(g, 48, h / 2, 78, '#f1fff6', '#0f8a4b'); say(g, '비상구', 166, 36, 40, '#f1fff6', { w: 900 }); say(g, 'EXIT', 166, 72, 24, '#f1fff6'); }],
  way('outR', 512, Math.PI / 2), way('outL', 768, -Math.PI / 2),
  ['b1', 0, 360, 256, 256, (g, w, h) => { sheet(g, w, h, '#2f7d5c'); area(g, '#3f9a73', [[0, 0], [w, 0], [0, h * .9]]); say(g, 'B1', w / 2, h * .5, 170, '#f3f6f1', { w: 900 }); say(g, '지하 1층', w / 2, h * .87, 34, '#cfe8db'); }],
  ['b2', 256, 360, 256, 256, (g, w, h) => { sheet(g, w, h, '#2c66a8'); area(g, '#3b7ec6', [[w, 0], [w, h * .8], [0, 0]]); say(g, 'B2', w / 2, h * .5, 170, '#f1f5fa', { w: 900 }); say(g, '지하 2층', w / 2, h * .87, 34, '#cfdff2'); }],
  ['slow', 512, 378, 128, 192, (g, w, h) => { sheet(g, w, h, '#9aa39e'); g.lineWidth = 9; g.strokeStyle = '#f0f0ea'; g.beginPath(); g.ellipse(w / 2, h / 2, 54, 84, 0, 0, 7); g.stroke(); say(g, '10', w / 2, h / 2, 76, '#f0f0ea', { w: 900 }); }],
  ['go', 640, 378, 128, 192, (g, w, h) => { sheet(g, w, h, '#9aa39e'); g.translate(w / 2, h / 2); g.scale(1, 1.3); arrow(g, 0, 0, 130, 0, '#f0f0ea'); }],
  ['lift', 768, 378, 256, 128, (g, w, h) => { sheet(g, w, h, '#2b2520'); g.fillStyle = '#ffe2ae'; g.fillRect(6, 6, w - 12, h - 12); say(g, '101동 출입구', w / 2, 48, 44, '#3a2a1a', { w: 900 }); say(g, '승강기 ELEVATOR', w / 2, 94, 24, '#6a5236'); }],
  ['wash', 768, 508, 256, 72, (g, w, h) => { sheet(g, w, h, '#1b9ac0'); say(g, '세차장', w * .56, h / 2, 48, '#fff', { w: 900 }); g.fillStyle = '#fff'; for (const [x, y, r] of [[36, 44, 13], [54, 24, 9], [66, 50, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }],
  ['bike', 512, 572, 256, 60, (g, w, h) => { sheet(g, w, h, '#23363f'); say(g, '자전거 보관소', w / 2, h / 2, 34, '#e9f1f2'); }],
  ['cctv', 768, 582, 128, 128, (g, w, h) => { sheet(g, w, h, '#f2d23c'); say(g, 'CCTV', w / 2, 38, 38, '#1c1c1c', { w: 900 }); say(g, '녹화 중', w / 2, 84, 28, '#1c1c1c'); }],
  ['fire', 896, 582, 128, 160, (g, w, h) => { sheet(g, w, h, '#b3221a'); g.strokeStyle = '#7d130d'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); say(g, '소화전', w / 2, 44, 34, '#fff', { w: 900 }); for (const [r, c] of [[15, '#ffdedb'], [11, '#ff5a48']]) { g.fillStyle = c; g.beginPath(); g.arc(w / 2, 96, r, 0, 7); g.fill(); } }],
  ['door', 0, 618, 128, 256, (g, w, h) => { sheet(g, w, h, '#7d8790'); g.strokeStyle = '#4d545a'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h); g.fillStyle = '#f4f4f0'; g.fillRect(26, 60, 76, 30); say(g, '전기실', w / 2, 75, 24, '#a32018', { w: 900 }); area(g, '#e8c22d', [[64, 100], [90, 144], [38, 144]]); say(g, '!', 64, 128, 30, '#222'); g.fillStyle = '#c9ced2'; g.fillRect(100, 140, 14, 34); }],
  ['door2', 128, 618, 128, 256, (g, w, h) => { sheet(g, w, h, '#5f6f63'); g.strokeStyle = '#38423b'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h); g.fillStyle = '#f4f4f0'; g.fillRect(26, 60, 76, 30); say(g, '기계실', w / 2, 75, 24, '#22303a', { w: 900 }); g.fillStyle = '#c9ced2'; g.fillRect(100, 140, 14, 34); g.fillStyle = '#4c584f'; for (let i = 0; i < 6; i++) g.fillRect(24, 190 + i * 9, 80, 4); }],
  ...['12가 3456', '37나 8021', '204다 6175'].map((t, i) => ['pl' + i, 256 + i * 170, 634, 168, 38, (g, w, h) => { sheet(g, w, h, '#eceae2'); g.strokeStyle = '#33363a'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); say(g, t, w / 2, h / 2, 28, '#1b1c1e'); }]),
  ['tag', 256, 674, 256, 40, (g, w, h) => { sheet(g, w, h, '#f1f2ee'); say(g, '천천히 · 전조등을 켜세요', w / 2, h / 2, 20, '#b32a20'); }],
  ['pub', 512, 674, 256, 160, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#7fc3dc'); q.addColorStop(1, '#f4d9a0'); g.fillStyle = q; g.fillRect(0, 0, w, h); area(g, '#4b7f5a', [[0, h], [0, 96], [60, 60], [120, 100], [190, 52], [w, 104], [w, h]]); area(g, '#2f5f45', [[0, h], [0, 126], [90, 104], [170, 134], [w, 112], [w, h]]); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(206, 34, 15, 0, 7); g.fill(); }],
  ['mir', 896, 744, 128, 128, (g, w, h) => { sheet(g, w, h, '#4a5357'); area(g, '#7d8582', [[0, 0], [w, 0], [w, 52], [78, 60], [50, 60], [0, 52]]); area(g, '#8c5a45', [[44, 66], [84, 66], [128, 128], [0, 128]]); area(g, '#c3c7c1', [[0, 44], [48, 58], [48, 72], [0, 96]]); area(g, '#b5bab4', [[w, 44], [80, 58], [80, 72], [w, 96]]); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 4); g.quadraticCurveTo(56, 34, 62, 56); g.moveTo(90, 4); g.quadraticCurveTo(72, 34, 66, 56); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(38, 34, 20, 11, -.6, 0, 7); g.fill(); }],
  ['tank', 768, 744, 128, 128, (g, w, h) => { sheet(g, w, h, '#dfe2de'); say(g, '저수조', w / 2, 44, 36, '#22557f', { w: 900 }); say(g, '관계자 외', w / 2, 82, 20, '#444'); say(g, '출입금지', w / 2, 105, 20, '#a32018'); }]);

/* ---------- its lamps ---------- */
const S = new Space({ id: 'garage', art: { size: 1024, list: art }, ground: base, head: 1.5, reach: 10, rows: [[-1.75, .035, STEP, TUBEL / STEP, FIRST - TUBEL / 2], [1.75, .035, STEP, TUBEL / STEP], [-12.2, .035, STEP, TUBEL / STEP]], rowH: LAMP, rowK: 5, sense: [199, 246, .1], cell: STEP, dayCol: [2.5, 2.55, 2.5],
  shiny: () => true,
  amb(x, yr, u, nx, ny, nz, o) { const far = clamp((Math.abs(x) - 9) / 14, 0, 1), k = (ny < -.5 ? .13 : ny > .5 ? .055 : .062) * (1 - .35 * far) * (u > 198 && u < 232 ? .55 : 1), a = Math.abs(ny) < .7 ? 1 - .5 * Math.exp(-yr * 2.6) - .2 * Math.exp(-(H - yr) * 3) : 1; o[0] = k * a * .92; o[1] = k * a; o[2] = k * a * 1.02; },
  // how much of the day reaches down the two ramps: through their frosted sides, and a little way under the lid
  day(x, yr, u, nx, ny, nz) {
    if (u < IN) return u < HI ? .5 : (ny > .5 ? .3 : ny < -.5 ? .26 : .3) * (.55 + .45 * smooth((IN - u) / 9));
    if (u > OUT) return (ny > .5 ? .36 : ny < -.5 ? .09 : .17) * (.8 + .6 * smooth((u - OUT) / 20));
    const f = ny > .5 ? .3 : ny < -.5 ? .05 : nz > .5 ? .3 : .16; return u < 120 ? f * Math.exp(-(u - IN) / 3.6) : (ny > .5 ? .5 : ny < -.5 ? .16 : nz < -.5 ? .4 : nz > .5 ? .04 : .34) * Math.exp(-(OUT - u) / 7);
  } });
const TUBES = []; {
  const r = rng(77), put = (x, u, c) => { TUBES.push([x, u, c]); const Y = base(u) + LAMP, L = TUBEL / 2; S.lamp([x, Y, u - L], [x, Y, u + L], [1.18 * c, 1.27 * c, 1.27 * c], 10, .12); };
  for (let u = FIRST + STEP * 6; u < OUT - 6; u += STEP) { if (u > 145 && u < 197) { put(0, u, 1.15); continue; } for (const x of [-1.75, 1.75]) put(x, u, u < 44 || u > 230 ? .8 : 1); if (u > 44 && u < 84 || u > 110 && u < 144) put(-12.2, u, r() < .2 ? .25 : .8); }
  for (const x of [5.4, 7, 8.6]) S.lamp([x, -1.9, 85], null, [1.5, 1.05, .6], 9);   // the lift lobby and the car wash shine out of their corners
  S.lamp([6.4, -1.5, 115.5], [6.4, -1.5, 124], [1.5, 1.75, 1.85], 9, .2); S.lamp([8.4, -1.5, 115.5], [8.4, -1.5, 124], [1.3, 1.5, 1.6], 8, .2);
}

/* ---------- the cars in their bays ---------- */
const TYPE = [   // length, width, height, the foot of the windscreen, the roof's front and back, the foot of the rear window, how high bonnet, belt and tail are
  { L: 4.75, W: 1.86, H: 1.46, ws: .92, rf: .12, rb: -1.0, rw: -1.72, bo: [.7, .93], ta: [1.03, .98] },
  { L: 4.6, W: 1.88, H: 1.68, ws: 1.02, rf: .3, rb: -1.72, rw: -2.08, bo: [.86, 1.05], ta: [1.08, 1.0] },
  { L: 3.62, W: 1.6, H: 1.52, ws: .98, rf: .32, rb: -1.3, rw: -1.62, bo: [.72, .95], ta: [.98, .9] },
  { L: 5.0, W: 1.95, H: 1.93, ws: 1.78, rf: .95, rb: -2.25, rw: -2.42, bo: [.86, 1.1], ta: [1.14, 1.1] } ];
const PAINT = ['#d9dad8', '#d9dad8', '#a9adb0', '#5a6066', '#1a1c1f', '#1a1c1f', '#23344f', '#7c1f1c', '#c9c2ae', '#3f5b52', '#86a3b5'].map(v => hex(v));
// one car at frame f (its front looks out of it), c its paint; o.far: only seen from a distance; o.rev: its lamps say that it backs out
export function car(K, N, f, t, c, o = {}) {
  const T = TYPE[t], l = T.L / 2, w = T.W / 2, P = W.PLAIN, Gl = GLOSS + P, dark = hex('#17191b'), M = N || K, was = [K.at, N && N.at]; K.at = f; if (N) N.at = f;
  // the body: rings one over the other, the plan of the car round at its corners
  const half = [[0, l], [w * .6, l - .04], [w - .13, l - .17], [w - .02, l - .55], [w, l * .3], [w, -l * .3], [w - .02, -l + .5], [w - .12, -l + .14], [w * .6, -l + .02], [0, -l]], ring = [...half, ...half.slice(1, -1).reverse().map(([x, z]) => [-x, z])], m = ring.length;
  const NR = ring.map((p, i) => { const a = ring[(i + m - 1) % m], b = ring[(i + 1) % m], x = a[1] - b[1], z = b[0] - a[0], q = Math.hypot(x, z); return [x / q, z / q]; });
  const top = z => z > T.ws ? lerp(T.bo[1], T.bo[0], smooth((z - T.ws) / (l - T.ws)) ** 1.4) : z < T.rw ? lerp(T.ta[0], T.ta[1], (T.rw - z) / Math.max(.1, l + T.rw)) : lerp(T.ta[0], T.bo[1], (z - T.rw) / (T.ws - T.rw));
  const LV = o.far ? [[.2, .06, -.5, 1], [.55, 0, .02, 0], [1, .07, .5, 0]] : [[.19, .09, -.6, 1], [.33, .01, -.1, 1], [.36, 0, 0, 0], [.6, 0, .05, 0], [.9, .015, .25, 0], [1, .075, .85, 0]], rows = [];
  for (const [h, inn, ny, dk] of LV) { rows.push(K.p.length / 3); ring.forEach(([x, z], i) => { const [nx, nz] = NR[i], q = Math.sqrt(1 - ny * ny), y = h <= .36 ? h : lerp(.36, top(z), (h - .36) / .64); K.vert(x - nx * inn, y, z - nz * inn, nx * q, ny, nz * q, dk ? dark : c, 0, y, Gl); }); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < m; i++) { const a = rows[j] + i, b = rows[j] + (i + 1) % m, d = rows[j + 1] + i, e = rows[j + 1] + (i + 1) % m; K.i.push(a, b, e, a, e, d); }
  // bonnet, roof and boot between its left and its right; zs from the front back
  const lid = (zs, X, Y, cr, col) => { const k = K.p.length / 3; zs.forEach((z, i) => { const p = zs[Math.max(0, i - 1)], q = zs[Math.min(zs.length - 1, i + 1)], dy = (Y(p) - Y(q)) / (p - q || 1), n = 1 / Math.hypot(1, dy); for (const s of [-1, 0, 1]) K.vert(s * X(z), Y(z) + (s ? 0 : cr), z, s * .22, n * .97, -dy * n, col, z, s, Gl); }); for (let i = 0; i < zs.length - 1; i++) for (const s of [0, 1]) { const a = k + i * 3 + s, b = a + 3; K.i.push(a, a + 1, b + 1, a, b + 1, b); } };
  const wx = z => { for (let i = 1; i < half.length; i++) if (z >= half[i][1]) { const a = half[i - 1], b = half[i]; return lerp(a[0], b[0], (a[1] - z) / (a[1] - b[1] || 1)) - .07; } return w * .5; };
  lid([l - .07, ...half.filter(p => p[1] > T.ws && p[1] < l - .1 && !o.far).map(p => p[1]), T.ws - .1], wx, top, .045, c); if (T.rw > -l + .35) lid([T.rw + .1, ...half.filter(p => p[1] < T.rw && p[1] > -l + .1 && !o.far).map(p => p[1]), -l + .08], wx, top, .03, c);
  // the cabin: dark glass between its pillars, the roof over it
  const wb = w - .1, wr = w * .7, hb = top(T.ws), hr = top(T.rw), y1 = T.H - .07, gl = C.glass, q4 = (a, b, d, e, col, L = Gl, k = K) => k.quad(a, b, d, e, L, col);
  q4([-wb + .06, hb, T.ws], [wb - .06, hb, T.ws], [wr, y1, T.rf], [-wr, y1, T.rf], gl); q4([wb - .06, hr, T.rw], [-wb + .06, hr, T.rw], [-wr, y1, T.rb], [wr, y1, T.rb], gl);
  for (const s of [-1, 1]) {
    const A = [s * wb, hb, T.ws - .02], B = [s * wb, hr, T.rw + .02], D = [s * wr, y1, T.rb], E = [s * wr, y1, T.rf], four = (a, b, d, e, col) => s > 0 ? q4(a, b, d, e, col) : q4(b, a, e, d, col); four(A, B, D, E, gl); if (o.far) continue;   // (its small parts: only close by, and not in the floor)
    const v = (p, q, t) => p.map((a, i) => lerp(a, q[i], t) + (i ? 0 : s * .012)), bar = (t0, t1, u0, u1) => { const a = v(A, B, t0), b = v(A, B, t1), e = v(E, D, u1), g = v(E, D, u0); s > 0 ? q4(a, b, e, g, c, Gl, M) : q4(b, a, g, e, c, Gl, M); }; for (const z of [T.ws - .25, -.28, -1.12]) { const p = (y, e) => [s * (w + .004), y, z + e * s * .012]; q4(p(.42, 1), p(.42, -1), p(hb - .1, -1), p(hb - .1, 1), hex('#33373b'), P, M); } bar(-.01, .035, -.03, .03); bar(.44, .475, .4, .445); bar(.86, 1.01, .84, 1.02);
  }
  lid([T.rf + .03, lerp(T.rf, T.rb, .5), T.rb - .03], () => wr + .03, z => y1 + .05 * (1 - Math.abs((z - (T.rf + T.rb) / 2) / (T.rf - T.rb)) * 1.6), .035, c);
  const disc = (x, y, z, s, r, n, col, L = P, y9 = -9, J = K) => { const k = J.p.length / 3; J.vert(x, y, z, s, 0, 0, col, 0, 0, L); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; J.vert(x, Math.max(y9, y + Math.sin(a) * r), z + Math.cos(a) * r, s, 0, 0, col, 0, 0, L); } for (let i = 1; i <= n; i++) s > 0 ? J.i.push(k, k + i + 1, k + i) : J.i.push(k, k + i, k + i + 1); };
  for (const s of [-1, 1]) for (const z of [l - .86, -l + .84]) { const mi = K.mir; K.mir = 0; if (o.far) { disc(s * (w + .01), .34, z, s, .34, 7, dark); K.mir = mi; continue; } disc(s * (w + .004), .36, z, s, .41, 9, hex('#0b0c0d'), P, .19); K.mir = mi; disc(s * (w + .012), .325, z, s, .325, 10, hex('#1b1c1e')); disc(s * (w + .02), .325, z, s, .215, 9, hex('#9aa0a4'), Gl, -9, M); disc(s * (w + .026), .325, z, s, .06, 6, hex('#3a3d40'), P, -9, M); }
  // its face and its back
  const strip = (i0, i1, ya, yb, col, L = Gl) => { for (const s of [-1, 1]) { const p = (q, y) => [s * (q[0] + .012), y, q[1] + Math.sign(q[1]) * .014], a = half[i0], b = half[i1]; s * (a[1] > 0 ? 1 : -1) > 0 ? q4(p(a, ya), p(b, ya), p(b, yb), p(a, yb), col, L) : q4(p(b, ya), p(a, ya), p(a, yb), p(b, yb), col, L); } };
  const h1 = top(l - .1), h2 = top(-l + .1), rd = hex('#7d1a14'); strip(1, 2, h1 - .2, h1 - .08, C.lamp); strip(2, 3, h1 - .19, h1 - .08, C.lamp); strip(7, 8, h2 - .24, h2 - .09, o.rev ? [.9, .06, .04] : rd, o.rev ? LIT + P : Gl); strip(6, 7, h2 - .24, h2 - .09, rd);
  if (o.rev) for (const s of [-1, 1]) q4([s * .5 + .15, h2 - .4, -l - .03], [s * .5 - .15, h2 - .4, -l - .03], [s * .5 - .15, h2 - .28, -l - .03], [s * .5 + .15, h2 - .28, -l - .03], [1, 1, 1], TUBE + P);
  if (!o.far) {
    q4([-w * .5, .36, l + .008], [w * .5, .36, l + .008], [w * .54, h1 - .14, l + .008], [-w * .54, h1 - .14, l + .008], hex('#0e0f11')); const p = S.pic('pl' + (o.n || 0) % 3), py = T.ta[1] - .42; M.pic([-.26, .42, l + .02], [.26, .42, l + .02], [.26, .53, l + .02], [-.26, .53, l + .02], p); M.pic([.26, py, -l - .012], [-.26, py, -l - .012], [-.26, py + .11, -l - .012], [.26, py + .11, -l - .012], p);
    for (const s of [-1, 1]) (N || K).box(s * (w + .09) - .09, s * (w + .09) + .09, T.bo[1] + .02, T.bo[1] + .15, T.ws - .42, T.ws - .3, Gl, c, 'FBRLTD');
  }
  K.at = was[0]; if (N) N.at = was[1];
}
// where they stand: three bays between two columns, some free
const COLS = { 1: [47.3, 55.4, 63.5, 71.6, 79.7], 2: [110.6, 118.7, 126.8, 134.9, 143] }, CARS = []; {
  const r = rng(4711), put = (s, x, u, o = {}) => { const q = r(), t = o.t ?? (q < .36 ? 0 : q < .74 ? 1 : q < .88 ? 2 : 3), L = TYPE[t].L; CARS.push({ s, x: s * (x + L / 2 + r() * .25), u: u + (r() - .5) * .16, t, c: PAINT[Math.floor(r() * PAINT.length)], nose: r() < .45, n: Math.floor(r() * 3), ...o }); S.dark.push([s * (x + L / 2 + .1), u, L / 2 - .15, TYPE[t].W / 2 - .12, .86]); };
  for (const [k, list] of Object.entries(COLS)) list.slice(0, -1).forEach(c => { for (let b = 0; b < 3; b++) { const u = c + 1.55 + b * 2.5;
    if (k === '1' && u > 55 && !(u > 74 && u < 78) && r() < .8) put(1, 4.55, u);
    if (r() < .74) put(-1, 4.55, u); if (r() < .7) put(-1, 15.4, u, { far: 1 }); } });
  put(1, 4.8, 119.8, { t: 1, c: hex('#23344f'), nose: true });   // the one being washed
  put(1, 4.6, 129.6); put(1, 4.6, 137.6, { t: 2, c: hex('#c9c2ae') }); put(1, 4.6, 140.2); put(-1, 4.6, 205.6, { t: 1, cover: 1 }); put(1, 4.6, 214.2); put(-1, 4.6, 216.8); put(-1, 4.6, 219.4, { t: 2 });
}
const REV = { u: 76.6, from: 7.1, to: 4.6 };   // the bay somebody is just leaving

/* ---------- parts ---------- */
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), tint = (c, j, i) => mul(c, .93 + ((i * 5 + j) % 4) * .035);
// slanting stripes in two colours on a wall along the way (s: 1 on the right), h0..h1 over Y(u)
function stripes(K, s, x, u0, u1, h0, h1, Y, w = .55, L = W.PLAIN) { const n = Math.round((u1 - u0) / w), sl = .3, p = (u, h) => [x, Y(u) + h, K.dc - u]; for (let i = 0; i < n; i++) { const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), c = i % 2 ? C.yel : C.blk, q = Math.min(u1, a + sl), e = Math.min(u1, b + sl); s > 0 ? K.quad(p(b, h0), p(a, h0), p(q, h1), p(e, h1), L, c) : K.quad(p(a, h0), p(b, h0), p(e, h1), p(q, h1), L, c); } }
// a wall along the way, painted in bands: list [[height, colour of the band under it], ...]
function bands(d, s, x, u0, u1, list, o = {}) { const ys = [0, ...list.map(v => v[0])].map(h => [x, h]), cs = list.map(v => v[1]); d.S.run(u0, u1, s > 0 ? ys : ys.reverse(), o.layer ?? W.CONC, j => cs[s > 0 ? j : cs.length - 1 - j], { step: o.step || 1.35, Y: base }); }
const storey = low => [[.12, mul(low, .45)], [1.2, low], [1.28, C.white], [2.1, C.wall], [H, mul(C.wall, .96)]];
// the same across the way
function facing(d, x0, x1, u, y, list, L = W.CONC) { const n = Math.max(1, Math.ceil((x1 - x0) / 2.6)), z = d.S.dc - u; let h = 0; for (const [q, c] of list) { for (let i = 0; i < n; i++) d.S.quad([lerp(x0, x1, i / n), y + h, z], [lerp(x0, x1, (i + 1) / n), y + h, z], [lerp(x0, x1, (i + 1) / n), y + q, z], [lerp(x0, x1, i / n), y + q, z], L, c); h = q; } }
function floor(d, u0, u1, xs, col, o = {}) { d.F.wet = o.wet ?? .4; d.F.run(u0, u1, xs.map(x => [x, 0]), o.layer ?? G.GRAIN, col, { step: o.step || 1.35, Y: y0 }); }
function ceiling(d, u0, u1, a, b, h = H, step = 2.7) { d.S.run(u0, u1, span(b, a, Math.max(2, Math.round((b - a) / 2.2))).map(x => [x, h]), W.CONC, (j, i) => mul(C.ceil, .82 + ((j * 7 + i * 3) % 5) * .05), { step, Y: base }); }
function beam(d, u, a, b, h = BEAM, hz = .28) { const { S: K } = d, y = base(u), n = Math.max(1, Math.round((b - a) / 2.4)); for (let i = 0; i < n; i++) K.box(lerp(a, b, i / n), lerp(a, b, (i + 1) / n), y + h, y + H + .05, K.dc - u - hz, K.dc - u + hz, W.CONC, C.beam, 'FD'); }
function column(d, x, u, name, zone, hx = .36) {
  const { S: K, N } = d, y = base(u), low = hex(BG[zone]), z = K.dc - u, s = x > 0 ? 1 : -1, E = hx + .012, p = S.pic(name);
  K.post(x, u, hx, hx, [y, y + .12, y + .8, y + 1.5, y + 2.2, y + H], W.PLAIN, [mul(low, .4), low, low, C.wall, mul(C.wall, .92)], x > 0 ? 'FL' : 'FR');
  K.signPic(x - hx, x + hx, y + 1.34, y + 2.24, u - E, p); s > 0 ? K.pic([x - E, y + 1.34, z - hx], [x - E, y + 1.34, z + hx], [x - E, y + 2.24, z + hx], [x - E, y + 2.24, z - hx], p) : K.pic([x + E, y + 1.34, z + hx], [x + E, y + 1.34, z - hx], [x + E, y + 2.24, z - hx], [x + E, y + 2.24, z + hx], p);
  for (let i = 0; i < 4; i++) { const a = y + .1 + i * .28, X = x - s * hx; N.box(X - .035, X + .035, a, a + .28, z + hx - .1, z + hx + .035, W.PLAIN, i % 2 ? C.blk : C.yel, 'FRL'); }   // the padding on its corner toward the aisle
}
function tubes(d, a, b) { const { S: K } = d, l = TUBEL / 2, e = .035; for (const [x, u, c] of TUBES) if (u >= a && u < b) { const y = base(u) + LAMP, z = K.dc - u, sl = (base(u + l) - base(u - l)) / 2, v = mul(C.tube, c > .5 ? 1 : .12), p = (X, Y, s) => [x + X, y + Y + s * sl, z - s * l]; K.quad(p(-e, -e, 1), p(e, -e, 1), p(e, -e, -1), p(-e, -e, -1), TUBE, v); K.quad(p(-e, -e, -1), p(e, -e, -1), p(e, e, -1), p(-e, e, -1), TUBE, v); K.quad(p(e, -e, -1), p(e, -e, 1), p(e, e, 1), p(e, e, -1), TUBE, v); K.quad(p(-e, -e, 1), p(-e, -e, -1), p(-e, e, -1), p(-e, e, 1), TUBE, v); } }
const channel = (d, x, a, b, h = LAMP + .04) => d.S.run(a, b, [[x + .05, h + .08], [x + .05, h], [x - .05, h], [x - .05, h + .08]], W.PLAIN, hex('#c9ccca'), { step: a >= 84 && b <= 197 ? 1.3 : 5.4, Y: base });   // what the tubes hang from
// a round pipe along the way, a square duct with its flanges, one across the way
const pipe = (d, x, h, a, b, r, c, n = r < .07 ? 4 : 6) => d.S.run(a, b, Array.from({ length: n + 1 }, (_, i) => { const t = -i / n * 6.2832; return [x + Math.cos(t) * r, h + Math.sin(t) * r]; }), r > .055 ? GLOSS : 0, c, { step: 2.7, Y: base, round: 1 });
const duct = (d, x0, x1, h0, h1, a, b) => { d.S.run(a, b, [[x1, h1], [x1, h0], [x0, h0], [x0, h1]], GLOSS, C.duct, { step: 2.7, Y: base }); for (let u = a + 1.35; u < b; u += 2.7) { d.N.run(u - .03, u + .03, [[x1 + .04, h1], [x1 + .04, h0 - .04], [x0 - .04, h0 - .04], [x0 - .04, h1]], W.PLAIN, mul(C.duct, .6), { step: 1, Y: base }); d.N.quad([x0 - .04, base(u) + h0 - .04, d.N.dc - u + .03], [x1 + .04, base(u) + h0 - .04, d.N.dc - u + .03], [x1 + .04, base(u) + h1, d.N.dc - u + .03], [x0 - .04, base(u) + h1, d.N.dc - u + .03], W.PLAIN, mul(C.duct, .6)); } };
function across(d, u, x0, x1, h0, h1, hz, o = {}) { const y = base(u), { S: K, N } = d; K.box(x0, x1, y + h0, y + h1, K.dc - u - hz, K.dc - u + hz, o.L ?? GLOSS, o.c || C.duct, 'FD'); if (o.haz) K.signPic(-3.2, 3.2, y + h0 + .02, y + h0 + .22, u - hz - .01, S.pic('haz')); for (let x = x0 + 1; x < x1; x += 2.4) N.box(x - .03, x + .03, y + h0 - .04, y + h1, K.dc - u - hz - .03, K.dc - u + hz + .03, W.PLAIN, mul(o.c || C.duct, .6), 'FDRL'); }
// a sign that hangs over the aisle, lit
function hung(d, x0, x1, h0, h1, u, name) { const y = base(u), { S: K, N } = d, z = K.dc - u; K.signPic(x0, x1, y + h0, y + h1, u, S.pic(name), [1, 1, 1], LIT); K.box(x0 - .03, x1 + .03, y + h1, y + h1 + .04, z - .1, z + .01, W.PLAIN, C.blk, 'FD'); K.box(x0 - .03, x1 + .03, y + h0 - .03, y + h0, z - .1, z + .01, W.PLAIN, C.blk, 'FD'); for (const x of [x0 + .15, x1 - .15]) N.rod([x, y + h1, z - .04], [x, y + H, z - .04], .012, W.PLAIN, C.blk, 3); }
const paint = (d, x0, x1, u0, u1, c, wet = .3) => { d.F.wet = wet; d.F.run(u0, u1, [[x0, .006], [x1, .006]], G.GRAIN, c, { step: u0 >= 84 && u1 <= 197 ? 1 : 2.7, Y: y0 }); };
const lines = (d, s, a, b, x0, x1, us) => { for (const u of us) if (u > a && u < b) paint(d, Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), u - .055, u + .055, C.line); };
const mark = (d, x, u, w, l, name) => { d.F.wet = .4; d.F.floorPic(x - w / 2, x + w / 2, u, u + l, v => base(v) + .008, S.pic(name)); };
const skids = (d, list) => { for (const [x, u, l] of list) { paint(d, x, x + .15, u, u + l, mul(C.aisle, .55)); paint(d, x + 1.25, x + 1.4, u + .4, u + l + .6, mul(C.aisle, .6)); } };
function sprinkler(d, x, a, b) { pipe(d, x, 2.98, a, b, .035, C.red, 5); for (let u = Math.ceil(a / 2.7) * 2.7; u < b; u += 2.7) { const z = d.N.dc - u, y = base(u); d.N.rod([x, y + 2.94, z], [x, y + 2.8, z], .014, W.PLAIN, HC.zinc, 4); d.N.rod([x, y + 2.8, z], [x, y + 2.79, z], .035, W.PLAIN, HC.zinc, 6); } }
function dome(d, x, u) { const y = base(u) + BEAM, z = d.N.dc - u; d.N.rod([x, y - .05, z], [x, y, z], .1, W.PLAIN, C.white, 8); d.N.rod([x, y - .14, z], [x, y - .05, z], .04, GLOSS, hex('#101214'), 8, .085); }
function mirror(d, x, u, s) {   // round, on its arm; the hall in little
  const { S: K } = d, z = K.dc - u, y = base(u) + 2.2, r = .44, n = 16, cs = Math.cos(s * .7), sn = Math.sin(s * .7), p = S.pic('mir'), k = K.p.length / 3, put = (t, q, c, col, L) => { const a = Math.cos(t) * q, b = Math.sin(t) * q; K.vert(x + a * cs + c * sn, y + b, z - a * sn + c * cs, sn, 0, cs, col, lerp(p[0], p[2], .5 + a / r / 2), lerp(p[1], p[3], .5 - b / r / 2), L); };
  put(0, 0, .1, [.62, .66, .66], ART + LIT); for (const [q, c, col, L] of [[r, .03, [.5, .54, .54], ART + LIT], [r, .03, C.yel, 0], [r + .07, 0, mul(C.yel, .8), 0]]) for (let i = 0; i <= n; i++) put(i / n * 6.2832, q, c, col, L); const a = k + 1, b = a + n + 1, e = b + n + 1; for (let i = 0; i < n; i++) K.i.push(k, a + i, a + i + 1, b + i, e + i, e + i + 1, b + i, e + i + 1, b + i + 1); K.rod([x - s * .1, y + .3, z - .05], [x - s * .1, y + .9, z - .05], .03, 0, C.steel, 5);
}
function mesh(d, x, u0, u1, y, h, s, gr = C.steel) { const { S: K, N } = d, z = u => K.dc - u, f = s > 0 ? 'L' : 'R'; for (const u of [u0, (u0 + u1) / 2, u1]) K.box(x - .03, x + .03, y, y + h, z(u) - .03, z(u) + .03, GLOSS, gr, 'F' + f); for (const q of [.1, h / 2, h - .04]) K.box(x - .02, x + .02, y + q, y + q + .04, z(u1), z(u0), GLOSS, gr, f + 'TD'); for (let u = u0 + .3; u < u1; u += .3) N.box(x - .006, x + .006, y + .1, y + h, z(u) - .006, z(u) + .006, W.PLAIN, gr, 'F' + f); }   // a fence of wire along the way
function bike(K, x, u, y, c) { const z = K.dc - u, k = hex('#1c1d1f'), wheel = cx => { const n = 10; for (let i = 0; i < n; i++) { const q = (t, r) => [cx + Math.cos(t) * r, y + .34 + Math.sin(t) * r, z], a = i / n * 6.283, b = (i + 1) / n * 6.283; K.quad(q(a, .3), q(a, .34), q(b, .34), q(b, .3), 0, k); } }; wheel(x); wheel(x + 1.05); const p = [[x + .34, y + .85], [x + .86, y + .82], [x + .45, y + .33], [x, y + .34], [x + 1.05, y + .34]].map(q => [q[0], q[1], z]); for (const [a, b] of [[0, 1], [0, 2], [1, 2], [0, 3], [2, 3], [1, 4]]) K.rod(p[a], p[b], .018, 0, c, 3); K.rod([x + .86, y + .82, z - .25], [x + .86, y + 1.0, z + .25], .014, 0, k, 3); K.box(x + .22, x + .46, y + .9, y + .95, z - .06, z + .06, 0, k, 'FTL'); }

// a hall between columns: what both storeys' straights are made of
function hall(d, a, b, k, o) {
  const L = -20.6, Rx = 9.6, z = o.zone;
  floor(d, a, b, [L, ...span(-15.3, -9.3, 3), ...span(-9.3, -3.95, 4).slice(1)], j => j === 0 || j > 3 ? o.bay : mul(C.aisle, .92)); floor(d, a, b, span(-3.95, 3.95, 6), (j, i) => tint(C.aisle, j, i), { step: .9 }); floor(d, a, b, span(3.95, Rx, 4), () => o.bay);
  for (const x of [-15.3, -9.3, -3.95, 3.95]) paint(d, x - .05, x + .05, a, b, C.line);
  const us = COLS[k].flatMap(c => [0, 1, 2, 3].map(i => c + .3 + i * 2.5)); lines(d, -1, a, b, 3.95, 9.3, us); lines(d, -1, a, b, 15.3, 20.4, us);
  ceiling(d, a, b, L, Rx); COLS[k].forEach((u, i) => { if (u < a || u >= b) return; beam(d, u, L, Rx); column(d, -4.78, u, z + (i + 1), z); if (!(o.free && o.free(u))) column(d, 4.78, u, z + ((i + 2) % 5 + 1), z); column(d, -9.6, u, z + ((i + 3) % 5 + 1), z, .3); column(d, -15, u, z + (i % 5 + 1), z, .3); });
  bands(d, -1, L, a, b, storey(C.low[z])); for (const x of [-1.75, 1.75, -12.2]) channel(d, x, a, b); tubes(d, a, b); sprinkler(d, .35, a, b);
}
const carsIn = (d, a, b) => { const real = []; for (const c of CARS) if (c.u >= a && c.u < b) { const m = !c.cover && !c.far && FL.shape(c.t); if (m) { real.push({ k: c.t, c: FL.paintAs(m, c.c), x: c.x, y: base(c.u), u: c.u, yaw: (c.nose ? c.s : -c.s) * Math.PI / 2 }); continue; } const f = d.P.frame(c.nose ? c.s : -c.s, c.x, c.u, base(c.u)); c.cover ? cloth(d, f, c) : car(d.S, d.N, f, c.t, c.c, c); } if (real.length) FL.stand(d.P, real, .32); };
// a car under its cover
function cloth(d, f, c) { const T = TYPE[c.t], l = T.L / 2 + .06, w = T.W / 2 + .06, K = d.S, zs = [l, l - .25, T.ws + .1, T.rf, 0, T.rb, T.rw - .2, -l + .2, -l], hs = z => z > T.ws ? .95 : z > T.rf ? lerp(T.H, 1.0, (z - T.rf) / (T.ws + .1 - T.rf)) : z > T.rb ? T.H + .03 : 1.12, k = K.p.length / 3; K.at = f;
  zs.forEach((z, i) => { const q = i === 0 || i === 8, e = q ? .12 : 0, h = q ? .8 : hs(z); [[-w + e, .12, -1, .1], [-w + e + .03, h * .62, -.95, .3], [-w * .72, h, -.4, .9], [0, h + .03, 0, 1], [w * .72, h, .4, .9], [w - e - .03, h * .62, .95, .3], [w - e, .12, 1, .1]].forEach(([x, y, nx, ny]) => K.vert(x + Math.sin(z * 9 + x * 4) * .015, y, z, nx, ny, Math.abs(z) > l - .3 ? Math.sign(z) * .7 : 0, mul(hex('#8f979c'), .9 + .12 * Math.sin(z * 7 + y * 5)), x, z, W.PLAIN)); });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const a = k + i * 7 + j, b = a + 7; K.i.push(a, a + 1, b + 1, a, b + 1, b); } for (const [i, q] of [[0, 1], [8, -1]]) for (let j = 1; j < 6; j++) { const a = k + i * 7; q > 0 ? K.i.push(a, a + j + 1, a + j) : K.i.push(a, a + j, a + j + 1); } K.at = null; }
// the ramps: ribbed floor, striped walls; h: how high they are closed (a number, or by u)
function ramp(d, a, b, h, o = {}) {
  floor(d, a, b, span(-WX, WX, 6), (j, i) => i % 2 ? C.ramp : C.rampB, { step: .92, wet: o.wet ?? .2 }); for (const s of [-1, 1]) { bands(d, s, s * WX, a, b, [[.12, mul(C.wall, .5)], [.55, C.wall], [1.02, C.wall], ...(o.low ? [[1.2, o.low]] : []), ...(h > 1.2 ? [[1.9, C.wall], [h, mul(C.wall, .95)]] : [])], { step: 1.15 }); stripes(d.S, s, s * (WX - .015), a, b, .12, .55, base); }
  if (o.open) return; ceiling(d, a, b, -WX, WX, h, 1.8); if (o.mid) paint(d, -.06, .06, a, b, o.mid, .2);
  for (let u = a + 1.4; u < b; u += 2.7) for (const s of [-1, 1]) d.S.box(s * (WX - .02) - .03, s * (WX - .02) + .03, base(u) + .7, base(u) + .8, d.S.dc - u - .06, d.S.dc - u + .06, LIT, s > 0 ? [.95, .5, .1] : [.9, .9, .85], 'FRL');
}
// the roof over a ramp: steel frames, frosted panes in its sides that glow with the day, a closed lid. glow: how bright by u
function shed(d, a, b, glow) {
  const { S: K } = d, { H: O } = d.P, z = u => K.dc - u, n = Math.round((b - a) / 2.1), st = hex('#d3d8d8'), X = WX + .1;
  ceilFlat(d, a, b, RH);
  for (const s of [-1, 1]) {
    K.box(s * (WX + .1) - .12, s * (WX + .1) + .12, .98, 1.06, z(b), z(a), W.PLAIN, C.wall, 'T'); O.box(s * (WX + .16) - .16, s * (WX + .16) + .16, .06, 1.04, z(b), z(a), W.CONC, HC.pale, s > 0 ? 'FBRT' : 'FBLT');
    { const m = Math.ceil((b - a) / 1.1), v = u => Math.min(.98, base(u) + 1); for (let i = 0; i < m; i++) { const p = lerp(a, b, i / m), q = lerp(a, b, (i + 1) / m), A = [s * WX, v(p), z(p)], B = [s * WX, v(q), z(q)], E = [s * WX, .98, z(q)], F = [s * WX, .98, z(p)]; s > 0 ? K.quad(B, A, F, E, W.CONC, C.wall) : K.quad(A, B, E, F, W.CONC, C.wall); } }
    for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), g = glow((p + q) / 2); for (const [y0, y1, k] of [[1.06, 1.98, .86], [2.02, RH, 1]]) { const c = [.8 * g * k, .9 * g * k, .93 * g * k], A = [s * X, y0, z(p)], B = [s * X, y0, z(q)], E = [s * X, y1, z(q)], F = [s * X, y1, z(p)]; s > 0 ? K.quad(B, A, F, E, LIT, c) : K.quad(A, B, E, F, LIT, c); O.box(s * (X + .06) - .02, s * (X + .06) + .02, y0, y1, z(q), z(p), W.PLAIN, hex('#b9c9c9'), 'RL'); } K.box(s * X - .06, s * X + .06, 1.04, RH, z(p) - .04, z(p) + .04, W.PLAIN, st, 'FRLB'); }
    K.box(s * X - .03, s * X + .03, 1.98, 2.02, z(b), z(a), W.PLAIN, st, 'RLTD');
  }
  for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n); K.box(-X, X, RH - .16, RH, z(u) - .05, z(u) + .05, W.PLAIN, st, 'FBD'); } O.box(-X - .3, X + .3, RH + .02, RH + .3, z(b + .35), z(a - .35), W.PLAIN, hex('#5a6266'), 'FBRLTD');
}
const ceilFlat = (d, a, b, y) => d.S.run(a, b, span(WX + .1, -WX - .1, 4).map(x => [x, y]), W.PLAIN, hex('#c9cecc'), { step: 2.1 });

/* ---------- the pieces ---------- */
// a block of flats across the way: a storey of windows and one of wall after the other
function flats(P, x0, x1, u, n, c, acc) {
  const { H: K, D } = P, z = P.z(u), w = x1 - x0, m = Math.round(w / 3.4), fh = 2.9, q = (a, b, y, y1, L, col, uv) => K.quad([a, y, z], [b, y, z], [b, y1, z], [a, y1, z], L, col, uv), wall = i => i % 6 === 2 ? acc : i % 6 === 5 ? mul(c, .8) : c; q(x0, x1, 0, 3.4, W.STONE, HC.stone);
  for (let f = 0; f < n; f++) { const y = 3.4 + f * fh; for (let i = 0; i < m; i++) { const a = x0 + w * i / m, b = x0 + w * (i + 1) / m, k = (f * 3 + i * 5) % 8, u0 = k % 4 / 4 + .008, v0 = Math.floor(k / 4) / 2 + .01, col = wall(i), e = .4; if (i % 6 === 2) { q(a, b, y, y + fh, W.STUCCO, col); q(a + 1.1, a + 1.7, y + 1.2, y + 2.2, W.PLAIN, hex('#39434a')); continue; } q(a, b, y, y + .9, W.STUCCO, col); q(a, b, y + 2.6, y + fh, W.STUCCO, col); q(a, a + e, y + .9, y + 2.6, W.STUCCO, col); q(b - e, b, y + .9, y + 2.6, W.STUCCO, col); q(a + e, b - e, y + .9, y + 2.6, KIT.PANE, [1, 1, 1], [u0, v0 + .48, u0 + .234, v0 + .48, u0 + .234, v0, u0, v0]); D.box(a + e - .05, b - e + .05, y + .82, y + 1.35, z, z + .12, W.PLAIN, (f + i) % 5 ? hex('#dfe0dc') : hex('#a9b7b9'), 'FT'); } }
  const y = 3.4 + n * fh; q(x0, x1, y, y + 1.4, W.STUCCO, mul(c, .8)); D.box(x0 + w * .35, x0 + w * .5, y + 1.4, y + 4.4, z - 6, z - .4, W.STUCCO, mul(c, .9), 'FRL');
}
export const pieces = [
  // the way down: from the estate's road under the frosted roof
  [0, 42, P => S.dig(P, d => {
    const { H: Hh, D, L, r } = P, zz = u => P.z(u), { S: K } = d;
    P.floor(-.05, 8, -4.3, 4.3, .02, G.ASPH, hex('#77777a')); for (const s of [-1, 1]) { P.floor(-.05, 9, s > 0 ? 4.3 : -4.6, s > 0 ? 4.6 : -4.3, .14, G.GRAIN, HC.stone); P.floor(0, 64, s > 0 ? 4.1 : -46, s > 0 ? 40 : -4.1, .06, G.GRASS, hex('#7f8f5c'), 8); P.floor(0, 9, s > 0 ? 4.6 : -7, s > 0 ? 7 : -4.6, .13, G.WEAVE, hex('#a89788')); }
    P.floor(IN, 64, -4.1, 4.1, .08, G.GRASS, hex('#75854f'));
    for (const s of [-1, 1]) for (let u = 10; u < 62; u += 2.3 + r() * 1.2) L.dome(s * (5.2 + r() * .3), .1, zz(u), .75 + r() * .2, .85 + r() * .3, 1.35, 16, 1, .5, r);
    ramp(d, 8, IN, 1.02, { open: 1 }); shed(d, HI, IN, u => .62 + .38 * smooth((IN - u) / 12)); for (const s of [-1, 1]) { Hh.box(s * (WX + .16) - .16, s * (WX + .16) + .16, 0, 1.06, zz(HI), zz(8.2), W.CONC, HC.pale, 'FRLT'); const x = s * (WX + .16), p = S.pic('haz'), z = zz(8.2) + .012; K.pic([x - .16, 0, z], [x + .16, 0, z], [x + .16, 1.06, z], [x - .16, 1.06, z], [p[0], p[1], p[0] + (p[2] - p[0]) * .12, p[3]]); P.hard(x, 8.3, .16, .3, 0, 1.1, 'wall'); }
    // over its mouth: what it is, and how high one may be
    K.box(-WX - .2, WX + .2, 2.95, 4.05, zz(HI - .3), zz(HI - .42), W.PLAIN, HC.steel, 'FTRLD'); K.signPic(-2.9, 2.9, 2.98, 4.02, HI - .44, S.pic('title')); K.signPic(-2.3, 2.3, 2.3, 2.54, HI - .7, S.pic('limit')); for (const x of [-2.1, 2.1]) D.rod([x, 2.52, zz(HI - .7)], [x, 2.97, zz(HI - .5)], .014, W.PLAIN, HC.black, 3);
    // the lid of the car park: the edge one dives under
    { const y = base(IN) + 2.62; facing(d, -WX, WX, IN, y, [[.6, C.wall], [1.5, C.wall], [RH - y, C.wall]]); K.signPic(-WX, WX, y, y + .26, IN - .03, S.pic('haz')); K.signPic(-1.5, 1.5, y + .34, y + .82, IN - .03, S.pic('tag')); K.signPic(2.0, 3.3, y + 1.0, y + 2.3, IN - .03, S.pic('b1')); }
    ramp(d, IN, 42, 2.62, { wet: .3 }); tubes(d, IN, 42); for (const x of [-1.75, 1.75]) channel(d, x, 36, 42, 2.56); pipe(d, 3.4, 2.4, IN, 42, .08, C.red); pipe(d, -3.45, 2.46, IN, 42, .05, C.blue);
    // the flats over it, trees between
    flats(P, -34, 8, 66, 15, hex('#e6e0d2'), hex('#b8674a')); flats(P, 16, 44, 52, 12, hex('#dfe0dc'), hex('#4d7f8c')); for (const [x, u, h] of [[-9, 14, 4.2], [-15, 30, 5.2], [10, 20, 4.6], [17, 34, 5], [-7, 48, 4], [12, 46, 4.4], [-24, 44, 5.4]]) { Hh.rod([x, 0, zz(u)], [x, h * .62, zz(u)], .13, W.PLAIN, hex('#5d4a3a'), 6, .08); L.dome(x, h * .72, zz(u), h * .4, h * .36, h * .4, 34, 1, 1, r, { base: -.7 }); }
  })],
  // B1: the hall, up to the corner at the lifts
  [42, 84, P => S.dig(P, d => {
    const { S: K, N } = d, y = -4.2, a = 42, b = 84; hall(d, a, b, 1, { zone: 'B', bay: C.bayB }); bands(d, 1, 9.6, a, b, storey(C.low.B)); for (const [x0, x1] of [[-20.6, -WX], [WX, 9.6]]) d.S.quad([x1, y, K.dc - 42.02], [x0, y, K.dc - 42.02], [x0, y + H, K.dc - 42.02], [x1, y + H, K.dc - 42.02], W.CONC, C.wall);
    lines(d, 1, a, b, 3.95, 9.3, [55.7, 58.2, 60.7, 63.8, 66.3, 68.8, 71.3, 74.8, 77.9]); carsIn(d, a, b);
    duct(d, -7.3, -6.1, 2.42, 2.86, a, 80); duct(d, 2.5, 3.0, 2.72, 2.9, a, b); pipe(d, 3.4, 2.62, a, b, .09, C.red); pipe(d, -3.1, 2.72, a, b, .06, C.blue); pipe(d, -3.32, 2.7, a, b, .045, C.white); across(d, 59.2, -20.6, 9.6, 2.3, 2.7, .42, { haz: 1 }); across(d, 75.6, -20.6, 9.6, 2.44, 2.72, .3, { c: C.tray, L: 0 });
    hung(d, -1.3, 1.3, 2.18, 2.62, 53.2, 'outR'); hung(d, -1.1, 1.1, 2.2, 2.58, 70.6, 'exit'); K.wallPic(1, 9.58, 56, 58.4, y + .9, y + 1.9, S.pic('pub'));
    // the bicycles behind their wire
    mesh(d, 5, 47.8, 54.8, y, 2.4, 1); for (let x = 5.4; x < 9.5; x += .55) N.box(x - .008, x + .008, y + .1, y + 2.36, N.dc - 47.81, N.dc - 47.79, 0, C.steel, 'F'); K.box(5, 9.6, y + 2.36, y + 2.4, K.dc - 47.82, K.dc - 47.78, GLOSS, C.steel, 'FD'); K.signPic(5.6, 7.6, y + 1.8, y + 2.27, 47.76, S.pic('bike')); for (let i = 0; i < 8; i++) bike(N, 6.3 + (i % 2) * .15, 48.5 + i * .8, y, [hex('#b8432f'), hex('#2f5f8c'), hex('#d7d8d4'), hex('#2f3437'), hex('#5c8a5a')][i % 5]);
    K.wallPic(1, 9.58, 62.2, 63.3, y, y + 2.15, S.pic('door')); K.wallPic(1, 9.57, 72.6, 73.4, y + .4, y + 1.4, S.pic('fire')); K.wallPic(-1, -20.58, 50, 55, y + .2, y + 2.8, S.pic('b1')); K.wallPic(-1, -20.58, 70, 71.2, y, y + 2.2, S.pic('door2')); K.signPic(-5.1, -4.46, y + 2.28, y + 2.9, 63.1, S.pic('cctv')); dome(d, -.9, 55.2); dome(d, .9, 79.5);
    mark(d, 0, 46.5, 1.5, 3.2, 'slow'); mark(d, 0, 66, 1.3, 3.4, 'go'); skids(d, [[-2.4, 57, 7], [.9, 72, 9]]);
  })],
  // the corner at the lifts, the second hall, the hump, the car wash
  [84, 146, P => S.dig(P, d => {
    const { S: K } = d, y = -4.2, a = 84, b = 146, z = u => K.dc - u;
    // the corner: the lobby stands in its angle, a wall sweeps round its outside
    floor(d, a, 109, span(-4.5, 4.35, 7), (j, i) => tint(C.aisle, j, i), { step: .9 }); floor(d, a, 88, span(-20.6, -4.5, 6), () => mul(C.aisle, .9)); ceiling(d, a, 109, -4.5, 4.35, H, 1.8); ceiling(d, a, 88, -20.6, -4.5); bands(d, -1, -20.6, a, 88, storey(C.low.B)); bands(d, -1, -4.5, 88, 109, storey(C.low.C), { step: 1.3 }); facing(d, -20.6, -4.5, 88, y, storey(C.low.B)); K.signPic(-8.3, -5.4, y + .25, y + 2.95, 87.97, S.pic('b1'));
    lobby(d, 4.35, 9.6, 85.4, y); bands(d, 1, 4.35, 85.4, 109, [[.12, hex('#4e463a')], [1.2, hex('#c9b99c')], [1.28, hex('#7a6d58')], [H, hex('#c9b99c')]], { layer: W.STONE, step: 1.3 }); P.hard(5.2, 85.6, .8, .2, y, y + 3, 'wall'); floor(d, a, 85.4, span(4.35, 9.6, 3), () => C.aisle); ceiling(d, a, 85.4, 4.35, 9.6); bands(d, 1, 9.6, a, 85.4, storey(C.low.B));
    { const q = S.pic('bend'), m = [q[2], q[1], q[0], q[3]]; for (let i = 0; i < 4; i++) K.wallPic(-1, -4.47, 90.4 + i * 3.9, 93 + i * 3.9, y + 1.32, y + 2.2, m); } mirror(d, -4.1, 97, 1); K.wallPic(1, 4.32, 101.4, 102.4, y + .4, y + 1.5, S.pic('fire')); stripes(K, -1, -4.48, 88, 109, .14, .5, base);
    for (const x of [-1.75, 1.75]) channel(d, x, a, 109); sprinkler(d, .35, a, 109); for (const u of [87.8, 98.4]) beam(d, u, -4.5, 4.35); duct(d, 2.6, 3.7, 2.5, 2.8, a, 109); hung(d, -1.3, 1.3, 2.18, 2.62, 85.2, 'outR'); skids(d, [[1.0, 87, 9], [-1.2, 95, 9]]);
    // the second hall
    hall(d, 109, b, 2, { zone: 'C', bay: C.bayC, free: u => u > 113 && u < 125 }); facing(d, -20.6, -4.5, 109 + 40, y, [[.1, C.wall]]); lines(d, 1, 109, b, 3.95, 9.3, [128.3, 131, 136, 138.8, 141.4]); carsIn(d, 109, b); bands(d, 1, 9.6, 125, b, storey(C.low.C)); d.S.quad([-4.5, y, z(109)], [-20.6, y, z(109)], [-20.6, y + H, z(109)], [-4.5, y + H, z(109)], W.CONC, C.wall); d.S.quad([9.6, y, z(125.2)], [4.35, y, z(125.2)], [4.35, y + H, z(125.2)], [9.6, y + H, z(125.2)], W.CONC, C.wall); d.S.quad([9.6, y, z(109)], [4.35, y, z(109)], [4.35, y + H, z(109)], [9.6, y + H, z(109)], W.CONC, C.wall); bands(d, 1, 9.6, 109, 113.4, storey(C.low.C));
    wash(d, 113.4, 125, y); duct(d, -8.4, -7, 2.36, 2.86, 109, b); pipe(d, 3.3, 2.64, 109, b, .1, C.red); pipe(d, 2.98, 2.7, 109, b, .06, C.blue); across(d, 122.6, -20.6, 9.6, 2.3, 2.7, .5, { haz: 1 }); across(d, 138.7, -20.6, 9.6, 2.42, 2.7, .26, { c: C.red });
    for (let i = 0; i < 8; i++) paint(d, -3.5 + i * .875, -3.5 + (i + 1) * .875, 127.2, 130.8, i % 2 ? C.blk : C.line, .2);   // the hump
    hung(d, -1.3, 1.3, 2.18, 2.62, 133.4, 'outL'); K.wallPic(-1, -20.58, 116, 121, y + .2, y + 2.8, S.pic('b1')); K.wallPic(-1, -20.58, 132, 133.2, y, y + 2.2, S.pic('door2')); K.wallPic(1, 9.58, 133, 135.4, y + .9, y + 1.9, S.pic('pub')); mark(d, 0, 113, 1.3, 3.4, 'go'); mark(d, 0, 135.4, 1.5, 3.2, 'slow'); dome(d, -.9, 118.5); skids(d, [[-1.4, 131, 9]]);
    // the mouth of the spiral
    for (const [x0, x1] of [[-20.6, -WX], [WX, 9.6]]) facing(d, x0, x1, 145.9, y, storey(C.low.C)); K.signPic(-WX, WX, y + 2.44, y + 2.7, 145.8, S.pic('haz')); K.box(-WX, WX, y + 2.42, y + H, z(146.2), z(145.84), W.CONC, C.beam, 'FD'); { const q = S.pic('bend'); K.signPic(4.0, 5.6, y + 1.35, y + 2.1, 145.86, q); K.signPic(-5.6, -4.0, y + 1.35, y + 2.1, 145.86, q); K.signPic(6.2, 8.8, y + .3, y + 2.9, 145.86, S.pic('b2')); }
  })],
  // the spiral
  [146, 197, P => S.dig(P, d => {
    const { S: K } = d, a = 146, b = 197, h = 2.75; floor(d, a, b, span(-WX, WX, 6), (j, i) => i % 2 ? C.ramp : C.rampB, { step: .92 }); for (let u = 148; u < b; u += 4) paint(d, -.06, .06, u + .5, u + 3.2, C.line);
    for (const s of [-1, 1]) { bands(d, s, s * WX, a, b, [[.16, mul(C.wall, .5)], [.6, C.wall], [1.1, hex('#b5392c')], [1.8, C.wall], [h, mul(C.wall, .95)]], { step: 1.15 }); stripes(K, s, s * (WX - .015), a, b, .16, .6, base, .5); }
    ceiling(d, a, b, -WX, WX, h, 1.8); channel(d, 0, a, b); tubes(d, a, b); for (let u = a + 3; u < b - 3; u += 4.6) K.wallPic(1, WX - .02, u, u + 2.3, base(u) + 1.15, base(u) + 1.98, S.pic('bend'));   // the boards on its outer wall say: left
    pipe(d, 3.5, 2.5, a, b, .08, C.red); pipe(d, -3.5, 2.55, a, b, .05, C.blue); for (let u = a + 1; u < b; u += 2.3) for (const s of [-1, 1]) K.box(s * (WX - .03) - .03, s * (WX - .03) + .03, base(u) + .74, base(u) + .86, K.dc - u - .05, K.dc - u + .05, LIT, s > 0 ? [.95, .5, .1] : [.9, .9, .85], 'FRL'); mirror(d, 3.4, 171, -1);
  })],
  // B2, wet and half asleep; the barrier; the way up begins
  [197, 246, P => S.dig(P, d => {
    const { S: K, N, r } = d, a = 197, b = 246, e = 227, z = u => K.dc - u, y = -7, X = 9.9;
    floor(d, a, e, span(-X, -3.95, 4), () => C.bayD, { wet: .72 }); floor(d, a, e, span(-3.95, 3.95, 6), (j, i) => mul(tint(C.aisle, j, i), .86), { step: .9, wet: .8 }); floor(d, a, e, span(3.95, X, 4), () => C.bayD, { wet: .7 }); for (const x of [-3.95, 3.95]) paint(d, x - .05, x + .05, a, e, C.line); lines(d, -1, a, e, 3.95, 9.6, [204.2, 207, 215.5, 218.1, 220.7]); lines(d, 1, a, e, 3.95, 8.2, [212.8, 215.6, 218.3]);
    ceiling(d, a, e, -X, X); for (const s of [-1, 1]) bands(d, s, s * X, a, e, storey(C.low.D)); for (const [i, u] of [202.4, 210.8, 222.6].entries()) { beam(d, u, -X, X); column(d, -4.78, u, 'D' + (i * 2 + 1), 'D'); column(d, 4.78, u, 'D' + (i + 2), 'D'); }
    for (const [x0, x1] of [[-X, -WX], [WX, X]]) facing(d, x0, x1, e, y, storey(C.low.D)); K.signPic(-8.6, -5.9, y + .3, y + 2.9, e - .03, S.pic('b2')); K.signPic(5.4, 6.6, y + 1.2, y + 2.4, e - .03, S.pic('tank')); for (const x of [-1.75, 1.75]) channel(d, x, a, b); tubes(d, a, b); carsIn(d, a, e);
    // pipes as thick as a man, valves, a cage of stored things
    pipe(d, 8.9, 1.3, a, e, .3, hex('#3a6ea8'), 9); pipe(d, 9.1, 2.1, a, e, .22, hex('#4d8a5a'), 9); pipe(d, 9.2, .5, a, e, .2, C.red, 8); for (const u of [201, 206.4, 211, 217, 222]) { K.box(8.5, 9.9, y, y + .2, z(u) - .15, z(u) + .15, W.CONC, C.conc, 'FLT'); N.rod([8.45, y + 1.3, z(u)], [8.55, y + 1.3, z(u)], .16, 0, C.red, 8); N.box(8.52, 9.3, y + .2, y + 2.4, z(u) - .04, z(u) + .04, 0, HC.zinc, 'FL'); }
    duct(d, -6.6, -5.2, 2.3, 2.8, a, e); pipe(d, 2.9, 2.62, a, e, .12, C.red); pipe(d, -2.9, 2.68, a, e, .07, C.blue); across(d, 208, -X, X, 2.3, 2.62, .34, { c: hex('#3a6ea8') }); across(d, 218.6, -X, X, 2.34, 2.66, .3, { haz: 1 }); hung(d, -1.3, 1.3, 2.16, 2.6, 206, 'exit'); hung(d, -1.3, 1.3, 2.16, 2.6, 224.4, 'outR');
    mesh(d, -5.2, 208.4, 214.8, y, 2.3, -1, hex('#7f8789')); for (let i = 0; i < 9; i++) { const u = 209 + r() * 5.2, x = -5.9 - r() * 2.8, h = .4 + r() * .5, j = r() < .4 ? h : 0; K.box(x - .35, x + .35, y + j, y + j + h, z(u) - .3, z(u) + .3, 0, [hex('#a07a4c'), hex('#8d6a40'), hex('#5b7f93'), hex('#8c8f90')][i % 4], 'FRT'); }
    // a gully across the way with its grating
    paint(d, -WX, WX, 212, 212.5, C.blk); for (let x = -3.6; x < 3.7; x += .3) N.box(x - .1, x + .1, y + .01, y + .025, z(212.47), z(212.03), 0, HC.zinc, 'T'); mark(d, 0, 220, 1.3, 3.4, 'go'); lidUp(d, e, b); gate(d, 232.4);
  })],
  // up into the light
  [246, 288, P => S.dig(P, d => {
    const { L, r } = P, zz = u => P.z(u); lidUp(d, 246, OUT); tubes(d, 246, OUT); for (const x of [-1.75, 1.75]) channel(d, x, 246, OUT - 4); ramp(d, OUT, 284, 1.02, { open: 1, wet: .34 }); shed(d, OUT, HO, u => .3 + .16 * smooth((u - OUT) / 14));
    { const y = base(OUT) + 2.9; d.S.quad([WX, y, zz(OUT)], [-WX, y, zz(OUT)], [-WX, RH, zz(OUT)], [WX, RH, zz(OUT)], W.CONC, C.wall); }
    for (const s of [-1, 1]) { P.H.box(s * (WX + .16) - .16, s * (WX + .16) + .16, -.4, 1.06, zz(284.2), zz(HO), W.CONC, HC.pale, 'BRLT'); P.floor(HO - 14, 288, s > 0 ? WX + .3 : -44, s > 0 ? 40 : -WX - .3, .06, G.WEAVE, hex('#a89788'), 8); for (let u = HO - 9; u < 283; u += 1.9 + r() * .8) L.dome(s * (WX + 1.2), .1, zz(u), .7 + r() * .25, .95 + r() * .4, 1.2, 15, r() < .3 ? 2 : 1, .5, r); }
    P.floor(284, 288.1, -44, 40, .02, G.SETT, hex('#99948c'), 4);
    for (const [s, x, i] of [[-1, -8.8, 3], [1, 9, 7]]) P.house(P.frame(s, x, 281.4, .08), i, { W: 12, bare: 1, awn: null, stair: 0, terr: 0 });   // the backs of the cafe street's houses it comes up between
  })]
];
// under the lid, going up: beams, pipes, more and more daylight
function lidUp(d, a, b) { const { S: K } = d, h = 2.9; ramp(d, a, b, h, { low: C.low.D, wet: .3, mid: C.white }); for (let u = Math.ceil((a - 5) / 5.4) * 5.4 + 5; u < b; u += 5.4) K.box(-WX, WX, base(u) + h - .3, base(u) + h, K.dc - u - .14, K.dc - u + .14, W.CONC, C.beam, 'FD'); pipe(d, 3.4, 2.56, a, b, .08, C.red); pipe(d, -3.45, 2.6, a, b, .05, C.white); }
// a lit room behind glass doors, across the corner's inner side
function lobby(d, x0, x1, u, y) {
  const { S: K, N } = d, z = K.dc - u, dk = hex('#3a3029'); K.quad([x0 + .1, y + .03, z - 3], [x1, y + .03, z - 3], [x1, y + 2.5, z - 3], [x0 + .1, y + 2.5, z - 3], LIT + W.STONE, [.5, .36, .22]); K.quad([x0, y + .02, z], [x1, y + .02, z], [x1, y + .02, z - 3], [x0, y + .02, z - 3], LIT, [.42, .33, .23]); K.quad([x0, y + 2.5, z - 3], [x1, y + 2.5, z - 3], [x1, y + 2.5, z], [x0, y + 2.5, z], LIT, [.75, .6, .42]);
  for (const x of [x0 + 1.2, x0 + 2.9]) for (const [a, b, c, q] of [[0, 1.1, .3, .05], [.53, .57, .1, .06]]) K.quad([x + a, y + .05, z - 3 + q], [x + b, y + .05, z - 3 + q], [x + b, y + 2.15, z - 3 + q], [x + a, y + 2.15, z - 3 + q], LIT, [c, c, c]);
  for (const x of [x0 + 1, x0 + 2.4, x0 + 3.8]) K.box(x - .3, x + .3, y + 2.44, y + 2.49, z - 1.8, z - 1.2, TUBE, [.6, .5, .36], 'FD'); K.box(x0, x1, y + 2.5, y + H, z - .1, z, W.STONE, hex('#c9b99c'), 'F'); K.signPic(x0 + .5, x0 + 3.9, y + 2.32, y + 2.98, u - .1, S.pic('lift'), [1, 1, 1], LIT); for (let i = 0; i <= 5; i++) { const x = lerp(x0 + .05, x1 - .05, i / 5); N.box(x - .03, x + .03, y, y + 2.5, z - .03, z + .03, 0, dk, 'FRL'); } for (const h of [.02, 2.1, 2.46]) K.box(x0, x1, y + h, y + h + .06, z - .03, z + .03, 0, dk, 'FTD');
}
// the corner where cars are washed: white tiles, wet floor, hoses, a curtain of strips
function wash(d, a, b, y) {
  const { S: K, N, r } = d, z = u => K.dc - u, x1 = 9.6, tile = hex('#d5e2e4'), blue = hex('#2b9fc4'), t = [[1.4, tile], [1.5, blue], [2.2, tile], [H, tile]]; bands(d, 1, x1, a, b, t, { layer: W.STONE, step: 1 }); facing(d, 4.4, x1, b, y, t, W.STONE); paint(d, 4.3, 9.55, a, b, hex('#7fa3ab'), .9);
  for (const x of [6.4, 8.4]) for (let i = 0; i < 3; i++) K.box(x - .04, x + .04, y + 2.62, y + 2.68, z(118.2 + i * 2.7), z(115.8 + i * 2.7), TUBE, C.tube, 'DFL'); K.box(4.3, 4.42, y + 2.35, y + 2.95, z(b), z(a), 0, hex('#1b86a8'), 'FLD'); K.wallPic(1, 4.28, 116.6, 119.6, y + 2.34, y + 2.96, S.pic('wash'), [1, 1, 1], LIT); for (let x = 4.5, i = 0; x < 9.5; x += .34, i++) N.quad([x, y + .25 + r() * .1, z(a + .1) + (r() - .5) * .1], [x + .3, y + .25, z(a + .1)], [x + .3, y + H, z(a + .1)], [x, y + H, z(a + .1)], 0, i % 2 ? hex('#5fa9bd') : hex('#cfe3e6'));
  for (const u of [115, 122.4]) { N.box(9.2, 9.6, y + .9, y + 1.5, z(u) - .3, z(u) + .3, GLOSS, hex('#d9a62a'), 'FLTD'); for (let i = 0; i < 6; i++) N.rod([9.1, y + .85 - i * .1, z(u) - .22], [9.1, y + .85 - i * .1, z(u) + .22], .03, 0, HC.black, 4); } for (const [x, u, c] of [[4.9, 124.2, '#b5392c'], [5.4, 124.3, '#2f5f8c'], [8.9, 116.4, '#d9d9d2']]) K.rod([x, y, z(u)], [x, y + .34, z(u)], .15, GLOSS, hex(c), 9, .19); for (let i = 0; i < 34; i++) { const x = 5 + r() * 3.6, u = 117.6 + r() * 4.4, q = .06 + r() * .1; N.rod([x, y + .01, z(u)], [x, y + .03 + r() * .03, z(u)], q, 0, [.85, .9, .92], 6, q * .5); }
}
// the barrier's boxes (the arms themselves are moved: see rows)
function gate(d, u) { const { S: K } = d, y = base(u), z = K.dc - u, p = S.pic('haz'); for (const s of [-1, 1]) { K.box(s * 3.55 - .17, s * 3.55 + .17, y, y + 1.05, z - .2, z + .2, GLOSS, C.yel, 'FRLT'); K.signPic(s * 3.55 - .17, s * 3.55 + .17, y + .6, y + .74, u - .21, [p[0], p[1], p[0] + (p[2] - p[0]) * .25, p[3]]); d.P.hard(s * 3.62, u, .12, .2, y, y + 1.1, 'wall'); K.box(s * 3.55 - .05, s * 3.55 + .05, y + 1.05, y + 1.13, z - .05, z + .05, LIT, [1, .5, .1], 'FRLT'); } }

/* ---------- light, ceilings ---------- */
export const roof = u => u > HI && u < HO ? u < IN || u > OUT ? RH - .2 - base(u) : 2.62 : undefined;
export const mood = u => u > IN - 2 && u < OUT + 8 ? { k: 1, abs: 1, expo: 1.7, env: .16, hemi: .75, tint: 0xe4eef0, lamp: { gap: STEP, y: 2.4, k: 5, far: 12, col: 0xeef8ff }, ...(u > 206 ? { out: HO + 1 - u, reach: 44 } : { fog: 0x0c1012, near: 34, far: 150 }) } : null;

/* ---------- what is in the way ---------- */
export const things = {
  trolley: { dim: [.55, .75, 1.1], n: 3, say: '손수레에 부딪힘', why: ['손수레 충돌', '승강기 앞에 두고 간 손수레는 옆으로 피해 가세요.'], en: ['Hit a trolley', 'Hit a trolley', 'Ride round the trolley left by the lifts.'], make(K, r) { const c = [hex('#b5392c'), hex('#2f5f8c'), hex('#4a5157')][Math.floor(r() * 3)]; K.box(-.45, .45, .2, .27, -.7, .7, 0, c, 'FBRLTD'); for (const x of [-.36, .36]) for (const z of [-.55, .55]) K.rod([x - .03, .1, z], [x + .03, .1, z], .1, 0, HC.black, 8); for (const x of [-.4, .4]) K.rod([x, .27, .66], [x, 1.05, .74], .02, 0, HC.zinc, 5); K.rod([-.4, 1.05, .74], [.4, 1.05, .74], .025, 0, HC.zinc, 5); let y = .27; for (let i = 0; i < 2 + r() * 2; i++) { const w = .3 + r() * .12, h = .24 + r() * .16; K.box(-w, w, y, y + h, -.45, .35, 0, [hex('#a07a4c'), hex('#8d6a40'), hex('#b08d5e')][i % 3], 'FBRLT'); K.box(-.04, .04, y + .001, y + h + .002, -.452, .352, 0, hex('#c9b27a'), 'FBT'); y += h; } } },
  wetsign: { dim: [.3, .25, .66], n: 1, say: '미끄럼 주의판에 걸림', why: ['주의판에 걸림', '미끄럼 주의판은 낮아서 뛰어넘을 수 있어요.'], en: ['Tripped on a wet floor sign', 'Tripped on a wet floor sign', 'The wet floor sign is low enough to jump.'], make(K) { for (const s of [-1, 1]) for (const [q, c] of [[[[-.26, 0, .22], [.26, 0, .22], [.17, .66, .02], [-.17, .66, .02]], '#e8c21f'], [[[-.14, .2, .165], [.14, .2, .165], [.09, .46, .087], [-.09, .46, .087]], '#23201a']]) { const a = q.map(([x, y, z]) => [x * s, y, z * s]); K.quad(...a, 0, hex(c)); } } },
  dam: { dim: [1.15, .12, .5], n: 1, say: '물막이판에 걸림', why: ['물막이판에 걸림', '비 올 때 쓰는 물막이판은 무릎 높이라 살짝 뛰면 넘어갑니다.'], en: ['Caught on the flood board', 'Caught on the flood board', 'The flood board is knee-high: a small jump clears it.'], make(K) { for (let i = 0; i < 2; i++) K.box(-1.15, 1.15, i * .25, i * .25 + .235, -.035, .035, 0, hex('#aab2b6'), 'FBTRL'); for (const x of [-1.15, 0, 1.15]) { K.box(x - .05, x + .05, 0, .52, -.06, .06, 0, hex('#5d666a'), 'FBRLT'); K.rod([x, .4, -.06], [x, 0, -.45], .02, 0, HC.zinc, 4); } for (let i = 0; i < 6; i++) K.quad([-1.1 + i * .38, .3, .037], [-.9 + i * .38, .3, .037], [-.8 + i * .38, .44, .037], [-1.0 + i * .38, .44, .037], 0, i % 2 ? HC.black : hex('#e0b52a')); } },
  arm: { dim: [1.55, .08, 1.05], n: 1, say: '차단기에 부딪힘', why: ['차단기 충돌', '초록불이 켜진 쪽 차단기가 올라갑니다.'], en: ['Hit the barrier', 'Hit the barrier', 'The arm with the green light goes up.'], make() { } }
};
export const en = { '차가 후진해요!': 'Car backing out!', '차단기!': 'Barrier!' };
export function rows(r) {
  const out = [], X = [-2.1, 0, 2.1], any = a => a[Math.floor(r() * a.length)], sd = () => any([-1, 1]); let s = sd();
  out.push([60, 'cups', -s * 1.9, { n: 5 }], [92, 'trolley', s * (1.1 + r() * .6)], [92, 'cups', -s * 1.7, { n: 4 }]);   // nothing on the way down, where nobody sees it: the first thing to go round stands in the corner
  out.push([REV.u, 'own', REV.from, { make: back, told: '차가 후진해요!', show: 1 }], [75, 'cups', -2.3, { n: 5 }]);
  s = sd(); out.push([122, 'cups', -s * 1.6, { n: 4 }], [134, 'cups', 0, { n: 4, hop: 1 }]);
  { const c = any([0, 2]); out.push([147.5, any(['wetsign', 'trolley']), X[2 - c]], [147, 'cups', X[c], { n: 4 }]); }
  out.push([160, 'cups', -2, { n: 5, gap: 3 }], [181, 'cups', 2, { n: 5, gap: 3 }]);
  s = sd(); out.push([217, 'cups', -s * .9, { n: 4 }]);
  s = sd(); out.push([232.4, 'own', s * 1.95, { make: c => arm(c, s, 1), told: 1 }], [232.4, 'own', -s * 1.95, { make: c => arm(c, -s, 0), told: '차단기!' }], [232, 'cups', s * 1.6, { n: 4 }]);
  s = sd(); out.push([253, 'cups', -s * 1.5, { n: 5 }], [272, 'dam', s * 1.35], [272.5, 'wetsign', -s * (2.4 + r() * .4)], r() < .5 ? [272, 'cups', s * 1.35, { n: 4, hop: 1 }] : [272, 'cups', -s * .9, { n: 4 }]); return out;
}
// a car that backs out of its bay as the rider comes: white lights first, then it creeps out across the right half of the aisle
let CAR = null;
function back({ THREE }) {
  const g = new THREE.Group(), under = k => { for (const [x, z, y] of [[.98, 2.35, .012], [.86, 2.15, .02]]) k.quad([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], LIT, y < .015 ? [.05, .056, .055] : [.012, .013, .014]); }, white = hex('#d9dad8'), real = FL.one(0, white, .32);
  const m = CAR || (CAR = S.loose(k => { if (real) for (const s of [-1, 1]) { const l = real.userData.len / 2; k.quad([s * .62 + .15, .7, -l - .02], [s * .62 - .15, .7, -l - .02], [s * .62 - .15, .8, -l + .01], [s * .62 + .15, .8, -l + .01], TUBE + W.PLAIN, [1, 1, 1]); } else car(k, null, null, 0, white, { rev: 1, n: 1 }); under(k); })), q = m.clone(), w = m.clone(); q.rotation.y = w.rotation.y = Math.PI / 2; w.scale.y = -1;
  if (real) { const a = real, b = real.clone(); a.rotation.y = b.rotation.y = -Math.PI / 2; b.scale.y = -1; b.castShadow = false; g.add(a, b); }
  g.add(q, w); g.userData.len = 1.9; g.userData.w = 4.6; let go = 0, x0 = null;
  return { g, t: 'car', lc: 2, still: 1, mv(o, ahead, dt) { x0 ??= g.position.x; if (ahead < 64) go += dt; const a = clamp((go - .35) / 1.4, 0, 1); g.position.x = o.x = o.tx = x0 - (REV.from - REV.to) * a * (2 - a); } };
}
// an arm across half of the way, hinged at the side s. up: it lifts as the rider comes near, with a green light
function arm({ THREE }, s, up) {
  const g = new THREE.Group(), pole = S.loose(k => { const n = 8, L = 3.05; for (let i = 0; i < n; i++) { const a = -s * L * i / n, b = -s * L * (i + 1) / n; k.box(Math.min(a, b), Math.max(a, b), -.05, .05, -.025, .025, LIT, i % 2 ? [.75, .75, .7] : [.62, .05, .03], 'FBTD'); } k.box(-.1, .1, -.12, .3, -.07, .07, LIT, up ? [.1, .9, .35] : [.95, .1, .06], 'FRL'); }); pole.position.set(s * 1.55, .95, 0); g.add(pole); let a = 0;
  return { g, t: up ? 'decor' : 'arm', mv(o, ahead, dt) { if (up && ahead < 62) { a = Math.min(1, a + dt * 1.3); pole.rotation.z = -s * smooth(a) * 1.36; } } };
}
export const folk = [
  { u: 58, x: -12, y: -4.2, v: 1 }, { u: 74, x: -11.4, y: -4.2, v: -1 }, { u: 83.4, x: 6.2, y: -4.2, at: 's', yaw: 0 }, { u: 84, x: 7.6, y: -4.2, at: 's', yaw: 0 }, { u: 121, x: -11, y: -4.2, v: 1 }, { u: 116.4, x: 5.4, y: -4.2, at: 's', yaw: 1.6 }, { u: 130, x: -13, y: -4.2, v: -1 }, { u: 9, x: 6, y: .13, v: -1 }, { u: 4, x: -5.8, y: .13, at: 's' }
];
