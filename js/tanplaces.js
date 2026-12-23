// 킥라니 — the places that stand once along the 탄천 trail (zone 2), each on a length of the valley of its own (js/riverside.js): the children's
// water-play pool, the park-golf lawn, the clay path walked barefoot, a basketball court behind its nets, the skaters' square, flower fields,
// stepping stones over the river. Real sizes, in metres. u: from the trail's middle toward the water, d: along the length. Nothing here can
// be hit: it all lies beyond the red walk or in the river. Colours are in the points; one or two draws more than any other length.
import * as THREE from 'three';
import * as TX from './tex.js';
import * as SS from './streamside.js';

const col = SS.col, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const WHITE = [.72, .72, .7], STEEL = col(0x9aa2a8), DARK = col(0x3a4046), WOOD = col(0x7a5638), CONC = col(0xb4b0a7), GRANITE = col(0xa9a8a4);
const M = {};
const own = (k, f) => M[k] || (M[k] = f());
const wet = () => own('wet', () => new THREE.MeshStandardMaterial({ color: 0x5fb4c4, roughness: .09, envMapIntensity: 1.1 }));
export const spray = () => own('spray', () => new THREE.MeshStandardMaterial({ map: TX.canvasTex(64, 128, (g, w, h) => { const r = TX.rng(9); g.clearRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, l = 4 + r() * 16; g.strokeStyle = `rgba(255,255,255,${.25 + r() * .5})`; g.lineWidth = .7 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); } }, { repeat: 1 }), transparent: true, opacity: .62, roughness: .5, depthWrite: false, side: THREE.DoubleSide }));
export const spraying = v => { spray().visible = v; };   // the water is off on a cold morning
const net = () => own('net', () => { const t = TX.canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#3f6b52'; g.lineWidth = 5; for (const a of [-1, 1]) for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 32 - 16 * a, -8); g.lineTo(i * 32 + a * 64 - 16 * a, 72); g.stroke(); } }, { repeat: 1 }); return new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: .75, roughness: .8, depthWrite: false, side: THREE.DoubleSide }); });

/* ---------- stepping stones: big blocks of grey granite, their edges worn round, a dark wet band where the water stands ---------- */
let STONE = null;
export function stoneMat() { return own('stone', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, map: TX.canvasTex(128, 128, (g, w, h) => { const r = TX.rng(41), I = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 205 + (r() + r() - 1) * 60 + (r() < .06 ? -70 : r() < .06 ? 36 : 0); I.data[i * 4] = v; I.data[i * 4 + 1] = v; I.data[i * 4 + 2] = v * .985; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0); }, { repeat: 1 }) })); }
// 1.1 m across (x), 0.7 m along (z), its top at y = 0; the water stands at -0.25
export function stoneGeo(mob) {
  if (STONE) return STONE; const n = mob ? 16 : 28, P = [], U = [], K = [], I = [], r = TX.rng(12), wob = Array.from({ length: n }, () => 1 + (r() - .5) * .05);
  const rows = [[-.75, 1.05, .34], [-.3, 1.03, .3], [-.24, 1.02, .34], [-.17, 1.01, .6], [-.1, 1, .92], [-.035, .985, 1], [-.008, .94, 1.06], [0, .86, 1.1]], pow = .24;
  for (const [y, s, k] of rows) for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a), x = Math.sign(c) * Math.pow(Math.abs(c), pow) * .55 * s * wob[i], z = Math.sign(q) * Math.pow(Math.abs(q), pow) * .35 * s * wob[(i + 5) % n]; P.push(x, y + (y > -.05 ? (wob[i] - 1) * .25 : 0), z); U.push(x * 1.1 + y * .4, z * 1.1 + y * .9); K.push(k * .52, k * .515, k * .5); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const o = P.length / 3; P.push(0, .004, 0); U.push(0, 0); K.push(.58, .575, .56); for (let i = 0; i < n; i++) I.push(o, o - n + (i + 1) % n, o - n + i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.shared = 1; return STONE = g;
}
// l: [x, y of its top, z, turn, size, painted yellow]
export function stones(l, mob, cast) {
  const m = new THREE.InstancedMesh(stoneGeo(mob), stoneMat(), l.length), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), t = new THREE.Matrix4(), c = new THREE.Color(), r = TX.rng(l.length * 31 + 7);
  l.forEach(([x, y, z, a, k = 1, paint], i) => { m.setMatrixAt(i, t.compose(v.set(x, y, z), q.setFromEuler(e.set((r() - .5) * .025, a + (r() - .5) * .07, (r() - .5) * .025)), s.set(k * (.96 + r() * .1), 1, k * (.95 + r() * .12)))); const b = .84 + r() * .3, w = .96 + r() * .05; m.setColorAt(i, paint ? c.setRGB(b * 1.7, b * 1.12, b * .08) : c.setRGB(b, b, b * w)); }); m.castShadow = cast; m.receiveShadow = true; m.name = 'stones'; return m;
}

