/* 아파트 단지: out of the lane, over a small street and through the gate of 백현마을; up a slab and between the columns 301 stands on (one of them
   in the middle of the way), off its edge into the playground, round it in a double bend under a rope bridge, through a pergola with wisteria,
   and among the parked cars of the yard, where one backs out, to the striped mouth of the car park.
   The towers are set out on one plan (east, north of the room's start) and stand square whichever way the way turns (homes.js rigid). */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import { ROOMS } from '../roomplan.js';
import * as H from './homes.js';
const { G, W, HC, hex, mul, PANE, LAMP, GLOW, CLOTH, ROOM } = KIT, R = ROOMS.find(r => r.id === 'estate'), len = R.d1 - R.d0, NORTH = 30;   // a u of the first leg: its frame is the plan
const C = { asph: hex('#55565a'), line: hex('#d2cfc6'), slab: hex('#a9a297'), kerb: hex('#a5a29b'), lawn: hex('#6f8247'), stone: hex('#b3aa9b'), cream: hex('#cfc8b8'), brown: hex('#5c463a'), steel: hex('#8b9196'), dark: hex('#33373b'), lamp: hex('#fff0d2'), yel: hex('#d9a520'), blk: hex('#1d1e20'), red: hex('#b8402f'), blue: hex('#2f6ea8'), green: hex('#4f9a4f'), org: hex('#d9772a'), wood: hex('#9a6b43') };
const RUB = { base: hex('#b08e62'), way: hex('#a2503d'), org: hex('#c67a35'), blue: hex('#3f7fa6'), green: hex('#5f9449'), sand: hex('#c9ac79'), teal: hex('#3b8f8a') };

/* ---------- what is written here ---------- */
const { board, paint, sheet } = H;
const S = sheet([
  ['gate', 640, 150, paint('백현마을', '#efe7d6', { worn: 0, big: .92 })],
  ['301', 220, 130, paint('301', '#2b2622', { worn: 12 })], ['302', 220, 130, paint('302', '#2b2622', { worn: 0 })], ['304', 220, 130, paint('304', '#2b2622', { worn: 0 })], ['305', 220, 130, paint('305', '#2b2622', { worn: 0 })],
  ['301w', 220, 110, paint('301동', '#e9e4d8', { worn: 6 })], ['slow', 180, 300, paint(['천', '천', '히'], '#dcd8cc', { worn: 120 })], ['walk', 150, 330, paint(['보', '행', '로'], '#e4e8df', { worn: 110 })], ['ten', 150, 150, (g, w) => { g.fillStyle = '#e8e6df'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, 7); g.fill(); g.strokeStyle = '#b3261e'; g.lineWidth = w * .12; g.beginPath(); g.arc(w / 2, w / 2, w * .42, 0, 7); g.stroke(); g.fillStyle = '#1c1c1e'; H.word(g, '10', 0, 0, w, w, .56, 900); }],
  ['way', 300, 150, board(['↖ 관리사무소', '↑ 301 302동', '↱ 놀이터'], '#3d4a42', '#f1eee4', { round: 10, big: .7 })], ['park', 420, 104, board('지하주차장', '#1f4f8f', '#f4f4f0', { round: 8, big: .74 })], ['P', 104, 104, board('P', '#1f4f8f', '#f4f4f0', { round: 12, big: .92, wt: 900 })],
  ['hgt', 300, 84, board('높이 제한 2.3m', '#e3b21f', '#17181a', { big: .62 })], ['out', 240, 72, board('출차 주의', '#17181a', '#f0c12c', { big: .68 })], ['bike', 230, 70, board('자전거 보관소', '#4b6b57', '#f1eee4', { big: .62 })], ['bin', 260, 70, board('분리수거장', '#3f6b8c', '#f1eee4', { big: .66 })],
  ['pap', 110, 60, board('종이', '#7a5a3a', '#f1eee4')], ['can', 110, 60, board('캔', '#6b7378', '#f1eee4')], ['pla', 110, 60, board('플라스틱', '#2f6ea8', '#f1eee4')], ['gls', 110, 60, board('유리', '#3f7a52', '#f1eee4')], ['cloth', 110, 60, board('헌옷', '#2f6b45', '#f4f2e6')],
  ['play', 260, 70, board('어린이 놀이터', '#d9772a', '#fff6e4', { round: 14, big: .62 })], ['note', 200, 150, board(['알림', '승강기 점검', '화요일 10시'], '#e9e5d8', '#33383c', { edge: '#8d8a80', big: .62, wt: 700 })],
  ['comm', 420, 80, paint('주민공동시설', '#4a3f36', { worn: 0 })], ['kids', 260, 80, paint('어린이집', '#f3ead6', { worn: 0 })], ['n1', 90, 130, paint('1', '#e9e2d0', { worn: 40 })], ['n2', 90, 130, paint('2', '#e9e2d0', { worn: 40 })], ['n3', 90, 130, paint('3', '#e9e2d0', { worn: 40 })], ['hop', 100, 400, (g, w, h) => { g.strokeStyle = '#efe6cf'; g.fillStyle = '#efe6cf'; g.lineWidth = 4; const c = w / 2, q = 48; [[c - q / 2, 0, '9'], [c - q, 1, '7'], [c, 1, '8'], [c - q / 2, 2, '6'], [c - q, 3, '4'], [c, 3, '5'], [c - q / 2, 4, '3'], [c - q / 2, 5, '2'], [c - q / 2, 6, '1']].forEach(([x, i, t]) => { g.strokeRect(x, 4 + i * 56, q, 54); H.word(g, t, x, 4 + i * 56, q, 54, .62, 800); }); }], ['arr', 90, 260, (g, w, h) => { g.fillStyle = '#d8d4c8'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h * .36); g.lineTo(w * .62, h * .36); g.lineTo(w * .62, h); g.lineTo(w * .38, h); g.lineTo(w * .38, h * .36); g.lineTo(0, h * .36); g.fill(); }],
  ['stop', 120, 120, paint('정지', '#dcd8cc', { worn: 50 })], ['ev', 240, 80, paint('전기차 충전', '#dfeee2', { worn: 40 })], ['guest', 200, 80, paint('방문 차량', '#dcd8cc', { worn: 40 })], ['noent', 150, 60, board('경비실', '#4b4037', '#f3ead6')],
  ['chev', 256, 64, (g, w, h) => { g.fillStyle = '#d9a520'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1b1d'; for (let x = -h; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.lineTo(x + h + 32, 0); g.lineTo(x + 32, h); g.fill(); } }]
]);
const WHITE = [1, 1, 1];
// yellow and black, slanting: a face of a frame, tiled along it
function stripes(P, f, x0, x1, y0, y1, z) { const s = S(), K = P.own(s.mat, { cast: false }), [a, b, c, d] = s.uv.chev, n = Math.max(1, Math.round((x1 - x0) / ((y1 - y0) * 4))); P.on(f, () => { for (let i = 0; i < n; i++) K.quad([x0 + (x1 - x0) * i / n, y0, z], [x0 + (x1 - x0) * (i + 1) / n, y0, z], [x0 + (x1 - x0) * (i + 1) / n, y1, z], [x0 + (x1 - x0) * i / n, y1, z], 0, WHITE, [a, d, c, d, c, b, a, b]); }, [K]); }
// upright ones on a post or a bar: four sides
function banded(K, x, z, h, y0, y1, step = .3) { for (let y = y0, i = 0; y < y1 - .01; y += step, i++) K.box(x - h, x + h, y, Math.min(y1, y + step), z - h, z + h, W.PLAIN, i % 2 ? C.blk : C.yel, 'FBRL'); }
const Y = u => P0(u); let P0 = null;
// a lamp post, its head over x + dx
function lamp(P, x, u, dx, h = 4.6, y = 0) { const z = P.z(u), c = hex('#3b4044'); P.H.rod([x, y, z], [x, y + h, z], .06, W.PLAIN, c, 6, .045); P.H.rod([x, y + h, z], [x + dx, y + h + .12, z], .03, W.PLAIN, c, 4); P.D.box(x + dx - .22, x + dx + .22, y + h + .06, y + h + .16, z - .1, z + .1, W.PLAIN, c, 'FBRLT'); P.D.box(x + dx - .19, x + dx + .19, y + h + .045, y + h + .06, z - .08, z + .08, LAMP, C.lamp, 'D'); }
function bench(P, x, u, yaw, y = 0) { const f = H.frame(x, y, P.z(u), yaw); P.on(f, () => { const D = P.D; for (let i = 0; i < 4; i++) D.box(-.85, .85, .42, .46, -.2 + i * .115, -.11 + i * .115, W.WOOD, C.wood, 'FBRLT'); for (let i = 0; i < 3; i++) D.box(-.85, .85, .56 + i * .13, .66 + i * .13, -.27, -.235, W.WOOD, C.wood, 'FBRLT'); for (const s of [-.68, .68]) { D.box(s - .025, s + .025, 0, .42, -.18, .2, W.PLAIN, C.dark, 'FBRL'); D.box(s - .025, s + .025, .42, .92, -.24, -.2, W.PLAIN, C.dark, 'FBRL'); } }, [P.D]); }

