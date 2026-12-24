/* 화랑공원: off the last roof, over the crowns of the trees in blossom, down onto the hill and over its crests; a long bend round the pond along a row of
   benches; a boardwalk through the reeds, a gate of water, the arched bridge that throws the rider off its top; through the pavilion, under the willows
   and out down the avenue of tall cedars. An April day: pink, yellow, new green, blue. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import * as CITY from '../city.js';
import * as ACT from '../actors.js';
import * as TX from '../tex.js';
import { thin } from '../thin.js';
import { birdGeo } from '../streamside.js';
import * as GR from './greens.js';
const { G, W, HC, hex, mul, LAMP, SIGN } = KIT, { lerp, sm, clamp, noise, blend, steps, TAU } = GR, R = ROOMS.find(r => r.id === 'park'), LEN = 450;
const L0 = [], X = u => lineAt(R, clamp(u, 0, LEN), L0)[0], Y = u => lineAt(R, clamp(u, 0, LEN), L0)[1], HWAY = u => lineAt(R, clamp(u, 0, LEN), L0)[2];
const C = { lawn: hex('#7f9c46'), lawn2: hex('#5f8238'), dry: hex('#a39a5c'), dirt: hex('#a88c68'), dirt2: hex('#8b7152'), track: hex('#8d5a49'), side: hex('#a8987c'), line: hex('#e4dfd2'), kerb: hex('#a9a69c'), sand: hex('#c2ab84'), bed: hex('#54513a'), plank: hex('#9a7a58'), plank2: hex('#7d6248'), beam: hex('#5f4a37'), rope: hex('#cdbd98'), lacquer: hex('#9b3527'), green: hex('#2f6e5c'), tile: hex('#4d555b'), granite: hex('#aeaaa0'), asph: hex('#6a6a6c'), slab: hex('#b09c82'), iron: hex('#2e3336') };
const WY = -.1;   // the pond's water

/* ---------- the land ---------- */
const nearShore = u => 1.2 + 7 * sm(Math.abs(u - 166) / 46);
// how far into the pond a point lies (metres, about); less than 0: on land
export function wetness(x, u) {
  if (u < 104 || u > 330) return -9; const dx = x - X(u), n = (noise(x * .16 + 7, u * .16) - .5) * 2.6, a = Math.min(-7.4 - nearShore(u) - dx + n * .6, x + 47 + 4 * Math.sin(u * .06), (u - 112) * .8 + n, (322 - u) * .8 + n);
  const b = Math.min((u - 204) * .8, (288 - u) * .8, 27 + 4 * Math.sin(u * .09) - x + n, x + 44); return Math.max(a, b);
}
const hill = u => 1 - sm((u - 70) / 60);
export function ground(x, u) {
  const dx = x - X(u), y = Y(Math.max(u, 5.2)), hw = HWAY(u) + .7, a = Math.abs(dx), h = hill(u); let land;
  if (dx > 0) land = .42 + h * (3 + 3.4 * sm((a - 9) / 30)) + (1 - h) * .9 * sm((a - 16) / 26) + (noise(x * .09, u * .09) - .5) * 1.3 * sm((a - 8) / 8); else land = .42 + h * 3.2 * (1 - sm((a - 9) / 32)) + (noise(x * .09 + 3, u * .09) - .5) * .9 * sm((a - 8) / 8);
  const g = lerp(y - .02, land, sm((a - hw) / (u < 118 ? 7 : 4))), w = wetness(x, u); return w < -1.6 ? g : lerp(g, -.95, sm((w + 1.6) / 3.2));
}
const over = u => u > 203.5 && u < 280.5;   // there the way runs on planks and stone over the water
const NET = [-78, -58, -44, -35, -28, -22.5, -18, -14.5, -12, -10, -8.4, -7];
function lawns(P, a, b) {
  const K = P.K, xs = [...NET, u => X(u) - HWAY(u) - .4, u => X(u) - HWAY(u) * .5, u => X(u), u => X(u) + HWAY(u) * .5, u => X(u) + HWAY(u) + .4, ...NET.map(v => -v).reverse()];
  const col = (x, u, y) => { const n = noise(x * .13, u * .13), m = noise(x * .045 + 9, u * .045), a = Math.abs(x - X(u)), w = wetness(x, u); let c = blend(C.lawn, C.lawn2, clamp(n * .8 + m * .5 - .15, 0, 1)); if (m > .62) c = blend(c, C.dry, (m - .62) * 1.6);
    if (u < 118) c = blend(mul(C.dry, .9), c, sm((a - 1.8) / 1.6)); if (w > -1) c = blend(c, C.bed, sm((w + 1) / 1.1)); return mul(c, .86 + .28 * noise(x * .5, u * .5)); };
  // the land; the track, the deck and the paths lie on it
  GR.land(P, K, steps(a, b, 2.5), xs, { y: ground, col, lay: (x, u) => { const q = Math.abs(x - X(u)), w = wetness(x, u); if (w > 1.5) return null; if (over(u) && q < HWAY(u) + .4) return null; if (q < HWAY(u) + .4) { if (u > 116 && u < 204 || u > 280) return null; } return G.GRASS; } });
  if (a < 116) { const us = steps(a, b, 2.5).filter(u => u > 5 && u <= 116.1), L = [u => X(u) - HWAY(u) - .4, u => X(u) - HWAY(u) * .5, u => X(u), u => X(u) + HWAY(u) * .5, u => X(u) + HWAY(u) + .4]; GR.strip(P, GR.trail('park', '#b39670', '#6f573c'), us, L, ground, 7); }
  if (b > 108 && a < 326) GR.pond(P, steps(Math.max(a, 108), Math.min(b, 326), 3), [-52, -44, -36, -28, -22, -17, -13, -10, -7.6, -5.6, -3.4, 0, 3.4, 5.6, 8, 11, 15, 20, 26, 33], WY, (x, u) => wetness(x, u) > -2.6);
}
/* ---------- small things of a park ---------- */
// a bench, its back at x; s: which way one sits (-1: toward the pond). 1.8 m long, along the way
function bench(P, x, u, y, s) {
  const { D } = P, c = mul(hex('#9c6b41'), .85 + P.r() * .3); for (const e of [-.72, .72]) { P.box(D, x + s * .02, u + e, .025, .03, y, y + .84, W.PLAIN, C.iron, 'FBRL'); P.box(D, x + s * .46, u + e, .025, .03, y, y + .42, W.PLAIN, C.iron, 'FBRL'); P.box(D, x + s * .24, u + e, .24, .03, y + .38, y + .42, W.PLAIN, C.iron, 'FB'); }
  for (const [o, y0] of [[0, .5], [-.02, .64], [-.045, .78]]) P.box(D, x + s * o, u, .022, .9, y + y0, y + y0 + .1, W.WOOD, c, 'FBRLT'); for (const o of [.1, .23, .36, .49]) P.box(D, x + s * o, u, .055, .9, y + .42, y + .46, W.WOOD, c, 'FBRLT');
}
function lampPost(P, x, u, y, h = 3.7) { const { H, D } = P, z = P.z(u); H.rod([x, y - .1, z], [x, y + h, z], .055, W.PLAIN, C.iron, 6); H.rod([x, y, z], [x, y + .5, z], .09, W.PLAIN, C.iron, 6); H.rod([x, y + h, z], [x, y + h + .36, z], .15, LAMP, hex('#f4ecd8'), 8, .19); H.rod([x, y + h + .36, z], [x, y + h + .46, z], .25, W.PLAIN, C.iron, 8, .05); P.D.disc(x, y + h + .37, z, .25, W.PLAIN, C.iron, 8); }
// a pop-up tent, half a drum open to one side, a mat before it
function tent(P, x, u, y, c, turn) {
  const { D } = P, r = 1.05, cs = Math.cos(turn), sn = Math.sin(turn), at = (a, h, f) => [x + a * cs + f * sn, y + h, P.z(u) + f * cs - a * sn], n = 6, m = 4, p = (i, j) => { const t = Math.PI * i / n, k = Math.cos((j / m - .28) * 1.55); return at(Math.cos(t) * r * k, Math.sin(t) * 1.15 * k + .01, (j / m - .5) * 1.9); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)], k = mul(c, i % 2 ? 1 : .82); D.quad(q[3], q[2], q[1], q[0], W.PLAIN, k); D.quad(q[0], q[1], q[2], q[3], W.PLAIN, mul(k, .45)); }
}
function mat(P, x, u, y, w, l, c) { const { D } = P, z = P.z(u), n = 6; for (let i = 0; i < n; i++) { const a = x - w / 2 + w * i / n; D.quad([a, y, z + l / 2], [a + w / n, y, z + l / 2], [a + w / n, y, z - l / 2], [a, y, z - l / 2], W.PLAIN, i % 2 ? c : hex('#d9d3c4')); } P.box(D, x + w * .2, u, .2, .14, y, y + .26, W.WOOD, hex('#a87a4e')); D.rod([x - w * .2, y, z], [x - w * .2, y + .24, z], .045, W.PLAIN, hex('#3f7f8c'), 6); }
// round posts with a rope from one to the next
function ropes(P, a, b, s, o = {}) {
  const { D } = P, gap = o.gap || 2.3, off = o.off ?? .45; let p = null; for (let u = a; u <= b + .01; u += gap) { const x = X(u) + s * (HWAY(u) + off), y = o.y ? o.y(u) : ground(x, u), z = P.z(u), h = .72 + (P.r() - .5) * .05; D.rod([x, y - .1, z], [x, y + h, z], .065, W.WOOD, mul(C.beam, .8 + P.r() * .5), 6); D.disc(x, y + h, z, .065, W.WOOD, C.plank, 6); const q = [x, y + h - .1, z]; if (p) { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .13, (p[2] + q[2]) / 2]; D.rod(p, m, .02, W.PLAIN, C.rope, 4); D.rod(m, q, .02, W.PLAIN, C.rope, 4); } p = q; }
}
const AZ = [2, 3];
// a drift of azaleas or a clipped bush
function bush(P, x, u, r, k = 2, o = {}) { const y = o.y ?? ground(x, u); P.L.dome(x, y + r * .1, P.z(u), r * 1.15, r * (o.h || .72), r * 1.15, o.n || 14, k, r * .85, P.r, { tint: o.tint || [1.05, 1.05, 1.05], seg: 7, ring: 2 }); }
const tulip = ['#c4342c', '#e0a52a', '#d8602e', '#c65a86', '#e6dccb'].map(v => hex(v));
function tulips(P, x0, x1, u0, u1, yf, n) { const { D } = P, r = P.r; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), u = lerp(u0, u1, r()), y = yf(x, u), h = .3 + r() * .14, z = P.z(u), c = tulip[Math.floor(noise(x * .6 + 3, u * .25) * 4.99)]; D.rod([x, y, z], [x, y + h, z], .008, W.PLAIN, hex('#5d8a3a'), 3); D.rod([x, y + h - .02, z], [x, y + h + .07, z], .03, W.PLAIN, mul(c, .8 + r() * .4), 5, .042); D.quad([x - .07, y, z + .02], [x + .02, y, z + .02], [x + .05, y + h * .7, z + .02], [x + .03, y + h * .7, z + .02], W.PLAIN, hex('#4f7f38')); } }
const weeds = (F, P, a, b, n, o = {}) => { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, r()), s = r() < .5 ? -1 : 1, q = HWAY(u) + (o.in ?? .5) + r() * r() * (o.w || 7), x = X(u) + s * q; if (wetness(x, u) > -.9 || over(u) && q < HWAY(u) + 1) continue; const t = .7 + r() * .4, fl = r() < (o.fl ?? .16); F.tuft(x, ground(x, u) - .02, P.z(u), .4 + r() * .5, (o.h || .3) * (.7 + r() * .8), fl ? 4 + Math.floor(r() * 2) : Math.floor(r() * 4), fl ? [t, t, t] : [t * .82, t, t * .46], r() * 3.14, (r() - .5) * .16); } };
// reeds out of the water beside the deck
const reeds = (F, P, a, b, n, x0, w, h) => { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, r()), s = r() < .5 ? -1 : 1, x = X(u) + s * (x0(u) + r() * r() * w), q = wetness(x, u); if (q < -.4) continue; const t = .62 + r() * .4, dry = r() < .22; const H = h * (.5 + r() * .62); F.tuft(x, WY - .1, P.z(u), H * (.75 + r() * .4), H, dry ? 6 : Math.floor(r() * 4), dry ? [t, t * .95, t * .74] : [t * .66, t * .9, t * .4], r() * 3.14, (r() - .5) * .25); } };
const shoreReeds = (F, P, a, b, n) => { const r = P.r; for (let i = 0; i < n * 3; i++) { const u = lerp(a, b, r()), x = -46 + r() * 78, q = wetness(x, u); if (q < -.9 || q > 1.5 || Math.abs(x - X(u)) < HWAY(u) + 1.2 || noise(x * .16, u * .16 + 4) < .55) continue; const t = .6 + r() * .4, H = .7 + r() * 1; F.tuft(x, WY - .1, P.z(u), H * (.8 + r() * .5), H, r() < .2 ? 6 : Math.floor(r() * 4), [t * .68, t * .9, t * .42], r() * 3.14, (r() - .5) * .25); } };
// lily pads in rafts, here and there one in flower
function lilies(P, a, b, n) {
  const r = P.r, L = []; for (let k = 0; k < n; k++) { const cu = lerp(a, b, r()), cx = (r() < .5 ? -1 : 1) * (HWAY(cu) + 1.6 + r() * 9); for (let i = 0, m = 6 + r() * 9; i < m; i++) { const t = r() * TAU, q = Math.sqrt(r()) * 1.9, x = cx + Math.cos(t) * q, u = cu + Math.sin(t) * q * 1.3; if (wetness(x, u) > .3 && Math.abs(x - X(u)) > HWAY(u) + .7) L.push([x, u, .55 + r() * .7, r() * 6.28, r()]); } }
  const D = P.D; for (const [x, u, k, t, v] of L) { const z = P.z(u), y = WY + .02 + v * .01, c = [.05 + v * .06, .15 + v * .09, .03 + v * .02], k0 = D.p.length / 3; D.vert(x, y, z, 0, 1, 0, c, .5, .5, 0); for (let i = 0; i <= 8; i++) { const q = t + .3 + i / 8 * 5.7; D.vert(x + Math.cos(q) * k * .34, y, z - Math.sin(q) * k * .34, 0, 1, 0, c, .5, .5, 0); } for (let i = 0; i < 8; i++) D.i.push(k0, k0 + 1 + i, k0 + 2 + i);
    if (v > .9) for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, q2 = q + .7; D.quad([x, y + .02, z], [x + Math.cos(q) * .13, y + .13, z + Math.sin(q) * .13], [x + Math.cos((q + q2) / 2) * .09, y + .19, z + Math.sin((q + q2) / 2) * .09], [x + Math.cos(q2) * .13, y + .13, z + Math.sin(q2) * .13], W.PLAIN, hex('#e3a8bd')); D.quad([x + Math.cos(q2) * .13, y + .13, z + Math.sin(q2) * .13], [x + Math.cos((q + q2) / 2) * .09, y + .19, z + Math.sin((q + q2) / 2) * .09], [x + Math.cos(q) * .13, y + .13, z + Math.sin(q) * .13], [x, y + .02, z], W.PLAIN, hex('#d98fab')); } }
}
// carp just under the water, going round slowly; ducks
let FISH = null; const fishGeo = () => FISH || (FISH = (() => { const g = new THREE.BufferGeometry(), S = [[-.3, .012], [-.2, .05], [-.02, .075], [.12, .055], [.24, .018]], p = [], I = []; for (const [z, w] of S) p.push(-w, 0, z, 0, .02, z, w, 0, z); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const o = p.length / 3; p.push(0, .005, .22, -.09, 0, .38, .09, 0, .38); I.push(o, o + 1, o + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.shared = 1; return g; })());
const FM = new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide });
function carp(P, spots) {
  const n = spots.length, m = new THREE.InstancedMesh(fishGeo(), FM, n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), r = P.r, st = spots.map(() => [r() * 6.28, .5 + r() * 1.1, .25 + r() * .3, 1 + r() * .8]); spots.forEach((_, i) => m.setColorAt(i, c.set(['#d8682a', '#e0ddd2', '#c94a24', '#3c4038', '#d98a3a'][Math.floor(r() * 5)]))); m.receiveShadow = true; let t = 0;
  const go = dt => { t += dt; spots.forEach(([x, u], i) => { const [a, R0, v, k] = st[i], w = a + t * v; m.setMatrixAt(i, M4.compose(p.set(x + Math.cos(w) * R0, WY + .012, P.z(u) + Math.sin(w) * R0 * 1.6), q.setFromAxisAngle(up, -w + Math.sin(t * 5 + i) * .12 + Math.PI), s.set(k, 1, k))); }); m.instanceMatrix.needsUpdate = true; }; go(0); m.computeBoundingSphere(); m.boundingSphere.radius += 3; P.add.push(m); P.tick((u, dt) => go(dt));
}
const BM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
function ducks(P, l, heron) { const g = birdGeo(heron); g.userData.shared = 1; const m = new THREE.InstancedMesh(g, BM, l.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(); let t = 0; const go = dt => { t += dt; l.forEach(([x, u, yaw, k = 1.3], i) => { const w = heron ? 0 : t * .16 + i; m.setMatrixAt(i, M4.compose(p.set(x + Math.sin(w) * .8, (heron ? WY - .12 : WY - .02) + (heron ? 0 : Math.sin(t * 2 + i) * .012), P.z(u) + Math.cos(w * .8) * .8), q.setFromAxisAngle(up, yaw + (heron ? Math.sin(t * .3 + i) * .3 : -w)), s.setScalar(k))); }); m.instanceMatrix.needsUpdate = true; }; go(0); m.computeBoundingSphere(); m.boundingSphere.radius += 2; m.castShadow = false; P.add.push(m); P.tick((u, dt) => go(dt)); }

/* ---------- the roof the rider comes from ---------- */
function lastRoof(P) {
  const { K, H, D } = P, wall = hex('#b8a48c'); P.floor(-.05, 4.6, -9, 9, 12.02, G.GRAIN, hex('#8c9a86')); H.box(-9, 9, 11.4, 12.02, P.z(5), P.z(4.6), W.CONC, HC.conc, 'FBTD'); P.floor(4.55, 5, -9, 9, 12.03, G.GRAIN, HC.conc);
  for (const s of [-1, 1]) { H.box(s > 0 ? 4.7 : -9, s > 0 ? 9 : -4.7, 12, 12.95, P.z(5), P.z(4.72), W.STUCCO, wall, 'FBRLT'); H.box(s > 0 ? 4.6 : -9.1, s > 0 ? 9.1 : -4.6, 12.95, 13.04, P.z(5.06), P.z(4.66), W.PLAIN, HC.coping, 'FBRLT'); P.wall(0, 5, s * 9, 0, 13, -s, W.STUCCO, wall); P.wall(0, 4.7, s * 8.8, 12, 13, s, W.STUCCO, wall); P.hard(s * 6.9, 4.85, 2.2, .2, 12, 13); }
  // its back: windows, balconies, pipes: what somebody in the park sees behind the rider
  H.quad([9, 0, P.z(5)], [-9, 0, P.z(5)], [-9, 12, P.z(5)], [9, 12, P.z(5)], W.STUCCO, wall); for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const x = -6.6 + i * 4.4, y = .9 + f * 2.9, z = P.z(5) - .03; H.quad([x + 1, y, z], [x - 1, y, z], [x - 1, y + 1.5, z], [x + 1, y + 1.5, z], KIT.PANE, [1, 1, 1], [.006, .49, .244, .49, .244, .01, .006, .01]); D.box(x - 1.1, x + 1.1, y - .1, y, z - .14, z, W.PLAIN, HC.coping, 'BTD'); }
  // two planks out over the edge, a strip of yellow
  for (const x of [-1.5, 1.5]) P.box(D, x, 4.9, 1.3, .7, 12.03, 12.1, W.WOOD, HC.wood, 'FBRLT'); for (let i = 0; i < 10; i++) P.floor(4.1, 4.3, -4.5 + i * .9, -4.05 + i * .9, 12.045, G.GRAIN, hex('#d8ac2c'));
}
/* ---------- the pieces ---------- */
const pinkTree = (P, x, u, sy, s = 1, hard) => { const t = GR.tree(P, x, u, ground(x, u), { lm: GR.PINK(), type: Math.floor(P.r() * 2), s, hard }); if (sy) t.userData.tree.sy = sy; return t; };
const belt = (P, a, b, x0, x1, n, o = {}) => { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, (i + r()) / n), x = lerp(x0, x1, r()); if (wetness(x, u) > -1.5) continue; const k = r(); GR.tree(P, x, u, ground(x, u), { s: .95 + r() * .35, type: Math.floor(r() * (o.gink ? 5 : 3)), lm: k < (o.pink || 0) ? GR.PINK() : k < (o.pink || 0) + (o.maple || 0) ? GR.MAPLE() : k > 1 - (o.fresh || 0) ? GR.FRESH() : undefined }); } };