/* ---------- small things used by several places ---------- */
const post = (s, x, y, z, h, r, k, n = 6) => s.tube([[x, y - .15, z], [x, y + h, z]], r, k, n);
// a sail stretched between posts: corners [x, y, z] in turn, hanging a little in the middle, pulled in along its sides
function sail(s, c, k, n = 5) {
  const at = (u, v) => { const q = [0, 1, 2].map(i => mix(mix(c[0][i], c[1][i], u), mix(c[3][i], c[2][i], u), v)), mx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, mz = (c[0][2] + c[1][2] + c[2][2] + c[3][2]) / 4, p = 1 - .2 * Math.max(4 * u * (1 - u) * Math.abs(2 * v - 1), 4 * v * (1 - v) * Math.abs(2 * u - 1)); return [mix(mx, q[0], p), q[1] - .38 * 16 * u * (1 - u) * v * (1 - v), mix(mz, q[2], p)]; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), N = new THREE.Vector3(), o = s.p.length / 3;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = i / n, v = j / n, p = at(u, v), p1 = at(Math.min(1, u + .05), v), p0 = at(Math.max(0, u - .05), v), q1 = at(u, Math.min(1, v + .05)), q0 = at(u, Math.max(0, v - .05)); N.crossVectors(a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), b.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2])).normalize(); if (N.y < 0) N.negate(); s.p.push(...p); s.n.push(N.x, N.y, N.z); s.c.push(...k); }
  // seen from below the sun comes through the cloth: a second skin a finger under the first, facing down, lit as the upper one is
  const m = (n + 1) * (n + 1); for (let i = 0; i < m; i++) { const q = (o + i) * 3; s.p.push(s.p[q], s.p[q + 1] - .03, s.p[q + 2]); s.n.push(s.n[q], s.n[q + 1], s.n[q + 2]); s.c.push(...k.map(v => v * .72)); }
  const e1 = [c[1][0] - c[0][0], c[1][2] - c[0][2]], e2 = [c[3][0] - c[0][0], c[3][2] - c[0][2]], up = e1[1] * e2[0] - e1[0] * e2[1] > 0;   // which way round the first is wound: u x v up?
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = o + i * (n + 1) + j, A = [q, q + n + 1, q + n + 2, q, q + n + 2, q + 1], B = [q, q + n + 2, q + n + 1, q, q + 1, q + n + 2]; s.i.push(...(up ? A : B), ...(up ? B : A).map(t => t + m)); }
}
function parasol(s, x, y, z, k, r = 1.45) { post(s, x, y, z, 2.35, .03, WHITE); const o = s.p.length / 3; s.p.push(x, y + 2.75, z); s.n.push(0, 1, 0); s.c.push(...k); for (let i = 0; i < 16; i++) { const a = (i >> 1) / 8 * TAU + (i % 2 ? TAU / 8 : 0), c = Math.floor(i / 2) % 2 ? k : WHITE; s.p.push(x + Math.cos(a) * r, y + 2.2, z + Math.sin(a) * r); s.n.push(Math.cos(a) * .4, .9, Math.sin(a) * .4); s.c.push(...c); } for (let i = 0; i < 8; i++) s.i.push(o, o + 2 + i * 2, o + 1 + i * 2); }
function sign(B, name, u, d, y0, h = 2.1, w = 1.9) { const { sign: k, tall, x } = B, z = -d; for (const e of [-1, 1]) post(tall, x(u) + e * (w / 2 - .12), y0, z, h + .1, .035, DARK); k.box(x(u), y0 + h - .82, y0 + h + .06, z - .035, w / 2, .025, DARK); k.board(x(u), y0 + h - .38, z, w - .06, .82, name); k.board(x(u), y0 + h - .38, z - .07, w - .06, .82, name, -1); }
function ropeRail(low, pts, h, k, rope, every = 1) { let q = null; pts.forEach((p, i) => { if (i % every) return; low.box(p[0], p[1] - .1, p[1] + h, p[2], .045, .045, k); if (q) { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + h * .62, (p[2] + q[2]) / 2]; low.bar([q[0], q[1] + h * .88, q[2]], m, .016, .016, rope); low.bar(m, [p[0], p[1] + h * .88, p[2]], .016, .016, rope); } q = p; }); }
function painted(s, x, z, y, r0, r1, a0, a1, k, n = 24) { for (let i = 0; i < n; i++) { const a = mix(a0, a1, i / n), b = mix(a0, a1, (i + 1) / n), P = (r, t) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; s.quad(P(r0, a), P(r0, b), P(r1, b), P(r1, a), [0, 1, 0], k); } }
const slab = (s, x0, x1, z0, z1, y, k, n = 1) => { for (let i = 0; i < n; i++) s.quad([x0, y, mix(z0, z1, i / n)], [x1, y, mix(z0, z1, i / n)], [x1, y, mix(z0, z1, (i + 1) / n)], [x0, y, mix(z0, z1, (i + 1) / n)], [0, 1, 0], k); };   // z0: the nearer end (the greater z)

