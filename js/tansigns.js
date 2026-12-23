// 킥라니 — what is written and painted along the 탄천 (zone 2): direction boards, distance posts, the lifebuoy boxes, the barrier's sign, the
// water gauge on the piers, the waves painted under the bridges. All of it lies on one sheet, and what carries it (posts, boxes, boards) is
// built in plain colours of the same material (Kit), so a whole stretch of such things is one draw. Public place names only.
import * as THREE from 'three';
import * as TX from './tex.js';
import * as SS from './streamside.js';

export const S = 1024;   // the sheet, in its own units (a finer canvas where the screen is big)
// places to be shown the way to: [name, where along the trail (m), a turn off it (m more, and to which side)]
const PLACES = [['백현', 280], ['수내', 1025], ['율동공원', 1401, 2100, 1], ['서현', 1450], ['이매', 2610], ['운중천', 3065, 0, -1], ['판교', 3065, 900, -1], ['야탑', 4240], ['여수천', 4818, 0, 1], ['성남', 4950]];
export const DIRS = Array.from({ length: 16 }, (_, i) => 300 * (i + 1)), POSTS = Array.from({ length: 10 }, (_, i) => 500 * (i + 1));
const far = m => m < 950 ? Math.round(m / 50) * 50 + ' m' : (m / 1000).toFixed(1) + ' km';
export function ways(d) {   // what the board at d says: three lines, [arrow, name, how far]
  const l = PLACES.filter(p => p[1] - d > 60).map(p => [p[2] !== undefined && p[1] - d < 700 ? p[3] > 0 ? '↗' : '↖' : '↑', p[0], far(p[1] - d + (p[2] || 0)), p[1] - d]);
  const o = []; for (const q of l) if (!o.length || q[3] - o.at(-1)[3] > 120 || q[0] !== '백현') o.push(q); return o.slice(0, 3).map(q => q.slice(0, 3));
}
// where each thing lies on the sheet: [x, y, w, h]
export const CELL = { white: [2, 2, 12, 12], gauge: [820, 0, 64, 512], stop: [16, 700, 300, 100], ring: [330, 700, 90, 120], wave: [0, 840, 1024, 184] };
DIRS.forEach((d, i) => { CELL['dir' + d] = [16 + (i % 4) * 200, Math.floor(i / 4) * 128, 196, 124]; });
POSTS.forEach((d, i) => { CELL['km' + d] = [16 + i * 72, 516, 68, 176]; });
const NAMES = ['물놀이장', '파크골프장', '황톳길', '발 씻는 곳', '농구장', '스케이트광장', '징검다리', '꽃밭']; NAMES.forEach((n, i) => { CELL[n] = [890, i * 62, 130, 58]; });
['1', '2', '3', '4'].forEach((n, i) => { CELL['hole' + n] = [440 + i * 50, 700, 46, 40]; });
CELL.slow = [650, 700, 120, 120]; CELL.pave = [760, 516, 120, 120];

