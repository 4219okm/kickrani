// 킥라니 — the 탄천 valley as it is seen from its trail (zone 2): a wide river with gravel islands on one side, lawns, silver grass
// and the embankment with its cherry trees on the other, flats behind both, road bridges and arched foot bridges overhead, herons
// and ducks. The way itself, its people and its rules are in tanworld.js; nothing here can be hit.
// The valley is made once as a few lengths of 96 m (tiles) that fit each other end to end; the ride lays them out ahead one by one,
// bent to the trail's own sway. u: metres from the trail's middle toward the water. y = 0 is the trail.
import * as THREE from 'three';
import * as CITY from './city.js';
import * as CO from './course.js';
import * as TC from './tancheon.js';
import * as TX from './tex.js';
import * as PZ from './plaza.js';
import * as SS from './streamside.js';
import * as STREET from './street.js';
import { places } from './tanplaces.js';
import { Kit, material as signMat } from './tansigns.js';
import * as BRG from './tanbridges.js';
import { STONES } from './tanrules.js';
import { wrap, setOff } from './carry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = TC.WATER, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
export const L = 96, LV = -1.15, TOP = 5.6, FOOT = -16, CREST = -25;   // a tile's length; the river's level; the embankment's top, foot and crest (u)
const FAR = 47, BRK = LV + .73;                                         // the far water's edge; the level of the stream that comes in
const col = SS.col; let MOB = false, X = null, M = null, C = null;
export function init(ctx) { X = ctx; MOB = ctx.mob; C = CITY.C; }

// where the row of lengths begins (m): so that the mouth of the 운중천 falls in the middle of one
export const OFF = (() => { const c = TC.CONF.find(q => q[1] === '운중천')[0] - L / 2; return c - Math.floor(c / L) * L; })();
/* ---------- the way it runs ---------- */
// the river's bearing (rad, right of north) by the metre, from the points of the map 20 m apart, smoothed over 200 m; a slight sway of its own where it is straight
const HEAD = (() => { const k = TC.MAP.box[3] - TC.MAP.box[1], p = TC.MAP.p.map(q => [q[0] * k, q[1] * k]), n = p.length, at = i => p[clamp(i, 0, n - 1)], h = p.map((_, i) => { const a = at(i - 3), b = at(i + 3); return Math.atan2(b[0] - a[0], a[1] - b[1]); });
  return h.map((_, i) => { let t = 0, w = 0; for (let j = -5; j <= 5; j++) { const q = 6 - Math.abs(j); t += h[clamp(i + j, 0, n - 1)] * q; w += q; } return t / w; }); })();
export const bearing = d => { const f = clamp(d / 20, 0, HEAD.length - 1.001), i = Math.floor(f); return HEAD[i] + (HEAD[i + 1] - HEAD[i]) * (f - i) + .05 * Math.sin(d / 68); };

/* ---------- the lie of the land ---------- */
// what makes one length differ from the next; everything that varies fades out toward its ends (win), where all are alike
const KINDS = [
  { a: [1.5, 2, .4], b: [1.1, 3, 2.1], isle: [[25, 46, 4.6, 17]], will: [[7.6, 21, 1.05], [51, 60, 1.2]], flats: 0, stairs: 60, zebra: 60 },
  { a: [1.2, 1, 2.6], b: [.9, 4, .7], isle: [[17.5, 66, 2.6, 11], [33, 28, 3.6, 13]], will: [[8.6, 74, .95], [50, 24, 1.15]], flats: 1, gym: 30 },
  { a: [1.7, 1, 5.2], b: [.8, 5, 3.9], isle: [], weir: 48, will: [[50, 70, 1.25], [52, 14, 1.1]], flats: 2, ramp: [16, 76], zebra: 74, benches: [90], flat: [[-13.6, -6.6, 70, 80, .1]] },
  { a: [1.3, 2, 3.5], b: [1.2, 3, 5.5], isle: [[21, 34, 3, 14]], will: [[7.8, 52, 1.1], [8.4, 61, .9], [51, 40, 1.2]], flats: 3, stairs: 20, zebra: 20 }
];
// the places that stand once along the trail (js/tanplaces.js): a pool, a court, the golf lawn …, each on a length of its own
const SPOT = places(KINDS, L);
// how far the embankment stands back at d, to give a place room; where it is cut by a ramp (its middle across, its height), and how far u is from that
const back = (K, d) => { const w = K.wide; return w ? d < L / 2 ? mix(w[0], w[1], sm(d / 24)) : mix(w[2], w[1], sm((L - d) / 24)) : 0; };
export const rampAt = (K, d) => { const t = clamp((d - K.ramp[0]) / (K.ramp[1] - K.ramp[0]), 0, 1); return [mix(CREST - 2.4, FOOT + 5, t), mix(TOP + .02, .2, t)]; };
const win = d => sm(Math.min(d, L - d) / 15), wave = ([k, n, p], d) => k * Math.sin(TAU * n * d / L + p);
const edge = (K, d) => 8.2 + win(d) * (wave(K.a, d) + wave(K.b, d) * .6), far = (K, d) => FAR + win(d) * (wave(K.b, d) * 2 + wave(K.a, d));
const brk = K => K.mouth > 20 ? -.25 : BRK;   // (where the stepping stones lie it stands a hand below their tops)
const riffle = (K, u) => mix(brk(K), LV + .01, sm((u - 3.4) / 5));   // its water: level across the lawn, then down into the river
const chan = (K, d) => K.mouth ? Math.abs(d - L / 2) - K.mouth : 99;   // metres from the side of the stream that comes in
export function height(K, u, d) {
  const e = edge(K, d), f = far(K, d), w = win(d), soft = Math.sin(u * .43 + d * .13 * w) * Math.sin(d * TAU * 3 / L + u * .21); let y;
  if (u > f) { const q = u - f, r = .7 + .2 * soft * (1 - sm((q - 5) / 3)); y = q < 11.6 ? mix(LV - .1, r, sm(q / 7)) : mix(r, TOP - .4, sm((q - 11.6) / 9)); }
  else if (u > e) { const q = Math.min(u - e, f - u); y = LV - .12 - 1.1 * (1 - Math.exp(-q / 3)); for (const [iu, id, ru, rd] of K.isle || []) { const h = 1 - ((u - iu) / ru) ** 2 - ((d - id) / rd) ** 2; if (h > -.6) y = Math.max(y, LV + .42 * Math.sin(clamp(h, -1, 1) * 1.57) + (h > .3 ? .1 * soft : 0)); } }
  else if (u > 2.9) { const t = (u - 2.9) / (e - 2.9); y = mix(-.03, LV - .1, sm((t - .12) / .88)); }
  else if (u > -6.3) y = -.03;
  else if (u > FOOT - back(K, d)) { y = -.03 + sm((-6.3 - u) / 3) * (.16 + (K.even ? .03 : .2) * soft * w); for (const [mu, md, ru, rd, h] of K.mounds || []) { const q = 1 - ((u - mu) / ru) ** 2 - ((d - md) / rd) ** 2; if (q > 0) y += h * q * q * (3 - 2 * q); } }
  else { const foot = FOOT - back(K, d), crest = CREST - back(K, d); y = mix(.16, TOP, sm(clamp((foot - u) / (foot - crest), 0, 1) * .94 + .03)) + (u > crest ? .16 * soft * w : 0); }
  if (u < -6.3) for (const [a, b, c, e1, Y] of K.flat || []) { const q = Math.max(a - u, u - b, c - d, d - e1); if (q < 1.8) y = mix(Y, y, sm(q / 1.8)); }   // levelled for a floor
  if (K.ramp && u < -6.3 && u > -34 && d > K.ramp[0] - 4 && d < K.ramp[1] + 4) { const [ru, ry] = rampAt(K, d), a = Math.abs(u - ru) - 2; y = a < 3.2 ? mix(ry - .1, y, sm(a / 3.2)) : y; }
  // where the stream comes in, its bed cuts the bank
  const c = chan(K, d); if (c < 9 && u < e + 1) y = mix(riffle(K, u) - .45, y, sm((c + 1.4) / (2.6 + Math.max(0, y) * (K.mouth > 20 ? .85 : 1.3))));   // (the wide one leaves 6 m of its length for the bank to come up)
  return y;
}

