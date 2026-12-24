/* What the three rooms of the office quarter share (campus, sky, sunken): polished stone that mirrors what stands on it, see-through and
   mirror glass, bare steel, lamps that burn by day, water, a wall of moving colour, signs, and the towers round them (js/facade.js).
   Every material is made once and used by all their pieces. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as FC from '../facade.js';
import * as CITY from '../city.js';
import * as BEND from '../bend.js';
import * as HOMES from './homes.js';
import * as TX from '../tex.js';
import { GROUND, noiseTex } from '../gfx.js';
import { KIT } from '../promenade.js';
import * as ACT from '../actors.js';
import { thin, tinted, farMat } from '../thin.js';
import { MeshoptSimplifier as MS } from '../vendor/meshopt_simplifier.js';
const { G, W, HC, hex, mul, LAMP, GLOW, CLOTH, PANE } = KIT;

/* ---------- materials ---------- */
const MATS = {}, once = (k, f) => MATS[k] || (MATS[k] = f());
const swap = (m, key, f) => { m.onBeforeCompile = f; m.customProgramCacheKey = () => 'rg' + key; return m; }, noise = () => { if (!GROUND.noise.value) GROUND.noise.value = noiseTex(); return GROUND.noise; };
// marks what a material draws as a mirror, k of a full one: the film pass lays the picture above it into it (js/gfx.js, alpha 1 .. 1.19)
const mirrorOut = k => `#include <dithering_fragment>\n\t#ifdef OPAQUE\n\tgl_FragColor.a = 1. + .19 * ${k};\n\t#endif`;
export const mat = {
  // big slabs of polished stone, 4.8 m a tile. kind: pale, dark, warm (indoors); street: brown and duller, for out of doors, where the whole sky lies in it; wet: small and rough, water standing on it
  floor: kind => once('floor' + kind, () => {
    const base = { pale: [196, 193, 186], dark: [74, 77, 82], warm: [176, 160, 138], street: [134, 100, 72], wet: [74, 66, 58] }[kind], r = TX.rng(41 + kind.length * 7), nx = kind === 'wet' ? 8 : 4, ny = kind === 'wet' ? 16 : 8;
    const map = TX.canvasTex(768, 768, (g, w, h) => { const j = kind === 'wet' ? 4 : 2; g.fillStyle = `rgb(${base.map(v => v * .55 | 0)})`; g.fillRect(0, 0, w, h);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const t = .9 + r() * .16, W2 = w / nx, H2 = h / ny, o = y % 2 ? W2 / 2 : 0; for (const q of x === nx - 1 && o ? [0, -nx] : [0]) { g.fillStyle = `rgb(${base.map(v => Math.min(255, v * t) | 0)})`; g.fillRect((x + q) * W2 + o + j / 2, y * H2 + j / 2, W2 - j, H2 - j); } }
      for (let i = 0; i < 9000; i++) { const a = r(), s = 1 + r() * 2; g.fillStyle = a < .5 ? `rgba(30,28,26,${r() * .16})` : `rgba(255,252,246,${r() * .16})`; g.fillRect(r() * w, r() * h, s, s); }
      if (kind !== 'wet') for (let i = 0; i < 26; i++) { g.strokeStyle = r() < .5 ? `rgba(255,255,255,${.05 + r() * .12})` : `rgba(60,56,50,${.05 + r() * .12})`; g.lineWidth = .6 + r() * 2.4; let x = r() * w, y = r() * h, a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { a += (r() - .5) * .9; x += Math.cos(a) * 34; y += Math.sin(a) * 34; g.lineTo(x, y); } g.stroke(); } }, { repeat: 1 });
    map.repeat.set(1 / 4.8, 1 / 4.8); const wet = kind === 'wet', m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: wet ? .24 : kind === 'street' ? .34 : .2, metalness: 0, envMapIntensity: wet ? .6 : kind === 'street' ? .35 : .6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N = noise();
    return swap(m, 'floor' + (wet ? 'w' : kind === 'street' ? 's' : ''), sh => { sh.uniforms.tGNoise = N; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tGNoise;').replace('#include <dithering_fragment>', wet ? `#include <dithering_fragment>\n\t#ifdef OPAQUE\n\t{ float pd = texture2D( tGNoise, vMapUv * .37 ).r * .6 + texture2D( tGNoise, vMapUv * 1.3 ).g * .4; gl_FragColor.a = 1. + .19 * ( .3 + .55 * smoothstep( .42, .58, pd ) ); }\n\t#endif` : mirrorOut(kind === 'street' ? '.42' : '.86')); });
  }),
  // still water in a basin: black, a mirror, ripples running over it
  pool: () => once('pool', () => swap(new THREE.MeshStandardMaterial({ color: 0x0c1a1c, roughness: .06, metalness: .1, envMapIntensity: 1.3 }), 'pool', sh => { sh.uniforms.uT = CITY.C.wind; sh.uniforms.tGNoise = noise();
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSc = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc; uniform sampler2D tGNoise; uniform float uT;').replace('#include <normal_fragment_maps>', `{ vec2 q = vSc * .11; vec3 a = texture2D( tGNoise, q + uT * vec2( .021, .013 ) ).rgb, b = texture2D( tGNoise, q * 2.7 - uT * vec2( .034, .02 ) ).rgb; normal = normalize( normal + ( viewMatrix * vec4( a.r + b.g - 1., 0., a.b + b.r - 1., 0. ) ).xyz * .1 ); }`).replace('#include <dithering_fragment>', mirrorOut('1.')); })),
  // see-through glass: a little of it straight on, the sky in it the flatter one looks along it
  pane: () => once('pane', () => swap(new THREE.MeshStandardMaterial({ color: 0x8fb4b8, transparent: true, opacity: .16, roughness: .05, metalness: .1, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), 'pane', sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `diffuseColor.a = mix( diffuseColor.a, .72, pow( 1. - abs( dot( normalize( vViewPosition ), normal ) ), 3. ) );\n\t#include <opaque_fragment>`); })),
  // glass one stands on: greener, scratched, its dots against slipping
  tread: () => once('tread', () => swap(new THREE.MeshStandardMaterial({ map: TX.canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = 'rgba(58,104,112,.17)'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(214,234,234,.42)'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc((x + .5 + (y % 2) * .5) * w / 8 % w, (y + .5) * w / 8, 3.2, 0, 7); g.fill(); } g.fillStyle = 'rgba(200,226,226,.5)'; g.fillRect(0, 0, w, 3); }, { repeat: 1 }), vertexColors: true, transparent: true, roughness: .1, metalness: 0, envMapIntensity: 1.2, depthWrite: false }), 'tread', sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `diffuseColor.a = mix( diffuseColor.a, .8, pow( 1. - abs( dot( normalize( vViewPosition ), normal ) ), 5. ) );\n\t#include <opaque_fragment>`); })),
  // mirror-polished steel, brushed steel
  chrome: () => once('chrome', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .07, metalness: 1, envMapIntensity: 1.35 })),
  steel: () => once('steel', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .82, envMapIntensity: 1.15 })),
  // lamps that are on in the daytime too: brighter than white
  bright: () => once('bright', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7) })),
  // the media wall: colour drifting over a wall of little lights. uv in metres
  screen: () => once('screen', () => swap(new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: .3, metalness: .2, envMapIntensity: .5, emissive: 0xffffff }), 'screen', sh => { sh.uniforms.uT = CITY.C.wind; sh.uniforms.tGNoise = noise();
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSc = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc; uniform sampler2D tGNoise; uniform float uT;').replace('#include <emissivemap_fragment>', `{ vec2 px = floor( vSc / .06 ) * .06, q = px * vec2( .034, .05 ); vec2 fw = fwidth( vSc / .06 ); float t = uT * .035;
	vec3 a = texture2D( tGNoise, q * .55 + vec2( t, t * .4 ) ).rgb, b = texture2D( tGNoise, q * .8 + ( a.rg - .5 ) * .9 - vec2( t * .7, 0. ) ).rgb; float f = b.r + ( a.b - .5 ) * .8 + .12 * sin( px.x * .5 + a.g * 9. - uT * .5 ), g = b.g + ( a.r - .5 ) * .6;
	vec3 c = mix( vec3( .012, .03, .12 ), vec3( .02, .30, .42 ), smoothstep( .25, .5, f ) ); c = mix( c, vec3( .95, .22, .16 ), smoothstep( .5, .66, f ) ); c = mix( c, vec3( 1.25, .72, .22 ), smoothstep( .64, .82, f ) ); c = mix( c, vec3( .34, .12, .62 ), smoothstep( .54, .7, g ) * .8 );
	c *= .75 + .5 * smoothstep( .5, 0., abs( fract( f * 7. ) - .5 ) ) * smoothstep( .3, .8, g );
	vec2 d = abs( fract( vSc / .06 ) - .5 ); float dot = mix( smoothstep( .5, .36, max( d.x, d.y ) ), .82, smoothstep( .2, .7, max( fw.x, fw.y ) ) ); totalEmissiveRadiance = c * dot * 1.5; }`); })),
  // falling and rising water, seen through: streaks that run along it (uv.y along the jet, metres), white at its edge
  jet: () => once('jet', () => swap(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true }), 'jet', sh => { sh.uniforms.uT = CITY.C.wind; sh.uniforms.tGNoise = noise(); sh.uniforms.uDay = FC.uniforms.uDay; sh.uniforms.uHaze = FC.uniforms.uHaze;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSc = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc; uniform sampler2D tGNoise; uniform float uT, uDay; uniform vec3 uHaze;').replace('#include <opaque_fragment>', `{ float y = vSc.y + uT * 5.5, e = 1. - abs( vSc.x * 2. - 1. ), n = texture2D( tGNoise, vec2( vSc.x * .16 + vColor.g * 3., y * .19 ) ).r, m = texture2D( tGNoise, vec2( vSc.x * .7, y * .62 + vColor.g ) ).g;
	float f = texture2D( tGNoise, vec2( vSc.x * 1.9 + vColor.g * 7., y * 2.1 ) ).b, far = smoothstep( .6, 6., - vSc.y ), a = smoothstep( .1, .9, e ) * smoothstep( .34 + .16 * far, .74 + .1 * far, n * .4 + m * .45 + f * ( .3 + .25 * far ) ) * vColor.r; outgoingLight = ( uHaze * .8 + vec3( .5, .52, .54 ) * uDay + vec3( .3, .24, .16 ) ) * ( .7 + .6 * m ); diffuseColor.a = a * .58; }\n\t#include <opaque_fragment>`); })),
  // a sheet of water running down a wall: fine threads of it over a wet dark stone. uv in metres
  fall: () => once('fall', () => swap(new THREE.MeshStandardMaterial({ color: 0x2b302f, roughness: .12, metalness: .1, envMapIntensity: 1.2 }), 'fall', sh => { sh.uniforms.uT = CITY.C.wind; sh.uniforms.tGNoise = noise(); sh.uniforms.uDay = FC.uniforms.uDay; sh.uniforms.uHaze = FC.uniforms.uHaze;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSc = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSc; uniform sampler2D tGNoise; uniform float uT, uDay; uniform vec3 uHaze;').replace('#include <emissivemap_fragment>', `{ float n = texture2D( tGNoise, vec2( vSc.x * .9, vSc.y * .05 - uT * .22 ) ).r, m = texture2D( tGNoise, vec2( vSc.x * 2.6, vSc.y * .11 - uT * .5 ) ).g, k = smoothstep( .42, .75, n * .6 + m * .5 ); totalEmissiveRadiance += ( uHaze * .55 + vec3( .16, .17, .17 ) * uDay + vec3( .12, .09, .05 ) ) * ( .12 + .88 * k ); }`); })),
  // the mist over it: soft and round
  mist: () => once('mist', () => { const m = new THREE.MeshBasicMaterial({ map: TX.radial('rgba(255,255,255,.5)', 'rgba(255,255,255,0)', 128), transparent: true, depthWrite: false, opacity: .3 }); return m; }),
  sign: () => once('sign', () => { const t = TX.canvasTex(1024, 1024, (g, w) => SIGNS.forEach(([ko, en, bg, fg], i) => { const x = i % 2 * w / 2, y = Math.floor(i / 2) * w / 8, W2 = w / 2, H2 = w / 8; g.fillStyle = bg; g.fillRect(x, y, W2, H2); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `800 ${H2 * (en ? .5 : .62)}px "Noto Sans KR",sans-serif`; g.fillText(ko.length < 4 ? ko.split('').join(' ') : ko, x + W2 / 2, y + H2 * (en ? .4 : .53)); if (en) { g.font = `600 ${H2 * .19}px "Noto Sans KR",sans-serif`; g.fillText(en, x + W2 / 2, y + H2 * .8); } }));
    const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .35, roughness: .45, vertexColors: true }); CITY.night.signs.push(m); return m; })
};
// what the signs of the three rooms say: Korean, English, board, letters. Only trades and public places
export const SIGNS = [['안내', 'INFORMATION', '#e9e6df', '#2b3136'], ['커피', 'COFFEE', '#2c2a27', '#f2e6d0'], ['국수', 'NOODLES', '#8e2f22', '#fbeed6'], ['분식', 'SNACKS', '#e0a22c', '#3a1f12'], ['약국', 'PHARMACY', '#f1f1ec', '#1f7a46'], ['선큰 광장', 'SUNKEN SQUARE', '#26313a', '#f3f1ea'], ['공중 정원', 'SKY GARDEN', '#2f4a42', '#f3f1ea'], ['출구', 'EXIT', '#1f7a4c', '#ffffff'],
  ['김밥', 'GIMBAP', '#35523a', '#f3f0df'], ['돈가스', 'CUTLETS', '#f0e6d2', '#5e2320'], ['빵집', 'BAKERY', '#e9dfc9', '#5a3421'], ['꽃집', 'FLOWERS', '#3c5a49', '#f6ecdf'], ['책방', 'BOOKS', '#23303d', '#efe9dc'], ['식당가', 'FOOD COURT', '#c8562f', '#fff4df'], ['미끄럼 주의', 'WET FLOOR', '#e8b820', '#262626'], ['', '', '#1c2024', '#ffffff']];
export const sign = (P, f, i, x0, x1, y0, y1, z, near = false) => { const K = P.own(mat.sign(), { near }), u = i % 2 / 2, v = Math.floor(i / 2) / 8, was = K.at; K.at = f; K.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], 0, [1, 1, 1], [u + .002, v + .1235 - 1, u + .498, v + .1235 - 1, u + .498, v + .0015 - 1, u + .002, v + .0015 - 1]); K.at = was; };

