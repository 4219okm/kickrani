/* 컨테이너 시장: the first room of the ride. Where the lap closes the road runs up to a wall of stacked containers; in through one that is open at
   both ends, dark and ribbed, out into a court of cooking stalls under sails; round it to the right, up a steel ramp onto the containers' roofs, a
   leap over the lane where the queue stands, over a timber deck round to the left, and off its edge back down to the street.
   The stacks on the outer side of a corner are set out in the straight metres of the leg before it (homes.js rigid), so that they stay square.
   The steel is js/rooms/steel.js. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import { ROOMS } from '../roomplan.js';
import * as TX from '../tex.js';
import * as CITY from '../city.js';
import * as H from './homes.js';
import { sitters, strip as neon } from './glass.js';
import { still, alive } from '../crowd.js';
import { container, upright, bar, face, steel, LONG, SHORT, DEEP, HIGH } from './steel.js';
const { G, W, HC, hex, mul, ROOM, PANE, LAMP, GLOW, CLOTH } = KIT, R = ROOMS.find(r => r.id === 'market'), len = R.d1 - R.d0, WHITE = [1, 1, 1];
const C = { way: hex('#c4502e'), red: hex('#c23a28'), coral: hex('#dc6a45'), sun: hex('#e3a428'), cream: hex('#e2d7bd'), teal: hex('#2b8a86'), blue: hex('#27588f'), navy: hex('#22395c'), olive: hex('#74803f'), coal: hex('#3b4045'), mint: hex('#8abba2'), rose: hex('#d08a80'), org: hex('#dd7a2a'), white: hex('#d6d5ce'),
  asph: hex('#55565a'), line: hex('#d2cfc6'), slab: hex('#a9a297'), kerb: hex('#a5a29b'), floor: hex('#8d8577'), deck: hex('#a06f43'), wood: hex('#a5733f'), dark: hex('#2b2e31'), steel: hex('#8b9196'), bulb: hex('#ffd894'), warm: hex('#f0c587') };
const TIN = 12, OUT = 36.98, HT = 3.12, UP = 2.6, RAMP = [74, 86], GAP = [98.2, 110], EDGE = 155, PORT = 172.4;   // the way in and out of the tunnel, its height; how high the roofs are; the ramp, the leap, the deck's end, the last gate
// the plan: where the second and the third leg's line lies in the straight metres of the leg before
const PL = H.plan(R), [[, B1], [, B2]] = R.corners, [A0, A1, A2] = [0, B1, B2].map(u => PL.at(u)), NORTH = A1[1] - A0[1], EAST = B1 + A2[0] - A1[0], IN1 = A1[0] - A0[0], IN2 = A2[1] - A1[1];
const N1 = NORTH + 4.75, E2 = EAST + 5;   // the walls that close the two corners
const DN = NORTH - 60.7, DE = EAST - 137.7;   // what stands about the corners was set out for tighter ones
const L1 = x => B1 + x - IN1, L2 = x => B2 - IN2 - x;   // metres along the next leg of something x to the right in the one before (first corner), and the same for the second

/* ---------- what is written and painted here ---------- */
const { board, paint, sheet, word } = H;
// small pictures of what there is to eat, 100 x 100
const ICON = {
  cup(g, c) { g.beginPath(); g.moveTo(26, 34); g.lineTo(74, 34); g.lineTo(67, 90); g.lineTo(33, 90); g.fill(); g.fillRect(21, 24, 58, 8); g.fillStyle = c; g.beginPath(); g.moveTo(29, 50); g.lineTo(71, 50); g.lineTo(69, 68); g.lineTo(31, 68); g.fill(); },
  bowl(g, c) { g.beginPath(); g.moveTo(10, 50); g.lineTo(90, 50); g.quadraticCurveTo(86, 80, 64, 88); g.lineTo(36, 88); g.quadraticCurveTo(14, 80, 10, 50); g.fill(); g.lineWidth = 5; g.lineCap = 'round'; for (const x of [28, 42, 56]) { g.beginPath(); g.moveTo(x, 46); g.bezierCurveTo(x - 8, 38, x + 10, 34, x, 24); g.stroke(); } g.beginPath(); g.moveTo(62, 44); g.lineTo(88, 10); g.moveTo(72, 46); g.lineTo(96, 16); g.stroke(); },
  rice(g, c) { g.beginPath(); g.moveTo(8, 56); g.lineTo(92, 56); g.lineTo(80, 84); g.lineTo(20, 84); g.fill(); for (const [x, y, a] of [[30, 44, -.3], [52, 38, .25], [70, 46, -.15], [44, 28, .1]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-17, -7, 34, 14, 7); g.fill(); g.restore(); } },
  stick(g, c) { g.lineWidth = 5; for (const x of [32, 66]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, 94); g.stroke(); for (const y of [20, 38, 56]) { g.beginPath(); g.ellipse(x, y + 4, 15, 9, x < 50 ? .3 : -.3, 0, 7); g.fill(); } } },
  bun(g, c) { g.beginPath(); g.arc(50, 62, 34, Math.PI, 0); g.quadraticCurveTo(84, 84, 50, 84); g.quadraticCurveTo(16, 84, 16, 62); g.fill(); g.strokeStyle = c; g.lineWidth = 4; for (const a of [-.9, -.35, .35, .9]) { g.beginPath(); g.moveTo(50, 32); g.quadraticCurveTo(50 + a * 20, 40, 50 + a * 30, 58); g.stroke(); } },
  cake(g, c) { g.beginPath(); g.arc(50, 52, 38, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(50, 52, 24, 0, 7); g.fill(); },
  glass(g, c) { g.beginPath(); g.moveTo(28, 32); g.lineTo(72, 32); g.lineTo(66, 92); g.lineTo(34, 92); g.fill(); g.lineWidth = 5; g.beginPath(); g.moveTo(52, 30); g.lineTo(62, 6); g.stroke(); g.beginPath(); g.arc(76, 28, 15, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(76, 28, 9, 0, 7); g.fill(); },
  fish(g, c) { g.beginPath(); g.ellipse(44, 52, 34, 20, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(72, 52); g.lineTo(96, 32); g.lineTo(96, 72); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(26, 47, 4, 0, 7); g.fill(); g.strokeStyle = c; g.lineWidth = 3; for (const x of [42, 54, 66]) { g.beginPath(); g.arc(x - 12, 52, 14, -.8, .8); g.stroke(); } }
};
const pic = (g, k, x, y, s, fg, bg) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = g.strokeStyle = fg; g.lineCap = 'round'; ICON[k](g, bg); g.restore(); };
// a board with a picture and the word under it; the same lying down (the picture in front)
const shop = (t, k, bg, fg, disc) => (g, w, h, r) => { g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); g.strokeStyle = fg; g.lineWidth = 5; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 12); g.stroke(); g.fillStyle = disc; g.beginPath(); g.arc(w / 2, h * .39, w * .35, 0, 7); g.fill(); pic(g, k, w / 2 - w * .24, h * .39 - w * .24, w * .48, bg, disc); g.fillStyle = fg; word(g, t, 14, h * .7, w - 28, h * .24, .92, 900); };
const strip = (t, k, bg, fg) => (g, w, h, r) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); pic(g, k, h * .22, h * .14, h * .72, fg, bg); g.fillStyle = fg; word(g, t, h * .95, 0, w - h * 1.1, h, .72, 900); };
const slate = (h1, l) => (g, w, h) => { g.fillStyle = '#23292a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a5733f'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#f3c25a'; word(g, h1, 12, 12, w - 24, h * .2, .8, 900); g.fillStyle = '#ece6d6'; l.forEach((t, i) => { word(g, t, 14, h * (.26 + i * .17), w - 28, h * .15, .82, 700); }); };
const chevs = (a, b) => (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let x = -h; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.lineTo(x + h + 32, 0); g.lineTo(x + 32, h); g.fill(); } };
const wornOff = (g, w, h, r, n) => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = .2 + r() * .5; g.fillRect(r() * w, r() * h, 1 + r() * w * .04, 1 + r() * 3); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
// what is painted over folded steel shows the folds: p dots from one to the next
const folded = (g, w, h, p) => { for (let x = 0; x < w; x += p) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,16,14,.3)'; g.fillRect(x + p * .26, 0, p * .24, h); g.fillStyle = 'rgba(18,16,14,.14)'; g.fillRect(x + p * .5, 0, p * .26, h); } g.globalCompositeOperation = 'source-over'; };
const S0 = sheet([
  ['title', 1024, 178, (g, w, h, r) => { g.lineJoin = 'round'; for (const [dx, dy, c] of [[7, 7, '#22262b'], [0, 0, '#22262b'], [0, 0, '#fff3da']]) { g.save(); g.translate(dx, dy); g.fillStyle = g.strokeStyle = c; if (c === '#22262b') { const f = g.fillText; g.lineWidth = 17; g.fillText = (...a) => g.strokeText(...a); word(g, '컨테이너 시장', 10, 8, w - 34, h - 26, .96, 900); g.fillText = f; } else word(g, '컨테이너 시장', 10, 8, w - 34, h - 26, .96, 900); g.restore(); } folded(g, w, h, 27); wornOff(g, w, h, r, 50); }],
  ['si', 200, 212, paint('시', '#f2e9d4', { worn: 30, big: 1 })], ['jang', 200, 212, paint('장', '#f2e9d4', { worn: 30, big: 1 })],
  // the great picture on the first corner's wall: a steaming bowl
  ['mural', 760, 440, (g, w, h, r) => { g.fillStyle = '#f1e4c6'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8a83a'; g.beginPath(); g.arc(w * .5, h * .62, h * .56, 0, 7); g.fill(); g.fillStyle = '#d9502f'; for (let i = 0; i < 24; i += 2) { const a = i / 24 * 6.283, b = (i + 1) / 24 * 6.283; g.beginPath(); g.moveTo(w * .5, h * .62); g.lineTo(w * .5 + Math.cos(a) * 700, h * .62 + Math.sin(a) * 700); g.lineTo(w * .5 + Math.cos(b) * 700, h * .62 + Math.sin(b) * 700); g.globalAlpha = .9; g.fill(); } g.globalAlpha = 1; g.fillStyle = '#f1c65a'; g.beginPath(); g.arc(w * .5, h * .6, h * .47, 0, 7); g.fill();
    g.strokeStyle = '#fbf4e2'; g.lineWidth = 17; g.lineCap = 'round'; for (const x of [-90, -20, 50]) { g.beginPath(); g.moveTo(w * .5 + x, h * .4); g.bezierCurveTo(w * .5 + x - 46, h * .3, w * .5 + x + 50, h * .2, w * .5 + x + 6, h * .07); g.stroke(); }
    g.fillStyle = '#f8edd0'; g.beginPath(); g.ellipse(w * .5, h * .52, 196, 46, 0, 0, 7); g.fill(); g.strokeStyle = '#d98f2c'; g.lineWidth = 7; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(w * .5 - 60 + i * 24, h * .515, 62, 15 + i * 2, .05 * i, 0, 7); g.stroke(); } g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(w * .5 + 92, h * .5, 42, 23, 0, 0, 7); g.fill(); g.fillStyle = '#f0a02a'; g.beginPath(); g.ellipse(w * .5 + 92, h * .5, 20, 12, 0, 0, 7); g.fill(); g.fillStyle = '#3e8a55'; for (const [x, y] of [[-120, -6], [-96, 14], [-60, -18], [20, 26], [44, 12]]) { g.beginPath(); g.ellipse(w * .5 + x, h * .52 + y, 13, 7, x, 0, 7); g.fill(); }
    g.fillStyle = '#1f6f86'; g.beginPath(); g.moveTo(w * .5 - 206, h * .53); g.quadraticCurveTo(w * .5, h * .72, w * .5 + 206, h * .53); g.quadraticCurveTo(w * .5 + 190, h * .86, w * .5 + 84, h * .93); g.lineTo(w * .5 - 84, h * .93); g.quadraticCurveTo(w * .5 - 190, h * .86, w * .5 - 206, h * .53); g.fill(); g.strokeStyle = '#f1e4c6'; g.lineWidth = 8; g.beginPath(); g.moveTo(w * .5 - 186, h * .66); g.quadraticCurveTo(w * .5, h * .86, w * .5 + 186, h * .66); g.stroke();
    g.strokeStyle = '#7d3b22'; g.lineWidth = 15; for (const [a, b] of [[150, 300], [184, 326]]) { g.beginPath(); g.moveTo(w * .5 + a - 40, h * .5); g.lineTo(w * .5 + b, h * .06); g.stroke(); } folded(g, w, h, 760 / 40); wornOff(g, w, h, r, 40); }],
  ['go', 380, 200, (g, w, h, r) => { g.fillStyle = '#f4ead2'; for (let i = 0; i < 3; i++) { const x = i * 116 + 8; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 58, 8); g.lineTo(x + 128, h / 2); g.lineTo(x + 58, h - 8); g.lineTo(x, h - 8); g.lineTo(x + 70, h / 2); g.fill(); } folded(g, w, h, 380 / 16); wornOff(g, w, h, r, 26); }],
  ['b1', 200, 250, shop('떡볶이', 'rice', '#c23a28', '#fbeed4', '#fbeed4')], ['b2', 200, 250, shop('커피', 'cup', '#22395c', '#f3e6cb', '#f3e6cb')], ['b3', 200, 250, shop('국수', 'bowl', '#e3a428', '#2a2320', '#fbeed4')], ['b4', 200, 250, shop('만두', 'bun', '#2b8a86', '#fbeed4', '#fbeed4')], ['b5', 200, 250, shop('어묵', 'stick', '#dd7a2a', '#fff3dc', '#fff3dc')],
  ['b6', 200, 250, shop('호떡', 'cake', '#7a4a2b', '#fbe3b4', '#fbe3b4')], ['b7', 200, 250, shop('주스', 'glass', '#74803f', '#fbeed4', '#fbeed4')], ['b8', 200, 250, shop('붕어빵', 'fish', '#efe3c8', '#8a3a22', '#8a3a22')],
  ['s1', 420, 74, strip('떡볶이 · 튀김', 'rice', '#c23a28', '#fbeed4')], ['s2', 420, 74, strip('커피 · 토스트', 'cup', '#22395c', '#f3e6cb')], ['s3', 420, 74, strip('국수 · 김밥', 'bowl', '#e3a428', '#2a2320')], ['s4', 420, 74, strip('만두 · 찐빵', 'bun', '#2b8a86', '#fbeed4')], ['s5', 420, 74, strip('어묵 · 꼬치', 'stick', '#dd7a2a', '#fff3dc')], ['s6', 420, 74, strip('호떡 · 식혜', 'cake', '#7a4a2b', '#fbe3b4')], ['s7', 420, 74, strip('주스 · 빙수', 'glass', '#74803f', '#fbeed4')], ['s8', 420, 74, strip('붕어빵', 'fish', '#efe3c8', '#8a3a22')],
  ['m1', 160, 220, slate('오늘의 국수', ['잔치국수', '비빔국수', '칼국수', '김밥'])], ['m2', 160, 220, slate('커피', ['아메리카노', '라테', '말차', '유자차'])], ['m3', 160, 220, slate('분식', ['떡볶이', '순대', '튀김', '어묵'])],
  ['line', 300, 96, board('줄 서는 곳', '#f1e4c6', '#22262b', { round: 10, big: .66, wt: 900 })], ['up', 150, 230, (g, w, h, r) => { g.fillStyle = '#f1e8d4'; for (const y of [0, 74, 148]) { g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w, y + 52); g.lineTo(w, y + 82); g.lineTo(w / 2, y + 32); g.lineTo(0, y + 82); g.lineTo(0, y + 52); g.fill(); } wornOff(g, w, h, r, 70); }],
  ['bye', 560, 150, (g, w, h, r) => { g.fillStyle = '#f2e9d4'; word(g, '또 오세요!', 0, 0, w, h, .94, 900); folded(g, w, h, 24); wornOff(g, w, h, r, 30); }], ['next', 440, 88, board('↑ 나드리육교', '#1d6b48', '#f4f4ee', { round: 10, big: .66 })], ['turn', 150, 150, (g, w, h) => { g.fillStyle = '#e3a428'; g.beginPath(); g.roundRect(0, 0, w, h, 14); g.fill(); g.fillStyle = '#22262b'; g.beginPath(); g.moveTo(28, 126); g.lineTo(28, 62); g.quadraticCurveTo(28, 40, 52, 40); g.lineTo(84, 40); g.lineTo(84, 18); g.lineTo(130, 54); g.lineTo(84, 90); g.lineTo(84, 68); g.lineTo(58, 68); g.lineTo(58, 126); g.fill(); }],
  ['chev', 256, 48, chevs('#e3a428', '#1c1d1f')], ['aw1', 256, 40, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3ead6' : '#c23a28'; g.fillRect(i * 32, 0, 32, h); } }],
  ['id1', 150, 110, paint(['22G1', '최대 30,480 KG', '자체 2,230 KG'], '#efece2', { worn: 10, big: .8 })], ['id2', 150, 110, paint(['45G1', '최대 30,480 KG', '자체 3,900 KG'], '#efece2', { worn: 10, big: .8 })], ['wet', 110, 110, (g, w, h) => { g.strokeStyle = g.fillStyle = '#efece2'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.beginPath(); g.arc(55, 52, 32, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(55, 50); g.lineTo(55, 84); g.arc(48, 84, 7, 0, Math.PI); g.stroke(); }],
  ['n1', 110, 150, paint('1', '#efece2', { worn: 14, big: 1 })], ['n2', 110, 150, paint('2', '#efece2', { worn: 14, big: 1 })], ['n3', 110, 150, paint('3', '#efece2', { worn: 14, big: 1 })], ['n4', 110, 150, paint('4', '#efece2', { worn: 14, big: 1 })],
  ['blob', 128, 128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, w * .1, w / 2, w / 2, w / 2 - 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.6, 'rgba(255,255,255,.72)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }]
]);
// the signs shine a little by themselves, more after dark
let lit = null; const S = () => { const s = S0(); if (!lit) { lit = s; s.mat.emissive = new THREE.Color(0xffffff); s.mat.emissiveMap = s.mat.map; s.mat.emissiveIntensity = .1; CITY.night.mats.push({ userData: { lamp: 1 }, set emissiveIntensity(v) { s.mat.emissiveIntensity = .1 + v * .13; } }); } return s; };

/* ---------- parts ---------- */
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), some = (r, a) => a[Math.floor(r() * a.length)];
// a line of bulbs from a to b ([x, y, u])
function bulbs(P, a, b, sag = .6, n = 12) { P.cable(a, b, sag, .012, HC.black, 8); for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), z = P.z(a[2] + (b[2] - a[2]) * t); P.D.rod([x, y - .2, z], [x, y - .1, z], .05, GLOW, C.bulb, 6, .065); P.D.rod([x, y - .1, z], [x, y, z], .035, W.PLAIN, HC.black, 4, .02); } }
// a sail between four corners ([x, y, u], round it), hanging through; seen from above and below; st: a second colour in stripes
function sail(P, q, col, st, sag = .45, n = 6) {
  const K = P.H, at = (s, t) => { const p = [0, 1, 2].map(i => (q[0][i] * (1 - s) + q[1][i] * s) * (1 - t) + (q[3][i] * (1 - s) + q[2][i] * s) * t); const e = 16 * s * (1 - s) * t * (1 - t); return [p[0], p[1] - sag * e, P.z(p[2])]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = at(i / n, j / n), b = at((i + 1) / n, j / n), c = at((i + 1) / n, (j + 1) / n), d = at(i / n, (j + 1) / n), e = b.map((v, m) => v - a[m]), f = d.map((v, m) => v - a[m]), nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0], l = Math.sign(ny) / (Math.hypot(nx, ny, nz) || 1), k = mul(st && i % 2 ? st : col, .78 + .34 * Math.abs(ny * l) + .5 * nx * l + .4 * nz * l); K.quad(a, b, c, d, CLOTH, k); K.quad(b, a, d, c, CLOTH, k); }
}
// coloured light on the ground under it: a soft patch, w by l metres
function patch(P, x, u, w, l, col, y = .045, tilt = 0) { const s = S(), K = P.own(tint(s), { cast: false, order: 1 }), [a, b, c, d] = s.uv.blob, f = v => y + tilt * (v - u); K.quad([x - w / 2, f(u - l / 2), P.z(u - l / 2)], [x + w / 2, f(u - l / 2), P.z(u - l / 2)], [x + w / 2, f(u + l / 2), P.z(u + l / 2)], [x - w / 2, f(u + l / 2), P.z(u + l / 2)], 0, col, [a, d, c, d, c, b, a, b]); }
let tintMat = null; const tint = s => tintMat || (tintMat = new THREE.MeshStandardMaterial({ map: s.mat.map, vertexColors: true, transparent: true, opacity: .42, depthWrite: false, roughness: .9, envMapIntensity: .7, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
// a parasol: eight sides, two colours
function parasol(P, x, u, y, a, b, R0 = 1.35, h = 2.35) { const { H: B, D } = P, z = P.z(u), n = 8; D.rod([x, y, z], [x, y + h + .1, z], .026, W.PLAIN, HC.white, 5); for (let i = 0; i < n; i++) { const p = i / n * 6.2832 + .2, q = (i + 1) / n * 6.2832 + .2, c = i % 2 ? a : b, A = [x + Math.cos(p) * R0, y + h - .42, z - Math.sin(p) * R0], E = [x + Math.cos(q) * R0, y + h - .42, z - Math.sin(q) * R0], T = [x, y + h, z]; B.quad(A, E, T, T, CLOTH, c); B.quad(E, A, T, T, CLOTH, mul(c, .8)); B.quad([A[0], A[1] - .16, A[2]], [E[0], E[1] - .16, E[2]], E, A, CLOTH, c); B.quad([E[0], E[1] - .16, E[2]], [A[0], A[1] - .16, A[2]], A, E, CLOTH, mul(c, .8)); } }
// a balloon on a rope, a banner under it: it stands over the trees long before the gate comes into view
function balloon(P, x, u, y, q) {
  const { H: B } = P, z = P.z(u), n = 14, m = 8, R0 = 3.5, at = (i, j) => { const a = i / n * 6.2832, b = (j / m - .5) * Math.PI, c = Math.cos(b) * R0 * (j < m / 2 ? 1 - .12 * (1 - j / m * 2) : 1); return [x + Math.sin(a) * c, y + Math.sin(b) * R0 * 1.06, z + Math.cos(a) * c]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = (i + .5) / n * 6.2832, k = .74 + .2 * (j / m) + .12 * Math.sin(a); B.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), CLOTH, mul(j < 1 ? C.sun : i % 2 ? C.cream : C.red, k)); }
  for (const s of [-1, 1]) B.rod([x + s * 1.1, y - 4.4, z], [x + s * .5, y - 3.4, z], .02, W.PLAIN, HC.black, 4); B.rod([q[0], q[1], P.z(q[2])], [x, y - 10.4, z], .025, W.PLAIN, HC.black, 4);
  const f = P.frame(0, x, u, y - 10.4); P.on(f, () => { B.quad([-1.25, 0, 0], [1.25, 0, 0], [1.25, 6, 0], [-1.25, 6, 0], CLOTH, C.red); B.quad([1.25, 0, -.02], [-1.25, 0, -.02], [-1.25, 6, -.02], [1.25, 6, -.02], CLOTH, mul(C.red, .8)); }, [B]); H.sign(P, S, 'si', f, 0, 3.1, 2.3, 2.45, .04); H.sign(P, S, 'jang', f, 0, .45, 2.3, 2.45, .04);
}
// a round table with stools and somebody on some of them
let SEAT = []; function table(P, x, u, y, c, n = 3, a0 = 0) { const { D } = P, z = P.z(u); D.rod([x, y, z], [x, y + .7, z], .04, W.PLAIN, HC.steel, 5); D.rod([x, y, z], [x, y + .03, z], .24, W.PLAIN, HC.steel, 9); D.rod([x, y + .7, z], [x, y + .735, z], .42, W.PLAIN, mul(c, .8), 12); D.disc(x, y + .736, z, .42, W.PLAIN, c, 12); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, X = x + Math.cos(a) * .78, Z = z - Math.sin(a) * .78; D.rod([X, y, Z], [X, y + .43, Z], .13, W.PLAIN, mul(c, .75), 7, .15); D.disc(X, y + .431, Z, .15, W.PLAIN, c, 7); if ((i * 7 + Math.floor(x * 3 + u)) % 3) SEAT.push([X, y + .44, u + Math.sin(a) * .78, Math.atan2(x - X, z - Z), Math.floor(P.r() * 4)]); }
  for (const [e, f] of [[.12, .1], [-.16, -.05]]) D.rod([x + e, y + .736, z + f], [x + e, y + .8, z + f], .07, W.PLAIN, some(P.r, [C.white, C.cream, C.red]), 7, .1); }