/* ================= 0-60: the street, the gate, the drive, 301 on its columns ================= */
const COLX = [-22, -16.5, -11, -5.5, 0, 5.5, 11, 16.5, 22], COLU = [38, 44.6, 51.2], TOP = 5.3, SLAB = .6;   // where the columns stand, the ceiling, the slab they stand on
function street(P) {
  const { K } = P; P.floor(-.05, 8, -72, 62, .008, G.ASPH, C.asph, 4); for (const x of [-72, 5.2]) P.floor(3.4, 3.56, x, x + (x < 0 ? 66 : 56), .02, G.GRAIN, C.line);
  P.floor(8, 8.25, -72, 62, u => .13, G.GRAIN, C.kerb); K.box(-72, 62, 0, .13, P.z(8.1) - .1, P.z(8), G.GRAIN, C.kerb, 'F'); for (const [a, b] of [[-72, -5.4], [5.4, 62]]) P.floor(8.25, 12, a, b, .13, G.SLAB, C.slab); P.floor(8, 12, -5.4, 5.4, .135, G.SETT, hex('#8f6a5a'));
  // cars at the kerb, a wall with a hedge on it to both sides of the gate
  for (const [x, k] of [[-13, 0], [-19.4, 3], [-27, 1], [14, 2], [21, 0], [29, 1]]) H.car(P, x, 6.8, Math.PI / 2 * (k % 2 ? 1 : -1));
  for (const s of [-1, 1]) { const x0 = s * 8.6, x1 = s * 46; P.H.box(Math.min(x0, x1), Math.max(x0, x1), 0, .75, P.z(12.8), P.z(12.4), W.STONE, C.stone, 'FTB'); H.hedge(P, x0, 13.6, x1, 13.6, 1.1, .8, { y: .65, sides: [-1], size: .42, tint: [.8, .95, .7] }); }
}
function gate(P) {
  const { H: B, D } = P, f = P.frame(0, 0, 14.2), u = 15.2;
  // two pylons of stone, of unequal height, and a roof slab with timber under it that runs far out to the left
  P.box(B, 6.9, u, .8, 1.5, 0, 7.4, W.STONE, C.stone, 'FBRL'); P.box(B, 6.9, u, .86, 1.56, 7.4, 7.52, W.PLAIN, C.brown, 'FBRLTD'); P.box(B, -6.7, u, .65, 1.2, 0, 5.9, W.STONE, C.stone, 'FBRL'); P.hard(6.9, u, .8, 1.5, 0, 7, 'pole'); P.hard(-6.7, u, .65, 1.2, 0, 6, 'pole');
  P.box(B, -1.6, u, 9.3, 1.7, 5.9, 6.95, W.SEAM, hex('#54463c'), 'FBRLT'); P.box(B, -1.6, u, 9.3, 1.7, 5.84, 5.9, W.WOOD, C.wood, 'D'); P.box(B, -1.6, u, 9.36, 1.76, 6.95, 7.02, W.PLAIN, C.cream, 'FBRLT');
  H.sign(P, S, 'gate', f, 0, 6.02, 4.6, .82, .74); for (let i = 0; i < 6; i++) P.box(D, -5.4 + i * 2.1, u + (i % 2 ? .5 : -.5), .09, .09, 5.8, 5.835, LAMP, C.lamp, 'D');
  for (let i = 0; i < 9; i++) P.box(B, -9.9 + i * .22, u, .05, 1.5, 0, 5.84, W.WOOD, C.wood, 'FBRL');   // a screen of battens beside it
  // the porter's lodge, the arm that lifts for cars
  { const x = -7.3, v = 20.4; P.box(B, x, v, 1.15, 1.7, 0, .9, W.STONE, C.stone, 'FBRL'); P.box(B, x, v, 1.1, 1.65, 2.5, 2.62, W.PLAIN, C.brown, 'D'); P.box(B, x, v, 1.4, 1.95, 2.6, 2.85, W.PLAIN, C.brown, 'FBRLT'); const g = [.006, .49, .244, .49, .244, .01, .006, .01]; const F = P.frame(0, x, v - 1.66); P.on(F, () => { B.quad([-1.05, .9, 0], [1.05, .9, 0], [1.05, 2.5, 0], [-1.05, 2.5, 0], PANE, WHITE, g); for (const q of [-1.1, 0, 1.1]) D.box(q - .05, q + .05, .9, 2.5, 0, .04, W.PLAIN, C.dark, 'FRL'); }); const E = P.frame(-1, x + 1.11, v); P.on(E, () => { B.quad([-1.6, .9, 0], [1.6, .9, 0], [1.6, 2.5, 0], [-1.6, 2.5, 0], PANE, WHITE, g); for (const q of [-1.65, -.5, .6, 1.65]) D.box(q - .05, q + .05, .9, 2.5, 0, .04, W.PLAIN, C.dark, 'FRL'); }); H.sign(P, S, 'noent', E, 0, 2.62, .8, .22, .36); P.hard(x, v, 1.2, 1.75, 0, 2.8, 'furn'); }
  { const x = 5.2, v = 18.2, z = P.z(v); P.box(D, x, v, .16, .2, 0, 1.05, W.PLAIN, C.yel, 'FBRLT'); for (let i = 0; i < 9; i++) D.rod([x - i * .05 - .05, 1 + i * .42, z], [x - i * .05 - .1, 1 + (i + 1) * .42, z], .04, W.PLAIN, i % 2 ? HC.white : C.red, 5); P.hard(x, v, .2, .24, 0, 1.4, 'pole'); }
}
function drive(P) {
  const y = u => P.line(u)[1]; P.floor(12, 18.6, -5.6, 5.6, .135, G.SETT, hex('#8f6a5a')); P.floor(18.6, 27, -4.6, 4.6, u => y(u) + .02, G.ASPH, C.asph, .32); P.floor(18.6, 27, -5.05, -4.6, .1, G.GRAIN, C.kerb); P.floor(18.6, 27, 4.6, 5.05, .1, G.GRAIN, C.kerb);
  // the hump: yellow and black across it
  for (let i = 0; i < 14; i++) P.floor(19.15, 20.65, -4.55 + i * .65, -4.55 + (i + 1) * .65, u => y(u) + .034, G.GRAIN, i % 2 ? C.blk : C.yel, .25);
  H.mark(P, S, 'slow', 1.6, 24, 1.5, 4.2, u => y(u) + .04); for (const s of [-1, 1]) P.floor(12, 34, s > 0 ? 5.05 : -46, s > 0 ? 46 : -5.05, .05, G.GRASS, C.lawn, 8); P.floor(12.4, 34, 9.2, 11, .07, G.WEAVE, C.slab);
  // the ramp up to the slab of 301, its cheeks
  P.floor(27, 33.5, -5, 5, u => y(u) + .02, G.SETT, hex('#8b857b'), 1.2); for (const s of [-1, 1]) { P.wall(27, 34, s * 5.1, 0, u => y(u) + .35, -s, W.STONE, C.stone, P.H, 1.2); P.wall(27, 34, s * 5.4, 0, u => y(u) + .35, s, W.STONE, C.stone, P.H, 1.2); P.floor(27, 34, s > 0 ? 5.1 : -5.4, s > 0 ? 5.4 : -5.1, u => y(u) + .35, G.GRAIN, C.kerb, 1.2); H.hedge(P, s * 6, 21, s * 6, 33.6, .9, .75, { cell: s > 0 ? 2 : 1, tint: s > 0 ? [1, .95, .95] : [.8, .95, .7] }); }
  for (const [x, u, k] of [[-8.6, 26, 0], [7.8, 21.5, 1], [8.2, 30.5, 2], [-9.4, 33, 1], [-13, 20, 0], [14, 25, 2]]) H.tree(P, x, u, 1, k, .05, { sc: .72, sy: .8 }); lamp(P, 5.8, 24.6, -.9); lamp(P, -5.8, 31.5, .9);
  { const f = P.frame(0, 6.3, 18.9); P.on(f, () => { for (const x of [-.7, .7]) P.D.box(x - .03, x + .03, 0, 2.1, -.05, -.01, W.PLAIN, C.dark, 'FBRL'); }); H.sign(P, S, 'way', f, 0, 1.05, 1.7, .95, 0); } { const f = P.frame(0, -5.5, 25); P.D.rod([-5.5, 0, P.z(25.03)], [-5.5, 2.6, P.z(25.03)], .03, W.PLAIN, C.steel, 5); H.sign(P, S, 'ten', f, 0, 2.05, .6, .6, .03); }
}
// under 301: the slab, the columns with their numbers, beams, pipes and tubes of light under the ceiling, the glazed hall of the lifts
function pilotis(P) {
  const { H: B, D, K } = P, a = 34, b = 56, x0 = -26, x1 = 26, y = SLAB;
  P.floor(33.5, b, -5, 5, y + .02, G.SETT, hex('#958f86'), 5); for (const s of [-1, 1]) P.floor(33.5, b, s > 0 ? 5 : x0, s > 0 ? x1 : -5, y + .02, G.SLAB, hex('#a39b8f'), 6); for (const u of COLU) P.floor(u - .5, u + .5, x0, x1, y + .026, G.GRAIN, hex('#6d6861')); K.box(x0, x1, 0, y + .02, P.z(b), P.z(33.5), G.GRAIN, C.kerb, 'BRL'); for (const s of [-1, 1]) K.box(s > 0 ? 5.4 : x0, s > 0 ? x1 : -5.4, 0, y + .02, P.z(b), P.z(33.5), G.GRAIN, C.kerb, 'F');
  // the ceiling and the beams, the fascia that carries the number
  P.roof(35.6, 53.6, x0, x1, TOP, W.CONC, hex('#c2beb4'), 6); for (const u of COLU) { P.box(B, 0, u, 26, .3, TOP - .55, TOP, W.CONC, hex('#b5b1a7'), 'FBD'); } for (const x of COLX) P.box(B, x, 44.6, .22, 9, TOP - .4, TOP, W.CONC, hex('#aeaaa0'), 'RLD'); for (const u of [35.5, 53.7]) P.box(B, 0, u, 26.1, .14, TOP - .75, TOP + .25, W.PLAIN, C.brown, 'FBDRLT');
  COLU.forEach((u, j) => COLX.forEach((x, i) => { const w = .42, z = P.z(u); if (Math.abs(x) > 12 && j === 1) return; B.box(x - w, x + w, y, y + 1.5, z - w, z + w, W.STONE, hex('#8f8577'), 'FBRL'); B.box(x - w + .03, x + w - .03, y + 1.5, TOP - .5, z - w + .03, z + w - .03, W.STUCCO, i % 2 ? C.cream : hex('#c3bdb0'), 'FBRL'); B.box(x - w, x + w, y + 1.5, y + 1.58, z - w, z + w, W.PLAIN, C.brown, 'FBRLT');
    if (Math.abs(x) < 6) { P.hard(x, u, w, w, 0, 6, 'pole'); banded(D, x, z, w + .012, y + .05, y + .8, .19); for (const s of [0, 2]) H.sign(P, S, '301', P.frame(s, x, u + (s ? w : -w), y), 0, 1.95, .74, .46, 0); } }));
  for (const s of [-1, 1]) for (let u = 36.4; u < 53; u += 3.3) { P.box(D, s * 2.75, u, .07, .6, TOP - .1, TOP - .03, GLOW, hex('#fff1d6'), 'DFBRL'); }
  for (const [x, r, c] of [[-4.4, .07, hex('#9b3d31')], [-4.1, .05, C.steel], [4.3, .09, hex('#b7bab8')], [1.2, .04, hex('#c9a23a')]]) P.D.rod([x, TOP - .62, P.z(35.7)], [x, TOP - .62, P.z(53.5)], r, W.PLAIN, c, 6);
  // the hall of the lifts, to the right: warm behind its glass; the letter boxes and the notice board on its wall
  { const X = 8.1, u0 = 40, u1 = 49.4, f = P.frame(1, X, (u0 + u1) / 2, y), w = (u1 - u0) / 2; P.box(B, 15, 44.7, 6.9, 4.7, y, TOP, W.STONE, hex('#a99f90'), 'FB'); P.on(f, () => { const q = (x0, x1, y0, y1, z, l, c) => B.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], l, c); q(-w, w, 3.1, TOP - y, 0, W.STONE, hex('#a99f90')); q(-w, -1.6, 0, 3.1, 0, W.STONE, hex('#a99f90')); q(3.9, w, 0, 3.1, 0, W.STONE, hex('#a99f90'));
      q(-1.6, 3.9, 0, 3.1, -2.6, ROOM + W.PLAIN, hex('#d9b98a')); B.quad([-1.6, 0, 0], [3.9, 0, 0], [3.9, 0, -2.6], [-1.6, 0, -2.6], ROOM + W.STONE, hex('#8d7a63')); B.quad([-1.6, 3.1, -2.6], [3.9, 3.1, -2.6], [3.9, 3.1, 0], [-1.6, 3.1, 0], ROOM + W.PLAIN, hex('#efe2c8')); for (const [a2, b2] of [[.2, 1.3], [1.7, 2.8]]) q(a2, b2, 0, 2.2, -2.57, ROOM + W.PLAIN, hex('#7d8488'));
      for (const x of [-1.6, -.2, 1.15, 2.5, 3.9]) D.box(x - .04, x + .04, 0, 3.1, -.03, .05, W.PLAIN, C.dark, 'FRL'); D.box(-1.6, 3.9, 2.3, 2.38, -.03, .05, W.PLAIN, C.dark, 'FTD'); B.box(-1.9, 4.2, 3.05, 3.25, 0, 1.3, W.PLAIN, C.brown, 'FRLTD'); D.box(-1.3, 3.6, 3.02, 3.05, .1, 1.1, GLOW, hex('#ffe3b0'), 'D');
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) D.box(-4.4 + i * .36, -4.08 + i * .36, .7 + j * .26, .93 + j * .26, 0, .12, W.PLAIN, (i + j) % 5 ? hex('#8f9598') : hex('#7c8286'), 'FRLT'); }); H.sign(P, S, '301w', f, 1.1, 3.35, 1.5, .62, .04, [1, .95, .86]); H.sign(P, S, 'note', f, -2.5, 2.1, .9, .7, .03); P.hard(15, 44.7, 6.9, 4.7, 0, 6, 'pole'); }
  // to the left the bicycles behind their hoops, and a wall
  P.box(B, -20, 44.7, 5, 5, y, TOP, W.STONE, hex('#a99f90'), 'FBR'); for (let i = 0; i < 3; i++) { H.prop(P, 'pubbike', -8.4 - (i % 2) * .15, 40 + i * 4.1, y, Math.PI / 2 + (i - 1) * .06, 60, 1.6); H.prop(P, 'pubbike', -8.5, 40.75 + i * 4.1, y, Math.PI / 2 - .05, 60, 1.6); } H.sign(P, S, 'bike', P.frame(-1, -14.97, 44.7, y), 0, 2.4, 2, .6, .02); H.prop(P, 'kick', -7.4, 47, y, 1.2, 50);
  // over the way in, as one comes from the gate
  H.sign(P, S, '301', P.frame(0, 0, 35.34), -9.5, TOP - .68, 1.3, .8, .03, [1, 1, 1]); H.sign(P, S, '301w', P.frame(0, 0, 35.34), 2.75, TOP - .7, 1.6, .84, .03);
}
/* ================= the towers: plan (east, north) ================= */
const sideNo = (P, id, x, u, y, w, s = 0) => H.sign(P, S, id, P.frame(s, x, u), 0, y, w, w * .6, .06);
function towersA(P) { H.tower(P, null, 44, [-26, 26, 35.4, 53.8], 66, 41, 0, TOP); sideNo(P, '301', -16, 35.4, 22, 5.4); }