function leapOff(P) {
  const r = P.r; lastRoof(P); lawns(P, 5, 62);
  // the path at the hill's foot, and the trees in blossom the rider flies over
  P.floor(14, 17, -60, 60, 3.44, G.WEAVE, C.slab, 1.5);
  for (const [x, u, sy] of [[-2.6, 10.5, .74], [2.2, 12, .78], [-.4, 21, .82], [4.4, 20.5, .8], [-4.6, 22, .84], [.8, 26.5, .62]]) pinkTree(P, x, u, sy);
  for (const [x, u, sy] of [[-7.4, 11.5, 1.05], [7.6, 10, 1.15], [-9.6, 21, 1.2], [9.4, 23, 1.1], [-13, 12, 1], [14, 12.5, 1.1], [-15, 23, 1.05], [16, 24, 1.2], [-20, 11, 1.1], [21, 11, 1], [-22, 24, 1.2], [23, 25, 1], [-8.2, 31, .8], [8.6, 32, .86]]) pinkTree(P, x, u, sy);
  belt(P, 8, 62, -72, -30, 12, { pink: .4, fresh: .4 }); belt(P, 6, 62, 32, 72, 16, { pink: .25, fresh: .35, maple: .1 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const u = 28 + i * 3.8 + r() * 1.5, x = s * (HWAY(u) + 2 + r() * 1.6 + (i % 3) * .8); bush(P, x, u, .75 + r() * .5, AZ[Math.floor(noise(u * .2, s) * 2)]); }
  // the hill's top: a great old tree on the right, a swing seat under it; tents in the grass, somebody's kite
  GR.tree(P, 10.4, 47, ground(10.4, 47), { bg: 0, type: 0, s: 1.3 }).userData.tree.sy = 1.35; tent(P, -10.5, 50, ground(-10.5, 50), hex('#2f8f96'), 1.1); tent(P, 13.6, 56, ground(13.6, 56), hex('#d8822e'), -1.3); mat(P, -8.4, 53.4, ground(-8.4, 53.4) + .06, 1.8, 1.5, hex('#b8453a')); mat(P, 11.4, 53, ground(11.4, 53) + .08, 1.8, 1.6, hex('#3a6c96'));
  ropes(P, 43, 61.5, 1); ropes(P, 43, 61.5, -1);
  GR.herbs(P, F => { weeds(F, P, 30, 62, 420, { h: .34, w: 8, fl: .24 }); weeds(F, P, 40, 62, 420, { h: .62, w: 2.6, in: .3, fl: .3 }); });
  GR.motes(P, { n: 160, x0: -16, x1: 16, y0: 3.6, y1: 13.5, u0: 7, u1: 62, col: [hex('#f3cdd6'), hex('#f8e4e6'), hex('#e9b0c0')], size: .1, fall: .7, drift: .8 });
}
function crests(P) {
  const r = P.r; lawns(P, 62, 116); ropes(P, 62, 100, 1); ropes(P, 62, 100, -1);
  belt(P, 62, 116, -74, -40, 9, { fresh: .4, pink: .2 }); belt(P, 62, 116, 26, 72, 20, { pink: .2, fresh: .3, maple: .12 });
  for (const [x, u, h, l] of [[-7.6, 70, 11, 1.2], [8.1, 77, 12.5, -1.4], [-8.8, 89, 12, 1], [9.6, 93, 10, -.6], [12.5, 68, 12, .5], [-13, 96, 11, .4]]) { GR.pine(P, x, ground(x, u), u, h, { lean: l, pads: 6, wide: 1.15, bend: 1.3 }); if (Math.abs(x) < 8.4) P.hard(x, u, .28, .28, ground(x, u), ground(x, u) + 5, 'tree'); }
  // forsythia tumbling down the bank, the first of the lawns by the pond
  for (let i = 0; i < 16; i++) { const u = 64 + i * 3.1 + r() * 1.6, s = noise(u * .1, 5) > .5 ? 1 : -1, x = X(u) + s * (HWAY(u) + 2.6 + r() * 2.2); bush(P, x, u, .8 + r() * .5, 1, { tint: [3.6, 2.3, .25], h: .8 }); }
  for (const [x, u, c, t] of [[-12, 84, '#c8503a', .9], [-16, 78, '#e0b33a', 1.4], [15, 86, '#3f78a8', -1.2], [18, 99, '#5b9a58', -1.5]]) { tent(P, x, u, ground(x, u), hex(c), t); mat(P, x + (x < 0 ? 2.3 : -2.3), u + .6, ground(x + (x < 0 ? 2.3 : -2.3), u + .6) + .07, 1.9, 1.7, hex(['#a84a3e', '#3f6f92', '#6d8f4c'][Math.floor(r() * 3)])); }
  tulips(P, X(104) - HWAY(104) - 3.4, X(104) - HWAY(104) - .9, 100, 114, ground, 90); tulips(P, X(106) + HWAY(106) + .9, X(106) + HWAY(106) + 3.6, 100, 114, ground, 100);
  GR.herbs(P, F => { weeds(F, P, 62, 116, 560, { h: .36, w: 8, fl: .26 }); weeds(F, P, 62, 114, 760, { h: .62, w: 2.6, in: .3, fl: .3 }); });
  kite(P, -26, 96, 24); frisbee(P, -13.5, 104, -19.5, 109);
}
function kite(P, x, u, h) { const g = new THREE.Group(), K = new KIT.Kit(KIT.WT), c = [hex('#d8432f'), hex('#f0c23a'), hex('#2f7fb8')]; K.quad([-.9, 0, 0], [0, -1.3, 0], [.9, 0, 0], [0, .8, 0], KIT.CLOTH, [c[0], c[1], c[0], c[2]]); K.quad([0, .8, -.01], [.9, 0, -.01], [0, -1.3, -.01], [-.9, 0, -.01], KIT.CLOTH, [c[2], c[0], c[1], c[0]]); for (let i = 0; i < 9; i++) { const q = c[i % 3], y = -1.4 - i * .42, a = Math.sin(i * .9) * .25, b = Math.sin((i + 1) * .9) * .25; K.quad([a - .09, y, 0], [a + .09, y, 0], [b + .09, y - .4, 0], [b - .09, y - .4, 0], KIT.CLOTH, q); K.quad([a + .09, y, -.01], [a - .09, y, -.01], [b - .09, y - .4, -.01], [b + .09, y - .4, -.01], KIT.CLOTH, q); }
  g.add(K.mesh(KIT.M.wall, false, false)); g.scale.setScalar(1.5); P.stand(g, x, h, u); let t = 0; P.tick((_, dt) => { t += dt; g.position.x = x + Math.sin(t * .5) * 2.4; g.position.y = h + Math.sin(t * .8) * 1.1; g.rotation.z = Math.sin(t * .9) * .35; g.rotation.y = Math.sin(t * .37) * .5; }); }
function frisbee(P, x0, u0, x1, u1) { const K = new KIT.Kit(KIT.WT); K.disc(0, .03, 0, .24, W.PLAIN, hex('#e8e24a'), 12); K.rod([0, 0, 0], [0, .03, 0], .24, W.PLAIN, hex('#c9c23a'), 12); const m = K.mesh(KIT.M.wall, false, false); m.scale.setScalar(1.7); P.add.push(m); let t = 0; P.tick((_, dt) => { t += dt; const q = (t / 2.2) % 2, k = q < 1 ? q : 2 - q; m.position.set(lerp(x0, x1, k), ground(lerp(x0, x1, k), lerp(u0, u1, k)) + 1.3 + Math.sin(k * Math.PI) * 1.4, P.z(lerp(u0, u1, k))); m.rotation.z = .2; }); }
const PETAL = () => GR.litter('petal', ['#f0c9d2', '#f6dfe3', '#e6aebd', '#fbf0f0'], 1500, 3.4, 2.1), NEEDLE = () => GR.litter('needle', ['#a8784a', '#8a5f38', '#c09a5c', '#6f4c30'], 2600, 6, .9);
function track(P, a, b) {   // the path round the pond: brown rubber to run on, on the water's side a strip of paving; white lines, kerbs, petals blown together at the edge
  const y = u => Y(u) + .012, l = u => X(u) - HWAY(u) - .4, m = u => X(u) - HWAY(u) + 1.5, q = u => X(u) + HWAY(u) + .4; P.floor(a, b, l, m, y, G.WEAVE, C.side, 2.5); P.floor(a, b, m, q, y, G.ASPH, C.track, 2.5);
  for (const s of [-1, 1]) { P.floor(a, b, u => X(u) + s * (HWAY(u) + .3) - .1, u => X(u) + s * (HWAY(u) + .3) + .1, u => y(u) + .045, G.GRAIN, C.kerb, 2.5); P.wall(a, b, u => X(u) + s * (HWAY(u) + .2), u => y(u), u => y(u) + .045, s, W.PLAIN, C.kerb, P.H, 2.5); }
  for (const o of [u => m(u) + .1, u => X(u) + HWAY(u) - .25]) P.floor(a, b, u => o(u) - .04, u => o(u) + .04, u => y(u) + .006, G.GRAIN, C.line, 2.5); P.floor(a, b, u => m(u) - .07, u => m(u) + .03, u => y(u) + .01, G.GRAIN, C.kerb, 2.5);
  for (let u = a + 1; u < b - 2; u += 5) P.floor(u, u + 2.5, v => X(v) + 1.3, v => X(v) + 1.38, v => y(v) + .006, G.GRAIN, C.line, 2.5);
  const us = steps(a, b, 2.5), yy = (x, u) => y(u) + .004; GR.strip(P, PETAL(), us, [u => X(u) + HWAY(u) + .2, u => X(u) + HWAY(u) - 3.4], yy, 3.4, .008); GR.strip(P, PETAL(), us, [u => X(u) - HWAY(u) - .2, u => X(u) - HWAY(u) + 1.7], yy, 2.6, .008);
}
// a tree in blossom that holds a bough over the way
const over_ = (P, x, u, sy = 1.05, s = 1.15) => pinkTree(P, x, u, sy, s, 1);
function bend(P) {
  const { D } = P, r = P.r; lawns(P, 116, 162); track(P, 116, 162); benches(P, 116, 162);
  belt(P, 116, 162, 24, 70, 22, { pink: .22, fresh: .3, maple: .12 }); for (const [x, u, y] of [[7.3, 122.5, 1.05], [7.6, 131, 1.15], [9.8, 137, 1], [7.4, 145, 1.1], [7.2, 154.5, 1]]) over_(P, x, u, y);
  for (const u of [126, 148]) lampPost(P, X(u) + HWAY(u) + .95, u, ground(HWAY(u) + .95, u));
  for (let i = 0; i < 15; i++) { const u = 118 + i * 3 + r(), x = HWAY(u) + 2.1 + r() * 1.3; bush(P, x, u, .62 + r() * .4, AZ[Math.floor(noise(u * .12, 9) * 2)]); }
  tulips(P, 6.1, 7, 117, 160, ground, 170);
  tent(P, 15.5, 130, ground(15.5, 130), hex('#7a9a3a'), -1.3); mat(P, 13, 131, ground(13, 131) + .06, 1.9, 1.6, hex('#a84a3e')); tent(P, 18, 147, ground(18, 147), hex('#b0486a'), -1.5);
  GR.herbs(P, F => { weeds(F, P, 116, 162, 420, { h: .24, w: 6, in: .55, fl: .12 }); shoreReeds(F, P, 116, 162, 130); });
  ducks(P, [[-17, 150, 1], [-18.2, 151.4, 2], [-16.4, 152.6, 2.6], [-24, 138, 0]]); lilies(P, 132, 162, 5);
}
const ROWS = [[127, 33], [168, 28]];   // the rows of benches along the shore: from, how long
function benches(P, a, b) { for (const [u0, l] of ROWS) for (let u = u0 + .95; u < u0 + l; u += 2.06) if (u >= a && u < b) { const x = X(u) - HWAY(u) - .5; bench(P, x, u, ground(x, u) + .01, -1); P.hard(x - .2, u, .26, .92, Y(u) - .1, Y(u) + .82); } }
function shore(P) {
  const r = P.r; lawns(P, 162, 206); track(P, 162, 204); benches(P, 162, 206);
  belt(P, 162, 206, 26, 70, 18, { pink: .2, fresh: .35, maple: .1 }); over_(P, 7.4, 164, 1.1); over_(P, 7.3, 173, 1); over_(P, 7.6, 182.5, 1.1); lampPost(P, X(178) + HWAY(178) + .95, 178, ground(HWAY(178) + .95, 178)); GR.flock(P, 9, [-70, 17, 330], [60, 24, 215], 21);
  GR.willow(P, -8.6, ground(-8.6, 165), 165, 8.4, 3.8, [1.35, 1.5, .55], { lean: -.8, low: (x) => x > -6.4 ? 3 : .4 }); GR.willow(P, 9.6, ground(9.6, 194), 194, 9, 4.4, [1.3, 1.45, .5], { lean: -.6, low: x => x < 6 ? 3.1 : 1 });
  for (let i = 0; i < 11; i++) { const u = 163 + i * 3.4 + r(), x = HWAY(u) + 2 + r() * 1.4; bush(P, x, u, .6 + r() * .45, AZ[Math.floor(noise(u * .12, 9) * 2)]); }
  // a board with the park's plan where the deck begins
  { const { D, H } = P, x = 5.4, u = 201, z = P.z(u), y = ground(x, u); for (const e of [-.7, .7]) H.box(x + e - .05, x + e + .05, y - .1, y + 2.1, z - .05, z + .05, W.WOOD, C.beam, 'FBRL'); H.box(x - .85, x + .85, y + .95, y + 1.95, z - .04, z + .04, W.PLAIN, hex('#e6e2d4'), 'FBRLT'); H.box(x - .95, x + .95, y + 2.05, y + 2.13, z - .22, z + .22, W.WOOD, C.plank2, 'FBRLTD'); D.box(x - .75, x + .75, y + 1.05, y + 1.85, z + .04, z + .05, W.PLAIN, hex('#7fa06a'), 'F'); D.box(x - .3, x + .35, y + 1.2, y + 1.65, z + .05, z + .056, W.PLAIN, hex('#4f8fae'), 'F'); P.hard(x, u, .85, .1, y, y + 2.1); }
  GR.herbs(P, F => { weeds(F, P, 162, 203, 330, { h: .24, w: 6, in: .55, fl: .14 }); shoreReeds(F, P, 162, 206, 140); });
  ducks(P, [[-13, 184, 2], [-14, 185.5, 2.4], [-21, 176, 0]]); lilies(P, 170, 206, 6);
}
// planks from a to b, its edge beams and the piles under it
function deck(P, a, b, o = {}) {
  const { K, H } = P, r = P.r, st = o.step || 1.15; for (let u = a; u < b - .01; u += st) { const v = Math.min(b, u + st), w0 = HWAY(u) + .22, w1 = HWAY(v) + .22, p = [[X(u) - w0, Y(u) + .02, P.z(u)], [X(u) + w0, Y(u) + .02, P.z(u)], [X(v) + w1, Y(v) + .02, P.z(v)], [X(v) - w1, Y(v) + .02, P.z(v)]], t = 1.2, s = r(); K.quad(...p, G.PLANK, mul(blend(C.plank, C.plank2, r() * .8), .85 + r() * .3), p.flatMap(q => [(q[2] - K.shift) / t, q[0] / t / 2 + s]));
    for (const e of [-1, 1]) { const x0 = X(u) + e * w0, x1 = X(v) + e * w1, i = .16; K.quad(...(e > 0 ? [[x0 - i, Y(u) + .1, P.z(u)], [x0, Y(u) + .1, P.z(u)], [x1, Y(v) + .1, P.z(v)], [x1 - i, Y(v) + .1, P.z(v)]] : [[x0, Y(u) + .1, P.z(u)], [x0 + i, Y(u) + .1, P.z(u)], [x1 + i, Y(v) + .1, P.z(v)], [x1, Y(v) + .1, P.z(v)]]), G.PLANK, C.beam); } }
  for (const e of [-1, 1]) { const x = u => X(u) + e * (HWAY(u) + .22); P.wall(a, b, x, u => Y(u) - .3, u => Y(u) + .1, -e, W.WOOD, C.plank2, H, 2.5); P.wall(a, b, u => x(u) - e * .16, u => Y(u) + .02, u => Y(u) + .1, e, W.WOOD, C.plank, H, 2.5); }
  for (let u = a + 1; u < b; u += 3.4) for (const e of [-1, 1]) { const x = X(u) + e * (HWAY(u) + .05); H.rod([x, -.9, P.z(u)], [x, Y(u) - .02, P.z(u)], .1, W.WOOD, mul(C.beam, .7), 6); }
}
function reedDeck(P) {
  const { H, D } = P, r = P.r; lawns(P, 206, 252); deck(P, 203.6, 230, {}); deck(P, 243, 252.4, {}); ropes(P, 204.5, 229.6, -1, { off: .14, y: u => Y(u) + .08 }); ropes(P, 204.5, 229.6, 1, { off: .14, y: u => Y(u) + .08 }); ropes(P, 243.4, 251, -1, { off: .14, y: u => Y(u) + .08 }); ropes(P, 243.4, 251, 1, { off: .14, y: u => Y(u) + .08 });
  // where planks are missing: stepping stones, and over them jets that cross from both sides
  for (const [x, u, k] of [[-1.3, 232.6, .75], [1.2, 233.8, .7], [-.4, 235.6, .85], [1.5, 236.9, .7], [-1.5, 238, .8], [.4, 239.5, .85], [-1.1, 241.2, .7], [1.5, 241.6, .72]]) { const n = 9, y = .06 + r() * .08, z = P.z(u), c = mul(C.granite, .75 + r() * .3); H.rod([x, -.6, z], [x, y, z], k * .92, W.STONE, mul(c, .6), n, k * .86); H.disc(x, y, z, k * .86, W.CONC, c, n); }
  H.box(-HWAY(230) - .22, HWAY(230) + .22, -.1, .52, P.z(230.1), P.z(229.9), W.WOOD, C.plank2, 'FB'); H.box(-HWAY(243) - .22, HWAY(243) + .22, -.1, .52, P.z(243.1), P.z(242.9), W.WOOD, C.plank2, 'FB');
  GR.flowing(P); for (const [i, u] of [232.5, 235, 237.5, 240, 242.5].entries()) for (const e of [-1, 1]) { const x = e * (4.5 + (i % 2) * .25), vy = 9.6 + (i % 2) * .8, t = 1.86; GR.jet(P, [x, WY, P.z(u + e * .5)], [-e * 4.6, vy, 0], t, .3, 8); H.rod([x, -.4, P.z(u + e * .5)], [x, .04, P.z(u + e * .5)], .05, W.PLAIN, HC.zinc, 5); }
  belt(P, 206, 252, 36, 72, 16, { pink: .15, fresh: .4 }); belt(P, 206, 252, -76, -52, 9, { fresh: .4, pink: .2 });
  GR.herbs(P, F => { reeds(F, P, 206, 231, 330, u => HWAY(u) + .55, 4, 1.9); reeds(F, P, 243, 252, 90, u => HWAY(u) + .55, 4, 1.7); shoreReeds(F, P, 206, 252, 170); }, 100);
  carp(P, [[-1.8, 234, 1], [1.4, 235.4], [2.6, 239], [-2.7, 240], [.2, 237.4], [-5.5, 246], [5.4, 247], [4.8, 221], [-5.2, 218], [-3.2, 236], [3.3, 233]]); lilies(P, 206, 252, 15); ducks(P, [[8, 244, 1], [9.2, 245.4, 1.6], [-11, 228, 2]]); ducks(P, [[6.2, 214, -1.9, 1.05], [-9, 247, 1.2, 1.1]], true);
}
/* ---------- the arched bridge, the fountain beside it, the land beyond ---------- */
function bridge(P) {
  const { K, H, D } = P, r = P.r; lawns(P, 252, 308);
  const a = 252, b = 280, st = 1, hw = u => HWAY(u) + .5, under = u => Math.min(Y(u) - .28, -.9 + 3 * Math.sqrt(Math.max(0, 1 - ((u - 266) / 9.6) ** 2)));
  P.floor(a, b, u => X(u) - HWAY(u) - .1, u => X(u) + HWAY(u) + .1, u => Y(u) + .02, G.SETT, hex('#b3aca0'), st);
  for (const e of [-1, 1]) { const x = u => X(u) + e * hw(u), i = u => x(u) - e * .42; P.floor(a, b, e > 0 ? i : x, e > 0 ? x : i, u => Y(u) + .16, G.GRAIN, C.granite, st); P.wall(a, b, i, u => Y(u) + .02, u => Y(u) + .16, e, W.STONE, C.granite, H, st); P.wall(a, b, x, under, u => Y(u) + .16, -e, W.STONE, mul(C.granite, .95), H, st);
    // the ring of stones round the arch, a shade paler and proud of the wall
    for (let k = 0; k < 15; k++) { const t0 = Math.PI * k / 15, t1 = Math.PI * (k + 1) / 15, p = (t, q) => [266 - Math.cos(t) * (9.6 + q * .5), -.9 + Math.sin(t) * (3 + q * .5)], A = p(t0 + .015, 0), B = p(t1 - .015, 0), C1 = p(t1 - .015, 1), D1 = p(t0 + .015, 1), X1 = x(266) + e * .05, z = v => P.z(v), c = mul(hex('#c3bcae'), .85 + r() * .25); if (Math.min(A[1], B[1]) < -.6) continue; const q = [[X1, A[1], z(A[0])], [X1, B[1], z(B[0])], [X1, C1[1], z(C1[0])], [X1, D1[1], z(D1[0])]]; e > 0 ? H.quad(...q, W.STONE, c) : H.quad(q[1], q[0], q[3], q[2], W.STONE, c); }
    // red posts and rails
    const xr = u => x(u) - e * .2; for (let u = a + .5; u < b; u += 1.35) { const z = P.z(u), X0 = xr(u), y = Y(u) + .14, big = Math.abs((u - a - .5) / 1.35 % 4) < .01; H.box(X0 - .06, X0 + .06, y, y + (big ? 1.12 : .92), z - .06, z + .06, W.PLAIN, C.lacquer, 'FBRL'); if (big) { D.box(X0 - .09, X0 + .09, y + 1.12, y + 1.18, z - .09, z + .09, W.PLAIN, hex('#3d5a50'), 'FBRLT'); D.rod([X0, y + 1.18, z], [X0, y + 1.32, z], .06, W.PLAIN, hex('#c09a3c'), 6, .02); } }
    for (const [h, t] of [[1.0, .055], [.62, .035], [.3, .035]]) for (let u = a + .5; u < b - 1; u += 1.35) { const v = Math.min(u + 1.35, b - .4); (h > .9 ? H : D).rod([xr(u), Y(u) + .04 + h, P.z(u)], [xr(v), Y(v) + .04 + h, P.z(v)], t, W.PLAIN, h > .9 ? C.lacquer : hex('#36695b'), 5); }
    for (let u = a + 2; u < b; u += 4) P.hard(xr(u), u, .06, 2, Y(u), Y(u) + .98); }
  P.roof(258, 274, u => X(u) - hw(u), u => X(u) + hw(u), under, W.STONE, mul(C.granite, .7), st);
  // the fountain: a ring of jets and a tall one, off to the left
  GR.flowing(P); const fx = -13.5, fu = 267, fz = P.z(fu); H.rod([fx, -.5, fz], [fx, .12, fz], 1.5, W.STONE, C.granite, 14); H.disc(fx, .12, fz, 1.5, W.CONC, C.granite, 14); for (let i = 0; i < 4; i++) { const t = i * 1.57 + .4; GR.jet(P, [fx, .1, fz], [Math.cos(t) * 1.1, 13.2, Math.sin(t) * 1.1], 2.55, .85, 9); } for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; GR.jet(P, [fx + Math.cos(t) * 1.3, .1, fz + Math.sin(t) * 1.3], [Math.cos(t) * 2.5, 6.4, Math.sin(t) * 2.5], 1.32, .28, 6); }
  // over there: the paving from the bridge to the pavilion
  P.floor(280, 308, u => X(u) - HWAY(u) - .5, u => X(u) + HWAY(u) + .5, u => Y(u) + .015, G.WEAVE, C.slab, 2.5);
  for (let u = 284; u < 306; u += 5.4) P.floor(u, u + .5, -HWAY(u) - .5, HWAY(u) + .5, Y(u) + .022, G.SETT, hex('#6f675d')); for (const s of [-1, 1]) for (const u of [286.7, 297.5]) lantern(P, s * (HWAY(u) + 1.15), u);
  GR.strip(P, PETAL(), steps(281, 308, 3), [u => HWAY(u) + .5, u => HWAY(u) - 2], (x, u) => Y(u) + .02, 2.6, .012);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const u = 287 + i * 2.7 + r(), x = s * (HWAY(u) + 1.5 + r() * .8); bush(P, x, u, .55 + r() * .4, s > 0 ? 3 : 2); }
  for (const [x, u, h, l] of [[7.4, 291, 9.5, -1.6], [-8.2, 299, 9, 1.4]]) GR.pine(P, x, ground(x, u), u, h, { lean: l, pads: 6, bend: 2, wide: 1.25 }); for (const [x, u] of [[11, 300], [-13.5, 304], [15, 291]]) GR.tree(P, x, u, ground(x, u), { lm: GR.MAPLE(), type: 1, s: .95 }).userData.tree.sy = .75;
  belt(P, 252, 308, 34, 72, 18, { pink: .15, fresh: .35, maple: .1 }); belt(P, 252, 308, -76, -53, 9, { fresh: .4, pink: .2 });
  GR.herbs(P, F => { weeds(F, P, 284, 308, 200, { h: .26, w: 6, in: .7, fl: .16 }); shoreReeds(F, P, 252, 308, 220); reeds(F, P, 252, 262, 50, u => HWAY(u) + 1.2, 5, 1.5); }); lilies(P, 253, 288, 10); ducks(P, [[-7, 259, 0], [-8, 260.4, .4], [7.4, 277, 2.4]]); ducks(P, [[9.6, 268, 2.6, 1.1]], true);
}
// a lantern of stone (석등)
function lantern(P, x, u) { const { H, D } = P, y = ground(x, u), z = P.z(u), c = C.granite, d = mul(C.granite, .8); H.rod([x, y - .1, z], [x, y + .22, z], .42, W.CONC, d, 8, .34); H.rod([x, y + .22, z], [x, y + 1.15, z], .14, W.CONC, c, 8, .12); H.rod([x, y + 1.15, z], [x, y + 1.34, z], .16, W.CONC, d, 8, .36); H.disc(x, y + 1.34, z, .36, W.CONC, c, 8); H.rod([x, y + 1.34, z], [x, y + 1.72, z], .19, LAMP, hex('#f0dcae'), 6); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; D.rod([x + Math.cos(t) * .2, y + 1.34, z + Math.sin(t) * .2], [x + Math.cos(t) * .2, y + 1.72, z + Math.sin(t) * .2], .04, W.CONC, c, 4); } H.rod([x, y + 1.72, z], [x, y + 1.98, z], .48, W.CONC, d, 8, .1); H.rod([x, y + 1.98, z], [x, y + 2.2, z], .09, W.CONC, c, 6, .02); P.hard(x, u, .3, .3, y, y + 2, 'pole'); }
/* ---------- the pavilion (정자) ---------- */
function pavilion(P) {
  const { K, H, D } = P, r = P.r, u0 = 311, u1 = 327, um = 319, ex = 6.4, eu = 10, yE = 3.9, yR = 7, y0 = Y(um);
  P.floor(308, u0, u => X(u) - HWAY(u) - .5, u => X(u) + HWAY(u) + .5, u => Y(u) + .015, G.WEAVE, C.slab); P.floor(u1, 362, u => X(u) - HWAY(u) - .4, u => X(u) + HWAY(u) + .4, u => Y(u) + .015, G.GRAIN, C.sand, 2.5);
  // its floor of boards inside a frame of granite
  for (let u = u0; u < u1 - .1; u += .8) { const p = [[-4.4, y0 + .03, P.z(u)], [4.4, y0 + .03, P.z(u)], [4.4, y0 + .03, P.z(u + .8)], [-4.4, y0 + .03, P.z(u + .8)]], s = r(); K.quad(...p, G.PLANK, mul(hex('#8a6243'), .8 + r() * .35), p.flatMap(q => [q[2] / 1.2, q[0] / 2.4 + s])); } for (const s of [-1, 1]) P.box(K, s * 4.55, um, .17, (u1 - u0) / 2 + .2, y0 - .1, y0 + .14, G.GRAIN, C.granite, 'FBRLT'); for (const u of [u0, u1]) P.floor(u - .22, u + .22, -4.6, 4.6, y0 + .034, G.GRAIN, C.granite);
  // red columns on their stones, painted beams, the green and the red under the eaves
  const cu = [u0 + .5, u0 + 5.5, u1 - 5.5, u1 - .5]; for (const s of [-1, 1]) for (const u of cu) { const z = P.z(u), x = s * 4.2; H.rod([x, y0, z], [x, y0 + .3, z], .27, W.STONE, C.granite, 9, .22); H.rod([x, y0 + .3, z], [x, y0 + 3.5, z], .165, W.PLAIN, C.lacquer, 10, .155); H.rod([x, y0 + 3.05, z], [x, y0 + 3.35, z], .175, W.PLAIN, C.green, 10); H.rod([x, y0 + 3.3, z], [x, y0 + 3.38, z], .185, W.PLAIN, hex('#c9a24a'), 10); P.hard(x, u, .2, .2, y0, y0 + 3.6, 'pole'); D.box(x - .12 - (s > 0 ? .5 : 0), x + .12 + (s < 0 ? .5 : 0), y0 + 3.36, y0 + 3.62, z - .1, z + .1, W.PLAIN, C.green, 'FBRLTD'); }
  for (const s of [-1, 1]) { P.box(H, s * 4.2, um, .13, 7.6, y0 + 3.5, y0 + 3.82, W.PLAIN, C.green, 'FBRLTD'); for (let u = u0 + 1.2; u < u1 - 1; u += 1.25) { P.box(D, s * 4.06, u, .012, .3, y0 + 3.56, y0 + 3.76, W.PLAIN, [hex('#b8432f'), hex('#d8b24a'), hex('#3f6f9a')][Math.floor(r() * 3)], 'RL'); } }
  for (const u of cu) { H.box(-4.3, 4.3, y0 + 3.5, y0 + 3.86, P.z(u) - .13, P.z(u) + .13, W.PLAIN, C.green, 'FBTD'); for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2; D.box(x - .3, x + .3, y0 + 3.57, y0 + 3.78, P.z(u) + .13, P.z(u) + .142, W.PLAIN, i % 2 ? hex('#b8432f') : hex('#d8b24a'), 'F'); D.box(x - .13, x + .13, y0 + 3.62, y0 + 3.73, P.z(u) + .142, P.z(u) + .15, W.PLAIN, hex('#2c5f8a'), 'F'); } }
  // a ceiling of boards and rafters whose ends are painted
  H.quad([-4.2, y0 + 3.95, P.z(u1)], [4.2, y0 + 3.95, P.z(u1)], [4.2, y0 + 3.95, P.z(u0)], [-4.2, y0 + 3.95, P.z(u0)], W.WOOD, hex('#8a5a3a'));
  // the roof: four sides that hang between ridge and eaves, their corners drawn up
  const lift = (x, u) => .75 * (Math.abs(x) / ex) ** 3 * (Math.abs(u - um) / eu) ** 3, N = 10, edge = [[-ex, um - eu], [ex, um - eu], [ex, um + eu], [-ex, um + eu]], rid = [[0, um - 5], [0, um - 5], [0, um + 5], [0, um + 5]], sag = t => t * t * .62 + t * .38;
  const S = (k, a, t) => { const [x0, v0] = edge[k], [x1, v1] = edge[(k + 1) % 4], [p0, w0] = rid[k], [p1, w1] = rid[(k + 1) % 4], ex1 = lerp(x0, x1, a), eu1 = lerp(v0, v1, a), rx = lerp(p0, p1, a), ru = lerp(w0, w1, a), x = lerp(ex1, rx, t), u = lerp(eu1, ru, t); return [x, y0 + lerp(yE + lift(ex1, eu1), yR, sag(t)), P.z(u)]; };
  for (let k = 0; k < 4; k++) { const L = k % 2 ? eu * 2 : ex * 2, m = k % 2 ? 14 : 10; for (let i = 0; i < m; i++) for (let j = 0; j < 5; j++) { const a0 = i / m, a1 = (i + 1) / m, t0 = j / 5, t1 = (j + 1) / 5, q = [S(k, a0, t0), S(k, a1, t0), S(k, a1, t1), S(k, a0, t1)], uv = [a0 * L / 1.1, t0 * 3, a1 * L / 1.1, t0 * 3, a1 * L / 1.1, t1 * 3, a0 * L / 1.1, t1 * 3]; H.quad(...q, W.SEAM, mul(C.tile, .82 + r() * .3), uv); if (j === 0) { const d = v => [v[0], v[1] - .16, v[2]]; H.quad(d(q[0]), d(q[1]), q[1], q[0], W.PLAIN, hex('#3a4044')); } { const d = v => [v[0], v[1] - .18, v[2]]; H.quad(d(q[1]), d(q[0]), d(q[3]), d(q[2]), W.WOOD, hex('#7a4a30')); } } 
    for (let i = 0; i <= m; i++) { const p = S(k, i / m, .015), q = S(k, lerp(i / m, .5, .16), .42); D.rod([p[0], p[1] - .24, p[2]], [q[0], q[1] - .3, q[2]], .06, W.PLAIN, C.green, 5); D.disc && D.box(p[0] - .065, p[0] + .065, p[1] - .31, p[1] - .18, p[2] - .01, p[2] + .01, W.PLAIN, hex('#c9b46a'), 'FB'); } }
  H.rod([0, y0 + yR + .12, P.z(um - 5.4)], [0, y0 + yR + .12, P.z(um + 5.4)], .2, W.PLAIN, mul(C.tile, .8), 7); for (const e of [-1, 1]) { H.box(-.16, .16, y0 + yR + .1, y0 + yR + .62, P.z(um + e * 5.4) - .13, P.z(um + e * 5.4) + .13, W.PLAIN, mul(C.tile, .75), 'FBRLT'); for (const s of [-1, 1]) { let p = [0, y0 + yR + .05, P.z(um + e * 5)]; for (let j = 1; j <= 5; j++) { const t = 1 - j / 5, q = [lerp(s * ex, 0, t), y0 + lerp(yE + .75, yR, sag(t)) + .08, P.z(lerp(um + e * eu, um + e * 5, t))]; H.rod(p, q, .13, W.PLAIN, mul(C.tile, .8), 5); p = q; } } }
  // a low railing with a seat along both sides, lanterns under the beams
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = cu[k] + .3, b = cu[k + 1] - .3, m = (a + b) / 2, h = (b - a) / 2; P.box(D, s * 4.2, m, .05, h, y0 + .78, y0 + .86, W.PLAIN, C.lacquer, 'FBRLTD'); P.box(D, s * 4.02, m, .2, h, y0 + .42, y0 + .47, W.WOOD, hex('#8a6243'), 'FBRLTD'); for (let u = a + .3; u < b; u += .55) P.box(D, s * 4.2, u, .025, .03, y0 + .1, y0 + .8, W.PLAIN, C.lacquer, 'FBRL'); }
  for (const u of [cu[0], cu[2]]) for (const x of [-2.6, 2.6]) { const z = P.z(u) - .5; D.rod([x, y0 + 3.4, z], [x, y0 + 3.6, z], .01, W.PLAIN, C.iron, 3); D.rod([x, y0 + 2.95, z], [x, y0 + 3.4, z], .17, KIT.CLOTH, hex('#c8452f'), 8, .17); D.rod([x, y0 + 2.86, z], [x, y0 + 2.95, z], .1, W.PLAIN, hex('#c09a3c'), 8, .17); }
}
function willows(P) {
  const r = P.r; lawns(P, 308, 362); pavilion(P);
  belt(P, 308, 362, 20, 70, 24, { pink: .2, fresh: .35, maple: .1 }); belt(P, 308, 362, -72, -22, 22, { pink: .15, fresh: .4, maple: .08 });
  const low = x => { const a = Math.abs(x); return Y(345) + (a < 1.7 ? 3 : a < 2.9 ? 2.45 : a < 3.9 ? 1.7 : .6); }; for (const [x, u, k] of [[-6.6, 336, 1], [6.9, 343.5, 1.06], [-6.9, 353, 1.08]]) { GR.willow(P, x, ground(x, u), u, 8.6 * k, 6 * k, [1.4, 1.55, .5], { lean: x < 0 ? 1.4 : -1.4, low, boughs: 13, strands: 13 }); P.hard(x, u, .4, .4, 0, 4, 'tree'); }
  for (const [x, u, t] of [[-15, 331, 1.2], [14, 340, -1.4]]) tent(P, x, u, ground(x, u), hex(x < 0 ? '#d8a03a' : '#3f86a0'), t);
  GR.herbs(P, F => weeds(F, P, 328, 362, 380, { h: .3, w: 7, in: .45, fl: .2 }));
}
function lawnDeer(P) { try { const g = ACT.gorani(); g.traverse(m => { if (m.isMesh && m.geometry.index) { m.geometry = thin(m.geometry, .16, .03); m.geometry.userData.shared = 1; m.castShadow = false; } }); g.rotation.y = -2.2; P.stand(g, -11.5, ground(-11.5, 378), 378); let t = 0; P.tick((u, dt) => { t += dt; if (Math.abs(u - 370) < 90) g.userData.idle && g.userData.idle(t); }); } catch (e) { console.warn('deer', e); } }
/* ---------- the avenue of cedars (메타세쿼이아), the gate, the street ---------- */
function avenue(P) {
  const { K, H, D } = P, r = P.r; lawns(P, 362, 436); lawnDeer(P);
  P.floor(362, 436, u => X(u) - HWAY(u) - .4, u => X(u) + HWAY(u) + .4, u => Y(u) + .015, G.GRAIN, C.sand, 6);
  { const low = x => Y(366) + (Math.abs(x) < 1.7 ? 3 : Math.abs(x) < 2.9 ? 2.45 : 1.6); GR.willow(P, 6.8, ground(6.8, 364), 364, 9, 6, [1.4, 1.55, .5], { lean: -1.4, low, boughs: 12, strands: 12 }); P.hard(6.8, 364, .4, .4, 0, 4, 'tree'); }
  for (const s of [-1, 1]) GR.strip(P, NEEDLE(), steps(362, 436, 6), [u => s * (HWAY(u) + .4), u => s * (HWAY(u) - 1.7)], (x, u) => Y(u) + .02, 2.4, .01);
  for (const s of [-1, 1]) { let k = 0; for (let u = s > 0 ? 375 : 372; u < 434; u += 6 + r() * 1.3, k++) { const x = s * (HWAY(u) + 1.15 + r() * .3); GR.spire(P, x, ground(x, u), u, 17 + r() * 5, 2.7 + r() * .5, 84, blend([1.25, 1.45, .55], [1.5, 1.4, .5], r()), { low: 3.4 }); P.hard(x, u, .34, .34, 0, 4, 'tree'); const x2 = s * (12.5 + r() * 2); if (k % 2) GR.spire(P, x2, ground(x2, u + 2), u + 2, 15 + r() * 6, 2.8, 48, [1.15, 1.3, .5], { low: 2.4, sides: 5 }); } }
  for (const s of [-1, 1]) for (let u = 368; u < 433; u += 1.9 + r() * 1.4) { const x = s * (HWAY(u) + 2.4 + r() * .7); bush(P, x, u, .6 + r() * .35, noise(u * .09, s * 3) > .5 ? 3 : 2, { n: 11 }); }
  belt(P, 366, 432, 20, 70, 22, { pink: .15, fresh: .35, maple: .12 }); belt(P, 366, 432, -72, -19, 24, { pink: .15, fresh: .35, maple: .1 });
  for (const [s, u] of [[1, 384], [-1, 404], [1, 422]]) lampPost(P, s * (HWAY(u) + .6), u, ground(s * 5, u));
  for (const [s, u] of [[-1, 389], [1, 401], [-1, 419]]) bench(P, s * (HWAY(u) + 1.1), u, ground(s * 5.2, u), -s);
  GR.shaft(P, [3.4, 9.5, P.z(388)], [-1.6, .2, P.z(382)], 2.4, .1); GR.shaft(P, [3, 11, P.z(402)], [-2.4, .2, P.z(395)], 3, .11); GR.shaft(P, [4, 10, P.z(415)], [-.6, .2, P.z(409)], 2.2, .1);
  GR.herbs(P, F => weeds(F, P, 362, 434, 520, { h: .28, w: 7, in: .45, fl: .16 }));
  GR.motes(P, { n: 70, x0: -7, x1: 7, y0: .3, y1: 9, u0: 366, u1: 434, col: [hex('#c9b06a'), hex('#a8b060')], size: .07, fall: .5, drift: .7 });
}
function gate(P) {
  const { K, H, D } = P, r = P.r, y = .16, GATE = 437; P.floor(436, 438.6, -72, 62, .15, G.WEAVE, C.slab); P.floor(436, 438.6, u => X(u) - HWAY(u) - .2, u => X(u) + HWAY(u) + .2, .16, G.SETT, C.kerb);
  P.floor(438.6, 438.85, -72, 62, .16, G.GRAIN, C.kerb); P.floor(438.6, LEN + .05, -72, 62, .008, G.ASPH, C.asph, 4); for (const x of [-72, 5.2]) P.floor(444.4, 444.56, x, x + (x < 0 ? 66 : 56), .02, G.GRAIN, C.line);
  // two stones with the park's name, a wall of rough granite on each side, bollards
  for (const s of [-1, 1]) { const x = s * 5.7; for (let i = 0; i < 5; i++) { const w = .62 - i * .04; H.box(x - w, x + w, y + i * .62, y + .62 + i * .62, P.z(GATE) - .42, P.z(GATE) + .42, W.STONE, mul(C.granite, .8 + r() * .3), 'FBRLT'); } H.box(x - .7, x + .7, y + 3.1, y + 3.26, P.z(GATE) - .54, P.z(GATE) + .54, W.STONE, C.granite, 'FBRLTD'); P.hard(x, GATE, .7, .5, 0, 3.2, 'pole');
    for (let i = 0; i < 9; i++) { const x0 = s * (6.4 + i * 2.2), x1 = x0 + s * 2.2, h = .7 + r() * .25; H.box(Math.min(x0, x1), Math.max(x0, x1), 0, y + h, P.z(GATE) - .22, P.z(GATE) + .22, W.OLD, mul(C.granite, .75 + r() * .35), 'FBRLT'); if (i % 2) bush(P, x0 + s * 1.1, GATE - 1.2, .8 + r() * .3, 2 + i % 4 / 2 | 0, { y: .2 }); } }
  const sg = P.own(board()); sg.quad([-6.18, y + .9, P.z(GATE) + .43], [-5.22, y + .9, P.z(GATE) + .43], [-5.22, y + 2.9, P.z(GATE) + .43], [-6.18, y + 2.9, P.z(GATE) + .43], 0, [1, 1, 1], [0, 1, 1, 1, 1, 0, 0, 0]);
}
const board = () => GR.painted('parksign', 256, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = '#4a4c48'; g.fillRect(0, 0, n, n); g.fillStyle = '#e8e2d0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 58px "Noto Sans KR",sans-serif'; g.save(); g.scale(1, .48); [...'화랑공원'].forEach((c, i) => { g.font = '800 104px "Noto Sans KR",sans-serif'; g.fillText(c, n / 2, 76 + i * 128); }); g.restore(); }, { roughness: .8 });

