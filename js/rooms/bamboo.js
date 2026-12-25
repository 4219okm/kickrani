/* Bamboo, as it stands in long planters and behind glass in 사옥 필로티 and 선큰 광장 (js/rooms/campus.js, sunken.js): pale-green stems with their joints, long narrow leaves in fans that
   hang from thin twigs (a sheet drawn here, two fans side by side). A grove is two meshes a piece: the stems, the leaves */
import * as THREE from 'three';
import * as TX from '../tex.js';
import * as CITY from '../city.js';
import * as FC from '../facade.js';
import * as GR from './greens.js';
import { KIT } from '../promenade.js';
import { leafMat } from '../trees.js';
const { lerp } = GR, TAU = Math.PI * 2, DONE = new Map(), once = (k, f) => { if (!DONE.has(k)) DONE.set(k, f()); return DONE.get(k); };
// one leaf as it hangs: a lance l long, w wide, its tip drawn aside by q
const lance = (g, l, w, q) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, l * .16, w * .9 + q * .4, l * .5, q, l); g.bezierCurveTo(-w * .9 + q * .4, l * .5, -w, l * .16, 0, 0); g.fill(); };
const leaves = () => once('leaves', () => {
  const N = 512, H = N / 2, r = TX.rng(808), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  for (const k of [0, 1]) { g.save(); g.beginPath(); g.rect(k * H + 3, 2, H - 6, N - 4); g.clip(); const s = k ? -1 : 1, X = t => k * H + H * .5 + s * (t * t * 34 - 10), Y = t => 10 + t * 250; g.strokeStyle = '#7d8a45'; g.lineWidth = 3; g.beginPath(); for (let t = 0; t <= 1.01; t += .1) g.lineTo(X(t), Y(t)); g.stroke();
    for (let i = 0; i < 15; i++) { const t = .06 + .94 * i / 14, e = i === 14 ? .05 : (i % 2 ? 1 : -1) * (.34 + r() * .62) * (1.08 - t * .45), l = (150 + r() * 80) * (.78 + .3 * Math.sin(t * 3)), w = 10 + r() * 4.5, h = 72 + r() * 22, L = 30 + r() * 20; g.save(); g.translate(X(t), Y(t)); g.rotate(-e); g.fillStyle = `hsl(${h},${40 + r() * 14}%,${L}%)`; lance(g, l, w, -e * 26); g.strokeStyle = `hsla(${h - 8},48%,${L + 17}%,.8)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-e * 6, l * .5, -e * 24, l * .94); g.stroke(); g.restore(); } g.restore(); }
  const q = g.getImageData(0, 0, N, N).data, av = [0, 0, 0, 1]; for (let i = 0; i < q.length; i += 4) if (q[i + 3] > 220) { for (let j = 0; j < 3; j++) av[j] += q[i + j]; av[3]++; } for (let i = 0; i < q.length; i += 4) if (q[i + 3] < 200) for (let j = 0; j < 3; j++) q[i + j] = av[j] / av[3];   // no rim round a leaf
  const tex = (d, n, srgb) => { const t = new THREE.DataTexture(new Uint8Array(d), n, n); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const map = tex(q.buffer, N, 1), m = leafMat(map, tex([255, 255, 255, 255], 1), tex([128, 128, 255, 255], 1), new THREE.Color(1, 1, 1), CITY.C.wind); m.alphaTest = .36; Object.assign(m.userData.depth, { map, alphaMap: null, alphaTest: .4 }); return m; });
// the skin of a stem, two joints to a repeat: waxy pale green, a dark line at each joint and a white bloom under it
export const skin = () => GR.painted('culm', 128, (g, w, h) => { const r = TX.rng(809); g.fillStyle = '#a3ba72'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = r() * w; g.fillStyle = r() < .5 ? 'rgba(206,216,150,.16)' : 'rgba(88,112,48,.16)'; g.fillRect(x, 0, 1 + r() * 4, h); } for (const y of [h * .25, h * .75]) { g.fillStyle = 'rgba(238,240,220,.75)'; g.fillRect(0, y + 2, w, 5); g.fillStyle = 'rgba(238,240,220,.3)'; g.fillRect(0, y + 7, w, 6); g.fillStyle = '#55662f'; g.fillRect(0, y - 1, w, 3); g.fillStyle = 'rgba(200,212,150,.7)'; g.fillRect(0, y - 4, w, 3); } }, { roughness: .5, envMapIntensity: .8 });
// the fans of a piece, one mesh: middle, half axes across and up, which of the sheet's two, normal, tone
class Fans extends GR.Crown { card(c, a, b, k, n, t) { const o = this.p.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let q = 0; q < 3; q++) this.p.push(c[q] + a[q] * i + b[q] * j); this.n.push(...n); this.c.push(...t); this.u.push((k + (i > 0 ? 1 : 0)) / 2, j > 0 ? 1 : 0); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
/* one stem at (x, u) from y, h high. o: lean: how far its top hangs over (metres across), n: fans of leaves, from: how far up the first of them, clear(x, y): false where none may hang */
export function culm(P, x, u, y, h, o = {}) {
  const r = P.r, K = P.own(skin()), z = P.z(u), dx = (r() - .5) * 1 + (o.lean || 0), dz = (r() - .5) * 1, R0 = .042 + r() * .026, S = P.mob ? 5 : 7, N = o.lean ? 5 : 4, at = t => [x + dx * t * t, y + h * t - Math.abs(o.lean || 0) * .22 * t ** 4, z + dz * t * t], tone = [.82 + r() * .34, .86 + r() * .28, .7 + r() * .36], v0 = r(), k0 = K.p.length / 3;
  for (let i = 0; i <= N; i++) { const t = i / N, p = at(t), R = R0 * (1 - .78 * t), c = tone.map(v => v * (i ? 1 : .6)); for (let j = 0; j <= S; j++) { const a = j / S * TAU, C = Math.cos(a), Q = Math.sin(a); K.vert(p[0] + C * R, p[1], p[2] + Q * R, C, 0, Q, c, j / S, v0 - h * t / .92, 0); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = k0 + i * (S + 1) + j; K.i.push(a, a + S + 1, a + S + 2, a, a + S + 2, a + 1); }
  const C = P.fans || (P.fans = new Fans()), n = o.n || 9, f = o.from ?? .36; let a = r() * TAU;
  for (let i = 0; i < n; i++) { const t = f + (1 - f) * (i + .4 + r() * .5) / n, p = at(Math.min(1, t)), s = 1.12 - .35 * t, q = .3 + r() * .4; a += 2.4 + (r() - .5) * .8; const c = Math.cos(a), e = Math.sin(a), hh = (.56 + r() * .22) * s, ww = (.33 + r() * .1) * s, X = p[0] + c * q, Y = p[1] - hh * .45, l = .78 + r() * .5; if (o.clear && !o.clear(X, Y - hh)) continue;
    C.card([X, Y, p[2] + e * q], [-e * ww, 0, c * ww], [-c * hh * .42, hh * .92, -e * hh * .42], i % 2, [c * .55, .7, e * .55], [l * 1.12, l * 1.1, l * .8]); }
}
export function done(P, cast = true) { if (!P.fans) return; const m = P.fans.mesh(leaves(), cast); if (m) P.add.push(m); P.fans = null; }