// people who stand: [x, y, u, which way they look (0: towards those who come), who]. The street's crowd has only a few kinds of clothes on a phone, and most of them suits
const WHO = ['casual_m', 'casual_f', 'casual_m2', 'staff_f', 'staff_m'], MADE = {}; let STAND = [];
const made = (k, mob) => MADE[k] || (MADE[k] = (() => { const s = still(WHO[k], 'idle', mob ? .1 : .3); return s && { geo: s.geo, mat: alive(s.mat, s.dur) }; })());
export function standers(P, list = STAND, k1 = 1) {
  const by = {}, o = new THREE.Object3D(), near = new THREE.Group(), l = new THREE.LOD(), g = new THREE.Group(); for (const q of list) (by[q[4]] ??= []).push(q); if (list === STAND) STAND = [];
  for (const k in by) { const p = made(k, P.mob); if (!p) continue; const n = by[k].length, geo = new THREE.BufferGeometry(), st = new Float32Array(n * 2); for (const a in p.geo.attributes) if (a !== 'iStep') geo.setAttribute(a, p.geo.attributes[a]); geo.setIndex(p.geo.index); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2);
    const m = new THREE.InstancedMesh(geo, p.mat, n), c = new THREE.Color(); by[k].forEach(([x, y, u, a], i) => { o.position.set(x, y, -u); o.rotation.y = a; o.scale.setScalar(.95 + P.r() * .1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); st[i * 2] = P.r(); st[i * 2 + 1] = .8 + P.r() * .4; const v = (.85 + P.r() * .3) * k1; m.setColorAt(i, c.setRGB(v, v * (.94 + P.r() * .08), v * (.86 + P.r() * .16))); patch(P, x, u, .85, .85, hex('#17130f'), y + .03); }); geo.setAttribute('iStep', new THREE.InstancedBufferAttribute(st, 2)); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.position.z = P.dc; near.add(m); }
  l.addLevel(near, 0); l.addLevel(new THREE.Group(), P.mob ? 75 : 120); g.add(l); P.stand(g, 0, 0, P.dc);
}
const seated = P => { if (P.mob) { SEAT = SEAT.filter((q, i) => i % 5 < 3); STAND = STAND.filter((q, i) => i % 5 < 3); } if (SEAT.length) sitters(P, SEAT); SEAT = []; if (STAND.length) standers(P); };   // a phone draws fewer of them
// a planter: a cut-down drum or a box with something green in it
function planter(P, x, u, y, c, o = {}) { const { D, L, r } = P, z = P.z(u), R0 = o.r ?? .34, h = o.h ?? .62; D.rod([x, y, z], [x, y + h, z], R0, W.PLAIN, c, 11); for (const q of [.3, .66]) D.rod([x, y + h * q, z], [x, y + h * q + .03, z], R0 + .015, W.PLAIN, mul(c, .8), 11); D.disc(x, y + h - .04, z, R0 - .02, W.PLAIN, hex('#3a2f26'), 10); if (o.tall) { D.rod([x, y + h - .1, z], [x, y + h + .7, z], .03, W.WOOD, HC.woodDark, 5); L.dome(x, y + h + 1.15, z, .52, .6, .52, 26, 1, .3, r, { seg: 7, ring: 4, tint: [.95, 1.05, .85] }); } else L.dome(x, y + h + .16, z, R0 * 1.25, .34, R0 * 1.25, 14, some(r, [1, 1, 2, 7]), .27, r, { seg: 6, ring: 3, tint: [.95, 1.05, .85] }); }
// a short way of saying where: a container along the way beside it (s: 1 on the right, -1 on the left), from u0 on, its side at x
const row = (P, s, x, u0, y, col, o = {}) => { const L = o.L ?? LONG; container(P, P.frame(s, x, u0 + L / 2), 0, y, col, o); return P.frame(s, x, u0 + L / 2, y); };
// one across the way, from x0 to the right, its side at u, looking at the rider (or, s 2, away)
const across = (P, x0, u, y, col, o = {}) => { const L = o.L ?? LONG, s = o.s ?? 0; container(P, P.frame(s, x0 + L / 2, u), 0, y, col, o); return P.frame(s, x0 + L / 2, u, y); };
// one seen from its doors: x its middle, u its near end
const ends = (P, x, u, y, col, o = {}) => row(P, 1, x - DEEP / 2, u, y, col, { doors: 'R', f: 'RT', ...o });

