/* 판교역 지하통로: down exit 3 beside the escalator and through the station to exit 1. A wide hall with two rows of fat round columns clad in pale panels, a ceiling of large panels with round
   lamps let in, a floor of polished speckled granite; the ticket gates (two lanes of three open); left round a corner past the station's name on its blue band; a passage with moving walkways on
   both sides; left again; the platform: white screen doors with dark glass, the train behind them just pulling out; up the broad steps between two escalators and out onto the square.
   The panels, columns, floors, boards and roofs are those of the station's other passage (station.js, link.js) */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { rng } from '../tex.js';
import * as H from './homes.js';
import { tower, packed } from './glass.js';
import { standers } from './people.js';
import { granite } from './alley.js';
import { C as ST, BLUE, PICS, SCREENS, glassy, round, span, tones, parts } from './station.js';
import { Space, LIT, TUBE, GLOSS, clamp, lerp, smooth, say, sheet, area, arrow, runner } from './deep.js';
const { G, W, HC, hex, mul } = KIT, R = ROOMS.find(r => r.id === 'metro'), len = R.d1 - R.d0, base = u => lineAt(R, u)[1], Y0 = -4.5, P0 = W.PLAIN;
const DOWN = [12, 29.6], IN = 26.2, UP = [252, 274.5], OUT = 256.6, SHED = 3.5;   // the way down and up, where the ceiling begins and ends, how high the glass over the steps lies
const HA = 3.9, HB = 3.45, HD = 3.7, WX = 11, X = 5.6, XE = 6.1;   // the hall, the passage, the platform: how high; half the hall, half the way in, half the way out
const EDGE = 4;   // m round a pit: laid in the walls' material (link.js)
const C = { ...ST, black: hex('#1b1e22'), yel: hex('#e3b530'), red: hex('#a5313a'), car: hex('#d9dad6'), ochre: hex('#c08a22'), dark: hex('#2b2d30') };