/* ---------- materials ---------- */
function materials() {
  const S = SS.materialsOf();
  const conc = X.uneven(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86 }), 1);
  const ic = TX.canvasTex(128, 256, (g, w, h) => {   // the bicycle painted on the way, an arrow over it
    g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#f4f4ef'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
    for (const x of [32, 96]) { g.beginPath(); g.arc(x, 205, 23, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(32, 205); g.lineTo(52, 165); g.lineTo(86, 165); g.lineTo(62, 205); g.lineTo(32, 205); g.moveTo(62, 205); g.lineTo(48, 155); g.moveTo(40, 155); g.lineTo(56, 155); g.moveTo(96, 205); g.lineTo(82, 150); g.lineTo(94, 146); g.stroke();
    g.beginPath(); g.moveTo(64, 14); g.lineTo(94, 60); g.lineTo(73, 60); g.lineTo(73, 118); g.lineTo(55, 118); g.lineTo(55, 60); g.lineTo(34, 60); g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-out'; const r = TX.rng(5); for (let i = 0; i < 500; i++) { g.globalAlpha = r() * .6; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }, { repeat: 1 });
  const dim = TX.canvasTex(64, 64, (g, w, h) => { const I = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.min(y, h - 1 - y) / h * 2, a = sm(v * 2.2); I.data[(y * w + x) * 4 + 3] = a * 255; } g.putImageData(I, 0, 0); }, { repeat: 1 });
  return { ...S, water: SS.waterMat(S.peb, RIVER), conc, icon: new THREE.MeshStandardMaterial({ map: ic, transparent: true, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    dim: new THREE.MeshBasicMaterial({ map: dim, color: 0x05080a, transparent: true, opacity: .46, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 }) };
}
let cherry = -1;
export const blossom = () => { ready(); if (cherry < 0) cherry = C.leaves.push(M.cherry()) - 1; return cherry; };   // the leaves of a cherry tree in April

// what lies on the river: the far bank with its trees, and the flats behind it where they really stand (HOMES, by the row of kindAt)
const RIVER = { uniforms: { uD: { value: 0 } },
  pars: `
uniform float uD; float pt1( float x ) { return smoothstep( .28, .36, fract( x ) ) * smoothstep( .92, .84, fract( x ) ); }
// how high above the water a tower stands at d metres along (0: none), and how far the point is across its front (0..1)
vec2 tower( float d ) { float k = floor( ( d - ${OFF.toFixed(1)} ) / 96. ), q = d - ${OFF.toFixed(1)} - 96. * k, n = mod( k + floor( k / 5. ), 4. ); vec3 a = n < .5 ? vec3( 52., 26., 80. ) : n < 1.5 ? vec3( 20., 23., 72. ) : n < 2.5 ? vec3( 58., 23., 76. ) : vec3( 16., 24., 68. ), b = n < .5 ? vec3( 0. ) : n < 1.5 ? vec3( 78., 25., 86. ) : n < 2.5 ? vec3( 0. ) : vec3( 74., 23., 84. );
	return abs( q - a.x ) < a.y ? vec2( a.z, ( q - a.x ) / a.y * .5 + .5 ) : b.y > 0. && abs( q - b.x ) < b.y ? vec2( b.z, ( q - b.x ) / b.y * .5 + .5 ) : vec2( 0. ); }`,
  sky: `	{ float ax = max( abs( R.x ), .035 ), al = uD - vWP.z, ru = max( 0., vS.x - vRU.x ), wb = ( w0 - .5 ) * .03, s1 = ( ru + 52. ) / ax, s2 = ( ru + 12. ) / ax;   // along the ray to the flats, to the trees
	vec2 tw = tower( al - R.z * s1 ); float hb = R.y * s1, hv = pt1( hb / 3. ) * pt1( tw.y * 14. ); vec3 fc = mix( mix( vec3( .62, .55, .46 ), vec3( .24, .2, .19 ), step( .82, tw.y ) ), vec3( .2, .23, .26 ), hv * .55 ) * ( uDay * .95 + .02 ) + uHaze * .12 + vec3( 1., .7, .36 ) * hv * uNight * .5;
	float fz = 1., fy = 1.;
	#ifdef USE_FOG
	fz = 1. - smoothstep( fogNear, fogFar, wd + s1 ); fy = 1. - smoothstep( fogNear, fogFar, wd + s2 );   // what mist hides, the water does not show either
	#endif
	sky = mix( sky, fc, fz * .86 * step( .5, tw.x ) * smoothstep( tw.x * 1.02, tw.x * .98, hb + wb * 40. ) );
	float tz = al - R.z * s2, tt = 6.5 + 4.5 * wn( vec2( tz * .16, 3. ) ) + 1.6 * wn( vec2( tz * .7, 8. ) ), ht = R.y * s2;
	vec3 tc = mix( vec3( .035, .06, .015 ), vec3( .11, .16, .04 ), wn( vec2( tz * .5, ht * .8 ) ) ) * ( uDay * 1.5 + .03 ) + uHaze * .05; sky = mix( sky, tc, fy * smoothstep( tt * 1.08, tt * .82, ht + wb * 14. ) ); }
` };

/* ---------- one length of the valley ---------- */
const geom = (p, n, u, c, I, more = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); for (const k in more) g.setAttribute(k, new THREE.Float32BufferAttribute(more[k][0], more[k][1])); g.setIndex(I); return g; };
const LAP = .06;   // two lengths overlap by this much, or the sky shines through the join
const add = (out, g, m, cast = false, order = 0) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; o.renderOrder = order; out.push(o); return o; };
function ground(K, out) {
  const step = MOB ? 3 : 2, rows = L / step, p = [], n = [], uv = [], c = [], s = [], I = [], nE = MOB ? 7 : 11, nF = MOB ? 6 : 10;
  const cols = d => { const e = edge(K, d), f = far(K, d), k = back(K, d), q = [-150, -88, -52, -34 - k, CREST - 4.2 - k, CREST - .6 - k]; for (let i = 0; i <= nF; i++) q.push(mix(CREST + .3, FOOT, i / nF) - k); if (K.wide) for (let i = 1; i <= nE; i++) q.push(mix(FOOT - k, -13.5, i / (nE + 1))); for (const v of [-13.5, -11, -8.8, -6.9, -6.05]) q.push(v); q.push(2.55); for (let i = 1; i <= nE; i++) q.push(mix(2.9, e + 1.4, i / nE)); for (let i = 1; i <= nE * 2; i++) q.push(mix(e + 1.4, f - 1, i / (nE * 2))); for (const v of [.6, 2.2, 4, 7, 8.8, 11.6, 13.6, 16, 18.5, 21, 30, 60, 105]) q.push(f + v); return q; }, nc = cols(0).length;
  const v = new THREE.Vector3();
  for (let k = 0; k <= rows; k++) { const d = k * step, e = edge(K, d), f = far(K, d), zz = k === rows ? LAP : 0; for (const u of cols(d)) {
    const y = height(K, u, d), q = .4, da = Math.max(0, d - q), db = Math.min(L, d + q); v.set(height(K, u - q, d) - height(K, u + q, d), 2 * q, (height(K, u, db) - height(K, u, da)) / (db - da) * 2 * q); if (u > -6.3 && u < 2.95) v.set(0, 1, 0); v.normalize();
    // tone: dark and wet by the water, lush on the banks, mown lawn by the paths, a dry worn rim along the trail
    const by = Math.min(Math.abs(u - e), Math.abs(u - f)), sub = u > e && u < f && y < LV + .05, wet = sm(by / 1.1), a = u > 0 ? u - 2.5 : -5.9 - u, dry = 1 - sm(a / 1.3), lush = u > 0 && u < f + 8 ? 1 : .35 + .3 * Math.sin(d * TAU * 2 / L + u * .3) * win(d), t = (sub ? .55 : mix(.55, 1, wet)) * (.94 + .1 * Math.sin(u * .5 + 1) * Math.sin(d * TAU * 4 / L));
    p.push(W * u, y, -d - zz); n.push(W * v.x, v.y, v.z); uv.push(W * u / 1.8, d / 1.8); { const z = K.tone && K.tone(u, d) || [1, 1, 1]; c.push(t * mix(.86, .66, lush) * mix(1, 1.25, dry) * z[0], t * mix(1.1, 1.02, lush) * mix(1, .95, dry) * z[1], t * mix(1.3, 1.25, lush) * mix(1, 1.1, dry) * z[2]); }
    const isle = (K.isle || []).reduce((m, [iu, id, ru, rd]) => Math.max(m, 1.3 - Math.hypot((u - iu) / ru, (d - id) / rd)), 0); s.push(Math.max(1 - sm((by - .35) / 1), sub ? 1 : 0, isle > .02 ? 1 - sm((isle - .75) / .5) : 0, chan(K, d) < 1.2 && u < e ? 1 - sm((chan(K, d) + .2) / 1.4) : 0)); } }
  for (let k = 0; k < rows; k++) for (let i = 0; i < nc - 1; i++) { const o = k * nc + i; W > 0 ? I.push(o, o + 1, o + nc + 1, o, o + nc + 1, o + nc) : I.push(o, o + nc + 1, o + 1, o, o + nc, o + nc + 1); }
  add(out, geom(p, n, uv, c, I, { aP: [s, 1] }), M.ground).userData.shy = 3;
}
// strips of surface along the way: [u0, u1, y, colour or colour(d)], with rows every metre or so where a dash begins
export const FAR_WALK = 9.9;   // the middle of the walk on the far bank, from the water's edge
const WHITE = [1.12, 1.12, 1.08], ASPH = [.2, .205, .215], RED = [.34, .115, .08], YEL = [1.2, .74, .06], KERB = [.62, .6, .56];
function paths(K, out) {
  const p = [], n = [], u = [], c = [], I = [], cuts = K.mouth ? [[0, L / 2 - K.mouth], [L / 2 + K.mouth, L]] : [[0, L]];
  const quad = (u0, u1, d0, d1, y0, y1, k, nx = 0) => { const o = p.length / 3; for (const [a, d, y] of [[u0, d0, y0], [u1, d0, y1], [u1, d1, y1], [u0, d1, y0]]) { p.push(W * a, y, -d); n.push(W * nx, nx ? 0 : 1, 0); u.push((a + y) / 1.1, d / 1.1); c.push(...k); } W > 0 ? I.push(o, o + 1, o + 2, o, o + 2, o + 3) : I.push(o, o + 2, o + 1, o, o + 3, o + 2); };
  for (const [a, b] of cuts) for (let d = a; d < b - .01; d += 3) { const e = Math.min(b, d + 3) + LAP, dash = Math.round(d / 3) % 2 === 0;
    quad(-2.5, -2.38, d, e, .03, .03, WHITE); quad(-2.38, -.06, d, e, .03, .03, ASPH); quad(-.06, .06, d, e, .03, .03, dash ? YEL : ASPH); quad(.06, 2.38, d, e, .03, .03, ASPH); quad(2.38, 2.5, d, e, .03, .03, WHITE);
    quad(-5.9, -5.78, d, e, .045, .045, KERB); quad(-5.78, -3.62, d, e, .04, .04, RED); quad(-3.62, -3.5, d, e, .045, .045, KERB);
    for (const [q, y, s] of [[-2.5, .03, -1], [2.5, .03, 1], [-5.9, .045, -1], [-3.5, .045, 1]]) quad(q, q, s > 0 ? d : e, s > 0 ? e : d, y, y, KERB, s); }
  const strip = (f0, f1, y, a, b, k) => { const o = p.length / 3; for (const [f, d] of [[f0, a], [f1, a], [f1, b], [f0, b]]) { const q = f(Math.min(d, L)); p.push(W * q, y(Math.min(d, L)), -d); n.push(0, 1, 0); u.push(q / 1.1, d / 1.1); c.push(...k); } W > 0 ? I.push(o, o + 1, o + 2, o, o + 2, o + 3) : I.push(o, o + 2, o + 1, o, o + 3, o + 2); };
  for (let d = 0; d < L; d += 4) { const e = d + 4 + (d + 4 >= L ? LAP : 0);
    strip(d => CREST - 3.4 - back(K, d), d => CREST - 1.2 - back(K, d), () => TOP + .02, d, e, [.5, .42, .32]);   // the walk along the top
    for (const [a, b, k] of [[FAR_WALK - 1.15, FAR_WALK - 1, KERB], [FAR_WALK - 1, FAR_WALK + 1, [.33, .3, .27]], [FAR_WALK + 1, FAR_WALK + 1.15, KERB]]) strip(d => far(K, d) + a, d => far(K, d) + b, () => .74, d, e, k); }   // and the one on the far bank
  if (K.ramp) for (let d = K.ramp[0]; d < K.ramp[1]; d += 3) for (const [a, b, k] of [[-1.5, -1.35, KERB], [-1.35, 1.35, [.27, .27, .275]], [1.35, 1.5, KERB]]) strip(d => rampAt(K, d)[0] + a, d => rampAt(K, d)[0] + b, d => rampAt(K, d)[1] + .02, d, Math.min(K.ramp[1], d + 3), k);   // the way down from the road
  if (K.ramp) quad(-12.6, -5.9, K.ramp[1] - 3, K.ramp[1], .2, .06, [.27, .27, .275]);
  if (K.zebra) for (let q = -2.1; q < 2.2; q += .84) quad(q - .22, q + .22, K.zebra - 1.5, K.zebra + 1.5, .036, .036, WHITE);   // where people cross the bike path
  if (K.mouth > 20) { const m = L / 2 + STONES.gaps[0] - STONES.L / 2 - STONES.line; quad(-2.38, 2.38, m - .5, m + .55, .036, .036, YEL); }   // jump here: the first line lies on the asphalt, the others on the stones (js/tanworld.js)
  if (K.paint) K.paint(quad, strip, { WHITE, YEL, KERB, ASPH, RED });
  add(out, geom(p, n, u, c, I), M.trail);
  const q = new PZ.Build(); for (const [d, x, s] of [[14, 1.22, 1], [30, -1.22, -1], [62, 1.22, 1], [78, -1.22, -1]]) { if (K.mouth && Math.abs(d - L / 2) < K.mouth + 2) continue; const a = .42, b = .95; q.quad([W * x - a * s, .045, -(d - b * s)], [W * x + a * s, .045, -(d - b * s)], [W * x + a * s, .045, -(d + b * s)], [W * x - a * s, .045, -(d + b * s)], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1]); }
  const m = q.mesh(M.icon, false, false); m.renderOrder = 1; out.push(m);
}
function water(K, out) {
  const p = [], n = [], u = [], s = [], I = [], step = MOB ? 6 : 3, U = [-1, -.72, -.35, 0, .35, .72, 1], R = L / step;
  for (let k = 0; k <= R; k++) { const d = k * step, a = edge(K, d) - .9, b = far(K, d) + .9, m = (a + b) / 2, h = (b - a) / 2, q = K.weir ? (d - K.weir) : 99, cr = K.cross ? Math.max(0, 1 - Math.abs(d - 1.5 - K.cross) / 4) * .45 : 0, fo = q > -7 && q < 1.5 ? 1 - Math.max(0, -q) / 7 : cr, ro = .1 + win(d) * (.1 + .14 * Math.sin(d / 9)) + fo * .7;
    for (const v of U) { p.push(W * (m + v * h), LV, -d - (k === R ? LAP : 0)); n.push(0, 1, 0); u.push(v * h, d); s.push(h - .5, ro, fo * .8); } if (k) for (let j = 0; j < U.length - 1; j++) { const o = (k - 1) * U.length + j; W > 0 ? I.push(o, o + 1, o + U.length + 1, o, o + U.length + 1, o + U.length) : I.push(o, o + U.length + 1, o + 1, o, o + U.length, o + U.length + 1); } }
  if (K.mouth) {   // the stream that comes in: level across the lawn, then down a riffle into the river
    const h = K.mouth + .4, wide = K.mouth > 20, V = wide ? [...new Set([-h, -h + 1.2, -h * .72, -h * .35, h * .35, h * .72, h - 1.2, h, ...STONES.gaps.flatMap(q => [-3, -1.7, -.9, 0, .9, 1.7, 3].map(e => q + e))])].filter(q => Math.abs(q) <= h).sort((a, b) => a - b).map(q => q / h) : U,   // wide: the stream shoots through the three channels between the stones, white and quick
      run = v => wide ? 1 - sm((Math.min(...STONES.gaps.map(q => Math.abs(v * h - q))) - 1.1) / 1.6) : 0, us = [-70, -40, -24, -14, -6, 0, 3, 4.6, 6, 7.4, 9]; us.forEach((q, k) => { const f = clamp(1 - Math.abs(q - 6) / 3.4, 0, 1), N = V.length; for (const v of V) { const g = run(v) * sm((q + 9) / 6), y = mix(brk(K), LV - .12, sm((q + .55 * Math.sin(v * h * .83 + 1) + .35 * Math.sin(v * h * 2.1) - 3.4) / 5));   // it dives under the river in its own white water, along no straight line
 p.push(W * q, y, -(L / 2 + v * h)); n.push(0, 1, 0); u.push(v * h, -q); s.push(h - .6, Math.max(.22 + f * .75, g * .8), Math.max(f * .9, g * .45)); } if (k) for (let j = 0; j < N - 1; j++) { const o = p.length / 3 - N * 2 + j; W > 0 ? I.push(o, o + N + 1, o + 1, o, o + N, o + N + 1) : I.push(o, o + 1, o + N + 1, o, o + N + 1, o + N); } });
  }
  // (the water's material looks up along its own two directions, so both waters are one draw)
  add(out, geom(p, n, u, null, I, { aS: [s, 3] }), M.water);
}
// where nothing grows and nothing stands by chance: a place's own ground, the ramp, the walk on the far bank
const free = (K, u, d, m = 0) => !(K.taken || []).some(([a, b, c, e]) => u > a - m && u < b + m && d > c - m && d < e + m) && !(K.ramp && u < 0 && d > K.ramp[0] - 1 - m && d < K.ramp[1] + 1 + m && Math.abs(u - rampAt(K, d)[0]) < 1.9 + m) && Math.abs(u - far(K, d) - FAR_WALK) > 1.2 + m;
// rocks: along the near edge, round the islands, the row of the weir
let ROCK = null;
const rockGeo = () => { if (ROCK) return ROCK; const r = TX.rng(31), g = new THREE.IcosahedronGeometry(1, MOB ? 0 : 1), P = g.attributes.position, seen = new Map(), v = new THREE.Vector3(), uv = []; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = v.toArray().map(q => q.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, .78 + r() * .4); v.multiplyScalar(seen.get(k)); v.y *= .62; P.setXYZ(i, v.x, v.y, v.z); uv.push(v.x * .4 + v.y * .3, v.z * .4 + v.y * .2); } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.deleteAttribute('normal'); g.computeVertexNormals(); g.userData.shared = 1; return ROCK = g; };
function rocks(K, out, r) {
  const S = []; for (let i = 0, n = MOB ? 34 : 70; i < n; i++) { const d = r() * L, u = edge(K, d) + (r() - .35) * 1.7; if (chan(K, d) < 1) continue; S.push([u, d, .14 + r() * r() * .42]); }
  for (const [iu, id, ru, rd] of K.isle || []) for (let i = 0; i < (MOB ? 10 : 24); i++) { const a = r() * TAU, q = .85 + r() * .3; S.push([iu + Math.cos(a) * ru * q, id + Math.sin(a) * rd * q, .16 + r() * .4]); }
  if (K.weir) for (let u = edge(K, K.weir); u < far(K, K.weir); u += MOB ? 1.1 : .75) S.push([u + r() * .4, K.weir + .6 + (r() - .5) * .8, .3 + r() * .32]);
  if (K.mouth) for (let u = -13; u < 7; u += .9) for (const e of [-1, 1]) { if (Math.abs(u) < 3) continue; S.push([u + r() * .5, L / 2 + e * (K.mouth - .1 + r() * .8), .24 + r() * .34]); }
  const m = new THREE.InstancedMesh(rockGeo(), M.rock, S.length), q = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), m4 = new THREE.Matrix4(), c = new THREE.Color();
  S.forEach(([u, d, s], i) => { const k = .75 + r() * .5; m.setMatrixAt(i, m4.compose(v.set(W * u, Math.max(LV - s * .2, height(K, u, d) + s * .1), -d), q.setFromEuler(eu.set((r() - .5) * .5, r() * 6.28, (r() - .5) * .5)), sc.set(s * (.8 + r() * .6), s * (.7 + r() * .5), s))); m.setColorAt(i, c.setRGB(k * 1.5, k * 1.45, k * 1.35)); }); m.receiveShadow = true; out.push(m);
}
function plants(K, out, r) {
  const F = CITY.flora(), tone = (v, dry = 0) => { const t = r(); return [v * mix(.3, .86, dry + t * .1), v * mix(.8, .86, dry), v * mix(.24, .56, dry + r() * .1)]; }, N = MOB ? 1.7 : 2.6;
  const put = (u, d, w, h, cell, v, dry) => { if (d < 0 || d > L || u > -6.2 && u < 2.8 || chan(K, d) < .4 && u < 9 || !free(K, u, d)) return; const y = height(K, u, d); if (y < LV - .3) return; F.tuft(W * u, y - .03, -d, w, h, cell, tone(v, dry), r() * 3.14, (r() - .5) * .22); }; put.any = (u, d, w, h, cell, sh) => F.tuft(W * u, height(K, u, d) - .03, -d, w, h, cell, sh, r() * 3.14, (r() - .5) * .3);
  for (let i = 0; i < 230 * N; i++) { const d = r() * L, u = 2.9 + Math.pow(r(), .8) * (edge(K, d) - 3); put(u, d, .5 + r() * .5, (.16 + r() * .2) * (u < 4 ? .8 : 1.35), Math.floor(r() * 4), .8 + r() * .34, r() < .12 ? .7 : .08); }          // the near bank
  for (let i = 0; i < 120 * N; i++) { const d = r() * L, u = r() < .5 ? -6.4 - r() * 1.2 : FOOT + 1 - r() * 11; put(u, d, .5 + r() * .5, .18 + r() * .26, Math.floor(r() * 4), .82 + r() * .3, r() < .15 ? .8 : .1); }                            // beside the footpath, on the slope
  // reeds: in stands along the near water, so that the river shows between them; thick on the islands and the far side
  for (let d = 0; d < L; d += .42 / N) { const k = Math.sin(d * TAU * 2 / L + K.a[2]) * Math.sin(d * TAU * 5 / L + K.b[2]) * win(d); if (k > .16) put(edge(K, d) - .9 + r() * 1.5, d, .7 + r() * .5, .55 + r() * .6 + k * .5, r() < .15 ? 6 : Math.floor(r() * 4), .72 + r() * .35, r() < .2 ? .6 : .12); }
  for (const [iu, id, ru, rd] of K.isle || []) for (let i = 0; i < 90 * N; i++) { const a = r() * TAU, q = Math.sqrt(r()) * .84; put(iu + Math.cos(a) * ru * q, id + Math.sin(a) * rd * q, .8 + r() * .6, 1 + r() * r() * 1.3, r() < .3 ? 6 : Math.floor(r() * 4), .72 + r() * .35, r() < .35 ? .75 : .12); }
  for (let d = 0; d < L; d += .5 / N) put(far(K, d) - .4 + r() * 3.4, d + r() * .3, .9 + r() * .8, 1.1 + r() * r() * 1.5, r() < .2 ? 6 : Math.floor(r() * 4), .68 + r() * .34, r() < .25 ? .7 : .12);
  // stands of silver grass on the lawn and up the slope; flowers in drifts by the footpath
  for (let q = 0; q < 5; q++) { const d0 = 8 + r() * 80, u0 = q < 3 ? -10 - r() * 4.5 : -17 - r() * 6; for (let i = 0; i < 44 * N; i++) put(u0 + (r() + r() - 1) * 2, d0 + (r() + r() - 1) * 6, .55 + r() * .4, 1.05 + r() * .8, r() < .6 ? 6 : Math.floor(r() * 4), .85 + r() * .3, r() < .4 ? .7 : .25); }
  for (let q = 0; q < 4; q++) { const d0 = 8 + r() * 80, side = q % 2, cell = r() < .6 ? 4 : 5; for (let i = 0; i < 30 * N; i++) { const d = d0 + (r() + r() - 1) * 8; put(side ? 3 + r() * 1.5 : -6.5 - r() * 1.7, d, .24 + r() * .1, .16 + r() * .16, cell, 1, 1); } }
  if (K.grow) K.grow(put, r, N);
  const g = F.done(); if (g) for (const o of [...g.children]) { g.remove(o); o.userData.shy = 1; out.push(o);
    // lit as the ground they grow from: on the slope turned away from a low sun the cards, all facing up, shone like paper
    const P = o.geometry.attributes.position, Q = o.geometry.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < P.count; i += 8) { const u = W * (P.getX(i) + P.getX(i + 1)) / 2, d = clamp(-(P.getZ(i) + P.getZ(i + 1)) / 2, .5, L - .5); v.set(W * (height(K, u - .5, d) - height(K, u + .5, d)), 1, height(K, u, d + .5) - height(K, u, d - .5)).normalize(); for (let j = i; j < i + 8; j++) Q.setXYZ(j, v.x, v.y, v.z); } }
}
const WOOD = col(0x6b4a33), CONC = col(0xb4b0a7), STEEL = col(0x4d545b), PALE = col(0xe4e6e4), RAILB = col(0x5d7f96), KERB2 = col(0x9a978f);
const LAMPS = [16, 48, 80], BENCHES = [27, 68];
const gearAt = 9.9;   // the exercise corner's middle (u)
function built(K, out, r) {
  const low = new SS.Solid(), tall = new SS.Solid(), lens = new PZ.Build(), pool = new PZ.Build(), lights = [], x = u => W * u, H = (u, d) => height(K, u, d), back1 = d => CREST - back(K, d);
  for (const d of LAMPS) { if (chan(K, d) < 3) continue; const y = H(-6.5, d), z = -d, h = 4.6; low.box(x(-6.5), y - .1, y + .1, z, .13, .13, CONC); tall.tube([[x(-6.5), y - .2, z], [x(-6.5), y + h, z]], [.06, .042], STEEL, MOB ? 5 : 8); tall.box(x(-5.9), y + h - .02, y + h + .05, z, .66, .075, STEEL, 1, 0, true); lights.push([x(-5.85), y + h - .3, z]);   // slim lamps
    lens.quad([x(-5.85) - .4, y + h - .03, z - .05], [x(-5.85) + .4, y + h - .03, z - .05], [x(-5.85) + .4, y + h - .03, z + .05], [x(-5.85) - .4, y + h - .03, z + .05], [0, -1, 0]); pool.quad([x(-3.2) - 5, .055, z + 5], [x(-3.2) + 5, .055, z + 5], [x(-3.2) + 5, .055, z - 5], [x(-3.2) - 5, .055, z - 5], [0, 1, 0]); }
  for (const d of benches(K)) bench(low, x(-7.1), H(-7.1, d), -d, W);   // benches, looking over the river
  { let q = null; for (let d = 0; d <= L; d += MOB ? 4 : 3) { const z = -d, u = back1(d) - .5, y = TOP; if (chan(K, d) < 12 || K.ramp && Math.abs(rampAt(K, d)[0] - u) < 2.6 && d < K.ramp[0] + 20 && d > K.ramp[0] - 3) { q = null; continue; } low.box(x(u), y - .2, y + 1, z, .05, .05, WOOD); if (q) for (const h of [.9, .5]) low.bar([q[0], q[1] + h, q[2]], [x(u), y + h, z], .03, .06, WOOD); q = [x(u), y, z]; } }   // the rail along the top
  if (K.stairs) { const n = 18, z = -K.stairs; for (let i = 0; i < n; i++) { const u = mix(CREST - .4, FOOT + .6, (i + .5) / n), y = mix(TOP, .15, (i + 1) / n); low.box(x(u), y - .8, y + .02, z, .32, 1.6, i % 2 ? CONC : CONC.map(v => v * .94)); } for (const e of [-1.7, 1.7]) { tall.bar([x(CREST - .4), TOP + .95, z + e], [x(FOOT + .6), 1.1, z + e], .03, .03, PALE); for (let i = 0; i <= 6; i++) { const u = mix(CREST - .4, FOOT + .6, i / 6), y = mix(TOP, .15, i / 6); low.box(x(u), y - .2, y + .95, z + e, .025, .025, PALE); } }
    for (let u = FOOT + .6; u < -6; u += .62) low.box(x(u + .3), H(u, K.stairs) - .1, H(u, K.stairs) + .06, z, .27, 1.3, CONC.map(v => v * (.86 + r() * .2))); }   // stepping slabs over the lawn from the stairs to the walk
  if (K.ramp) { const at = d => { const [u, y] = rampAt(K, d); return [x(u), y, -d]; }; let q = null; for (let d = K.ramp[0] + 2; d <= K.ramp[1] - 1; d += 3) { const [px, py, pz] = at(d), e = [px + x(1.62), py, pz]; low.box(e[0], py - .4, py + 1, pz, .035, .035, PALE); if (q) for (const h of [.98, .55]) low.bar([q[0], q[1] + h, q[2]], [e[0], py + h, pz], .03, .03, PALE); q = e; } }
  if (K.gym) gym(low, tall, x(-gearAt), .24, -K.gym);
  const sign = new Kit(); if (K.build) K.build({ low, tall, sign, x, H, r, W, MOB, LV, edge: d => edge(K, d), far: d => far(K, d), bench: (u, d, f = 1) => bench(low, x(u), H(u, d), -d, W * f), out });
  if (K.ramp) barrier(sign, x, H, K.ramp[1] + 1.4); if (sign.p.length) out.push(sign.mesh(signMat(MOB), false));
  out.push(low.mesh(M.solid, false), tall.mesh(M.solid, !MOB)); out.push(lens.mesh(C.lampHead, false, false)); const p = pool.mesh(C.poolMat, false, false); p.renderOrder = 2; p.userData.lights = lights; out.push(p);
}
const benches = K => (K.benches || BENCHES).filter(d => chan(K, d) >= 3 && free(K, -7.1, d, .6));
function bench(s, x, y, z, f) {   // f: which way it looks (+1: to +x)
  for (const o of [-.17, 0, .17]) s.box(x + o, y + .42, y + .46, z, .07, .9, WOOD, 1, 0, true); for (const h of [.6, .78]) s.box(x - f * .32, y + h, y + h + .12, z, .02, .9, WOOD, 1, 0, true); for (const e of [-1, 1]) { s.box(x - f * .06, y - .1, y + .42, z + e * .64, .24, .03, STEEL); s.box(x - f * .345, y + .4, y + .9, z + e * .64, .02, .03, STEEL); }
}
// the bar over the foot of a ramp, up while the river may be walked by, with its sign
function barrier(s, x, H, d) {
  const u0 = FOOT + 2.9, y = H(u0, d), z = -d, wh = [.72, .72, .7], rd = col(0xb8281f), X = x(u0); s.box(X, y - .1, y + 1.05, z, .16, .14, col(0xd9b02a)); const a = 1.22, l = 4.6, P = t => [X + W * Math.cos(a) * l * t, y + .95 + Math.sin(a) * l * t, z]; for (let i = 0; i < 9; i++) s.bar(P(i / 9), P((i + 1) / 9), .045, .06, i % 2 ? rd : wh);
  s.box(x(u0 + 4.2), y - .1, y + .95, z, .06, .06, wh); const u = u0 - 1.9; for (const e of [-1, 1]) s.box(x(u) + e * .95, H(u, d) - .1, H(u, d) + 2.5, z, .035, .035, STEEL); s.board(x(u), H(u, d) + 1.95, z + .045, 2.1, .76, 'stop'); s.box(x(u), H(u, d) + 1.56, H(u, d) + 2.34, z, 1.06, .02, STEEL); s.board(x(u), H(u, d) + 1.95, z - .03, 2.1, .76, 'stop', -1);
  s.tube([[x(u - 1.7), y - .2, z], [x(u - 1.7), y + 5.2, z]], .05, STEEL, 6); for (const e of [-1, 1]) s.bar([x(u - 1.7), y + 4.7, z], [x(u - 1.7) + e * .42, y + 4.62, z + .3], .09, .09, wh); s.box(x(u - 1.7), y + 5.2, y + 5.45, z, .09, .09, rd);   // the loudspeakers over it and their lamp
}
// somewhere to exercise: a rubber floor with the machines every riverside in Korea has: twisting discs, an air walker, a bar to hang on, a wheel for the shoulders, a board to lie on
function gym(low, tall, x, y, z) {
  const bl = col(0x2f6f9f), ye = col(0xd9a53a), gr = col(0x8b9094), dk = col(0x33383d), post = (dx, dz, h, k, r = .045) => tall.tube([[x + dx, y, z + dz], [x + dx, y + h, z + dz]], r, k, 6);
  low.box(x, y - .5, y, z, 3, 4.6, KERB2); low.box(x, y - .4, y + .012, z, 2.86, 4.46, col(0x7a4034));
  for (const dz of [-3.4, -2]) post(-1.7, dz, 2.3, bl); tall.tube([[x - 1.7, y + 2.3, z - 3.4], [x - 1.7, y + 2.3, z - 2]], .035, gr, 6);                                          // the bar
  for (const dz of [-.6, .7]) { post(-.9, dz, 1.25, ye, .05); tall.tube([[x - .9, y + 1.2, z + dz - .3], [x - .9, y + 1.2, z + dz + .3]], .025, dk, 5); low.box(x - .35, y, y + .07, z + dz, .2, .2, dk, .7, .7); }   // the discs
  { const q = 2.7; for (const e of [-.55, .55]) { post(-1.2, q + e, 1.4, bl, .05); } tall.tube([[x - 1.2, y + 1.36, z + q - .55], [x - 1.2, y + 1.36, z + q + .55]], .04, bl, 6); for (const e of [-.13, .13]) { tall.bar([x - 1.2 + e * .8, y + 1.3, z + q + e], [x - 1.2 + e * 2.6, y + .3, z + q + e], .025, .025, gr); low.box(x - 1.2 + e * 2.6, y + .24, y + .29, z + q + e, .17, .08, dk, 1, 0, true); } }   // the air walker
  { post(1.3, -3.2, 1.7, bl); const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; p.push([x + 1.3 + Math.cos(a) * .36, y + 1.35 + Math.sin(a) * .36, z - 3.12]); } tall.tube(p, .022, ye, 5); }   // the wheel
  low.bar([x + .9, y + .3, z + 1.6], [x + .9, y + .75, z + 3.1], .2, .025, bl); for (const [q, h] of [[1.7, .3], [3, .7]]) low.box(x + .9, y, y + h, z + q, .04, .04, gr);   // the board
}
let WILL = null;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
const inst = (out, geo, mat, l, cast) => { if (!l.length) return; const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, k, ky, ry], i) => m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(UP, ry), _s.set(k, ky, k)))); m.castShadow = cast; m.receiveShadow = true; if (mat.userData.depth) m.customDepthMaterial = mat.userData.depth; out.push(m); };
function bushes(K, out, r) {
  WILL = WILL || SS.willowGeo(TX.rng(88)); for (const k of ['leaf', 'wood']) WILL[k].userData.shared = 1;
  const w = (K.mouth ? [] : K.will || []).filter(([u, d]) => free(K, u, d, 1)).map(([u, d, k]) => [W * u, height(K, u, d) - .1, -d, k, k * (.95 + r() * .15), r() * 6.28]); inst(out, WILL.leaf, M.willow, w, true); inst(out, WILL.wood, M.solid, w, true);
  const g = []; for (let d = 4; d < L; d += MOB ? 5.5 : 3.6) for (const [u0, su, s, odds] of [[FAR + 13, 5, .8, .8], [CREST - 4.6, .8, .5, .5], [FOOT - 3, 3, .42, .28]]) { if (r() > odds || chan(K, d) < 9 && u0 < 0) continue; const u = u0 + (r() - .5) * su * 2 - (u0 < 0 ? back(K, d) : 0), k = s * (.75 + r() * .55); if (!free(K, u, d, 1)) continue; g.push([W * u, height(K, u, d) + k * 1.1, -d, k, k * (.62 + r() * .3), r() * 6.28]); }
  inst(out, CITY.crown(4), C.hedge, g, false); for (const o of out.slice(-3)) o.userData.shy = 2;
}
// flats beyond both banks: on the near side they stand over the embankment
const HOMES = [[[-62, 26, 15, 50, 66, .5], [-84, 76, 15, 46, 72, -.35], [104, 52, 15, 52, 74, .2]], [[-58, 60, 15, 48, 58, -.4], [112, 20, 15, 46, 66, .35], [98, 78, 15, 50, 80, -.3]], [[-70, 18, 15, 46, 74, .3], [-60, 78, 15, 50, 62, .55], [116, 58, 15, 46, 70, -.45]], [[-64, 44, 15, 54, 70, -.2], [102, 16, 15, 48, 62, .4], [120, 74, 15, 46, 78, .1]]];
function homes(n) {
  const S = new Map(), g = new THREE.Group(), out = [];
  HOMES[n].forEach(([u, d, w, l, h, rot], i) => { const x = W * u, b = STREET.make({ i: 3101 + n * 17 + i * 5, d, x, rot, h, t: 'a', side: x > 0 ? 1 : -1, half: l / 2, near: 90, b: [d, x, rot, h, 'a', w, l] }, false); b.position.set(x, TOP - .5, -d); b.rotation.y = rot; g.add(b); });
  g.updateMatrixWorld(true); g.traverse(m => { if (!m.isMesh) return; const k = m.material; if (!S.has(k)) S.set(k, []); m.geometry.applyMatrix4(m.matrixWorld); S.get(k).push(m.geometry); });
  for (const [mat, l] of S) { const m = new THREE.Mesh(mergeGeometries(l), mat); m.receiveShadow = false; out.push(m); for (const q of l) q.dispose(); } return out;
}