/* ---------- the water-play pool ---------- */
const POOL = { u: -14.6, d: 40, ru: 5.6, rd: 14 };
function pool(B) {
  const { low, tall, x, out, MOB, W } = B, y = .14, Q = POOL, blob = (k, n) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = k * (1 + .1 * Math.sin(a * 2 + .6) + .07 * Math.sin(a * 3 + 2)); return [x(Q.u + Math.cos(a) * Q.ru * q), -(Q.d + Math.sin(a) * Q.rd * q)]; });
  const TONES = [col(0xcdb98f), col(0xd8c8a4), col(0x5d9fb4), col(0x8cc0c8), col(0xd99a55)];   // the rubber floor, in waves of colour
  const du = 1.55, dd = MOB ? 2.3 : 1.55; for (let u = -22.8; u < -7.5; u += du) for (let d = 17; d < 63; d += dd) { const v = Math.sin(u * .5 + Math.sin(d * .16) * 1.8) + .55 * Math.sin(d * .31 + u * .22), k = TONES[v > 1 ? 2 : v > .72 ? 3 : v < -1.15 ? 4 : v < -.2 ? 1 : 0]; low.quad([x(u), y, -d], [x(u + du), y, -d], [x(u + du), y, -d - dd], [x(u), y, -d - dd], [0, 1, 0], k); }
  low.box(x(-15.1), y - .5, y - .02, -40, 8.05, 23.2, CONC);
  { const p = blob(1, 36), g = new THREE.BufferGeometry(), P = [x(Q.u), y + .05, -Q.d], N = [0, 1, 0], I = []; p.forEach(([a, b], i) => { P.push(a, y + .05, b); N.push(0, 1, 0); I.push(0, 1 + (i + 1) % 36, 1 + i, 0, 1 + i, 1 + (i + 1) % 36); }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(g, wet()); m.receiveShadow = true; out.push(m);
    const rim = blob(1.02, 36); rim.push(rim[0]); low.tube(rim.map(([a, b]) => [a, y + .06, b]), .13, col(0xe8ebe8), 5); }
  // the arches the water rains from
  const HUE = [0xd23a2c, 0xe28a1e, 0xe6c22a, 0x3f9a4a, 0x2a72b8, 0x7a4aa0], S = { p: [], n: [], u: [], i: [] };
  HUE.forEach((h, j) => { const d = 29.5 + j * 4.1, w = 2.35, p = [], n = MOB ? 12 : 18; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; p.push([x(Q.u) - Math.cos(a) * w, y + Math.sin(a) * 2.55 + .02, -d]); } tall.tube(p, .065, col(h), MOB ? 6 : 8); const o = S.p.length / 3; for (let i = 0; i <= n; i++) { const [px, py] = p[i]; S.p.push(px, py, -d, px, y + .06, -d); S.n.push(0, .7, .7, 0, .7, .7); S.u.push(px * .9, py * .5 + j * .3, px * .9, j * .3); if (i) { const q = o + i * 2; S.i.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } } });
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2)); g.setIndex(S.i); const m = new THREE.Mesh(g, spray()); m.renderOrder = 4; m.name = 'spray'; out.push(m); }
  // a mushroom that spills over, a bucket on a post
  post(tall, x(-12.2), y, -25.6, 2.1, .1, col(0xe6c22a), 8); { const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.push([x(-12.2) + Math.cos(a) * 1.15, -25.6 + Math.sin(a) * 1.15]); } const o = tall.p.length / 3; tall.p.push(x(-12.2), y + 2.55, -25.6); tall.n.push(0, 1, 0); tall.c.push(...col(0xd23a2c)); for (const [a, b] of p) { tall.p.push(a, y + 2, b); tall.n.push((a - x(-12.2)) * .6, .7, (b + 25.6) * .6); tall.c.push(...col(0xc22f24)); } for (let i = 0; i < 12; i++) tall.i.push(o, o + 1 + (i + 1) % 12, o + 1 + i); }
  // shade sails on white masts, over the benches
  const sails = [[[-8.3, 3.1, 19], [-15.8, 4.3, 18.4], [-16.4, 3, 27.6], [-8.6, 4.4, 28.4], 0xe9e4d4], [[-8.4, 4.4, 52.4], [-16.2, 3.1, 52.8], [-15.6, 4.4, 62], [-8.2, 3.2, 61.6], 0xe0b23a], [[-17.8, 4.2, 31], [-23, 3.2, 30.4], [-23, 4.2, 41], [-18, 3.2, 41.4], 0x3f8fc0], [[-18, 3.3, 43], [-23, 4.3, 42.6], [-23, 3.2, 52], [-17.8, 4.2, 51.4], 0xe9e4d4]];
  for (const [a, b, c, d, k] of sails) { const q = [a, b, c, d].map(([u, h, e]) => [x(u), y + h, -e]); sail(tall, q, col(k)); for (const p of q) post(tall, p[0], y, p[2], p[1] - y + .15, .055, WHITE, 6); }
  for (const [u, d] of [[-10.6, 22], [-12.9, 24.6], [-11, 56], [-13.4, 58.4], [-20.4, 34], [-20.4, 38], [-20.4, 46], [-20.4, 49]]) B.bench(u, d, u < -18 ? 1 : 1);
  parasol(tall, x(-9.4), y, -47, col(0xd23a2c)); parasol(tall, x(-9.2), y, -32.4, col(0x2a72b8));
  { const u = -8.9, d = 40; for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) tall.bar([x(u + a), y, -(d + b)], [x(u + a * .55), y + 1.75, -(d + b * .55)], .035, .035, WHITE); tall.box(x(u), y + 1.72, y + 1.8, -d, .34, .34, WHITE, 1, 0, true); tall.box(x(u + .3), y + 1.8, y + 2.4, -d, .03, .34, WHITE); }   // the lifeguard's chair
  // a low fence toward the walk, its gate and its sign
  for (let d = 17.4; d < 63; d += 1.5) { if (Math.abs(d - 40) < 2.2) continue; low.box(x(-7.25), y - .3, y + 1, -d, .035, .035, WHITE); if (Math.abs(d + 1.5 - 40) >= 2.2 && d + 1.5 < 63) for (const h of [.95, .55, .2]) low.box(x(-7.25), y + h - .03, y + h + .03, -d - .75, .015, .75, h > .9 ? col(0x3f8fc0) : WHITE, 1, 0, true); }
  sign(B, '물놀이장', -8.6, 16.6, y, 2.5, 2.3);
}