/* ================= 58-134: the playground ================= */
const disc = (P, x, u, r, c, y = .034, n = 26) => { const z = P.z(u); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = [x + Math.cos(a) * r, y, z - Math.sin(a) * r], q = [x + Math.cos(b) * r, y, z - Math.sin(b) * r]; P.K.quad([x, y, z], p, q, q, G.ASPH, c); } };
// a climbing tower: posts, a platform or two, a roof; faces of ropes and panels
function climber(P, x, u, h, c, o = {}) {
  const { H: B, D } = P, w = o.w ?? .85, z = P.z(u); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.rod([x + a * w, 0, z + b * w], [x + a * w, h + 1.9, z + b * w], .06, W.PLAIN, c[0], 7);
  for (const y of o.decks || [h]) { B.box(x - w, x + w, y - .1, y, z - w, z + w, W.PLAIN, c[1], 'FBRLTD'); for (const [s, f] of [[0, 'F'], [1, 'B'], [2, 'R'], [3, 'L']]) { if ((o.open || '').includes(f)) continue; const e = [[x - w, z + w, x + w, z + w], [x - w, z - w, x + w, z - w], [x + w, z - w, x + w, z + w], [x - w, z - w, x - w, z + w]][s]; D.rod([e[0], y + .85, e[1]], [e[2], y + .85, e[3]], .03, W.PLAIN, c[2], 5); for (let i = 1; i < 6; i++) { const t = i / 6; D.rod([e[0] + (e[2] - e[0]) * t, y, e[1] + (e[3] - e[1]) * t], [e[0] + (e[2] - e[0]) * t, y + .85, e[1] + (e[3] - e[1]) * t], .014, W.PLAIN, c[2], 3); } } }
  if (o.roof !== 0) { const y = h + 1.85, t = h + 2.85, q = w + .28, P4 = [[-q, q], [q, q], [q, -q], [-q, -q]]; for (let i = 0; i < 4; i++) { const [ax, az] = P4[i], [bx, bz] = P4[(i + 1) % 4]; B.quad([x + ax, y, z + az], [x + bx, y, z + bz], [x, t, z], [x, t, z], W.SEAM, c[3]); B.quad([x + bx, y, z + bz], [x + ax, y, z + az], [x, t - .05, z], [x, t - .05, z], W.PLAIN, mul(c[3], .5)); } }
}
// a tube or an open slide along points; r: its size
function slide(P, pts, r, c, open) { const K = P.H; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], A = [a[0], a[1], P.z(a[2])], B = [b[0], b[1], P.z(b[2])]; if (!open) K.rod(A, B, r, W.PLAIN, i % 2 ? c : mul(c, .9), 10); else { const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * r, nz = dx / l * r; K.quad([A[0] - nx, A[1], A[2] - nz], [A[0] + nx, A[1], A[2] + nz], [B[0] + nx, B[1], B[2] + nz], [B[0] - nx, B[1], B[2] - nz], W.PLAIN, c); K.quad([A[0] + nx, A[1], A[2] + nz], [A[0] - nx, A[1], A[2] - nz], [B[0] - nx, B[1], B[2] - nz], [B[0] + nx, B[1], B[2] + nz], W.PLAIN, mul(c, .5)); for (const s of [-1, 1]) K.rod([A[0] + s * nx, A[1] + .16, A[2] + s * nz], [B[0] + s * nx, B[1] + .16, B[2] + s * nz], .05, W.PLAIN, mul(c, .8), 5); } } }
const PC = [[hex('#c33b2c'), hex('#3f6d99'), hex('#e0b13a'), hex('#d9772a')], [hex('#2f6ea8'), hex('#c98b2e'), hex('#c33b2c'), hex('#3f8f5a')], [hex('#e0b13a'), hex('#3f8f5a'), hex('#2f6ea8'), hex('#b8402f')]];
function playground(P) {
  const { D, H: B, K } = P;
  // the ground: rubber in big soft shapes; the way over it in a colour of its own, edged by a painted line; lawn and hedges round it
  P.floor(56, 134, -15, u => u > 64 && u < 108 ? 15 : 8, .012, G.ASPH, RUB.base, 2.6); P.floor(56, 134, u => P.line(u)[0] - 3.2, u => P.line(u)[0] + 3.2, .022, G.ASPH, RUB.way, 2.6);
  // a running track of three lanes: its lines say how fast one goes
  for (const s of [-3.3, -1.1, 1.1, 3.3]) P.floor(57, 132, u => P.line(u)[0] + s - .05, u => P.line(u)[0] + s + .05, .034, G.GRAIN, hex('#e2dac4'), 2.6);
  for (const v of [61, 103]) ['n1', 'n2', 'n3'].forEach((id, i) => H.mark(P, S, id, (i - 1) * 2.2, v, 1.1, 2.4, .036)); P.floor(58.6, 58.75, -3.3, 3.3, .034, G.GRAIN, hex('#e2dac4')); H.mark(P, S, 'hop', 4.35, 97, 1.1, 6, .036); H.mark(P, S, 'hop', -4.4, 60.8, .9, 5, .036);
  P.floor(56, 134, -60, -15, .0, G.GRASS, C.lawn, 2.6); P.floor(60, 112, 15, 40, .0, G.GRASS, C.lawn, 2.6);
  for (const [x, u, r, c] of [[-6, 66, 3.4, RUB.blue], [-9.5, 72, 2.6, RUB.org], [-7, 80, 4, RUB.green], [6.2, 70, 2.2, RUB.org], [7.4, 80, 2.6, RUB.teal], [8, 95, 3.6, RUB.teal], [-8, 98, 4.2, RUB.blue], [-6.4, 91, 1.8, RUB.org], [8.5, 103, 2.2, RUB.org], [5.6, 121, 3, RUB.green], [9, 115, 2.4, RUB.blue], [6.4, 128, 1.7, RUB.org], [-6.4, 105, 2.1, RUB.green], [-7, 112, 1.8, RUB.org]]) disc(P, x, u, r, c, .026);
  // what one rides toward off the slab: the big one with the spiral tube, square to the first leg
  H.rigid(P, NORTH, 74, () => { climber(P, -1.2, 88.4, 2.5, PC[0], { decks: [1.3, 2.5] }); climber(P, 2.9, 89.6, 3.3, PC[1], { decks: [1.7, 3.3] }); climber(P, -5.4, 86.6, 1.7, PC[2]); const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 7.6 + .5, q = 1.35; pts.push([5.6 + Math.cos(a) * q, 3.5 - i * .19, 89.4 + Math.sin(a) * q]); } slide(P, pts, .42, hex('#d9772a')); slide(P, [[-1.2, 2.5, 87.5], [-1.2, 2.3, 86.9], [-1.2, .5, 84.6], [-1.2, .32, 84]], .34, hex('#b9bec0'), 1); slide(P, [[-5.4, 1.7, 85.7], [-5.4, .35, 83.6], [-5.4, .3, 83.1]], .3, hex('#2f6ea8'), 1);
    for (const s of [-.45, .45]) D.rod([-.3, 2.45 + s * .1, P.z(88.6 + s)], [2, 3.2 + s * .1, P.z(89.4 + s)], .03, W.PLAIN, HC.dark, 4); for (let i = 0; i < 7; i++) { const t = i / 6; D.rod([-.3 + 2.3 * t, 2.4 + .8 * t, P.z(88.15 + .8 * t)], [-.3 + 2.3 * t, 2.4 + .8 * t, P.z(89.05 + .8 * t)], .035, W.WOOD, C.wood, 4); } });
  // the net bridge over the way, from one tower to the other
  { const v = 97.4, y = 3.45, z = P.z(v); climber(P, -5.6, v, y - .1, PC[1], { decks: [1.6, y - .1], open: 'R' }); climber(P, 5.7, v + .3, y, PC[0], { decks: [1.8, y], open: 'L' }); const yy = t => y - .42 * 4 * t * (1 - t) * .5; for (const s of [-.42, .42]) { P.cable([-4.8, y + .75, v + s], [4.9, y + .85, v + s], .22, .028, hex('#2f6ea8'), 10); P.cable([-4.8, y, v + s], [4.9, y, v + s], .21, .034, hex('#26282a'), 10); for (let i = 1; i < 18; i++) { const t = i / 18, x = -4.8 + 9.7 * t; D.rod([x, yy(t), z - s], [x + (i % 2 ? .26 : -.26), yy(t) + .8, z - s], .012, W.PLAIN, hex('#c9b13a'), 3); } } for (let i = 0; i < 24; i++) { const t = (i + .5) / 24, x = -4.8 + 9.7 * t; B.box(x - .16, x + .16, yy(t) - .03, yy(t) + .03, z - .44, z + .44, W.WOOD, mul(C.wood, .8 + P.r() * .4), 'FBRLTD'); } P.hard(-4.75, v, .1, .95, 0, 5, 'pole'); P.hard(4.85, v + .3, .1, .95, 0, 5, 'pole'); }
  // swings, a seesaw, springers, a turning net like a cone
  { const v = 92.2, x = 8.8, z = P.z(v), c = hex('#c33b2c'); for (const s of [-2.4, 2.4]) for (const e of [-.9, .9]) B.rod([x + e, 0, z + s], [x, 2.5, z + s], .05, W.PLAIN, c, 6); B.rod([x, 2.5, z - 2.5], [x, 2.5, z + 2.5], .055, W.PLAIN, c, 6);
    const M = []; for (const s of [-1.1, 1.1]) { const q = new KIT.Kit(KIT.WT); for (const e of [-.24, .24]) q.rod([0, -1.95, e], [0, 0, e], .014, W.PLAIN, HC.zinc, 3); q.box(-.15, .15, -2, -1.95, -.27, .27, W.PLAIN, C.blk, 'FBRLTD'); const m = q.mesh(KIT.M.wall, true); P.stand(m, x, 2.45, v - s); M.push(m); } let t = 0; P.tick((u, dt) => { t += dt; M[0].rotation.z = .42 * Math.sin(t * 2.2); M[1].rotation.z = .16 * Math.sin(t * 2.3 + 1); }); }
  { const x = 7.8, v = 104.6, z = P.z(v); B.rod([x - 1.6, .75, z - .4], [x + 1.6, .35, z + .4], .06, W.PLAIN, hex('#2f6ea8'), 6); B.rod([x, 0, z], [x, .55, z], .1, W.PLAIN, HC.zinc, 6); }
  for (const [x, v, c] of [[-8.6, 72, 0], [-10.4, 74, 1], [6.6, 114.6, 2]]) { const z = P.z(v); B.rod([x, 0, z], [x, .4, z], .1, W.PLAIN, HC.dark, 7); P.box(B, x, v, .13, .42, .4, .75, W.PLAIN, PC[c][0], 'FBRLTD'); P.box(B, x, v + .36, .1, .16, .7, 1.05, W.PLAIN, PC[c][2], 'FBRLTD'); }
  H.rigid(P, NORTH, 121, () => { const x = 56.6, v = 79, z = P.z(v), h = 4.6, n = 8; B.rod([x, 0, z], [x, h + .2, z], .08, W.PLAIN, hex('#2f6ea8'), 7); for (let j = 1; j < 6; j++) { const y = h * (1 - j / 6), r = 2.6 * j / 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; D.rod([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], .022, W.PLAIN, hex('#c33b2c'), 3); } } for (let i = 0; i < n; i++) { const a = i / n * 6.283; D.rod([x, h, z], [x + Math.cos(a) * 2.6, .1, z + Math.sin(a) * 2.6], .024, W.PLAIN, hex('#c33b2c'), 3); } climber(P, 57.4, 86.4, 1.9, PC[2], { decks: [1.9] }); slide(P, [[56.4, 1.9, 86.4], [55.8, 1.7, 86.4], [54.2, .4, 86.4], [53.6, .32, 86.4]], .32, hex('#b8402f'), 1); });
  // the edge: a low rail of coloured pales, hedges, trees, benches in their shade
  for (const [x, a, b] of [[-14.6, 58, 107], [14.6, 90, 106]]) for (let u = a; u < b; u += .55) P.box(D, x, u, .03, .06, 0, .62 + (Math.round(u / .55) % 2) * .12, W.PLAIN, [hex('#e0b13a'), hex('#c33b2c'), hex('#2f6ea8'), hex('#4f9a4f')][Math.round(u / .55) % 4], 'RLT');
  H.hedge(P, -15.6, 58, -15.6, 108, 1.1, .95, { cell: 3, sides: [1], size: .44, tint: [1, .95, .95] }); H.hedge(P, 15.6, 89, 15.6, 107, 1.1, 1, { sides: [-1], size: .44, tint: [.8, .95, .7] });
  for (const [x, u, k] of [[-18, 62, 0], [-18.4, 71, 1], [-19, 79, 2], [18, 96, 0], [17.4, 104, 1], [12.6, 88.5, 2], [-12, 107, 1]]) H.tree(P, x, u, 1, k, 0, { sc: .8, sy: .86 });
  bench(P, -13.4, 69, -Math.PI / 2); bench(P, -13.4, 76, -Math.PI / 2); bench(P, 13.4, 98, Math.PI / 2); bench(P, 13.4, 101, Math.PI / 2); lamp(P, -12.8, 87.5, 1); lamp(P, 12.6, 95, -1);
  { const f = P.frame(0, 6.4, 61.6); P.on(f, () => { for (const x of [-.8, .8]) D.box(x - .04, x + .04, 0, 2.1, -.06, 0, W.WOOD, C.wood, 'FBRL'); }); H.sign(P, S, 'play', f, 0, 1.5, 1.9, .52, .02); }
}
// the recycling corner, off to the left under the slab's edge: seen first when one drops off it
function recycling(P) {
  const { H: B, D } = P, x = -9.4, u = 61.2, z = P.z(u); for (const s of [-3, 3]) for (const e of [-1, 1]) B.rod([x + s, 0, z + e], [x + s, 2.5, z + e], .05, W.PLAIN, C.steel, 6); B.quad([x - 3.4, 2.45, z + 1.4], [x + 3.4, 2.45, z + 1.4], [x + 3.4, 2.8, z - 1.4], [x - 3.4, 2.8, z - 1.4], W.SEAM, hex('#4f7a68')); B.quad([x - 3.4, 2.77, z - 1.4], [x + 3.4, 2.77, z - 1.4], [x + 3.4, 2.42, z + 1.4], [x - 3.4, 2.42, z + 1.4], W.PLAIN, hex('#39443f'));
  const f = P.frame(0, x, u - .75); [['pap', '#8a6a45'], ['can', '#7d868b'], ['pla', '#3f78ab'], ['gls', '#4a8a5c']].forEach(([id, c], i) => { const X = -2.35 + i * 1.5; P.on(f, () => { B.box(X - .55, X + .55, .05, 1.15, -1, 0, W.PLAIN, hex(c), 'FRLT'); D.box(X - .32, X + .32, .85, 1.02, 0, .01, W.PLAIN, C.blk, 'F'); }); H.sign(P, S, id, f, X, .3, .72, .4, .015); }); H.sign(P, S, 'bin', f, 0, 1.95, 2.2, .52, .2);
  for (let i = 0; i < 7; i++) { const X = x - 3.6 + P.r() * 1.4 + (i > 3 ? 5.8 : 0), U = u - 1 + P.r() * .9, q = .26 + P.r() * .16; P.L.dome(X, q * .5, P.z(U), 0, 0, 0, 0, 6, 0, P.r); D.rod([X, 0, P.z(U)], [X, q * 1.5, P.z(U)], q, W.PLAIN, H.any(P.r, [hex('#d3d6d2'), hex('#c2ccd2'), hex('#8d9296'), hex('#d8cfa8')]), 7, q * .35); }
  P.box(B, -5.9, 62.6, .4, .4, 0, 1.6, W.PLAIN, hex('#3f7a52'), 'FBRLT'); H.sign(P, S, 'cloth', P.frame(0, -5.9, 62.2), 0, .95, .62, .36, .01);
}