/* ---------- lengths kept ready, laid out again and again ---------- */
const PROTO = {}, POOL = {};
function make(key, f) {
  if (PROTO[key]) return PROTO[key]; const out = []; f(out);
  return PROTO[key] = out.map(o => { const a = o.isInstancedMesh ? o.instanceMatrix.array.slice() : o.geometry.attributes.position.array.slice(); return { o, a, z: null }; });
}
// under a bridge nothing grows (from, to, and how far across): js/tanmarks.js paves it there
const SHADE = TC.BRIDGES.map(([a, b, kind]) => kind === 'road' ? [a - .6, b + .6, -17.2, -6.2, 5] : [a - .3, b + .3, -7, -6.9, 4]);
const bare = (u, d, tree, e = 0) => { for (const [a, b, u0, u1, m] of SHADE) if (tree ? d > a - m && d < b + m && u > -20 : d > a - e && d < b + e && u > u0 && u < u1) return true; return false; };
function lay(key, f, d0) {   // a copy that stands nowhere now, moved to the sway of the trail from d0 on
  const P = make(key, f), pool = POOL[key] || (POOL[key] = []); let g = pool.find(q => !q.parent);
  if (!g) { g = new THREE.Group(); Object.assign(g.userData, { reuse: 1, baked: 1, tan: 1, span: L }); for (const { o } of P) { let c; if (!pool.length) c = o; else if (o.isInstancedMesh) { c = new THREE.InstancedMesh(o.geometry, o.material, o.count); c.instanceMatrix.array.set(o.instanceMatrix.array); if (o.instanceColor) c.instanceColor = o.instanceColor.clone(); c.customDepthMaterial = o.customDepthMaterial; c.castShadow = o.castShadow; c.receiveShadow = o.receiveShadow; c.renderOrder = o.renderOrder; } else { c = o.clone(); c.geometry = o.geometry.clone(); } g.add(c); } pool.push(g); }
  const dark = SHADE.some(([a, b, , , m]) => b + m > d0 && a - m < d0 + L);
  g.children.forEach((c, i) => { const a = P[i].a, shy = P[i].o.userData.shy || 0; if (c.isInstancedMesh) { const b = c.instanceMatrix.array; for (let k = 0; k < a.length; k += 16) { b[k + 12] = a[k + 12] + CO.px(d0 - a[k + 14]); if (shy) b[k + 13] = dark && bare(W * a[k + 12], d0 - a[k + 14], 1) ? -90 : a[k + 13]; } c.instanceMatrix.needsUpdate = true; c.computeBoundingSphere(); } else { const q = c.geometry.attributes.position, b = q.array; for (let k = 0; k < a.length; k += 3) { b[k] = a[k] + CO.px(d0 - a[k + 2]); if (shy) b[k + 1] = dark && bare(W * a[k], d0 - a[k + 2], 0, shy > 2 ? 3 : 0) ? shy > 2 ? Math.min(a[k + 1], .02) : -90 : a[k + 1]; } q.needsUpdate = true; c.geometry.computeBoundingSphere(); } });
  return g;
}
export const mouthKind = half => ({ ...KINDS[2], weir: 0, ramp: 0, zebra: 0, flat: null, isle: [], mouth: half, name: 'mouth' + half });
const body = K => out => { const r = TX.rng(5100 + (K.mouth ? 50 + K.mouth : K.seed ?? KINDS.indexOf(K))); for (const f of [ground, paths, water, rocks, plants, built, bushes]) f(K, out, r); };
export const kindAt = k => { const n = KINDS.length; return KINDS[((k + Math.floor(k / 5)) % n + n) % n]; };   // which length lies at place k of the row: never the same twice running
export const kindOf = k => SPOT[k] || kindAt(k);   // … or the place that stands there
export function valley(k, d0, mouth) { ready(); const K = mouth ? mouthKind(mouth) : kindOf(k); return lay(mouth ? K.name : K.name || 'v' + KINDS.indexOf(K), body(K), d0); }
export function houses(k, d0) { ready(); const n = KINDS.indexOf(kindAt(k)); return lay('h' + n, out => out.push(...homes(n)), d0); }
export function ready() { if (!M) M = materials(); }
// everything made before the ride begins, so that nothing is built on the way (ms spent: for the tests)
export function warm(mouth, d0 = 0, d1 = TC.LEN) { const t = performance.now(), at = d => Math.floor((d - OFF) / L); ready(); for (let k = 0; k < 12; k++) { if (!SPOT[k]) valley(k, 0); houses(k, 0); } for (const k in SPOT) if (+k >= at(d0) - 1 && +k <= at(d1) + 4) valley(+k, 0); valley(0, 0, mouth); return performance.now() - t; }