/* ---------- its pictures: a sheet of 1024 drawn twice as large ---------- */
const RED = '#a5313a', DARK = '#1b1e22';   // the two lines as the plans have them: 신분당선 red, 경강선 blue
const ball = (g, c, x, y, a, b = a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
const no = (g, x, y, s, n) => { round(g, '#e3b530', x - s / 2, y - s / 2, s, s, s * .16); say(g, n, x, y, s * .8, '#1a1c1f', { w: 900 }); };
const two = (g, x, k, e, c = '#ffffff', q = '#b9c0c6') => { say(g, k, x, 21, 27, c); say(g, e, x, 43, 12, q); };
const dot = (g, x, c) => { ball(g, '#ffffff', x, 28, 15); ball(g, c, x, 28, 12); };
const art = [
  // dark boards over the way: where to
  ['way1', 0, 0, 512, 56, (g, w, h) => { sheet(g, w, h, DARK); arrow(g, 30, 28, 34, 0, '#fff'); dot(g, 78, RED); two(g, 162, '신분당선', 'Shinbundang Line'); dot(g, 256, BLUE); two(g, 326, '경강선', 'Gyeonggang Line'); two(g, 446, '타는 곳', 'Platforms'); }],
  ['way2', 514, 0, 510, 56, (g, w, h) => { sheet(g, w, h, DARK); arrow(g, 32, 28, 34, -Math.PI / 2, '#fff'); two(g, 122, '나가는 곳', 'Way out'); for (let i = 0; i < 4; i++) no(g, 212 + i * 44, 28, 36, i + 1); say(g, '승강기 · 화장실', 448, 28, 22, '#fff', { max: 120 }); }],
  ['way3', 0, 58, 512, 56, (g, w, h) => { sheet(g, w, h, DARK); arrow(g, 30, 28, 34, 0, '#fff'); no(g, 84, 28, 42, 1); two(g, 176, '1번 출구', 'Exit 1'); two(g, 372, '판교역 광장', 'Pangyo Station Square'); }],
  ['ex3', 514, 58, 510, 88, (g, w, h) => { sheet(g, w, h, BLUE); no(g, 50, 44, 62, 3); say(g, '판교역', 196, 45, 56, '#ffffff', { w: 900 }); say(g, 'Pangyo Station', 392, 46, 29, '#dfe8f4', { w: 700 }); }],
  // on the wall: the station's name over a blue band, the next one at its end
  ['pill', 0, 150, 560, 150, PICS.pill],
  ['next', 562, 150, 300, 84, (g, w, h) => { sheet(g, w, h, '#d3d0c6'); round(g, BLUE, -60, 0, w + 58, h, h / 2); say(g, '성남', 96, 32, 40, '#ffffff', { w: 700 }); say(g, 'Seongnam', 96, 64, 17, '#dfe8f4', { w: 700 }); arrow(g, 220, h / 2, 50, Math.PI / 2, '#ffffff'); }],
  ['help', 562, 236, 460, 62, (g, w, h) => { sheet(g, w, h, BLUE); round(g, '#ffffff', 16, 9, 44, 44, 22); say(g, 'i', 38, 31, 34, BLUE, { w: 900 }); say(g, '고객안내센터', 178, 31, 32, '#ffffff'); say(g, 'Information', 360, 33, 21, '#dfe8f4', { w: 700 }); }],
  // over the platform's doors: this station, and one to each side
  ['head', 0, 304, 1000, 64, (g, w, h) => { sheet(g, w, h, '#e9e9e5'); say(g, '판교', 470, 25, 36, '#1f2f5c', { w: 900 }); say(g, 'Pangyo', 470, 52, 13, '#3a4668', { w: 700 }); say(g, '청계산입구', 230, 26, 22, '#4a5574', { w: 700 }); say(g, 'Cheonggyesan', 230, 49, 11, '#5a6480', { w: 700 }); say(g, '정자', 720, 26, 22, '#4a5574', { w: 700 }); say(g, 'Jeongja', 720, 49, 11, '#5a6480', { w: 700 }); arrow(g, 352, 27, 22, -Math.PI / 2, RED); g.fillStyle = '#c9c9c4'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 3, w, 3); }],
  // a pair of screens: the air, the next train
  ['air', 0, 370, 200, 116, (g, w, h) => { sheet(g, w, h, '#2b2a3d'); say(g, '실내 공기질', 52, 15, 14, '#ffffff', { w: 700 }); for (const [x, t, n] of [[56, '지금', '18'], [144, '하루', '21']]) { g.strokeStyle = '#c9c6e4'; g.lineWidth = 7; g.beginPath(); g.arc(x, 68, 33, 0, 7); g.stroke(); say(g, t, x, 53, 10, '#c9c6e4', { w: 700 }); say(g, n, x, 73, 25, '#ffffff', { w: 900 }); } }],
  ['next1', 202, 370, 200, 116, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#1f7fae'); q.addColorStop(1, '#1a3f94'); g.fillStyle = q; g.fillRect(0, 0, w, h); say(g, '신사 방면', w / 2, 16, 17, '#ffffff', { w: 700 }); say(g, '이번 열차', 58, 50, 19, '#ffffff', { w: 700 }); say(g, '출발', 146, 50, 22, '#ffd45a', { w: 900 }); say(g, '다음 6분', w / 2, 74, 13, '#cfe2f4', { w: 700 }); g.fillStyle = '#d9483b'; g.fillRect(10, 97, 180, 5); for (let i = 0; i < 4; i++) { ball(g, '#ffffff', 26 + i * 50, 99, 7); ball(g, RED, 26 + i * 50, 99, 4.4); } }],
  ['gate', 404, 370, 128, 80, (g, w, h) => { sheet(g, w, h, '#0c2a1c'); arrow(g, w / 2, h / 2, 62, 0, '#5dff9a'); }],
  ['shut', 536, 370, 128, 80, (g, w, h) => { sheet(g, w, h, '#33100d'); g.strokeStyle = '#ff5a48'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 16); g.lineTo(88, 64); g.moveTo(88, 16); g.lineTo(40, 64); g.stroke(); }],
  ['belt', 668, 370, 356, 36, (g, w, h) => { sheet(g, w, h, DARK); say(g, '손잡이를 꼭 잡으세요 · 걷거나 뛰지 마세요', w / 2, h / 2, 18, '#ffffff', { max: 344 }); }],
  ['lean', 668, 408, 356, 30, (g, w, h) => { sheet(g, w, h, '#24272b'); say(g, '기대지 마세요', 178, h / 2, 17, '#e8ecec', { w: 700 }); for (const [x, a] of [[60, -Math.PI / 2], [296, Math.PI / 2]]) { ball(g, '#e8ecec', x, 15, 10); arrow(g, x, 15, 13, a, '#24272b'); } }],
  ['toilet', 668, 440, 100, 60, (g, w, h) => { sheet(g, w, h, BLUE); for (const [x, s] of [[26, 0], [70, 1]]) { ball(g, '#ffffff', x, 14, 6); s ? area(g, '#ffffff', [[x, 20], [x + 12, 44], [x - 12, 44]]) : g.fillRect(x - 8, 21, 16, 22); g.fillStyle = '#ffffff'; g.fillRect(x - 5, 42, 4, 12); g.fillRect(x + 1, 42, 4, 12); } }],
  ['lift', 770, 440, 120, 60, (g, w, h) => { sheet(g, w, h, BLUE); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(8, 8, 34, 44); area(g, '#fff', [[25, 13], [33, 25], [17, 25]]); area(g, '#fff', [[25, 47], [33, 35], [17, 35]]); say(g, '승강기', 80, 31, 21, '#fff', { w: 900 }); }],
  ['exit', 892, 440, 130, 48, (g, w, h) => { sheet(g, w, h, '#0f8a4b'); runner(g, 26, h / 2, 40, '#f1fff6', '#0f8a4b'); say(g, '비상구', 86, 25, 24, '#f1fff6', { w: 900 }); }],
  // what stands along the walls
  ['vend', 0, 504, 160, 256, (g, w, h) => { const r = rng(12); sheet(g, w, h, '#c9cdcd'); g.fillStyle = '#e4eef0'; g.fillRect(10, 12, 140, 150); for (let j = 0; j < 4; j++) { for (let i = 0; i < 8; i++) { g.fillStyle = ['#b8523f', '#d0a24a', '#4f8a62', '#3f7298', '#c47a4c', '#75607f', '#8fb0ae'][(i * 3 + j * 2 + (r() * 2 | 0)) % 7]; g.beginPath(); g.roundRect(15 + i * 16.6, 18 + j * 37, 12, 24, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(17 + i * 16.6, 21 + j * 37, 2.4, 17); } g.fillStyle = '#6d777b'; g.fillRect(10, 45 + j * 37, 140, 4); } say(g, '음료 자판기', w / 2, 180, 22, '#2b3236', { w: 900 }); g.fillStyle = '#23282c'; g.fillRect(24, 204, 112, 34); g.fillStyle = '#5dff9a'; g.fillRect(112, 172, 26, 14); }],
  ['lock', 164, 504, 256, 256, (g, w, h) => { sheet(g, w, h, '#878b8c'); let n = 1; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { if (i === 3 && j < 4) continue; g.fillStyle = (i + j) % 5 ? '#b9bdbc' : '#aeb3b3'; g.fillRect(i * 42.6 + 3, j * 50 + 5, 37, 45); g.fillStyle = '#5a6063'; g.fillRect(i * 42.6 + 30, j * 50 + 24, 5, 10); say(g, String(n++).padStart(2, '0'), i * 42.6 + 16, j * 50 + 18, 14, '#33393c'); } g.fillStyle = '#23282c'; g.fillRect(131, 8, 37, 190); g.fillStyle = '#8fc4e0'; g.fillRect(135, 40, 29, 40); say(g, '물품', 149, 100, 14, '#fff'); say(g, '보관함', 149, 118, 12, '#fff'); }],
  ['tick', 424, 504, 128, 256, (g, w, h) => { sheet(g, w, h, '#bfc4c4'); g.fillStyle = BLUE; g.fillRect(0, 0, w, 44); say(g, '승차권 발매', w / 2, 23, 21, '#fff', { w: 900 }); g.fillStyle = '#dff0f8'; g.fillRect(14, 60, 100, 74); for (let i = 0; i < 6; i++) { g.fillStyle = [BLUE, RED, '#8a9298'][i % 3]; g.fillRect(20 + (i % 3) * 31, 68 + (i / 3 | 0) * 32, 26, 25); } g.fillStyle = '#4a5358'; g.fillRect(20, 148, 40, 8); g.fillRect(70, 148, 38, 26); g.fillStyle = '#23282c'; g.fillRect(24, 196, 80, 30); }],
  ['map', 556, 504, 208, 192, (g, w, h) => { sheet(g, w, h, '#f1f3ee'); g.fillStyle = BLUE; g.fillRect(0, 0, w, 34); say(g, '역 안내도', w / 2, 18, 21, '#fff', { w: 900 }); g.lineWidth = 8; g.lineJoin = 'round'; for (const [c, p] of [[RED, [[60, 44], [60, 96], [120, 130], [120, 186]]], [BLUE, [[8, 86], [80, 86], [150, 120], [202, 120]]], ['#c3c8c6', [[20, 176], [90, 160], [190, 60]]]]) { g.strokeStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); for (const [x, y] of p) { ball(g, '#fff', x, y, 5.5); ball(g, c, x, y, 3); } } ball(g, '#c4452f', 72, 88, 9); say(g, '현 위치', 72, 110, 13, '#c4452f', { w: 900 }); }],
  // behind the window of the information desk: a wall, shelves, a lit ceiling
  ['desk', 768, 504, 256, 110, (g, w, h) => { sheet(g, w, h, '#e6e2d6'); g.fillStyle = '#fbf8ec'; g.fillRect(0, 0, w, 12); g.fillStyle = '#c7c0b0'; g.fillRect(0, 74, w, 36); for (let i = 0; i < 5; i++) { g.fillStyle = '#b9b19f'; g.fillRect(12 + i * 50, 26, 40, 44); for (let j = 0; j < 7; j++) { g.fillStyle = ['#5f6f80', '#8a9298', '#a3785a', '#d9d4c6'][(i + j * 3) % 4]; g.fillRect(14 + i * 50 + j * 5.2, 30 + (j % 3), 4, 16); g.fillRect(14 + i * 50 + j * 5.2, 52 + (j % 2), 4, 16); } } for (const x of [66, 168]) { ball(g, '#caa184', x, 54, 8, 10); ball(g, '#2a2421', x, 47, 9, 7); round(g, '#33415a', x - 18, 64, 36, 46, 10); g.fillStyle = '#23282c'; g.fillRect(x + 22, 70, 24, 18); } }],
  ['door', 768, 618, 110, 200, (g, w, h) => { sheet(g, w, h, '#cfd4d4'); for (const x of [6, 58]) { g.fillStyle = '#e9ecea'; g.fillRect(x, 8, 46, 186); g.fillStyle = '#f7f4e6'; g.fillRect(x + 7, 20, 32, 92); g.fillStyle = '#5a6a80'; g.fillRect(x + 7, 84, 32, 28); } g.fillStyle = '#5a6166'; g.fillRect(53, 6, 4, 190); }],
  ['bars', 882, 618, 64, 64, PICS.bars], ['dots', 950, 618, 64, 64, PICS.dots],
  ['hyd', 882, 686, 90, 130, (g, w, h) => { sheet(g, w, h, '#b7babb'); g.strokeStyle = '#7d8284'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); say(g, '소화전', w / 2, 40, 22, '#a5313a', { w: 900 }); g.fillStyle = '#6d7375'; g.fillRect(70, 62, 7, 20); }],
  ...SCREENS.map((fn, i) => ['s' + i, i * 131, 764, 129, 220, glassy(fn)]),
  // inside a carriage: seats, straps, people
  ['cab', 526, 906, 498, 110, (g, w, h) => { const r = rng(14); sheet(g, w, h, '#f3f1e6'); g.fillStyle = '#dcd8ca'; g.fillRect(0, 0, w, 22); g.fillStyle = '#fffdf2'; g.fillRect(0, 7, w, 7); for (let i = 0; i < 13; i++) { g.fillStyle = '#5a6a80'; g.beginPath(); g.roundRect(8 + i * 39, 66, 34, 50, 6); g.fill(); } g.fillStyle = '#b9c0c0'; for (let i = 0; i < 9; i++) { g.fillRect(24 + i * 58, 14, 3, 100); } g.strokeStyle = '#6a7376'; g.lineWidth = 2; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(10 + i * 21, 14); g.lineTo(10 + i * 21, 30); g.stroke(); ball(g, '#8a9298', 10 + i * 21, 34, 4); } for (const x of [66, 138, 262, 300, 420]) { const c = ['#33415a', '#7a4a3a', '#4a5a48', '#8a7a62', '#2b2d33'][x % 5]; g.fillStyle = c; g.beginPath(); g.roundRect(x - 13, 56 + r() * 5, 26, 56, 8); g.fill(); ball(g, '#d9a884', x, 47, 7, 8); ball(g, '#231d1a', x, 42, 8, 6); } }]
];

/* ---------- its light: rows of round lamps, a seam of light along the passage, the day down both ways out ---------- */
const S = new Space({ id: 'metro', art: { size: 2048, list: art }, ground: base, head: .5, reach: 9, rows: [[-2.36, .1, 3.2, .3, 28], [2.36, .1, 3.2, .3, 28], [6.6, .06, 6, 1, 0]], rowH: 3.7, rowK: 3.4, rowCol: [1, .97, .9], dayCol: [2.5, 2.5, 2.45], shiny: u => u > DOWN[1] - 1 && u < UP[0] + .5,
  amb(x, yr, u, nx, ny, nz, o) { if (u < IN - .02 || u > OUT + .02) { o[0] = o[1] = .03; o[2] = .032; return; } const k = (ny < -.5 ? .3 : ny > .5 ? .2 : .22) * (Math.abs(ny) < .7 ? 1 - .34 * Math.exp(-yr * 2.4) : 1) * (1 - .16 * clamp((Math.abs(x) - 8) / 3, 0, 1)); o[0] = k * 1.02; o[1] = k; o[2] = k * .95; },
  day(x, yr, u, nx, ny, nz) { if (u < IN) return (ny > .5 ? .62 : nz > .5 ? .5 : .4) * (1 - .4 * smooth((u - 11) / 14)); if (u > OUT) return (ny > .5 ? .75 : nz > .5 ? .42 : .5) * (.55 + .45 * smooth((u - OUT) / 16)); return (ny > .5 ? .5 : ny < -.5 ? .1 : nz > .5 ? .3 : .22) * Math.exp(-(u - IN) / 4) + (ny > .5 ? .7 : ny < -.5 ? .16 : nz < -.5 ? .5 : .34) * Math.exp(-(OUT - u) / 6); } });
