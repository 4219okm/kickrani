/* 수공간 광장: the court of shallow dark water between the towers beside the station. Many-sided slabs of pale granite float on it like crazy paving, birches stand on small
   islands edged with weathered steel, a long glass wall with dark mullions rises straight out of the water with an escalator behind it, and a curved deck on round columns closes it:
   a pale rim, leaning grey panels, panes of glass and big round planters above, a dark tiled floor with grey pebbles to sit on below. The way: over the slabs, through under the deck,
   round to the right where the slabs lie awash, up a ramp, over the water stair in one leap, along the upper deck, off its edge, left over the last slabs and out to the street.
   Nearly all of it is given in metres of the map (MAP: X to the right, F ahead, as the way starts). */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { World, towers } from './world.js';
import { GROUND, noiseTex } from '../gfx.js';
import * as FC from '../facade.js';
import * as CITY from '../city.js';
import * as TX from '../tex.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import * as T from './glass.js';
import { lamp, young } from './shore.js';
import { standers } from './people.js';
const { G, W, hex, mul, GLOW, ROOM } = KIT, { steps, clamp, TAU } = GR, R = ROOMS.find(r => r.id === 'site'), LEN = R.d1 - R.d0;
const L0 = [], Y = u => lineAt(R, clamp(u, 0, LEN), L0)[1], HWAY = u => lineAt(R, clamp(u, 0, LEN), L0)[2], MAP = new World(R), h01 = (i, j, k = 0) => FC.hsh(i * 7919 + j * 10473 + k * 977);
const on = (X, F, n0, n1) => MAP.from(X, F, n0, n1);
const LAKE = -.1, UP = 3.4, RING = 5, X0 = -6, F0 = 30, R1 = 33, F2 = MAP.at(200)[1], XA = u => MAP.at(u)[0];   // the water; the two decks' heights; the curved one's middle and radius; where the second leg runs
const RAMP = [151, 174.8], GAP = [176, 197], EDGE = 255, ST = LEN - 9, BACK = 104;
const C = { slab: hex('#bdbcb7'), pave: hex('#a6a29a'), wet: hex('#6b6b67'), under: hex('#8a7462'), rim: hex('#d8d6cf'), panel: hex('#919296'), conc: hex('#9b9a95'), sof: hex('#8b8a86'), stone: hex('#8d8881'), steel: hex('#3d3a36'), frame: hex('#20272a'), dark: hex('#26292b'), tub: hex('#aaaca8'), tread: hex('#8f8c84'), pebble: hex('#6f7276'), soil: hex('#4a3d2e'), grass: hex('#56673a'), asph: hex('#5c5c60'), line: hex('#dedacd'), kerb: hex('#b9b4a8'), gold: hex('#c9a53a'), warm: hex('#ffe3b4'), cool: hex('#dfeedd'), green: hex('#5f7a6c'), glass: hex('#142024'), room: hex('#6a5a40') };

/* ---------- materials ---------- */
const MATS = {}, once = (k, f) => MATS[k] || (MATS[k] = f());
const mirrored = k => `#include <dithering_fragment>\n\t#ifdef OPAQUE\n\tgl_FragColor.a = 1. + .19 * ${k};\n\t#endif`, still = () => { if (!GROUND.noise.value) GROUND.noise.value = noiseTex(); return GROUND.noise; };
// a hand's breadth of clear brown water over dark pebbles: the bed where one looks down into it, further off what stands on it and the sky (the film pass lays them in: js/gfx.js). uv in metres of the map
export const lake = () => once('lake', () => {
  const t = TX.canvasTex(512, 512, (g, n) => { const r = TX.rng(71); g.fillStyle = '#191a12'; g.fillRect(0, 0, n, n); for (let i = 0; i < 3600; i++) { const e = 3 + r() * r() * 11, x = r() * n, y = r() * n, a = r() * 3.14, q = .6 + r() * .35, l = 9 + r() * 19; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const X = x + ox, Y2 = y + oy; if (X < -14 || X > n + 14 || Y2 < -14 || Y2 > n + 14) continue; g.fillStyle = `hsl(${44 + r() * 36},${14 + r() * 16}%,${l}%)`; g.beginPath(); g.ellipse(X, Y2, e, e * q, a, 0, 7); g.fill(); } } }, { repeat: 1 });
  t.repeat.set(1 / 2.2, 1 / 2.2); const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .07, metalness: 0, envMapIntensity: 1.15 }), N = still();
  m.onBeforeCompile = sh => { sh.uniforms.uT = CITY.C.wind; sh.uniforms.tGNoise = N; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSc = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc; uniform sampler2D tGNoise; uniform float uT;').replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= .55 + .9 * texture2D( tGNoise, vSc * .043 ).g;')
      .replace('#include <normal_fragment_maps>', '{ vec2 q = vSc * .16; vec3 a = texture2D( tGNoise, q + uT * vec2( .016, .01 ) ).rgb, b = texture2D( tGNoise, q * 2.9 - uT * vec2( .03, .018 ) ).rgb; normal = normalize( normal + ( viewMatrix * vec4( a.r + b.g - 1., 0., a.b + b.r - 1., 0. ) ).xyz * .045 ); }').replace('#include <dithering_fragment>', mirrored('1.')); };
  m.customProgramCacheKey = () => 'lake'; return m;
});
// the slabs' stone: long pieces of pale granite laid side by side, no two alike, rust and moss along the joints. wet: with a film of water on it
const stoneMap = () => once('stoneMap', () => { const t = TX.canvasTex(1024, 1024, (g, n) => { const r = TX.rng(83); g.fillStyle = '#5d584c'; g.fillRect(0, 0, n, n); const nx = 4, ny = 8, w = n / nx, h = n / ny;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const v = 196 + r() * 44, o = (y % 2) * w * .5, k = r() * 9; for (const q of [0, -n]) { g.fillStyle = `rgb(${v | 0},${v - 2 | 0},${v - 7 - k * .6 | 0})`; g.fillRect(x * w + o + q + 1.5, y * h + 1.5, w - 3, h - 3); } }
  for (let i = 0; i < 26000; i++) { const a = r(), s = 1 + r() * 1.7; g.fillStyle = a < .55 ? `rgba(92,88,82,${r() * .3})` : `rgba(255,253,246,${r() * .34})`; g.fillRect(r() * n, r() * n, s, s); }
  for (let i = 0; i < 120; i++) { const x = r() * n, y = Math.round(r() * ny) * h + (r() - .5) * 10, l = 20 + r() * 90, e = 3 + r() * 16, c = g.createRadialGradient(0, 0, 1, 0, 0, l); c.addColorStop(0, `rgba(${r() < .6 ? '142,108,66' : '92,94,66'},${.08 + r() * .2})`); c.addColorStop(1, 'rgba(120,100,70,0)'); g.save(); g.translate(x, y); g.scale(1, e / 24); g.fillStyle = c; g.beginPath(); g.arc(0, 0, l, 0, 7); g.fill(); g.restore(); } }, { repeat: 1 }); t.repeat.set(1 / 4.8, 1 / 4.8); return t; });