/* ================= 134-176: the pergola, and round into the yard ================= */
function pergola(P) {
  const { H: B, D, L, K } = P, r = P.r, a = 133, b = 149.4; P.floor(130, 152, -4.7, 4.7, .03, G.WEAVE, hex('#a08d7d'), 2.6); for (const s of [-1, 1]) P.floor(130, 152, s > 0 ? 4.7 : -5, s > 0 ? 5 : -4.7, .05, G.GRAIN, C.kerb, 2.6); for (const s of [-1, 1]) P.floor(134, 150, s > 0 ? 5 : -40, s > 0 ? 40 : -5, .0, G.GRASS, C.lawn, 2.6);
  const wd = hex('#7d5638'); for (let u = a + .6, i = 0; u < b; u += 2.7, i++) for (const s of [-1, 1]) { const x = s * 4.35; P.box(B, x, u, .16, .16, 0, .7, W.STONE, C.stone, 'FBRLT'); P.box(B, x, u, .1, .1, .7, 3.35, W.WOOD, wd, 'FBRL'); P.hard(x, u, .16, .16, 0, 3.4, 'pole'); }
  for (const s of [-1, 1]) P.box(B, s * 4.35, (a + b) / 2, .07, (b - a) / 2 + .3, 3.35, 3.6, W.WOOD, wd, 'RLTDFB'); for (let u = a; u < b + .1; u += .82) P.box(B, 0, u, 5.1, .045, 3.6, 3.78, W.WOOD, mul(wd, .85 + r() * .3), 'FBDT');
  // the wisteria: leaves over the beams, its clusters hanging through
  const V = [.5, .64, 1.28], N = 240; for (let i = 0; i < N * 1.8; i++) { const u = a - .4 + r() * (b - a + .8), x = -5.2 + r() * 10.4, s = .5 + r() * .34, q = r() * 6.28, v = .7 + r() * .35; L.card([x, 3.84 + r() * .3, P.z(u)], [Math.cos(q) * s, (r() - .5) * .3, Math.sin(q) * s], [-Math.sin(q) * s, (r() - .5) * .3, Math.cos(q) * s], 1, [.85 * v, v, .7 * v], [0, 1, .2]); }
  for (let i = 0; i < N * 1.15; i++) { const u = a - .2 + r() * (b - a + .4), side = r() < .5, x = side ? (r() < .5 ? -1 : 1) * (3.2 + r() * 1.9) : (r() - .5) * 6.6, h = (side ? .3 : .17) + r() * .22, w = .1 + r() * .07, q = r() * 3.14, v = .8 + r() * .3, y = 3.62; for (const e of [0, 1.57]) L.card([x, y - h, P.z(u)], [Math.cos(q + e) * w, 0, Math.sin(q + e) * w], [0, h, 0], 2, [V[0] * v * (i % 4 ? 1 : 1.3), V[1] * v * (i % 4 ? 1 : 1.25), V[2] * v], [0, .6, .8]); }
  for (const s of [-1, 1]) for (let u = a + 1; u < b - 1; u += 2.7) L.dome(s * 4.4, 3.5, P.z(u + (r() - .5)), .5, .5, .7, 7, 1, .5, r, { seg: 5, ring: 2, base: -.7, free: 1, tint: [.8, .95, .7] });
  // benches between the posts, a lamp, flower beds beyond
  for (const s of [-1, 1]) { bench(P, s * 5.4, 137.3, -s * Math.PI / 2); bench(P, s * 5.4, 142.8, -s * Math.PI / 2); H.hedge(P, s * 6.9, 134.6, s * 6.9, 149, .9, .6, { cell: s > 0 ? 3 : 2, sides: [-s], tint: [1, .95, .95] }); } P.box(D, 0, 141.4, .1, .1, 3.3, 3.55, LAMP, C.lamp, 'FBRLD');
  H.pine(P, 9.4, 137, 6.6); H.pine(P, 11.6, 141.5, 7.8); H.pine(P, 9, 146.4, 6); H.pine(P, -9.6, 139, 7.2); H.pine(P, -10.8, 144.5, 6.2); for (const [x, u, k] of [[-15, 136, 0], [17, 136, 1], [18, 147, 0]]) H.tree(P, x, u, 1, k, 0, { sc: .85, sy: .9 });
}
// the residents' hall behind the yard: two and a half storeys, brick below, white above, a wing in colours for the little ones; a roof garden. In the plan
function centre(P) {
  const { H: B, D, L } = P, Y0 = 147, pv = [.006, .49, .244, .49, .244, .01, .006, .01], sh = k => pv.map((v, i) => v + (i % 2 ? 0 : k * .25)), f = P.frame(0, 0, Y0), br = hex('#93604a');
  P.box(B, 42, Y0 + 7, 13, 7, 0, 3.9, W.BRICK, br, 'FRL'); P.box(B, 40, Y0 + 7.4, 11, 6.6, 3.9, 8.4, W.STUCCO, hex('#cfc8ba'), 'FRL'); P.box(B, 42, Y0 + 7, 13.1, 7.1, 3.8, 4.05, W.PLAIN, C.brown, 'FRLT'); P.box(B, 40, Y0 + 7.4, 11.1, 6.7, 8.4, 8.8, W.PLAIN, C.brown, 'FRLT');
  P.on(f, () => { for (let i = 0; i < 5; i++) { const x = 31 + i * 4.6; if (i === 2) continue; B.quad([x - 1.7, .7, .02], [x + 1.7, .7, .02], [x + 1.7, 3.2, .02], [x - 1.7, 3.2, .02], PANE, WHITE, sh(i % 4)); for (const q of [-1.75, 0, 1.75]) D.box(x + q - .05, x + q + .05, .7, 3.2, 0, .1, W.PLAIN, C.dark, 'FRL'); B.box(x - 1.8, x + 1.8, .55, .7, 0, .16, W.STONE, C.kerb, 'FT'); }
    B.quad([38.6, 0, .02], [41.9, 0, .02], [41.9, 3, .02], [38.6, 3, .02], ROOM + W.PLAIN, hex('#d9b98a')); for (const q of [38.6, 39.7, 40.8, 41.9]) D.box(q - .05, q + .05, 0, 3, 0, .1, W.PLAIN, C.dark, 'FRL'); B.box(37.6, 42.9, 3.05, 3.3, 0, 2.4, W.PLAIN, C.brown, 'FRLTD'); for (const q of [37.8, 42.7]) B.box(q - .07, q + .07, 0, 3.05, 2.2, 2.34, W.PLAIN, C.dark, 'FRL');
    for (let i = 0; i < 6; i++) { const x = 30.6 + i * 3.5; B.quad([x - 1.2, 5, -.38], [x + 1.2, 5, -.38], [x + 1.2, 7.4, -.38], [x - 1.2, 7.4, -.38], PANE, WHITE, sh((i + 1) % 4)); D.box(x - 1.3, x + 1.3, 7.4, 7.55, -.4, -.2, W.PLAIN, C.brown, 'FTD'); D.box(x - .04, x + .04, 5, 7.4, -.4, -.33, W.PLAIN, C.dark, 'FRL'); } }); H.sign(P, S, 'comm', f, 40.2, 3.28, 4.4, .8, 2.42);
  // the little ones' wing
  const cols = [hex('#c98a3a'), hex('#4f8f86'), hex('#b8503c'), hex('#6f8f4a'), hex('#c9a94a')]; P.box(B, 60, Y0 + 6, 5, 6, 0, 4.6, W.STUCCO, hex('#d3cbb8'), 'FRL'); for (let i = 0; i < 10; i++) P.box(B, 55.5 + i, Y0 - .06, .5, .1, 3.3, 4.75, W.PLAIN, cols[(i * 3) % 5], 'FTRL'); P.on(f, () => { for (let i = 0; i < 3; i++) { const x = 56.8 + i * 3.1; B.quad([x - 1.1, .6, .02], [x + 1.1, .6, .02], [x + 1.1, 2.9, .02], [x - 1.1, 2.9, .02], PANE, WHITE, sh(i)); D.box(x - 1.18, x + 1.18, 2.9, 3, 0, .12, W.PLAIN, cols[i], 'FTD'); } }); H.sign(P, S, 'kids', f, 60, 3.6, 3, .9, .16);
  for (let i = 0; i < 9; i++) L.dome(30.5 + i * 2.3, 8.9, P.z(Y0 + 1.6), .9, .6, .7, 9, i % 3 ? 1 : 2, .55, P.r, { seg: 6, ring: 2, base: -.3 });
}
/* ================= 150-240: the yard, the ramp ================= */
const BAY = 2.5;
function yard(P, a, b) {
  P.floor(a, b, -26, 17, .008, G.ASPH, C.asph, 2.6);
}
function bays(P, s, x0, a, n, y = .02) {   // n places side by side from a, their open ends at x0
  const x1 = x0 + s * 5; for (let i = 0; i <= n; i++) P.floor(a + i * BAY - .06, a + i * BAY + .06, Math.min(x0, x1), Math.max(x0, x1), y, G.GRAIN, C.line); P.floor(a - .06, a + n * BAY + .06, x1 - .06, x1 + .06, y, G.GRAIN, C.line); for (let i = 0; i < n; i++) P.box(P.D, x1 - s * .75, a + (i + .5) * BAY, .08, .8, 0, .11, W.PLAIN, i % 4 ? hex('#5d5f62') : C.yel, 'FBRLT');
}
function parking(P) {
  const { D, H: B } = P, r = P.r; yard(P, 176, 232); P.floor(150, 176, -26, 17, .008, G.ASPH, C.asph, 2.6); P.floor(150, 154, -4.7, 4.7, .02, G.SETT, hex('#8b857b'), 2); // a green path for those on foot round the inner side, a hatched place where none may park on the outer
  P.floor(154, 181.6, -4.5, -2.5, .024, G.GRAIN, hex('#3f7a58'), 1.6); for (const x of [-4.56, -2.44]) P.floor(154, 181.6, x - .06, x + .06, .03, G.GRAIN, C.line, 1.6); for (const u of [160, 175]) H.mark(P, S, 'walk', -3.5, u, 1.3, 3.6, .034); for (let u = 156.5; u < 171; u += 1.5) P.floor(u, u + .28, 4.9, 7.3, .024, G.GRAIN, C.yel, 1); for (const x of [4.84, 7.36]) P.floor(156.5, 171.3, x - .06, x + .06, .024, G.GRAIN, C.yel, 1.6);
  const y = u => P.line(u)[1]; P.floor(181.6, 184, -4.6, 4.6, u => y(u) + .02, G.ASPH, C.asph, .3); for (let i = 0; i < 14; i++) P.floor(182.05, 183.55, -4.55 + i * .65, -4.55 + (i + 1) * .65, u => y(u) + .032, G.GRAIN, i % 2 ? C.blk : C.yel, .25);
  bays(P, 1, 5, 178, 16); bays(P, -1, -5, 186, 14); const L = [], far = [];
  for (let i = 0; i < 16; i++) { if ([3, 9].includes(i) || r() < .08) continue; L.push([7.5 + (r() - .5) * .3, 178 + (i + .5) * BAY, r() < .75 ? Math.PI / 2 : -Math.PI / 2, Math.floor(r() * 4) + (r() < .1 ? 1 : 0)]); }
  for (let i = 0; i < 14; i++) { if ([5].includes(i) || r() < .08) continue; L.push([-7.5 + (r() - .5) * .3, 186 + (i + .5) * BAY, r() < .75 ? -Math.PI / 2 : Math.PI / 2, Math.floor(r() * 5)]); }
  // round the corner's outer side the cars stand square to the leg before it
  H.rigid(P, NORTH, 163, () => { for (let i = 0; i < 9; i++) { const E = 34 + i * BAY; if (i !== 4) boxAt(P, E + BAY / 2, 134.6, 0); P.floor(131.9, 137, E - .06, E + .06, .02, G.GRAIN, C.line); } P.floor(137, 141, 28, 62, .06, G.SLAB, C.slab); });
  for (const c of L) H.car(P, c[0], c[1], c[2], .008, { kind: c[3] === 4 ? [4, 3][Math.floor(r() * 2)] : undefined }); for (const c of L) if (Math.abs(c[0]) < 6) P.hard(c[0], c[1], 2.2, .9, 0, 1.5, 'car');
  H.mark(P, S, 'guest', 7.4, 206.7, 2, .8, .03); H.mark(P, S, 'ev', -7.4, 199.8, 2.2, .75, .03); H.mark(P, S, 'slow', -1.8, 189, 1.6, 4.6, .03); for (const v of [194.5, 210]) H.mark(P, S, 'arr', 1.9, v, .8, 3.2, .03);
  // beds behind the bays: hedge, trees; the walk before 305
  for (const s of [-1, 1]) { const x = s * 11.6; P.floor(177, 228, s > 0 ? 10.3 : -13.2, s > 0 ? 13 : -10.3, .1, G.GRASS, C.lawn, 8); H.hedge(P, x - s * .4, 178, x - s * .4, 227, .9, .85, { sides: [-s], size: .42, tint: [.8, .95, .7] }); for (let u = 181, i = 0; u < 226; u += 7.5 + r() * 3, i++) i % 3 === 2 ? H.pine(P, x + s * .6, u, 6 + r() * 2) : H.tree(P, x + s * .5, u, 1, i % 3, 0, { sc: .7 + r() * .14, sy: .74 + r() * .14 }); } P.floor(177, 232, 13, 17, .06, G.SLAB, C.slab); P.floor(177, 232, -26, -13.2, .03, G.GRASS, C.lawn, 8);
  lamp(P, 10.4, 190, -1.6, 5.6); lamp(P, -10.4, 205, 1.6, 5.6); lamp(P, 10.4, 218.5, -1.6, 5.6);
}
const boxAt = (P, x, u, yaw) => H.car(P, x, u, yaw + (P.r() < .3 ? Math.PI : 0), .008);
// the ramp: walls that rise beside it, the bar one must fit under, the board over the mouth
function mouth(P) {
  const { H: B, D } = P, yel = C.yel, hw = 3.95; P.floor(224, 240, -4.9, 4.9, .02, G.GRAIN, hex('#7f7c76'), 4); for (let u = 226; u < 240; u += .55) P.floor(u, u + .16, -3.7, 3.7, .026, G.GRAIN, hex('#66635e')); for (const s of [-1, 1]) P.floor(214, 240, s * 3.62 - .07, s * 3.62 + .07, .03, G.GRAIN, yel, 4);
  for (const s of [-1, 1]) { const x = s * (hw + .15), h = u => .35 + .6 * Math.min(1, (u - 214) / 4); P.wall(214, 240, x - s * .15, 0, h, s, W.CONC, HC.conc, B, 1.6); P.wall(214, 240, x + s * .15, 0, h, -s, W.CONC, HC.conc, B, 1.6); P.floor(214, 240, x - .15, x + .15, h, G.GRAIN, C.kerb, 1.6); for (let u = 214.4, i = 0; u < 239.5; u += .8, i++) P.wall(u, u + .8, x - s * .153, u2 => h(u2) - .26, u2 => h(u2) - .02, s, W.PLAIN, i % 2 ? C.blk : yel, D, .8);
    P.box(D, x, 214, .15, .02, 0, .36, W.PLAIN, yel, 'F'); P.hard(x, 227, .15, 13, 0, .95, 'furn'); for (let u = 226; u < 240; u += 3.4) P.box(B, x, u, .07, .07, .9, 3.5, W.PLAIN, C.dark, 'FBRL'); P.box(B, x, 233, .06, 7.2, 3.42, 3.56, W.PLAIN, C.dark, 'RLTDFB'); }
  // a roof of clouded sheets on hoops over it
  const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI * (1 - i / n), b = Math.PI * (1 - (i + 1) / n), p = t => [Math.cos(t) * 4.2, 3.5 + Math.sin(t) * 1.25]; const A = p(a), E = p(b); for (let u = 228; u < 239.9; u += 4) { B.quad([A[0], A[1], P.z(u)], [E[0], E[1], P.z(u)], [E[0], E[1], P.z(u + 4)], [A[0], A[1], P.z(u + 4)], W.PLAIN, hex('#a9c0c4')); B.quad([A[0], A[1] - .02, P.z(u + 4)], [E[0], E[1] - .02, P.z(u + 4)], [E[0], E[1] - .02, P.z(u)], [A[0], A[1] - .02, P.z(u)], CLOTH, hex('#9fb9bd')); } for (const u of [228, 232, 236, 239.8]) D.rod([A[0], A[1] - .03, P.z(u)], [E[0], E[1] - .03, P.z(u)], .05, W.PLAIN, C.dark, 5); }
  // the frame at the mouth, the bar on its chains
  const u = 227.6, f = P.frame(0, 0, u - .28); for (const s of [-1, 1]) { banded(B, s * 4.35, P.z(u), .24, 0, 5.8, .42); P.hard(s * 4.35, u, .24, .24, 0, 5, 'pole'); } P.box(B, 0, u, 4.6, .26, 4.1, 5.75, W.PLAIN, hex('#e4e1d8'), 'FBTDRL'); stripes(P, f, -4.6, 4.6, 3.96, 4.18, .01); stripes(P, f, -4.6, 4.6, 5.68, 5.9, .01); H.sign(P, S, 'park', f, .75, 4.36, 4.7, 1.17, .02); H.sign(P, S, 'P', f, -2.6, 4.36, 1.17, 1.17, .02); H.sign(P, S, 'out', f, 3.75, 4.6, 1.3, .42, .02);
  { const v = 222.4, z = P.z(v), g = P.frame(0, 0, v - .09); for (const s of [-1, 1]) { banded(B, s * 4.45, z, .1, 0, 3.5, .36); P.hard(s * 4.45, v, .12, .12, 0, 4, 'pole'); } B.box(-4.5, 4.5, 3.38, 3.5, z - .07, z + .07, W.PLAIN, yel, 'FBTD'); for (const x of [-2.6, 2.6]) D.rod([x, 2.75, z], [x, 3.4, z], .012, W.PLAIN, HC.zinc, 3); D.rod([-3.3, 2.7, z], [3.3, 2.7, z], .085, W.PLAIN, yel, 7); for (let i = 0; i < 8; i++) D.rod([-3.1 + i * .85, 2.7, z], [-2.75 + i * .85, 2.7, z], .088, W.PLAIN, C.blk, 7); H.sign(P, S, 'hgt', g, 0, 2.5, 1.5, .42, .1); }
  P.box(D, 4.35, u, .11, .11, 5.8, 6.03, LAMP, hex('#ff9a2a'), 'FBRLT'); P.floor(228, 240, -30, -4.2, .0, G.GRASS, C.lawn, 8); P.floor(228, 240, 4.2, 30, .0, G.GRASS, C.lawn, 8); H.hedge(P, -5.6, 226, -5.6, 239.5, 1, .95, { size: .4, tint: [.8, .95, .7] }); H.hedge(P, 5.6, 226, 5.6, 239.5, 1, .95, { size: .4, tint: [.8, .95, .7] }); for (const [x, v, k] of [[-9, 233, 1], [9, 235, 0], [-14, 238, 0], [14.5, 230, 2]]) H.tree(P, x, v, 1, k, 0, { sc: .85, sy: .95 });
}