const rowsOf = (a, b, h, xs, k = 1, r = 8) => { for (let u = a; u < b - .5; u += 6.4) for (const x of xs) S.lamp([x, Y0 + h - .08, u], [x, Y0 + h - .08, Math.min(b, u + 6.4)], [.34 * k, .33 * k, .305 * k], r, .1); };
rowsOf(IN + .6, 88, HA, [-8.6, -2.4, 2.4, 8.6]); rowsOf(88, 116, HA, [-1.6, 1.6]); rowsOf(116, 175, HB, [-6.5, -1.6, 1.6, 6.5]); rowsOf(175, 205, HA, [-1.6, 1.6]); rowsOf(205, 252, HD, [-8, -2.6, 3.4]); rowsOf(252, OUT, HD, [-2, 2]);
S.lamp([0, 3.2, 10], [0, 3.2, 25], [1.2, 1.15, 1.05], 11, .3); S.lamp([0, 3.2, 260], [0, 3.2, 277], [1.2, 1.15, 1.05], 11, .3);   // under the glass over the steps

/* ---------- parts: most of them the station's (station.js) ---------- */
const { tiles, line, dots, face, wall, across, panels, lampRound, column, hung, flat, screen, bench, steps, sides, canopy } = parts({ S, base, Y0, X, WX, SOF: Y0 + HA, TOP: Y0 + HA, CR: .56 });
const lvl = () => Y0, dark = (d, name, u, x0, x1, top, h = .5) => hung(d, name, u, x0, x1, h, top, C.black);
// where a ceiling grows lower: its edge, seen by who comes (from x0 to x1 at u, h0 up to h1 over the floor)
const lintel = (d, u, x0, x1, h0, h1) => { const n = Math.round((x1 - x0) / 1.6), z = d.S.dc - u; for (let i = 0; i < n; i++) d.S.quad([lerp(x0, x1, i / n), Y0 + h0, z], [lerp(x0, x1, (i + 1) / n), Y0 + h0, z], [lerp(x0, x1, (i + 1) / n), Y0 + h1 + .02, z], [lerp(x0, x1, i / n), Y0 + h1 + .02, z], GLOSS, mul(C.panel, tones(i, 2))); };
// plates of steel beside moving steps, from x0 to x1 along the ground
const plates = (d, x0, x1, a, b, Y = base) => { const n = Math.ceil((b - a) / 1.5), z = u => d.S.dc - u; for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); d.S.quad([x0, Y(p) - .01, z(p)], [x1, Y(p) - .01, z(p)], [x1, Y(q) - .01, z(q)], [x0, Y(q) - .01, z(q)], GLOSS, C.steelD); } };
// rows of round lamps in a ceiling y high; on a phone every other one of the outer rows
const lamps = (d, a, b, y, xs, u0 = 28) => { for (let i = Math.ceil((a - u0) / 3.2); u0 + i * 3.2 < b; i++) xs.forEach((x, k) => { if (!d.P.mob || k < 2 || i % 2) lampRound(d, x, y, u0 + i * 3.2); }); };
// the station's name on a wall: a blue band, the long white field, the next station at one end
function name(d, s, x, u, l) { const n = Math.round(l * 2 / 1.2); for (let i = 0; i < n; i++) face(d.S, s, s * (x - .03), lerp(u - l, u + l, i / n), lerp(u - l, u + l, (i + 1) / n), Y0 + 1.5, Y0 + 1.92, GLOSS, C.blue); flat(d, s, u - 1.2, u + 1.2, 1.39, 2.03, 'pill', 0, [1, 1, 1], x - .06); if (s > 0) flat(d, s, u - l - 1.5, u - l, 1.5, 1.92, 'next', 0, [1, 1, 1], x - .03); }
// a balustrade of glass with its rail along the way, from a to b; Y: the ground there
function fence(d, x, a, b, Y, s, h = .95) { const { S: K, N } = d; const n = Math.ceil((b - a) / 1.5); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), A = [x, Y(p), K.dc - p], B = [x, Y(q), K.dc - q], up = (v, k) => [v[0], v[1] + k, v[2]]; K.rod(up(A, h), up(B, h), .045, GLOSS, C.blk, 6); K.rod(up(A, h - .06), up(B, h - .06), .02, GLOSS, C.steel, 4); K.quad([x - .11, A[1] + .2, A[2]], [x + .11, A[1] + .2, A[2]], [x + .11, B[1] + .2, B[2]], [x - .11, B[1] + .2, B[2]], GLOSS, C.steel); s > 0 ? K.quad([x - .11, B[1], B[2]], [x - .11, A[1], A[2]], [x - .11, A[1] + .2, A[2]], [x - .11, B[1] + .2, B[2]], GLOSS, C.steelD) : K.quad([x + .11, A[1], A[2]], [x + .11, B[1], B[2]], [x + .11, B[1] + .2, B[2]], [x + .11, A[1] + .2, A[2]], GLOSS, C.steelD); d.X.quad([x, A[1] + .2, A[2]], [x, B[1] + .2, B[2]], [x, B[1] + h - .1, B[2]], [x, A[1] + h - .1, A[2]], 0, [.035, .042, .042]); N.box(x - .012, x + .012, A[1] + .2, A[1] + h - .06, A[2] - .012, A[2] + .012, P0, C.steel, 'FRL'); } }
// a moving walkway between x0 and x1 from a to b, or where the ground slopes an escalator: its treads and the marks on its rails run at v m/s (against u: negative)
function walk(P, d, x0, x1, a, b, Y, v, s) {
  fence(d, s > 0 ? x0 : x1, a, b, Y, s); fence(d, s > 0 ? x1 : x0, a, b, Y, s); for (const [u, e] of [[a, -1], [b, 1]]) for (const x of [x0, x1]) { const N = [[0, .95], [.28, .84], [.4, .57], [.28, .3], [0, .2]].map(([p, h]) => [x, Y(u) + h, d.S.dc - u - e * p]); for (let i = 0; i < 4; i++) d.N.rod(N[i], N[i + 1], .045, GLOSS, C.blk, 6); d.N.box(x - .11, x + .11, Y(u), Y(u) + .2, d.S.dc - u - (e > 0 ? .16 : 0), d.S.dc - u + (e > 0 ? 0 : .16), GLOSS, C.steelD, 'FT'); }   // the rails go down round the ends d.F.wet = .2; d.F.run(a, b, [[x0 + .1, .03], [x1 - .1, .03]], G.GRAIN, hex('#33373a'), { step: 2, Y }); for (const u of [a - .5, b]) { d.F.wet = .3; d.F.run(u, u + .5, [[x0 + .1, .034], [x1 - .1, .034]], G.GRAIN, C.steel, { step: 1, Y: u < a ? w => Y(Math.max(w, a)) : w => Y(Math.min(w, b)) }); }
  const T = .4, g = (Y(b) - Y(a)) / (b - a), n = Math.floor((b - a) / T) - 1, mid = (a + b) / 2, slope = Math.abs(g) > .02, tr = hex('#6d7478'), m = S.loose(k => { k.dc = 0;
    for (let i = 0; i < n; i++) { const u = a + T * i + .12, w = u + (slope ? T : .22), z = mid - u, z2 = mid - w, y = Y(u) + .036 - Y(mid), y2 = Y(w) + .036 - Y(mid), t = slope ? Math.max(y, y2) : y;   // an escalator's steps lie level
      k.quad([x0 + .14, slope ? t : y, z], [x1 - .14, slope ? t : y, z], [x1 - .14, slope ? t : y2, z2], [x0 + .14, slope ? t : y2, z2], P0, slope ? mul(tr, i % 2 ? .8 : .72) : i % 6 === 0 ? C.yel : tr); if (slope) { if (g > 0) k.quad([x0 + .14, y, z], [x1 - .14, y, z], [x1 - .14, t, z], [x0 + .14, t, z], P0, hex('#3a3e41')); for (const x of [x0 + .14, x1 - .2]) k.quad([x, t + .003, z], [x + .06, t + .003, z], [x + .06, t + .003, z2], [x, t + .003, z2], P0, C.yel); }
      if (i % 3 === 0) for (const x of [x0, x1]) { const h = .996, e = Y(u + .22) + .036 - Y(mid), f = mid - u - .22; k.quad([x - .03, y + h - .036, z], [x + .03, y + h - .036, z], [x + .03, e + h - .036, f], [x - .03, e + h - .036, f], LIT, [.55, .57, .57]); } } }, () => slope ? 1.1 : .42);
  P.stand(m, 0, Y(mid), mid); let t = 0; const L = T * 6, z0 = P.z(mid); P.tick((u, dt) => { t = (t + v * dt + L) % L; const q = v > 0 ? t : t - L; m.position.z = z0 - q; m.position.y = Y(mid) + g * q; });
}