/* ---------- park golf: mown lanes, flags, a tee mat, a rope along the walk ---------- */
// lanes: [u of the lane, tee d, flag d, hole]
const lane = (l, u, d) => l.some(([q, a, b]) => Math.abs(u - q) < 3.4 + .5 * Math.sin(d * .2 + q) && d > Math.min(a, b) - 3 && d < Math.max(a, b) + 4), green = (l, u, d) => l.some(([q, , b]) => Math.hypot(u - q, d - b) < 3.1);
const golfTone = l => (u, d) => { if (u > -7.4 || u < -25) return null; if (green(l, u, d)) return [1.05, 1.5, .7]; if (lane(l, u, d)) return Math.floor(d / 6) % 2 ? [.98, 1.34, .75] : [.82, 1.1, .68]; return [.8, .86, .8]; };
const golf = (lanes, o) => B => {
  const { low, tall, x, H, r } = B, y = (u, d) => H(u, d) + .02;
  for (const [u, a, b, n] of lanes) { const f = Math.sign(b - a), z = -b;
    low.box(x(u), y(u, a) - .1, y(u, a) + .09, -a, .8, .8, col(0x2c5b3a)); low.box(x(u), y(u, a) + .09, y(u, a) + .1, -a, .62, .62, col(0x3f7a4e)); low.box(x(u + 1.3), y(u, a) - .1, y(u, a) + .7, -a, .05, .05, WHITE); B.sign.box(x(u + 1.3), y(u, a) + .6, y(u, a) + 1.02, -a, .3, .02, DARK); B.sign.board(x(u + 1.3), y(u, a) + .81, -a + .025, .54, .38, 'hole' + n);
    post(tall, x(u), y(u, b), z, 2.2, .018, WHITE, 5); B.sign.board(x(u) + .3, y(u, b) + 1.98, z, .58, .42, 'hole' + n); painted(low, x(u), z, y(u, b) + .012, 0, .1, 0, TAU, [.03, .03, .03], 10); painted(low, x(u), z, y(u, b) + .01, .11, .16, 0, TAU, WHITE, 12);
    for (const e of [-1, 1]) for (let q = Math.min(a, b) + 6; q < Math.max(a, b); q += 13) low.box(x(u + e * 3.9), y(u + e * 3.9, q) - .1, y(u + e * 3.9, q) + .35, -q, .035, .035, WHITE); }
  const P = []; for (let d = o.rope[0]; d <= o.rope[1]; d += 3) P.push([x(-7), H(-7, d), -d]); ropeRail(low, P, .6, WOOD, col(0xd9d2bd));
  if (o.sign) sign(B, '파크골프장', -8.3, o.sign, H(-8.3, o.sign), 2.5, 2.4);
  if (o.shed) shelter(B, -20.6, o.shed);
  if (o.rack) { const d = o.rack, u = -8.4, h = H(u, d); low.box(x(u), h, h + .1, -d, .2, .8, WOOD); low.box(x(u), h + .7, h + .76, -d, .12, .8, WOOD, 1, 0, true); for (let i = 0; i < 6; i++) low.bar([x(u) + .05, h + .1, -d - .6 + i * .24], [x(u) - .02, h + .95, -d - .6 + i * .24], .02, .02, DARK); }
};
// a shelter with a slatted roof and benches under it
function shelter(B, u, d, y = B.H(u, d)) {
  const { low, tall, x } = B, X = x(u), z = -d; low.box(X, y - .4, y + .05, z, 2, 3.1, CONC); for (const a of [-1.7, 1.7]) for (const b of [-2.6, 0, 2.6]) low.box(X + a, y, y + 2.6, z + b, .07, .07, WOOD);
  for (const a of [-1.7, 1.7]) tall.box(X + a, y + 2.6, y + 2.78, z, .06, 3.2, WOOD, 1, 0, true); for (let i = 0; i < 15; i++) tall.box(X, y + 2.78, y + 2.9, z - 3 + i * .43, 2.2, .045, WOOD.map(v => v * 1.15), 1, 0, true); B.bench(u - .9, d - 1.3); B.bench(u - .9, d + 1.3);
}