/* what is behind an open hatch, x0..x1 of the front of the frame f (its foot at the container's): a warm small kitchen, a counter with what it sells on it,
   a flap held up or a striped awning, a board over it. o: k which trade, wall its inner walls, awn its two colours, flap the container's colour */
const Y0 = .98, Y1 = 2.3;
// after dark: warm light lying on the ground before what is lit (x, z: its middle in the frame f, half as wide and deep)
function pool(P, f, x, z, w, l, y = .06) { const K = P.own(CITY.C.poolMat, { cast: false, recv: false, near: true, order: 2 }); P.on(f, () => K.quad([x - w, y, z + l], [x + w, y, z + l], [x + w, y, z - l], [x - w, y, z - l], 0, WHITE, [0, 0, 1, 0, 1, -1, 0, -1]), [K]); }
function stall(P, f, x0, x1, k, o = {}) {
  pool(P, f, (x0 + x1) / 2, 1.9, (x1 - x0) * .66, 3.1);
  const { H: B, D, r } = P, w = x1 - x0, zb = -1.95, c = o.wall || C.warm, RM = ROOM + W.PLAIN; P.on(f, () => {
    const q = (a, b, e, g, L, col) => B.quad(a, b, e, g, L, col), lo = mul(c, .62), hi = c;
    q([x0, Y0, zb], [x1, Y0, zb], [x1, Y1, zb], [x0, Y1, zb], ROOM + (o.tile ? W.STONE : W.WOOD), [lo, lo, hi, hi]); q([x0, Y0, 0], [x0, Y0, zb], [x0, Y1, zb], [x0, Y1, 0], RM, [lo, lo, hi, hi]); q([x1, Y0, zb], [x1, Y0, 0], [x1, Y1, 0], [x1, Y1, zb], RM, [lo, lo, hi, hi]);
    q([x0, Y1, zb], [x1, Y1, zb], [x1, Y1, 0], [x0, Y1, 0], RM, mul(c, .8)); q([x0, Y0 - .06, 0], [x1, Y0 - .06, 0], [x1, Y0 - .06, zb], [x0, Y0 - .06, zb], RM, mul(c, .34)); B.box(x0 + .3, x1 - .3, Y1 - .05, Y1 - .01, -1.1, -.95, GLOW, hex('#ffe2ac'), 'FDB');
    // shelves with tins, bowls and bottles; a hood of steel; a slate with the names
    for (const y of [1.42, 1.86]) { D.box(x0 + .15, x1 - .15, y, y + .03, zb, zb + .3, ROOM + W.WOOD, mul(C.wood, .9), 'FTD'); for (let x = x0 + .3; x < x1 - .3; x += .17 + r() * .2) { const h = .1 + r() * .2, e = .05 + r() * .04; D.box(x - e, x + e, y + .03, y + .03 + h, zb + .08, zb + .24, RM, some(r, [C.red, C.sun, C.teal, C.cream, C.white, C.olive, C.org]), 'FT'); } }
    { const x = x0 + w * (o.hood ?? .72); D.box(x - .55, x + .55, 1.95, Y1, -1.5, -.6, ROOM + W.PLAIN, hex('#9aa0a2'), 'FRLD'); }
    // the counter and what stands on it
    B.box(x0 - .1, x1 + .1, Y0 - .06, Y0, -.06, .42, W.WOOD, C.wood, 'FRLTD'); D.box(x0 - .1, x1 + .1, Y0 - .16, Y0 - .06, .36, .4, W.PLAIN, mul(C.wood, .6), 'F'); const T = Y0, food = { b1: 0, b5: 0, b4: 1, b3: 2, b2: 3, b7: 3, b6: 4, b8: 4 }[k];
    for (let i = 0, x = x0 + .45; x < x1 - .35; i++, x += .78) { const t = (i + food) % 3; if (food === 0 && t < 2) { D.box(x - .3, x + .3, T, T + .09, .02, .36, W.PLAIN, hex('#a9aeb0'), 'FRLT'); D.box(x - .27, x + .27, T + .092, T + .1, .05, .33, CLOTH, hex(i % 2 ? '#d9682a' : '#c4301c'), 'T'); for (let j = 0; j < 6; j++) D.rod([x - .2 + j * .08, T + .1, .1 + (j % 3) * .06], [x - .16 + j * .08, T + .14, .2 + (j % 2) * .08], .022, CLOTH, hex(i % 2 ? '#e9b75c' : '#e2502c'), 4); }
      else if (food === 1 && t < 2) for (let j = 0; j < 3 + i % 2; j++) { D.rod([x, T + j * .13, .18], [x, T + j * .13 + .11, .18], .2, W.WOOD, mul(C.wood, 1.15), 10); D.disc(x, T + j * .13 + .115, .18, .2, W.PLAIN, hex('#c9a56b'), 10); } else if (food === 2 && t < 2) { D.rod([x, T, .18], [x, T + .11, .18], .1, W.PLAIN, i % 2 ? C.blue : C.white, 9, .18); D.disc(x, T + .1, .18, .16, CLOTH, hex('#ecd49a'), 9); }
      else if (food === 3 && t < 2) for (let j = 0; j < 4; j++) { const X = x - .2 + j * .13; D.rod([X, T, .16], [X, T + .22 + (j % 2) * .12, .16], .042, W.PLAIN, food === 3 && k === 'b7' ? some(r, [C.org, C.red, C.olive, C.sun]) : C.white, 7, .055); } else if (food === 4 && t < 2) { D.box(x - .3, x + .3, T, T + .1, .04, .36, W.PLAIN, C.coal, 'FRLT'); for (let j = 0; j < 5; j++) D.rod([x - .22 + j * .11, T + .1, .2], [x - .22 + j * .11, T + .13, .2], .055, CLOTH, hex('#c98237'), 8); }
      else { for (const [e, h2, c2] of [[-.12, .22, C.red], [0, .19, C.sun], [.12, .24, C.white]]) D.rod([x + e, T, .2], [x + e, T + h2, .2], .036, W.PLAIN, c2, 6, .02); } }
    for (const x of o.stools || []) { D.rod([x, 0, .95], [x, .62, .95], .03, W.PLAIN, HC.steel, 5); D.rod([x, .6, .95], [x, .66, .95], .17, W.WOOD, C.wood, 9); D.disc(x, .661, .95, .17, W.WOOD, C.wood, 9); D.rod([x, 0, .95], [x, .03, .95], .19, W.PLAIN, HC.steel, 8); }
    if (o.flap) {   // the side cut out of the steel, held up on two rods; bulbs under it
      const K = P.own(steel(P.mob)), was = K.at; K.at = f; const y = Y1 + .02, a = [x0, y + .5, 1.3], b = [x1, y + .5, 1.3], e = [x1, y + .02, .03], g = [x0, y + .02, .03]; face(K, a, b, e, g, 'A', o.flap, 0, w / LONG, .3, .8); face(K, b, a, g, e, 'IN', mul(o.flap, .75)); bar(K, x0, x1, y + .46, y + .53, 1.28, 1.33, mul(o.flap, .8), 'FTDRL'); K.at = was; for (const x of [x0 + .06, x1 - .06]) D.rod([x, Y0 + .4, .03], [x, y + .44, 1.15], .018, W.PLAIN, HC.zinc, 4); for (let x = x0 + .4; x < x1 - .2; x += .75) D.rod([x, y + .28, 1.05], [x, y + .4, 1.05], .05, GLOW, C.bulb, 6); }
    else { const [a, b] = o.awn || [C.red, C.cream], n = Math.max(4, Math.round((w + .4) / .5)), e = (w + .4) / n, y = o.ay ?? 2.72, d = o.ad ?? 1.35, y2 = y - .52; for (let i = 0; i < n; i++) { const X = x0 - .2 + i * e, Z = X + e, c2 = i % 2 ? b : a; B.quad([X, y2, d], [Z, y2, d], [Z, y, .06], [X, y, .06], CLOTH, c2); B.quad([Z, y2 - .02, d], [X, y2 - .02, d], [X, y - .02, .06], [Z, y - .02, .06], CLOTH, mul(c2, .72)); B.quad([X, y2 - .2, d + .01], [Z, y2 - .2, d + .01], [Z, y2, d], [X, y2, d], CLOTH, mul(c2, .94)); } for (const x of [x0 - .18, x1 + .18]) D.rod([x, y2, d], [x, y - .55, .06], .016, W.PLAIN, HC.zinc, 4); }
  }, [B, D]);
  if (o.sign !== 0) { const s = 's' + k[1], h = Math.min(.52, w / 420 * 74), z = o.flap ? 1.36 : .06, y = o.flap ? Y1 + .42 : (o.ay ?? 2.72) + .06, W1 = h * 420 / 74; if (o.flap || o.over) { H.sign(P, S, s, f, (x0 + x1) / 2, y, W1, h, z); P.on(f, () => B.box((x0 + x1) / 2 - W1 / 2 - .03, (x0 + x1) / 2 + W1 / 2 + .03, y - .03, y + h + .03, z - .06, z - .01, W.PLAIN, HC.black, 'FBRLTD'), [B]); } }
  if (o.menu) H.sign(P, S, o.menu, f, x0 - .55, 1.15, .72, .99, .06);
  if (o.steam) for (const x of [x0 + w * .3, x0 + w * .62]) { const g = f, X = g.x + g.ux * x + g.wx * .2, Z = g.z + g.uz * x + g.wz * .2; P.puffs.push([X, g.y + 1.15, P.dc - Z, 1]); }
}
// a board that sticks out from a wall, to be read by who comes along the way: x, u its outer edge's middle; s which wall it hangs on
function blade(P, s, x, u, y, id, w = .96, h = 1.2) { const f = P.frame(0, x - s * w / 2, u); H.sign(P, S, id, f, 0, y, w, h, .05); H.sign(P, S, id, P.frame(2, x - s * w / 2, u), 0, y, w, h, .05); P.on(f, () => { P.H.box(-w / 2 - .02, w / 2 + .02, y - .02, y + h + .02, -.045, .045, W.PLAIN, HC.black, 'FBRLTD'); for (const q of [.2, h - .2]) P.D.box(s > 0 ? w / 2 : -w / 2 - .3, s > 0 ? w / 2 + .3 : -w / 2, y + q - .02, y + q + .02, -.02, .02, W.PLAIN, HC.zinc, 'FBTD'); }, [P.H, P.D]); }
// a glazed front let into a container on an upper floor: a room behind it, lamps, a rail before it
function cafe(P, f, x0, x1, y, o = {}) {
  const { H: B, D, GL, r } = P, y0 = y + .16, y1 = y + 2.3, zb = -2.2, c = o.wall || C.warm, L = ROOM + W.PLAIN, lo = mul(c, .55); P.on(f, () => {
    B.quad([x0, y0, zb], [x1, y0, zb], [x1, y1, zb], [x0, y1, zb], ROOM + W.WOOD, [lo, lo, c, c]); B.quad([x0, y0, 0], [x0, y0, zb], [x0, y1, zb], [x0, y1, 0], L, lo); B.quad([x1, y0, zb], [x1, y0, 0], [x1, y1, 0], [x1, y1, zb], L, lo); B.quad([x0, y1, zb], [x1, y1, zb], [x1, y1, 0], [x0, y1, 0], L, mul(c, .7)); B.quad([x0, y0, 0], [x1, y0, 0], [x1, y0, zb], [x0, y0, zb], ROOM + W.WOOD, mul(C.wood, .6));
    for (let x = x0 + .7; x < x1 - .4; x += 1.5) { D.rod([x, y1, -1], [x, y1 - .5, -1], .008, W.PLAIN, HC.black, 3); D.rod([x, y1 - .66, -1], [x, y1 - .5, -1], .15, GLOW, C.bulb, 8, .04); } D.box(x0 + .5, x1 - .5, y0, y0 + 1.05, zb + .5, zb + .95, ROOM + W.WOOD, mul(C.wood, .8), 'FRLT'); for (let x = x0 + .8; x < x1 - .7; x += .24) D.box(x - .05, x + .05, y0 + 1.5, y0 + 1.62 + r() * .16, zb + .02, zb + .14, L, some(r, [C.white, C.red, C.sun, C.teal, C.cream]), 'FT'); D.box(x0 + .5, x1 - .5, y0 + 1.47, y0 + 1.5, zb, zb + .2, L, C.wood, 'FTD');
    const n = Math.max(2, Math.round((x1 - x0) / 1.5)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; B.box(x - .035, x + .035, y0, y1, -.05, .03, W.PLAIN, HC.black, 'FRL'); } for (const q of [y0, y1 - .06]) B.box(x0, x1, q, q + .07, -.05, .03, W.PLAIN, HC.black, 'FTD'); GL.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], W.PLAIN, WHITE, [0, 0, 1, 0, 1, 1, 0, 1]);
  }, [B, D, GL]);
}
// a rail of steel along something: posts, two bars, a top
function rail(P, pts, y, h = 1, c = HC.steel) { const { H: B, D } = P, Y = typeof y === 'function' ? y : () => y; for (let i = 0; i < pts.length - 1; i++) { const [a, u] = pts[i], [b, v] = pts[i + 1], L = Math.hypot(b - a, v - u), n = Math.max(1, Math.round(L / 1.6)); for (let k = 0; k <= n; k++) { const t = k / n, x = a + (b - a) * t, q = u + (v - u) * t; D.box(x - .025, x + .025, Y(q), Y(q) + h, P.z(q) - .025, P.z(q) + .025, W.PLAIN, c, 'FBRL'); } const m = Math.max(1, Math.ceil(L / P.max)); for (let k = 0; k < m; k++) { const p = [a + (b - a) * k / m, u + (v - u) * k / m], q = [a + (b - a) * (k + 1) / m, u + (v - u) * (k + 1) / m]; B.rod([p[0], Y(p[1]) + h, P.z(p[1])], [q[0], Y(q[1]) + h, P.z(q[1])], .035, W.PLAIN, c, 6); for (const e of [.35, .68]) D.rod([p[0], Y(p[1]) + h * e, P.z(p[1])], [q[0], Y(q[1]) + h * e, P.z(q[1])], .014, W.PLAIN, c, 4); } } }
// slanting yellow and black across the way at u, l deep
function warnEdge(P, u, y, x0, x1, l = .5) { const s = S(), K = P.own(s.mat, { cast: false }), [a, b, c, d] = s.uv.chev, n = Math.max(1, Math.round((x1 - x0) / (l * 5.3))); for (let i = 0; i < n; i++) { const p = x0 + (x1 - x0) * i / n, q = x0 + (x1 - x0) * (i + 1) / n; K.quad([p, y, P.z(u)], [q, y, P.z(u)], [q, y, P.z(u + l)], [p, y, P.z(u + l)], 0, WHITE, [a, d, c, d, c, b, a, b]); } }
// steam: soft puffs that rise from the places in P.puffs ([x, y, u, how much]); one draw
let puffTex = null; const PUFF = () => { if (puffTex) return puffTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = TX.rng(5); for (let i = 0; i < 9; i++) { const x = 32 + (r() - .5) * 24, y = 32 + (r() - .5) * 24, R0 = 12 + r() * 8, q = g.createRadialGradient(x, y, 0, x, y, R0); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } return puffTex = new THREE.CanvasTexture(c); };
let puffGeo = null, puffMat = null;
function steam(P) {
  const L = P.puffs; if (!L.length) return; if (!puffGeo) { puffGeo = new THREE.PlaneGeometry(1, 1); const n = puffGeo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, .9, .43); puffMat = new THREE.MeshStandardMaterial({ map: PUFF(), transparent: true, opacity: .62, depthWrite: false, roughness: 1, envMapIntensity: 1 }); }
  const N = P.mob ? 4 : 6, m = new THREE.InstancedMesh(puffGeo, puffMat, L.length * N), o = new THREE.Object3D(); m.frustumCulled = false; m.renderOrder = 3; let t = 0; const put = () => { let i = 0; for (const [x, y, u, k] of L) for (let j = 0; j < N; j++) { const p = (t * .42 + j / N + x * .37) % 1, s = (.3 + p * 1.05) * k * Math.min(1, 6 * p) * Math.min(1, 3.2 * (1 - p)); o.position.set(x + Math.sin(p * 5 + j + u) * .12 * p, y + p * 1.75 * k, P.dc - u - .02 * j); o.rotation.z = j + p; o.scale.setScalar(Math.max(.001, s)); o.updateMatrix(); m.setMatrixAt(i++, o.matrix); } m.instanceMatrix.needsUpdate = true; }; put();
  P.stand(m, 0, 0, P.dc); P.tick((u, dt) => { if (u > P.a - 130 && u < P.b + 20) { t += dt; put(); } });
}
// coloured cloths over the way, x0..x1 at u, y their upper hem: they fly up as one goes through
function cloths(P, u, y, x0, x1, cols, h = .85) {
  const n = cols.length, w = (x1 - x0) / n, g = new THREE.PlaneGeometry(w * .94, h, 1, 3); g.translate(0, -h / 2, 0); const m = new THREE.InstancedMesh(g, clothMat || (clothMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .95, emissive: 0x332a20 })), n), o = new THREE.Object3D(); cols.forEach((c, i) => m.setColorAt(i, new THREE.Color(...c))); m.frustumCulled = false; P.D.rod([x0, y, P.z(u)], [x1, y, P.z(u)], .02, W.PLAIN, HC.zinc, 5);
  let t = 0, a = 0, v = 0; const put = () => { for (let i = 0; i < n; i++) { o.position.set(x0 + w * (i + .5), 0, 0); o.rotation.set(-(a * (1 + .12 * Math.sin(i * 2.3)) + .07 * Math.sin(t * 2.1 + i * 1.7)), 0, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }; put(); P.stand(m, 0, y, u);
  P.tick((q, dt) => { if (q < u - 90 || q > u + 20) return; t += dt; const near = q > u - 6 && q < u + 3; v += (((near ? 1.35 : 0) - a) * (near ? 160 : 16) - v * (near ? 15 : 2.2)) * dt; a += v * dt; put(); });
}
let clothMat = null;
// a small lorry one can buy from: its open side is the front of the frame f, the cab at its right; X its middle
function truck(P, f, X, c, k, o = {}) {
  const { H: B, D } = P, L = 2.15, q = (x0, x1, y0, y1, z0, z1, col, s = 'FBRLT', l = W.PLAIN) => B.box(X + x0, X + x1, y0, y1, z0, z1, l, col, s), cr = C.cream, x0 = -L + .35, x1 = L - .45; P.on(f, () => {
    q(-L, x0, .5, 2.55, -1.95, 0, c, 'FBLT'); q(x1, L, .5, 2.55, -1.95, 0, c, 'FRT'); q(x0, x1, .5, Y0 + .02, -.05, 0, c, 'F'); q(x0, x1, Y1, 2.55, -.05, 0, c, 'F'); q(-L, L, 2.55, 2.62, -1.98, .03, cr, 'FBRLTD'); q(-L, L, .5, .72, .001, .012, cr, 'F'); q(-L, L, .42, .5, -1.9, -.05, C.dark, 'FBRLD');
    // the cab: bonnet, screen, window
    q(L, L + .95, .5, 1.32, -1.9, -.05, c, 'FBRT'); B.quad([X + L + .95, 1.32, -.1], [X + L + .95, 1.32, -1.85], [X + L + .35, 2.25, -1.75], [X + L + .35, 2.25, -.2], PANE, WHITE, H.pane(1)); B.quad([X + L, 1.32, -.06], [X + L + .95, 1.32, -.1], [X + L + .35, 2.25, -.2], [X + L, 2.25, -.12], PANE, WHITE, H.pane(2)); q(L - .02, L + .4, 2.25, 2.32, -1.8, -.14, c, 'FBRT');
    for (const x of [-L + .75, L + .2]) { B.rod([X + x, .34, -.24], [X + x, .34, .02], .34, W.PLAIN, HC.black, 14); D.rod([X + x, .34, .01], [X + x, .34, .035], .19, W.PLAIN, HC.zinc, 10); } D.box(X + L + .94, X + L + .97, .72, .9, -.45, -.15, W.PLAIN, HC.white, 'RFT'); D.box(X - L + .1, X - L + .3, .8, .95, 0, .02, W.PLAIN, C.red, 'F'); }, [B, D]);
  stall(P, f, X + x0, X + x1, k, { sign: 0, ...o });
}

/* ================= 0-41: the street across, the gate, the tunnel ================= */
function gate(P) {
  const { K, H: B, D } = P; P.floor(-.05, 9, -72, 62, .008, G.ASPH, C.asph, 4); for (const x of [-72, 5.2]) P.floor(4.3, 4.46, x, x + (x < 0 ? 66 : 56), .02, G.GRAIN, C.line); P.floor(9, 9.25, -72, 62, .13, G.GRAIN, C.kerb); K.box(-72, 62, 0, .13, P.z(9.1) - .1, P.z(9), G.GRAIN, C.kerb, 'F');
  for (const [a, b] of [[-72, -4.2], [4.2, 62]]) P.floor(9.25, 13, a, b, .13, G.SLAB, C.slab); P.floor(9, 12.4, -4.2, 4.2, .135, G.SLAB, mul(C.coral, .9)); for (const s of [-1, 1]) P.floor(9, 12.4, s > 0 ? 3.7 : -3.95, s > 0 ? 3.95 : -3.7, .14, G.GRAIN, C.cream);
  // the first storey: a stall to each side of the mouth, one end of the market to the other
  { const f = across(P, -LONG - 3.72, 12.2, 0, C.navy, { h: HT, open: [-4.4, 4.1, Y0, Y1], v: 1 }); stall(P, f, -4.4, 4.1, 'b2', { awn: [C.navy, C.cream], ay: 2.86, ad: 1.7, menu: 'm2', over: 0, stools: [-3, -1.9, 1.4, 2.6], hood: .2 }); }
  { const f = across(P, 6.42, 12.5, 0, C.teal, { h: HT, open: [-4.6, 3.9, Y0, Y1] }); stall(P, f, -4.6, 3.9, 'b1', { awn: [C.red, C.cream], ay: 2.86, ad: 1.7, menu: 'm3', stools: [-3.6, -2.4, .6, 1.8], steam: 1 }); }
  across(P, -28.4, 12.8, 0, C.coral, { h: HT, v: 2 }); across(P, 18.9, 12.9, 0, C.cream, { h: HT, v: 3 }); across(P, -41, 13.4, 0, C.olive, { v: 1 }); across(P, 31.4, 13.2, 0, C.blue, { v: 0 });
  // the storeys over it, no two flush; the name on the one over the mouth
  { const f = across(P, -8.62, 11.75, HT, C.sun, { v: 1, f: 'FRLTD' }); H.sign(P, S, 'title', f, 0, .3, 11.2, 1.95, .02); }
  { const f = across(P, 6.6, 12.1, HT, C.cream, { v: 2 }); cafe(P, f, -4.6, 1.2, 0, {}); H.sign(P, S, 'n2', f, 3.6, .55, 1.05, 1.45, .03); }
  { const f = across(P, -21.2, 12.5, HT, C.teal, { v: 0 }); H.sign(P, S, 'id2', f, 4.9, 1.7, .9, .66, .03); } across(P, 19.2, 12.6, HT, C.red, { v: 1 });
  const y3 = HT + HIGH, y4 = y3 + HIGH; ends(P, -3.4, 11.9, y3, C.blue, { f: 'RLT' }); ends(P, -.8, 12.3, y3, C.cream, { f: 'RLT', v: 1 }); ends(P, 1.75, 11.8, y3, C.coral, { f: 'RLT' }); { const f = across(P, -17.4, 12.8, y3, C.red, { v: 3 }); H.sign(P, S, 'wet', f, 4.6, .8, .8, .8, .03); }
  across(P, -10.2, 12.6, y4, C.teal, { v: 2, f: 'FRLTD' }); across(P, 7.2, 12.9, y3, C.org, { v: 0 });
  // a container on its end: the market's mark, seen from down the road
  { const f = P.frame(0, 0, 11.4); upright(P, f, 5.05, 0, 2.6, C.red, { back: 1 }); H.sign(P, S, 'si', f, 5.05, 8.9, 2.25, 2.4, .07); H.sign(P, S, 'jang', f, 5.05, 6.35, 2.25, 2.4, .07); H.sign(P, S, 'b3', f, 5.05, 3.4, 1.9, 2.38, .07); H.sign(P, S, 'n1', f, 5.05, .9, .9, 1.25, .07);
    const a = [5.05, 12.35, 10.6]; for (const b of [[-25, 6.4, 11.8], [-14.6, 8.4, 11.6], [-6, 10.6, 11.4]]) bulbs(P, a, b, .9, 20); for (const b of [[19.4, 6.2, 11.8], [31.6, 6, 11.8]]) bulbs(P, a, b, .8, 16); }
  // the mouth: three containers side by side, their doors thrown open against the stalls, a line of light round it
  { const f = P.frame(0, 0, TIN), KS = P.own(steel(P.mob)), was = KS.at; KS.at = f; const c = C.red, w = 3.66; for (const s of [-1, 1]) bar(KS, s > 0 ? w : -w - .2, s > 0 ? w + .2 : -w, 0, HT, -.3, .06, c, 'FRL'); bar(KS, -w - .2, w + .2, HT - .2, HT, -.3, .07, c, 'FD'); bar(KS, -w, w, 0, .05, -.3, .06, mul(c, .6), 'FT'); KS.at = was;
    P.on(f, () => { for (const s of [-1, 1]) B.box(s > 0 ? w - .1 : -w, s > 0 ? w : -w + .1, .1, HT - .22, .02, .09, GLOW, C.bulb, 'FRL'); B.box(-w, w, HT - .32, HT - .22, .02, .09, GLOW, C.bulb, 'FD'); }, [B]);
    // a door leaf at the left, standing out towards the rider
    const leaf = (x, u, yaw, m) => { const g = H.frame(x, 0, P.z(u), yaw); const k = KS.at; KS.at = g; face(KS, [0, .06, 0], [1.2, .06, 0], [1.2, HT - .1, 0], [0, HT - .1, 0], 'DOOR', mul(C.red, .95), m ? .06 : .5, m ? .5 : .94); face(KS, [1.2, .06, -.06], [0, .06, -.06], [0, HT - .1, -.06], [1.2, HT - .1, -.06], 'DOOR', mul(C.red, .8), .06, .5); bar(KS, 0, 1.2, HT - .1, HT - .08, -.06, 0, C.red, 'T'); KS.at = k; P.on(g, () => { for (const q of [.32, .86]) { D.rod([q, .1, .05], [q, HT - .12, .05], .02, W.PLAIN, HC.zinc, 5); for (const y of [.4, 1.1, 2, 2.8]) D.box(q - .05, q + .05, y - .04, y + .04, .01, .08, W.PLAIN, HC.zinc, 'FRL'); } }, [D]); };
    leaf(-5.02, 11.35, .3, 1); }
  balloon(P, -8.4, 20, 34, [-9.6, HT + HIGH * 3, 14]);
  // what stands before it: a lorry with coffee, planters, pots, tables under parasols
  truck(P, P.frame(0, -21, 9.9), 0, C.sun, 'b8', { awn: [C.sun, C.cream], ay: 2.75, wall: C.cream }); truck(P, P.frame(0, 25, 10), 0, C.mint, 'b7', { awn: [C.teal, C.cream], ay: 2.75, wall: C.cream });
  for (const [x, c, t] of [[-4.6, C.coal, 0], [-16.4, C.teal, 1], [7.4, C.sun, 1], [18.6, C.coal, 1], [-27, C.red, 1], [31, C.teal, 1]]) planter(P, x, 10.4, .13, c, { tall: t, r: .4 }); for (const [x, c] of [[-8.4, C.red], [-12.6, C.sun], [12.4, C.teal]]) { parasol(P, x, 9.95, .13, c, C.cream, 1.2); table(P, x, 9.95, .13, C.cream, 3, x); }
  H.tree(P, -33, 11, 1, 0, .13, { sc: .8, sy: .9 }); H.tree(P, 37.5, 11, 1, 1, .13, { sc: .8, sy: .9 }); H.tree(P, -46, 12, 1, 2, .13, { sc: .9 }); H.tree(P, 46, 12, 1, 2, .13, { sc: .9 });
}
// inside: folded walls, hoops of light, planks; a slit of day where the two lengths meet
function tunnel(P) {
  const { K, H: B, D } = P, KS = P.own(steel(P.mob)), mid = (TIN + OUT) / 2, X = 3.64, T = HT - .12, p = LONG / 44, dim = u => { const a = u - TIN, b = OUT - u, s = Math.abs(u - mid); return .3 + .62 * Math.exp(-a / 3) + .55 * Math.exp(-b / 5) + .3 * Math.exp(-s / 1.6); };
  const skin = u => u < mid ? C.red : C.teal;
  for (const [a, b] of [[TIN, mid - .3], [mid + .3, OUT]]) {
    const n = Math.round((b - a) / p); for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, q = (b - a) / n, e = [[u, u + q * .27, 0, 0], [u + q * .27, u + q * .5, 0, 1], [u + q * .5, u + q * .77, 1, 1], [u + q * .77, u + q, 1, 0]], k = dim(u);
      for (const [v, w, d0, d1] of e) { const h = d0 === d1 ? (d0 ? .72 : 1) : d0 < d1 ? .5 : .84, c0 = mul(skin(u), k * h * .8), c1 = mul(skin(u), k * h), z0 = P.z(v), z1 = P.z(w), t = .055, o = (i * .13) % .8; for (const s of [-1, 1]) { const x0 = s * (X + d0 * t), x1 = s * (X + d1 * t), A = [x0, 0, z0], E = [x1, 0, z1], F = [x1, T, z1], N = [x0, T, z0]; s > 0 ? face(KS, E, A, N, F, 'IN', [c0, c0, c1, c1], o, o + .1) : face(KS, A, E, F, N, 'IN', [c0, c0, c1, c1], o, o + .1); }
        face(KS, [-X, T + d1 * .03, z1], [X, T + d1 * .03, z1], [X, T + d0 * .03, z0], [-X, T + d0 * .03, z0], 'IN', mul(skin(u), k * h * .6), 0, 1, o, o + .1); } }
    P.floor(a, b, -X, X, .02, G.PLANK, mul(C.wood, .62), 2); }
  // where the two meet: open to the sky, a hand's breadth of light on walls and floor
  P.floor(mid - .3, mid + .3, -X, X, .03, G.GRAIN, C.steel); for (const s of [-1, 1]) P.wall(mid - .3, mid + .3, s * (X + .5), 0, HT, -s, W.PLAIN, C.sun);
  for (const v of [TIN + .35, mid - .3, mid + .3, OUT - .16]) { const c = mul(skin(v), Math.min(1, dim(v)) * .9), z = P.z(v); for (const s of [-1, 1]) bar(KS, s > 0 ? X - .1 : -X - .1, s > 0 ? X + .1 : -X + .1, 0, T, z - .08, z + .08, c, 'FBRL'); bar(KS, -X, X, T - .12, T + .02, z - .08, z + .08, c, 'FBD'); }
  // lines of light along its four edges, from red to cream, and a hoop at its way in and its way out (one every few steps was a flicker at a rider's pace)
  const hoop = [hex('#ff5a36'), hex('#ff7a3a'), hex('#ff9d45'), hex('#ffc062'), hex('#ffe2a4')]; [15, 17.4, 19.8, 22.2, 27, 29.4, 31.8, 34.2].forEach((u, i) => { const c = hoop[Math.min(4, i >> 1)], e = .022; for (const s of [-1, 1]) for (const y of [.1, T - .06]) neon(P, s > 0 ? X - .05 : -X, s > 0 ? X : -X + .05, y, y + .045, u - 1.2, u + 1.2, mul(c, .8), 'RLDT'); if (i && i < 7) return; for (const s of [-1, 1]) neon(P, s > 0 ? X - .05 : -X, s > 0 ? X : -X + .05, .1, T - .02, u - e, u + e, c, 'FRL'); neon(P, -X, X, T - .06, T - .015, u - e, u + e, c, 'FD'); });
  // crates and sacks pushed to its sides, words on its walls
  for (const [s, u] of [[-1, 18.4], [1, 20.9], [1, 28.4], [-1, 31]]) H.sign(P, S, u < 20 ? 'n1' : u < 25 ? 'up' : u < 30 ? 'n2' : 'wet', P.frame(s, s * (X - .01), u), 0, 1, .8, 1.1, .02, [.6, .55, .5]);
  H.mark(P, S, 'up', 0, 16.6, 1.7, 2.6, .035, [.9, .8, .66]); H.mark(P, S, 'up', 0, 30.6, 1.7, 2.6, .035, [1, .92, .8]);
  // its far end, seen from outside only by who looks back: a frame, cloths over it
  { const z = P.z(OUT); for (const s of [-1, 1]) bar(KS, s > 0 ? 3.6 : -3.86, s > 0 ? 3.86 : -3.6, 0, HT, z, z + .2, C.teal, 'BRL'); } cloths(P, OUT - .5, T - .1, -3.4, 3.4, [C.red, C.cream, C.sun, C.teal, C.coral, C.cream, C.blue, C.sun]);
  patch(P, 0, mid, 7, 2.6, hex('#ffe9c0'), .05);
}