/* ---------- the pieces ---------- */
const GATE = 78, WALKS = [119, 172];
export const pieces = packed([
  // in at exit 3, down the steps, the hall
  [0, 48, P => S.dig(P, d => { entry(P, d); hall(d, IN, 48); side(P, d, IN, 48); })],
  [48, 88, P => S.dig(P, d => { hall(d, 48, 88); side(P, d, 48, 88); gates(P, d, GATE); })],
  // left round the corner, along the station's name
  [88, 116, P => S.dig(P, d => corner(P, d, 88, 116, WX, 'way1', ['s0', 's2']))],
  // the passage and its moving walkways
  [116, 175, P => S.dig(P, d => passage(P, d, 116, 175))],
  [175, 205, P => S.dig(P, d => corner(P, d, 175, 205, 6.9, 'way2', ['s1', 's3']))],
  [205, 252, P => S.dig(P, d => platform(P, d, 205, 252))],
  [252, 308, P => S.dig(P, d => leave(P, d))]
]);

/* ---------- the hall between the columns ---------- */
function hall(d, a, b) {
  tiles(d, a, b, [-WX, -8.6, -6.1, -4.7, -3.1, -1.5, 0, 1.5, 3.1, 4.7, 6.1, 8.6, WX], j => j === 2 || j === 9); panels(d, a, b, -WX, WX, Y0 + HA, 14); lamps(d, Math.max(a, 28), b, Y0 + HA, [-2.36, 2.36, -8.64, 8.64]); line(d, 2.9, Math.max(a, 31), b);
  for (const s of [-1, 1]) { wall(d, s, s * WX, a, b, HA); for (let u = 36; u < 88; u += 8) if (u >= a && u < b) column(d, s * 5.4, u); }
}
// what stands along the hall's walls
function side(P, d, a, b) {
  const { S: K, N } = d, z = u => K.dc - u, on = u => u >= a && u < b, cab = (s, u, w, dp, h, n, kind = LIT, col = [.95, .95, .95]) => { const x = s * WX, x1 = x - s * dp; K.box(Math.min(x, x1), Math.max(x, x1), Y0, Y0 + h, z(u + w / 2), z(u - w / 2), GLOSS, C.steelD, (s > 0 ? 'L' : 'R') + 'FT'); K.wallPic(s, x1 - s * .012, u - w / 2 + .03, u + w / 2 - .03, Y0 + .05, Y0 + h - .05, S.pic(n), col, kind); };
  if (on(40)) { for (const u of [37.2, 38.6, 40]) cab(-1, u, 1.15, .7, 2.1, 'tick'); screen(d, -1, 44, 'map', 1.9, .8, 2.5); for (const u of [36.4, 39.4, 42.4]) cab(1, u, 2.8, .55, 2.15, 'lock', 0); dark(d, 'way1', 40, -2.3, 2.3, Y0 + HA); standers(P, [[-9.4, Y0, 38.4, -1.4, 1], [9.5, Y0, 42.8, 1.5, 0]], 2.2); }
  if (on(50)) {
    cab(1, 49.4, 1.2, .8, 2, 'vend'); cab(1, 50.8, 1.2, .8, 2, 'vend'); for (const [u, s, n] of [[49.4, -1, 's0'], [57.4, -1, 's3'], [57.4, 1, 's1'], [65.4, 1, 's2']]) screen(d, s, u, n); bench(d, -1, 53.4, 2.4); bench(d, 1, 61.4, 2.4); dark(d, 'way1', 60, -2.3, 2.3, Y0 + HA); K.signPic(6.6, 7.6, Y0 + 2.7, Y0 + 3.3, 73.6, S.pic('toilet'), [1, 1, 1], LIT); for (const x of [6.8, 7.4]) N.rod([x, Y0 + 3.3, z(73.6)], [x, Y0 + HA, z(73.6)], .014, P0, C.steelD, 4);
    // the information desk beside the gates: a room in the wall, a counter of granite, a window from side to side, its board over it
    { const x0 = -WX, x1 = -8.2, u0 = 67.2, u1 = 74.4, n = 3; K.box(x0, x1, Y0, Y0 + 1.02, z(u1), z(u0), W.STONE, C.gran, 'FR'); K.box(x0, x1 + .16, Y0 + 1.02, Y0 + 1.08, z(u1), z(u0) + .04, GLOSS, C.steelD, 'FRT'); K.box(x0, x1, Y0 + 2.4, Y0 + HA, z(u1), z(u0), GLOSS, C.panel, 'FRD');
      for (let i = 0; i < n; i++) { const p = lerp(u0, u1, i / n), q = lerp(u0, u1, (i + 1) / n), t = S.pic('desk'); K.wallPic(-1, x1 - .1, p, q, Y0 + 1.06, Y0 + 2.4, i % 2 ? t : [t[2], t[1], t[0], t[3]], [.9, .9, .9], LIT); K.box(x1 - .1, x1 + .02, Y0 + 1.06, Y0 + 2.4, z(p) - .04, z(p) + .04, GLOSS, C.steelD, 'FRB'); } K.signPic(x0, x1, Y0 + 1.06, Y0 + 2.4, u0, S.pic('desk'), [.75, .75, .75], LIT);
      K.wallPic(-1, x1 + .02, u0 + 1.2, u1 - 1.2, Y0 + 2.62, Y0 + 3.26, S.pic('help'), [1.05, 1.05, 1.05], LIT); K.signPic(x0 + .1, x1 - .1, Y0 + 2.7, Y0 + 3.06, u0 - .02, S.pic('help'), [1.05, 1.05, 1.05], LIT); }
    glassLift(P, d, 8.9, 84.4); standers(P, [[-7.3, Y0, 71, -1.6, 3], [9.4, Y0, 50.2, 1.6, 2], [7.6, Y0, 82.4, 0, 1], [-8.8, Y0, 58, -1.5, 4]], 2.2);
  }
}
// the glass lift: its cabin comes down and goes up again through the ceiling
function glassLift(P, d, x, u) {
  const { S: K } = d, z = K.dc - u, w = 1.05; for (const a of [-w, w]) for (const b of [-w, w]) K.box(x + a - .06, x + a + .06, Y0, Y0 + HA, z + b - .06, z + b + .06, GLOSS, C.steel, 'FRL'); for (const y of [2.3, HA - .08]) for (const [x0, x1, z0, z1] of [[-w, w, w - .04, w + .04], [-w - .04, -w + .04, -w, w]]) K.box(x + x0, x + x1, Y0 + y - .05, Y0 + y + .05, z + z0, z + z1, GLOSS, C.steel, 'FLD');
  for (let i = 0; i < 2; i++) { d.X.quad([x - w, Y0 + .05, z + w], [x + w, Y0 + .05, z + w], [x + w, Y0 + HA, z + w], [x - w, Y0 + HA, z + w], 0, [.02, .028, .028]); d.X.quad([x - w, Y0 + .05, z - w], [x - w, Y0 + .05, z + w], [x - w, Y0 + HA, z + w], [x - w, Y0 + HA, z - w], 0, [.02, .028, .028]); } K.signPic(x - .7, x + .7, Y0 + 2.4, Y0 + 3.1, u - w - .07, S.pic('lift'), [1, 1, 1], LIT);
  const m = S.loose(k => { const q = w - .12; k.box(-q, q, 0, .1, -q, q, GLOSS, C.steelD, 'FRLT'); k.box(-q, q, 2.2, 2.32, -q, q, GLOSS, C.steelD, 'FRLD'); k.quad([-q, .1, -q], [q, .1, -q], [q, 2.2, -q], [-q, 2.2, -q], LIT, [.72, .7, .64]); k.quad([q, .1, -q], [q, .1, q], [q, 2.2, q], [q, 2.2, -q], LIT, [.56, .55, .5]); for (const s of [-1, 1]) k.box(s * q - .03, s * q + .03, .1, 2.2, q - .06, q, GLOSS, C.steel, 'FRL'); }); P.stand(m, x, Y0, u); let t = 0; P.tick((v, dt) => { t += dt; m.position.y = Y0 + .04 + 3.8 * smooth(.5 + .75 * Math.sin(t * .42 + 1.9)); });
}
// the ticket gates: a row of cabinets across the hall. Those of the three middle lanes are things in the way (see rows)
const CAB = [-3.45, -1.17, 1.17, 3.45];
const cabinet = (K, x, y, z, c = C.steel) => { K.box(x - .13, x + .13, y, y + .92, z - .85, z + .85, GLOSS, c, 'FBRL'); K.box(x - .15, x + .15, y + .92, y + 1, z - .9, z + .9, GLOSS, C.blk, 'FBRLT'); K.quad([x - .1, y + 1.004, z + .8], [x + .1, y + 1.004, z + .8], [x + .1, y + 1.004, z + .45], [x - .1, y + 1.004, z + .45], LIT, [.35, .75, .95]); };
function gates(P, d, u) {
  const { S: K, N } = d, z = K.dc - u; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = s * (4.65 + i * 1.1); if (Math.abs(x) > 10.6) continue; cabinet(K, x, Y0, z); K.signPic(x - .11, x + .11, Y0 + .55, Y0 + .7, u - .86, S.pic(i % 3 ? 'gate' : 'shut'), [1, 1, 1], LIT); for (const q of [-1, 1]) if (Math.abs(x + q * .13) < 10.4) N.quad([Math.min(x + q * .13, x + q * .5), Y0 + .3, z], [Math.max(x + q * .13, x + q * .5), Y0 + .3, z], [Math.max(x + q * .13, x + q * .5), Y0 + .86, z], [Math.min(x + q * .13, x + q * .5), Y0 + .86, z], LIT, [.42, .5, .5]); }
  K.box(-WX, WX, Y0 + 2.62, Y0 + 2.7, z - .1, z + .1, GLOSS, C.steelD, 'FD'); for (const x of [-10.9, -4.9, 4.9, 10.9]) K.box(x - .04, x + .04, Y0 + 2.62, Y0 + HA, z - .04, z + .04, GLOSS, C.steelD, 'FRL'); for (const s of [-1, 1]) P.hard(s * 4.65, u, .13, .85, Y0, Y0 + 1, 'wall');
}