/* ---------- the clay path, walked barefoot ---------- */
export const CLAY = d => -9.7 + sm(Math.min(d, 96 - d) / 14) * (.8 * Math.sin(d * TAU / 48) + .3 * Math.sin(d * TAU / 19));
const clay = (a, b, o) => B => {
  const { low, x, H, r } = B, e0 = 1, Y = .2, st = 2.4; const R = [[], []];
  for (let d = a; d < b - .1; d += st) { const f = Math.min(b, d + st), k = .8 + r() * .32, wetk = r() < .3 ? .72 : 1, c = [.47 * k * wetk, .2 * k * wetk, .085 * k * wetk], A = CLAY(d), F = CLAY(f); for (const [l0, l1, m] of [[-e0, -.35, .92], [-.35, .35, 1.08], [.35, e0, .94]]) low.quad([x(A + l0), Y, -d], [x(A + l1), Y, -d], [x(F + l1), Y, -f], [x(F + l0), Y, -f], [0, 1, 0], c.map(v => v * m));
    for (const s of [-1, 1]) low.bar([x(A + s * (e0 + .08)), Y - .02, -d], [x(F + s * (e0 + .08)), Y - .02, -f], .08, .09, WOOD.map(v => v * (.8 + r() * .3))); }
  for (let d = a; d <= b + .01; d += st) { const A = CLAY(Math.min(d, b)); R[0].push([x(A + e0 + .32), H(A + 1.3, Math.min(d, b)), -Math.min(d, b)]); R[1].push([x(A - e0 - .32), H(A - 1.3, Math.min(d, b)), -Math.min(d, b)]); }
  ropeRail(low, R[0], .58, WOOD, col(0xd9c79a)); ropeRail(low, R[1], .58, WOOD, col(0xd9c79a));
  if (o.sign) sign(B, '황톳길', CLAY(o.sign) + 2.1, o.sign, H(-8, o.sign), 2.2, 1.7);
  for (const d of o.benches || []) B.bench(-12.6, d);
  if (o.wash) wash(B, -13.6, o.wash);
};
// where the feet are washed: a stone trough with a row of taps, a wooden bench round it, a shelf for the shoes
function wash(B, u, d) {
  const { low, tall, x, H } = B, X = x(u), z = -d, y = .2; low.box(X, y - .6, y, z, 2.1, 3.4, GRANITE); low.box(X - .5, y, y + .42, z, .16, 2.4, GRANITE.map(v => v * .9)); low.quad([X - .34, y + .01, z + 2.4], [X + .7, y + .01, z + 2.4], [X + .7, y + .01, z - 2.4], [X - .34, y + .01, z - 2.4], [0, 1, 0], col(0x5c6a6c));
  for (let i = 0; i < 5; i++) { const q = z - 1.9 + i * .95; tall.tube([[X - .5, y + .4, q], [X - .5, y + .95, q], [X - .38, y + 1.02, q], [X - .28, y + .94, q]], .022, STEEL, 5); }
  low.box(X + 1.15, y + .38, y + .44, z, .22, 2.3, WOOD, 1, 0, true); for (const e of [-2, 0, 2]) low.box(X + 1.15, y, y + .38, z + e, .18, .06, GRANITE);
  for (const h of [.25, .6, .95]) low.box(X - 1.75, y + h, y + h + .04, z, .17, 1.5, WOOD, 1, 0, true); for (const e of [-1.5, 0, 1.5]) low.box(X - 1.75, y, y + 1.05, z + e, .17, .03, WOOD); const S = [0xd8d4c8, 0x2b2f36, 0x9a3a30, 0x3a5a86, 0x8a8f94]; for (let i = 0; i < 9; i++) low.box(X - 1.72, y + .29 + (i % 3) * .35, y + .38 + (i % 3) * .35, z - 1.2 + Math.floor(i / 3) * .95 + (i % 2) * .3, .13, .1, col(S[i % 5]));
  sign(B, '발 씻는 곳', u + .4, d - 3.9, y, 2.2, 1.9);
}

