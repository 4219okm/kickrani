/* What the green rooms and the building site share (js/rooms/park.js, grove.js, site.js): ground that rises and falls beside the way, trunks with a bark
   of their own, crowns put together from the scanned bunches of leaves (js/trees.js), water, spray, light that falls in shafts, things that float
   in the air. Everything is built into the plot of a piece (js/rooms.js Plot): one draw for each material. Every picture here is painted in code. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import * as TX from '../tex.js';
import * as CITY from '../city.js';
import * as GFX from '../gfx.js';
import { SCAN, leafMat } from '../trees.js';
import { waterMat } from '../plaza.js';
const { G, GT, hex, mul } = KIT;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), TAU = Math.PI * 2;
export const blend = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// smooth noise in the plane, 0..1
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b); };
const MATS = {}, once = (k, f) => MATS[k] || (MATS[k] = f());

/* ---------- light that is laid on once: a vertex colour over 1 is light from a lamp near by, that much of the picture's own colour shines after dark ---------- */
export const LIT = { value: 0 };
export function baked(m, key) { const pre = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { pre && pre.call(m, s, r); s.uniforms.uLit = LIT; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit; vec3 bakeL;').replace('#include <color_fragment>', 'bakeL = diffuseColor.rgb * max( vColor.rgb - 1., vec3( 0. ) ) * uLit; diffuseColor.rgb *= min( vColor.rgb, vec3( 1. ) );').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += bakeL;'); }; m.customProgramCacheKey = () => 'baked' + key; return m; }
// lamps: [{ x, y, u, c: colour, k: how strong, r: how far }]. Gives lit(x, y, u, n: its normal or null) -> light, or null where none falls
export function lamps(list) { const B = new Map(); for (const l of list) for (let i = Math.floor((l.u - l.r) / 6); i <= Math.floor((l.u + l.r) / 6); i++) B.has(i) ? B.get(i).push(l) : B.set(i, [l]);
  return (x, y, u, n) => { const b = B.get(Math.floor(u / 6)); if (!b) return null; let o = null; for (const l of b) { const dx = l.x - x, dy = l.y - y, du = l.u - u, d = Math.sqrt(dx * dx + dy * dy + du * du); if (d >= l.r) continue; const f = l.k * (1 - d / l.r) ** 2 / (1 + d * d * .12) * (n ? .18 + .82 * Math.max(0, (n[0] * dx + n[1] * dy - n[2] * du) / (d + .05)) : .8); o = o || [0, 0, 0]; o[0] += l.c[0] * f; o[1] += l.c[1] * f; o[2] += l.c[2] * f; } return o; }; }
// a tone with the lamps' light on it
const glow = (P, t, x, y, z, n) => { const l = P.lit && P.lit(x, y, P.dc - z, n); return l && l[0] + l[1] + l[2] > .03 ? [1 + l[0] * t[0], 1 + l[1] * t[1], 1 + l[2] * t[2]] : t; };
export const shine = glow;
export function dusk(P) { P.tick(() => { LIT.value = Math.min(1, CITY.C.poolMat.opacity / .2); }); }

/* ---------- the ground: a net of points over the land, its corners shared, so that hills are round ---------- */
// us, xs: the lines of the net along and across the way (xs: numbers, or functions of u); o.y(x, u); o.col(x, u, y); o.lay(x, u): which layer lies in a
// cell (null: none, a hole); o.t: metres a picture covers (own materials)
export function land(P, K, us, xs, o) {
  const X = xs.map(x => typeof x === 'function' ? x : () => x), V = new Map(), e = .35, S = K === P.K ? K.shift : 0;
  const at = (i, j, L) => { const key = L * 1e6 + i * 1000 + j; let k = V.get(key); if (k !== undefined) return k; const u = us[j], x = X[i](u), y = o.y(x, u), nx = (o.y(x - e, u) - o.y(x + e, u)) / (2 * e), nu = (o.y(x, u - e) - o.y(x, u + e)) / (2 * e), l = Math.hypot(nx, 1, nu), t = o.t || GT[L], z = P.z(u);
    k = K.p.length / 3; K.vert(x, y, z, nx / l, 1 / l, -nu / l, glow(P, o.col(x, u, y), x, y, z, [nx / l, 1 / l, -nu / l]), x / t, (z - S) / t, L); V.set(key, k); return k; };
  for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const m = (us[j] + us[j + 1]) / 2, a = X[i](m), b = X[i + 1](m); if (b - a < .02) continue; const L = o.lay((a + b) / 2, m); if (L === null || L === undefined) continue; const p = at(i, j, L), q = at(i + 1, j, L), r = at(i + 1, j + 1, L), s = at(i, j + 1, L); K.i.push(p, q, r, p, r, s); }
}
export const steps = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

/* ---------- bark: four kinds side by side on one sheet, each wraps round its trunk and repeats up it ---------- */
const KIND = { pine: 0, oak: 1, birch: 2, cedar: 3, stone: 3, board: 4 }, CELLS = P => P.lit ? 5 : 4;
export const bark = (stone = 0) => once('bark' + stone, () => {
  const N = 256, H = 512, t = TX.canvasTex(N * (stone ? 5 : 4), H, g => {
    const r = TX.rng(77), cell = (i, f) => { g.save(); g.beginPath(); g.rect(i * N, 0, N, H); g.clip(); g.translate(i * N, 0); f(); g.restore(); }, wrap = (x, y, w, h, f) => { for (const a of [-N, 0, N]) for (const b of [-H, 0, H]) if (x + a > -w && x + a < N + w && y + b > -h && y + b < H + h) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
    cell(0, () => {   // red pine: plates like a tortoise's shell, dark cracks between them
      g.fillStyle = '#2f1c14'; g.fillRect(0, 0, N, H); for (let k = 0; k < 420; k++) { const x = r() * N, y = r() * H, w = 9 + r() * 15, h = 18 + r() * 34, hu = 13 + r() * 10, l = 25 + r() * 22, a = (r() - .5) * .3, n = 7, o = Array.from({ length: n }, () => .74 + r() * .36); wrap(x, y, w * 1.3, h * 1.3, () => { g.rotate(a); const P = q => { g.beginPath(); for (let i = 0; i < n; i++) { const b = i / n * TAU; g.lineTo(Math.cos(b) * w * o[i] * q, Math.sin(b) * h * o[i] * q); } g.closePath(); }; g.fillStyle = 'rgba(30,15,10,.85)'; P(1.12); g.fill(); g.fillStyle = `hsl(${hu},${30 + (l - 25)}%,${l}%)`; P(1); g.fill(); g.fillStyle = `hsla(${hu + 4},38%,${l + 11}%,.5)`; g.translate(-w * .14, -h * .1); P(.62); g.fill(); }); } });
    cell(1, () => {   // oak: deep furrows running up, grey
      g.fillStyle = '#27221d'; g.fillRect(0, 0, N, H); for (let k = 0; k < 300; k++) { const x = r() * N, y = r() * H, h = 46 + r() * 110, w = 3 + r() * 7, l = 24 + r() * 24, b = (r() - .5) * 18; wrap(x, y, 30, h, () => { g.strokeStyle = `hsl(${28 + r() * 14},${8 + r() * 8}%,${l}%)`; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -h / 2); g.quadraticCurveTo(b, 0, b * .3, h / 2); g.stroke(); g.strokeStyle = `hsla(36,10%,${l + 14}%,.6)`; g.lineWidth = w * .3; g.stroke(); }); } });
    cell(2, () => {   // birch: white paper with dark lids
      g.fillStyle = '#dcd8ce'; g.fillRect(0, 0, N, H); for (let k = 0; k < 90; k++) { const x = r() * N, y = r() * H, w = 30 + r() * 90, h = 4 + r() * 26; wrap(x, y, w, h, () => { g.fillStyle = r() < .5 ? 'rgba(255,252,244,.35)' : 'rgba(150,128,110,.16)'; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.fill(); }); }
      for (let k = 0; k < 150; k++) { const x = r() * N, y = r() * H, w = 5 + r() * r() * 46, h = 1.2 + r() * 2.6; wrap(x, y, w, h, () => { g.fillStyle = `rgba(48,40,36,${.35 + r() * .5})`; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.fill(); }); }
      for (let k = 0; k < 7; k++) { const x = r() * N, y = r() * H, w = 16 + r() * 26, h = 12 + r() * 20; wrap(x, y, w, h * 2, () => { g.fillStyle = '#231e1b'; g.beginPath(); g.moveTo(-w, h * .6); g.quadraticCurveTo(-w * .2, h * .2, 0, -h); g.quadraticCurveTo(w * .2, h * .2, w, h * .6); g.quadraticCurveTo(0, h * .1, -w, h * .6); g.fill(); }); } });
    if (stone) cell(4, () => {   // and sawn boards, their grain up the sheet
      g.fillStyle = '#7a6148'; g.fillRect(0, 0, N, H); for (let k = 0; k < 420; k++) { const x = r() * N, y = r() * H, h = 60 + r() * 240, b = (r() - .5) * 7; wrap(x, y, 12, h, () => { g.strokeStyle = r() < .5 ? `rgba(46,28,14,${.12 + r() * .4})` : `rgba(196,150,100,${.1 + r() * .3})`; g.lineWidth = .8 + r() * 2.4; g.beginPath(); g.moveTo(0, -h / 2); g.quadraticCurveTo(b, 0, 0, h / 2); g.stroke(); }); } for (let k = 0; k < 9; k++) { const x = r() * N, y = r() * H; wrap(x, y, 20, 30, () => { for (let i = 4; i > 0; i--) { g.fillStyle = i % 2 ? '#3a2413' : '#6a4526'; g.beginPath(); g.ellipse(0, 0, i * 1.9, i * 3.4, 0, 0, 7); g.fill(); } }); } });
    if (stone) cell(3, () => {   // (in a room that lights its own stems: weathered stone in place of the cedar)
      g.fillStyle = '#a39d8f'; g.fillRect(0, 0, N, H); for (let k = 0; k < 160; k++) { const x = r() * N, y = r() * H, w = 10 + r() * 46, h = 8 + r() * 34; wrap(x, y, w, h, () => { g.rotate(r()); g.fillStyle = r() < .5 ? 'rgba(210,204,190,.22)' : 'rgba(70,68,62,.2)'; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.fill(); }); }
      for (let k = 0; k < 1500; k++) { const x = r() * N, y = r() * H, w = .6 + r() * 1.8; wrap(x, y, w, w, () => { g.fillStyle = r() < .5 ? 'rgba(236,230,216,.5)' : 'rgba(44,42,40,.5)'; g.fillRect(-w / 2, -w / 2, w, w); }); } for (let k = 0; k < 26; k++) { const x = r() * N, y = r() * H, w = 6 + r() * 22; wrap(x, y, w, w, () => { g.fillStyle = r() < .6 ? 'rgba(112,128,66,.42)' : 'rgba(206,200,160,.4)'; g.beginPath(); g.ellipse(0, 0, w, w * (.5 + r() * .4), r() * 3, 0, 7); g.fill(); }); } });
    else cell(3, () => { g.fillStyle = '#4a2f22'; g.fillRect(0, 0, N, H); for (let k = 0; k < 520; k++) { const x = r() * N, y = r() * H, h = 40 + r() * 150, b = (r() - .5) * 14; wrap(x, y, 20, h, () => { g.strokeStyle = `hsla(${14 + r() * 12},${26 + r() * 14}%,${18 + r() * 30}%,.75)`; g.lineWidth = 1 + r() * 3.4; g.beginPath(); g.moveTo(0, -h / 2); g.quadraticCurveTo(b, 0, 0, h / 2); g.stroke(); }); } });
  }, { repeat: 1 });
  t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .95, metalness: 0, envMapIntensity: .5 });
});
const barkLit = () => once('barkLit', () => baked(bark(1), 'bark'));
// a flat face in the same mesh (of a room that lights its own things): wood (grain along a-b) or stone, corners a b c d against the clock
export function slab(P, a, b, c, d, kind = 'stone', col = [1, 1, 1]) {
  const K = P.own(barkLit()), k = K.p.length / 3, U = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], V = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], l = Math.hypot(...n) || 1, N = n.map(v => v / l), u0 = KIND[kind] / 5 + .004, L = Math.hypot(...U), W = Math.min(1, Math.hypot(...V) / 1.4), o = kind === 'stone' ? 0 : (Math.abs(a[0] * 7.3 + a[2] * 3.1) % 1) * (1 - W), v0 = (a[0] * 3.7 + a[2] * 1.9) % 1;
  for (const [p, i, j] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [d, 0, 1]]) K.vert(...p, ...N, glow(P, col, ...p, N), u0 + .192 * (o + W * j), v0 + i * L / 2.4, 0); K.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