/* ---------- round the corners and along the passage ---------- */
// a square corner to the left: on its outer wall the station's name, on the inner one a screen, a hydrant's door. w0: half the width of what lies before it
function corner(P, d, a, b, w0, board, pics) {
  const X1 = 4.9, X0 = -4.5, m = (a + b) / 2; tiles(d, a, b, span(X0, X1, 7)); panels(d, a, b, X0, X1, Y0 + HA, 6); lamps(d, a + .6, b, Y0 + HA, [-1.37, 1.77]); wall(d, 1, X1, a, b, HA); wall(d, -1, X0, a, b, HA, 1.3); line(d, -2.9, a, b); across(d, X1, w0, a, HA, 1); across(d, -w0, X0, a, HA, 1);
  name(d, 1, X1, m, 6.4); for (const [u, n] of [[a + 3, pics[0]], [b - 3, pics[1]]]) screen(d, 1, u, n, 1.12, .62, 2.44, X1); for (const [s, x, u] of [[-1, X0, a + 4], [-1, X0, b - 4]]) { const { S: K } = d, z = K.dc - u; K.box(Math.min(s * -x, s * -x - s * .08), Math.max(s * -x, s * -x - s * .08), Y0 + .5, Y0 + 1.8, z - .47, z + .47, GLOSS, C.steelD, s > 0 ? 'LFBT' : 'RFBT'); flat(d, s, u - .45, u + .45, .52, 1.78, 'hyd', 0, [1, 1, 1], Math.abs(x) - .09); }
  dark(d, board, a + 1.4, -2.3, 2.3, Y0 + HA);
}
function passage(P, d, a, b) {
  const { S: K } = d, X1 = 6.9; lintel(d, a, -4.5, 4.9, HB, HA); tiles(d, a, b, [-X1, -5.7, -4, -2.6, -1.3, 0, 1.3, 2.6, 4, 5.7, X1]); panels(d, a, b, -6.4, 6.4, Y0 + HB, 8); lamps(d, a + .8, b, Y0 + HB, [-2.4, 2.4]); line(d, -2.9, 120, 172);
  for (const s of [-1, 1]) { wall(d, s, s * X1, a, b, HB);
    // a seam of light where the wall meets the ceiling
    const n = Math.round((b - a) / 3), z = u => K.dc - u, xa = Math.min(s * 6.4, s * X1), xb = Math.max(s * 6.4, s * X1); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), y = Y0 + HB; K.quad([xa, y + .1, z(p)], [xa, y + .1, z(q)], [xb, y + .1, z(q)], [xb, y + .1, z(p)], LIT, C.white); face(K, s, s * 6.41, p, q, y - .02, y + .1, P0, C.white); face(K, s, s * (X1 - .02), p, q, y - .03, y + .05, TUBE, [.32, .305, .27]); }
    for (let i = 0; i < 7; i++) { const u = 120.6 + i * 8.2 + (s > 0 ? 0 : 4.1); if (u < b - 1) screen(d, s, u, 's' + (i * 3 + (s > 0 ? 0 : 1)) % 4, 1.12, .9, 2.72, X1); } }
  walk(P, d, 4.0, 5.7, WALKS[0], WALKS[1], lvl, .75, 1); walk(P, d, -5.7, -4.0, WALKS[0], WALKS[1], lvl, -.75, -1);
  for (const u of [121, 150]) dark(d, 'belt', u, 3.7, 6.1, Y0 + HB, .26); dark(d, 'way1', 134, -2.2, 2.2, Y0 + HB, .48); dark(d, 'way1', 158, -2.2, 2.2, Y0 + HB, .48);
}

/* ---------- the way in: steps and an escalator under a roof of glass ---------- */
function entry(P, d) {
  const { S: K, N } = d, { H: B, D, L, r } = P, z = u => P.z(u), slab = hex('#a59e94'), FAR = 60, lay = granite(P), fill = (x0, x1, u0, u1, y) => { const n = Math.ceil((x1 - x0) / 5), m = Math.ceil((u1 - u0) / 5); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = lerp(x0, x1, i / n), q = lerp(x0, x1, (i + 1) / n), a = lerp(u0, u1, j / m), b = lerp(u0, u1, (j + 1) / m); lay([[p, a], [q, a], [q, b], [p, b]], y); } };
  // the forecourt: granite to the steps, the pavement about it
  fill(-9.6, 9.6, -.05, 9, .012); fill(-X, X, 9, DOWN[0], .012); dots(d, -X + .2, 3.1, DOWN[0] - .5, .03); for (const s of [-1, 1]) { P.floor(-.05, 60, s > 0 ? 9.6 : -FAR, s > 0 ? FAR : -9.6, .01, G.SLAB, slab, 9); B.box(Math.min(s * (X + .2), s * 9.6), Math.max(s * (X + .2), s * 9.6), 0, .012, z(60), z(9), W.CONC, slab, 'T'); } B.box(-X - .3, X + .3, 0, .012, z(60), z(IN + .1), W.CONC, slab, 'T');
  // down: two flights with a landing between, the escalator at the right
  steps(d, [DOWN[0], 19.2], -X, 3.3); d.F.wet = .3; d.F.run(19.2, 22.4, span(-X, 3.3, 5).map(x => [x, -.02]), G.GRAIN, C.step, { step: 1.1, Y: base }); steps(d, [22.4, DOWN[1]], -X, 3.3); d.F.run(DOWN[1], 31, [[3.2, 0], [X, 0]], G.GRAIN, C.floor, { step: 1, Y: base });
  const slant = u => u < DOWN[0] ? 0 : u > DOWN[1] ? Y0 : lerp(0, Y0, (u - DOWN[0]) / (DOWN[1] - DOWN[0])); walk(P, d, 3.4, 5.3, DOWN[0], DOWN[1], slant, -.65, 1); plates(d, 3.3, X, DOWN[0] - .6, DOWN[1] + .1, slant); for (let u = DOWN[0]; u < DOWN[1]; u += 1.6) { const q = (x, h0, h1) => K.quad([x, slant(u + 1.6) + h0, K.dc - u - 1.6], [x, slant(u) + h0, K.dc - u], [x, slant(u) + h1, K.dc - u], [x, slant(u + 1.6) + h1, K.dc - u - 1.6], GLOSS, C.steelD); q(3.3, -.7, 0); q(X + .02, -.02, .7); }   // the moving steps run straight down, past the landing dots(d, -X + .2, 3.1, DOWN[1] + .5);
  for (let u = 12.4; u < DOWN[1]; u += 1.2) { const v = Math.min(DOWN[1], u + 1.2), h = RAILS[0].h - .045, x = RAILS[0].x; K.rod([x, base(u) + h, K.dc - u], [x, base(v) + h, K.dc - v], .045, GLOSS, C.steel, 7); K.rod([x, base(u) - .1, K.dc - u], [x, base(u) + h, K.dc - u], .028, GLOSS, C.steel, 5); }   // the rail between them is there to be ridden
  sides(d, P, 10.8, IN + .1, 0, X); canopy(P, d, 10.4, IN + 1.4, SHED, 'ex3', X, 1.14);
  { const k = K.dc - IN; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x0 = lerp(-X, X, i / 8) + .012, x1 = lerp(-X, X, (i + 1) / 8) - .012, y0 = lerp(Y0 + HA, SHED, j / 4) + .012, y1 = lerp(Y0 + HA, SHED, (j + 1) / 4) - .012; K.quad([x0, y0, k], [x1, y0, k], [x1, y1, k], [x0, y1, k], GLOSS, mul(C.panel, tones(i, j))); } K.quad([-X, Y0 + HA, k - .012], [X, Y0 + HA, k - .012], [X, SHED, k - .012], [-X, SHED, k - .012], P0, C.joint);   // the wall over the way in
    K.signPic(-2.6, 2.6, Y0 + HA + .14, Y0 + HA + .71, IN - .12, S.pic('way1'), [1.05, 1.05, 1.05], LIT); K.box(-2.66, 2.66, Y0 + HA + .08, Y0 + HA + .77, k + .01, k + .1, P0, C.black, 'FRLTD'); }
  for (const [x0, x1] of [[-WX, -X], [X, WX]]) K.quad([x1, Y0, K.dc - IN - .02], [x0, Y0, K.dc - IN - .02], [x0, Y0 + HA, K.dc - IN - .02], [x1, Y0 + HA, K.dc - IN - .02], GLOSS, C.panel);
  // over it: office houses, trees, a row of bicycles, bollards
  tower(P, -48, -16, 26, 58, 34, 'sky', { rich: !P.mob, door: 1 }); tower(P, 15, 50, 30, 60, 26, P.mob ? 'sky' : 'band', { door: -1 }); for (const [x, u] of [[-9, 11], [9.2, 12], [-9.2, 20], [9.4, 21], [-15, 6], [16, 5.4], [-24, 9], [26, 10]].slice(0, P.mob ? 4 : 8)) H.tree(P, x, u, 1, 0, .01, { sc: .8 + r() * .25 });
  for (const s of [-1, 1]) { B.box(Math.min(s * 6.2, s * 7), Math.max(s * 6.2, s * 7), 0, .42, z(26), z(12.4), W.STONE, C.gran, 'FRLT'); for (let u = 13; u < 26; u += 1.35) L.dome(s * 6.6, .55, z(u), .5, .42, .8, 16, 1, .3, r, { seg: 6, ring: 3, tint: [.95, 1.05, .85] }); for (let i = 0; i < 4; i++) { const x = s * (4.6 + i * 1.5); D.rod([x, 0, z(7.4)], [x, .85, z(7.4)], .075, P0, HC.steel, 8); D.disc(x, .85, z(7.4), .075, P0, HC.steel, 8); } }
  for (let i = 0; i < 4; i++) H.prop(P, i % 3 ? 'pubbike' : 'kick', 8.4 + i * .75, 3.6, .01, .35, 60);
}

