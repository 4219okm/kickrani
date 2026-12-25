/* What the ways along 운중천 share (stream, weir, some of it shore): the running water (the stream's own, js/streamside.js) and its falls, stones, the wide green valley with
   its bank, meadow and reeds, the paths and fences of a park here, a street's concrete bridge overhead with faint nets of light under it, birds that fly up. Every material is made once.
   Heights: 0 is the street, the water lies about three metres below it. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import * as SIDE from '../streamside.js';
import * as CITY from '../city.js';
import * as FC from '../facade.js';
import * as TX from '../tex.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import { towers } from './world.js';
const { G, W, HC, hex, mul } = KIT, { lerp, sm, clamp, noise, steps, TAU } = GR;
export const C = { cope: hex('#a9a498'), rock: hex('#a39d8f'), walk: hex('#a89c8c'), rail: hex('#2e4d57'), grass: hex('#77904a'), lush: hex('#587c38'), conc: hex('#8d8c86'), asph: hex('#6c6c70'), line: hex('#d9d6cc'), mud: hex('#6f6550'),
  red: hex('#a4604c'), dark: hex('#5b5c60'), feet: hex('#b3a794'), kerb: hex('#b9b4a8'), brown: hex('#6e4a35'), dry: hex('#83873f'), brick: hex('#a9705c'), pole: hex('#23272a'), rail2: hex('#7b8488'), granite: hex('#aaa69c') };
export const TINT = { willow: [.92, 1.02, .5], green: [.66, .84, .42], deep: [.46, .62, .36] };
const MATS = {}, once = (k, f) => MATS[k] || (MATS[k] = f());

/* ---------- materials ---------- */
const lent = (key, k, rep, o = {}) => once(key, () => { const t = SIDE.materialsOf()[k], m = (t.map || t).clone(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(rep, rep); m.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: m, vertexColors: true, roughness: .86, envMapIntensity: .6, ...o }); });
const rockM = () => lent('rock', 'rock', .42, { color: new THREE.Color(1.75, 1.7, 1.6) });
// concrete that the light off the water plays over (nets of it, wandering). The tone's green says how strongly
export const netsM = () => once('nets', () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .9, envMapIntensity: .35 }); m.onBeforeCompile = sh => { sh.uniforms.uT = CITY.C.wind; sh.uniforms.uDay = FC.uniforms.uDay; sh.uniforms.uHaze = FC.uniforms.uHaze; sh.uniforms.uNight = FC.uniforms.uNight;   // the third number of a colour, over 1: how much of the lamps' light falls there at night
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vNt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvNt = uv;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vNt; uniform float uT, uDay, uNight; uniform vec3 uHaze;
float nh( vec2 p ) { return fract( sin( dot( p, vec2( 12.7, 78.3 ) ) ) * 4375.5 ); }
float nets( vec2 p, float t ) { p = mod( p * 1.9, 6.2832 ) - 250.; vec2 i = p; float c = 1.; for ( int n = 0; n < 3; n ++ ) { float s = t * ( 1. - 3.5 / float( n + 1 ) ); i = p + vec2( cos( s - i.x ) + sin( s + i.y ), sin( s - i.y ) + cos( s + i.x ) ); c += 1. / length( vec2( p.x / ( sin( i.x + s ) / .005 ), p.y / ( cos( i.y + s ) / .005 ) ) ); } c = 1.17 - pow( c / 3., 1.4 ); return clamp( pow( abs( c ), 8. ), 0., 1. ); }`)
    .replace('#include <color_fragment>', 'float ntK = vColor.g; { vec2 g = floor( vNt / vec2( 1.2, .6 ) ); float s = nh( g ) * .1, j = max( smoothstep( .47, .5, abs( fract( vNt.x / 1.2 ) - .5 ) ), smoothstep( .44, .5, abs( fract( vNt.y / .6 ) - .5 ) ) ); diffuseColor.rgb = vec3( .2, .205, .195 ) * ( .86 + s + .12 * nh( floor( vNt * 40. ) ) - .12 * j ) * vColor.r; }')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += ( vec3( 1.5, 2.3, 1.9 ) * uDay + uHaze * .2 ) * nets( vNt, uT * .75 ) * ntK + diffuseColor.rgb * uNight * ( vec3( .16, .2, .24 ) + vec3( 1., .74, .44 ) * 2.4 * max( 0., vColor.b - 1. ) );'); }; m.customProgramCacheKey = () => 'brooknets'; return m; });
const glassy = () => SIDE.materialsOf().water;

/* ---------- water ---------- */
// from u0 to u1 between the lines l(u) and r(u) (left, right shore), at y(u). rough(x, u), foam(x, u): 0..1; cells: how many across; step: metres along
export function water(P, u0, u1, l, r, y, o = {}) {
  const us = steps(u0, u1, o.step || 2.2), n = o.cells || 8, p = [], uv = [], s = [], nn = [], I = [], F = v => typeof v === 'function' ? v : () => v, L = F(l), R = F(r), Y = F(y), sh = o.shallow, wd = o.wide || .3, ro = o.rough || (() => .12), fo = o.foam || (() => 0);
  us.forEach((u, j) => { const a = L(u), b = R(u), c = (a + b) / 2, h = Math.max(.1, (b - a) / 2), z = P.z(u); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; p.push(x, Y(u), z); nn.push(0, 1, 0); uv.push(x - c, P.room.d0 + u); s.push(sh ? Math.min(h + wd, Math.abs(x - c) + sh) : h + wd, clamp(ro(x, u), 0, 1), clamp(fo(x, u), 0, 1)); } if (j) for (let i = 0; i < n; i++) { const k = (j - 1) * (n + 1) + i; I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 3)); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, glassy()); m.receiveShadow = true; m.castShadow = false; P.add.push(m); return m;
}
// falling water: a curtain across the way at u from x0 to x1, from y1 down to y0, thrown out by e metres at its foot (toward the rider)
const fallM = () => once('fall', () => { const t = TX.canvasTex(256, 512, (g, w, h) => { const r = TX.rng(77); g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(196,214,214,.42)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 620; i++) { const x = r() * w, y = r() * h, l = 40 + r() * 190, b = r(); g.strokeStyle = b < .7 ? `rgba(248,252,252,${.16 + r() * .5})` : `rgba(70,96,92,${.1 + r() * .22})`; g.lineWidth = .8 + r() * 3; for (const o of [-h, 0, h]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x + (r() - .5) * 3, y + o + l); g.stroke(); } } }, { repeat: 1 }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, vertexColors: true, transparent: true, roughness: .32, envMapIntensity: .8, side: THREE.DoubleSide, depthWrite: false }); });
let fallT = 0, fallAt = 0; export const running = P => P.tick((u, dt) => { const n = performance.now(); if (n - fallAt < 4) return; fallAt = n; fallT = (fallT + dt * .85) % 1; fallM().map.offset.y = fallT; if (MATS.ford) MATS.ford.bumpMap.offset.x = -fallT; });
export function fall(P, x0, x1, u, y0, y1, e = .5, o = {}) { const K = P.own(fallM(), { cast: false, order: 2 }), n = Math.max(1, Math.round((x1 - x0) / 1.4)), m = 5, H = y1 - y0, c = o.c || [1, 1, 1], w = o.w || (() => 0); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = (a, b) => { const x = lerp(x0, x1, (i + a) / n), t = (j + b) / m; return [x, y1 - H * t * t * .35 - H * t * .65, P.z(u + w(x)) + e * Math.sqrt(t)]; }, V = t => (j + t) / m * H / 3.2, U = t => lerp(x0, x1, (i + t) / n) / 2.4; K.quad(q(0, 1), q(1, 1), q(1, 0), q(0, 0), 0, c, [U(0), V(1), U(1), V(1), U(1), V(0), U(0), V(0)]); } }
// a veil of drops hanging over falling water: soft, and it turns with nobody
const mistM = () => once('mist', () => new THREE.MeshBasicMaterial({ map: TX.radial('rgba(255,255,255,.55)', 'rgba(255,255,255,0)', 128), color: 0xdfeaea, vertexColors: true, transparent: true, depthWrite: false, opacity: .3, side: THREE.DoubleSide }));
export function mist(P, x, u, y, w, h, k = 1) { P.own(mistM(), { cast: false, recv: false, order: 5 }).quad([x - w / 2, y, P.z(u)], [x + w / 2, y, P.z(u)], [x + w / 2, y + h, P.z(u)], [x - w / 2, y + h, P.z(u)], 0, [k, k, k], [0, 1, 1, 1, 1, 0, 0, 0]); }

/* ---------- stone ---------- */
export const rocks = (P, o = {}) => P.own(rockM(), o);
// a big stone with a flat top to ride on: middle (x, u), half sizes rx, ru, from y0 to y1; darker where the water has wetted it (below wet)
export function flat(P, x, u, rx, ru, y0, y1, o = {}) {
  const K = rocks(P), r = P.r, n = o.n || 9, z = P.z(u), a0 = r() * .5, sq = .62, R = Array.from({ length: n }, () => .9 + r() * .13), tone = o.tone ?? 1.25 + r() * .4, wet = o.wet ?? -9;
  const ring = (y, q) => R.map((v, i) => { const t = a0 + i / n * TAU, c = Math.cos(t), s = Math.sin(t), k = v * q * Math.pow(Math.abs(c) ** (2 / (1 - sq + .4)) + Math.abs(s) ** (2 / (1 - sq + .4)), -(1 - sq + .4) / 2); return [x + c * rx * k, y, z + s * ru * k]; });
  const A = ring(y0, 1.04), M = ring(Math.min(y1 - .12, wet), 1.03), B = ring(y1 - .07, 1), T = ring(y1, .93), col = q => mul(C.rock, tone * q); const band = (p, q, c0, c1) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; K.quad(p[j], p[i], q[i], q[j], 0, [c0, c0, c1, c1]); } };
  if (wet > y0 + .05) { band(A, M, col(.4), col(.5)); band(M, B, col(.62), col(.95)); } else band(A, B, col(.7), col(.95)); band(B, T, col(1), col(1.12)); const m = [x, y1 + .004, z]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; K.quad(m, T[j], T[i], m, 0, [col(1.08), col(1.1), col(1.1), col(1.08)], [m[0], -m[2], T[j][0], -T[j][2], T[i][0], -T[i][2], m[0], -m[2]].map((v, e) => e % 2 ? -v : v)); }
}
// a rounded one, half in the ground
export function boulder(P, x, u, y, k, o = {}) { const K = rocks(P), r = P.r, n = o.n || 7, z = P.z(u), a = r() * 6, R = Array.from({ length: n }, () => .8 + r() * .38), tone = o.tone ?? .7 + r() * .4, e = o.e ?? .8 + r() * .5, ring = (h, q) => R.map((v, i) => { const t = a + i / n * TAU; return [x + Math.cos(t) * k * v * q, y + h * k, z + Math.sin(t) * k * v * q * e]; }), L = [ring(-.25, 1), ring(.22, 1.05), ring(.55, .8), ring(.74, .4)], c = [.5, .85, 1, 1.08].map(q => mul(C.rock, q * tone)), top = [x, y + .8 * k, z]; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; K.quad(L[j][q], L[j][i], L[j + 1][i], L[j + 1][q], 0, [c[j], c[j], c[j + 1], c[j + 1]]); } for (let i = 0; i < n; i++) K.quad(L[3][(i + 1) % n], L[3][i], top, top, 0, c[3]); }
// stones thrown along a line x(u) from u0 to u1
export function riprap(P, u0, u1, x, y, gap = .9, k0 = .22, k1 = .5, free) { const r = P.r, X = typeof x === 'function' ? x : () => x, Y = typeof y === 'function' ? y : () => y; for (let u = u0 + r() * gap; u < u1; u += gap * (.6 + r() * .8)) { const v = X(u) + (r() - .5) * .7, k = lerp(k0, k1, r() * r()); if (free && !free(v, u, k)) continue; boulder(P, v, u, Y(u) - .08, k, { n: 6 }); } }

/* ---------- the town above ---------- */
// a street across, u0..u1 (as every room has where it begins or ends on the road)
export function street(P, u0, u1, near) { const w = 58; P.floor(u0, u1, -w, w, .008, G.ASPH, C.asph, 4); for (let x = -w; x < w; x += 7.4) P.floor((u0 + u1) / 2 - .07, (u0 + u1) / 2 + .07, x, x + 3.6, .02, G.GRAIN, hex('#c9a53a'), 60); const k = near ? u1 : u0, e = near ? 1 : -1; for (const s of [-1, 1]) { const [a, b] = s > 0 ? [3.9, w] : [-w, -3.9]; P.floor(Math.min(k, k + e * 3), Math.max(k, k + e * 3), a, b, .13, G.WEAVE, C.walk, 6); P.H.box(a, b, 0, .13, P.z(k) - .02, P.z(k) + .02, W.PLAIN, C.cope, near ? 'F' : 'B'); } for (let i = 0; i < 8; i++) P.floor(u0 + .5, u1 - .5, -3.6 + i * .94, -3.12 + i * .94, .022, G.GRAIN, C.line, 60); }

/* ---------- the valley: a wide green trough with a small stream winding through its meadow (stream.js, weir.js) ----------
   All of it goes by the way: x metres to its right, u along it; one net of ground from bank to bank, finer near the way */
const at = f => typeof f === 'function' ? f : () => f;
export class Valley {
  // way(u): [x, y, half width]; c(u), h(u): the stream's middle and half its width; wl(u): its level; low(u, s): the meadow on side s (-1 left, 1 right); toe(u, s): how far out the bank there
  // begins to rise, run(u, s): over how many metres; top(u): the street up there; gap(u): there the way flies, the ground below is the valley's own; soft(u): how far out the way's own height reaches
  constructor(R, o) { for (const k in o) o[k] = at(o[k]); Object.assign(this, { R, gap: () => false, top: () => 0, wl: () => -3.3, soft: () => 0, skin: () => null }, o); }
  skew(u) { const k = (this.c(u + .6) - this.c(u - .6)) / 1.2; return Math.sqrt(1 + k * k); }
  shore(u, s) { return this.c(u) + s * this.h(u) * this.skew(u); }
  dry(x, u) { return (Math.abs(x - this.c(u)) - this.h(u) * this.skew(u)) / this.skew(u); }   // metres from the water (below 0: in it)
  brink(u, s) { return this.toe(u, s) + this.run(u, s); }   // where the bank is as high as the street
  // on the inner side of a corner the two legs share the ground: each has it as far as the line between them
  lim(u, s) { let m = 90; for (const [a, b, q] of this.R.corners) if (Math.sign(q) === s) m = Math.min(m, 17.4 / 17.825 * (b - a) / Math.abs(q) + Math.max(0, a - u, u - b)); return m; }
  bare(x, u) {
    const s = x < 0 ? -1 : 1, q = Math.abs(x), d = this.dry(x, u), wl = this.wl(u), up = sm((q - this.toe(u, s)) / this.run(u, s)), e = sm(u / 9) * sm((this.R.d1 - this.R.d0 - u) / 9);
    const h = lerp(this.low(u, s), this.top(u), up) + ((noise(x * .16, u * .16) - .5) * .5 * (1 - up) + (noise(x * .7, u * .7) - .5) * .1) * e;
    return d < 0 ? lerp(wl - .12, wl - .6, sm(-d / 1.6)) : lerp(wl - .12, Math.max(h, wl + .05), sm(d / 2.2));
  }
  lie(x, u) { const [X, Y, H] = this.way(u), h = this.bare(x, u); if (this.gap(u)) return h; const s = Math.abs(x - X) - H, k = sm((s - .4) / (3.6 + this.soft(u))), y = lerp(Y - .06, h, k); return this.dry(x, u) < 0 && s > .3 ? h : y; }
  tone(x, u) { const d = this.dry(x, u), n = noise(x * .21, u * .21), m = noise(x * 1.1 + 9, u * 1.1); return mul(GR.blend(C.mud, GR.blend(C.lush, C.dry, n * n * .8), sm((d - .4) / 1.6)), .66 + .5 * m); }
  ground(P, a, b, far = 90) {
    const w = u => this.way(u), xs = []; for (const s of [-1, 1]) for (const q of [far, 60, 44, 34, 28, 23, 19, 16, 13.4, 11, 8.8]) xs.push([s, u => Math.min(q, this.lim(u, s))]);
    const L = [...xs.slice(0, 11).map(([, f]) => u => -f(u)), ...[2.7, 1.4, .45, -.2].map(e => u => w(u)[0] - w(u)[2] - e), u => w(u)[0], ...[-.2, .45, 1.4, 2.7].map(e => u => w(u)[0] + w(u)[2] + e), ...xs.slice(11).reverse().map(([, f]) => f)];
    GR.land(P, P.K, steps(a, b, 2), L, { y: (x, u) => this.lie(x, u), col: (x, u) => { const k = this.skin(x, u); return k ? k[1] : this.tone(x, u); }, lay: (x, u) => this.dry(x, u) < -2.4 ? null : (this.skin(x, u) || [G.GRASS])[0] });
  }
  water(P, a, b, o = {}) { return water(P, a, b, u => this.shore(u, -1) - 1.2, u => this.shore(u, 1) + 1.2, u => this.wl(u), { cells: 8, foam: (x, u) => .5 * Math.max(0, noise(x * .6, u * .3) - .62), rough: () => .16, ...o }); }
  // is there room for something k wide at (x, u): on land, clear of the way, below the brink
  free(x, u, k) { const [X, , H] = this.way(u); return this.dry(x, u) > k * .6 && (Math.abs(x - X) > H + k + .7) && Math.abs(x) + k < this.lim(u, Math.sign(x)); }
}
// the way itself. kind: 'red' or 'dark', a lane for wheels with white dashes and beside it a pale strip for feet; 'walk': pale all over. V.way as above
export function path(P, V, a, b, kind = 'red', o = {}) {
  const st = Math.min(P.max, 2), w = V.way, y = u => w(u)[1] + .012, l = u => w(u)[0] - w(u)[2], r = u => w(u)[0] + w(u)[2], m = kind === 'walk' ? l : u => w(u)[0] + w(u)[2] * .42;
  if (kind !== 'walk') { P.floor(a, b, l, m, y, kind === 'red' ? G.GRAIN : G.ASPH, kind === 'red' ? C.red : C.dark, st); P.floor(a, b, u => m(u) - .05, u => m(u) + .05, u => y(u) + .008, G.GRAIN, C.line, st); for (let u = Math.ceil(a / 4.5) * 4.5; u < b - 1.6; u += 4.5) P.floor(u, u + 1.8, v => (l(v) + m(v)) / 2 - .05, v => (l(v) + m(v)) / 2 + .05, v => y(v) + .008, G.GRAIN, C.line, st); }
  P.floor(a, b, m, r, y, kind === 'walk' ? G.GRAIN : G.WEAVE, C.feet, st); if (o.kerb !== 0) for (const [p, q] of [[u => l(u) - .16, l], [r, u => r(u) + .16]]) P.floor(a, b, p, q, u => w(u)[1] + .05, G.GRAIN, C.kerb, st);
}
// two rails of round timber on posts, as the park has them. far: square ones, a third of the work
export function fence(P, a, b, x, y, o = {}) {
  const n = Math.max(1, Math.round((b - a) / (o.gap || 1.9))), c = C.brown; for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n), v = lerp(a, b, Math.min(n, i + 1) / n), p = [x(u), y(u), P.z(u)], q = [x(v), y(v), P.z(v)];
    if (o.far) { P.H.box(p[0] - .07, p[0] + .07, p[1] - .2, p[1] + 1, p[2] - .07, p[2] + .07, W.WOOD, c, 'FRL'); if (i < n) for (const h of [.48, .86]) for (const s of [-1, 1]) { const e = [[p[0] + s * .04, p[1] + h - .05, p[2]], [q[0] + s * .04, q[1] + h - .05, q[2]], [q[0] + s * .04, q[1] + h + .05, q[2]], [p[0] + s * .04, p[1] + h + .05, p[2]]]; s > 0 ? P.H.quad(...e, W.WOOD, mul(c, 1.12)) : P.H.quad(e[1], e[0], e[3], e[2], W.WOOD, mul(c, 1.12)); } continue; }
    P.H.rod([p[0], p[1] - .2, p[2]], [p[0], p[1] + 1, p[2]], .075, W.WOOD, c, 7); if (i < n) for (const h of [.48, .84]) P.H.rod([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .048, W.WOOD, mul(c, 1.12), 6); }
}
// what grows along it: blades that lean over the way's edge (edge), reeds at the water, last year's still standing pale among the new ones (reed), wild grass on the meadow and up the banks (wild): how many of each
export function green(P, V, a, b, n, o = {}) {
  GR.herbs(P, F => { const r = P.r, k = P.mob ? .68 : 1, put = (x, u, w, h, cell, c) => F.tuft(x, V.lie(x, u) - .07, P.z(u), w, h, cell, c, r() * 3.14, (r() - .5) * .26), fresh = v => [v * .62, v, v * .36];
    for (let i = 0; i < (n.edge || 0) * k; i++) { const u = lerp(a, b, r()), [X, , H] = V.way(u), x = X + (r() < .5 ? -1 : 1) * (H + .3 + r() * r() * 1.7); if (V.gap(u) || V.dry(x, u) < -.1 || o.keep && !o.keep(x, u)) continue; const t = .46 + r() * .4, fl = r() < .1; put(x, u, .55 + r() * .5, .35 + r() * .5, fl ? 5 : Math.floor(r() * 4), fl ? [t + .2, t + .2, t + .1] : fresh(t)); }
    // tall ones in clumps close beside the way, so near that they brush the rider's sleeve
    for (let i = 0; i < (n.brush || 0) * k; i++) { const u = lerp(a, b, r()), s = r() < .5 ? -1 : 1, [X, , H] = V.way(u), x = X + s * (H + .34 + r() * .7); if (noise(u * .11 + s * 7, 3) < .5 || V.gap(u) || V.dry(x, u) < -.1 || o.keep && !o.keep(x, u) || o.brush && !o.brush(s, u)) continue; const t = .46 + r() * .4, old = r() < .4; put(x, u, .7 + r() * .5, (old ? 1.15 : .8) + r() * .75, old ? 6 : Math.floor(r() * 4), old ? [t * .98, t * .86, t * .6] : fresh(t)); }
    for (let i = 0; i < (n.reed || 0) * k; i++) { const u = lerp(a, b, r()), s = r() < .5 ? -1 : 1, x = V.shore(u, s) + s * (r() * r() * 3 - .5) * V.skew(u), [X, , H] = V.way(u); if (Math.abs(x - X) < H + .55 || V.gap(u) && Math.abs(x - X) < H + 1.6 || Math.abs(x) > V.lim(u, Math.sign(x)) || o.keep && !o.keep(x, u) || noise(x * .13 + 5, u * .13) < .3) continue; const t = .5 + r() * .4, old = r() < .42, h = 1 + r() * 1.1; put(x, u, .75 + r() * .6, old ? h * 1.15 : h * .85, old ? 6 : Math.floor(r() * 4), old ? [t * .98, t * .86, t * .6] : fresh(t)); }
    for (let i = 0; i < (n.wild || 0) * 2.2 * k; i++) { const u = lerp(a, b, r()), s = r() < .5 ? -1 : 1, [X, , H] = V.way(u), x = X + s * (H + 1.5 + r() * (V.brink(u, s) - H - 1)); if (V.dry(x, u) < .3 || Math.abs(x) > V.lim(u, s) || o.keep && !o.keep(x, u)) continue; const t = .48 + r() * .38, old = r() < .16, fl = r() < .07; put(x, u, .9 + r() * .9, .45 + r() * .75, old ? 6 : fl ? 5 : Math.floor(r() * 4), old ? [t * .98, t * .86, t * .6] : fl ? [t + .2, t + .2, t + .1] : fresh(t)); } }, o.far || 90);
}
// a round bush of willow, grey-green and full from the ground up, k metres across its half
export const BUSH = [[1.16, 1.22, .84], [.96, 1.12, .62], [1.08, 1.08, .56], [.8, 1, .52]];
export function bush(P, V, x, u, k, c = Math.floor(P.r() * 4)) { const y = V.lie(x, u); GR.egg(P, x, y + k * .5, P.z(u), k * .92, k * .82, Math.round((P.mob ? 13 : 18) + k * 5), k * .5, BUSH[c]); }
export function bushes(P, V, a, b, n, ok = () => 1) { const r = P.r; if (P.mob) n *= .78; for (let i = 0, m = 0; i < n * 9 && m < n; i++) { const u = lerp(a, b, r()), s = r() < .5 ? -1 : 1, k = .8 + r() * r() * 1.9, x = s * lerp(5, V.brink(u, s) - 1, r()); if (!V.free(x, u, k) || V.gap(u) && Math.abs(x) < 8 || !ok(x, u, k)) continue; bush(P, V, x, u, k); m++; } }
// clipped azaleas in flower, a few of them
export function azaleas(P, V, a, b, s, d) { const r = P.r; for (let u = a; u < b; u += 9 + r() * 7) for (let i = 0; i < 3; i++) { const x = s * (d + i * .5 + r() * .5), v = u + i * .9, q = .5 + r() * .2; P.L.dome(x, V.lie(x, v) + q * .4, P.z(v), q * 1.2, q * .9, q * 1.2, 13, r() < .55 ? 2 : 1, .5, r, { seg: 6, ring: 2 }); } }
// stones set into a bank: x(u, r)
export function studs(P, V, a, b, x, n, k = .32) { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, (i + r()) / n), X = x(u, r); boulder(P, X, u, V.lie(X, u) - .05, k * (.65 + r() * .85), { n: 6, tone: .9 + r() * .2 }); } }
// up along the street: a fence at the brink, a walk, a row of trees, lamps
export function rim(P, V, a, b, s, o = {}) {
  const e = (u, d) => s * Math.min(V.brink(u, s) + d, V.lim(u, s) - .1), y = u => V.top(u), F = (d0, d1, h, L, c) => s > 0 ? P.floor(a, b, u => e(u, d0), u => e(u, d1), u => y(u) + h, L, c, Math.min(P.max, 6)) : P.floor(a, b, u => e(u, d1), u => e(u, d0), u => y(u) + h, L, c, Math.min(P.max, 6)), r = P.r;
  F(.9, 3.6, .1, G.WEAVE, C.brick); if (o.fence !== 0) fence(P, a, b, u => e(u, .35), u => y(u) + .05, { far: 1, gap: 2.4 });
  for (let u = a + 1 + r() * 4; u < b - 1; u += (o.trees || 7.5) * (.75 + r() * .5)) if (!o.no || !o.no(u)) { const x = V.brink(u, s) + 4.8 + r() * 1.4; if (x < V.lim(u, s) - 1 && !P.room.corners.some(([a, b, q]) => u > a - 3 && u < b + 3 && s * q < 0)) GR.tree(P, s * x, u, y(u), { s: .8 + r() * .35, type: P.mob ? 0 : Math.floor(r() * 3) }); }
  for (let u = a + 5 + r() * 4; u < b - 2; u += 21) if (!o.no || !o.no(u)) { const x = e(u, 4), z = P.z(u), c = C.pole; P.H.rod([x, y(u), z], [x, y(u) + 4.4, z], .055, W.PLAIN, c, 6); P.H.box(Math.min(x, x - s * .9), Math.max(x, x - s * .9), y(u) + 4.32, y(u) + 4.4, z - .07, z + .07, W.PLAIN, c); P.D.box(Math.min(x - s * .3, x - s * .85), Math.max(x - s * .3, x - s * .85), y(u) + 4.29, y(u) + 4.32, z - .05, z + .05, KIT.LAMP, hex('#fff0cf'), 'D'); }
}
// a street over the valley, from u0 to u1: girders side by side on round columns, their heads under a beam; its abutments at x0 and x1. low: the girders' underside, top: the road; cols: [x, first u, gap]...
export function bridge(P, u0, u1, o) {
  const { H, D } = P, { low, top, x0, x1 } = o, N = P.own(netsM(), { cast: true }), len = u1 - u0, soff = low + .62, lamp = u => 1 + .9 * Math.max(0, 1 - Math.abs(((u - u0 + 4.5) % 9 + 9) % 9 - 4.5) / 4), day = u => .6 + .75 * Math.exp(-Math.min(u - u0, u1 - u) / 4.5), net = o.net ?? .035, pale = hex('#a9a8a1'), quad = (e, c, up) => up ? N.quad(...e, 0, c) : N.quad(e[1], e[0], e[3], e[2], 0, [c[1], c[0], c[3], c[2]]);
  const n = Math.max(2, Math.round(len / 2.45)), g = len / n, T = (u, k = 1) => [day(u) * k * 2.9, net, lamp(u)];
  for (let i = 0; i < n; i++) { const p = u0 + g * i, c = p + g / 2, w = .33, z = P.z(c); N.quad([x0, low, z + w], [x0, low, z - w], [x1, low, z - w], [x1, low, z + w], 0, [T(c), T(c), T(c), T(c)]);
    for (const s of [1, -1]) { const zz = z + s * w * .7, e = [[x0, low, zz], [x1, low, zz], [x1, soff, zz], [x0, soff, zz]], d = T(c, .8), t = T(c, .5); s > 0 ? N.quad(...e, 0, [d, d, t, t]) : N.quad(e[1], e[0], e[3], e[2], 0, [d, d, t, t]); }
    if (i < n - 1) { const a = P.z(c + w * .7), b = P.z(c + g - w * .7), t = T(c + g / 2, .55); N.quad([x0, soff, a], [x0, soff, b], [x1, soff, b], [x1, soff, a], 0, t); } }
  // the beams on the columns, and the columns, wet at their feet
  for (const [x, u, gap] of o.cols) { const e = .52, y = low - .5; for (const [s, X] of [[-1, x - e], [1, x + e]]) { const q = [[X, y, P.z(u0 + .5)], [X, y, P.z(u1 - .5)], [X, low, P.z(u1 - .5)], [X, low, P.z(u0 + .5)]], t = [1.7, net, 1.2]; s > 0 ? N.quad(...q, 0, t) : N.quad(q[1], q[0], q[3], q[2], 0, t); } N.quad([x - e, y, P.z(u1 - .5)], [x + e, y, P.z(u1 - .5)], [x + e, y, P.z(u0 + .5)], [x - e, y, P.z(u0 + .5)], 0, [1.2, net * 1.5, 1.2]); N.quad([x - e, y, P.z(u0 + .5)], [x + e, y, P.z(u0 + .5)], [x + e, low, P.z(u0 + .5)], [x - e, low, P.z(u0 + .5)], 0, [2, 0, 1]);
    for (let v = u; v < u1 - .6; v += gap) { const z = P.z(v), f = o.foot(x, v); N.rod([x, f - .3, z], [x, y, z], .45, 0, [day(v) * 1.9, net, lamp(v)], 14); if (Math.abs(x) < 6.2) P.hard(x, v, .45, .45, f - 1, low, 'pole'); } }
  // its walls at both ends, its two faces: beam, parapet, rail
  for (const [x, s] of [[x0, 1], [x1, -1]]) { const e = [[x, low - 2.4, P.z(u0)], [x, low - 2.4, P.z(u1)], [x, low + .62, P.z(u1)], [x, low + .62, P.z(u0)]], t = [1.5, net, 1]; s > 0 ? N.quad(...e, 0, t) : N.quad(e[1], e[0], e[3], e[2], 0, t); }
  for (const [u, s] of [[u0, 1], [u1, -1]]) { const z = P.z(u), f = s > 0 ? 'F' : 'B', w = 62, k = s > 0 ? 1 : .8; H.box(-w, w, low - .02, top - .2, z - s * .3 - .2, z - s * .3 + .2, W.CONC, mul(pale, .86 * k), f + 'D'); H.box(-w, w, top - .2, top + .5, z - .16, z + .16, W.CONC, mul(pale, 1.08 * k), 'FBTD'); for (let x = -w; x <= w; x += 2.5) D.box(x - .04, x + .04, top + .5, top + 1.12, z - .04, z + .04, W.PLAIN, C.rail2, 'FBRL'); for (const y of [.8, 1.12]) H.rod([-w, top + y, z], [w, top + y, z], .035, W.PLAIN, C.rail2, 4); for (let x = x0 + 3; x < x1; x += 6) D.box(x - .04, x + .04, low - .35, low - .02, z - s * .3 - .04, z - s * .3 + .04, W.PLAIN, HC.zinc, 'FBRL'); }
  for (let u = u0 + 4.5; u < u1; u += 9) D.box(o.lampX - .6, o.lampX + .6, low - .1, low - .02, P.z(u) - .07, P.z(u) + .07, KIT.LAMP, hex('#ffe9c0').map(v => v * .5), 'FBRLD'); P.floor(u0, u1, -62, 62, top - .02, G.ASPH, hex('#66666a'), 60);
}
// the offices across the valley, each square on the map: [kind, X0, X1, F0, F1, height]; hung on the way from n0 to n1
export function offices(P, M, n0, n1, list, show, turn = 0) { FC.init(P.mob); M.build(P, n0, n1, Q => towers(Q, list.map(([k, x0, x1, f0, f1, h], i) => FC.office([x0, -f1, x1, -f1, x1, -f0, x0, -f0], h, 310 + i * 11 + Math.round(Math.abs(x0)), k, { rich: false, road: null, ends: true }))), { show, face: turn }); }
// a squared block of granite, its foot dark where it stands in the water (wl); yaw: how askew it lies
export function block(P, x, u, hx, hu, y0, y1, wl, yaw = 0, c = C.granite) { const { H } = P, f = { x, y: 0, z: P.z(u), ux: Math.cos(yaw), uz: -Math.sin(yaw), wx: Math.sin(yaw), wz: Math.cos(yaw) }, m = Math.min(y1 - .04, wl + .1), t = .86 + P.r() * .3; P.on(f, () => { H.box(-hx, hx, y0, m, -hu, hu, W.STONE, mul(c, .42 * t), 'FBRL'); H.box(-hx, hx, m, y1, -hu, hu, W.STONE, mul(c, .74 * t), 'FBRL'); H.box(-hx, hx, y1 - .001, y1, -hu, hu, W.STONE, mul(c, .84 * t), 'T'); }, [H]); }

// water running thin over a level step from u1 to u0, toward the rider, at y (the falling water's own picture, laid flat)
export function sheet(P, x0, x1, u0, u1, y, c = 1) { const K = P.own(fallM(), { cast: false, order: 2 }), n = Math.max(1, Math.round((x1 - x0) / 3)); for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), v = (u1 - u0) / 3.2; K.quad([a, y, P.z(u0)], [b, y, P.z(u0)], [b, y, P.z(u1)], [a, y, P.z(u1)], 0, [c, c, c], [a / 2.4, v, b / 2.4, v, b / 2.4, 0, a / 2.4, 0]); } }
// concrete a hand's breadth under clear water: dark, a joint every 3 m, green in the pores; the water over it is what shines, its ripples running across the way. 3 m a picture
const fordM = () => once('ford', () => { const wrap = (g, w, x, y, f) => { for (const a of [-w, 0, w]) for (const b of [-w, 0, w]) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } }, spot = (g, w, r, n, a, b, col, turn = 3) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * w, A = a[0] + r() * a[1], B = b[0] + r() * b[1], d = r() * turn, c = col(r); wrap(g, w, x, y, () => { g.rotate(d); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, A, B, 0, 0, 7); g.fill(); }); } }, all = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const t = all(TX.canvasTex(512, 512, (g, w) => { const r = TX.rng(31); g.fillStyle = '#5b5e57'; g.fillRect(0, 0, w, w); spot(g, w, r, 200, [10, 60], [6, 26], r => r() < .6 ? `rgba(34,38,32,${.05 + r() * .1})` : `rgba(176,178,162,${.04 + r() * .08})`); spot(g, w, r, 60, [6, 22], [4, 9], () => 'rgba(70,88,40,.2)'); for (let i = 0; i < 2200; i++) { g.fillStyle = i % 2 ? 'rgba(26,28,24,.3)' : 'rgba(196,198,184,.2)'; g.fillRect(r() * w, r() * w, 1 + r() * 2, 1 + r() * 2); } g.fillStyle = 'rgba(20,22,18,.75)'; g.fillRect(0, 0, w, 4); }, { repeat: 1 })); t.repeat.set(1 / 3, 1 / 3);
  const b = all(TX.canvasTex(256, 256, (g, w) => { const r = TX.rng(8); g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); spot(g, w, r, 420, [10, 34], [1.5, 5], r => r() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)', .5); }, { repeat: 1 })); b.colorSpace = THREE.NoColorSpace; b.repeat.set(1 / 2.3, 1 / 2.3);
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.6, vertexColors: true, roughness: .1, envMapIntensity: 1.25, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }); });   // over the ground's own offset (js/promenade.js)
export const fordKit = P => P.own(fordM(), { cast: false });
// a rail of steel tube on posts along x(u), its foot at y(u)
export function tube(P, a, b, x, y) { const n = Math.max(1, Math.round((b - a) / 2)), c = C.rail2; for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n), v = lerp(a, b, Math.min(n, i + 1) / n); P.H.rod([x(u), y(u), P.z(u)], [x(u), y(u) + 1.1, P.z(u)], .03, W.PLAIN, c, 6); if (i < n) for (const [h, k] of [[1.1, .034], [.6, .02]]) P.H.rod([x(u), y(u) + h, P.z(u)], [x(v), y(v) + h, P.z(v)], k, W.PLAIN, c, 5); } }

/* ---------- what stands along the ways of a park here ---------- */
export const seat = (P, x, u, y, s) => { const { H, r } = P; for (let i = 0; i < 4; i++) P.box(H, x - .21 + i * .14, u, .058, .88, y + .4, y + .45, W.WOOD, mul(hex('#8a4f38'), .9 + r() * .25)); for (const e of [-.94, .94]) P.box(H, x, u + e, .3, .07, y, y + .62, W.STONE, C.kerb); for (const q of [.58, .74]) P.box(H, x + s * .27, u, .025, .88, y + q, y + q + .1, W.WOOD, hex('#8a4f38')); };   // red-brown slats between grey ends; s: the side its back is on
export const lamp = (P, x, u, y, s) => { const { H, D } = P, z = P.z(u); H.rod([x, y - .1, z], [x, y + 4.4, z], .055, W.PLAIN, C.pole, 7); H.box(Math.min(x, x - s * .9), Math.max(x, x - s * .9), y + 4.32, y + 4.4, z - .07, z + .07, W.PLAIN, C.pole); D.box(Math.min(x - s * .3, x - s * .85), Math.max(x - s * .3, x - s * .85), y + 4.29, y + 4.32, z - .05, z + .05, KIT.LAMP, hex('#fff0cf'), 'D'); };
// young trees tied to three poles each
export const young = (P, x, u, y, s = .72) => { GR.tree(P, x, u, y, { s, bg: 1, type: P.mob ? 0 : undefined }); const z = P.z(u); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; P.D.rod([x + Math.cos(a) * .75, y - .1, z + Math.sin(a) * .75], [x + Math.cos(a) * .09, y + 1.5, z + Math.sin(a) * .09], .028, W.WOOD, hex('#a5845c'), 5); } };
// what is painted on such a way: a bicycle, a person on foot
export const bikeMark = (g, w, h) => { g.strokeStyle = '#f3f0e6'; g.lineWidth = 9; g.lineCap = 'round'; for (const y of [.26, .74]) { g.beginPath(); g.arc(w / 2, h * y, 34, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(w / 2, h * .26); g.lineTo(w * .62, h * .5); g.lineTo(w / 2, h * .74); g.lineTo(w * .4, h * .5); g.lineTo(w * .62, h * .36); g.moveTo(w * .4, h * .5); g.lineTo(w * .62, h * .5); g.moveTo(w * .3, h * .22); g.lineTo(w * .62, h * .3); g.stroke(); }, feetMark = (g, w, h) => { g.fillStyle = '#f7f4ea'; g.beginPath(); g.arc(w / 2, h * .16, 17, 0, 7); g.fill(); g.strokeStyle = '#f7f4ea'; g.lineCap = 'round'; g.lineWidth = 20; g.beginPath(); g.moveTo(w / 2, h * .3); g.lineTo(w / 2, h * .56); g.stroke(); g.lineWidth = 13; g.beginPath(); g.moveTo(w / 2, h * .56); g.lineTo(w * .3, h * .86); g.moveTo(w / 2, h * .56); g.lineTo(w * .7, h * .84); g.moveTo(w / 2, h * .32); g.lineTo(w * .26, h * .5); g.moveTo(w / 2, h * .32); g.lineTo(w * .74, h * .48); g.stroke(); };
// the bar that shuts the way down when the water rises, swung open: it lies along the way beside its post
export const barrier = (P, x, u, y) => { const { H } = P, z = P.z(u); H.rod([x, y - .1, z], [x, y + 1.15, z], .07, W.PLAIN, hex('#c9a02c'), 8); for (let i = 0; i < 8; i++) H.box(x - .035, x + .035, y + .92, y + 1.02, z - .1 - (i + 1) * .42, z - .1 - i * .42, W.PLAIN, i % 2 ? hex('#cfccc2') : hex('#b23a2a'), 'FRLTD'); };
// trees that stand far out beside a corner, given on the map: [X, F, size]
export const grown = (P, M, n0, n1, list) => M.build(P, n0, n1, Q => { for (const [x, f, s] of list) { const t = CITY.tree(x, s, P.mob ? 0 : undefined, true, false); t.position.y = -.1; Q.extra.push([t, f]); } });

// what one rides toward before a bend: the far bank, its shrubs in groups, stones between them. s: the bend's outer side
export function facing(P, V, a, b, s, n) { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, (i + r()) / n), d = V.toe(u, s) + V.run(u, s) * (.1 + r() * .8); for (let k = 0, m = 1 + Math.floor(r() * 3); k < m; k++) bush(P, V, s * (d + (r() - .5) * 3), u + (r() - .5) * 2.4, .7 + r() * 1.1); } studs(P, V, a, b, () => s * (V.toe(a, s) + r() * V.run(a, s)), n * 2, .46); }

/* ---------- birds ---------- */
// list: [x, y, u, yaw]; heron: white and long legged, else ducks. They fly up when the rider is near metres off, across to side s
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
export function birds(P, heron, list, o = {}) {
  const g = SIDE.birdGeo(heron), m = new THREE.InstancedMesh(g, SIDE.materialsOf().bird, list.length), f = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2), near = o.near || 44, size = heron ? 1.35 : 1.15, r = P.r; g.setAttribute('aF', f); m.frustumCulled = false; m.castShadow = heron; const B = list.map(([x, y, u, yaw = 0, s = Math.sign(x) || 1], i) => ({ x, y, u, yaw, s, go: 0, wait: r() * .35, ph: r() * 6, k: .8 + r() * .5, i })); let t = 0; P.add.push(m);
  const put = () => { for (const b of B) { let { x, y, yaw } = b, z = P.z(b.u), fl = 0, k = size; if (b.go) { const q = Math.max(0, b.go - b.wait), v = (heron ? 7 : 9) * Math.min(1, q / .7); fl = Math.min(1, q * 5); x += b.s * v * q * .8 * b.k; z -= q * (heron ? 6 : 12); y += Math.min(18, q * q * 1.2 + q * (heron ? 2.2 : 1.2)); yaw = -b.s * 1.05; if (q > 7) k = 0; } else if (!heron) { const w = t * .16 + b.ph; x += Math.cos(w) * .6; z += Math.sin(w) * .8; yaw = -w + Math.PI; } m.setMatrixAt(b.i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(fl * .15, yaw, 0)), _s.setScalar(k))); f.setXY(b.i, fl, b.ph); } m.instanceMatrix.needsUpdate = f.needsUpdate = true; };
  put(); P.tick((u, dt) => { t += dt; for (const b of B) { const a = b.u - u; if (b.go) { b.go += dt; if (a > near + 60 || a < -60) b.go = 0; } else if (a < near && a > -2) b.go = 1e-3; } put(); });
}
// towers of flats beyond the banks, square in the leg at leg: [x0, x1, u0, u1, height, paint]
export const flats = (P, leg, near, list) => { list.forEach(([a, b, c, d, h, v], i) => HM.tower(P, leg, near, [a, b, c, d], h, 40 + i * 7 + Math.round(Math.abs(a)), v)); };
export const finish = f => P => { running(P); f(P); GR.done(P, GR.leafy('brook', 0xffffff)); HM.towersUp(P); };