// a stem through the points pts ([x, y, z] in the piece's own frame), rs: how thick it is at each; col: its tone, darker at the foot
export function trunk(P, pts, rs, kind = 'oak', n = 8, col = [1, 1, 1]) {
  const K = P.own(P.lit ? barkLit() : bark()), k0 = K.p.length / 3, u0 = KIND[kind] / CELLS(P) + .004, du = 1 / CELLS(P) - .008; let run = 0; const T = Math.max(1.2, rs[0] * 6.28 * 2);
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = Math.hypot(...d), w = d.map(v => v / q), s = Math.abs(w[1]) > .8 ? [1, 0, 0] : [0, 1, 0], c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = v => { const m = Math.hypot(...v); return v.map(x => x / m); }, U = l(c(w, s)), V = c(w, U); if (i) run += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
    const tone = mul(col, i ? 1 : .55); for (let j = 0; j <= n; j++) { const t = j / n * TAU, C = Math.cos(t), S = Math.sin(t), N = [0, 1, 2].map(m => U[m] * C + V[m] * S); K.vert(p[0] + N[0] * rs[i], p[1] + N[1] * rs[i], p[2] + N[2] * rs[i], ...N, glow(P, tone, p[0], p[1], p[2], N), u0 + du * j / n, run / T, 0); } });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const a = k0 + i * (n + 1) + j; K.i.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
}