/* ---------- bridges overhead ---------- */
const BR = new Map();
export function bridge(a, b, kind, name) {
  if (BR.has(a) && !BR.get(a).parent) return BR.get(a); ready();
  const g = new THREE.Group(), dep = b - a, nth = TC.BRIDGES.filter(q => q[2] === 'foot' && q[0] < a).length, { S, T, K } = BRG.build(kind, dep, name, nth, { MOB, W, LV, FAR, x0: CO.px((a + b) / 2) }); Object.assign(g.userData, { span: dep / 2 + 8, tan: 1, reuse: 1, baked: 1, bridge: 1 });
  if (S.p.length) { const m = S.mesh(M.conc, true), p = m.geometry.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 4; uv[i * 2 + 1] = (p.getY(i) + p.getZ(i)) / 4; } m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.add(m); }
  g.add(T.mesh(M.solid, !MOB || kind === 'foot')); if (K.p.length) g.add(K.mesh(signMat(MOB), false));
  if (kind !== 'foot') {   // it is dim under a wide deck
    const q = new PZ.Build(), h = dep / 2 + 1, n = Math.ceil(h / 6); for (let i = 0; i < n; i++) { const z0 = mix(h, -h, i / n), z1 = mix(h, -h, (i + 1) / n); q.quad([-26, .062, z0], [9, .062, z0], [9, .062, z1], [-26, .062, z1], [0, 1, 0], [0, i / n, 1, i / n, 1, (i + 1) / n, 0, (i + 1) / n]); } const o = q.mesh(M.dim, false, false); o.renderOrder = 3; g.add(o); }
  if (name) { const lb = CITY.labelMesh(name, 5.4, 1.1, '#1f4f7a', '#ffffff', null, true, '#ffffff'); lb.position.set(0, 7.4 + 1.72, dep / 2 + .6); g.add(lb); }
  g.traverse(o => { if (o.isMesh) o.geometry.userData.shared = 1; }); BR.set(a, g); return g;
}