/* ---------- things built with them ---------- */
export const own = (P, m, o) => { const K = P.own(m, o); K.shift = P.dc % 48; return K; };
// a floor of its own material, as Plot.floor
export function laid(P, m, u0, u1, x0, x1, y, col = [1, 1, 1], step = 0, o = { cast: false }) {
  const K = own(P, m, o), n = Math.max(1, Math.ceil((u1 - u0) / (step || P.max))), F = v => typeof v === 'function' ? v : () => v, X0 = F(x0), X1 = F(x1), Y = F(y);
  for (let k = 0; k < n; k++) { const p = u0 + (u1 - u0) * k / n, q = u0 + (u1 - u0) * (k + 1) / n; K.quad([X0(p), Y(p), P.z(p)], [X1(p), Y(p), P.z(p)], [X1(q), Y(q), P.z(q)], [X0(q), Y(q), P.z(q)], 0, col); }
}
// a sheet of glass along the way at x (both its faces are seen), or across it (at u, from x0 to x1)
export function sheet(P, u0, u1, x, y0, y1, m = mat.pane(), o = { cast: false, recv: false, near: true, order: 3 }) { P.wall(u0, u1, x, y0, y1, 1, 0, [1, 1, 1], own(P, m, o)); }
export function across(P, x0, x1, u, y0, y1, m = mat.pane(), o = { cast: false, recv: false, order: 3 }) { const z = P.z(u); own(P, m, o).quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], 0, [1, 1, 1]); }
// a glass balustrade along the way: panes with gaps, a steel rail on top, clamps at their feet. x and y may be functions of u
export function guard(P, u0, u1, x, y, h = 1.08, o = {}) {
  const F = v => typeof v === 'function' ? v : () => v, X = F(x), Y = F(y), st = own(P, mat.steel(), { near: !o.far }), c = o.c || hex('#c9ced1'), L = o.len || 1.9; sheet(P, u0, u1, X, u => Y(u) + .06, u => Y(u) + h - .03);
  const n = Math.max(1, Math.round((u1 - u0) / L)); for (let i = 0; i < n; i++) { const p = u0 + (u1 - u0) * i / n, q = u0 + (u1 - u0) * (i + 1) / n; st.rod([X(p), Y(p) + h, P.z(p)], [X(q), Y(q) + h, P.z(q)], .026, 0, c, 5); if (!o.bare) { const z = P.z(p); st.box(X(p) - .02, X(p) + .02, Y(p), Y(p) + h, z - .025, z + .025, 0, c, 'FBRL'); } }
}
// the same across the way
export function guardX(P, x0, x1, u, y, h = 1.08) { across(P, x0, x1, u, y + .06, y + h - .03, mat.pane(), { cast: false, recv: false, near: true, order: 3 }); const st = own(P, mat.steel(), { near: true }), c = hex('#c9ced1'), z = P.z(u); st.rod([x0, y + h, z], [x1, y + h, z], .026, 0, c, 5); for (let x = x0; x <= x1 + .01; x += 1.9) st.box(x - .02, x + .02, y, y + h, z - .025, z + .025, 0, c, 'FBRL'); }
// one of the towers of the quarter (js/facade.js): its outline x0..x1, u0..u1, foot at y, h tall; leg: beside a corner it stands square to the straight stretch
// that metre lies in, and its outline is given in that stretch carried on (near: about where along the bent way it then stands)
let seed = 60;
export function tower(P, x0, x1, u0, u1, h, fam, o = {}) {
  FC.init(P.mob); const m = (u0 + u1) / 2, z0 = m - u1, z1 = m - u0, g = FC.office([x0, z0, x1, z0, x1, z1, x0, z1], h, o.seed ?? seed++, fam, { rich: o.rich ?? false, road: o.door ? [o.door, 0] : null, out: 1.6, ends: o.ends ?? true });
  if (o.leg !== undefined) { g.traverse(q => { if (q.isMesh) { q.geometry = HOMES.squared(P, o.leg, o.near ?? m, q.geometry, m); q.castShadow = o.cast ?? true; q.geometry.computeBoundingSphere(); } }); g.userData.tower = 1; return P.stand(g, 0, o.y || 0, P.dc); }
  g.traverse(q => { if (q.isMesh) { if (P.max < 5) q.geometry = BEND.split(q.geometry, 4); q.castShadow = o.cast ?? true; q.geometry.computeBoundingSphere(); } }); g.userData.tower = 1; return P.stand(g, 0, o.y || 0, m);
}
// a room's pieces with the towers of each drawn together: one mesh a material instead of two a tower
export const packed = pieces => pieces.map(([a, b, make]) => [a, b, P => { make(P); const by = new Map(), rest = P.add.filter(o => !o.userData.tower); for (const g of P.add) if (g.userData.tower) for (const m of g.children) { m.geometry.translate(g.position.x, g.position.y, g.position.z); const k = m.material.uuid + m.castShadow, q = by.get(k); q ? q.push(m) : by.set(k, [m]); } P.add.length = 0; P.add.push(...rest); for (const q of by.values()) { const g = q.length > 1 && mergeGeometries(q.map(m => m.geometry)); if (g) { for (const m of q) m.geometry.dispose(); q[0].geometry = g; g.computeBoundingSphere(); } for (const m of g ? [q[0]] : q) { m.position.set(0, 0, 0); P.add.push(m); } } }]);
// a real tree of the street's (drawn in batches by js/city.js). bg: its crown begins low
export function tree(P, x, u, y = 0, s = 1, type = 0, bg = true) { const t = CITY.tree(x, s, type, bg, false); t.position.y = y; Object.assign(t.userData, { room: 1, road: 1, reuse: 1, baked: 1 }); P.extra.push([t, u]); return t; }
// a column that parts into two arms: foot (x, u) at y0, arms to (x ± a, u + du) at y1
export function vee(P, x, u, y0, y1, a, du = 0, c = HC.white, r = .42) { const z = P.z(u), H = P.H; for (const s of [-1, 1]) H.rod([x + s * r * .5, y0, z], [x + s * a, y1, P.z(u + s * du)], r, W.STUCCO, c, 10, r * .72); H.rod([x, y0 - .02, z], [x, y0 + .16, z], r * 1.9, W.PLAIN, HC.zinc, 14, r * 1.6); }
// a bed with a stone rim: grasses and low bushes in it. what: 'grass' | 'bush' | 'mix' | 'bloom'
export function bed(P, x0, x1, u0, u1, y, h, what = 'mix', o = {}) {
  const r = P.r, { L, H, K } = P, c = o.c || HC.pale, w = o.w ?? .16, lay = o.lay ?? W.STONE, zf = P.z(u0), zb = P.z(u1);
  if (h > .02) { H.box(x0, x1, y, y + h, zb, zf, lay, c, 'FBRL'); H.quad([x0, y + h, zf], [x1, y + h, zf], [x1, y + h, zf - w], [x0, y + h, zf - w], lay, mul(c, 1.08)); H.quad([x0, y + h, zb + w], [x1, y + h, zb + w], [x1, y + h, zb], [x0, y + h, zb], lay, mul(c, 1.08)); for (const [a, b] of [[x0, x0 + w], [x1 - w, x1]]) for (let u = u0; u < u1 - .01; u += P.max) { const v = Math.min(u1, u + P.max); H.quad([a, y + h, P.z(u)], [b, y + h, P.z(u)], [b, y + h, P.z(v)], [a, y + h, P.z(v)], lay, mul(c, 1.08)); } }
  P.floor(u0 + w, u1 - w, x0 + w, x1 - w, y + h - .05, G.PEB, hex('#5b4c38')); const area = (x1 - x0) * (u1 - u0), Y = y + h - .06, any = () => [x0 + .3 + r() * Math.max(0, x1 - x0 - .6), u0 + .3 + r() * Math.max(0, u1 - u0 - .6)];
  const n = Math.min(o.n ?? 46, Math.ceil(area * (o.d ?? 1.5))); for (let i = 0; i < n; i++) { const [x, u] = any(), q = r(); if (what === 'grass' || what === 'mix' && q < .6 || what === 'bloom' && q < .4) L.tuft(x, Y, P.z(u), .5 + r() * .5, .55 + r() * (o.tall ?? .6), q < .3 ? 4 : r() < .3 ? 5 : 4, [.95 + r() * .2, 1, .75 + r() * .2], r, .8); else { const s = .3 + r() * .28; L.dome(x, Y, P.z(u), s, s * .85, s, 12, what === 'bloom' ? (r() < .5 ? 2 : 3) : 1, .34, r, { seg: 5, ring: 2, base: -.3, tint: [.85 + r() * .3, 1, .8] }); } }
}
// climbers and hanging green: loose leaves in an ellipsoid, no dark middle to them
export function vine(P, x, y, z, rx, ry, rz, n, cell = 7, size = .3, tint = [1, 1.1, .8]) { const r = P.r, U = () => { const a = r() * 6.2832, b = r() * 2 - 1, c = Math.sqrt(1 - b * b); return [c * Math.cos(a), b, c * Math.sin(a)]; }; for (let i = 0; i < n; i++) { const o = U(), k = Math.cbrt(r()), C = [x + o[0] * rx * k, y + o[1] * ry * k, z + o[2] * rz * k], e = U(), f = U(), d = e[0] * f[0] + e[1] * f[1] + e[2] * f[2], g = f.map((v, j) => v - d * e[j]), l = Math.hypot(...g) || 1, s = size * (.7 + r() * .6) / 2, t = .72 + r() * .5, c = tint.map(v => v * t), m = Math.hypot(o[0], o[1] + .9, o[2]) || 1, nr = [o[0] / m, (o[1] + .9) / m, o[2] / m]; P.L.card(C, e.map(v => v * s), g.map(v => v / l * s), cell, () => c, () => nr); } }
// people who sit: [x, height of what they sit on, u, which way they look (0: towards those who come), which of them]
const SITS = ['casual_f', 'office_m', 'casual_m', 'office_f']; 
// a guest light enough to sit there by the dozen. Thinned with the picture on it the eyes and shins go to pieces, so the picture is laid into
// the points first; then the shells, cut open where the picture has its seams, are sewn up, or each half of a trouser leg shrinks to a stick
const LIGHT = {};
export function guest(k, mob) {
  if (LIGHT[k]) return LIGHT[k]; const p = ACT.seated(SITS[k], +k) || ACT.seated('casual_f', +k); if (!p) return null;
  const t = tinted(p.geo, p.mat, [[1, 0]]); if (!t) return LIGHT[k] = { geo: thin(p.geo, .25, .03), mat: p.mat };
  t[0].deleteAttribute('normal'); const w = mergeVertices(t[0], 1e-3); w.computeVertexNormals(); const { position: q, normal: n, color: c, aFar: f } = w.attributes, A = new Float32Array(q.count * 6);
  for (let i = 0; i < q.count; i++) for (let e = 0; e < 3; e++) { A[i * 6 + e] = n.getComponent(i, e); A[i * 6 + 3 + e] = Math.sqrt(c.getComponent(i, e)); }
  const ix = Uint32Array.from(w.index.array), [out] = MS.simplifyWithAttributes(ix, q.array, 3, A, 6, [.2, .2, .2, .5, .5, .5], null, Math.floor(ix.length * (mob ? .13 : .17) / 3) * 3, .03, []), to = new Map(), I = new Uint16Array(out.length);
  out.forEach((v, i) => { let e = to.get(v); if (e === undefined) to.set(v, e = to.size); I[i] = e; }); const g = new THREE.BufferGeometry(), from = [...to.keys()];
  for (const [name, a] of [['position', q], ['normal', n], ['color', c], ['aFar', f]]) { const s = a.itemSize, r = new a.array.constructor(from.length * s); from.forEach((v, i) => { for (let e = 0; e < s; e++) r[i * s + e] = a.array[v * s + e]; }); g.setAttribute(name, new THREE.BufferAttribute(r, s, a.normalized)); }
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.userData.shared = 1; return LIGHT[k] = { geo: g, mat: farMat(p.mat) };
}
// makes them in a piece that has little to do itself
export const warm = (P, ...ks) => { for (const k of ks) if (!P.mob || k < 2) guest(k, P.mob); };
export function sitters(P, list) { const by = {}; for (const q of list) (by[q[4] % (P.mob ? 2 : 4)] ??= []).push(q); const o = new THREE.Object3D(), near = new THREE.Group(); for (const k in by) { const p = guest(k, P.mob); if (!p) continue; const m = new THREE.InstancedMesh(p.geo, p.mat, by[k].length); by[k].forEach(([x, y, u, a], i) => { o.position.set(x, y - .46, -u); o.rotation.y = a; o.scale.setScalar(.95 + P.r() * .1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = false; m.frustumCulled = false; m.position.z = P.dc; near.add(m); }
  const l = new THREE.LOD(), g = new THREE.Group(); l.addLevel(near, 0); l.addLevel(new THREE.Group(), P.mob ? 75 : 120); g.add(l); P.stand(g, 0, 0, P.dc); }   // like the near detail of the piece: only close by
// little flags on a string from a to b ([x, y, u])
export function flags(P, a, b, sag, cols, n = 14) { P.cable(a, b, sag, .01, HC.black, 8); const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), P.z(a[2] + (b[2] - a[2]) * t)]; for (let i = 0; i < n; i++) { const p = at((i + .14) / n), q = at((i + .86) / n), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .42, (p[2] + q[2]) / 2 + .05], c = cols[i % cols.length]; P.D.quad(p, m, m, q, CLOTH, c); P.D.quad(q, m, m, p, CLOTH, c); } }
// a hedge clipped square along the way
export function hedge(P, x0, x1, u0, u1, y, h, tint = [.9, 1, .85]) { const { L, H } = P, r = P.r, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2; for (let u = u0; u < u1 - .1; u += 1.1) { const v = Math.min(u1, u + 1.1), m = (u + v) / 2; H.box(x0 + .1, x1 - .1, y, y + h * .86, P.z(v), P.z(u), W.PLAIN, hex('#26351f'), 'FBRLT'); L.dome(cx, y + h * .35, P.z(m), hw * 1.12, h * .68, .78, 15, 1, .4, r, { seg: 5, ring: 2, base: -.7, free: 1, tint }); } }
// a person's seat for two or three: timber on steel legs, along the way
export function bench(P, x, u, len, y, o = {}) { const { D, H } = P, c = o.c || HC.wood; for (let i = 0; i < 4; i++) P.box(H, x - .2 + i * .135, u, .055, len / 2, y + .42, y + .47, W.WOOD, mul(c, .9 + P.r() * .2)); for (const s of [-1, 1]) P.box(D, x, u + s * (len / 2 - .35), .24, .04, y, y + .42, W.PLAIN, HC.black, 'FBRL'); if (o.back) { const s = o.back; for (const q of [.62, .78]) P.box(H, x + s * .3, u, .02, len / 2, y + q, y + q + .1, W.WOOD, c, 'FBRLT'); for (const q of [-1, 1]) P.box(D, x + s * .28, u + q * (len / 2 - .35), .025, .03, y + .4, y + .9, W.PLAIN, HC.black, 'FBRL'); } }
// a strip of light, brighter than its surroundings by day too (near: only close by)
export const strip = (P, x0, x1, y0, y1, u0, u1, c = [1, .93, .8], f = 'FBRLTD', near = false) => own(P, mat.bright(), { cast: false, recv: false, near }).box(x0, x1, y0, y1, P.z(u1), P.z(u0), 0, c, f);
// the two halves of a sliding door across the way at u, w wide in all: they draw apart before the rider
export function doors(P, u, w, y, h, x = 0) {
  const leaf = s => { const g = new THREE.Group(), K = new KIT.Kit(KIT.WT), c = hex('#a9afb3'), q = w / 2; for (const [a, b, e, f] of [[0, q, 0, .1], [0, q, h - .08, h], [0, .07, 0, h], [q - .07, q, 0, h]]) K.box(s > 0 ? a : -b, s > 0 ? b : -a, e, f, -.03, .03, W.PLAIN, c, 'FBRLTD'); K.box(s > 0 ? .12 : -.17, s > 0 ? .17 : -.12, .9, 1.7, .03, .09, W.PLAIN, HC.steel, 'FBRLTD');
    const m = K.mesh(KIT.M.wall, false), p = new THREE.Mesh(new THREE.PlaneGeometry(q, h), mat.pane()); p.position.set(s * q / 2, h / 2, 0); p.renderOrder = 3; g.add(m, p); return P.stand(g, x, y, u); }, L = leaf(-1), R = leaf(1);
  P.tick(d => { const k = Math.max(0, Math.min(1, (58 - (u - d)) / 26)), o = k * k * (3 - 2 * k) * (w / 2 - .12); L.position.x = x - o; R.position.x = x + o; });
}
// a lane of cars down there on a street across the way: one mesh, a train of them that repeats every L metres and so never ends. y: the street's height, v m/s (sign: which way); how: 'bus' lets one be a bus
export function lane(P, u, y, v, L = 84, n = 5, sd = 1) {
  const K = new KIT.Kit(KIT.WT), r = TX.rng(77 + sd * 13), cols = ['#d9dadb', '#1b1e22', '#7f8890', '#e6e4df', '#2d4059', '#8c2f28', '#c9cbcc'], d = Math.sign(v), at = []; for (let i = 0; i < n; i++) at.push([(i + r() * .55) * L / n, hex(cols[Math.floor(r() * cols.length)]), r()]);
  for (const o of [0, L]) for (const [x, c, q] of at) { const B = (a, b, y0, y1, hz, cc, f = 'FBRLT', l = W.PLAIN) => K.box(x + o + Math.min(a * d, b * d), x + o + Math.max(a * d, b * d), y0, y1, -hz, hz, l, cc, f); if (q > .86) { B(-5.4, 5.4, .35, 3.1, 1.22, hex('#dcdad2')); B(-5.3, 5.42, 1.3, 2.5, 1.24, hex('#15191d'), 'FBRL'); B(-3.6, 3.2, 3.1, 3.35, .8, hex('#b9bab8')); }
    else { B(-2.25, 2.25, .28, .82, .9, c); B(-1.7, 1.0, .82, 1.36, .78, hex('#14181c'), 'FBRL'); B(-1.5, .75, 1.34, 1.42, .76, c); B(1.0, 2.15, .82, .9, .84, c); for (const e of [-1.35, 1.35]) B(e - .32, e + .32, .02, .62, .93, hex('#0e0f10'), 'FB'); }
    const e = q > .86 ? 5.43 : 2.26; for (const s of [-1, 1]) for (const [w, cc] of [[e, '#fff3da'], [-e, '#d8261a']]) K.box(x + o + w * d - .02, x + o + w * d + .02, .6, .76, s * .62 - .18, s * .62 + .18, LAMP, hex(cc), 'RL'); }
  const m = K.mesh(KIT.M.wall, false), g = P.stand(m, 0, y, u); let s = r() * L; P.tick((q, dt) => { if (Math.abs(q - u) > 170) return; s = ((s + v * dt) % L + L) % L; g.position.x = s - 1.5 * L; }); return g;
}
export { G, W, HC, hex, mul, LAMP, GLOW, CLOTH, PANE, KIT };