/* ---------- crowns of scanned leaves: bunches laid out by hand, one mesh a piece ---------- */
export const leafy = (k, c, o = {}) => once('leaf' + k, () => { const L = CITY.C.leaves[0]; if (!SCAN.data) return KIT.M.leaf; const m = leafMat(L.map, L.alphaMap, L.normalMap, new THREE.Color(c), CITY.C.wind); Object.assign(m, o); return o.lit ? baked(m, 'leaf') : m; });
// the town's own trees in another colour (blossom, red maple): the number to give a tree marker. paint: [how it is laid on, colour]...
export const wearing = (k, paint, tint, f = 1.05) => once('wear' + k, () => { const L = CITY.C.leaves[0]; if (!SCAN.data) return { i: 2 }; const im = L.map.image, n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(im, 0, 0, n, n); for (const [op, col] of paint) { g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, 0, n, n); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = L.clone(); m.map = t; m.color.set(tint).multiplyScalar(f); m.onBeforeCompile = L.onBeforeCompile; m.customProgramCacheKey = L.customProgramCacheKey; m.userData = { depth: L.userData.depth }; return { i: CITY.C.leaves.push(m) - 1 }; }).i;
export const PINK = () => wearing('pink', [['color', '#c98d9d'], ['color-dodge', '#c2b4b8'], ['screen', '#8a7276']], 0xffeef2), MAPLE = () => wearing('maple', [['color', '#8f3226'], ['color-dodge', '#54362c']], 0xe08468, .95), FRESH = () => wearing('fresh', [['color', '#8cb43a'], ['color-dodge', '#4a4a30']], 0xf4ffd0, 1.1);
export class Crown {
  constructor(P) { this.P = P && P.lit ? P : null; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  // a bunch: its middle, half axes a (across) and b (up along the bunch), which picture, normal, tone
  card(c, a, b, k, n, t) { const o = this.p.length / 3, D = SCAN.data, cols = D ? D.cols : 4, rows = D ? D.rows : 2; if (!D) k = 1; const du = 1 / cols, dv = 1 / rows, u0 = (k % cols) * du, v1 = 1 - Math.floor(k / cols) * dv, e = du * .03;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(c[0] + a[0] * i + b[0] * j, c[1] + a[1] * i + b[1] * j, c[2] + a[2] * i + b[2] * j); this.n.push(...n); const m = this.p.length, q0 = Array.isArray(t[0]) ? t[j < 0 ? 0 : 1] : t, q = this.P ? glow(this.P, q0, this.p[m - 3], this.p[m - 2], this.p[m - 1], null).map((v, i) => v > 1 ? 1 + (v - 1) * (this.soft || 1) : v) : q0; this.c.push(...q); this.u.push(i < 0 ? u0 + e : u0 + du - e, j < 0 ? v1 - dv + e : v1 - e); }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  mesh(mat, cast = true) { if (!this.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; if (mat.userData.depth) m.customDepthMaterial = mat.userData.depth; return m; }
}
export const crownOf = P => P.crown || (P.crown = new Crown(P));
const anyCard = r => { const D = SCAN.data; return D ? D.cards.near[Math.floor(r() * D.cards.near.length)].k : 0; };
// a round or long crown: n bunches on and in an egg about (x, y, z) with half sizes rx, ry; size: a bunch's half width; tint
export function egg(P, x, y, z, rx, ry, n, size, tint, o = {}) {
  const C = o.C || crownOf(P), r = P.r; for (let i = 0; i < n; i++) { const v = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .6, q = Math.sqrt(1 - v * v), k = .62 + r() * .4, N = [q * Math.cos(a), v, q * Math.sin(a)], c = [x + N[0] * rx * k, y + N[1] * ry * k, z + N[2] * rx * k], s = size * (.75 + r() * .5), f = r() * TAU, t = (.52 + .48 * (k - .62) / .4) * (.62 + .38 * (v * .5 + .5)) * (.9 + r() * .2), w = r() - .5;
    C.card(c, [Math.cos(f) * s, w * s * .6, Math.sin(f) * s], [Math.sin(f) * s * .35 + N[0] * s * .3, s * .9, -Math.cos(f) * s * .35 + N[2] * s * .3], anyCard(r), [N[0] * .8, N[1] * .7 + .45, N[2] * .8], mul(tint, t)); }
}
// a tall narrow conifer (메타세쿼이아): a straight stem and drooping boughs that get shorter to the top
export function spire(P, x, y, u, h, rad, n, tint, o = {}) {
  const C = crownOf(P), r = P.r, z = P.z(u), low = o.low ?? 2.6; trunk(P, [[x, y - .2, z], [x, y + .5, z], [x, y + h * .45, z], [x + (r() - .5) * .2, y + h * .97, z]], [h * .021, h * .0135, h * .009, .03], 'cedar', o.sides || 7, [.86, .92, .95]);
  for (let i = 0; i < n; i++) { const t = Math.pow((i + .3 + r() * .5) / n, .86), R = rad * Math.pow(1 - t, .72) * (.82 + r() * .3) + .15, a = i * 2.39996 + r() * .5, Y = y + low + (h - low) * t, c = Math.cos(a), s = Math.sin(a), k = .45 + r() * .2, L = R * .6, w = L * (.55 + r() * .25), sh = (.6 + .4 * t) * (.78 + r() * .3);
    C.card([x + c * R * k, Y - R * .1, z + s * R * k], [-s * w, (r() - .5) * .3, c * w], [c * L, L * (.1 - .5 * r() * (1 - t)), s * L], anyCard(r), [c * .7, .6, s * .7], [mul(tint, sh * .62), mul(tint, sh * 1.06)]); if (i % 3 === 0) C.card([x + c * R * .3, Y, z + s * R * .3], [c * w * .8, 0, s * w * .8], [0, L * .8, 0], anyCard(r), [c * .5, .7, s * .5], mul(tint, sh * .5)); }
}
// strands that hang from a point: a willow's; y1: how low they reach
export function strand(P, x, y0, z, y1, w, tint, o = {}) { const C = o.C || crownOf(P), r = P.r, n = Math.max(2, Math.round((y0 - y1) / 1.05)), f = r() * TAU, dx = (r() - .5) * .5, dz = (r() - .5) * .5, nx = o.nx ?? 0; for (let i = 0; i < n; i++) { const t = (i + .5) / n, Y = lerp(y0, y1, t), g = f + i * .5, s = (.7 + .3 * t) * (.8 + r() * .3); C.card([x + dx * t, Y, z + dz * t], [Math.cos(g) * w, 0, Math.sin(g) * w], [dx * .1, (y0 - y1) / n * .6, dz * .1], anyCard(r), [nx * .6, .7, Math.sin(g) * .3], mul(tint, s)); } }
export function willow(P, x, y, u, h, reach, tint, o = {}) {
  const r = P.r, z = P.z(u), lx = o.lean || 0, top = [x + lx * .5, y + h * .42, z + (r() - .5) * .8]; trunk(P, [[x, y - .3, z], [x + lx * .12, y + h * .16, z], [x + lx * .32, y + h * .3, z + .1], top], [.42, .33, .28, .22], 'oak', 8, [.9, .86, .8]);
  const nb = o.boughs || 11, C = crownOf(P); for (let b = 0; b < nb; b++) { const a = b / nb * TAU + r() * .5, R = reach * (.55 + r() * .5), hi = y + h * (.78 + r() * .22), c = Math.cos(a), s = Math.sin(a), pts = [top, [top[0] + c * R * .3, lerp(top[1], hi, .75), top[2] + s * R * .3], [top[0] + c * R * .65, hi, top[2] + s * R * .65], [top[0] + c * R, hi - .7, top[2] + s * R]]; trunk(P, pts, [.13, .1, .06, .02], 'oak', 4, [.9, .86, .8]);
    for (let i = 0, m = o.strands || 11; i < m; i++) { const t = .2 + .8 * (i + r()) / m, X = top[0] + c * R * t + (r() - .5) * 1.1, Z = top[2] + s * R * t + (r() - .5) * 1.1, Y0 = lerp(top[1] + 1, hi, Math.min(1, t * 1.6)) + .2, low = o.low ? o.low(X, P.dc - Z) : y + 1.2, Y1 = Math.max(low, y + .9 + r() * r() * (Y0 - y - 2)); if (Y0 - Y1 < .8) continue; strand(P, X, Y0, Z, Y1, .2 + r() * .14, tint, { nx: c }); } }
}
// a flat cushion of leaves: bunches laid like shingles on a low dome, dark underneath
function pad(P, x, y, z, rx, ry, n, size, tint) { const C = crownOf(P), r = P.r; for (let i = 0; i < n; i++) { const q = Math.sqrt((i + .5) / n), a = i * 2.39996 + r() * .5, c = Math.cos(a), s = Math.sin(a), h = Math.sqrt(1 - q * q * .8), l = size * (.8 + r() * .45), t = (.45 + .62 * h) * (.85 + r() * .3), dn = q * .5; C.card([x + c * rx * q, y + ry * h * (.8 + r() * .4), z + s * rx * q], [-s * l, (r() - .5) * .2 * l, c * l], [c * l * (1 - dn * .3), l * (.42 - dn), s * l * (1 - dn * .3)], anyCard(r), [c * .5 * q, .95, s * .5 * q], mul(tint, t)); }
  for (let i = 0; i < 3; i++) { const a = r() * TAU, l = rx * .8; C.card([x + Math.cos(a) * rx * .2, y - ry * .1, z + Math.sin(a) * rx * .2], [Math.cos(a) * l, 0, Math.sin(a) * l], [-Math.sin(a) * l, .06, Math.cos(a) * l], anyCard(r), [0, .3, 0], mul(tint, .3)); } }
// red pine: a bending stem, orange above, flat cushions of needles high up (the cafe street's sheet of plants)
export function pine(P, x, y, u, h, o = {}) {
  const r = P.r, z = P.z(u), b = o.bend ?? 1, a = r() * TAU, bx = Math.cos(a) * b, bz = Math.sin(a) * b * .6, pt = t => [x + (o.lean || 0) * t * t + bx * Math.sin(t * 2.6) * .5 * t, y + h * t, z + bz * Math.sin(t * 3 + 1) * .4 * t], R = o.r || h * .021, tint = o.tint || [.62, .82, .6]; const T = [0, .06, .3, .55, .78, 1].map(pt); T[0][1] -= .3;
  trunk(P, T, [R * 1.45, R * 1.1, R * .92, R * .74, R * .5, R * .14], 'pine', o.sides || 7, P.lit ? [.8, .86, .9] : [1.1, 1, .95]);
  const nb = o.pads || 5; for (let i = 0; i < nb; i++) { const t = .66 + .36 * i / (nb - 1 || 1), c = pt(Math.min(1, t)), g = a + i * 2.4 + r(), d = (1.05 - t) * h * .28 * (o.wide || 1) * (.6 + r() * .6), px = c[0] + Math.cos(g) * d, pz = c[2] + Math.sin(g) * d, s = h * .11 * (o.wide || 1) * (.75 + r() * .5); if (i < nb - 1) trunk(P, [[c[0], c[1] - .3, c[2]], [px, c[1] + .2, pz]], [R * .4, .03], 'pine', 4); pad(P, px, c[1] + .1, pz, s * 1.35, s * .5, o.cards || 15, s * .62, tint); }
}
// one of the town's own trees (js/city.js draws them all together): a marker. o: s size, type, bg low crown, lm which leaves, hard: its stem can be hit
export function tree(P, x, u, y = 0, o = {}) { const t = CITY.tree(x, o.s || 1, o.type, o.bg !== 0, false); if (o.lm != null) t.userData.tree.lm = o.lm; if (o.sy) t.userData.tree.sy *= o.sy; t.position.y = y - .1; P.extra.push([t, u]); if (o.hard) P.hard(x, u, .3, .3, y, y + 4, 'tree'); return t; }

/* ---------- grass, reeds, flowers: the verge's scanned blades, only near by ---------- */
export function herbs(P, fn, far = 85) { const F = CITY.flora(); fn(F); const g = F.done(); if (!g) return; const l = new THREE.LOD(); l.addLevel(g, 0); l.addLevel(new THREE.Group(), far); P.add.push(l); }

/* ---------- water ---------- */
export const water = () => once('water', waterMat);
// it lies where wet(x, u) says so
export function pond(P, us, xs, y, wet) { const K = P.own(water(), { cast: false }); land(P, K, us, xs, { y: () => y, col: () => [1, 1, 1], lay: (x, u) => wet(x, u) ? 0 : null, t: 1 }); }
// drops thrown up or blown about: strips with streaks that run along them. tick moves the picture
export const spray = () => once('spray', () => { const t = TX.canvasTex(64, 256, (g, w, h) => { const r = TX.rng(9); g.clearRect(0, 0, w, h); for (let i = 0; i < 300; i++) { const x = w * (.5 + (r() + r() - 1) * .46), y = r() * h, l = 5 + r() * 26; g.strokeStyle = `rgba(255,255,255,${.2 + r() * .55})`; g.lineWidth = .7 + r() * 1.4; for (const o of [-h, 0, h]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x, y + o + l); g.stroke(); } } }, { repeat: 1 }); t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, color: 0xeaf4f8, transparent: true, opacity: .8, roughness: .4, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide, vertexColors: true }); });
let sprayT = 0; export function flowing(P, v = 1.7) { spray(); P.tick((u, dt) => { sprayT += dt; spray().map.offset.y = (sprayT * v / 2) % 1; }); }
// a jet from a with speed (vx, vy, vz) for t seconds, w wide at its end
export function jet(P, a, v, t, w, n = 7, g = 9.8) { const K = P.own(spray(), { cast: false, recv: false, order: 3 }), at = s => [a[0] + v[0] * s, a[1] + v[1] * s - g / 2 * s * s, a[2] + v[2] * s]; let run = 0; const hx = Math.hypot(v[0], v[2]) || 1, sx = v[2] / hx, sz = -v[0] / hx;
  for (const [ox, oz] of [[sx, sz], [v[0] / hx * .6, v[2] / hx * .6]]) { run = 0; let p = at(0), q0 = .3; for (let i = 1; i <= n; i++) { const s = t * i / n, q = at(s), l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), w0 = w * q0, q1 = lerp(.3, 1, i / n), w1 = w * q1; K.quad([p[0] - ox * w0, p[1], p[2] - oz * w0], [p[0] + ox * w0, p[1], p[2] + oz * w0], [q[0] + ox * w1, q[1], q[2] + oz * w1], [q[0] - ox * w1, q[1], q[2] - oz * w1], 0, [1, 1, 1], [0, -run / 1.6, 1, -run / 1.6, 1, -(run + l) / 1.6, 0, -(run + l) / 1.6]); run += l; p = q; q0 = q1; } } }