export const stone = (wet = 0) => once('stone' + wet, () => { const m = new THREE.MeshStandardMaterial({ map: stoneMap(), vertexColors: true, roughness: wet ? .2 : .86, metalness: 0, envMapIntensity: wet ? .9 : .6 }); if (!wet) return m; const N = still();
  m.onBeforeCompile = sh => { sh.uniforms.tGNoise = N; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tGNoise;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\t#ifdef OPAQUE\n\t{ float pd = texture2D( tGNoise, vMapUv * .9 ).r * .6 + texture2D( tGNoise, vMapUv * 3.1 ).g * .4; gl_FragColor.a = 1. + .19 * ( .35 + .55 * smoothstep( .38, .56, pd ) ); }\n\t#endif'); }; m.customProgramCacheKey = () => 'stonewet'; return m; });
// the underside of a deck: pale metal panels with their joints. What light there is comes up from the ground, more than a flat lamp from below would say; k: from water, which plays on it
export const soffit = (k = 0) => once('soffit' + k, () => { const t = TX.canvasTex(256, 256, (g, n) => { const r = TX.rng(23); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const v = 222 + r() * 22; g.fillStyle = `rgb(${v | 0},${v | 0},${v - 5 | 0})`; g.fillRect(x * n / 4, y * n / 2, n / 4, n / 2); } g.fillStyle = 'rgba(40,40,40,.75)'; for (let i = 0; i < 4; i++) g.fillRect(i * n / 4, 0, 2, n); g.fillRect(0, 0, n, 2); g.fillRect(0, n / 2, n, 2); }, { repeat: 1 }); t.repeat.set(1 / 4.8, 1 / 4.8);
  const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .6, metalness: 0, envMapIntensity: .5 }), N = still(); m.onBeforeCompile = sh => { sh.uniforms.uT = CITY.C.wind; sh.uniforms.tGNoise = N; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSc = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc; uniform sampler2D tGNoise; uniform float uT;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n\t{ float w = 0.; ${k ? 'vec2 q = vSc * .11; float a = texture2D( tGNoise, q + uT * vec2( .011, .007 ) ).g, b = texture2D( tGNoise, q * 1.6 - uT * vec2( .009, .013 ) ).r; w = smoothstep( .11, .0, abs( a - b ) ) * .9 + a * .5;' : ''} reflectedLight.indirectDiffuse *= vec3( .92, 1., 1.2 ) * ( 3.1 + w * 1.7 ); }`); }; m.customProgramCacheKey = () => 'soffit' + k; return m; });
// a painted front: draw(night) gives what paints it by day (0) and its lit windows (1), which glow after dark
export const front = (k, draw) => once(k, () => { const n = 512, m = new THREE.MeshStandardMaterial({ map: TX.canvasTex(n, n, draw(0), { repeat: 1 }), emissiveMap: TX.canvasTex(n, n, draw(1), { repeat: 1 }), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: .7, metalness: 0 }); CITY.night.mats.push({ userData: { lamp: 1 }, set emissiveIntensity(v) { m.emissiveIntensity = v / 4 * .8; } }); return m; });
// white, with deep square windows set to and fro, dark by day, some lit after dark
const whiteFront = () => front('white', night => (g, w, h) => { const r = TX.rng(97); g.fillStyle = night ? '#000' : '#d3d1ca'; g.fillRect(0, 0, w, h); const c = 6, f = 6, a = w / c, b = h / f; for (let y = 0; y < f; y++) for (let x = 0; x < c; x++) { const o = (r() - .5) * a * .34, X = x * a + a * .2 + o, Y2 = y * b + b * .2, e = a * .58, k = b * .6, on2 = r() < .4; if (night) { if (on2) { g.fillStyle = r() < .6 ? '#c9a468' : '#8f9a9c'; g.fillRect(X, Y2, e, k); } continue; } g.fillStyle = '#a9a8a4'; g.fillRect(X - 5, Y2 - 5, e + 10, k + 10); g.fillStyle = '#8b8b89'; g.fillRect(X - 5, Y2 - 5, e + 10, 7); const s = g.createLinearGradient(0, Y2, 0, Y2 + k); s.addColorStop(0, '#1b2429'); s.addColorStop(1, '#3d5058'); g.fillStyle = s; g.fillRect(X, Y2, e, k); if (r() < .4) { g.fillStyle = 'rgba(200,205,200,.35)'; g.fillRect(X, Y2, e, k * (.2 + r() * .5)); } g.fillStyle = '#262c30'; g.fillRect(X + e * .48, Y2, 2, k); } });

/* ---------- on the map ---------- */
const z = F => -F;
// something flat with any number of corners (X, F: against the clock), its side down to y1
function plate(K, o, y, c, o2 = {}) {
  const n = o.length, k = K.p.length / 3, a = o2.turn || 0, ca = Math.cos(a), sa = Math.sin(a), [sx, sy] = o2.shift || [0, 0], yy = typeof y === 'function' ? y : () => y; for (const [X, F] of o) K.vert(X, yy(X, F), -F, 0, 1, 0, c, X * ca - F * sa + sx, X * sa + F * ca + sy, 0); for (let i = 1; i < n - 1; i++) K.i.push(k, k + i, k + i + 1);
  if (o2.down !== undefined) for (let i = 0; i < n; i++) { const p = o[i], q = o[(i + 1) % n]; K.quad([p[0], o2.down, -p[1]], [q[0], o2.down, -q[1]], [q[0], yy(...q), -q[1]], [p[0], yy(...p), -p[1]], 0, o2.side || mul(c, .2)); }
}
// the crazy paving: a many-sided stone round each point of a shaken grid, all it is nearest to but for a gap. The way's own lie close; a stride beside it they come apart, some are broken small or missing, and more and more water lies between them
const CELL = 2.4, seedAt = (i, j) => [(i + .5 * (j & 1)) * CELL + (h01(i, j) - .5) * 1.4, j * CELL * .87 + (h01(i, j, 1) - .5) * 1.3];
function shape(i, j, gap) {
  const [x, f] = seedAt(i, j); let o = [[x - 5, f - 5], [x + 5, f - 5], [x + 5, f + 5], [x - 5, f + 5]];
  for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { if (!p && !q) continue; const [a, b] = seedAt(i + p, j + q), dx = a - x, df = b - f, l = Math.hypot(dx, df), nx = dx / l, nf = df / l, d = (x + dx / 2) * nx + (f + df / 2) * nf - gap, out = []; for (let k = 0; k < o.length; k++) { const s = o[k], t = o[(k + 1) % o.length], u = s[0] * nx + s[1] * nf - d, v = t[0] * nx + t[1] * nf - d; if (u <= 0) out.push(s); if (u < 0 && v > 0 || u > 0 && v < 0) { const w = u / (u - v); out.push([s[0] + (t[0] - s[0]) * w, s[1] + (t[1] - s[1]) * w]); } } o = out; if (o.length < 3) return null; }
  return o.filter((p, k) => { const q = o[(k + 1) % o.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .16; });
}
// a, b: whose piece it is (metres of the way); no(X, F): where none lies
function mosaic(P, Q, a, b, [x0, x1, f0, f1], o = {}) {
  const K = Q.own(stone(), { cast: false }), wetK = Q.own(stone(1), { cast: false });
  for (let j = Math.floor(f0 / CELL / .87) - 1; j * CELL * .87 < f1 + 2; j++) for (let i = Math.floor(x0 / CELL) - 1; i * CELL < x1 + 2; i++) {
    const [X, F] = seedAt(i, j); if (X < x0 || X > x1 || F < f0 || F > f1) continue; const q = on(X, F, Math.max(0, a - 24), Math.min(LEN, b + 24)), u = q[1]; if (u < a || u >= b) continue;
    const d = Math.abs(q[0]), e = d - HWAY(u), way = e < .2, off = clamp((e - .9) / 8, 0, 1), k = h01(i, j, 3), bit = e > .9 && k < .32 + .3 * off; if (bit && h01(i, j, 7) < .45 || o.no && o.no(X, F, d)) continue;
    let s = shape(i, j, way ? d < 2.2 ? .085 : .11 : e < .9 ? .17 : .2 + .22 * h01(i, j, 4) + .24 * off); if (!s || s.length < 3) continue; if (bit) { const m = .28 + .3 * h01(i, j, 8); s = s.map(([x, f]) => [X + (x - X) * m, F + (f - F) * m]); } const tone = .74 + .3 * h01(i, j, 5), awash = way && Y(u) < -.05, h = way ? (x, f) => Y(on(x, f, u - 6, u + 6)[1]) + .012 : () => .012 + (k - .5) * .03;
    plate(awash ? wetK : K, s, h, awash ? mul(C.wet, tone * 1.15) : mul(C.slab, tone), { turn: h01(i, j, 6) * TAU, shift: [k * 9, tone * 7], down: LAKE - .08, side: mul(C.wet, .24) });
  }
}
// water under all of it
const water = (Q, x0, x1, f0, f1) => { const K = Q.own(lake(), { cast: false }), X = steps(x0, x1, 22), F = steps(f0, f1, 22); for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < F.length - 1; j++) K.quad([X[i], LAKE, -F[j]], [X[i + 1], LAKE, -F[j]], [X[i + 1], LAKE, -F[j + 1]], [X[i], LAKE, -F[j + 1]], 0, [1, 1, 1]); };
const slab = (K, x0, x1, f0, f1, y0, y1, L, c, f = 'FBRLT') => K.box(x0, x1, y0, y1, -f1, -f0, L, c, f);
// paving round the water, and the pale kerb between the two: a line of [X, F]
const apron = (Q, x0, x1, f0, f1) => { for (let x = x0; x < x1 - .1; x += 14) for (let f = f0; f < f1 - .1; f += 14) { const b = Math.min(x1, x + 14), e = Math.min(f1, f + 14); Q.K.quad([x, .004, -f], [b, .004, -f], [b, .004, -e], [x, .004, -e], G.WEAVE, C.pave); } };
const kerb = (Q, x0, x1, f0, f1) => slab(Q.H, x0, x1, f0, f1, LAKE - .1, .05, W.STONE, C.rim);
// an island: a many-sided box of weathered steel plate, grass and low plants in it, birches held by poles. [X, F, half its width, how many corners, its birches: [dx, df, height, stems]]
const ISLES = [[-8.2, 25, 2.7, 6, [[-.7, .4, 9.4, 3], [1, -.6, 7.6, 2]]], [8.2, 18, 2.4, 5, [[0, .2, 9, 3]]], [9.4, 36, 3, 6, [[-.8, -.5, 8.4, 2], [1, .8, 9.8, 3]]], [-8.4, 41.4, 2.3, 5, [[.2, 0, 8.8, 3]]], [-8.2, 53, 1.9, 6, []], [7.6, 50, 2.1, 5, [[0, 0, 8.8, 2]]], [17.4, 27, 1.8, 5, []], [-15.4, 15.6, 1.8, 6, [[0, 0, 7.4, 2]]],
  [-10.5, 122, 2.9, 6, [[-.8, .4, 9.2, 3], [1, -.7, 8, 2]]], [-6.6, 138.4, 2.6, 5, [[0, 0, 9.6, 3]]], [9.6, 143, 2.8, 6, [[-.9, .3, 8.6, 2], [.9, -.4, 9.8, 3]]], [27.4, 142.6, 2.5, 5, [[0, 0, 9, 3]]], [22, 116.4, 2.2, 6, []], [43.6, 142.4, 2.8, 6, [[-.8, 0, 9.4, 3], [1, .5, 8.2, 2]]], [36, 118.4, 2.8, 5, [[0, 0, 9, 2]]], [60, 144, 2.7, 6, [[0, 0, 10, 3]]], [57, 119.6, 2.6, 5, [[.4, 0, 9.4, 3]]],
  [80, 145.6, 2.5, 6, [[0, 0, 11, 3]]], [97, 146.4, 2.6, 5, [[-.6, 0, 11.4, 2], [1, 0, 10, 2]]], [116, 144.6, 2.6, 6, [[0, 0, 11, 3]]], [141.4, 121.6, 2.6, 5, [[0, .2, 9.4, 3]]], [146, 142.4, 2.6, 6, [[-.7, 0, 8.8, 2], [.9, .5, 9.6, 3]]], [158, 119.8, 2.4, 6, [[0, 0, 9.2, 2]]], [168.6, 151, 2.5, 5, []]];
const isle = (X, F, m = .5) => ISLES.some(([x, f, r]) => Math.hypot(X - x, F - f) < r + m);
function island(Q, i) {
  const [X, F, rad, n, trees] = ISLES[i], P = Q, r = Q.r, o = Array.from({ length: n }, (_, k) => { const a = (k + (h01(i, k) - .5) * .5) / n * TAU, q = rad * (.92 + .22 * h01(i, k, 1)); return [X + Math.cos(a) * q, F + Math.sin(a) * q]; }), top = .34, c = mul(C.steel, .8 + .4 * h01(i, 9));
  for (let k = 0; k < n; k++) { const p = o[k], q = o[(k + 1) % n], w = .975; Q.H.quad([p[0], LAKE - .02, -p[1]], [q[0], LAKE - .02, -q[1]], [q[0], top, -q[1]], [p[0], top, -p[1]], W.STUCCO, [mul(c, .55), mul(c, .55), c, c]); const pi = [X + (p[0] - X) * w, F + (p[1] - F) * w], qi = [X + (q[0] - X) * w, F + (q[1] - F) * w]; Q.H.quad([p[0], top, -p[1]], [q[0], top, -q[1]], [qi[0], top, -qi[1]], [pi[0], top, -pi[1]], W.PLAIN, mul(c, 1.5)); }
  for (let k = 1; k < n - 1; k += 2) { const a = o[0], b = o[k], d = o[k + 1], e = o[Math.min(n - 1, k + 2)]; Q.K.quad([a[0], top - .05, -a[1]], [b[0], top - .05, -b[1]], [d[0], top - .05, -d[1]], [e[0], top - .05, -e[1]], G.GRASS, mul(C.grass, .8 + .3 * h01(i, k, 4))); }
  for (let k = 0; k < (P.mob ? 15 : 34); k++) { const a = r() * TAU, q = rad * .86 * Math.sqrt(r()); Q.L.tuft(X + Math.cos(a) * q, top - .08, -(F + Math.sin(a) * q), .5 + r() * .5, .22 + r() * .4, r() < .7 ? 4 : 5, [.8 + r() * .25, .95 + r() * .15, .55 + r() * .2], r, .7); }
  for (const [dx, df, h, m] of trees) birch(Q, X + dx, F + df, top - .06, h, m);
}
// a birch of a few stems, its leaves few and yellow-green, held by dark poles
function birch(P, X, F, y, h, stems) {
  const x = X, zc = -F, r = P.r;
  for (let s = 0; s < stems; s++) { const a = s / stems * TAU + r(), e = stems > 1 ? .12 : 0, H = h * (s ? .74 + r() * .2 : 1), bx = Math.cos(a) * (.1 + H * .035), bz = Math.sin(a) * (.1 + H * .035), at = t => [x + Math.cos(a) * e + bx * t * 1.5 + Math.sin(t * 5 + s) * .06, y + H * t, zc + Math.sin(a) * e + bz * t * 1.5]; GR.trunk(P, [at(-.02), at(.3), at(.62), at(1)], [.062, .05, .034, .012].map(v => v * (.8 + h * .035)), 'birch', P.mob ? 5 : 7, [1.25, 1.24, 1.2]);
    for (let k = 0; k < (P.mob ? 3 : 5); k++) { const t = .42 + k * .11 + r() * .06, p = at(t), g = r() * TAU, l = (1.1 - t) * 1.7; GR.trunk(P, [p, [p[0] + Math.cos(g) * l, p[1] + l * .95, p[2] + Math.sin(g) * l]], [.016, .006], 'birch', 3); }
    for (const [t, q, n] of [[.5, .72, 4], [.66, .95, 7], [.82, .8, 6], [.96, .5, 3]]) { const p = at(t); GR.egg(P, p[0] + (r() - .5) * .5, p[1], p[2] + (r() - .5) * .5, q * (.8 + h * .03), h * .1, Math.ceil(n * (P.mob ? .75 : 1.3)), .42, [1.75 + r() * .35, 1.62, .5]); } }
  for (let k = 0; k < 4; k++) { const a = k * 1.571 + .5, g = .85 + r() * .15; P.D.rod([x + Math.cos(a) * g, y - .05, zc + Math.sin(a) * g], [x - Math.cos(a) * .12, y + 1.75 + r() * .2, zc - Math.sin(a) * .12], .03, W.PLAIN, C.dark, 5); }
}
const panes = Q => T.own(Q, T.mat.pane(), { cast: false, recv: false, order: 3 });
/* a long glass front standing in the water: dark mullions, greenish rooms of two floors behind it, lines of light, an escalator. fr: its frame (x along it, z out of it), L its length, h its height */
function glazed(Q, fr, L, h, o = {}) {
  const pane = panes(Q), { H } = Q, mid = o.mid ?? 4.4, dep = o.dep ?? 6.5;
  Q.on(fr, () => {
    H.quad([0, -.1, -dep], [L, -.1, -dep], [L, mid, -dep], [0, mid, -dep], ROOM + W.STUCCO, [mul(C.green, .55), mul(C.green, .55), mul(C.green, .85), mul(C.green, .85)]); if (h > mid) H.quad([0, mid, -dep], [L, mid, -dep], [L, h, -dep], [0, h, -dep], ROOM + W.STUCCO, [C.green, C.green, mul(C.green, .7), mul(C.green, .7)]);
    H.quad([0, .02, 0], [L, .02, 0], [L, .02, -dep], [0, .02, -dep], W.STONE, mul(C.conc, .5)); if (h > mid) { H.box(0, L, mid - .3, mid, -dep, -.5, W.PLAIN, mul(C.conc, .6), 'FTD'); H.quad([0, h - .02, -dep], [L, h - .02, -dep], [L, h - .02, 0], [0, h - .02, 0], W.PLAIN, mul(C.conc, .7)); }
    for (let i = 0; i < 2; i++) for (const y of h > mid ? [mid - .34, h - .1] : [h - .1]) H.box(.6, L - .6, y - .05, y, -2.2 - i * 2.6, -2.05 - i * 2.6, GLOW, C.cool, 'FD');
    for (let x = 3; x < L; x += 6) H.box(x - .22, x + .22, 0, h, -4.4, -3.96, W.PLAIN, mul(C.conc, .9), 'FRL');
    if (o.up) for (const [x, s] of o.up) { const p = t => [x + s * 8.4 * t, mid * t, -2.1]; H.quad(...(s > 0 ? [[x, .02, -2.1], [x + s * 1.1, .02, -2.1], [x + s * 9.4, mid, -2.1], [x + s * 8.3, mid, -2.1]] : [[x + s * 1.1, .02, -2.1], [x, .02, -2.1], [x + s * 8.3, mid, -2.1], [x + s * 9.4, mid, -2.1]]), W.PLAIN, C.steel); for (const e of [0, 1.1]) { const a = p(0), b = p(1); H.rod([a[0], a[1] + 1, -2.05 - e], [b[0], b[1] + 1, -2.05 - e], .045, W.PLAIN, C.dark, 5); H.rod([a[0], a[1] + .5, -2.05 - e], [b[0], b[1] + .5, -2.05 - e], .16, W.PLAIN, mul(C.conc, 1.1), 4); } }
    for (let x = 0; x <= L + .01; x += 1.5) H.box(x - .045, x + .045, -.1, h, -.06, .2, W.PLAIN, C.frame, 'FRL'); for (const y of h > mid ? [2.5, mid - .16, h - .14] : [2.5, h - .14]) H.box(0, L, y, y + (y > 2.6 ? .3 : .06), -.02, .06, W.PLAIN, C.frame, 'FD'); H.box(-.1, L + .1, -.2, .12, 0, .42, W.STONE, C.rim, 'FTRL'); if (h > 6) H.box(0, L, h, h + .3, -.4, .2, W.PLAIN, C.frame, 'FTRL');
    for (let x = 0; x < L - .1; x += 12) { const b = Math.min(L, x + 12); pane.quad([x, .1, .02], [b, .1, .02], [b, h, .02], [x, h, .02], 0, [1, 1, 1]); }
  }, [H, pane]);
}
/* a deck's edge: pts [X, F, nX, nF] along it, n pointing out of the deck; from left to right as seen from outside. y: the deck's height */
function rim(Q, pts, y, o = {}) {
  const { H } = Q, at = (p, e, h) => [p[0] + p[2] * e, y + h, -(p[1] + p[3] * e)], low = o.low ?? 1.1; let run = 0;
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), uv = (t0, t1, y0, y1) => [t0, y0, t1, y0, t1, y1, t0, y1], c = mul(C.panel, .92 + .14 * h01(i, 3));
    const e = o.bare ? .02 : .12; H.quad(at(p, 0, -.38), at(q, 0, -.38), at(q, 0, e), at(p, 0, e), W.STUCCO, C.rim, uv(run / 2.4, (run + l) / 2.4, .1, -.06)); H.quad(at(p, 0, e), at(q, 0, e), at(q, -.6, e), at(p, -.6, e), W.STUCCO, mul(C.rim, 1.06));
    H.quad(at(p, -.75, -low - .3), at(q, -.75, -low - .3), at(q, -.05, -.38), at(p, -.05, -.38), W.SEAM, c, uv(run / 2, (run + l) / 2, .6, 0));
    run += l; }
  if (!o.bare) guard(Q, pts.map(p => { const q = at(p, -.3, .1); return [q[0], -q[2], q[1]]; }));
}
// panes of glass between thin posts, a rail on them: [X, F, y] of their feet
export function guard(Q, pts, h = 1.12, c = C.kerb) { const g = panes(Q), { H } = Q; pts.forEach(([X, F, y], i) => { H.rod([X, y, -F], [X, y + h, -F], .022, W.PLAIN, c, 4); const q = pts[i + 1]; if (!q) return; g.quad([X, y + .04, -F], [q[0], q[2] + .04, -q[1]], [q[0], q[2] + h, -q[1]], [X, y + h, -F], 0, [1, 1, 1]); H.rod([X, y + h, -F], [q[0], q[2] + h, -q[1]], .024, W.PLAIN, c, 4); }); }
// a round planter like a bowl, shrubs in it; a pebble to sit on; a column. All at (X, F) of the map
export const bowl = (Q, X, F, y, r0 = 1, g = 1) => { const { H, L } = Q, r = Q.r, Z = -F; H.rod([X, y, Z], [X, y + r0 * .55, Z], r0 * .66, W.STUCCO, mul(C.tub, .9), 16, r0 * .97); H.rod([X, y + r0 * .55, Z], [X, y + r0 * .95, Z], r0 * .97, W.STUCCO, C.tub, 16, r0 * .93); H.disc(X, y + r0 * .93, Z, r0 * .92, W.PLAIN, C.soil, 14); if (g) { L.dome(X, y + r0 * .98, Z, r0 * .8, r0 * .55, r0 * .8, Q.mob ? 12 : 26, 1, .34, r, { seg: 7, ring: 2, tint: [.8, .95, .55] }); for (let i = 0; i < 6; i++) { const a = r() * TAU, q = r0 * .55 * r(); L.tuft(X + Math.cos(a) * q, y + r0 * .9, Z + Math.sin(a) * q, .5, .5 + r() * .5, 4, [.8, .95, .5], r, .8); } } };
export function pebble(K, x, y, Z, rx, ry, rz, c, turn = 0, n = 10, m = 5) { const k = K.p.length / 3, ct = Math.cos(turn), st = Math.sin(turn); for (let j = 0; j <= m; j++) { const v = Math.PI * j / m, sv = Math.sin(v), cv = Math.cos(v); for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = 1 + .07 * Math.sin(a * 2 + x) , px = Math.cos(a) * sv * rx * q, pz = Math.sin(a) * sv * rz, nx = Math.cos(a) * sv / rx, nz = Math.sin(a) * sv / rz, ny = cv / ry, l = Math.hypot(nx, ny, nz); K.vert(x + px * ct + pz * st, y + ry * .86 + cv * ry * (cv < 0 ? .86 : 1), Z - px * st + pz * ct, (nx * ct + nz * st) / l, ny / l, (-nx * st + nz * ct) / l, mul(c, .72 + .34 * (cv * .5 + .5)), i / n * 2, j / m, W.PLAIN); } } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i, b = a + n + 1; if (j) K.i.push(a, a + 1, b + 1); if (j < m - 1) K.i.push(a, b + 1, b); } }
const seatStone = (Q, X, F, s, y = 0) => pebble(Q.H, X, y + .01, -F, s, s * .62, s * .8, mul(C.pebble, .75 + Q.r() * .5), Q.r() * 3, Q.mob ? 7 : 12, Q.mob ? 4 : 5);
const post = (Q, X, F, y0, y1, r = .42, c = C.conc) => { Q.H.rod([X, y0, -F], [X, y1, -F], r, W.STUCCO, c, Q.mob ? 10 : 14); Q.H.rod([X, y0, -F], [X, y0 + .05, -F], r * 1.12, W.PLAIN, C.dark, 10); };
// the portal of black steel that stands on the decks: two pairs of posts, beams, slats between them
function portal(Q, x0, x1, f0, f1, y, h = 4.2) { const { H } = Q, c = C.dark; for (const X of [x0, x1]) for (const F of [f0, f1]) slab(H, X - .13, X + .13, F - .13, F + .13, y, y + h, W.PLAIN, c, 'FBRL'); for (const X of [x0, x1]) slab(H, X - .14, X + .14, f0, f1, y + h - .3, y + h, W.PLAIN, c); for (const F of [f0, f1]) slab(H, x0, x1, F - .14, F + .14, y + h - .3, y + h, W.PLAIN, c); for (let F = f0 + .4; F < f1; F += .45) slab(H, x0, x1, F - .04, F + .04, y + h - .16, y + h - .02, W.PLAIN, mul(c, 1.3), 'FBTD'); H.rod([x0, y, -f1], [x1, y + h - .3, -f1], .05, W.PLAIN, c, 5); }
// people at (X, F) of the map, [X, F, where they look (rad, 0: back along the first leg), who, the floor's height]
const folkAt = (P, list, n0, n1) => standers(P, list.map(([X, F, a, k, y]) => { const q = on(X, F, n0, n1); return [q[0], y + .01, q[1], a - q[2], k]; }));
const house = (k, o, h, seed, up = 0) => { const g = FC.office(o.length === 4 && !o[0].length ? [o[0], -o[3], o[1], -o[3], o[1], -o[2], o[0], -o[2]] : o.flatMap(([X, F]) => [X, -F]), h, seed, k, { rich: false, road: [-1, 0], ends: true }); if (up) for (const m of (g.g || g).children) m.geometry.translate(0, up, 0); return g; };
const NEAR = P => ({ recv: true, near: P.mob ? 95 : 130 });   // its details only close by
// towers on the map (kind, outline or box, height, seed) and what else fn builds there; o.late: all but the towers is only there from that metre of the way on: before, other things hide it
const build = (P, n0, n1, fn, o) => { const leaf = GR.leafy('brook', 0xffffff), g = MAP.build(P, n0, n1, Q => { fn(Q); GR.done(Q, leaf); }, o); g.traverse(m => { if (m.material === leaf || m.material === GR.bark()) m.castShadow = m.receiveShadow = true; }); return g; };
const stand = (P, n0, n1, list, more, o = { cast: true, recv: true }) => { FC.init(P.mob); const T2 = Q => towers(Q, list.map(a => house(...a))), l = o.late; if (l) build(P, n0, n1, T2, o); return more && build(P, n0, n1, l ? more : Q => { T2(Q); more(Q); }, l ? { ...o, show: u => u > l } : o); };

/* ---------- the big things ---------- */
// the tower whose front swings to and fro, a slim grey slab standing out at every floor; two rooms framed in stone push out of it
const swell = F => -33 + 2.6 * Math.sin(F * .115 + .5) + 1.1 * Math.sin(F * .23);
function wavy(Q) {
  const h = 50, n = Math.max(1, Math.floor((h - 8.6) / 4.1 + .5)), fh = (h - 8.6) / n, Fs = steps(-6, 63, 4.6), { H } = Q, g = panes(Q); for (let k = 0; k <= n; k++) { const y = 7.2 + k * fh, e = .75, t = .34, c = mul(C.conc, .82 + .1 * (k % 3)); for (let i = 0; i < Fs.length - 1; i++) { const a = Fs[i], b = Fs[i + 1], p = swell(a), q = swell(b); H.quad([p + e, y - t, -a], [q + e, y - t, -b], [q + e, y, -b], [p + e, y, -a], W.STUCCO, c); H.quad([p, y - t, -a], [q, y - t, -b], [q + e, y - t, -b], [p + e, y - t, -a], W.PLAIN, mul(c, .5)); } H.quad([-64, y - t, 6.6], [swell(-6) + e, y - t, 6.6], [swell(-6) + e, y, 6.6], [-64, y, 6.6], W.STUCCO, c); }
  for (const [f, y, l] of [[21, 7.2 + fh * 2, 9], [35, 7.2 + fh * 3, 8]]) { const x0 = swell(f) - .5, x1 = -26.6, y1 = y + fh * 1.35, w = .75, c = C.stone; slab(H, x0, x1, f, f + l, y - w, y, W.STONE, c, 'FBRTD'); slab(H, x0, x1, f, f + l, y1, y1 + w, W.STONE, c, 'FBRTD'); slab(H, x0, x1, f, f + w, y, y1, W.STONE, c, 'FBR'); slab(H, x0, x1, f + l - w, f + l, y, y1, W.STONE, c, 'FBR'); H.quad([x1 - .9, y, -f - w], [x1 - .9, y, -f - l + w], [x1 - .9, y1, -f - l + w], [x1 - .9, y1, -f - w], ROOM + W.PLAIN, C.room); g.quad([x1 - .86, y, -f - w], [x1 - .86, y, -f - l + w], [x1 - .86, y1, -f - l + w], [x1 - .86, y1, -f - w], 0, [1, 1, 1]); for (let q = 1; q < 4; q++) slab(H, x1 - .95, x1 - .78, f + w + (l - 2 * w) * q / 4 - .04, f + w + (l - 2 * w) * q / 4 + .04, y, y1, W.PLAIN, C.frame, 'FBR'); }
}
const WAVY = () => ['teal', [...steps(-6, 63, 4.6).map(F => [swell(F), F]), [-64, 63], [-64, -6]], 50, 411];
// the wedge: clad in grey-brown stone, narrow at its foot, one edge leaning far out, slits of windows and bays of glass
function wedge(Q, x0, x1, f0, f1, h, lean) {
  const { H } = Q, g = panes(Q), c = C.stone, xl = x0 + lean, face = (a, b, c2, d, col = c) => H.quad(a, b, c2, d, W.STONE, col), z0 = -f0, z1 = -f1;
  const E = y => xl - lean * y / h; for (let k = 0, m = 5; k < m; k++) { const y0 = h * k / m, y1 = h * (k + 1) / m; face([E(y0), y0, z0], [x1, y0, z0], [x1, y1, z0], [E(y1), y1, z0], mul(c, .92 + .05 * (k % 3))); face([E(y0), y0, z1], [E(y0), y0, z0], [E(y1), y1, z0], [E(y1), y1, z1], mul(c, .8)); face([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], mul(c, 1.03 - .04 * (k % 2))); } H.quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], W.PLAIN, C.conc);
  const slit = (x, y, l) => { H.box(x - .5, x + .5, y, y + l, z0 - .1, z0 + .035, (x + y) % 3 < 1 ? ROOM + W.PLAIN : W.PLAIN, (x + y) % 3 < 1 ? C.room : C.glass, 'F'); g.quad([x - .45, y + .05, z0 + .05], [x + .45, y + .05, z0 + .05], [x + .45, y + l - .05, z0 + .05], [x - .45, y + l - .05, z0 + .05], 0, [1, 1, 1]); for (let q = y + 3.6; q < y + l; q += 3.6) H.box(x - .5, x + .5, q, q + .1, z0, z0 + .07, W.PLAIN, C.frame, 'F'); };
  for (const [x, y, l] of [[x1 - 2.4, 8, 13], [x1 - 4.6, 8, 13], [x1 - 6.8, 11.6, 9.4], [x1 - 2.4, 24.6, 11], [x1 - 5.8, 24.6, 11], [x1 - 9.2, 24.6, 14], [x1 - 11.4, 28, 9]]) slit(x, y, l);
  // the bays: on the side the way goes by
  for (const [f, y, l, t] of [[f0 + 5, 9.4, 5, 3.6], [f0 + 15, 9.4, 7, 3.6], [f0 + 8, 17, 8, 3.6], [f0 + 20, 17, 5, 7.2], [f0 + 4, 26, 6, 3.6], [f0 + 14, 26, 9, 3.6]]) { if (f + l > f1 - 1) continue; const e = 1.1; H.box(x1, x1 + e, y - .3, y, -f - l, -f, W.PLAIN, C.frame, 'FBRTD'); H.box(x1, x1 + e, y + t, y + t + .3, -f - l, -f, W.PLAIN, C.frame, 'FBRTD'); { const lit = (f + y) % 3 < 1.7; H.box(x1, x1 + e - .06, y, y + t, -f - l, -f, lit ? ROOM + W.PLAIN : W.PLAIN, lit ? C.room : C.glass, 'FBR'); }; g.quad([x1 + e, y, -f], [x1 + e, y, -f - l], [x1 + e, y + t, -f - l], [x1 + e, y + t, -f], 0, [1, 1, 1]); for (let q = 0; q <= 3; q++) H.box(x1 + e - .1, x1 + e + .05, y, y + t, -f - l * q / 3 - .04, -f - l * q / 3 + .04, W.PLAIN, C.frame, 'FBR'); }
}
// the white tower further off, its windows set to and fro
export function white(Q, x0, x1, f0, f1, h, sides = 'FR') { const K = Q.own(whiteFront(), { cast: false }), t = 15.6; const q = (a, b, l) => K.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], 0, [1, 1, 1], [0, 0, l / t, 0, l / t, -h / t, 0, -h / t]); if (sides.includes('F')) q([x0, -f0], [x1, -f0], x1 - x0); if (sides.includes('R')) q([x1, -f0], [x1, -f1], f1 - f0); if (sides.includes('L')) q([x0, -f1], [x0, -f0], f1 - f0); if (sides.includes('B')) q([x1, -f1], [x0, -f1], x1 - x0); Q.H.quad([x0, h, -f0], [x1, h, -f0], [x1, h, -f1], [x0, h, -f1], W.PLAIN, C.conc); }

/* ---------- the curved deck: a ring round the first court ---------- */
const arc = (f, r) => [X0 + r * Math.sin(f), F0 + r * Math.cos(f)], WALL = -12.5, FI0 = Math.asin((WALL - X0) / R1), FI1 = Math.acos(-20 / R1), RIGHT = 44, far = f => Math.min((BACK - F0) / Math.max(1e-6, Math.cos(f)) * (Math.cos(f) > 0 ? 1 : 1e9), f > 0 ? (RIGHT - X0) / Math.sin(f) : (X0 - WALL) / Math.max(1e-6, Math.sin(-f)));
const TURN = steps(FI0, FI1, .06);
function ringDeck(Q) {
  const { H, K } = Q, under = Q.own(soffit(1), { cast: false }); rim(Q, TURN.map(f => [...arc(f, R1), -Math.sin(f), -Math.cos(f)]), RING, { low: .78 });
  for (let i = 0; i < TURN.length - 1; i++) { const a = TURN[i], b = TURN[i + 1], A = far(a), B = far(b), p = (f, r, y) => { const q = arc(f, r); return [q[0], y, -q[1]]; }; if (A < R1 + 1.4 && B < R1 + 1.4) continue; const c = mul(C.sof, .85 + .2 * h01(i, 7));
    under.quad(p(a, A, 3.92), p(b, B, 3.92), p(b, R1 + .7, 3.92), p(a, R1 + .7, 3.92), 0, c); K.quad(p(a, R1 + .6, RING), p(b, R1 + .6, RING), p(b, B, RING), p(a, A, RING), G.GRAIN, mul(C.slab, .8));
    // the floor below: long dark tiles, a band of pale stone along the water; lighter where the day comes in
    const m = Math.min(A, R1 + 7), n = Math.min(B, R1 + 7), l = mul(C.under, 1.05), k = mul(C.under, .8); K.quad(p(a, R1 + 1.1, .01), p(b, R1 + 1.1, .01), p(b, n, .01), p(a, m, .01), G.PLANK, [l, l, k, k]); if (A > m) K.quad(p(a, m, .01), p(b, n, .01), p(b, B, .01), p(a, A, .01), G.PLANK, k); H.quad(p(a, R1 + .55, .03), p(b, R1 + .55, .03), p(b, R1 + 1.1, .03), p(a, R1 + 1.1, .03), W.STONE, C.rim); H.quad(p(a, R1 + .55, -.14), p(b, R1 + .55, -.14), p(b, R1 + .55, .03), p(a, R1 + .55, .03), W.STONE, mul(C.rim, .4)); }
  // its back, where the way comes out; columns, lamps in the ceiling
  rim(Q, steps(RIGHT, WALL, 3).map(X => [X, BACK, 0, 1]), RING, { low: .78 }); for (let i = 0; i < 9; i++) { const f = -.03 + i * .235 + (i ? .17 : 0); if (Math.abs(f - .176) > .11) post(Q, ...arc(f, R1 + 4), 0, 3.95, i === 2 ? .34 : .44, i === 2 ? C.dark : C.conc); } for (const F of [82, 99]) for (const X of [-7, 6.2, 15, 25, 35]) post(Q, X, F, 0, 3.95, .42);
  for (let F = 68; F < 103; F += 5) for (const X of [-9.6, -4.4, 4.4, 13, 22]) if (Math.hypot(X - X0, F - F0) > R1 + 2) H.box(X - .7, X + .7, 3.86, 3.9, -F - .07, -F + .07, GLOW, C.warm, 'DF');
}

// the long glass front: it comes nearer to the way as it goes, until it meets the curved deck
const GLASS = [[-25, 0, -4, Math.PI / 2 - Math.atan2(WALL + 25, 58)], Math.hypot(WALL + 25, 58)], glassX = F => -25 + (WALL + 25) * clamp((F - 4) / 58, 0, 1);
/* ---------- 0-62: over the slabs ---------- */
function court(P) {
  stand(P, -10, 110, [WAVY(), ['teal', [44, 84, 0, 60], 58, 421], ['teal', [-120, -74, 0, 60], 66, 423]], Q => {
    const { H } = Q; for (let x = -46; x < 46; x += 11.5) Q.K.quad([x, .01, 0], [x + 11.5, .01, 0], [x + 11.5, .01, -9.2], [x, .01, -9.2], G.WEAVE, C.pave); slab(H, -46, 46, 9.2, 9.6, LAKE - .1, .03, W.STONE, C.rim, 'BT');
    water(Q, -26, 36, 9.4, 66); mosaic(P, Q, -10, 64, [-24, 27, 9.8, 63], { no: (X, F, d) => Math.hypot(X - X0, F - F0) > R1 + .4 || F < 11 && d > 4 || X < glassX(F) + 1.2 || isle(X, F, .9) }); for (let i = 0; i < 8; i++) island(Q, i);
    // two small lights by the water, the street's lamps, the stone with the name
    for (const [X, F] of [[-6.6, 25.4], [8.4, 19.4], [10.6, 35]]) Q.D.rod([X, .3, -F], [X, .52, -F], .07, W.PLAIN, C.dark, 7); for (const s of [-1, 1]) lamp(Q, s * 6.2, 3.4, 0, s); slab(H, -7.4, -5.4, 7.48, 7.72, 0, 1.1, W.STONE, C.dark);
    wavy(Q); wedge(Q, -39, -13.4, 64.5, 102, 41, 14); glazed(Q, HM.frame(...GLASS[0]), GLASS[1], 9, { up: [[14, 1], [40, -1]] });
  }, NEAR(P));
  HM.sign(P, S, 'name', P.frame(0, -6.4, 7.45), 0, .5, 1.7, .42, .02); folkAt(P, [[-12.4, 7.4, 2.6, 0, 0], [-11.6, 7.2, -2.4, 1, 0], [13, 6.4, 1.2, 1, 0]], 0, 40);
}
const S = HM.sheet([['name', 512, 128, HM.board('수공간 광장', '#2b2f31', '#ece9df')], ['up', 128, 256, (g, w, h) => { g.strokeStyle = '#f3f0e6'; g.lineWidth = 20; g.lineJoin = 'miter'; for (const y of [.3, .58, .86]) { g.beginPath(); g.moveTo(w * .14, h * y); g.lineTo(w / 2, h * (y - .2)); g.lineTo(w * .86, h * y); g.stroke(); } }]], 1024);
/* ---------- 62-106: under the deck ---------- */
function under(P) {
  build(P, 20, 130, Q => { ringDeck(Q);
    for (const [X, F, s] of [[-6.2, 66.8, .56], [-8.3, 68.8, .36], [-9.9, 66.4, .6], [-5.7, 71.6, .42], [-9.2, 73.4, .54], [-7.4, 76.6, .36], [5.6, 67.4, .5], [7.9, 66, .34], [10.4, 68.6, .62], [6.5, 72.4, .4], [12.6, 66.2, .42], [9.4, 75, .52], [5.6, 78.6, .5], [-5.6, 79.4, .44], [-8.6, 86.4, .6], [7.2, 88.2, .5], [5.5, 93.4, .4], [-5.6, 95, .52], [16.8, 62.6, .5], [20, 57.6, .56], [22.8, 52, .4], [26.8, 44.6, .54]]) seatStone(Q, X, F, s);
    for (const [f, q] of [[-.13, 1], [.04, 1.1], [.36, .95], [.62, 1.1], [.95, 1], [1.3, 1.1], [1.7, 1]]) bowl(Q, ...arc(f, R1 + 2.6), RING, q); portal(Q, 9.6, 14.2, 66.4, 69.8, RING);
    // the shops at the back under the deck and the glass front that goes on beside the way
    glazed(Q, HM.frame(WALL, 0, -62, Math.PI / 2), 42, 3.9, { dep: 5 }); shops(Q, HM.frame(20, 0, -BACK, -Math.PI / 2), 32, 3.92); shops(Q, HM.frame(41, 0, -72, -Math.PI / 2), 62, 3.92); shops(Q, HM.frame(41, RING, -90, -Math.PI / 2), 80, 3.9); }, { cast: true, recv: true });
  folkAt(P, [[-1.4, 66, 3.05, 1, RING], [1.2, 66.2, 2.8, 0, RING], [18.4, 58.6, 3.9, 0, RING], [-10.4, 78, .4, 1, 0], [13.4, 72, -.6, 1, 0], [14.2, 72.6, 2.2, 0, 0]], 20, 110);
}
// a row of glass shop fronts with dark frames: a room behind each, the glass throwing the day back
export function shops(Q, fr, L, h) { const { H } = Q, g = panes(Q); Q.on(fr, () => { for (let x = 0, i = 0; x < L - 1; x += 5.2, i++) { const b = Math.min(L, x + 5.2), c = [hex('#6b5f4e'), hex('#4d5656'), hex('#75695a')][i % 3]; H.quad([x, 0, -2.4], [b, 0, -2.4], [b, h, -2.4], [x, h, -2.4], ROOM + W.STUCCO, c); H.quad([x, .02, 0], [b, .02, 0], [b, .02, -2.4], [x, .02, -2.4], W.PLAIN, mul(c, .5)); g.quad([x, .1, .01], [b, .1, .01], [b, h - .7, .01], [x, h - .7, .01], 0, [1, 1, 1]); H.box(x + .5, x + 2.2, .02, .8, -1.8, -1.2, W.WOOD, mul(c, .9), 'FT'); for (const e of [x, x + 1.7, x + 3.4]) H.box(e - .04, e + .04, 0, h - .7, -.04, .06, W.PLAIN, C.frame, 'FRL'); } H.box(0, L, h - .7, h, -.2, .1, W.PLAIN, mul(C.panel, .7), 'FD'); H.box(0, L, 0, .1, -.05, .08, W.PLAIN, C.frame, 'FT'); }, [H, g]); }
/* ---------- 106-150: the second water, round to the right over slabs that lie awash ---------- */
function bend(P) {
  stand(P, 92, 190, [['sky', [-30, 27, 151, 190], 64, 431], ['sky', [-84, -44, 112, 170], 52, 433]], Q => {
    water(Q, -34, 62, BACK - .4, 150); for (let x = -4.8; x < 4.7; x += 2.4) Q.own(stone(), { cast: false }).quad([x, .006, -BACK + .02], [x + 2.4, .006, -BACK + .02], [x + 2.4, .006, -BACK - 1.7], [x, .006, -BACK - 1.7], 0, mul(C.slab, .84)); apron(Q, -44, -34.2, 90, 150); kerb(Q, -34.3, -34, BACK - .4, 150); mosaic(P, Q, 104, 151, [-24, 30, BACK + .8, 149], { no: (X, F) => isle(X, F, .9) }); for (const i of [8, 9, 10, 11, 12]) island(Q, i);
    white(Q, 34, 66, 168, 200, 58, 'FRL'); glazed(Q, HM.frame(-28, 0, -150, 0), 54, 6.6, { dep: 5, mid: 3.6 }); slab(Q.H, -30, 27, 150, 151, 6.6, 6.9, W.PLAIN, C.frame, 'FT');
  }, NEAR(P));
  // the stone lip of the water on the outer side
  P.box(P.H, -4.7, 128, .22, 18, LAKE - .1, .42, W.STONE, C.rim, 'RLT'); P.hard(-4.7, 128, .22, 18, 0, .42, 'wall');
}
/* ---------- 150-197: the ramp and the water stair ---------- */
function ramp(P) {
  const { r } = P, w = 4.1, y = u => Y(u); build(P, 146, 215, Q => { const K = Q.own(stone(), { cast: false }), wk = Q.own(stone(1), { cast: false }), xr = [XA(RAMP[0]), XA(RAMP[1])];
    apron(Q, 41, 73, 84, BACK - .6); kerb(Q, 41, XA(GAP[1]), BACK - .7, BACK - .4); water(Q, 26, XA(GAP[1]), F2 + 4, 150); water(Q, 26, XA(GAP[1]), BACK - .4, F2 - 4); mosaic(P, Q, 151, 198, [26, XA(197), BACK + .8, 149], { no: (X, F) => Math.abs(F - F2) < 7.6 || isle(X, F, .9) }); for (const i of [13, 14, 15, 16]) island(Q, i);
    // its top: stones laid across; its sides; at its end the open water stair
    for (let x = xr[0]; x < xr[1] - .01; x += 1.2) { const b = Math.min(xr[1], x + 1.2), c = mul(C.slab, .84 + .22 * r()), u = x - xr[0] + RAMP[0], v = b - xr[0] + RAMP[0]; K.quad([x, y(u) + .012, -F2 + w], [b, y(v) + .012, -F2 + w], [b, y(v) + .012, -F2 - w], [x, y(u) + .012, -F2 - w], 0, c); }
    K.quad([23.4, .004, -F2 + w], [xr[0], .004, -F2 + w], [xr[0], .012, -F2 - w], [23.4, .004, -F2 - w], 0, mul(C.slab, .8)); for (const s of [-1, 1]) guard(Q, steps(RAMP[0] + 1, RAMP[1] - .3, 1.9).map(u => [XA(u), F2 - s * 3.95, y(u)]));
    for (const s of [-1, 1]) for (let x = xr[0]; x < xr[1] - .01; x += 6.2) { const b = Math.min(xr[1], x + 6.2), Y0 = y(x - xr[0] + RAMP[0]), Y1 = y(b - xr[0] + RAMP[0]), f = -F2 - s * w; H4(Q, s, x, b, f, LAKE - .1, Y0, Y1); }
    slab(Q.H, xr[1] - .5, xr[1] + .1, F2 - w, F2 + w, LAKE, 3.2, W.STONE, mul(C.stone, .8), 'RT');
    const n = 15, x0 = XA(GAP[0]) - 2.6, x1 = XA(GAP[1]); for (let i = 0; i < n + 2; i++) { const p = i < 2 ? x0 + i * 1.3 : x0 + 2.6 + (i - 2) * (x1 - x0 - 2.6) / n, q = i < 2 ? p + 1.3 : p + (x1 - x0 - 2.6) / n, h = i < 2 ? y(GAP[0]) + .01 : y(GAP[0] + (i - 1.5) / n * (GAP[1] - GAP[0])) + .01, b = i ? h - .17 : LAKE, e = 6.4; if (q <= xr[1]) continue; const c = mul(C.wet, .95 + r() * .3); wk.quad([p, h, -F2 + e], [q + .02, h, -F2 + e], [q + .02, h, -F2 - e], [p, h, -F2 - e], 0, c); wk.quad([p, b - .02, -F2 - e], [p, b - .02, -F2 + e], [p, h, -F2 + e], [p, h, -F2 - e], 0, mul(c, .5)); for (const s of [-1, 1]) slab(Q.H, p, q, F2 + (s > 0 ? e : -e - .4), F2 + (s > 0 ? e + .4 : -e), LAKE, h + .28, W.STONE, mul(C.stone, .92), 'FBTL'); }
  }, { recv: true, cast: true, show: u => u > 56 });
  for (const u of [158, 166]) HM.mark(P, S, 'up', 0, u, 1.7, 2.7, v => y(v) + .03);
}
const H4 = (Q, s, x, b, f, y0, Y0, Y1) => { const c = mul(C.stone, .94 + .1 * h01(Math.round(x), s + 3)); s > 0 ? Q.H.quad([b, y0, f], [x, y0, f], [x, Y0, f], [b, Y1, f], W.STONE, c) : Q.H.quad([x, y0, f], [b, y0, f], [b, Y1, f], [x, Y0, f], W.STONE, c); };
/* ---------- 197-257: along the upper deck ---------- */
const lip = X => F2 + 5.2 + 2.2 * Math.sin((X - XA(GAP[1])) / (XA(EDGE) - XA(GAP[1])) * Math.PI) ** 2 + 1.3 * Math.sin((X - 73) * .14) ** 2;   // the deck's edge over the water swings
function upper(P) {
  const { r } = P, x0 = XA(GAP[1]), x1 = XA(EDGE), FR = 122.6; stand(P, 188, 300, [['grid', [x0 - 1, x1 - 2, 84, FR], 52, 441, .1], ['navy', [40, 78, 152, 192], 44, 443], ['navy', [88, 132, 156, 196], 60, 447]], Q => { const { H, K } = Q, st = Q.own(stone(), { cast: false }); water(Q, x0, x1 + 1, F2 + 2, 150); water(Q, x1, x1 + .5, F2 - 8, F2 + 2); mosaic(P, Q, 198, 259, [x0, x1 + 4, F2 + 8.4, 149], { no: (X, F) => isle(X, F, .9) }); for (const i of [17, 18, 19]) island(Q, i);
    // the paving, big stones; the edge over the water; what is under it
    for (let x = x0; x < x1 - .1; x += 2.4) for (let f = FR; f < lip(x) - .5; f += 2.4) { const b = Math.min(x1, x + 2.4), e = q => Math.min(f + 2.4, lip(q) - .5), c = mul(C.slab, .86 + r() * .2); st.quad([x, UP + .01, -f], [b, UP + .01, -f], [b, UP + .01, -e(b)], [x, UP + .01, -e(x)], 0, c); }
    const N = x => { const d = (lip(x + .1) - lip(x - .1)) / .2, l = Math.hypot(1, d); return [-d / l, 1 / l]; }; rim(Q, steps(x1, x0, 1.9).map(X => [X, lip(X), ...N(X)]), UP, { low: .9 }); rim(Q, steps(FR, lip(x1), 1.9).map(F => [x1, F, 1, 0]), UP, { low: .9, bare: 1 });
    for (let x = x0; x < x1; x += 5.8) { H.quad([x, 2.2, -lip(x)], [x + 5.8, 2.2, -lip(x + 5.8)], [x + 5.8, 2.2, -FR], [x, 2.2, -FR], W.SEAM, mul(C.sof, .8)); if (x > x0 + 2) post(Q, x + 2, lip(x + 2) - 2, LAKE, 2.3, .4); } H.quad([x1, -.1, -FR - 6], [x0, -.1, -FR - 6], [x0, 2.3, -FR - 6], [x1, 2.3, -FR - 6], W.PLAIN, mul(C.dark, .8)); H.quad([x0, -.1, -FR], [x0, -.1, -lip(x0)], [x0, UP, -lip(x0)], [x0, UP, -FR], W.STONE, mul(C.stone, .7)); for (const F of [F2 - 6, F2, F2 + 4]) post(Q, x1 - 1.6, F, 0, 2.3, .42);
    for (const [X, F, q] of [[78, 125, 1.05], [89.5, 124.8, .95], [103.6, 125, 1.1], [115, 124.8, 1], [127, 125.2, 1.05], [92, lip(92) - 2, 1], [104, lip(104) - 1.9, 1.1], [113, lip(113) - 1.9, .9]]) bowl(Q, X, F, UP, q); portal(Q, 93.4, 99.6, 123.4, 126.4, UP, 4.4);
    // the bench of stone along the glass, the yellow lines at the edges
    slab(H, XA(207), XA(233), F2 + 4, F2 + 4.4, UP, UP + .45, W.STONE, C.rim); slab(K, XA(EDGE) - 1.3, XA(EDGE) - .8, F2 - 4.2, F2 + 4.2, UP, UP + .03, G.GRAIN, C.gold, 'T'); slab(K, x0 + .3, x0 + .8, F2 - 4.2, F2 + 4.2, UP, UP + .03, G.GRAIN, C.gold, 'T');
    shops(Q, HM.frame(x1 - 2, UP, -FR - .05, Math.PI), x1 - x0 - 3, 4.2); glazed(Q, HM.frame(34, 0, -150, 0), 102, 8.4, { up: [[20, 1], [62, 1]] }); }, { cast: true, recv: true, late: 94 });
  folkAt(P, [[84, 126, .6, 1, UP], [84.8, 126.6, 2.6, 0, UP], [98.6, lip(98) - 1.2, 3.1, 0, UP], [99.6, lip(99) - 1.1, 2.7, 1, UP], [119, lip(119) - 1.2, 2.9, 2, UP], [109.6, 125.6, .4, 0, UP]], 188, 290);
  P.hard(-4.2, 220, .2, 13, UP, UP + .45, 'wall');
}
/* ---------- 257-330: down on the slabs again, round to the left ---------- */
function lower(P) {
  const x1 = XA(EDGE); stand(P, 240, 345, [['sky', [206, 250, 92, 150], 56, 451], ['band', [134, 196, 62, 100], 48, 453]], Q => { water(Q, x1, 176, 104, 160); apron(Q, x1, 206, 90, 104); apron(Q, 176, 206, 104, 128); apron(Q, 110, 206, 160, 181); kerb(Q, x1, 176, 103.7, 104); kerb(Q, x1, 176, 160, 160.3); kerb(Q, 175.8, 176.1, 104, 126); kerb(Q, 175.8, 176.1, 143, 160); mosaic(P, Q, 256, 312, [x1 + .4, 182, 108, 158], { no: (X, F, d) => isle(X, F, .9) || X > 174 && d > 5.4 }); for (const i of [20, 21, 22, 23]) island(Q, i); }, { ...NEAR(P), late: 175 });
}
function out(P) {
  const { H, r } = P; const paved = (X, F) => F > 104 && F < 181; build(P, 296, LEN, Q => { const st = Q.own(stone(), { cast: false }); for (let x = 176; x < 206; x += 3) for (let f = 128; f < 181; f += 3) if (paved(x, f) && (x >= 179 || f > 142)) st.quad([x, .008, -f], [x + 3, .008, -f], [x + 3, .008, -Math.min(181, f + 3)], [x, .008, -Math.min(181, f + 3)], 0, mul(C.slab, .72 + r() * .2)); }, { recv: true, show: u => u > 205 });
  stand(P, 280, LEN, [['navy', [204, 246, 154, 178], 40, 461]]);
  P.floor(ST, LEN + .05, -60, 60, .008, G.ASPH, C.asph, 5); for (const [a, b] of [[-60, -5.2], [5.2, 60]]) P.floor(ST, ST + 2.4, a, b, .14, G.WEAVE, C.pave); for (let i = 0; i < 9; i++) P.floor(ST + 3, LEN - .4, -4.2 + i * .98, -3.7 + i * .98, .022, G.GRAIN, C.line, 9);
  for (const s of [-1, 1]) { P.box(H, s * 4.6, 337, .24, 7, 0, .45, W.STONE, C.rim); P.hard(s * 4.6, 337, .24, 7, 0, .45, 'wall'); for (const u of [331, 339, 347]) young(P, s * 7.4, u, 0, .8 + r() * .1); lamp(P, s * 6, 345, 0, s); }
}
export const pieces = [[0, 62, court], [62, 106, under], [106, 150, bend], [150, 197, ramp], [197, 257, upper], [257, 312, lower], [312, LEN, out]];

/* ---------- light, ceilings, edges, people ---------- */
export const roof = u => u > 63 && u < 104.6 ? 3.8 : undefined;
export const wet = u => u > 116 && u < 142 || u > GAP[0] && u < GAP[1] + 1.5 ? 1 : 0;
export const mood = u => u > 60 && u < 107 ? { k: .16 * GR.sm((u - 60) / 6) * GR.sm((107 - u) / 6), expo: 1.55, hemi: 1.3, env: 1.2, gloss: 1 } : { k: 0, expo: 1, gloss: 1 };
export const rails = [{ u: 111, len: 34, x: -4.7, h: .42, name: '수공간 돌턱', kind: 'stone' }, { u: 208, len: 24, x: -4.2, h: .45, name: '데크 돌의자', kind: 'stone' }, { u: 331, len: 12, x: 4.6, h: .45, name: '광장 돌의자', kind: 'stone' }, { u: 331, len: 12, x: -4.6, h: .45, name: '광장 돌의자', kind: 'stone' }];
export const folk = [];
export const things = {
  pebble: { dim: [.56, .46, .62], n: 3, say: '조약돌 의자에 걸림', why: ['조약돌 의자에 걸림', '둥근 돌의자는 뛰어넘거나 옆으로 비켜 가세요.'], en: ['Caught on a pebble seat', 'Caught on a pebble seat', 'The round stone seats can be jumped, or go round.'], make(K, r) { pebble(K, 0, 0, 0, .56, .33, .46, mul(C.pebble, .85 + r() * .4), r() * 3, 14, 7); } },
  bowl: { dim: [.62, .62, 1.2], n: 2, say: '둥근 화분에 부딪힘', why: ['둥근 화분 충돌', '큰 화분은 높아요. 옆으로 돌아가세요.'], en: ['Hit a round planter', 'Hit a round planter', 'The big planters are high: go round.'], make(K, r) { K.rod([0, 0, 0], [0, .42, 0], .42, W.STUCCO, mul(C.tub, .9), 16, .61); K.rod([0, .42, 0], [0, .72, 0], .61, W.STUCCO, C.tub, 16, .58); K.disc(0, .7, 0, .57, W.PLAIN, C.soil, 14); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = .1 + r() * .34, h = .22 + r() * .32; K.rod([Math.cos(a) * q, .68, Math.sin(a) * q], [Math.cos(a) * q * 1.3, .7 + h, Math.sin(a) * q * 1.3], .12, W.PLAIN, mul(hex('#5b7a37'), .7 + r() * .6), 6, .03); } } },
  notice: { dim: [.3, .24, 1], n: 1, say: '안내판에 부딪힘', why: ['안내판 충돌', '물가의 작은 안내판은 뛰어넘을 수 있어요.'], en: ['Hit a notice', 'Hit a notice', 'The small notice by the water can be jumped.'], make(K) { K.rod([0, 0, 0], [0, .04, 0], .24, W.PLAIN, C.dark, 14); K.rod([0, .04, 0], [0, .66, 0], .022, W.PLAIN, C.dark, 6); K.box(-.28, .28, .62, 1, -.03, .02, W.PLAIN, C.dark, 'FBRLT'); K.box(-.23, .23, .68, .95, .02, .025, W.PLAIN, hex('#dcd8cc'), 'F'); for (let i = 0; i < 3; i++) K.box(-.17, .17 - i * .05, .87 - i * .07, .89 - i * .07, .025, .028, W.PLAIN, C.dark, 'F'); } }
};
export const en = { '수공간 돌턱': 'Stone lip of the water', '데크 돌의자': 'Stone seat on the deck', '광장 돌의자': 'Stone seat' };
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)]; let free = 1; const all = ['pebble', 'bowl', 'notice', 'pebble'];
  const lane = (u, kinds, o = {}) => { const L = o.L || [-2.6, 0, 2.6], c = free === 1 ? (r() < .5 ? 0 : 2) : r() < .6 ? 1 : 2 - free, t = [0, 1, 2].filter(i => i !== c), hop = r() < (o.hop ?? .35); free = c; out.push([u, any(kinds), L[t[0]] + (r() - .5) * .3, { turn: (r() - .5) * .3 }]); out.push(r() < (o.walk ?? .3) ? [u + 2, 'walk', L[t[1]], { to: r() < .5 ? 1 : -1, who: 'delivery' }] : [u + (r() - .5) * 2.5, any(kinds), L[t[1]] + (r() - .5) * .3, { turn: (r() - .5) * .3 }]); if (hop) out.push([u, 'pebble', L[c], { turn: 0 }]); out.push([u, 'cups', L[c], { n: 4, hop: hop ? 1 : 0 }]); };
  lane(28, all); lane(50, all); const q = r() < .5 ? 1 : -1; out.push([73, 'pebble', q * 1.5, {}], [73, 'cups', -q * 1.5, { n: 3 }], [90, any(['pebble', 'bowl']), -q * 1.6, {}], [94, 'cups', q * 1.5, { n: 3 }]);
  // inside the corner's line, up the ramp, over the water stair
  out.push([112, 'cups', 1.6, { n: 3 }], [156, 'cups', 0, { n: 3 }], [124, any(['notice', 'pebble']), -1.8, {}]); for (let i = 0; i < 4; i++) { const u = 179 + i * 5, t = (u - 175) / 31, y = 3.2 + 4.6 * t - 10 * t * t; out.push([u, 'cups', 0, { n: 1, y: y - Y(u) + .35 }]); }
  out.push([221, 'cups', any([-2.4, 2.4]), { n: 4 }]); lane(240, all, { L: [-2.9, 0, 2.9], walk: .5 }); for (let i = 0; i < 3; i++) out.push([259 + i * 4, 'cups', 0, { n: 1, y: 3.1 - i * .95 }]); out.push([281, 'cups', -1.4, { n: 3 }], [309, 'cups', -1.8, { n: 3 }], [346, any(['pebble', 'bowl']), any([-1.8, 1.8]), {}], [352, 'cups', 0, { n: 3 }]);
  return out;
}