/* ================= 41-86: the court, round to the right, the ramp ================= */
const MAST = [6, 60.8];   // the pole all its strings hang from (x, u), inside the bend
// the ground of the market between two u, and the painted way over it
function ground(P, a, b, xl = -26, xr = 26) {
  P.floor(a, b, xl, xr, .0, G.SLAB, C.floor);
}
function way(P, a, b, c = C.way) { const hw = 3.35; P.floor(a, b, -hw, hw, .02, G.ASPH, c); for (const s of [-1, 1]) P.floor(a, b, s > 0 ? hw : -hw - .16, s > 0 ? hw + .16 : -hw, .026, G.GRAIN, C.cream); }
function court(P) {
  const { H: B, D } = P; ground(P, 36.6, 86); way(P, OUT, 73.9);
  for (const u of [47, 54, 61, 68]) H.mark(P, S, 'up', 0, u, 1.7, 2.6, .034, [1, .95, .85]);
  H.rigid(P, 20, 55, () => {
    // the west side: two lengths of stalls, two storeys and a bit over them
    const x = -4.95, w1 = DN * .35, w2 = DN * .75; { const f = row(P, -1, x, 38.2 + w1, 0, C.org, { open: [-4.9, 4.6, Y0, Y1], v: 1, f: 'FLT' }); stall(P, f, -4.9, 4.6, 'b5', { flap: C.org, wall: hex('#e8c08a'), steam: 1, stools: [-3.6, -2.2, 1, 2.4], hood: .4 }); }
    row(P, -1, x - 2.7, 50.6 + w2, 0, C.red, { f: 'FT' }); truck(P, P.frame(-1, x + .15, 53 + w2), 0, C.mint, 'b4', { awn: [C.red, C.cream], ay: 2.5, ad: 1.1, wall: hex('#f0d9a8'), steam: 1, stools: [-1.2, .2] });
    row(P, -1, x - .5, 39.6 + w1, HIGH, C.cream, { v: 2, f: 'FRT' }); { const f = row(P, -1, x - 2.4, 52 + w2, HIGH, C.sun, { v: 1, f: 'FRTD' }); H.sign(P, S, 'id1', f, -4.8, 1.6, .9, .66, .03); H.sign(P, S, 'n3', f, 4.2, .6, .95, 1.3, .03); } row(P, -1, x - .2, 36.4 + w1, HIGH * 2, C.coral, { v: 3, f: 'FRTD' }); row(P, -1, x - 2.9, 48.8 + w2, HIGH * 2, C.blue, { v: 0, f: 'FRT' });
    // the north side, what one rides out of the dark towards: the great bowl over a row of stalls, and which way it goes on
    { const f = across(P, -5.3, N1, 0, C.navy, { open: [-3.6, 5.2, Y0, Y1], v: 1, f: 'FT' }); stall(P, f, -3.6, 5.2, 'b3', { awn: [C.sun, C.cream], wall: hex('#f0cf96'), steam: 1, menu: 'm1', ay: 2.6, ad: 1.2, stools: [-2.8, -1.6, -.4] }); }
    { const f = across(P, 7.1, N1, 0, C.coral, { open: [-5, 1.8, Y0, Y1], f: 'FT' }); stall(P, f, -5, 1.8, 'b6', { awn: [C.red, C.cream], ay: 2.6, ad: .95 }); }
    across(P, -5.3, N1 - .02, HIGH, C.cream, { v: 0, f: 'FLT' }); across(P, -5.3, N1 - .02, HIGH * 2, C.cream, { v: 3, f: 'FRLT' }); { const f = P.frame(0, .8, N1 - .02, HIGH); H.sign(P, S, 'mural', f, 0, .1, 8.5, 4.98, .075); }
    { const f = across(P, 7.1, N1 + .3, HIGH, C.teal, { v: 2, f: 'FRT' }); H.sign(P, S, 'go', f, -.4, .3, 4, 2.05, .04); } across(P, 5.4, N1 - .3, HIGH * 3, C.red, { v: 1, f: 'FRLTD' }); across(P, 9.4, N1 + .1, HIGH * 2, C.sun, { v: 0, f: 'FRT' });
    // those who cook
    for (const [x, v, a, k] of [[-6.2, 41 + w1, .5, 4], [-6.2, 45.6 + w1, .56, 3], [-5.9, 52.6 + w2, .47, 4]]) STAND.push([x, 0, v, a * Math.PI, k]); for (const [x, k, a] of [[-1.2, 3, 0], [2.4, 4, .2], [9, 3, 0], [11, 4, -.1]]) STAND.push([x, 0, N1 + 1.2, a, k]);
    // the corner itself: tables under parasols, green, a bin
    for (const [a, v, c, n] of [[-2.7, 61.5, C.red, 4], [-3.1, 57.1, C.teal, 3], [1.7, 62.6, C.sun, 3], [.9, 58.6, C.coral, 3]]) { parasol(P, a, v + DN, 0, c, C.cream, 1.25, 2.3); table(P, a, v + DN, 0, C.cream, n, a); } for (const [a, u, c] of [[-4.2, 63.6 + DN, C.teal], [-4.3, 48.4, C.sun], [-3.9, 38, C.coal]]) planter(P, a, u, 0, c, { tall: 1, r: .42 });
    bulbs(P, [-4.8, 6.9, 37.4], [-1, 7.6, N1 - .2], .8, 16); for (const s of [...SEAT, ...STAND]) { const q = H.spot(P, 20, s[0], s[2], 61); s[0] = q[0]; s[2] = q[1]; s[3] -= q[2]; }
  });
  // the pole in the middle of the bend: bands of red and white, a round sign, strings and sails from its head to the stacks
  { const [x, u] = MAST, z = P.z(u), y = 8.6; for (let i = 0; i < 12; i++) B.rod([x, i * y / 12, z], [x, (i + 1) * y / 12, z], .13, W.PLAIN, i % 2 ? C.cream : C.red, 9); B.rod([x, y, z], [x, y + .3, z], .2, GLOW, C.bulb, 10, .05); B.rod([x, 0, z], [x, .5, z], .62, W.PLAIN, C.teal, 14); D.disc(x, .5, z, .62, W.WOOD, C.wood, 14); H.sign(P, S, 'turn', P.frame(0, x - .2, u - .3), 0, 2.4, 1.5, 1.5, .05); P.box(B, x - .2, u - .27, .77, .02, 2.38, 3.92, W.PLAIN, HC.black, 'FBRLTD');
    const at = (a, v, y1, near) => { const q = H.spot(P, 20, a, v, near); return [q[0], y1, q[1]]; }, top = [x, y - .1, u]; for (const [q, g] of [[at(-4.7, 40, 7.4, 40), 13], [at(-4.6, 55, 7.6, 53), 14], [at(-1, N1, 7.7, 62), 14], [at(9, N1, 7.6, 70), 14]]) bulbs(P, top, q, .7, g);
    // the sails: three cloths round the pole, no lower than a second storey
    const s1 = at(-4.6, 41, 6.9, 41), s2 = at(-4.4, 52.5, 6.9, 52), s3 = at(2, N1 - .3, 7, 64), s4 = at(12.5, N1 - .3, 7, 72); sail(P, [[x - .3, 7.9, u - 6], s1, s2, [x - .3, 8.2, u - .6]], C.org, C.cream, .7); sail(P, [[x - .3, 8.2, u + .6], s3, s4, [x - .6, 7.9, u + 9]], C.teal, mul(C.teal, 1.3), .7, 8);
    patch(P, .6, 45.6, 6.4, 7.6, hex('#f7a24c'), .04); patch(P, .4, 68.6, 6.6, 7.4, hex('#5cc4b4'), .04); }
  // low things inside the bend: a cart with juice, planters, slates
  for (const [x, u, c] of [[4.5, 42.4, C.sun], [4.6, 50.6, C.coal], [4.6, 68, C.red]]) planter(P, x, u, 0, c, { tall: 1, r: .4 }); H.sign(P, S, 'm2', P.frame(0, 4.35, 40.2), 0, .1, .8, 1.1, .05); P.box(B, 4.35, 40.2, .43, .03, .05, 1.23, W.WOOD, C.wood, 'FBRLT'); { parasol(P, 4.9, 46, 0, C.coral, C.cream, 1.2, 2.3); table(P, 5, 46, 0, C.cream, 3, 1); }
  ramp(P); right1(P); seated(P); steam(P);
}
// the ramp: plate of steel with ribs across, yellow at its sides, its cheeks closed
function ramp(P) {
  const { H: B, D } = P, [a, b] = RAMP, KS = P.own(steel(P.mob)), y = u => UP * (u - a) / (b - a), w = 3.75, n = 6; for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; for (const [x0, x1, c] of [[-w, -3.2, C.sun], [-3.2, 3.2, hex('#7d8488')], [3.2, w, C.sun]]) face(KS, [x0, y(p) + .012, P.z(p)], [x1, y(p) + .012, P.z(p)], [x1, y(q) + .012, P.z(q)], [x0, y(q) + .012, P.z(q)], 'IN', c, 0, 1, 0, 1); }
  for (let u = a + .5; u < b - .1; u += .5) { const z = P.z(u); D.box(-3.15, 3.15, y(u), y(u) + .035, z - .025, z + .025, W.PLAIN, hex('#666d71'), 'FT'); }
  for (const s of [-1, 1]) { P.wall(a, b, s * w, 0, u => y(u) + .14, -s, W.PLAIN, C.sun, B, 2); P.wall(a, b, s * (w + .12), 0, u => y(u) + .14, s, W.SEAM, C.steel, B, 2); P.floor(a, b, s > 0 ? w : -w - .12, s > 0 ? w + .12 : -w, u => y(u) + .14, G.GRAIN, C.dark, 2); }
  H.mark(P, S, 'up', 0, 77.6, 1.9, 3, u => y(u) + .05, [1, .86, .4]); H.mark(P, S, 'up', 0, 82.4, 1.9, 3, u => y(u) + .05, [1, .86, .4]); warnEdge(P, a - .5, .05, -3.7, 3.7);
}
// to the right of the ramp: a row of stalls, a second storey set back over them, a third
function right1(P) {
  const x = 4.95; { const f = row(P, 1, x, 76.2, 0, C.blue, { L: SHORT, open: [-2.4, 2.4, Y0, Y1], doors: 'R', f: 'FRT' }); stall(P, f, -2.4, 2.4, 'b7', { awn: [C.teal, C.cream], ay: 2.6, ad: 1.05, wall: hex('#f2d8a0') }); }
  row(P, 1, x + 1.5, 79.4, HIGH, C.sun, { doors: 'R', f: 'FRT', v: 1 }); row(P, 1, x + 3.4, 79, 0, C.teal, { doors: 'R', f: 'RT' }); row(P, 1, x + 3.2, 80.4, HIGH * 2, C.red, { doors: 'R', f: 'FRTD', v: 2 }); row(P, 1, x + 5.6, 78.6, HIGH, C.cream, { doors: 'R', f: 'RT' }); row(P, 1, x + 8.6, 78, 0, C.olive, { doors: 'R', f: 'RT' }); row(P, 1, x + 8.3, 79.2, HIGH, C.org, { doors: 'R', f: 'RT' });
  for (let i = 0; i < 2; i++) planter(P, x + .5, 74.6 + i * 2.6, HIGH, some(P.r, [C.teal, C.coal, C.red]), { h: .4, r: .3 }); blade(P, 1, 4.9, 75, 2.75, 'b7');
}