/* ---------- light in the air ---------- */
// a beam of light from a to b, w wide: soft at its sides and its lower end. k: how strong; c: its colour
export const beam = c => once('beam' + c, () => { const t = TX.canvasTex(64, 128, (g, w, h) => { const I = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.sin(Math.PI * (x + .5) / w) ** 1.6 * sm((y + .5) / h * 3.2) * (1 - sm((y / h - .35) / .65)), o = (y * w + x) * 4; I.data[o] = I.data[o + 1] = I.data[o + 2] = 255 * a; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); }, { repeat: 1 }); return new THREE.MeshBasicMaterial({ map: t, color: c, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); });
export function shaft(P, a, b, w, k = .2, c = 0xffe2b0) { const K = P.own(beam(c), { cast: false, recv: false, order: 4 }), s = [k, k, k]; for (const [x, z] of [[w / 2, 0], [0, w / 2]]) K.quad([b[0] - x, b[1], b[2] - z], [b[0] + x, b[1], b[2] + z], [a[0] + x * .7, a[1], a[2] + z * .7], [a[0] - x * .7, a[1], a[2] - z * .7], 0, s, [0, 1, 1, 1, 1, 0, 0, 0]); }
// a low bank of mist or dust that light catches
export const hazeM = c => once('haze' + c, () => { const t = TX.canvasTex(256, 128, (g, w, h) => { const I = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = noise(x * .03, y * .06) * .6 + noise(x * .09 + 4, y * .16) * .4, a = Math.sin(Math.PI * x / w) ** .7 * sm((y / h) * 1.15 - .1 + (n - .5) * .7) * sm((1 - y / h) * 6), o = (y * w + x) * 4; I.data[o] = I.data[o + 1] = I.data[o + 2] = 255 * a; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); }); return new THREE.MeshBasicMaterial({ map: t, color: c, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); });
export const haze = (P, x, u, y, w, h, k, c = 0xffd6a0) => { const K = P.own(hazeM(c), { cast: false, recv: false, order: 4 }), z = P.z(u); K.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], 0, [k, k, k], [0, 1, 1, 1, 1, 0, 0, 0]); };
// what floats: petals, seeds, dust, fireflies. o: n, x0, x1, y0, y1, u0, u1, col (list), size (m), fall (m/s), drift (m/s), glow, blink
export function motes(P, o) {
  const r = P.r, n = o.n, p = [], c = [], q = []; for (let i = 0; i < n; i++) { p.push(lerp(o.x0, o.x1, r()), 0, P.z(lerp(o.u0, o.u1, r()))); c.push(...o.col[Math.floor(r() * o.col.length)]); q.push(r(), r()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, P.z((o.u0 + o.u1) / 2)), Math.hypot(o.x1 - o.x0, o.u1 - o.u0, o.y1 - o.y0) / 2 + 1);
  const key = ['mote', o.glow ? 1 : 0, o.size, o.y0, o.y1, o.fall, o.drift, o.blink].join(), mat = once(key, () => {
    const map = TX.canvasTex(64, 64, (h, w) => { h.clearRect(0, 0, w, w); if (o.glow) { const d = h.createRadialGradient(32, 32, 1, 32, 32, 31); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.16, 'rgba(255,255,255,.75)'); d.addColorStop(.4, 'rgba(255,255,255,.16)'); d.addColorStop(1, 'rgba(255,255,255,0)'); h.fillStyle = d; h.fillRect(0, 0, w, w); } else { h.fillStyle = '#fff'; h.beginPath(); h.ellipse(32, 32, 24, 14, .7, 0, 7); h.fill(); } }, { repeat: 1 });
    const m = new THREE.PointsMaterial({ map, size: o.size, vertexColors: true, transparent: true, depthWrite: false, alphaTest: o.glow ? 0 : .3, blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !o.glow });
    m.onBeforeCompile = s => { s.uniforms.uWind = CITY.C.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aQ; uniform float uWind; varying float vK;').replace('#include <begin_vertex>', `#include <begin_vertex>
	{ float t = uWind * .5 + aQ.x * 40.; transformed.y = mix( ${o.y0.toFixed(2)}, ${o.y1.toFixed(2)}, fract( aQ.y - uWind * ${((o.fall || 0) / Math.max(.1, o.y1 - o.y0) * .5).toFixed(4)} ) ); transformed.x += sin( t * 1.3 ) * ${(o.drift || .5).toFixed(2)} + sin( t * 3.1 + 1. ) * ${((o.drift || .5) * .3).toFixed(2)}; transformed.z += cos( t * .9 + aQ.y * 6. ) * ${(o.drift || .5).toFixed(2)};
	vK = ${o.blink ? `pow( .5 + .5 * sin( uWind * ( 1.1 + aQ.y * 1.4 ) + aQ.x * 40. ), 3. )` : '1.'}; }`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= vK;'); };
    m.customProgramCacheKey = () => key; return m; });
  const m = new THREE.Points(g, mat); m.renderOrder = 5; P.add.push(m); return m;
}
// a surface of one's own: a picture painted in code that repeats every t metres (used through P.own). kind: which of the ground's tones (js/gfx.js uneven), or none
export const painted = (k, n, draw, o = {}, kind) => once('own' + k, () => { const { bump, ...rest } = o, m = new THREE.MeshStandardMaterial({ map: TX.canvasTex(n, n, draw, { repeat: 1 }), vertexColors: true, roughness: .92, metalness: 0, envMapIntensity: .6, ...rest }); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; if (kind !== undefined) GFX.uneven(m, kind); return m; });
// at the end of a piece: the crowns gathered so far become one mesh
export function done(P, mat, cast = true) { if (!P.crown) return; const m = P.crown.mesh(mat, cast); if (m) P.add.push(m); P.crown = null; }

// a strip that lies on the ground, its picture across the way once and along it every t metres: a worn trail, petals or needles blown to an edge. y must be the ground's own, on the same lines
export function strip(P, m, us, xs, y, t, lift = .014, tone = [1, 1, 1]) { const K = P.own(m, { cast: false, order: 1 }), n = xs.length - 1, k0 = K.p.length / 3, left = xs[n](us[0]) < xs[0](us[0]); for (const u of us) for (let i = 0; i <= n; i++) { const x = xs[i](u), e = .3, s = (y(x, u - e) - y(x, u + e)) / (2 * e), l = Math.hypot(1, s); K.vert(x, y(x, u) + lift, P.z(u), 0, 1 / l, -s / l, glow(P, tone, x, y(x, u), P.z(u), [0, 1 / l, -s / l]), i / n, (u % (t * 8)) / t + (Math.floor(u / (t * 8)) % 2) * 8, 0); }
  for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < n; i++) { const a = k0 + j * (n + 1) + i, b = a + n + 1; left ? K.i.push(a, b + 1, a + 1, a, b, b + 1) : K.i.push(a, a + 1, b + 1, a, b + 1, b); } }
export const decal = (k, w, h, draw, o = {}) => once('decal' + k, () => { const m = new THREE.MeshStandardMaterial({ map: TX.canvasTex(w, h, draw, { repeat: 1 }), vertexColors: true, roughness: .95, metalness: 0, envMapIntensity: .6, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, ...o }); m.map.wrapT = THREE.RepeatWrapping; m.map.wrapS = THREE.ClampToEdgeWrapping; return m; });
// beaten earth, ragged at both edges, two wheel lines, small stones. c: its colours, light and dark
export const trail = (k, c, dark, stones = 260) => decal('trail' + k, 512, 1024, (g, w, h) => { const r = TX.rng(41), I = g.createImageData(w, h), A = hexs(c), B = hexs(dark); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h, per = (a, b, f) => { const t = v * f; return lerp(noise(a * u + b, t), noise(a * u + b, t - f), sm((v - .8) / .2)); }, n = per(15, 3, 5), m = per(44, 9, 24), e = Math.min(u, 1 - u) + (n - .5) * .16 + (m - .5) * .07, al = sm((e - .06) / .13), rut = Math.exp(-(((u - .36) / .05) ** 2)) + Math.exp(-(((u - .63) / .05) ** 2)), t = clamp(n * .45 + m * .5 - rut * .62 + Math.exp(-(((u - .5) / .06) ** 2)) * .25 + .09, 0, 1), o = (y * w + x) * 4; for (let j = 0; j < 3; j++) I.data[o + j] = lerp(B[j], A[j], t) * (.9 + .2 * m); I.data[o + 3] = 255 * al; } g.putImageData(I, 0, 0);
  for (let i = 0; i < stones; i++) { const x = w * (.1 + .8 * r()), y = r() * h, s = 1.5 + r() * r() * 7, l = 90 + r() * 70; for (const o of [-h, 0, h]) { g.fillStyle = 'rgba(20,14,8,.35)'; g.beginPath(); g.ellipse(x + 1, y + o + 1.6, s, s * .8, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${l},${l * .94},${l * .84})`; g.beginPath(); g.ellipse(x, y + o, s, s * .75, r() * .1, 0, 7); g.fill(); } } });