let MAT = null;
export function material(mob) {
  if (MAT) return MAT;
  const k = mob ? 1 : 2, KF = '"Black Han Sans","Noto Sans KR",sans-serif', NF = '"Noto Sans KR",sans-serif';
  const map = TX.canvasTex(S * k, S * k, g => {
    g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); const r = TX.rng(77), at = (n, f) => { const [x, y, w, h] = CELL[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
    const word = (t, x, y, s, c, al = 'left', f = KF, max) => { g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.font = `400 ${s}px ${f}`; while (max && g.measureText(t).width > max && s > 6) { s--; g.font = `400 ${s}px ${f}`; } g.fillText(t, x, y); };
    const arrow = (x, y, a, c) => { g.save(); g.translate(x, y); g.rotate({ '↑': 0, '↗': .8, '↖': -.8 }[a]); g.fillStyle = c; g.beginPath(); g.moveTo(0, -12); g.lineTo(9, -1); g.lineTo(3, -1); g.lineTo(3, 11); g.lineTo(-3, 11); g.lineTo(-3, -1); g.lineTo(-9, -1); g.closePath(); g.fill(); g.restore(); };
    DIRS.forEach((d, i) => at('dir' + d, (w, h) => { const c = i % 2 ? '#1d5b3c' : '#5a3b25'; g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = '#efe9da'; g.lineWidth = 2.5; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#efe9da'; g.fillRect(5.5, 5.5, w - 11, 24); word('탄천', 12, 18, 18, c); word((d / 1000).toFixed(1) + ' km', w - 12, 18, 14, c, 'right', KF);
      ways(d).forEach(([a, n, m], j) => { const y = 47 + j * 28; arrow(20, y, a, '#fff'); word(n, 38, y + 1, 22, '#fff', 'left', KF, 78); word(m, w - 11, y + 1, 18, '#f3dfae', 'right', KF); }); }));
    POSTS.forEach(d => at('km' + d, (w, h) => { g.fillStyle = '#24506f'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9efe9'; g.fillRect(0, 0, w, 44); word('탄천', w / 2, 24, 24, '#24506f', 'center'); word((d / 1000).toFixed(1), w / 2, 82, 38, '#fff', 'center', KF, 60); word('km', w / 2, 112, 20, '#fff', 'center');
      g.strokeStyle = '#8fd0e6'; g.lineWidth = 4; for (let j = 0; j < 3; j++) { g.beginPath(); for (let x = -4; x <= w + 4; x += 4) g.lineTo(x, 138 + j * 13 + Math.sin(x * .19 + j) * 4); g.stroke(); } }));
    at('gauge', (w, h) => {   // half a metre a step, five metres up from the bed; the last of them red
      g.fillStyle = '#f2f2ec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { const y = h - (i + 1) * h / 50, c = i >= 40 ? '#c8321f' : i >= 30 ? '#d98a12' : '#1c3f7a'; g.fillStyle = c; if (i % 2 === 0) g.fillRect(0, y, i % 10 === 0 ? 30 : 18, h / 50); if (i % 10 === 0 && i) word(String(i / 10), 47, y + h / 100, 30, c, 'center'); } g.fillStyle = 'rgba(70,60,40,.35)'; g.fillRect(0, h * .84, w, h * .16); });
    at('stop', (w, h) => { g.fillStyle = '#f5f3ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c62a22'; g.fillRect(0, 0, w, 62); word('하천 출입통제', w / 2, 33, 42, '#fff', 'center', KF, w - 16); word('비가 많이 올 때는 들어갈 수 없습니다', w / 2, 82, 19, '#333', 'center', NF, w - 14); });
    at('ring', (w, h) => { g.fillStyle = '#d8481c'; g.fillRect(0, 0, w, h); word('인명구조함', w / 2, 14, 18, '#fff', 'center', KF, w - 8); g.lineWidth = 15; g.strokeStyle = '#fff'; g.beginPath(); g.arc(w / 2, 70, 27, 0, 7); g.stroke(); g.strokeStyle = '#e0601f'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2, 70, 27, i * 1.5708 + .3, i * 1.5708 + .95); g.stroke(); } });
    at('wave', (w, h) => {   // painted under the bridges: hills, water, birds; no words
      const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#f0d9a8'); G.addColorStop(.55, '#e8b48a'); G.addColorStop(1, '#d98a72'); g.fillStyle = G; g.fillRect(0, 0, w, h); g.fillStyle = '#f7efd2'; g.beginPath(); g.arc(w * .3, 62, 34, 0, 7); g.fill();
      const hill = (y0, a, n, p, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) { const t = x / w * TAU; g.lineTo(x, y0 + Math.sin(t * n + p) * a + Math.sin(t * (n * 2 + 1) + p * 3) * a * .4); } g.lineTo(w, h); g.fill(); }, TAU = Math.PI * 2;
      hill(78, 18, 2, .4, '#8fa58a'); hill(98, 13, 3, 2.2, '#4f7f78'); for (const [y, a, n, p, c] of [[112, 9, 4, .3, '#2f6d8c'], [128, 9, 5, 1.8, '#5aa7bd'], [143, 8, 4, 3.6, '#e9f1ea'], [152, 9, 6, .9, '#2a86a6'], [169, 7, 5, 2.7, '#1d4f73']]) hill(y, a, n, p, c);
      g.strokeStyle = '#fbf7ea'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = 480 + i * 52 + r() * 20, y = 24 + r() * 44, q = 8 + r() * 6; g.beginPath(); g.moveTo(x - q, y - 4); g.quadraticCurveTo(x - q * .4, y - 7, x, y); g.quadraticCurveTo(x + q * .4, y - 7, x + q, y - 4); g.stroke(); }
      g.globalAlpha = .13; for (let i = 0; i < 500; i++) { g.fillStyle = r() < .5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 1 + r() * 14, 1 + r() * 2); } g.globalAlpha = 1; });
    NAMES.forEach((n, i) => at(n, (w, h) => { const c = ['#1f6fa5', '#2d6a35', '#8a4a22', '#2f6f7d', '#8d2f26', '#3b4a8a', '#4d5358', '#8a3a68'][i]; g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); word(n, w / 2, h / 2 + 2, 30, '#fff', 'center', KF, w - 18); }));
    ['1', '2', '3', '4'].forEach((n, i) => at('hole' + n, (w, h) => { g.fillStyle = ['#c62a22', '#e0b01c', '#1f5fae', '#d9682a'][i]; g.fillRect(0, 0, w, h); word(n, w / 2, h / 2 + 2, 32, '#fff', 'center'); }));
    at('pave', (w, h) => { for (let y = 0; y < 6; y++) for (let x = -1; x < 4; x++) { const v = 190 + r() * 46; g.fillStyle = `rgb(${v},${v * .97},${v * .92})`; g.fillRect(x * 40 + (y % 2) * 20 + 1, y * 20 + 1, 38, 18); } });
  });
  return MAT = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .66, side: THREE.DoubleSide });
}
// solid things in plain colours, and faces that show a piece of the sheet
export class Kit extends SS.Solid {
  constructor() { super(); this.f = []; }
  // a..d: bottom left, bottom right, top right, top left as it is read; part: only this share of the cell, [u0, v0, u1, v1]
  face(a, b, c, d, n, cell, k = [1, 1, 1], part = [0, 0, 1, 1]) { this.f.push([this.p.length / 3, cell, part]); this.quad(a, b, c, d, n, k); }
  // a board that faces along the way, toward the rider (+z) or on (-z), its middle at x, y, z
  board(x, y, z, w, h, cell, f = 1, k) { this.face([x - f * w / 2, y - h / 2, z], [x + f * w / 2, y - h / 2, z], [x + f * w / 2, y + h / 2, z], [x - f * w / 2, y + h / 2, z], [0, 0, f], cell, k); }
  mesh(mat, cast) {
    const m = super.mesh(mat, cast), n = this.p.length / 3, uv = new Float32Array(n * 2), W = CELL.white; for (let i = 0; i < n; i++) { uv[i * 2] = (W[0] + 6) / S; uv[i * 2 + 1] = 1 - (W[1] + 6) / S; }
    for (const [o, c, [a, b, e, f]] of this.f) { const [x, y, w, h] = CELL[c], q = [[a, b], [e, b], [e, f], [a, f]]; for (let i = 0; i < 4; i++) { uv[(o + i) * 2] = (x + 1 + q[i][0] * (w - 2)) / S; uv[(o + i) * 2 + 1] = 1 - (y + h - 1 - q[i][1] * (h - 2)) / S; } }
    m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return m;
  }
}