export const pieces = [
  [0, 58, P => { street(P); gate(P); drive(P); pilotis(P); towersA(P); H.towersUp(P); H.carsUp(P); }],
  [58, 132, P => { playground(P); recycling(P); H.tower(P, NORTH, 74, [-27, 2, 102, 118], 63, 57, 1, 0); H.rigid(P, NORTH, 74, () => { sideNo(P, '302', -6, 102, 19, 6); P.floor(98, 102, -30, 8, .02, G.SLAB, C.slab, 4); for (let i = 0; i < 6; i++) H.tree(P, 6 - i * 6.3 + (i % 2), 96.4 + (i % 3) * .5, 1, i % 3, 0, { sc: .8, sy: .85 }); }); H.tower(P, NORTH, 121, [68, 82, 44, 92], 72, 23, 3, 0); H.rigid(P, NORTH, 121, () => { P.floor(56, 104, 60, 68, .02, G.SLAB, C.slab, 4); H.hedge(P, 61.5, 60, 61.5, 102, 1.1, 1, { sides: [-1, 1], size: .46, tint: [.8, .95, .7] }); H.sign(P, S, '304', P.frame(1, 68, 77), 0, 15, 6, 3.6, .06); for (const [x, u, k] of [[63.8, 66, 0], [64.4, 74, 1], [63.4, 84, 2], [64.6, 93, 0]]) H.tree(P, x, u, 1, k, 0, { sc: .8, sy: .9 }); }); H.towersUp(P); H.carsUp(P); }],
  [132, 176, P => { pergola(P);  H.rigid(P, NORTH, 163, () => { P.floor(141, 146, -14, 62, .0, G.GRASS, C.lawn, 8); centre(P); H.hedge(P, 24, 141.6, 62, 141.6, 1, .9, { sides: [-1], size: .44, tint: [.8, .95, .7] }); [[21, 150, 0], [64, 144, 1], [68, 150, 2], [72, 141, 0], [16, 144, 1], [10, 149, 2], [66, 160, 1], [58, 166, 0], [14, 160, 2]].forEach(([x, u, k]) => H.tree(P, x, u, 1, k, 0, { sc: .95, sy: 1.05 })); for (const [x, u] of [[39.4, 142.7], [51, 143.2], [55, 142.6]]) H.pine(P, x, u, 6 + P.r() * 2); }); H.towersUp(P); H.carsUp(P); }],
  [176, 240, P => { parking(P); mouth(P); H.tower(P, NORTH, 280, [-84, -70, 104, 150], 66, 33, 4, 0); H.towersUp(P); H.carsUp(P); }]
];