const hexs = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// loose things on the ground, thick at the left edge of the strip and thinner to its right
export const litter = (k, cols, n, len, wid, o) => decal('litter' + k, 512, 512, (g, w, h) => { const r = TX.rng(63); g.clearRect(0, 0, w, h); for (let i = 0; i < n; i++) { const x = w * r() * r() * .96, y = r() * h, a = r() * TAU, l = len * (.6 + r() * .8), q = wid * (.6 + r() * .8); g.fillStyle = cols[Math.floor(r() * cols.length)]; for (const v of [-h, 0, h]) { g.save(); g.translate(x + 3, y + v); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, q, 0, 0, 7); g.fill(); g.restore(); } } }, { alphaTest: .12, ...o });
// birds going home over the water: n of them in a ragged line, from one side to the other and round again
export function flock(P, n, a, b, secs, size = 1) { const r = P.r, pos = new Float32Array(n * 18), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, once('flock', () => new THREE.MeshBasicMaterial({ color: 0x3a332f, side: THREE.DoubleSide }))); m.frustumCulled = false; const o = Array.from({ length: n }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2); return [s * k * 1.5 + (r() - .5) * .6, (r() - .5) * .6, k * 1.25 + (r() - .5) * .5, r() * 6]; }); let t = r() * secs; const dx = b[0] - a[0], dz = P.z(b[2]) - P.z(a[2]), l = Math.hypot(dx, dz), f = [dx / l, dz / l], sd = [-f[1], f[0]];
  P.tick((u, dt) => { t += dt; const k = (t % secs) / secs, X = lerp(a[0], b[0], k), Y = lerp(a[1], b[1], k), Z = lerp(P.z(a[2]), P.z(b[2]), k); o.forEach(([s, h, back, ph], i) => { const x = X + sd[0] * s - f[0] * back, y = Y + h + Math.sin(t * .9 + ph) * .2, z = Z + sd[1] * s - f[1] * back, w = Math.sin(t * 7 + ph) * .55, q = i * 18; for (const [j, e] of [[0, 1], [9, -1]]) { pos.set([x + f[0] * .42 * size, y, z + f[1] * .42 * size, x - f[0] * .42 * size, y, z - f[1] * .42 * size, x + sd[0] * e * .95 * size - f[0] * .1, y + w * size * .8, z + sd[1] * e * .95 * size - f[1] * .1], q + j); } }); g.attributes.position.needsUpdate = true; }); P.add.push(m); }