/* ---------- a basketball court, 28 x 15 m, behind nets ---------- */
const COURT = { u: -15.4, d: 48 };
function court(B) {
  const { low, tall, x, out } = B, y = .16, X = x(COURT.u), Z = -COURT.d, hw = 7.5, hl = 14, L = .035, line = (x0, x1, z0, z1) => slab(low, X + x0, X + x1, Z + z1, Z + z0, y + .012, WHITE, Math.max(1, Math.round(Math.abs(z1 - z0) / 10)));
  slab(low, X - hw - 1.3, X + hw + 1.2, Z + hl + 1.8, Z - hl - 1.8, y - .004, col(0x2f6a52), 4); slab(low, X - hw, X + hw, Z + hl, Z - hl, y, col(0x2a5a80), 4); low.box(X - .05, y - .5, y - .02, Z, hw + 1.25, hl + 1.8, CONC);
  for (const e of [-1, 1]) { slab(low, X - 2.45, X + 2.45, Math.max(Z + e * hl, Z + e * (hl - 5.8)), Math.min(Z + e * hl, Z + e * (hl - 5.8)), y + .006, col(0x9a4230)); line(-2.45 - L, -2.45 + L, Math.min(e * hl, e * (hl - 5.8)), Math.max(e * hl, e * (hl - 5.8))); line(2.45 - L, 2.45 + L, Math.min(e * hl, e * (hl - 5.8)), Math.max(e * hl, e * (hl - 5.8))); line(-2.45, 2.45, e * (hl - 5.8) - L, e * (hl - 5.8) + L);
    painted(low, X, Z + e * (hl - 5.8), y + .014, 1.8 - L, 1.8 + L, 0, TAU, WHITE, 24); painted(low, X, Z + e * (hl - 1.575), y + .014, 6.75 - L, 6.75 + L, e > 0 ? Math.PI + .2 : .2, e > 0 ? TAU - .2 : Math.PI - .2, WHITE, 28); for (const s of [-1, 1]) line(s * 6.62 - L, s * 6.62 + L, Math.min(e * hl, e * (hl - 2.9)), Math.max(e * hl, e * (hl - 2.9)));
    // the hoop: a padded post behind the line, an arm, the board, the ring at 3.05 m
    const zp = Z + e * (hl + .7), zb = Z + e * (hl - 1.2); tall.box(X, y, y + 1.8, zp, .16, .16, col(0x2a5fa0)); tall.box(X, y + 1.8, y + 3.4, zp, .08, .08, STEEL); tall.bar([X, y + 3.3, zp], [X, y + 3.35, zb + e * .05], .07, .07, STEEL); tall.bar([X, y + 2.2, zp], [X, y + 3.05, zb + e * .1], .04, .04, STEEL);
    tall.box(X, y + 2.9, y + 3.95, zb, .9, .025, [.7, .71, .72]); for (const [w, h0, h1] of [[.3, 3.08, 3.12], [.3, 3.5, 3.54], [.9, 2.9, 2.95], [.9, 3.9, 3.95]]) tall.box(X, y + h0, y + h1, zb - e * .012, w, .025, col(0xb8361f)); const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; p.push([X + Math.cos(a) * .23, y + 3.05, zb - e * .4 + Math.sin(a) * .23]); } tall.tube(p, .018, col(0xd9541e), 5);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = a + .5; tall.bar([X + Math.cos(a) * .225, y + 3.04, zb - e * .4 + Math.sin(a) * .225], [X + Math.cos(c) * .13, y + 2.62, zb - e * .4 + Math.sin(c) * .13], .006, .006, WHITE); } }
  for (const s of [-1, 1]) { line(s * hw - L, s * hw + L, -hl, hl); line(-hw, hw, s * hl - L, s * hl + L); } line(-hw, hw, -L, L); painted(low, X, Z, y + .014, 1.8 - L, 1.8 + L, 0, TAU, WHITE, 24);
  // the net: green posts, four metres high, a gate toward the walk
  const X0 = X - hw - 1.2, X1 = X + hw + 1.15, Z0 = Z + hl + 1.7, Z1 = Z - hl - 1.7, h = 4, G = col(0x2f6b48), N = { p: [], n: [], u: [], i: [] };
  const wall = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 3.5)); for (let i = 0; i <= n; i++) { const px = mix(ax, bx, i / n), pz = mix(az, bz, i / n); post(tall, px, y, pz, h, .04, G, 5); if (!i) continue; const qx = mix(ax, bx, (i - 1) / n), qz = mix(az, bz, (i - 1) / n), o = N.p.length / 3; N.p.push(qx, y + .1, qz, px, y + .1, pz, px, y + h, pz, qx, y + h, qz); for (let k = 0; k < 4; k++) N.n.push(0, 0, 1); const s = l / n / .28; N.u.push(0, 0, s, 0, s, h / .28, 0, h / .28); N.i.push(o, o + 1, o + 2, o, o + 2, o + 3); for (const q of [.1, 1.2, h]) tall.bar([qx, y + q, qz], [px, y + q, pz], .022, .022, G); } };
  wall(X0, Z0, X1, Z0); wall(X0, Z1, X1, Z1); wall(X0, Z0, X0, Z1); wall(X1, Z0, X1, Z + 1.6); wall(X1, Z - 1.6, X1, Z1);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(N.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(N.u, 2)); g.setIndex(N.i); const m = new THREE.Mesh(g, net()); m.renderOrder = 5; m.name = 'net'; out.push(m); }
  for (const e of [-1, 1]) { const px = X0 - .5, pz = Z + e * 8; post(tall, px, y, pz, 8, .09, STEEL, 6); tall.box(px + .5, y + 7.8, y + 8.1, pz, .3, .7, DARK, 1, 0, true); }   // floodlights
  sign(B, '농구장', -8.2, 28.4, y, 2.4, 1.9);
}

/* ---------- the skaters' square: a smooth floor with an oval painted on it, cushions round it ---------- */
function square(B) {
  const { low, tall, x, H } = B, y = .15, X = x(-15.1), Z = -48, hw = 7.7, hl = 24, oval = (k, n = 56) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [X + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), .75) * (hw - .9) * k, Z + Math.sin(a) * (hl - 1.4) * (k + (1 - k) * .55)]; });
  slab(low, X - hw, X + hw, Z + hl, Z - hl, y, col(0x8f9aa0), 6); low.box(X, y - .5, y - .02, Z, hw + .1, hl + .1, CONC);
  const ringOf = (a, b, k, dy) => { const p = oval(a), q = oval(b); for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; low.quad([q[i][0], y + dy, q[i][1]], [q[j][0], y + dy, q[j][1]], [p[j][0], y + dy, p[j][1]], [p[i][0], y + dy, p[i][1]], [0, 1, 0], k); } };
  ringOf(1, .78, col(0x3f7fa8), .008); ringOf(.78, .74, WHITE, .012); ringOf(.74, .5, col(0xb8583a), .008); ringOf(1.02, 1, WHITE, .012);
  for (let i = 0; i < 9; i++) { const z = Z + 9 - i * 2.2; low.tube([[X, y, z], [X, y + .28, z]], [.09, .015], i % 2 ? col(0xe07a1e) : col(0xe8d23a), 6); }   // cones down the middle
  const cush = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 2); for (let i = 0; i < n; i++) low.box(mix(x0, x1, (i + .5) / n), y, y + .55, mix(z0, z1, (i + .5) / n), Math.abs(x1 - x0) > 1 ? l / n / 2 - .03 : .12, Math.abs(x1 - x0) > 1 ? .12 : l / n / 2 - .03, i % 2 ? col(0xe0b02a) : col(0x2f6fa8)); };
  cush(X - hw, Z + hl, X - hw, Z - hl); cush(X - hw, Z + hl, X + hw, Z + hl); cush(X - hw, Z - hl, X + hw, Z - hl); cush(X + hw, Z + hl, X + hw, Z + 3); cush(X + hw, Z - 3, X + hw, Z - hl);
  for (const d of [30, 38, 58, 66]) B.bench(-24, d); shelter(B, -8.9, 78, .16); sign(B, '스케이트광장', -8.4, 22.2, y, 2.5, 2.5);
}