/* ================= 86-122: the roofs, the leap over the queue ================= */
function roofs(P) {
  const { H: B, D, K } = P, KS = P.own(steel(P.mob)); P.floor(86, 122, -24, 34, .0, G.SLAB, C.floor);
  // three containers side by side to ride on, each in its colour; and three on the other side of the lane, their doors to the rider
  const lid = (a, b, cols) => cols.forEach((c, i) => { const x0 = -3.72 + i * 2.48, x1 = x0 + 2.46, n = 5; for (let k = 0; k < n; k++) { const p = a + (b - a) * k / n, q = a + (b - a) * (k + 1) / n; face(KS, [x0, UP, P.z(p)], [x1, UP, P.z(p)], [x1, UP, P.z(q)], [x0, UP, P.z(q)], 'IN', c, i * .3, i * .3 + .35, k / n, (k + 1) / n); } for (let u = a + .28; u < b - .2; u += .555) D.box(x0 + .1, x1 - .1, UP, UP + .022, P.z(u) - .1, P.z(u) + .1, W.PLAIN, mul(c, .93), 'FT'); for (const e of [x0, x1 - .1]) bar(KS, e, e + .1, UP - .02, UP + .03, P.z(b), P.z(a), mul(c, .7), 'TF'); });
  lid(86, GAP[0], [C.teal, C.coral, C.sun]); lid(GAP[1], 122.2, [C.coral, C.cream, C.teal]);
  for (const [i, c] of [[0, C.coral], [1, C.cream], [2, C.teal]]) ends(P, -2.48 + i * 2.48, GAP[1], 0, c, { f: 'R', h: UP }); P.wall(86, GAP[0], -3.74, 0, UP, 1, W.SEAM, C.teal); P.wall(86, GAP[0], 3.74, 0, UP, -1, W.SEAM, C.sun);
  warnEdge(P, GAP[0] - .72, UP + .03, -3.7, 3.7, .7); warnEdge(P, GAP[1], UP + .03, -3.7, 3.7, .5); H.mark(P, S, 'up', 0, 90.4, 1.9, 3, UP + .03, [1, .96, .86]); H.mark(P, S, 'up', 0, 95, 1.9, 3, UP + .03, [1, .96, .86]);
  // the left side: stalls below, a cafe at the height of the roofs, more over it
  const xl = -4.75; row(P, -1, xl, L1(19.6), 0, C.olive, { f: 'FT' }); row(P, -1, xl - .35, L1(31), 0, C.cream, { f: 'FT' }); { const f = row(P, -1, xl - .1, L1(19.4), HIGH, C.coral, { open: [-3.6, 4.8, .16, 2.3], v: 1, f: 'FRT' }); cafe(P, f, -3.6, 4.8, 0, {}); } { const f = row(P, -1, xl + .1, L1(31.8), HIGH, C.blue, { v: 0, f: 'FRT' }); H.sign(P, S, 'n4', f, 4.3, .5, 1, 1.4, .03); H.sign(P, S, 'id2', f, -4.6, 1.6, .9, .66, .03); }
  row(P, -1, xl - .4, L1(25), HIGH * 2, C.sun, { v: 2, f: 'FRLTD' }); { const f = row(P, -1, xl + .1, GAP[0] + .3, 0, C.red, { L: LONG - .6, open: [-4.6, 4.6, Y0, Y1], f: 'FT' }); stall(P, f, -4.6, 4.6, 'b1', { awn: [C.red, C.cream], ay: 2.6, ad: 1.5, steam: 1, wall: hex('#f3cf90'), stools: [] }); }
  { const f = row(P, -1, xl - .3, GAP[0] + .6, HIGH, C.cream, { v: 1, f: 'FRLT' }); H.sign(P, S, 'line', f, 2.8, .6, 3.2, 1.02, .04); } row(P, -1, xl - .1, GAP[1] + 1, 0, C.navy, { f: 'FT' }); { const f = row(P, -1, xl, GAP[1] + 1.2, HIGH, C.teal, { v: 3, f: 'FRLT' }); H.sign(P, S, 'wet', f, 4.6, .8, .8, .8, .03); } row(P, -1, xl - .5, GAP[1] - 1.4, HIGH * 2, C.red, { v: 0, f: 'FRLTD' });
  // the right side: a row one storey high with tables on its roof, higher stacks behind it
  const xr = 4.2; row(P, 1, xr, 85.4, 0, C.rose, { f: 'FT' }); rail(P, [[xr + .1, 86], [xr + .1, 97.6]], HIGH, .95, C.dark); for (const [u, c] of [[87.6, C.red], [91.4, C.sun], [95.2, C.teal]]) { parasol(P, xr + 1.35, u, HIGH, c, C.cream, 1.15, 2.2); table(P, xr + 1.35, u, HIGH, C.cream, 3, u); }
  row(P, 1, xr + 3, 84.4, 0, C.coal, { f: 'RT', doors: 'R' }); row(P, 1, xr + 3.1, 85.2, HIGH, C.navy, { f: 'FRTL', doors: 'R', v: 1 }); row(P, 1, xr + 3.5, 87.6, HIGH * 2, C.coral, { f: 'FRTLD', v: 2 }); row(P, 1, xr + 6.6, 84, HIGH, C.mint, { f: 'RTL' }); row(P, 1, xr + 9, 86, HIGH * 2, C.cream, { f: 'FRLT' });
  // the lane one leaps over: painted, noodles at its far side, the queue; at its end a stack closes it
  P.floor(GAP[0] + .3, GAP[1] - .2, -4.8, 26, .015, G.ASPH, hex('#7e776c')); for (let i = 0; i < 9; i++) P.floor(103.6, 104.2, -3 + i * 1.1, -2.4 + i * 1.1, .03, G.GRAIN, C.sun); { const f = across(P, 4.5, GAP[1] + .1, 0, C.sun, { open: [-5, 2.6, Y0, Y1], f: 'FRT', v: 1 }); stall(P, f, -5, 2.6, 'b3', { awn: [C.sun, C.cream], ay: 2.6, ad: 1.3, steam: 1, menu: 'm1', stools: [-4, -2.8, -.6, .6] }); } across(P, 4.9, GAP[1] + .4, HIGH, C.olive, { f: 'FRLT', v: 2 }); across(P, 17, GAP[1] + .6, 0, C.teal, { f: 'FT' }); across(P, 14.6, GAP[1], HIGH * 2, C.blue, { f: 'FRLTD', v: 0 });
  row(P, 1, 25, 98.4, 0, C.coral, { f: 'FT' }); row(P, 1, 25.3, 97.6, HIGH, C.cream, { f: 'FT', v: 1 }); row(P, 1, 24.8, 99.4, HIGH * 2, C.red, { f: 'FTRL', v: 2 }); for (const [x, u, c] of [[9.6, 101.6, C.coral], [14.2, 102.6, C.teal], [18.8, 101.4, C.sun]]) { parasol(P, x, u, 0, c, C.cream, 1.3); table(P, x, u, 0, C.cream, 3, x); }
  { const s = P.frame(0, 3.9, 108.6); P.on(s, () => { D.rod([0, 0, 0], [0, 2.2, 0], .03, W.PLAIN, HC.zinc, 5); }, [D]); H.sign(P, S, 'line', s, 0, 1.6, 1.5, .48, .04); }
  for (const x of [-2.4, 2.6]) pool(P, P.frame(0, x, 104.4), 0, 0, 3.6, 3.4);
  // the queue, right across under the leap: they stand and look up
  [-3.6, -2.75, -1.9, -1.2, -.2, .6, 1.5, 2.3, 3.2, 3.9, 5, 6.1].forEach((x, i) => STAND.push([x, 0, 103.8 + (i * 7 % 5) * .16, -Math.PI / 2 + [.1, .9, -.25, .3, 1.3, -.1, .5, -.6, .2, 1.1, 0, .3][i], [0, 1, 2, 1, 0, 2, 1, 0, 1, 2, 0, 1][i]])); STAND.push([-6.3, 0, 101.4, Math.PI / 2, 3], [2, 0, 111.4, 0, 3], [5.2, 0, 111.4, .2, 3]);
  // the right side of the second roofs: the cafe's floor begins
  row(P, 1, 4.95, GAP[1] + 2.6, 0, C.cream, { L: SHORT, f: 'T' }); { const f = row(P, 1, 5, 116.2, HIGH, C.red, { L: SHORT, f: 'FRT', open: [-2.3, 2.3, .16, 2.3] }); cafe(P, f, -2.3, 2.3, 0, { wall: hex('#f0c890') }); } row(P, 1, 5.3, 112.4, HIGH * 2, C.teal, { f: 'FRLTD', v: 1 });
  // over it all: strings and two sails
  sail(P, [[-4.8, 8.1, 87], [4.9, 7.5, 88], [5.2, 7.6, 95.6], [-4.8, 8, 96.6]], C.red, C.cream, .6, 8); sail(P, [[-4.8, 7.9, 111.6], [5.3, 8.2, 112.4], [5.3, 8.1, 119.6], [-4.8, 7.8, 120.6]], C.sun, mul(C.sun, 1.16), .7, 8); patch(P, -.4, 91.6, 6.4, 7, hex('#f08a6c'), UP + .05); patch(P, .3, 116, 6.4, 6.6, hex('#f7c35a'), UP + .05);
  for (const [a, b] of [[[-4.6, 7.4, 99], [5.2, 7.2, 98]], [[-4.6, 7.6, 104], [14, 7.9, 109]], [[-4.6, 7.4, 110], [5.2, 7.6, 112]], [[-4.6, 5, 99.4], [-4.6, 5.1, 110]]]) bulbs(P, a, b, .7, 14); blade(P, -1, -4.6, 97.6, HIGH + .5, 'b2'); blade(P, -1, -4.5, 111.4, 2.9, 'b1'); seated(P); steam(P);
}