/* ---------- the platform ---------- */
// one carriage's side from u0 on, 19.6 m long, at x, seen from side s (1: it stands on the right): windows with the lit inside, doors, a stripe
const CAR = 19.6, DOORS = [2.4, 7.2, 12, 16.8];
function carriage(K, s, x, u0, open) {
  const y = Y0 - .02, q = (a, b, h0, h1, L, col) => { const A = [x, y + h0, K.dc - a], B = [x, y + h0, K.dc - b], E = [x, y + h1, K.dc - b], F = [x, y + h1, K.dc - a]; s > 0 ? K.quad(B, A, F, E, L, col) : K.quad(A, B, E, F, L, col); }, u1 = u0 + CAR - .4, cab = S.pic('cab'), door = S.pic('door'), w = .68;
  q(u0, u1, 2.35, 3.1, GLOSS, C.car); q(u0, u1, 2.12, 2.35, GLOSS, C.red); K.box(x - .02, x + .02, y + 3.1, y + 3.14, K.dc - u1, K.dc - u0, P0, C.steelD, 'RL'); let p = u0; for (const v of [...DOORS, 99]) { const e = v > 90 ? u1 : u0 + v - w; q(p, e, -.9, .95, GLOSS, C.car); q(p, e, .95, 1.02, GLOSS, C.red); q(p, e, 1.92, 2.12, GLOSS, C.car); const n = Math.max(1, Math.round((e - p) / 1.75)); for (let i = 0; i < n; i++) { const a = lerp(p, e, i / n) + .12, b = lerp(p, e, (i + 1) / n) - .12, t = ((v * 3 + i * 5) % 8) / 10; K.wallPic(s, x - s * .01, a, b, y + 1.02, y + 1.92, [lerp(cab[0], cab[2], t), cab[1], lerp(cab[0], cab[2], t + .2), cab[3]], [1, 1, 1], LIT); q(lerp(p, e, i / n), a, 1.02, 1.92, GLOSS, C.blk); q(b, lerp(p, e, (i + 1) / n), 1.02, 1.92, GLOSS, C.blk); } if (v < 90) { if (open) K.wallPic(s, x + s * .3, u0 + v - 1.2, u0 + v + 1.2, y - .4, y + 2.12, [cab[0], cab[1], lerp(cab[0], cab[2], .28), cab[3]], [1, 1, 1], LIT); else K.wallPic(s, x - s * .012, u0 + v - w, u0 + v + w, y - .1, y + 2.12, door, [.9, .9, .88], LIT); p = u0 + v + w; } }
}
// the screen between platform and track at s * x: a white header with the station's name, wide white posts, dark glass between; near: all of it, with the yellow tiles before each door
function screens(d, s, x, a, b, u0, near) {
  const { S: K, N } = d, z = u => K.dc - u, side = (p, q, h0, h1, L, c, e = 0) => face(K, s, s * (x - e), p, q, Y0 + h0, Y0 + h1, L, c), n = Math.round((b - a) / 3); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); side(p, q, 0, .14, P0, C.blk); side(p, q, .14, .24, GLOSS, C.white, .03); side(p, q, 2.2, 2.32, GLOSS, C.steel, .05); side(p, q, 2.32, 3.02, GLOSS, C.white, .02); const u1 = [Math.min(s * x, s * (x + .2)), Math.max(s * x, s * (x + .2))]; K.quad([u1[0], Y0 + 2.2, z(p)], [u1[0], Y0 + 2.2, z(q)], [u1[1], Y0 + 2.2, z(q)], [u1[1], Y0 + 2.2, z(p)], P0, C.steelD);
    // the beam over it, out to the ceiling
    const e = x - .42, xa = Math.min(s * e, s * x), xb = Math.max(s * e, s * x); K.quad([xa, Y0 + 3.02, z(p)], [xa, Y0 + 3.02, z(q)], [xb, Y0 + 3.02, z(q)], [xb, Y0 + 3.02, z(p)], P0, C.panelD); face(K, s, s * e, p, q, Y0 + 3.02, Y0 + HD, GLOSS, C.panel); }
  const cs = []; for (let c = u0; c < b; c += CAR) for (const v of DOORS) if (c + v > a + 1.4 && c + v < b - 1.4) cs.push(c + v); let p = a; for (const c of [...cs, null]) { const e = c === null ? b : c - 1.18;
    if (e - p > .1) { const m = Math.max(1, Math.round((e - p) / 1.5)); for (let i = 0; i < m; i++) { const q0 = lerp(p, e, i / m), q1 = lerp(p, e, (i + 1) / m); if (i) K.box(s * x - .03, s * x + .03, Y0 + .2, Y0 + 2.2, z(q0) - .035, z(q0) + .035, GLOSS, C.white, s > 0 ? 'FBL' : 'FBR'); d.X.quad([s * x, Y0 + .24, z(q0)], [s * x, Y0 + .24, z(q1)], [s * x, Y0 + 2.2, z(q1)], [s * x, Y0 + 2.2, z(q0)], 0, [.02, .026, .026]); } }
    if (c === null) break; for (const e of [-1, 1]) K.box(s * x - .07, s * x + .07, Y0, Y0 + 2.2, z(c + e * 1.05) - .13, z(c + e * 1.05) + .13, GLOSS, C.white, s > 0 ? 'FBL' : 'FBR'); K.box(s * x - .025, s * x + .025, Y0 + .1, Y0 + 2.2, z(c) - .03, z(c) + .03, GLOSS, C.steel, s > 0 ? 'FBL' : 'FBR'); d.X.quad([s * x, Y0 + .14, z(c - .92)], [s * x, Y0 + .14, z(c + .92)], [s * x, Y0 + 2.2, z(c + .92)], [s * x, Y0 + 2.2, z(c - .92)], 0, [.012, .016, .017]);
    if (near) { K.wallPic(s, s * (x - .035), c - .9, c + .9, Y0 + .98, Y0 + 1.13, S.pic('lean')); d.F.wet = .1; for (const e of [-.6, 0]) d.F.floorPic(Math.min(s * (x - .95), s * (x - .35)), Math.max(s * (x - .95), s * (x - .35)), c + e, c + e + .6, () => Y0 + .012, S.pic('dots')); K.box(s * (x - .1) - .012, s * (x - .1) + .012, Y0 + 2.4, Y0 + 2.5, z(c) - .2, z(c) + .2, LIT, [.75, .18, .13], s > 0 ? 'L' : 'R'); } p = c + 1.18; }
  for (let c = u0; c < b; c += 9.8) if (c + 9.7 < b && c > a) K.wallPic(s, s * (x - .035), c + .1, c + 9.7, Y0 + 2.34, Y0 + 2.98, S.pic('head'));
}
function platform(P, d, a, b) {
  const { S: K, N } = d, X1 = 5.3, z = u => K.dc - u; tiles(d, a, b, [-WX, -8.6, -6, -4.6, -3, -1.5, 0, 1.5, 3, 4.2, X1]); panels(d, a, b, -WX, 4.9, Y0 + HD, 10); lintel(d, a, -4.5, 4.9, HD, HA); lamps(d, a + 1, b, Y0 + HD, [3.31, -2.25, -8.6]); for (let u = 209; u < b; u += 8) column(d, -5.3, u, Y0 + HD);
  screens(d, 1, X1, a, b, a - 3, true); screens(d, -1, WX, a, b, a - 3, false);
  // the dark of the near track; the far one is filled by a train that stands
  K.mir = 0; K.run(a, b, [[X1, -1.2], [9.4, -1.2], [9.4, 3.6]], W.CONC, C.dark, { step: 4, Y: lvl }); for (let u = a + 3; u < b; u += 8) K.box(9.25, 9.35, Y0 + 2.2, Y0 + 2.3, z(u) - .5, z(u) + .5, TUBE, [.3, .32, .3], 'L'); K.quad([X1, Y0 - 1.2, z(b) - .4], [9.6, Y0 - 1.2, z(b) - .4], [9.6, Y0 + HD, z(b) - .4], [X1, Y0 + HD, z(b) - .4], LIT, [.01, .01, .012]); K.mir = 1; for (let i = 0; i < 3; i++) { carriage(K, -1, -WX - .92, a - 3 + CAR * i, 1); K.box(-WX - 1.5, -WX - 1.3, Y0 - 1, Y0 + 3.1, z(a - 3 + CAR * (i + 1)), z(a - 3.4 + CAR * (i + 1)), P0, C.blk, 'R'); }
  // the other pulls out as the rider comes round the corner, and keeps beside them for a while
  { const n = CAR * 3, m = S.loose(k => { for (let i = 0; i < 3; i++) carriage(k, 1, 6.22, i * CAR - n, 0); k.box(6.22, 8.8, Y0 - .9, Y0 + 3.1, n - .02, n, GLOSS, C.car, 'F'); k.quad([6.5, Y0 + 1, n + .01], [8.5, Y0 + 1, n + .01], [8.5, Y0 + 2.1, n + .01], [6.5, Y0 + 2.1, n + .01], GLOSS, C.blk); for (const x of [6.55, 8.2]) k.quad([x, Y0 + .5, n + .01], [x + .26, Y0 + .5, n + .01], [x + .26, Y0 + .66, n + .01], [x, Y0 + .66, n + .01], LIT, [.95, .12, .08]); }, (nx, ny) => .3 + .2 * Math.max(0, ny)); P.stand(m, 0, 0, 0); const z0 = P.z(0), Q0 = 207 + n; let q = Q0, v = 0; P.tick((u, dt) => { if (u < 150 || u > 330) { q = Q0; v = 0; } else if (u > 193) { v = Math.min(24, v + 15 * dt); q += v * dt; } m.position.z = z0 - q; m.visible = q < 380 && u > 150 && u < 300; }); }
  // pairs of screens, dark boards, benches between the columns, who waits
  for (const u of [213, 229, 245]) { const y0 = Y0 + 2.56, y1 = Y0 + 3.2, k = z(u); K.box(.9, 3.5, y0 - .05, y1 + .05, k - .14, k - .01, GLOSS, C.blk, 'FRLTD'); K.signPic(.95, 2.18, y0, y1, u, S.pic('air'), [1, 1, 1], LIT); K.signPic(2.22, 3.45, y0, y1, u, S.pic('next1'), [1.1, 1.1, 1.1], LIT); for (const x of [1.5, 2.9]) N.rod([x, y1, k - .07], [x, Y0 + HD, k - .07], .022, P0, C.steelD, 5); } for (const u of [221, 237]) dark(d, 'way3', u, -3.4, .4, Y0 + HD, .42);
  for (const u of [213, 221, 237, 245]) bench(d, -1, u, 2.2, 5.62); standers(P, [[4.3, Y0, 211.4, 1.5, 0], [4.35, Y0, 223.6, 1.6, 1], [4.3, Y0, 233.4, 1.4, 4], [-5.6, Y0, 229.4, 1.4, 2], [-8.4, Y0, 218, -1.5, 0], [-9, Y0, 226.6, -1.4, 3], [-8.2, Y0, 239.4, -1.6, 1]].filter((q, i) => !P.mob || i < 5), 2.2);
  // the end wall, in ochre panels
  { const k = z(b), n = 4; K.quad([-WX, Y0, k - .012], [-XE, Y0, k - .012], [-XE, Y0 + HD, k - .012], [-WX, Y0 + HD, k - .012], P0, C.joint); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const x0 = lerp(-WX, -XE, i / n) + .012, x1 = lerp(-WX, -XE, (i + 1) / n) - .012; K.quad([x0, Y0 + lerp(.1, HD, j / 4) + .012, k], [x1, Y0 + lerp(.1, HD, j / 4) + .012, k], [x1, Y0 + lerp(.1, HD, (j + 1) / 4) - .012, k], [x0, Y0 + lerp(.1, HD, (j + 1) / 4) - .012, k], GLOSS, mul(C.ochre, tones(i, j))); } K.signPic(-9.6, -8.4, Y0 + 2.5, Y0 + 2.94, b - .02, S.pic('exit'), [1, 1, 1], LIT); across(d, X1, XE, b, HD, 1); }
}