/* ---------- a field of flowers with a frame to be photographed in ---------- */
function frame(B) {
  const { low, tall, x, H } = B, y = .15, d = 47, X = x(-12.4), z = -d; low.box(X, y - .4, y + .1, z, 2.1, 1.4, WOOD); for (let i = 0; i < 9; i++) low.box(X, y + .1, y + .115, z - 1.25 + i * .31, 2.1, .13, WOOD.map(v => v * 1.2)); for (const e of [-1, 1]) tall.box(X + e * 1.6, y + .1, y + 3, z, .12, .12, WHITE); for (const h of [.5, 2.85]) tall.box(X, y + h, y + h + .18, z, 1.72, .12, WHITE, 1, 0, true);
  for (let u = -10; u < -6; u += .7) low.box(x(u), H(u, d) - .1, H(u, d) + .07, z, .28, .6, CONC); sign(B, '꽃밭', -8.4, 11, y, 2.1, 1.5);
}
const FLOWERS = [[4, [1.15, .5, .8]], [4, [1.1, 1.05, 1.05]], [5, [1.1, 1, .8]], [4, [1.1, .72, .9]], [5, [1.25, .75, .5]]];

/* ---------- the row of stones over the river ---------- */
const cross = d => B => {
  const { low, x, H, out, MOB, W, edge, far, LV } = B, a = edge(d) - .9, b = far(d) + .9, l = []; for (let u = a; u < b; u += 1.13) l.push([x(u), LV + .27, -d, Math.PI / 2]);
  out.push(stones(l, MOB, !MOB)); const g = GRANITE.map(v => v * .8); for (let i = 0; i < 7; i++) { const u = mix(3.4, a - .5, i / 6), y = mix(0, LV + .27, i / 6); low.box(x(u), y - .7, y, -d, (a - 3.9) / 12 + .06, 1.3, i % 2 ? g : g.map(v => v * .92)); }   // steps down to them
  for (const [u, y] of [[b + .7, LV + .3], [b + 1.9, LV + .7], [b + 3.1, LV + 1.1], [b + 4.4, .3], [b + 5.8, .6]]) low.box(x(u), y - .7, y, -d, .72, 1.3, g);
  sign(B, '징검다리', 4.6, d - 2.6, H(4.6, d - 2.6), 2, 1.7);
};