/* ================= 122-190: the deck round to the left, off its edge, the last gate ================= */
function deck(P) {
  const { K, H: B, D } = P; P.floor(122, len - 11, -26, 26, .0, G.SLAB, C.floor); P.floor(122.2, EDGE, -4.35, 4.6, UP, G.PLANK, C.deck); P.wall(122, EDGE, -4.35, UP - .3, UP, 1, W.WOOD, C.wood);
  for (const s of [-1, 1]) P.floor(122.4, EDGE - .8, s > 0 ? 3.3 : -3.46, s > 0 ? 3.46 : -3.3, UP + .014, G.GRAIN, C.cream); for (const u of [126, 133, 140, 147]) H.mark(P, S, 'up', 0, u, 1.6, 2.5, UP + .02, [1, .93, .78]);
  rail(P, [...span(122.6, EDGE - .4, 13).map(u => [-4.1, u])], UP, 1, C.dark);
  H.rigid(P, 100, 139, () => {
    // boards of the outer corner, a hair lower; the stacks that close it, from the deck up
    for (const [x0, x1, u0, u1] of [[-3, 5, B2 - 34, E2 + .1], [-10.8, -3, EAST - 3.4, E2 + .1], [-21.2, -10.8, EAST + .4, E2 + .1]]) for (let x = x0; x < x1; x += 2.6) P.floor(u0, u1, x, Math.min(x1, x + 2.6), UP - .02, G.PLANK, mul(C.deck, .93));
    const x = 5; { const f = row(P, 1, x, 122.4 + DE, UP, C.cream, { open: [-4.4, 4.6, .16, 2.3], v: 1, f: 'FT' }); cafe(P, f, -4.4, 4.6, 0, {}); } row(P, 1, x + .3, 134.8 + DE, UP, C.org, { f: 'FT' }); { const f = row(P, 1, x + .2, 125 + DE, UP + HIGH, C.blue, { v: 2, f: 'FRT' }); H.sign(P, S, 'n2', f, 4, .55, 1, 1.4, .03); } row(P, 1, x - .1, 131 + DE, UP + HIGH * 2, C.coral, { v: 0, f: 'FRTD' });
    { const f = across(P, -7.3, E2, UP, C.teal, { open: [-3.4, 5.2, Y0, Y1], f: 'FT', v: 0 }); stall(P, f, -3.4, 5.2, 'b8', { flap: C.teal, wall: hex('#f2cf94'), steam: 1, menu: 'm3', stools: [-2.6, -1.4, 1.2, 2.4] }); } { const f = across(P, -19.7, E2, UP, C.navy, { open: [-4, 4.6, .16, 2.3], f: 'FT', v: 3 }); cafe(P, f, -4, 4.6, 0, { wall: hex('#f0c890') }); }
    // which way it goes on, written over the whole width
    { const f = across(P, -6.6, E2 - .1, UP + HIGH, C.red, { f: 'FRLTD', v: 1 }), s = S(), M = P.own(s.mat, { cast: false }), [a, b, c, d] = s.uv.go; P.on(f, () => M.quad([-4.4, .3, .05], [-.4, .3, .05], [-.4, 2.35, .05], [-4.4, 2.35, .05], 0, WHITE, [c, d, a, d, a, b, c, b]), [M]); H.sign(P, S, 'b2', f, 3.4, .2, 1.76, 2.2, .06); }
    across(P, -18.9, E2 + .3, UP + HIGH, C.sun, { f: 'FRLT', v: 2 }); across(P, -11.6, E2 + .2, UP + HIGH * 2, C.cream, { f: 'FRLTD', v: 0 }); across(P, -4.6, E2 + .4, UP + HIGH * 3, C.teal, { f: 'FRLTD', v: 3 });
    for (const [a, v, c, n] of [[2.8, 139.6, C.sun, 4], [3.2, 133.6, C.red, 3], [-1.8, 140.6, C.teal, 3], [-.6, 136, C.coral, 3]]) { parasol(P, a, v + DE, UP, c, C.cream, 1.25, 2.3); table(P, a, v + DE, UP, C.cream, n, a); } for (const [a, v, c] of [[4.3, 142, C.teal], [4.4, 129.6, C.sun], [-6.6, 142, C.coal]]) planter(P, a, v + DE, UP, c, { tall: 1, r: .4 });
    STAND.push([-6.4, UP, E2 + 1.2, 0, 3], [-3.6, UP, E2 + 1.2, .1, 4], [-8.6, UP, E2 + 1.2, -.1, 4]); for (const s of [...SEAT, ...STAND]) { const q = H.spot(P, 100, s[0], s[2], 139); s[0] = q[0]; s[2] = q[1]; s[3] -= q[2]; }
  });
  const UM = 138.8, at = (a, v, y, near) => { const q = H.spot(P, 100, a, v, near); return [q[0], y, q[1]]; }, top = [-5.2, UP + 6.6, UM]; B.rod([-5.2, 0, P.z(UM)], [-5.2, UP + 6.7, P.z(UM)], .12, W.PLAIN, C.cream, 9); B.rod([-5.2, UP + 6.7, P.z(UM)], [-5.2, UP + 7, P.z(UM)], .2, GLOW, C.bulb, 10, .05);
  for (const q of [at(4.8, 124 + DE, UP + 5.1, 127), at(4.8, 134 + DE, UP + 7.4, 135), at(2, E2 - .2, UP + 7.4, 139), at(-9, E2 - .2, UP + 7.3, 146), [4.9, 7.6, 160]]) bulbs(P, top, q, .8, 14); sail(P, [[-5, UP + 6.1, UM - 1], at(4.6, 132 + DE, UP + 5.4, 133), at(4.4, E2 - .3, UP + 5.4, 138), [-5, UP + 6.1, UM + 1]], C.org, C.cream, .5); sail(P, [[-5, UP + 6.2, UM + 1.4], at(-3, E2 - .3, UP + 5.4, 143), at(-13, E2 - .3, UP + 5.3, 150), [-4.9, UP + 5.6, UM + 12]], C.red, C.cream, .6, 8); patch(P, 1.2, 131, 6, 7, hex('#f7b45c'), UP + .03); patch(P, .4, 143.5, 6.2, 7.4, hex('#ee8a70'), UP + .03);
  // what one looks down on over the rail: parasols in a row, the near end of the stacks along the last street
  for (const [u, c, d] of [[125, C.red, C.cream], [129, C.sun, C.cream], [139.6, C.teal, C.cream], [143.6, C.coral, C.cream], [147.6, C.blue, C.cream]]) parasol(P, -5.9, u, 0, c, d, 1.3, 2.4);
  last(P); seated(P); steam(P);
}
function last(P) {
  const { K, H: B, D } = P; way(P, EDGE + .3, len - 9); warnEdge(P, EDGE - .72, UP + .02, -4.3, 4.6, .7); P.box(B, .1, EDGE - .06, 4.48, .06, 0, UP, W.WOOD, C.wood, 'B'); for (const u of [161, 166.4]) H.mark(P, S, 'up', 0, u, 1.7, 2.6, .034, [1, .95, .85]);
  // right: stalls below, two storeys over them. Left the same, lower
  const xr = 5; H.rigid(P, 166, 155, () => { { const f = row(P, 1, xr, L2(-19.9), 0, C.sun, { open: [-2, 5, Y0, Y1], f: 'FT', v: 1 }); stall(P, f, -2, 5, 'b4', { awn: [C.teal, C.cream], ay: 2.6, ad: 1.3, steam: 1, wall: hex('#f0d4a0'), stools: [-1, .4, 2.6] }); } { const f = row(P, 1, xr, L2(-32.3), 0, C.red, { L: SHORT, open: [-2.2, 1.6, Y0, Y1], f: 'FLT' }); stall(P, f, -2.2, 1.6, 'b6', { flap: C.red }); }
  row(P, 1, xr + .3, L2(-20.3), HIGH, C.blue, { f: 'FRLT', v: 2 }); row(P, 1, xr - .1, L2(-25), HIGH * 2, C.coral, { f: 'FRLTD', v: 0 }); row(P, 1, xr + .1, L2(-32.7), HIGH, C.cream, { f: 'FLT', L: SHORT }); });
  const xl = -5; { const f = row(P, -1, xl, 159, 0, C.teal, { doors: 'L', open: [-3.2, 5, Y0, Y1], f: 'FLT', v: 1 }); stall(P, f, -3.2, 5, 'b5', { flap: C.teal, steam: 1, stools: [-2, -.6, 2, 3.2] }); } row(P, -1, xl - .3, 159.6, HIGH, C.cream, { doors: 'L', f: 'FLRT', v: 0 }); row(P, -1, xl - 2.8, 157, HIGH, C.red, { doors: 'L', f: 'FLT' }); row(P, -1, xl - 3, 156, 0, C.olive, { doors: 'L', f: 'LT' }); row(P, -1, xl - 3.6, 160, HIGH * 2, C.sun, { doors: 'L', f: 'FLT', v: 2 }); row(P, -1, xl - 6, 154, 0, C.coral, { doors: 'L', f: 'LT' }); row(P, -1, xl - 6.2, 155, HIGH, C.navy, { doors: 'L', f: 'LT' });
  { const f = row(P, -1, xl, 168.2, 0, C.org, { L: SHORT, f: 'FRT' }); H.sign(P, S, 'wet', f, -1.6, 1.1, .8, .8, .03); } row(P, -1, xl, 168.4, HIGH, C.blue, { L: SHORT, f: 'FRT', v: 2 }); blade(P, 1, 4.9, 157.2, 2.9, 'b4'); blade(P, -1, -4.8, 161, 2.9, 'b5');
  // the last gate: one laid across on two stacks, and what it says
  for (const s of [-1, 1]) { ends(P, s * 6.2, PORT + .1, 0, s > 0 ? C.teal : C.red, { L: SHORT, f: 'RT' }); ends(P, s * 6.2, PORT, HIGH, s > 0 ? C.sun : C.cream, { L: SHORT, f: 'RT' }); P.wall(PORT, PORT + SHORT, s * 4.98, 0, HIGH * 2, s, W.SEAM, s > 0 ? C.teal : C.red); }
  { const f = across(P, -LONG / 2, PORT - .2, HIGH * 2, C.navy, { f: 'FRLTD', v: 1 }); H.sign(P, S, 'bye', f, 0, .35, 6.9, 1.85, .05); H.sign(P, S, 'next', P.frame(0, 0, PORT - .3), 0, HIGH * 2 - 1.02, 4.4, .88, .05); P.on(P.frame(0, 0, PORT - .3), () => B.box(-2.24, 2.24, HIGH * 2 - 1.06, HIGH * 2 - .1, -.06, .03, W.PLAIN, HC.black, 'FBRLD'), [B]); } bulbs(P, [-4.9, 5.1, 160], [4.9, 5.2, PORT - .4], .5, 12); bulbs(P, [4.9, 7.6, 158], [-4.9, 7.6, PORT - .4], .8, 14);
  for (const [x, u, c] of [[-4.5, 178.6, C.teal], [4.5, 178.6, C.sun]]) planter(P, x, u, .0, c, { tall: 1, r: .42 });
  // the street across, and out
  P.floor(len - 11, len + .05, -72, 62, .008, G.ASPH, C.asph, 4); for (const [a, b] of [[-72, -4.4], [4.4, 62]]) P.floor(len - 14.6, len - 11, a, b, .13, G.SLAB, C.slab); P.floor(len - 9, len - 8.6, -72, -4.4, .02, G.GRAIN, C.line);
  for (const [x, c, y, o] of [[8.4, C.coral, 0, {}], [21, C.blue, 0, { v: 1 }], [9.6, C.cream, HIGH, { v: 2 }], [-20.6, C.sun, 0, {}], [-33, C.teal, 0, { v: 1 }], [-21.4, C.red, HIGH, { v: 3 }]]) across(P, x, PORT + 3.4, y, c, { f: 'FRLT', ...o });
}