/* ---------- the way across the stream's mouth: a plank bridge ---------- */
export function planks(half, u = 0, hw = 2.72) {   // u, hw: a second, narrower one beside it carries the red walk
  const S = new SS.Solid(), x0 = CO.px(TC.CONF.find(c => c[1] === '운중천')[0]) + W * u, n = Math.round((half * 2 + 1.6) / .24); for (let i = 0; i < n; i++) { const z = -half - .8 + (i + .5) * .24, k = .82 + ((i * 7919) % 13) / 13 * .32; S.box(x0, -.09, .05, z, hw, .112, WOOD.map(v => v * k * 1.3)); }
  for (const e of [-1, 1]) { S.box(x0 + e * (hw - .22), -.42, -.09, 0, .12, half + .8, STEEL); for (let z = -half - .6; z <= half + .61; z += 2.1) S.box(x0 + e * hw, -.2, 1.02, z, .045, .045, PALE); for (const [y, t] of [[1.02, .045], [.66, .018], [.36, .018]]) S.box(x0 + e * hw, y, y + t * 2, 0, t, half + .75, PALE); }
  const m = S.mesh(M.solid, true); m.name = u ? 'walkplanks' : 'planks'; return m;
}

/* ---------- herons and ducks: some always a little way ahead; they lift off as the rider comes by ---------- */
let BIRDS = null;
export function birds(scene) {
  ready(); const r = TX.rng(909); BIRDS = [[false, MOB ? 12 : 18, 1.15], [true, MOB ? 5 : 7, 1.1]].map(([heron, n, s]) => { const g = SS.birdGeo(heron); g.userData.shared = 1; const m = new THREE.InstancedMesh(g, M.bird, n), f = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aF', f); m.frustumCulled = false; m.name = 'tanbird'; scene.add(m); return { m, f, s, heron, l: Array.from({ length: n }, () => ({ d: -1e9, u: 0, ph: r() * 6.28, yaw: 0, go: 0, r: 0 })), r }; });
}
const kAt = d => { const k = Math.floor((d - OFF) / L); return [k, d - OFF - k * L]; };
export const mouthK = Math.round((TC.CONF.find(q => q[1] === '운중천')[0] - L / 2 - OFF) / L);
let MOUTH = 8; export const setMouth = h => { MOUTH = h; };
export function groundAt(u, d) { const [k, q] = kAt(d); return height(k === mouthK ? mouthKind(MOUTH) : kindOf(k), u, q); }
// how far the embankment stands back there, and whether that spot of the lawn is free (for the trees: js/tanworld.js)
export const backAt = d => { const [k, q] = kAt(d); return k === mouthK ? 0 : back(kindOf(k), q); };
export const freeAt = (u, d, m = 0) => { const [k, q] = kAt(d); return k === mouthK || free(kindOf(k), u, q, m); };
export const farAt = d => { const [k, q] = kAt(d); return far(k === mouthK ? mouthKind(MOUTH) : kindOf(k), q); };
// who may be found where in length k (js/tanfolk.js): [what they do, u, d, …]
export function spots(k) { if (k === mouthK) return []; const K = kindOf(k), l = benches(K).map(d => ['bench', -7.1, d]); if (K.gym) l.push(['gym', -gearAt, K.gym]); if (K.spots) l.push(...K.spots); return l; }
export function show(v) { if (BIRDS) for (const b of BIRDS) b.m.visible = v; }
export function reset() { if (BIRDS) for (const b of BIRDS) for (const o of b.l) o.d = -1e9; }
export function tick(dist, t, dt, sun) {
  RIVER.uniforms.uD.value = dist;
  SS.sunOn(sun); if (!BIRDS) return;
  for (const { m, f, s, l, heron, r } of BIRDS) { l.forEach((b, i) => {
    if (b.d < dist - 30 || b.go > 9) { b.go = 0; const near = b.d < 0; b.d = dist + (near ? 25 : 150) + r() * (near ? 260 : 170); const [k, q] = kAt(b.d), K = k === mouthK ? mouthKind(MOUTH) : kindOf(k), e = edge(K, q); b.u = heron ? (r() < .6 ? e + .3 + r() * 1.4 : e + 6 + r() * 22) : e + 2.5 + r() * r() * 24; b.y = Math.max(LV - (heron ? .12 : .02), heron ? height(K, b.u, q) - .02 : LV - .02); if (heron && b.y < LV - .1) b.y = LV - .12; b.yaw = r() * 6.28; b.r = heron ? 0 : .5 + r() * .9; b.wait = r() * .5; }
    const a = b.d - dist; if (!b.go && a < 15 && a > -3 && b.u < 26) { b.go = 1e-3; b.h = .95 + (r() - .5) * .5; const w = t * .16 + b.ph; b.off = b.r ? [Math.cos(w) * b.r, Math.sin(w) * b.r * 1.6, -w + Math.PI] : [0, 0, b.yaw]; }
    let x = CO.px(b.d) + W * b.u, y = b.y, z = -a, yaw = b.yaw, fl = 0, k = s;
    if (b.go) { b.go += dt; const q = Math.max(0, b.go - b.wait), v = 6.5 * Math.min(1, q / .8); fl = Math.min(1, q * 5); x += W * Math.sin(b.h) * v * q * .8 + b.off[0]; z += b.off[1] - Math.cos(b.h) * v * q * .8 - setOff(q, .25) * 9; y += Math.min(18, q * q * .9 + setOff(q, .15) * 1.3); yaw = b.off[2] + wrap(-b.h * W - b.off[2]) * setOff(Math.min(1, q / .45), .3) / setOff(1, .3); }   // from where it was on its round, turning as it goes up
    else if (b.r) { const w = t * .16 + b.ph; x += Math.cos(w) * b.r; z += Math.sin(w) * b.r * 1.6; yaw = -w + Math.PI; y += Math.sin(t * 2.2 + b.ph) * .008; }
    m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(fl * .2, yaw, 0)), _s.setScalar(k))); f.setXY(i, fl, b.ph); }); m.instanceMatrix.needsUpdate = f.needsUpdate = true; }
}