/* ---------- light, people, edges ---------- */
const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mood = u => { const k = .46 * st(33.5, 38, u) * (1 - st(50.5, 55, u)); return k > .01 ? { k, expo: 1.3, hemi: .7, env: .62, out: 140, reach: 400, tint: 0xf1e4cf, lamp: { gap: 6.6, y: 4, x: 0, k: 9, col: 0xffeccb, far: 20 } } : null; };
export const roof = u => u > 35.6 && u < 53.6 ? TOP - SLAB - .55 : u > 96.8 && u < 98 ? 3.2 : u > 133 && u < 149.4 ? 3.5 : undefined;
export const rails = [{ u: 214, len: 25, x: 4.1, h: .95, name: '경사로 난간', kind: 'steel', rise: 1 }];
export const folk = [
  { u: 10, x: -9, y: .13, lo: -20, hi: -7 }, { u: 10.8, x: 12, y: .13, lo: 7, hi: 22 }, { u: 28, x: 10, y: .07, v: 1.2 }, { u: 47, x: -10.6, y: .62, at: 's' }, { u: 42.6, x: 7, y: .62, at: 's', yaw: 1.5 }, { u: 64, x: -8, at: 's', yaw: 2.6 },
  { u: 73, x: -12.2, at: 's', yaw: 1.57 }, { u: 94, x: 11.6, at: 's', yaw: -1.57 }, { u: 100.5, x: 12, at: 's', yaw: -1.4 }, { u: 91.5, x: -11, at: 'e', lo: -13, hi: -8 }, { u: 138.6, x: 6, at: 's', yaw: -1.57 }, { u: 141, x: -5.8, at: 's', yaw: 1.57 }, { u: 145, x: 8, v: -1, at: 'e' }, { u: 196, x: 14.8, v: 1.1, y: .06 }, { u: 214, x: 15.4, v: -1.2, y: .06 }
];