export const pieces = [[0, 41, P => { P.puffs = []; gate(P); tunnel(P); P.floor(12.4, 41, -26, -3.66, .0, G.SLAB, C.floor, 9); P.floor(12.4, 41, 3.66, 26, .0, G.SLAB, C.floor, 9); seated(P); steam(P); }], [41, 86, P => { P.puffs = []; court(P); }], [86, 122, P => { P.puffs = []; roofs(P); }], [122, 190, P => { P.puffs = []; deck(P); }]];

/* ---------- light, people, edges ---------- */
const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mood = u => { const k = .8 * st(TIN - 1, TIN + 3, u) * (1 - st(OUT - 5, OUT + .5, u)); return k > .01 ? { k, expo: 1.35, hemi: .55, env: .5, out: OUT - u, reach: 60, tint: 0xf5d9b4, lamp: { gap: 4.8, y: 2.7, x: 0, k: 6, col: 0xffc98a, far: 13 } } : null; };
export const roof = u => u > TIN && u < OUT ? HT - .16 : u > PORT - .2 && u < PORT + 2.3 ? HIGH * 2 - 1.1 : undefined;
export const rails = [{ u: 87, len: 10.6, x: 3.62, h: .8, name: '지붕 난간', kind: 'steel', rise: 1 }];
// the queue; those who eat, those who cook
const T1 = (x, u, near, yaw, o) => { const q = H.spot({ room: R }, 20, x, u, near); return { x: q[0], u: q[1], yaw: yaw - q[2], at: 's', ...o }; }, T2 = (x, u, near, yaw, o) => { const q = H.spot({ room: R }, 100, x, u, near); return { x: q[0], u: q[1], yaw: yaw - q[2], at: 's', y: UP, ...o }; };
export const folk = [
  { u: 107.4, x: 9, y: 0, lo: 5.5, hi: 14 }, { u: 100.4, x: 8, y: 0, lo: 4.6, hi: 20 },
  { u: 10.5, x: -10, y: .13, lo: -22, hi: -6 }, { u: 10.8, x: 14, y: .13, lo: 8, hi: 24 }, { u: 10.6, x: -6.6, y: .13, at: 's', yaw: Math.PI }, { u: 10.7, x: 9.2, y: .13, at: 's', yaw: Math.PI }, { u: 10.7, x: 10.4, y: .13, at: 's', yaw: Math.PI },
  // the court: behind the counters, before them, about the tables
  ...[[-1.9, 0], [-1, .3], [2.7, -.2], [3.6, .2], [10.4, 0], [11.3, .4]].map(([x, a]) => T1(x, N1 - .95, x > 6 ? 71 : 64, Math.PI + a)), ...[[-4.3, 43.2, -1.5], [-4.35, 45.8, -1.7], [-4.2, 56.2, -1.4], [-4.3, 57.1, -1.7], [-3.4, 59.4 + DN, .6], [-1.4, 58.9 + DN, 2.6], [-2, 59.9 + DN, -2]].map(([x, u, a]) => T1(x, u, u > 50 ? 57 : u, a)),
  // the deck: at the counter and behind it, at the rail of the roof opposite
  ...[[-2.4, 0], [-1.5, .4], [1.5, -.3], [3.2, .2]].map(([x, a]) => T2(x, E2 - 1.05, 137, Math.PI + a)), ...[[4.2, 126.4, 1.4], [4.25, 127.4, 1.8], [1.6, 138, .5], [.9, 138.8, 2.9]].map(([x, u, a]) => T2(x, u + DE, u > 130 ? 138 : u + DE, a)), { u: 89.6, x: 4.85, y: HIGH, at: 's', yaw: -1.4 }, { u: 93.4, x: 4.9, y: HIGH, at: 's', yaw: -1.8 }, { u: 97, x: 4.9, y: HIGH, at: 's', yaw: .4 },
  { u: 104.6, x: -5.9, y: 0, at: 's', yaw: 1.5 }, { u: 102, x: -5.9, y: 0, at: 's', yaw: 1.7 }, { u: 108.9, x: 8.4, y: 0, at: 's', yaw: 3 }, { u: 76.6, x: 6.2, at: 's', yaw: -1.5 }, { u: 159.4, x: -6.2, at: 's', yaw: 1.5 }, { u: 158, x: 6.2, at: 's', yaw: -1.5 }, { u: 161.6, x: 6.2, at: 's', yaw: -1.6 }, { u: 75, x: 4.35, at: 's', yaw: 1.5 }, { u: 160, x: -4.3, at: 's', yaw: -1.5 }, { u: 163, x: 4.25, at: 's', yaw: 1.6 }, { u: 177.6, x: 9, y: .13, lo: 6, hi: 18 }, { u: 177.4, x: -9, y: .13, lo: -20, hi: -6 }
];