/* ---------- which place stands on which length ---------- */
export function places(KINDS, L) {
  const [K0, K1, K2, K3] = KINDS, plain = { stairs: 0, gym: 0, ramp: 0, zebra: 0, weir: 0, flat: null, benches: undefined }, kid = (u, d, ru, rd, w) => ['kid', u, d, { ru, rd, w }];
  const pl = { ...K3, ...plain, name: 'pool', seed: 71, zebra: 40, wide: [0, 8, 0], even: 1, flat: [[-23.2, -7, 16, 64, .12]], taken: [[-24.4, -6.9, 13.4, 67]], benches: [88], build: pool,
    spots: [kid(-14.6, 33, 3, 5, .5), kid(-14.2, 44, 2.6, 6, -.45), kid(-13.4, 38, 1.8, 3, .7), kid(-15.6, 30, 2, 2.4, -.6), kid(-12.2, 26.6, 1.7, 1.7, .55), ['stand', -9.6, 35, { yaw: -1.4 }], ['stand', -9.3, 45.4, { yaw: -1.8 }], ['stand', -9.8, 36, { yaw: -1.2 }], ['sit', -10.6, 22], ['sit', -20.4, 34.4], ['sit', -20.4, 37.6], ['sit', -20.4, 46.4], ['sit', -13.4, 58], ['sit', -8.9, 40, { y: 1.34, yaw: -1.57 }]] };
  const G1 = [[-11.2, 20, 82, 1], [-20.4, 88, 34, 2]], G2 = [[-11.2, 12, 80, 3], [-20.6, 86, 30, 4]], G3 = [[-11.4, 22, 66, 1], [-20.2, 70, 14, 2]];
  const gf = (name, l, wide, mounds, o, spots) => ({ ...K1, ...plain, name, seed: 80 + name.charCodeAt(4), wide, even: 1, mounds, taken: [[-25.4, -6.9, o.rope[0] - 2, o.rope[1] + 2]], benches: [], tone: golfTone(l), build: golf(l, o), spots });
  const foursome = (u, d, f) => [['golf', u - .5, d + f * .2, { yaw: f > 0 ? 1.57 : -1.57 }], ['stand', u - 2, d - f * 1.6, { yaw: f > 0 ? 2.6 : .5 }], ['stand', u + 1.8, d - f * 2.2, { yaw: f > 0 ? -2.7 : -.4 }], ['stand', u + 2.4, d - f * 1.2, { yaw: f > 0 ? -2.2 : -.8 }]];
  const cl = (name, a, b, o, spots) => ({ ...(name === 'clayB' ? K0 : K2), ...plain, name, seed: 90 + name.charCodeAt(4), even: 1, taken: [[-11.9, -7.1, a - 3, b + 3], ...(o.wash ? [[-16.4, -11, o.wash - 5, o.wash + 4.6]] : [])], benches: [], build: clay(a, b, o), spots: [...spots, ['clay', 0, (a + b) / 2, { a: a + 1, b: b - 1 }], ['clay', 0, (a + b) / 2 + 14, { a: a + 1, b: b - 1 }], ...(o.benches || []).map(d => ['bench', -12.6, d]), ...(o.wash ? [['sit', -12.45, o.wash + 1, { yaw: -1.57 }], ['sit', -12.45, o.wash - .6, { yaw: -1.57 }], ['stand', -11.9, o.wash - 2.7, { yaw: -2 }]] : [])] });
  const clayB = cl('clayB', 0, L, { benches: [22, 64] }, []);
  const ct = { ...K0, ...plain, name: 'court', seed: 101, zebra: 48, wide: [0, 9, 0], even: 1, flat: [[-24.6, -6.95, 31, 65, .12]], taken: [[-25.6, -6.9, 27, 68]], benches: [20, 76], build: court,
    spots: [['play', -14, 41, { ru: 3, rd: 4.4, w: .6 }], ['play', -17, 43, { ru: 2.4, rd: 5, w: -.55 }], ['play', -13, 45, { ru: 3.4, rd: 3, w: -.7 }], ['play', -17.4, 39, { ru: 3, rd: 2.6, w: .75 }], ['play', -15.6, 55, { ru: 4, rd: 3.4, w: .62 }], ['shoot', -15.4, 39.8, { yaw: 0 }], ['stand', -9.2, 58, { yaw: -1.5 }], ['stand', -9.1, 57, { yaw: -1.9 }]] };
  const sk = (u, d, ru, rd, w, k) => ['skate', u, d, { ru, rd, w, k }], sq = { ...K2, ...plain, name: 'square', seed: 111, zebra: 80, wide: [0, 8.6, 0], even: 1, flat: [[-24.6, -6.95, 22, 84, .11]], taken: [[-25, -6.9, 20, 84]], benches: [90], build: square,
    spots: [sk(-15.1, 48, 6, 20, .24), sk(-15.1, 48, 5.6, 19.4, .24), sk(-15.1, 48, 6.2, 20.6, .21), sk(-15.1, 48, 4.2, 14, -.3), sk(-15.1, 48, 4.6, 15, -.27, 1), sk(-15.1, 48, 5, 17, .28, 1), sk(-15.1, 44, 2.2, 6, .4, 1), ['bench', -24, 30], ['bench', -24, 58], ['bench', -9.8, 76.7], ['stand', -8.3, 50, { yaw: -1.6 }]] };
  const fl = { ...K1, ...plain, name: 'meadow', seed: 121, isle: K0.isle, zebra: 47, even: 1, taken: [[-15.6, -7.4, 8, 88]], benches: [27, 68], build: frame, spots: [['stand', -12.2, 47.2, { yaw: 1.4 }], ['stand', -12.6, 46.6, { yaw: 1.7 }], ['stand', -9, 47, { yaw: -1.57 }]],
    grow(put, r, N) { for (let i = 0; i < 330 * N; i++) { const d = 10 + r() * 76, u = -8 - r() * 7.2; if (Math.abs(d - 47) < 2 && u > -15) continue; const f = FLOWERS[Math.floor((d + 2.4 * Math.sin(u * .9) + r() * 3) / 15.5) % 5]; put.any(u, d, .42 + r() * .24, .42 + r() * .34, f[0], f[1]); } } };
  const st = { ...K0, ...plain, name: 'crossing', seed: 131, isle: [[36, 78, 3.6, 11]], gym: 74, zebra: 48, cross: 48, taken: [[2.6, 11, 44, 51]], will: [[7.8, 20, 1.05], [51, 66, 1.2]], build: cross(48), spots: [['cross', 0, 48, { v: .8 }], ['cross', 14, 48, { v: -.7 }], ['kidstand', 6.6, 47.2, { yaw: 1.5, y: -.5 }], ['stand', 5.4, 48.6, { yaw: 1.6, y: -.3 }]] };
  return { 9: pl, 42: pl,
    11: gf('golf1', G1, [0, 9, 9], [[-16, 40, 3.2, 8, .6], [-15.4, 70, 2.6, 7, .45]], { rope: [9, 93], sign: 7, rack: 14 }, [...foursome(-11.2, 20, 1), ['golf', -20.4, 36, { yaw: -1.57 }], ['stand', -19, 33, { yaw: -.6 }], ['stand', -21.6, 33.2, { yaw: .8 }]]),
    12: gf('golf2', G2, [9, 9, 9], [[-15.8, 26, 3, 9, .55], [-16, 64, 3.4, 8, .7]], { rope: [3, 93], shed: 50 }, [...foursome(-11.2, 78, 1), ['bench', -21.5, 48.7], ['bench', -21.5, 51.3], ['stand', -18, 53, { yaw: 1 }]]),
    13: gf('golf3', G3, [9, 9, 0], [[-15.8, 34, 3, 8, .6]], { rope: [3, 76] }, [...foursome(-11.4, 64, 1), ...foursome(-20.2, 70, -1)]),
    15: fl, 22: fl, 34: fl, 46: fl, 16: st, 33: st, 44: st, 17: sq, 37: ct,
    27: cl('clayA', 14, L, { sign: 11.5, wash: 28, benches: [58] }, []), 28: clayB, 29: clayB, 30: cl('clayD', 0, 80, { sign: 82.5, wash: 68, benches: [30] }, []) };
}