/* ---------- up the broad steps between two escalators, out of exit 1 ---------- */
function leave(P, d) {
  const { S: K } = d, { H: B, D, L, r } = P, a = 252, z = u => P.z(u), FAR = 74, [u0, u1] = UP, w = 3.7, lay = granite(P), c = hex('#b9b5ad');
  steps(d, UP, -w - .16, w + .16); for (const s of [-1, 1]) wall(d, s, s * XE, a, OUT, HD); panels(d, a, OUT, -XE, XE, Y0 + HD, 8); lamps(d, a + .8, OUT, Y0 + HD, [-2.3, 2.3]); dots(d, -w + .1, w - .1, a - .4);
  K.mir = 0; for (let i = 0; i < 6; i++) { const k = z(u0 + .12 + i * .02), y1 = Y0 - .01 - i * .56; K.quad([-XE, y1 - .56, k], [XE, y1 - .56, k], [XE, y1, k], [-XE, y1, k], W.STONE, mul(C.step, .8)); } K.mir = 1;   // what the floor's mirror shows of the steps (link.js)
  for (const [x0, x1] of [[-XE, -5.65], [-4.05, -w], [w, 4.05], [5.65, XE]]) plates(d, x0, x1, a, u1 + .1); for (const s of [-1, 1]) for (const [p, q] of [[a, u0 + 1.2], [u1 - .8, u1 + .1]]) plates(d, s > 0 ? 4.05 : -5.65, s > 0 ? 5.65 : -4.05, p, q);
  for (const s of [-1, 1]) walk(P, d, s > 0 ? 3.95 : -5.75, s > 0 ? 5.75 : -3.95, u0 + .6, u1 - .4, base, s * .65, s);
  // from the opening to the street: panels at both sides, a parapet, a roof of glass
  sides(d, P, OUT, u1 + 1.6, 0, XE); canopy(P, d, OUT + 1.2, u1 + 2.4, 3.6, null, XE, 1.14);
  // the square: granite, trees in rows, seats, a low hedge, the street across its end
  const q = (x0, x1, a0, b0) => { const n = Math.ceil((x1 - x0) / 6), m = Math.ceil((b0 - a0) / 6); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = lerp(x0, x1, i / n), s = lerp(x0, x1, (i + 1) / n), e = lerp(a0, b0, j / m), f = lerp(a0, b0, (j + 1) / m); lay([[p, e], [s, e], [s, f], [p, f]], .012); } }, E = u1 + 1.6, ROAD = len - 11.4;
  for (const s of [-1, 1]) { q(s > 0 ? XE + EDGE : -FAR, s > 0 ? FAR : -XE - EDGE, OUT - 6, E); B.box(Math.min(s * (XE + .2), s * (XE + EDGE)), Math.max(s * (XE + .2), s * (XE + EDGE)), 0, .012, z(E), z(OUT - 6), W.CONC, c, 'T'); } q(-FAR, FAR, E, ROAD); q(-XE, XE, u1, E); dots(d, -w + .1, w - .1, u1 + .7, .03);
  P.floor(ROAD, len + .05, -FAR, FAR, .008, G.ASPH, C.asph, 5); P.floor(ROAD - .25, ROAD, -FAR, FAR, .02, G.GRAIN, C.kerb, 5);
  tower(P, -58, -20, 268, 292, 30, 'code', { rich: !P.mob, door: 1 }); tower(P, 19, 60, 266, 291, 38, P.mob ? 'code' : 'sky', { door: -1 }); for (const [x, u] of [[-9.6, 262], [9.8, 264], [-9.4, 272], [9.6, 274], [-9.2, 283], [9.4, 285], [-14, 291], [15, 290]].slice(0, P.mob ? 4 : 8)) H.tree(P, x, u, 1, 0, .01, { sc: .8 + r() * .25 });
  for (const [x, u] of [[-6.9, 281.4], [6.9, 284], [-6.8, 288.6]]) { B.box(x - .55, x + .55, .01, .46, z(u) - 1.3, z(u) + 1.3, W.STONE, C.gran, 'FBRL'); for (let i = 0; i < 4; i++) D.box(x - .57 + i * .29, x - .3 + i * .29, .46, .52, z(u) - 1.32, z(u) + 1.32, W.WOOD, hex('#8d6f4e'), 'FBRLT'); P.hard(x, u, .57, 1.32, 0, .52, 'furn'); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (4.7 + i * 1.5); D.rod([x, 0, z(ROAD - 1)], [x, .85, z(ROAD - 1)], .075, P0, HC.steel, 8); D.disc(x, .85, z(ROAD - 1), .075, P0, HC.steel, 8); }
}