/* ---------- what is in the way ---------- */
export const things = {
  stools: { dim: [.62, .34, .62], n: 3, say: '플라스틱 의자에 걸림', why: ['시장 의자에 걸림', '낮은 의자는 뛰어넘거나 옆으로 비켜 가세요.'], en: ['Tripped on market stools', 'Tripped on market stools', 'The low stools can be jumped, or go round.'], make(K, r) { for (const [x, z, n] of [[-.38, 0, 1], [.02, .1, 2], [.4, -.05, 1]]) { const c = some(r, [C.red, C.blue, C.sun]); for (let i = 0; i < n; i++) { const y = i * .1; K.rod([x, y, z], [x, y + .44, z], .19, W.PLAIN, mul(c, .9 + i * .1), 9, .14); K.disc(x, y + .445, z, .145, W.PLAIN, mul(c, 1.1), 9); } } } },
  drums: { dim: [.62, .34, .92], n: 2, say: '드럼통에 부딪힘', why: ['드럼통 충돌', '드럼통 탁자는 옆으로 돌아가세요.'], en: ['Hit the oil drums', 'Hit the oil drums', 'Go round the drums they use for tables.'], make(K, r) { for (const [x, c] of [[-.31, some(r, [C.red, C.teal])], [.32, some(r, [C.sun, C.blue])]]) { K.rod([x, 0, 0], [x, .88, 0], .29, W.PLAIN, c, 14); for (const y of [.02, .29, .57, .85]) K.rod([x, y, 0], [x, y + .04, 0], .305, W.PLAIN, mul(c, .82), 14); K.disc(x, .885, 0, .285, W.PLAIN, mul(C.steel, 1.05), 14); K.rod([x + .1, .885, .08], [x + .1, .93, .08], .035, W.PLAIN, HC.black, 6); } } },
  coolers: { dim: [.66, .36, .5], n: 2, say: '얼음 상자에 걸림', why: ['얼음 상자에 걸림', '얼음 상자는 살짝 뛰면 넘어갑니다.'], en: ['Caught on the ice boxes', 'Caught on the ice boxes', 'A small jump clears the ice boxes.'], make(K, r) { for (const [x, c] of [[-.34, some(r, [C.blue, C.red])], [.33, some(r, [C.teal, C.org])]]) { K.box(x - .3, x + .3, 0, .34, -.24, .24, W.PLAIN, c, 'FBRL'); K.box(x - .32, x + .32, .34, .46, -.26, .26, W.PLAIN, C.white, 'FBRLTD'); K.box(x - .12, x + .12, .46, .49, -.04, .04, W.PLAIN, mul(C.white, .8), 'FBRLT'); K.box(x - .3, x + .3, .14, .19, .24, .25, W.PLAIN, C.white, 'F'); } } }
};
export function rows(r, lap) {
  const out = [], q = () => r() < .5 ? 1 : -1, any = a => a[Math.floor(r() * a.length)], still = ['stools', 'drums', 'coolers', 'crates', 'board'];
  // one thing at a time, where it is seen in time (js/roomsight.js: not round the corners, not behind a crest), the clear way shown by its cups; the first time through a little less
  { const s = lap ? q() : 1; out.push([15, 'cups', 0, { n: 3 }], [28.6, any(['crates', 'drums']), s * 2.35], [28, 'cups', -s * 1.1, { n: 5 }]); if (lap) { if (r() < .5) out.push([19.6, any(still), -s * 2.35]); out.push([50.4, any(['stools', 'coolers', 'table']), -2.4]); } }
  out.push([57, 'cups', 1.5, { n: 6, gap: 2.8 }], [80, 'cups', 0, { n: 4, gap: 2.6 }], [104.4, 'cups', 0, { n: 6, gap: 2.2, hop: 1 }]);
  out.push([127.2, any(['stools', 'drums', 'coolers']), 2.4], [131, 'cups', -1.4, { n: 7, gap: 2.8 }], [160.4, 'cups', 0, { n: 5, gap: 2.3, hop: 1 }]);
  // the way out stands between two things, wide apart
  out.push([180.4, any(['crates', 'drums']), -2.75], [180.4, any(['board', 'stools', 'coolers']), 2.75], [178, 'cups', 0, { n: 4 }]);
  return out;
}
export const en = { '컨테이너 시장': 'Container Market', '지붕 난간': 'Roof rail', '떡볶이': 'Tteokbokki', '커피': 'Coffee', '국수': 'Noodles', '만두': 'Dumplings', '어묵': 'Fish cakes', '호떡': 'Sweet pancakes', '주스': 'Juice', '붕어빵': 'Fish-shaped buns', '줄 서는 곳': 'Queue here', '또 오세요!': 'Come again!' };