export const pieces = [[0, 62, leapOff], [62, 116, crests], [116, 162, bend], [162, 206, shore], [206, 252, reedDeck], [252, 308, bridge], [308, 362, willows], [362, 436, avenue], [436, LEN, gate]].map(([a, b, f]) => [a, b, P => { f(P); GR.done(P, GR.leafy('green', 0xffffff)); }]);
export const roof = u => u > 311 && u < 327 ? 3.45 : undefined;
export const rails = [{ u: ROWS[0][0], len: ROWS[0][1], x: -5.32, h: .9, name: '벤치 등받이', kind: 'log' }, { u: ROWS[1][0], len: ROWS[1][1], x: -5.3, h: .9, name: '벤치 등받이', kind: 'log' }, { u: 253, len: 26, x: 3.42, h: 1.08, name: '다리 난간' }, { u: 253, len: 26, x: -3.42, h: 1.08, name: '다리 난간' }];
export const folk = [
  { u: 15, x: -10, y: 3.46, lo: -16, hi: -3 }, { u: 16, x: 9, y: 3.46, lo: 2, hi: 17 }, { u: 52, x: -8.9, y: ground(-8.9, 52), at: 's' }, { u: 54, x: 12, y: ground(12, 54), at: 's' }, { u: 83, x: -13.6, y: ground(-13.6, 83), at: 's' }, { u: 87, x: 12.6, y: ground(12.6, 87), at: 's' },
  { u: 104, x: -13.5, y: ground(-13.5, 104), at: 's', yaw: 2.2 }, { u: 109, x: -19.5, y: ground(-19.5, 109), at: 's', yaw: -.9 }, { u: 132, x: 13.4, y: ground(13.4, 132), at: 's' }, { u: 146, x: 15.6, y: ground(15.6, 146), at: 's' }, { u: 140, x: 8.2, y: ground(8.2, 140), v: 1.2, at: 'e' }, { u: 180, x: 8, y: ground(8, 180), v: -1.2 }, { u: 190, x: 13, y: ground(13, 190), at: 's' },
  { u: 296, x: 6.8, y: ground(6.8, 296), at: 's' }, { u: 304, x: -7, y: ground(-7, 304), at: 's', yaw: 1.4 }, { u: 337, x: 10, y: ground(10, 337), at: 's' }, { u: 372, x: 9, y: ground(9, 372), v: 1.1, at: 'e' }, { u: 396, x: -8.8, y: ground(-8.8, 396), v: -1.2 }, { u: 441, x: -12, y: .16, lo: -20, hi: -7 }, { u: 437.6, x: 12, y: .16, lo: 7.4, hi: 20 }
];
/* ---------- what is in the way ---------- */
export const things = {
  tulipbox: { dim: [.95, .4, .55], n: 3, say: '꽃 상자에 걸림', why: ['꽃 상자에 걸림', '낮은 꽃 상자는 살짝 뛰면 넘어갑니다.'], en: ['Caught on a flower box', 'Caught on a flower box', 'A low flower box takes only a small jump.'], make(K, r) { for (const [y, k] of [[0, .85], [.15, 1]]) K.box(-.92, .92, y + .01, y + .145, -.36, .36, W.WOOD, mul(HC.wood, k), 'FBRL'); K.box(-.86, .86, .24, .26, -.3, .3, W.PLAIN, hex('#4a3526'), 'T'); const c = tulip[Math.floor(r() * 5)], c2 = tulip[Math.floor(r() * 5)]; for (let i = 0; i < 26; i++) { const x = -.8 + r() * 1.6, z = -.26 + r() * .52, h = .38 + r() * .16; K.rod([x, .25, z], [x, h, z], .009, W.PLAIN, hex('#5d8a3a'), 3); K.rod([x, h - .02, z], [x, h + .08, z], .032, W.PLAIN, mul(r() < .6 ? c : c2, .8 + r() * .4), 5, .046); } } },
  roller: { dim: [.55, .6, 1.0], n: 2, say: '손수레에 부딪힘', why: ['손수레 충돌', '꽃을 심는 분의 손수레는 옆으로 비켜 가세요.'], en: ['Hit a wheelbarrow', 'Hit a wheelbarrow', 'Ride round the gardener\'s wheelbarrow.'], make(K, r) { const c = [hex('#3f7a52'), hex('#b8542e')][Math.floor(r() * 2)]; K.quad([-.4, .42, .5], [.4, .42, .5], [.5, .78, .62], [-.5, .78, .62], W.PLAIN, c); K.quad([.4, .42, -.4], [-.4, .42, -.4], [-.5, .78, -.55], [.5, .78, -.55], W.PLAIN, c); for (const s of [-1, 1]) { const q = [[s * .4, .42, s > 0 ? .5 : -.4], [s * .4, .42, s > 0 ? -.4 : .5], [s * .5, .78, s > 0 ? -.55 : .62], [s * .5, .78, s > 0 ? .62 : -.55]]; K.quad(...q, W.PLAIN, mul(c, .85)); K.rod([s * .28, .3, -.5], [s * .32, .72, 1.05], .022, W.PLAIN, HC.zinc, 5); K.rod([s * .3, 0, .5], [s * .3, .42, .4], .022, W.PLAIN, HC.zinc, 5); } K.rod([-.06, .2, -.62], [.06, .2, -.62], .2, W.PLAIN, HC.black, 12); K.box(-.44, .44, .7, .74, -.48, .54, W.PLAIN, hex('#4a3526'), 'T'); for (let i = 0; i < 22; i++) { const x = -.38 + r() * .76, z = -.4 + r() * .9, h = .86 + r() * .18; K.rod([x, .72, z], [x, h, z], .01, W.PLAIN, hex('#5d8a3a'), 3); K.rod([x, h - .02, z], [x, h + .07, z], .04, W.PLAIN, mul(tulip[Math.floor(r() * 5)], .9), 5, .055); } } },
  waypost: { dim: [.3, .25, 1.9], n: 2, say: '이정표에 부딪힘', why: ['이정표 충돌', '이정표는 보고 지나가는 것이지 안고 가는 것이 아니에요.'], en: ['Hit a signpost', 'Hit a signpost', 'Signposts are for reading, not for hugging.'], make(K, r) { K.box(-.08, .08, 0, 1.9, -.08, .08, W.WOOD, HC.woodDark, 'FBRLT'); for (const [y, s, c] of [[1.5, 1, '#3f6b4a'], [1.18, -1, '#7a4a30']]) { const q = [[-.1, y, .1], [s * .62, y, .1], [s * .74, y + .11, .1], [s * .62, y + .22, .1]]; K.box(Math.min(-.1 * s, s * .62), Math.max(-.1 * s, s * .62), y, y + .22, .08, .12, W.WOOD, hex(c), 'FBRLTD'); K.box(Math.min(.02 * s, s * .5), Math.max(.02 * s, s * .5), y + .08, y + .14, .12, .124, W.PLAIN, hex('#e8e2d0'), 'F'); } K.rod([0, 0, 0], [0, .12, 0], .24, W.STONE, HC.stone, 8, .2); } },
  boxes: { dim: [.55, .4, .75], n: 2, say: '도시락 가방에 걸림', why: ['소풍 짐에 걸림', '소풍 온 사람들의 짐은 뛰어넘거나 비켜 가세요.'], en: ['Caught on a picnic bag', 'Caught on the picnic things', 'Jump the picnic things or go round them.'], make(K, r) { const c = [hex('#2f6f9a'), hex('#c2473a')][Math.floor(r() * 2)]; K.box(-.5, .06, 0, .4, -.22, .22, W.PLAIN, c, 'FBRLT'); K.box(-.52, .08, .4, .47, -.24, .24, W.PLAIN, hex('#e4e0d4'), 'FBRLT'); K.box(-.3, -.14, .47, .55, -.05, .05, W.PLAIN, hex('#b8b4a8'), 'FBRLT'); K.box(.12, .52, 0, .3, -.18, .2, W.WOOD, HC.wood, 'FBRLT'); K.rod([.14, .3, 0], [.32, .56, 0], .015, W.WOOD, HC.woodDark, 4); K.rod([.32, .56, 0], [.5, .3, 0], .015, W.WOOD, HC.woodDark, 4); K.rod([-.2, .55, .02], [.3, .75, .1], .05, W.PLAIN, hex('#d9a83a'), 6); } }
};
export const en = { '벤치 등받이': 'Bench backs', '다리 난간': 'Bridge rail' };
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)], L = [-2.9, 0, 2.9]; let free = 1;
  // over the blossom: cups along the flight
  for (let i = 0; i < 5; i++) { const u = 11 + i * 5.4, t = (u - 5) / 31.5, y = 12 + 5.5 * t - 10 * t * t; out.push([u, 'cups', 0, { n: 1, y: y - Y(u) + .05 }]); }
  const lane = (u, kinds, o = {}) => { const c = free === 1 ? (r() < .5 ? 0 : 2) : r() < .65 ? 1 : 2 - free; free = c; const t = [0, 1, 2].filter(i => i !== c), hop = r() < (o.hop ?? .35); out.push([u, any(kinds), L[t[0]] * (o.k || 1) + (r() - .5) * .4]); out.push(r() < (o.walk ?? .4) ? [u + 3, 'walk', L[t[1]] * (o.k || 1), { to: r() < .5 ? 1 : -1, who: 'park', jog: r() < .6 }] : [u + (r() - .5) * 3, any(kinds), L[t[1]] * (o.k || 1) + (r() - .5) * .4]); if (hop) out.push([u, 'tulipbox', L[c] * (o.k || 1), { turn: 0 }]); out.push([u, 'cups', L[c] * (o.k || 1), { n: 4, hop: hop ? 1 : 0 }]); };
  const S = ['tulipbox', 'roller', 'waypost', 'boxes']; for (const u of [64, 107]) out.push([u, 'cups', L[any([0, 2])] * .8, { n: 5 }]);   // under the blossom and off the crests nothing stands: it would not be seen in time
  // off the two crests the way down is clear: cups along the flight, nothing to land on
  for (const [a, y0, vy, n] of [[45, 5, 3.4, 4], [70, 4.3, 4.4, 5], [95.5, 2.6, 3.4, 3]]) for (let i = 0; i < n; i++) { const t = .12 + i * .15, u = a + t * 32, y = y0 + vy * t - 10 * t * t; out.push([u, 'cups', 0, { n: 1, y: Math.max(.1, y - Y(u) + .3) }]); }
  lane(124, ['boxes', 'roller', 'tulipbox']); lane(143, S); lane(161, S); out.push([180, 'cups', any([-1, 1]) * 2.4, { n: 5 }]); lane(200, ['tulipbox', 'waypost', 'roller'], { k: .8, walk: .5 });
  // on the planks one passes one other; over the water; the bridge's top; between the willows and the cedars
  out.push([219, 'walk', any([-1.7, 1.7]), { to: 1, who: 'park', jog: 1 }]); for (let i = 0; i < 4; i++) out.push([232 + i * 3.2, 'cups', 0, { n: 1, y: .5 + Math.sin((i + .6) / 4.2 * Math.PI) * 1.1 }]); for (let i = 0; i < 5; i++) { const u = 264 + i * 5.2, t = (u - 262) / 32, y = 2.9 + 7 * t - 10 * t * t; out.push([u, 'cups', 0, { n: 1, y: Math.max(0, y - Y(u) + .1) }]); }
  lane(315, ['tulipbox', 'boxes'], { k: .72, walk: .5 }); lane(340, S, { k: .8 }); lane(362, S, { k: .85 }); lane(384, S, { k: .9 }); lane(405, S, { k: .9 }); lane(425, ['tulipbox', 'waypost'], { k: .9 }); return out;
}