/* ---------- light, ceilings, edges to slide along ---------- */
export const roof = u => u > 10.4 && u < 277 ? (u < IN ? SHED : u > OUT ? 3.6 : Y0 + (u < 116 || u > 175 && u < 205 ? HA : u < 175 ? HB : HD)) - .1 - base(u) : undefined;
export const mood = u => u > IN - 1 && u < OUT + 3 ? { k: 1, abs: 1, expo: 1.2, env: .3, hemi: 1.5, tint: 0xfdf8ee, lamp: { gap: 3.2, y: 3.3, k: 4, far: 11, col: 0xfff0d8 }, ...(u > 232 ? { out: OUT + 3 - u, reach: lerp(130, 480, clamp((u - 232) / 22, 0, 1) ** 2) } : { fog: 0xb9b5ab, near: 70, far: 320 }) } : null;
const RAILS = [{ u: 13, len: 16, x: 2.75, h: .95, name: '계단 난간', kind: 'steel' }, { u: 119.5, len: 52, x: 4.0, h: .99, name: '무빙워크 손잡이', kind: 'steel' }, { u: 119.5, len: 52, x: -4.0, h: .99, name: '무빙워크 손잡이', kind: 'steel' }];
export const rails = RAILS;
export const en = { '계단 난간': 'Stair rail', '무빙워크 손잡이': 'Walkway handrail' };

/* ---------- what is in the way ---------- */
export const things = {
  turnstile: { dim: [.14, .88, 1], n: 1, say: '개찰구에 부딪힘', why: ['개찰구 충돌', '초록 화살표가 켜진 통로로 지나가세요.'], en: ['Hit a ticket gate', 'Hit a ticket gate', 'Take a lane with a green arrow.'], make(K) { K.box(-.13, .13, 0, .92, -.85, .85, P0, C.steel, 'FBRL'); K.box(-.15, .15, .92, 1, -.9, .9, P0, C.blk, 'FBRLT'); K.box(-.05, .05, .5, .8, .85, .86, P0, C.blk, 'F'); } },
  flaps: { dim: [.98, .08, .98], n: 1, say: '닫힌 개찰구에 부딪힘', why: ['닫힌 개찰구 충돌', '빨간 표시가 켜진 통로는 닫혀 있어요. 초록 화살표 쪽으로 가세요.'], en: ['Hit a closed gate', 'Hit a closed gate', 'A lane with a red cross is shut. Head for a green arrow.'], make() { } },
  case: { dim: [.26, .18, .72], n: 3, say: '여행 가방에 부딪힘', why: ['여행 가방 충돌', '세워 둔 가방은 뛰어넘을 수 있어요.'], en: ['Hit a suitcase', 'Hit a suitcase', 'A suitcase standing about can be jumped.'], make(K, r) { const c = [hex('#4d6673'), hex('#8f4a3c'), hex('#8f8a7c')][Math.floor(r() * 3)]; K.box(-.24, .24, .07, .68, -.13, .13, P0, c, 'FBRLT'); for (let i = 0; i < 4; i++) K.box(-.19 + i * .11, -.15 + i * .11, .1, .65, -.142, .142, P0, mul(c, .7), 'FBRL'); for (const x of [-.18, .18]) for (const z of [-.09, .09]) K.rod([x, .04, z], [x + .03, .04, z], .04, 0, C.blk, 7); for (const x of [-.09, .09]) K.rod([x, .68, .08], [x, 1.02, .1], .012, 0, C.steel, 4); K.box(-.11, .11, 1.0, 1.04, .085, .115, 0, C.blk, 'FBTD'); } },
  sweeper: { dim: [.42, .75, 1.1], n: 1, say: '청소 수레에 부딪힘', why: ['청소 수레 충돌', '청소 수레는 넉넉히 비켜 가세요.'], en: ['Hit a cleaning cart', 'Hit a cleaning cart', 'Give the cleaning cart plenty of room.'], make(K) { K.box(-.36, .36, .14, .24, -.7, .7, 0, hex('#4a5358'), 'FBRLT'); K.box(-.33, .33, .24, .92, -.1, .62, 0, hex('#c9a437'), 'FBRLT'); K.box(-.3, .3, .24, .6, -.66, -.16, 0, hex('#5f7486'), 'FBRLT'); for (const x of [-.3, .3]) for (const z of [-.56, .56]) K.rod([x - .03, .09, z], [x + .03, .09, z], .09, 0, C.blk, 8); K.rod([-.2, .6, -.4], [-.26, 1.5, -.5], .016, 0, hex('#c9b48a'), 5); K.rod([.12, .6, -.45], [.2, 1.42, -.3], .016, 0, hex('#c9b48a'), 5); K.box(-.4, -.14, 1.42, 1.62, -.56, -.44, 0, hex('#7fa9b8'), 'FBRLT'); K.rod([-.33, .92, .7], [.33, .92, .7], .022, 0, C.steel, 5); for (const x of [-.33, .33]) K.rod([x, .7, .6], [x, .92, .7], .018, 0, C.steel, 5); } }
};
// a lane of the gates: its two flaps, the arrow or the cross over it. open: the flaps draw back before the rider is there
function lane({ THREE }, w, open) {
  const g = new THREE.Group(), fl = [-1, 1].map(s => { const m = S.loose(k => { const a = -s * .02, b = -s * (w - .16); k.box(Math.min(a, b), Math.max(a, b), .26, .92, -.02, .02, LIT, open ? [.12, .6, .34] : [.85, .1, .06], 'FBTRL'); }); m.position.x = s * (w - .13); g.add(m); return m; });
  const sign = S.loose(k => { k.pic([-.32, 2.18, 0], [.32, 2.18, 0], [.32, 2.58, 0], [-.32, 2.58, 0], S.pic(open ? 'gate' : 'shut'), [1, 1, 1], LIT); k.box(-.36, .36, 2.14, 2.62, -.1, -.01, 0, C.blk, 'FRLD'); for (const s of [-1, 1]) k.box(s * (w - .13) - .1, s * (w - .13) + .1, 1.002, 1.02, .3, .8, LIT, open ? [.25, 1, .5] : [1, .25, .18], 'TF'); }); g.add(sign); let a = 0;
  return { g, t: open ? 'decor' : 'flaps', mv(o, ahead, dt) { if (!open || ahead > 46) return; a = Math.min(1, a + dt * 2.6); fl.forEach((m, i) => { const s = i ? 1 : -1; m.scale.x = 1 - .96 * smooth(a); m.position.x = s * (w - .13); }); } };
}
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)], sd = () => any([-1, 1]), M = [-2.31, 0, 2.31]; let s = sd();
  out.push([22, 'cups', 0, { n: 5, gap: 2.8, y: 1.6 }], [48, 'cups', -s * 1.4, { n: 5 }]);
  { const shut = Math.floor(r() * 3), go = any([0, 1, 2].filter(i => i !== shut)); for (const x of CAB) out.push([GATE, 'turnstile', x, { turn: 0 }]); for (let i = 0; i < 3; i++) out.push([GATE, 'own', M[i], { make: c => lane(c, i === 1 ? 1.17 : 1.14, i !== shut) }]); out.push([GATE, 'cups', M[go], { n: 5, gap: 2.4 }]); }
  s = sd(); out.push([97, 'walk', 1.6, { to: 1 }], [100, 'cups', -1.5, { n: 5 }]);
  s = sd(); out.push([128, 'cups', -s * 1.7, { n: 4 }]); s = -s; out.push([143, 'cups', -s * 1.8, { n: 4 }], [159, any(['wetsign', 'sweeper']), -s * 1.3], [159, 'cups', s * 1.6, { n: 5 }], [176, 'walk', -s * 1.5, { to: 1, jog: r() < .5 }], [190, 'cups', 1.9, { n: 6 }]);
  s = sd(); out.push([216, 'cups', -s * 1.3, { n: 4 }], [231, 'cups', s * 1.5, { n: 4 }], [249, 'case', -s * 1.6], [249, 'case', -s * 2.4]); s = sd(); out.push([268, 'walk', s * 1.7, { to: -1 }], [264, 'cups', -s * 1.2, { n: 5 }], [284, 'cups', 0, { n: 5, gap: 3, y: 1.1 }]); return out;
}
export const folk = [
  { u: 4, x: -6.5, y: .012, at: 's' }, { u: 5, x: 11, y: .012, lo: 5, hi: 30 }, { u: 46, x: -7, y: Y0, v: 1 }, { u: 64, x: 7.4, y: Y0, v: -1 }, { u: 66, x: 8, y: Y0, at: 's', yaw: 1.4 },
  { u: 126, x: 4.85, y: Y0 + .04, v: 1 }, { u: 141, x: 4.8, y: Y0 + .04, v: 1 }, { u: 149, x: -4.85, y: Y0 + .04, v: -1 }, { u: 166, x: -4.8, y: Y0 + .04, v: -1 }, { u: 160, x: 4.9, y: Y0 + .04, v: 1 }, { u: 214, x: -7.6, y: Y0, v: 1 }, { u: 246, x: -7.2, y: Y0, v: -1 }, { u: 242, x: 4.3, y: Y0, at: 's', yaw: 1.4 }, { u: 284, x: -11, y: .012, lo: -34, hi: -5 }, { u: 288, x: 12, y: .012, lo: 5, hi: 34 }, { u: 291, x: -5.4, y: .012, v: 1 }
];