/* ---------- what is in the way ---------- */
// a car that backs out of its place: its white lamps come on while the rider is still far off, then it rolls out over half the way and stops
const backer = (side, off0, off1) => ({ yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2, across: 1, mv: (o, ahead, dt) => {
  if (!o.lampW) { o.lampW = []; const len = o.g.userData.w; for (const s of [-.62, .62]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.34, .16), REV()); m.position.set(s, .78, len / 2 + .03); o.g.add(m); o.lampW.push(m); } o.s = side; }
  const on = ahead < 74 && !o.shove; for (const m of o.lampW) m.visible = on; if (on && ahead < 58 && ahead > -6) { const to = off1, x = o.g.position.x, d = to - x; if (Math.abs(d) > .02) { o.g.position.x = o.x = x + Math.sign(d) * Math.min(Math.abs(d), 2.3 * dt); } } } });
let revMat = null; const REV = () => revMat || (revMat = new THREE.MeshBasicMaterial({ color: 0xfffaf0, side: THREE.DoubleSide }));
export const things = {
  posts: { dim: [.75, .2, .82], n: 2, say: '볼라드에 부딪힘', why: ['볼라드 충돌', '주황색 봉은 살짝 뛰거나 옆으로 지나가세요.'], en: ['Hit the bollards', 'Hit the bollards', 'Hop the orange posts or go round them.'], make(K) { for (const x of [-.6, 0, .6]) { K.rod([x, 0, 0], [x, .05, 0], .13, W.PLAIN, C.blk, 9); K.rod([x, .05, 0], [x, .8, 0], .045, W.PLAIN, hex('#d8571f'), 8); for (const y of [.42, .62]) K.rod([x, y, 0], [x, y + .08, 0], .048, W.PLAIN, hex('#dcdcd4'), 8); } } },
  trolley: { dim: [.5, .62, 1.05], n: 3, say: '손수레에 부딪힘', why: ['손수레 충돌', '이삿짐 손수레는 옆으로 피해 가세요.'], en: ['Hit a hand cart', 'Hit a hand cart', 'Go round the hand cart.'], make(K, r) { K.box(-.42, .42, .16, .21, -.6, .6, W.WOOD, HC.woodDark, 'FBRLTD'); for (const x of [-.34, .34]) for (const z of [-.48, .48]) K.rod([x - .03, .08, z], [x + .03, .08, z], .08, W.PLAIN, C.blk, 8); for (const x of [-.38, .38]) K.rod([x, .2, .58], [x, 1.02, .66], .02, W.PLAIN, HC.zinc, 5); K.rod([-.38, 1.02, .66], [.38, 1.02, .66], .02, W.PLAIN, HC.zinc, 5); let y = .21; for (let i = 0; i < 3; i++) { const w = .36 - i * .05, h = .22 + r() * .12, c = mul(hex('#a9814f'), .8 + r() * .35); K.box(-w, w, y, y + h, -.42 + r() * .1, .38, W.PLAIN, c, 'FBRLT'); K.box(-.03, .03, y, y + h + .004, -.43, .39, W.PLAIN, hex('#cdb98a'), 'FBT'); y += h; } } },
  bikes: { dim: [.8, .45, .9], n: 1, say: '쓰러진 자전거에 걸림', why: ['쓰러진 자전거에 걸림', '눕혀 둔 자전거는 뛰어넘을 수 있어요.'], en: ['Tripped over a bicycle', 'Tripped over a fallen bicycle', 'A bicycle lying down can be jumped.'], make(K) { const c = hex('#3f7f9a'), z = 0; for (const x of [-.52, .52]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, p = (t, q) => [x + Math.cos(t) * .33, .34 + Math.sin(t) * .33 * .94, z + Math.sin(t) * .12]; K.rod(p(a), p(b), .022, W.PLAIN, C.blk, 4); } const A = [-.52, .34, 0], B = [.52, .34, 0], M = [-.05, .3, -.02], S1 = [-.18, .78, .16], F = [.36, .78, .16]; for (const [p, q] of [[A, M], [A, S1], [M, S1], [M, F], [S1, F], [F, B]]) K.rod(p, q, .02, W.PLAIN, c, 5); K.rod([.36, .78, .16], [.32, .98, .2], .016, W.PLAIN, HC.zinc, 4); K.rod([.3, .98, -.06], [.34, .98, .46], .016, W.PLAIN, HC.zinc, 4); K.box(-.3, -.06, .82, .88, .1, .24, W.PLAIN, C.blk, 'FBRLT'); K.box(.36, .7, .62, .86, .02, .3, W.PLAIN, HC.wood, 'FBRLT'); } },
  sacks: { dim: [.62, .5, .8], n: 3, say: '재활용 자루에 부딪힘', why: ['재활용 자루 충돌', '분리수거 날에는 자루가 길까지 나와요.'], en: ['Hit recycling sacks', 'Hit the recycling sacks', 'On collection day the sacks stand out into the way.'], make(K, r) { for (let i = 0; i < 4; i++) { const x = -.36 + (i % 2) * .72 + (r() - .5) * .1, z = -.2 + (i > 1 ? .42 : 0), h = .5 + r() * .3, c = H.any(r, [hex('#cfd3cf'), hex('#b7c6cf'), hex('#8a8f92'), hex('#d6cda2')]); K.rod([x, 0, z], [x, h * .7, z], .25, W.PLAIN, c, 8, .29); K.rod([x, h * .7, z], [x, h, z], .29, W.PLAIN, mul(c, 1.08), 8, .06); K.rod([x, h, z], [x, h + .1, z], .05, W.PLAIN, c, 5, .1); } } }
};
export function rows(r) {
  const out = [], any = H.any, s = r() < .5 ? 1 : -1;
  // the hump with cups over it; then two of three lanes before the slab
  out.push([20, 'cups', 0, { n: 5, gap: 2, hop: 1 }]); out.push([26.5, 'walk', s * 2.6, { to: r() < .5 ? 1 : -1 }], [29, 'posts', -s * 2.4]);
  // among the columns: one aisle is clear, in the other something lies about
  { const q = r() < .5 ? 1 : -1; out.push([44, 'cups', q * 2.75, { n: 6, gap: 2.7 }], [48, any(r, ['bikes', 'trolley', 'sacks']), -q * 2.9]); if (r() < .5) out.push([41.5, 'walk', -q * 3.6, { stand: 1, face: q > 0 ? 1.5 : -1.5 }]); }
  out.push([60.5, 'cups', 0, { n: 4, gap: 2.4, hop: 1 }], [77, 'cups', 1.4, { n: 6, gap: 2.6 }]);
  { const q = any(r, [-1, 0, 1]), L = [-2.4, 0, 2.4].filter((_, i) => i - 1 !== q); out.push([106, 'cups', q * 2.4, { n: 4 }]); out.push([107, any(r, ['posts', 'cone']), L[0]], [105.6, r() < .5 ? 'walk' : 'cone', L[1], { to: 1 }]); }
  out.push([121, 'cups', -1.5, { n: 6, gap: 2.6 }]);
  { const q = r() < .5 ? 1 : -1; out.push([146, 'cups', q * 1.8, { n: 5 }], [147.5, any(r, ['trolley', 'bikes', 'sacks']), -q * 1.9]); }
  out.push([163, 'cups', -1.6, { n: 6, gap: 2.6 }], [182.8, 'cups', 0, { n: 5, gap: 2, hop: 1 }]);
  // the yard: a car left before the others, one that backs out, another left standing
  { const q = r() < .5 ? 1 : -1; out.push([196.5, 'car', -q * 2.75, { yaw: r() < .5 ? 0 : Math.PI }], [196.5, 'cups', q * 1.9, { n: 4 }]); out.push(r() < .5 ? [203.2 + (q > 0 ? 0 : 0), 'car', 7.6, backer(1, 7.6, 3.4)] : [201.2, 'car', -7.6, backer(-1, -7.6, -3.4)]);
    out.push([214, any(r, ['posts', 'cone', 'trolley']), any(r, [-2.2, 0, 2.2])], [226, 'cups', 0, { n: 5 }]); }
  return out;
}
export const en = { '백현마을': 'Baekhyeon Village', '301동': 'No. 301', '천천히': 'Slow', '관리사무소': 'Office', '놀이터': 'Playground', '지하주차장': 'Underground parking', '높이 제한 2.3m': 'Max height 2.3 m', '출차 주의': 'Cars coming out', '자전거 보관소': 'Bicycles', '분리수거장': 'Recycling', '어린이 놀이터': 'Playground', '경비실': 'Porter', '방문 차량': 'Visitors', '주민공동시설': 'Residents\' hall', '어린이집': 'Nursery', '전기차 충전': 'EV charging', '경사로 난간': 'Ramp rail' };
