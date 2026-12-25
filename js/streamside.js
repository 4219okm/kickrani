// 킥라니 — 운중천 산책로 as it is seen: the green valley, the stony stream, the red and grey-green trail, white arch bridges, willows and
// blossom, the offices and flats on the skyline, herons and ducks. The numbers (line, heights, water) come from js/streamway.js.
// Everything that stands still is made once at load (warm) and shown again each lap; nothing here can be hit.
import * as THREE from 'three';
import * as WAY from './streamway.js';
import * as TX from './tex.js';
import * as CITY from './city.js';
import * as PZ from './plaza.js';
import * as STREET from './street.js';
import * as ACT from './actors.js';
import { SCAN, leafCopy } from './trees.js';
import { glide, wrap, setOff } from './carry.js';
const smooth = t => t * t * (3 - 2 * t);
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { C } = CITY, A = WAY.G0, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), Z = d => A - d;   // local z of a place d along the way
let MOB = false, SRC = null, M = null, ROOT = null, LIFE = null;
export function init(o) { MOB = o.mob; SRC = o; }

/* ---------- solid things in plain colours, all drawn as one ---------- */
export const col = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
export class Solid {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, k) { const o = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (let j = 0; j < 4; j++) { this.n.push(...n); this.c.push(...k); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  box(x, y0, y1, z, hw, hd, k, ux = 1, uz = 0, bottom = false) {
    const P = (a, y, b) => [x + ux * a * hw - uz * b * hd, y, z + uz * a * hw + ux * b * hd];
    this.quad(P(-1, y0, 1), P(1, y0, 1), P(1, y1, 1), P(-1, y1, 1), [-uz, 0, ux], k); this.quad(P(1, y0, -1), P(-1, y0, -1), P(-1, y1, -1), P(1, y1, -1), [uz, 0, -ux], k);
    this.quad(P(1, y0, 1), P(1, y0, -1), P(1, y1, -1), P(1, y1, 1), [ux, 0, uz], k); this.quad(P(-1, y0, -1), P(-1, y0, 1), P(-1, y1, 1), P(-1, y1, -1), [-ux, 0, -uz], k);
    this.quad(P(-1, y1, 1), P(1, y1, 1), P(1, y1, -1), P(-1, y1, -1), [0, 1, 0], k); if (bottom) this.quad(P(-1, y0, -1), P(1, y0, -1), P(1, y0, 1), P(-1, y0, 1), [0, -1, 0], k);
  }
  // a square bar from a to b, hw half as wide and hh half as high as it is thick
  bar(a, b, hw, hh, k) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(s, d);
    const P = (q, i, j) => [q[0] + s.x * i * hw + u.x * j * hh, q[1] + s.y * i * hw + u.y * j * hh, q[2] + s.z * i * hw + u.z * j * hh];
    for (const [i0, j0, i1, j1, n] of [[-1, 1, 1, 1, u], [1, -1, -1, -1, u.clone().negate()], [1, 1, 1, -1, s], [-1, -1, -1, 1, s.clone().negate()]]) this.quad(P(a, i0, j0), P(a, i1, j1), P(b, i1, j1), P(b, i0, j0), n.toArray(), k);
  }
  tube(pts, r, k, sides = 6) {
    const o = this.p.length / 3, up = new THREE.Vector3(0, 0, 1), t = new THREE.Vector3(), s = new THREE.Vector3(), u = new THREE.Vector3();
    pts.forEach((q, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); s.crossVectors(t, Math.abs(t.z) > .9 ? up.set(1, 0, 0) : up.set(0, 0, 1)).normalize(); u.crossVectors(s, t);
      const rr = Array.isArray(r) ? r[i] : r;
      for (let j = 0; j < sides; j++) { const w = j / sides * TAU, cs = Math.cos(w), sn = Math.sin(w), nx = s.x * cs + u.x * sn, ny = s.y * cs + u.y * sn, nz = s.z * cs + u.z * sn; this.p.push(q[0] + nx * rr, q[1] + ny * rr, q[2] + nz * rr); this.n.push(nx, ny, nz); this.c.push(...k); }
      if (i) for (let j = 0; j < sides; j++) { const e = o + (i - 1) * sides, f = (j + 1) % sides; this.i.push(e + j, e + sides + j, e + sides + f, e + j, e + sides + f, e + f); }
    });
  }
  mesh(mat, cast) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.castShadow = !!cast; m.receiveShadow = true; return m;
  }
}

/* ---------- the road's lawn and the wide ground under the town are cut open where the valley lies ---------- */
const CUT = { value: new THREE.Vector2(1, 0) };   // from which z to which
export function cut(mat) {
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    was(sh, r); sh.uniforms.uCut = CUT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCut;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCut = ( modelMatrix * vec4( position, 1. ) ).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCut; uniform vec2 uCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n\tif ( vCut.y > uCut.x && vCut.y < uCut.y && vCut.x > 10.86 && vCut.x < 239. ) discard;');
  };
  mat.customProgramCacheKey = () => key + 'cut'; return mat;
}

/* ---------- materials ---------- */
function materials() {
  const rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MOB ? 4 : 8; return t; };
  const T = SRC.tex; for (const t of [T.lawn, T.lawnN, T.pebble, T.rock]) rep(t); for (const t of [T.lawn, T.pebble, T.rock]) t.colorSpace = THREE.SRGBColorSpace;
  // grass; toward the water's edge the stones of the stream's bed come through it (aP), and a second, wider look at the same picture hides its repeat
  const ground = SRC.uneven(new THREE.MeshStandardMaterial({ map: T.lawn, normalMap: T.lawnN, roughness: .92, vertexColors: true, envMapIntensity: .6 }), 2), gu = ground.onBeforeCompile;
  ground.normalScale.set(.6, .6);
  ground.onBeforeCompile = (sh, r) => {
    gu(sh, r); sh.uniforms.tPeb = { value: T.pebble };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aP; varying float vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvP = aP;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vP; uniform sampler2D tPeb;').replace('#include <color_fragment>', `{ float wide = dot( texture2D( map, vMapUv * .173 + .31 ).rgb, vec3( .3, .6, .1 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, texture2D( map, vMapUv, 3.5 ).rgb, .3 ) * mix( 1., wide * 7.2, .42 );
	float pk = smoothstep( .36, .64, vP + ( gB.g - .5 ) * .7 ); diffuseColor.rgb = mix( diffuseColor.rgb, texture2D( tPeb, vMapUv * .8 ).rgb * vec3( .86, .8, .68 ), pk ); }
	#include <color_fragment>`);
  };
  ground.customProgramCacheKey = () => 'streambank';
  // the trail: fresh asphalt, fine grained, without a crack in it
  const gr = TX.canvasTex(256, 256, (g, w, h) => { const r = TX.rng(77), I = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 196 + (r() + r() - 1) * 58 + (r() < .05 ? 34 : 0); I.data[i * 4] = v; I.data[i * 4 + 1] = v; I.data[i * 4 + 2] = v; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0); }, { repeat: 1 });
  const trail = SRC.uneven(new THREE.MeshStandardMaterial({ map: gr, roughness: .84, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 }), 0);
  const L0 = C.leaves[0], leaf = (paint, tint = 0xffffff, k = 1.2) => {   // the scanned leaves in another colour: each bunch keeps its light and dark
    if (!SCAN.data) return C.leaves[2];
    const im = L0.map.image, c = document.createElement('canvas'); c.width = c.height = MOB ? 512 : 1024; const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
    for (const [op, f] of paint) { g.globalCompositeOperation = op; g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = leafCopy(L0); m.map = t; m.color.set(tint).multiplyScalar(k); return m;
  };
  const willow = leafCopy(C.leaves[1]); willow.color.set(0xeaf5a8).multiplyScalar(1.5); willow.userData = { depth: L0.userData.depth };
  return {
    cherry: () => leaf([['color', '#c98d9d'], ['color-dodge', '#c2b4b8'], ['screen', '#8a7470']], 0xfff0e8, 1.02),   // made when it is asked for
    ground, trail, willow, blossom: leaf([['color', '#c98d9d'], ['color-dodge', '#c2b4b8'], ['screen', '#8a7276']], 0xfff4f6, 1.02), forsythia: leaf([['color', '#f0b400'], ['color-dodge', '#b8ab90'], ['multiply', '#fff0a0']], 0xffd83a, 1.3),
    solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide }), rock: new THREE.MeshStandardMaterial({ map: T.rock, roughness: .85 }), water: waterMat(T.pebble), peb: T.pebble, bird: birdMat(), sign: signMat(), mist: mistMat()
  };
}
/* The stream: a shallow bed of stones seen through it, the sky, the sun and the green banks lying on it, broken where it runs over stones.
   uv: metres from its middle, metres along it; aS: half its width, how rough it runs, how much foam */
const WU = { uSunC: { value: new THREE.Color(1, .9, .7) } };
// river: the wide 탄천 (riverside.js) instead: { far: how the far bank stands, in GLSL: float farTop(d along, run across) }
export function waterMat(peb, river) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .16, metalness: 0, envMapIntensity: 0, emissive: 0xffffff });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, PZ.uniforms, WU, { uT: C.wind, tPeb: { value: peb } }, river ? river.uniforms : {});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aS; varying vec3 vWP, vS; varying vec2 vRU;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvRU = uv; vS = aS; vWP = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP, vS; varying vec2 vRU; uniform float uDay, uNight, uT; uniform vec3 uHaze, uZen, uSun, uSunC; uniform sampler2D tPeb;
float wh( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float wn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( wh( i ), wh( i + vec2( 1., 0. ) ), f.x ), mix( wh( i + vec2( 0., 1. ) ), wh( i + 1. ), f.x ), f.y ); }
float wv( vec2 p, float r ) { return wn( p * vec2( .7, .36 ) + vec2( .1, .32 ) * uT ) * .55 + wn( p * vec2( 2.1, 1.3 ) + vec2( -.2, 1.1 ) * uT ) * ( .12 + .3 * r ) + wn( p * vec2( 6.1, 3.7 ) + vec2( .3, 2.6 ) * uT ) * ( .035 + .26 * r ); }${river ? river.pars : ''}`)
      .replace('#include <map_fragment>', `float wd = length( vWP - cameraPosition ), rf = vS.y, w0 = wv( vRU, rf ), wk = ( .4 + 1.1 * rf ) / ( 1. + wd * ${river ? '.06' : '.03'} )${river ? ' * .62' : ''};
	vec3 wN = normalize( vec3( ( w0 - wv( vRU + vec2( .1, 0. ), rf ) ) * 1.5 * wk, 1., ( wv( vRU + vec2( 0., .1 ), rf ) - w0 ) * 1.5 * wk ) ), wV = normalize( vWP - cameraPosition );
	float edge = clamp( 1. - abs( vRU.x ) / vS.x, 0., 1. ), deep = 1. - exp( -edge * vS.x * .55 );
	vec3 bed = texture2D( tPeb, vRU / 2.3 + wN.xz * .35 + wV.xz * .12 ).rgb; bed = mix( bed * vec3( .62, .6, .42 ), ${river ? 'bed * vec3( .11, .15, .08 ) + vec3( .014, .026, .013 )' : 'bed * vec3( .16, .2, .1 ) + vec3( .008, .016, .008 )'}, deep );
	float fo = clamp( vS.z * 1.5 * smoothstep( .42, .74, wn( vRU * vec2( 3.1, .8 ) + vec2( 0., 2.4 ) * uT ) * .55 + wn( vRU * vec2( 8., 3.4 ) + vec2( .6, 4.1 ) * uT ) * .45 ), 0., .92 );
	float wF = .02 + ${river ? '.62' : '.7'} * pow( 1. - clamp( - dot( wV, wN ), 0., 1. ), 3.6 );${river ? `
	float calm = smoothstep( .36, .62, wn( vRU * vec2( .11, .045 ) + vec2( .02, .05 ) * uT ) * .62 + wn( vRU * vec2( .42, .13 ) + vec2( -.03, .16 ) * uT ) * .38 ); wF *= mix( .5, 1., calm );   // where the breeze ruffles it one looks into the water, where it lies calm the sky stands in it` : ''} wF *= 1. - fo;
	diffuseColor.rgb = mix( bed * ( 1. - wF ), vec3( .66, .7, .7 ), fo );`)
      .replace('#include <normal_fragment_maps>', '\tnormal = normalize( ( viewMatrix * vec4( wN, 0. ) ).xyz );')
      .replace('#include <emissivemap_fragment>', `{ vec3 R = reflect( wV, wN ); R.y = abs( R.y ); float hz = length( R.xz ), el = R.y / max( hz, .02 );
	vec3 sky = mix( uHaze${river ? ' * vec3( .6, .66, .72 )' : ''}, uZen * 1.1, ${river ? '.42 + .58' : '.34 + .66'} * smoothstep( .02, .5, R.y${river ? ' + .3 * smoothstep( 6., 45., wd )' : ''} ) ) * ( ${river ? '1.05 - .72' : '1. - .68'} * uNight ); float sd = max( dot( R, uSun ), 0. ); sky += uSunC * ( pow( sd, 12. ) * .035 + pow( sd, 160. ) * .2 );
	float run = ( R.x > 0. ? vS.x - vRU.x : vS.x + vRU.x ) * hz / max( abs( R.x ), .035 ), top = ( 1.6 + 3.4 * wn( vec2( vRU.y * .22, R.x > 0. ? 3. : 9. ) ) ) / ( run + 1.6 );
	vec3 bank = mix( vec3( .045, .07, .016 ), vec3( .1, .135, .035 ), wn( vRU * vec2( .3, 1.4 ) ) ) * ( uDay * 1.6 + .03 ) + uHaze * .04;
	sky = mix( bank, sky, smoothstep( top * .62, top * 1.05, el + ( w0 - .5 ) * .05 ) );
${river ? river.sky : ''}	vec2 gq = vRU * vec2( 13., 8. ) + uT * vec2( .6, 3.4 ), gc = floor( gq ), gu = fract( gq ) - .5; vec2 gt = vec2( wh( gc ), wh( gc + 17.3 ) ) - .5;
	float gd = max( dot( reflect( wV, normalize( vec3( gt.x * .34, 1., gt.y * .34 ) ) ), uSun ), 0. ), gl = mix( smoothstep( .996, .9995, gd ) * smoothstep( .3, .02, dot( gu, gu ) * 1.6 ) * smoothstep( 1.5, 9., wd ), .09 * pow( gd, 60. ), smoothstep( 30., 80., wd ) );
	totalEmissiveRadiance = sky * wF + uSunC * gl * 4. * uDay * ( 1. - fo ) + vec3( .9, .7, .45 ) * uNight * wF * .012; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, .9, fo );')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.indirectSpecular *= 0.;')   // the street's reflections (scene.environment, which envMapIntensity does not reach) laid sunlit walls over the water: it looked like sand
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n\tgl_FragColor.rgb = min( gl_FragColor.rgb, vec3( 10. ) );');   // a single glint ran over, and the glow made a white square of it
  };
  m.customProgramCacheKey = () => river ? 'riverwater' : 'streamwater'; return m;
}
// a bird: its wings (aW: how far out) beat as hard as aF says, or lie folded along the body
function birdMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = C.wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aW; attribute vec2 aF; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
	{ float wing = abs( aW ); transformed.x *= mix( mix( 1., .16, step( .001, wing ) ), 1., aF.x ); transformed.y += wing * ( sin( uT * 13. + aF.y ) * .55 + .12 ) * aF.x - wing * .12 * ( 1. - aF.x ); }`);
  };
  m.customProgramCacheKey = () => 'streambird'; return m;
}
function signMat() {   // the little green signs: public names only
  const t = TX.canvasTex(512, 384, (g, w, h) => {
    const row = (y, a, b, arrow) => { g.fillStyle = '#1e5a3e'; g.fillRect(0, y, w, 128); g.strokeStyle = '#e8efe9'; g.lineWidth = 4; g.strokeRect(9, y + 9, w - 18, 110); g.fillStyle = '#f2f5f0'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = '700 56px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; g.fillText(a, 34, y + 50); g.font = '500 26px "Noto Sans KR", sans-serif'; g.fillText(b, 36, y + 96);
      g.lineWidth = 9; g.strokeStyle = '#f2f5f0'; g.beginPath(); const x = w - 74, q = y + 62; if (arrow < 0) { g.moveTo(x + 34, q); g.lineTo(x - 22, q); g.moveTo(x, q - 24); g.lineTo(x - 24, q); g.lineTo(x, q + 24); } else { g.moveTo(x, q + 32); g.lineTo(x, q - 24); g.moveTo(x - 24, q - 2); g.lineTo(x, q - 28); g.lineTo(x + 24, q - 2); } g.stroke(); };
    row(0, '운중천', 'Unjungcheon Stream', 1); row(128, '화랑공원', 'Hwarang Park', -1); row(256, '판교역 방면', 'Pangyo Station', 1);
  }, { repeat: 1 });
  return new THREE.MeshStandardMaterial({ map: t, roughness: .5 });
}
function mistMat() {
  const t = TX.canvasTex(128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.save(); g.scale(1, .5); const r = g.createRadialGradient(64, 64, 0, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(.5, 'rgba(255,255,255,.2)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.restore(); }, { repeat: 1 });
  return new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide });
}

/* ---------- ground, trail, water ---------- */
function groundMeshes(out) {
  const nL = MOB ? 13 : 20, nR = MOB ? 9 : 13, step = MOB ? 2.4 : 1.5, rows = Math.ceil((WAY.G1 - A) / step), far = [4, 9, 16], out2 = [100, 118, 140, 168, 200, 240];
  const cols = d => { const X = WAY.x(d), L = WAY.EDGE + .27, R = Math.max(X + 2.95, L + .2), r = WAY.rim(d) + 3, q = [WAY.EDGE - .02, WAY.EDGE + .25]; for (let i = 0; i <= nL; i++) q.push(mix(L, Math.max(X - 2.95, L + .1), i / nL)); q.push(Math.max(X, L + .15)); for (let i = 0; i <= nR; i++) q.push(mix(R, r, i / nR)); for (const f of far) q.push(r + f); for (const f of out2) q.push(f); return q; };
  const nc = cols(A).length, V = [];
  for (let k = 0; k <= rows; k++) {
    const d = Math.min(WAY.G1, A + k * step), X = WAY.x(d), row = [];
    for (const x of cols(d)) {
      const y = WAY.ground(x, d), e = .45, { a, p } = WAY.water(x, d), n = new THREE.Vector3(WAY.ground(x - e, d) - WAY.ground(x + e, d), 2 * e, WAY.ground(x, d + e) - WAY.ground(x, d - e)); if (x < WAY.EDGE + .8) n.x = 0; n.normalize();
      // tone: dark and wet at the edge, lush above it, worn and dry beside the trail; stones at the edge and on the bars inside the bends
      const b = Math.abs(x - X) - 2.9, wet = sm((a + .1) / .8), bar = p ? .5 + .5 * Math.sin(p.s / 13 + (x > p.x ? 0 : 2.4)) : 0, st = p ? 1 - sm((a - .3 - 2 * bar * bar) / 1.1) : 0, lush = 1 - sm((a - 1) / 7), dry = 1 - sm(b / 1.6), v = mix(.5, 1, wet) * (.93 + .14 * Math.sin(x * .37 + d * .21) * Math.sin(d * .13));
      row.push([x, y, d, n, [v * mix(.72, .6, lush) * mix(1, 1.2, dry), v * mix(1.12, 1.04, lush) * mix(1, .97, dry), v * mix(1.55, 1.35, lush) * mix(1, 1.1, dry)], st]);
    }
    V.push(row);
  }
  const N = 3; for (let q = 0; q < N; q++) {
    const a = Math.floor(rows * q / N), b = Math.floor(rows * (q + 1) / N), p = [], n = [], u = [], c = [], s = [], I = [];
    for (let k = a; k <= b; k++) for (const [x, y, d, nn, cc, st] of V[k]) { p.push(x, y, Z(d)); n.push(nn.x, nn.y, nn.z); u.push(x / 1.8, (d - A) / 1.8); c.push(...cc); s.push(st); }
    for (let k = 0; k < b - a; k++) for (let i = 0; i < nc - 1; i++) { const o = k * nc + i; I.push(o, o + 1, o + nc + 1, o, o + nc + 1, o + nc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(I);
    const m = new THREE.Mesh(g, M.ground); m.receiveShadow = true; out.add(m);
  }
}
// a strip laid along a line x(d): parts = [from, to, colour(d) or colour], w across it; its sides go down by skirt
const frame = (f, d) => { const s = (f(d + 1) - f(d - 1)) / 2, l = Math.hypot(1, s); return [1 / l, s / l, l]; };
function strip(f, h, rows, parts, skirt, mat) {
  const p = [], n = [], u = [], c = [], I = [];
  const put = (d, w, dy, k, nx) => { const [rx, rz] = frame(f, d), y = h(d, w); p.push(f(d) + rx * w, y + dy, Z(d) + rz * w); nx ? n.push(rx * nx, 0, rz * nx) : n.push(0, 1, 0); u.push((w + dy) / 1.1, (d - A) / 1.1); c.push(...k); };
  const run = (w0, w1, y0, y1, kf, nx) => { for (let i = 0; i < rows.length - 1; i++) { const a = rows[i], b = rows[i + 1], k = typeof kf === 'function' ? kf(a) : kf, o = p.length / 3; put(a, w0, y0, k, nx); put(a, w1, y1, k, nx); put(b, w1, y1, k, nx); put(b, w0, y0, k, nx); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  for (const [a, b, k] of parts) run(a, b, 0, 0, k); const e0 = parts[0][0], e1 = parts[parts.length - 1][1], ck = [.5, .5, .48]; run(e0, e0, -skirt, 0, ck, -1); run(e1, e1, 0, -skirt, ck, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
function trails(out) {
  const H = WAY.HALF, white = [1.15, 1.15, 1.12], red = [.29, .062, .047], green = [.27, .335, .27], yel = [1.2, .78, .07], rows = [];
  for (let d = WAY.IN - 4; d < WAY.OUT + 4; d += 5) rows.push(d, d + 2, d + 3.5); rows.push(WAY.OUT + 4);
  const dash = d => (Math.round((d - WAY.IN + 4) * 2) / 2) % 5 < 1.9 ? yel : red;
  out.add(strip(WAY.x, d => WAY.y(d) + .022, rows, [[-H, -H + .1, white], [-H + .1, -1.17, red], [-1.17, -1.07, dash], [-1.07, -.05, red], [-.05, .05, white], [.05, H - .1, green], [H - .1, H, white]], .4, M.trail));
  // the walk along the top of the far bank
  const up = []; for (let d = WAY.IN + 26; d <= WAY.CROSS + 10; d += 4) up.push(d); const g = (d, w) => { const [rx] = frame(WAY.upper, d); return WAY.ground(WAY.upper(d) + rx * w, d) + .07; };
  out.add(strip(WAY.upper, g, up, [[-1.3, 1.3, [.52, .45, .35]]], .3, M.trail));
}
function waterMesh(out) {
  const L = WAY.LINE, wS = L.findIndex(p => p.e >= 0), pick = []; for (let i = 0; i < L.length; i++) if (i % (MOB ? 3 : 2) === 0 || Math.abs(i - wS) < 3) pick.push(i);
  const p = [], u = [], s = [], n = [], I = [], U = [-1, -.6, -.2, .2, .6, 1], st = WAY.STONES.map(d => L.reduce((b, q) => Math.abs(q.d - d) < Math.abs(b.d - d) ? q : b).s);
  const lo = L[wS - 2].y, hi = L[wS].y;
  pick.forEach((i, k) => {
    const q = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], tx = b.x - a.x, td = b.d - a.d, l = Math.hypot(tx, td), rx = td / l, rd = -tx / l;   // to the right of its line
    const y = Math.abs(q.e) < 1.7 ? mix(lo, hi, sm((q.e + 1.5) / 1.7)) : q.y, near = v => Math.max(0, 1 - Math.abs(v)), rough = clamp(.06 + .75 * Math.max(0, Math.sin(q.s / 23 + 1) - .5) + near((q.e + 7) / 9) + near((q.s - 4) / 9) * .8 + st.reduce((m, c) => m + near((q.s - c + 1.5) / 5) * .8, 0), 0, 1);
    const foam = clamp((q.e < .4 && q.e > -9 ? 1 - Math.max(0, -q.e - 1.6) / 7.4 : 0) + near((q.s - 1) / 6) * .7 + st.reduce((m, c) => m + near((q.s - c + 1) / 2.2) * .45, 0) + Math.max(0, rough - .45) * .3, 0, 1);
    for (const v of U) { const w = v * (q.w + .9); p.push(q.x + rx * w, y, Z(q.d + rd * w)); u.push(w, q.s); s.push(q.w + .3, rough, foam); n.push(0, 1, 0); }
    if (k) for (let j = 0; j < U.length - 1; j++) { const o = (k - 1) * U.length + j; I.push(o, o + 1, o + U.length + 1, o, o + U.length + 1, o + U.length); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, M.water); m.receiveShadow = true; out.add(m);
  // spray hanging over the weir
  const w = L[wS], b = new PZ.Build(); for (const [dz, x, y, hw, hh] of [[.4, 0, .35, 4.4, .75], [2.2, -.8, .3, 3.6, .6], [4.6, .9, .25, 4, .5]]) b.quad([w.x + x - hw, lo + y - hh * .4, Z(w.d) + dz], [w.x + x + hw, lo + y - hh * .4, Z(w.d) + dz], [w.x + x + hw, lo + y + hh, Z(w.d) + dz], [w.x + x - hw, lo + y + hh, Z(w.d) + dz], [0, 1, 0]);
  const q = b.mesh(M.mist, false, false); q.renderOrder = 11; out.add(q);
}

/* ---------- what is built: kerb, culvert, rails, benches, lamps, signs, bridges, stepping stones ---------- */
const WHITE = col(0xe9ecee), WOOD = col(0x6b4a33), CONC = col(0xb4b0a7), STEEL = col(0x4d545b), STONE = col(0xaaa69b), DECK = col(0x8d8f8c);
function built(out, r) {
  const low = new Solid(), tall = new Solid(), lens = new PZ.Build(), pool = new PZ.Build(), sign = new PZ.Build(), lights = [], E = WAY.EDGE;
  for (let d = A; d < WAY.G1; d += 10) low.box(E - .06, -.5, .172, Z(d + 5), .07, 5, CONC);
  // the culvert the stream comes out of
  { const z = Z(WAY.PORTAL), x = E + .3; low.box(x, -4.2, .42, z - 4.3, .28, 1.9, CONC); low.box(x, -4.2, .42, z + 4.3, .28, 1.9, CONC); low.box(x, -1.5, .42, z, .28, 2.5, CONC); low.quad([x + .1, -4.2, z + 2.5], [x + .1, -4.2, z - 2.5], [x + .1, -1.4, z - 2.5], [x + .1, -1.4, z + 2.5], [1, 0, 0], [.004, .005, .005]); }
  // low wooden rails: along the pavement's edge, and along the far bank's walk
  const rail = (f, d0, d1, stop) => { const s = MOB ? 3.6 : 2.4; let q = null; for (let d = d0; d <= d1; d += s) { const x = f(d), y = WAY.ground(x, d), z = Z(d); if (stop(d, x)) { q = null; continue; } low.box(x, y - .15, y + .98, z, .055, .055, WOOD); if (q) for (const h of [.88, .5]) low.bar([q[0], q[1] + h, q[2]], [x, y + h, z], .03, .06, WOOD); q = [x, y, z]; } };
  const onBridge = d => WAY.BRIDGES.some(b => Math.abs(b - d) < 2.6);
  rail(() => E + .62, A + 40, WAY.G1 - 44, (d, x) => onBridge(d) || Math.abs(d - WAY.PORTAL) < 6 || WAY.x(d) - x < 5);
  rail(d => WAY.upper(d) - 2, WAY.IN + 74, WAY.CROSS - 24, d => onBridge(d));
  const side = (d, w) => { const [rx, rz] = frame(WAY.x, d); return [WAY.x(d) + rx * w, d - rz * w]; };
  // rails on both sides where the trail crosses the stream
  for (const e of [-1, 1]) { let q = null; for (let d = WAY.CROSS - 11; d <= WAY.CROSS + 11; d += 2.2) { const [x, dd] = side(d, e * (WAY.HALF + .12)), y = WAY.y(d); low.box(x, y - .3, y + .95, Z(dd), .03, .03, WHITE); if (q) for (const [h, t] of [[.95, .035], [.62, .014], [.33, .014]]) low.bar([q[0], q[1] + h, q[2]], [x, y + h, Z(dd)], t, t, WHITE); q = [x, y, Z(dd)]; } }
  for (const e of [-1, 1]) { const [x, d] = side(WAY.CROSS + e * 6.4, 0); low.box(x, -3.6, WAY.y(d) - .2, Z(d), 2.3, .35, CONC); }
  // benches looking over the water, slim lamps with a short arm, signs
  for (let d = WAY.IN + 88, i = 0; d < WAY.CROSS - 30; d += 47, i++) { if (onBridge(d)) d += 8; const [x, dd] = side(d, 3.75), y = WAY.y(d) - .05, [rx, rz] = frame(WAY.x, d), z = Z(dd), B = (a, y0, y1, hw, hd, k) => low.box(x + rx * a, y + y0, y + y1, z + rz * a, hw, hd, k, rx, rz, true);
    for (const o of [-.17, 0, .17]) B(o, .42, .46, .07, .85, WOOD); for (const h of [.6, .78]) B(.3, h, h + .12, .02, .85, WOOD); for (const e of [-1, 1]) low.box(x + rx * .06 - rz * e * .62, y - .1, y + .42, z + rz * .06 + rx * e * .62, .24, .03, STEEL, rx, rz); }
  for (let d = WAY.IN + 34; d < WAY.OUT - 16; d += 34) { if (Math.abs(d - WAY.CROSS) < 12) continue; const [x, dd] = side(d, 3.9), [rx, rz] = frame(WAY.x, d), z = Z(dd), y = WAY.ground(x, dd), h = 4.4;
    lights.push([x - rx * .7, y + h - .3, z - rz * .7]); tall.tube([[x, y - .2, z], [x, y + h, z]], [.055, .038], STEEL, MOB ? 5 : 8); tall.box(x - rx * .55, y + h - .02, y + h + .05, z - rz * .55, .62, .07, STEEL, rx, rz, true); const L = (a, b) => [x - rx * a - rz * b, y + h - .03, z - rz * a + rx * b]; lens.quad(L(1.1, -.05), L(.35, -.05), L(.35, .05), L(1.1, .05), [0, -1, 0]);
    const o = WAY.y(d) + .05, P = (a, b) => [x - rx * a - rz * b, o, z - rz * a + rx * b]; pool.quad(P(6, 4), P(-.8, 4), P(-.8, -4), P(6, -4), [0, 1, 0]); }
  for (const [d, w, row] of [[WAY.IN + 47, 4, 0], [WAY.STONES[0] - 22, 3.9, 1], [WAY.BRIDGES[1] - 26, 3.9, 1], [WAY.CROSS + 18, 3.8, 2]]) { const [x, dd] = side(d, w), y = WAY.ground(x, dd), z = Z(dd); tall.box(x, y - .2, y + 2.25, z - .04, .035, .035, STEEL); tall.box(x, y + 1.82, y + 2.2, z - .02, .7, .018, col(0x1e5a3e)); sign.quad([x - .68, y + 1.84, z + .004], [x + .68, y + 1.84, z + .004], [x + .68, y + 2.18, z + .004], [x - .68, y + 2.18, z + .004], [0, 0, 1], [0, 1 - (row + 1) / 3, 1, 1 - (row + 1) / 3, 1, 1 - row / 3, 0, 1 - row / 3]); }
  // stepping stones, and flat slabs down to them from the trail
  for (const d of WAY.STONES) { const q = WAY.LINE.reduce((b, p) => Math.abs(p.d - d) < Math.abs(b.d - d) ? p : b), n = Math.floor((q.w + .2) / .52); for (let i = -n; i <= n; i += 2) low.box(q.x + i * .52, q.y - .7, q.y + .13 + r() * .05, Z(d + (r() - .5) * .22), .4 + r() * .05, .3 + r() * .05, STONE, 1, (r() - .5) * .3);
    for (let x = q.x + q.w + .6; x < WAY.x(d) - 2.6; x += .95) { const y = WAY.ground(x, d); low.box(x, y - .15, y + .06, Z(d), .36, .3, STONE, 1, (r() - .5) * .3); } }
  // the white foot bridges: a cambered deck hung from two leaning arches
  for (const d of WAY.BRIDGES) {
    const s = WAY.span(d), z = Z(d), n = 24, xs = i => mix(s.x0, s.x1, i / n), W = 1.55;
    for (let i = 0; i < n; i++) { const a = xs(i), b = xs(i + 1), ya = s.y(a), yb = s.y(b), l = Math.hypot(b - a, yb - ya), nn = [-(yb - ya) / l, (b - a) / l, 0], T = .34;
      tall.quad([a, ya, z + W], [b, yb, z + W], [b, yb, z - W], [a, ya, z - W], nn, DECK); tall.quad([a, ya - T, z - W], [b, yb - T, z - W], [b, yb - T, z + W], [a, ya - T, z + W], [-nn[0], -nn[1], 0], WHITE);
      for (const e of [-1, 1]) { const f = z + e * (W + .02); tall.quad([a, ya - T, f], [b, yb - T, f], [b, yb + .07, f], [a, ya + .07, f], [0, 0, e], WHITE);
        tall.box(a, ya, ya + 1.12, z + e * W, .022, .022, WHITE); tall.bar([a, ya + 1.12, z + e * W], [b, yb + 1.12, z + e * W], .035, .03, WHITE); for (const h of MOB ? [.6] : [.3, .57, .84]) tall.bar([a, ya + h, z + e * W], [b, yb + h, z + e * W], .009, .009, WHITE); } }
    const a0 = 2, a1 = n - 2, m = MOB ? 20 : 32, R = 6.2, arch = (t, e) => { const x = mix(xs(a0), xs(a1), t), k = 4 * t * (1 - t); return [x, s.y(x) - .1 + R * k, z + e * mix(W + .22, .95, k)]; };
    for (const e of [-1, 1]) { const p = []; for (let i = 0; i <= m; i++) p.push(arch(i / m, e)); tall.tube(p, .17, WHITE, MOB ? 6 : 9); for (let i = a0 + 1; i < a1; i++) { const t = (i - a0) / (a1 - a0), q = arch(t, e); tall.tube([[xs(i), s.y(xs(i)), z + e * W], q], .034, WHITE, 4); } }
    for (const t of [.3, .42, .5, .58, .7]) tall.tube([arch(t, -1), arch(t, 1)], .07, WHITE, 6);
    tall.box(s.x0 + .5, -2.6, .1, z, .9, 2, CONC); tall.box(s.x1 - .4, s.y(s.x1) - 2.4, s.y(s.x1) - .06, z, 1, 2, CONC);
  }
  out.add(low.mesh(M.solid, false), tall.mesh(M.solid, true), lens.mesh(C.lampHead, false, false), sign.mesh(M.sign)); const p = pool.mesh(C.poolMat, false, false); p.renderOrder = 2; p.userData.lights = lights; out.add(p);
}

/* ---------- stones, grass, trees ---------- */
function stones(out, r) {
  const g0 = new THREE.IcosahedronGeometry(1, 1), P = g0.attributes.position, seen = new Map(), v = new THREE.Vector3(), uv = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = v.toArray().map(q => q.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, .78 + r() * .4); v.multiplyScalar(seen.get(k)); v.y *= .62; P.setXYZ(i, v.x, v.y, v.z); uv.push(v.x * .4 + v.y * .3, v.z * .4 + v.y * .2); }
  g0.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g0.deleteAttribute('normal'); g0.computeVertexNormals();
  const L = WAY.LINE.filter(p => p.d < WAY.CROSS + 20 && p.x < 70), n = MOB ? 170 : 460, S = [[], []];
  const add = (x, y, d, s, k) => S[d < A + 300 ? 0 : 1].push([x, y, d, s, k]);
  for (let i = 0; i < n; i++) { const p = L[Math.floor(r() * L.length)], e = r() < .5 ? -1 : 1, mid = r() < .3, u = mid ? (r() - .5) * 1.4 * p.w : e * (p.w + .5 - r() * 1.2), x = p.x + u, s = (.13 + r() * r() * .42) * (mid ? .9 : 1.1), y = mid || Math.abs(u) < p.w ? p.y - s * .28 : WAY.ground(x, p.d) + s * .12; add(x, y, p.d + (r() - .5), s, .7 + r() * .5); }
  { const w = WAY.LINE.find(p => p.e >= 0); for (let u = -w.w - .3; u < w.w + .5; u += .5) for (const [q, h] of [[-.2, .02], [-.95, -.2]]) add(w.x + u + r() * .2, w.y + h - .1 + r() * .08, w.d + q + (r() - .5) * .35, .3 + r() * .2, .65 + r() * .4); }   // the weir: two rows of stones
  for (const e of [-1, 1]) for (let i = 0; i < 26; i++) { const x = WAY.EDGE + .7 + r() * 6, d = WAY.PORTAL + e * (2.7 + r() * 3.2) + (x - WAY.EDGE) * .35; add(x, WAY.ground(x, d) + .08, d, .28 + r() * .42, .7 + r() * .4); }
  const c = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), eu = new THREE.Euler();
  for (const l of S) { const m = new THREE.InstancedMesh(g0, M.rock, l.length); l.forEach(([x, y, d, s, k], i) => { m.setMatrixAt(i, m4.compose(v.set(x, y, Z(d)), q.setFromEuler(eu.set((r() - .5) * .5, r() * 6.28, (r() - .5) * .5)), sc.set(s * (.8 + r() * .6), s * (.7 + r() * .5), s))); m.setColorAt(i, c.setRGB(k * 1.5, k * 1.45, k * 1.35)); }); m.receiveShadow = true; m.computeBoundingSphere(); m.userData.from = Math.min(...l.map(q => q[2])); SMALL.push(m); out.add(m); }
}
function plants(out, r) {
  const N = 5, L = WAY.G1 - A, bare = (x, d) => { const w = Math.abs(x - WAY.x(d)); return w < 2.75 || Math.abs(x - WAY.upper(d)) < 1.7 || WAY.STONES.some(s => Math.abs(d - s) < .9 && x < WAY.x(d)); };
  const patch = (x, d) => Math.sin(x * .31 + d * .17) * Math.sin(d * .093 - x * .12 + 2);   // where the grass grows thick
  for (let q = 0; q < N; q++) {
    const F = CITY.flora(), d0 = A + L * q / N, len = L / N, tone = (v, dry = 0) => { const t = r(); return [v * mix(.36, .66, dry + t * .1), v * mix(.88, .94, dry), v * mix(.24, .44, dry + r() * .1)]; };   // going to seed, not straw
    const put = (x, d, w, h, cell, v, dry, dy = 0) => { if (x > WAY.EDGE + .5 && !bare(x, d)) F.tuft(x, WAY.ground(x, d) - .03 + dy, Z(d), w, h, cell, tone(v, dry), r() * 3.14, (r() - .5) * .22); };
    // the banks: long grass, thick in some places and thin in others
    for (let i = 0, n = len * (MOB ? 20 : 52); i < n; i++) { const d = d0 + r() * len, X = WAY.x(d), t = r(), x = t < .42 ? mix(WAY.EDGE + .5, X - 2.8, r()) : t < .74 ? X + 2.8 + Math.pow(r(), 1.5) * 20 : t < .86 ? X - 2.8 - r() * r() * 5 : X + 20 + r() * 26, a = WAY.water(x, d).a, k = patch(x, d); if (a < .1 || r() > .05 + sm((k - .02) / .3) * .95) continue; const h = (.2 + r() * .22 + .4 * sm((k - .15) / .6)) * (Math.abs(x - X) < 4 ? .75 : 1); put(x, d, .55 + r() * .5, h, Math.floor(r() * 4), .78 + r() * .34, r() < .1 ? .8 : .08); }
    // reeds along the water: tall on the far side, lower toward the trail so that the water shows
    for (const p of WAY.LINE) { if (p.d < d0 || p.d >= d0 + len || p.x > 110 || p.s < 6) continue;
      for (const e of [-1, 1]) { const k = .5 + .5 * Math.sin(p.s / 8.3 + e * 1.7) * Math.sin(p.s / 21 + e), n = (MOB ? 3 : 6) * (e < 0 ? .55 + k * 1.2 : .12 + k * k * 1.8); for (let i = 0; i < n; i++) { if (i + r() > n) break; const x = p.x + e * (p.w - .1 + r() * (e < 0 ? 1.3 : 2.2)), d = p.d + (r() - .5) * 1.6, h = (e < 0 ? 1 + r() * r() * 1.2 : .7 + r() * .75) * (.7 + .5 * k); if (WAY.water(x, d).a > -.2) put(x, d, .7 + r() * .5, h, r() < .12 ? 6 : Math.floor(r() * 4), (e < 0 ? .28 : .4) + r() * .24, r() < .2 ? .3 : 0); } } }
    // flowers in drifts, stands of silver grass on the shoulder
    for (let p = 0; p < 7; p++) { const d = d0 + r() * len, X = WAY.x(d), e = r(), x = e < .45 ? X + 3.2 + r() * 6 : e < .7 ? X - 3.2 - r() * 3 : WAY.EDGE + 2 + r() * 5, cell = r() < .6 ? 4 : 5; for (let i = 0, n = 14 + r() * 16; i < n; i++) { const a = x + (r() + r() - 1) * 2.4, b = d + (r() + r() - 1) * 5; if (WAY.water(a, b).a > .8) put(a, b, .24 + r() * .1, .15 + r() * .13, cell, 1, 1); } }
    // stands of silver grass, taller than a child, up the slope beyond the trail
    for (let p = 0; p < (MOB ? 5 : 8); p++) { const d = d0 + r() * len, X = WAY.x(d), x = X + 5.5 + r() * 9, L = 5 + r() * 9; for (let i = 0, n = L * (MOB ? 3 : 6); i < n; i++) { const b = d + (r() - .5) * L * 2, a = x + (r() + r() - 1) * 1.8 + WAY.x(b) - X; if (Math.abs(a - WAY.x(b)) < 4.2) continue; put(a, b, .7 + r() * .6, 1.05 + r() * .85, r() < .4 ? 6 : Math.floor(r() * 4), .62 + r() * .3, r() < .3 ? .42 : .14); } }
    for (let p = 0; p < 4; p++) { const d = d0 + r() * len, x = WAY.rim(d) - 3 + r() * 5; for (let i = 0; i < 8; i++) put(x + (r() - .5) * 2.4, d + (r() - .5) * 3, .7 + r() * .5, .8 + r() * .6, r() < .5 ? 6 : Math.floor(r() * 4), .74, .5); }   // still green in summer: bleached ones read as straw dolls from afar
    const g = F.done(); if (g) for (const c of [...g.children]) out.add(c);
  }
}
// a willow: a short leaning stem, boughs that rise and arch over, and from them long curtains of leaves hanging to near the ground
export function willowGeo(r) {
  const wood = new Solid(), P = [], N = [], U = [], K = [], I = [], bark = [.15, .115, .085], D = SCAN.data, cards = D ? D.cards.near : null; wood.tube([[0, -.4, 0], [.12, 1.1, .05], [.3, 2.3, .02], [.38, 3.1, -.1]], [.34, .27, .24, .2], bark, 8);
  const NB = 13; for (let b = 0; b < NB; b++) {
    const a = b * 2.39996 + r() * .5, reach = 1.6 + r() * 2.5, hi = 5.4 + r() * 2, bx = Math.cos(a), bz = Math.sin(a), pts = [], n = MOB ? 4 : 6; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([.38 + bx * reach * Math.pow(t, 1.15), 2.8 + (hi - 2.8) * Math.sin(t * 2.05) / .99, -.1 + bz * reach * Math.pow(t, 1.15)]); } wood.tube(pts, pts.map((_, i) => .11 * (1 - i / (n + 1)) + .012), bark, MOB ? 3 : 4);
    const S = MOB ? 11 : 19; for (let s = 0; s < S; s++) {
      const t = .16 + .84 * (s + r()) / S, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, q = pts[i], e = pts[i + 1], x0 = mix(q[0], e[0], f) + (r() - .5) * 1.1, y0 = mix(q[1], e[1], f) + .25, z0 = mix(q[2], e[2], f) + (r() - .5) * .9, drop = Math.min(y0 - .7, 1.2 + r() * r() * 3 + t * 1.5), m = Math.max(2, Math.round(drop / .95)), out = .2 + r() * .35, face = r() * 3.14, w = .17 + r() * .13;
      const at = h => [x0 + bx * out * h * (1.4 - h * .6), y0 - drop * h, z0 + bz * out * h * (1.4 - h * .6)];
      for (let j = 0; j < m; j++) { const A0 = at(j / m), B0 = at((j + 1.18) / m), c = Math.cos(face + j * .4), sn = Math.sin(face + j * .4), o = P.length / 3, k = cards ? cards[Math.floor(r() * cards.length)].k : 0, u0 = (k % 16) / 16, v1 = 1 - Math.floor(k / 16) / 16, du = 1 / 16;
        for (const [q2, sd, uu, vv] of [[A0, -1, 0, 1], [A0, 1, 1, 1], [B0, -1, 0, 0], [B0, 1, 1, 0]]) { P.push(q2[0] + c * sd * w, q2[1], q2[2] + sn * sd * w); const nx = q2[0] - .38, ny = (q2[1] - 3) * .5 + .9, nz = q2[2] + .1, l = Math.hypot(nx, ny, nz); N.push(nx / l, ny / l, nz / l); const sh = mix(.5, 1, clamp(Math.hypot(nx, nz) / 3.2, 0, 1)) * mix(.72, 1, clamp(q2[1] / 5, 0, 1)); K.push(sh, sh, sh); U.push(u0 + (uu ? .97 : .03) * du, v1 - (vv ? .03 : .97) * du); }
        I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const w = wood.mesh(null).geometry; return { leaf: g, wood: w };
}
function inst(out, geo, mat, list, cast) {   // list: [x, d, scale, scale up, turn, sink]
  const m = new THREE.InstancedMesh(geo, mat, list.length), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach(([x, d, k, ky, ry, sink], i) => m.setMatrixAt(i, m4.compose(p.set(x, WAY.ground(x, d) - sink, Z(d)), q.setFromAxisAngle(up, ry), s.set(k, ky, k)))); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); if (mat.userData.depth) m.customDepthMaterial = mat.userData.depth; out.add(m); return m;
}
const D = WAY.D0;
function bushes(out, r) {
  const w = [], y = [], g = [], T = willowGeo(r);
  for (const [d, e, o] of [[D + 146, -1, 3.2], [D + 178, -1, 2.6], [D + 232, -1, 3], [D + 262, 1, 1.4], [D + 304, -1, 2.4], [D + 330, -1, 2.8], [D + 388, -1, 3.4], [D + 402, -1, 4.6], [D + 452, -1, 3], [D + 494, 1, 2.6]]) { const p = WAY.LINE.reduce((b, q) => Math.abs(q.d - d) < Math.abs(b.d - d) ? q : b), k = .95 + r() * .4; w.push([e < 0 ? p.x - p.w - o : Math.max(p.x + p.w - .2, Math.min(p.x + p.w + o, WAY.x(d) - 5.2)), d, k, k * (.95 + r() * .15), r() * 6.28, .1]); }
  inst(out, T.leaf, M.willow, w, true); inst(out, T.wood, M.solid, w, true);
  const heap = (l, d0, d1, f, step, s) => { for (let d = d0; d < d1; d += step * (.7 + r() * .6)) { const x = f(d) + (r() - .5) * 1.4; const k = s * (.75 + r() * .5); if (WAY.BRIDGES.some(b => Math.abs(b - d) < 3.2) || Math.abs(x - WAY.x(d)) < 3.4 + k * 2.6 || MOB && l === g && r() < .45) continue; l.push([x, d, k, k * (.62 + r() * .25), r() * 6.28, -k * 1.15]); } };
  heap(y, D + 166, D + 196, () => WAY.EDGE + 2.6, 1.7, .5); heap(y, D + 206, D + 238, () => WAY.EDGE + 2.8, 1.7, .52); heap(y, D + 392, D + 420, d => WAY.rim(d) + .4, 1.6, .56); heap(y, D + 428, D + 462, d => WAY.rim(d) + .2, 1.6, .56); heap(y, D + 100, D + 118, d => WAY.rim(d) + 1, 1.8, .5);
  heap(g, D + 60, D + 150, d => WAY.rim(d) + 1, 6, .5); heap(g, D + 200, D + 390, d => WAY.rim(d) + 2.6, 7, .5); heap(g, D + 250, D + 500, () => WAY.EDGE + 2.4, 8, .42); heap(g, D + 470, D + 600, d => WAY.rim(d) + 2, 6, .5); heap(g, D + 230, D + 480, d => WAY.x(d) + 9 + r() * 4, 21, .3); heap(g, D + 70, D + 104, () => WAY.EDGE + 3, 5, .4);
  heap(g, D + 90, D + 500, d => WAY.x(d) + 13 + r() * 7, 13, .34); heap(g, D + 130, D + 500, d => { const p = WAY.LINE.find(q => q.d >= d); return p.x - p.w - 1.7; }, 9, .3);
  for (const o of y) { o[3] = o[2] * .3; o[5] = -o[2] * .32; } inst(out, CITY.crown(3), M.forsythia, y, false);   // golden coreopsis: low drifts, not bushes
  inst(out, CITY.crown(4), C.hedge, g, !MOB);
}
// the trees along the banks' tops, handed out for the street's own drawing of trees (city.js drawBatched), a stretch at a time
function treesAt(d0, d1) {
  const r = TX.rng(8400 + d0), o = [], put = (x, d, s, type, lm) => { if (d < d0 || d >= d1) return; const t = CITY.tree(x, s, type, true, false); if (lm != null) t.userData.tree.lm = lm; t.position.y = WAY.ground(x, d) - .12; o.push([t, -(d - d0)]); };
  const P = C.leaves.indexOf(M.blossom);
  for (let d = D + 232; d < D + 340; d += 9.5) put(WAY.rim(d) + 1.4 + r() * 1.2, d + r() * 2, 1 + r() * .2, d % 3 < 1.5 ? 0 : 1, P);           // the row in blossom, along the walk
  for (const [d, x] of [[402, 0], [409, 3.5], [434, 1], [443, 4], [451, .5]]) put(WAY.rim(D + d) + 2 + x, D + d, 1.05 + r() * .2, 0, P);   // and about the second bridge
  for (const [d, x] of [[128, 3.2], [137, 6], [470, 2.6]]) put(WAY.EDGE + x, D + d, .95, 1, P);
  for (const [d, x] of [[64, 6], [71, 12], [80, 4], [150, 7], [158, 13], [186, 6], [192, 12], [356, 6], [364, 11], [371, 5], [378, 14], [478, 7], [486, 12], [497, 6], [560, 9], [571, 4], [580, 12], [592, 6], [602, 14]]) put(WAY.rim(D + d) + x + r() * 2, D + d, 1.1 + r() * .3, Math.floor(r() * 3));
  for (const [d, x] of [[268, 2.8], [277, 4.2], [318, 3], [505, 3.4], [514, 5]]) put(WAY.EDGE + x, D + d, 1 + r() * .2, Math.floor(r() * 3));
  return o;
}

/* ---------- the skyline: glass offices beyond the far bank, white flats beyond the road ---------- */
function skyline(out) {
  const L = [['o', 122, 156, 36, 54, 42], ['o', 196, 146, 32, 48, 54], ['o', 262, 162, 46, 42, 34], ['o', 326, 148, 34, 56, 48], ['o', 500, 154, 38, 48, 46], ['o', 650, 146, 40, 54, 40],
    ['a', 214, -104, 15, 46, 62], ['a', 282, -122, 15, 48, 70], ['a', 352, -108, 15, 46, 58], ['a', 436, -100, 15, 46, 66]], S = new Map(), g = new THREE.Group();
  L.forEach(([t, d, x, w, l, h], i) => { const rot = t === 'a' ? (i % 2 ? .5 : -.35) : i % 2 ? .12 : -.08, b = STREET.make({ i: [921, 991, 924, 1049, 933, 1092, 955, 983, 1010, 1011][i], d: D + d, x, rot, h, t, side: x > 0 ? 1 : -1, half: l / 2, near: 90, b: [D + d, x, rot, h, t, w, l] }, false); b.position.set(x, 0, Z(D + d)); b.rotation.y = rot; g.add(b); });
  g.updateMatrixWorld(true); g.traverse(m => { if (!m.isMesh) return; const k = m.material; if (!S.has(k)) S.set(k, []); m.geometry.applyMatrix4(m.matrixWorld); S.get(k).push(m.geometry); });
  // the glass of the valley's offices is blue: the sky lies on it, not the square
  const blue = m => { if (!/^pzglass/.test(m.customProgramCacheKey())) return m; const c = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey(); c.onBeforeCompile = (sh, q) => { was(sh, q); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '\toutgoingLight = mix( outgoingLight, dot( outgoingLight, vec3( .3, .6, .1 ) ) * vec3( .5, .86, 1.24 ), .8 * uDay );\n#include <opaque_fragment>'); }; c.customProgramCacheKey = () => key + 'blue'; return c; };
  for (const [mat, l] of S) { const m = new THREE.Mesh(mergeGeometries(l), blue(mat)); m.receiveShadow = false; out.add(m); for (const q of l) q.dispose(); }
}

/* ---------- life: ducks and herons on the water, people on the bridges and the upper walk ---------- */
export function birdGeo(heron) {
  const s = new Solid(), W = [], ball = (x, y, z, rx, ry, rz, k, a = 8, b = 6) => { const g = new THREE.SphereGeometry(1, a, b), o = s.p.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { s.p.push(x + P.getX(i) * rx, y + P.getY(i) * ry, z + P.getZ(i) * rz); const n = new THREE.Vector3(N.getX(i) / rx, N.getY(i) / ry, N.getZ(i) / rz).normalize(); s.n.push(n.x, n.y, n.z); s.c.push(...k); } for (const i of g.index.array) s.i.push(i + o); };
  const wing = (span, y, z, ch, k, tip) => { while (W.length < s.p.length / 3) W.push(0); for (const e of [-1, 1]) { const pt = [0, .5, 1], o = s.p.length / 3; for (const t of pt) for (const f of [0, 1]) { s.p.push(e * (.06 + span * t), y + .02, z + (f ? ch * (1 - t * .45) : -ch * .25 + t * ch * .35)); s.n.push(0, 1, 0); s.c.push(...(t === 1 ? tip : k)); W.push(span * t * t + .002); } for (let i = 0; i < 2; i++) s.i.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2, o + i * 2 + 3, o + i * 2 + 2); } };
  if (heron) {   // white, on long dark legs; it looks toward -z
    const w = col(0xf1f1ee), dk = col(0x2c2c2a), ye = col(0xd9a531); ball(0, .62, .04, .105, .115, .25, w); s.tube([[0, .66, -.16], [0, .8, -.25], [0, .92, -.2], [0, 1.02, -.24]], [.05, .034, .028, .03], w, 6); ball(0, 1.04, -.27, .036, .036, .06, w, 6, 5); s.tube([[0, 1.035, -.32], [0, 1.02, -.46]], [.014, .003], ye, 5); s.tube([[.04, .55, .05], [.04, 0, .04]], .011, dk, 4); s.tube([[-.04, .55, .05], [-.04, 0, .04]], .011, dk, 4); ball(0, .6, .3, .05, .03, .1, w, 6, 4); wing(.62, .67, -.06, .34, w, w);
  } else {   // a brown duck with a green head
    const b = col(0x8a7a66), lt = col(0xb3a894), hd = col(0x2d5a3c), ye = col(0xc9a02e), dk = col(0x3b352e); ball(0, .07, 0, .1, .085, .2, b); ball(0, .05, -.1, .085, .07, .1, col(0x6b4a35)); ball(0, .11, .2, .04, .03, .08, lt, 6, 4); s.tube([[0, .1, -.15], [0, .2, -.2]], [.042, .034], hd, 6); ball(0, .225, -.215, .04, .042, .055, hd, 7, 5); s.box(0, .2, .222, -.29, .018, .035, ye); wing(.36, .11, -.06, .17, b, dk);
  }
  while (W.length < s.p.length / 3) W.push(0); const g = s.mesh(null).geometry; g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1)); return g;
}
function life(out, r) {
  const at = d => WAY.LINE.reduce((b, q) => Math.abs(q.d - d) < Math.abs(b.d - d) ? q : b), H = [], K = [], F = [];
  for (const [d, n] of [[D + 168, 4], [D + 250, 3], [D + 318, 5], [D + 412, 4], [D + 462, 3]]) for (let i = 0; i < n; i++) { const q = at(d + i * 1.5 + r()); K.push({ x: q.x + (r() - .5) * q.w, y: q.y - .02, d: q.d, yaw: r() * 6.28, ph: r() * 6.28, r: .5 + r() * .8 }); }
  for (const [d, e] of [[D + 152, .2], [D + 226, -.7], [D + 296, .75], [D + 352, -.4], [D + 432, .6], [D + 508, .3]]) { const q = at(d); H.push({ x: q.x + e * q.w, y: q.y - .1, d: q.d, yaw: r() * 6.28, ph: r() * 6.28, r: 0 }); }
  const fly = [[birdGeo(false), K, MOB ? 1.15 : 1.05], [birdGeo(true), H, 1.05]].map(([g, l, s]) => { const m = new THREE.InstancedMesh(g, M.bird, l.length), f = new THREE.InstancedBufferAttribute(new Float32Array(l.length * 2), 2); g.setAttribute('aF', f); m.frustumCulled = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(26, 0, Z(D + 330)), 260); out.add(m); return { m, f, l, s }; });
  // people: across the bridges and back, and along the walk on the far bank
  const who = ACT.person ? [] : null, B = WAY.BRIDGES, add = (g, o) => { g.traverse(c => { if (c.isMesh) c.castShadow = false; }); out.add(g); F.push({ g, ...o }); };
  try {
    for (const [i, [b, t, dir, k]] of [[B[0], .3, 1, 'park'], [B[0], .62, -1, 'any'], [B[1], .45, 1, 'park'], [B[1], .8, -1, 'any'], [B[0], .66, -1, 'casual'], [B[1], .5, 1, 'casual']].slice(0, MOB ? 4 : 6).entries()) add(ACT.person(k, 'walk'), { b, t, dir, v: 1.25 + r() * .3, w: (i % 2 ? .6 : -.6) });
    for (const [d, dir, k] of [[D + 150, 1, 'park'], [D + 262, -1, 'park'], [D + 266, -1, 'casual'], [D + 350, 1, 'park'], [D + 455, -1, 'any']].slice(0, MOB ? 3 : 5)) add(ACT.person(k, 'walk'), { d, dir, v: 1.2 + r() * .3, w: .55 });
    if (CITY.PROPS?.pubbike) for (const [d, dir] of [[D + 210, -1], [D + 400, 1]].slice(0, MOB ? 1 : 2)) add(ACT.cyclist('casual', CITY.PROPS.pubbike), { d, dir, v: 4.4, w: -.55, bike: 1 });
  } catch (e) { console.warn('stream folk', e); }
  LIFE = { fly, F };
}
function settle() { if (LIFE) for (const { l } of LIFE.fly) for (const b of l) b.go = 0; }   // a new lap: every bird is back on the water
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
// each frame. d: where the rider is, t: seconds, dt: since the last frame, sun: the sun's light
const SMALL = [];   // the stones: 40 000 triangles. A phone leaves them out until they are near enough to be more than a dot
export function tick(d, t, dt, sun, riding) {
  sunOn(sun);   // (the rooms by the water wear it too)
  const on = !!(ROOT && ROOT.parent && ROOT.parent.isScene); CUT.value.set(on ? ROOT.position.z - (WAY.G1 - A) : 1, on ? ROOT.position.z : 0); if (!on) return;
  const me = A + ROOT.position.z;   // the place on the way that lies at z = 0
  if (MOB) for (const m of SMALL) m.visible = m.userData.from - me < 125;
  if (!LIFE || me < A - 260 || me > WAY.G1 + 40) return;
  for (const { m, f, l, s } of LIFE.fly) {
    l.forEach((b, i) => {
      const a = b.d - me; if (!b.go && riding && a < 13 && a > -3 && Math.abs(b.x - WAY.x(me)) < 26) { b.go = 1e-3; b.wait = (b.ph % 1) * .5; b.off = b.at || [0, 0, b.yaw]; b.h = Math.atan2(b.x < WAY.x(me) ? -1 : 1, 1.6) + (b.ph - 3) * .08; }
      let x = b.x, y = b.y, z = Z(b.d), yaw = b.yaw, fl = 0, k = s;
      if (b.go) { b.go += dt; const q = Math.max(0, b.go - b.wait), v = 6.5 * Math.min(1, q / .8); fl = Math.min(1, q * 5); x += Math.sin(b.h) * v * q * .8 + b.off[0]; z += b.off[1] - Math.cos(b.h) * v * q * .8 - setOff(q, .25) * 7; y += Math.min(16, q * q * .9 + setOff(q, .15) * 1.1); yaw = b.off[2] + wrap(-b.h - b.off[2]) * smooth(Math.min(1, q / .45)); if (q > 9) k = 0; }   // from where it was on its round, turning as it goes up
      else if (b.r) { const w = t * .16 + b.ph; x += Math.cos(w) * b.r; z += Math.sin(w) * b.r * 1.6; yaw = -w + Math.PI + .3 * Math.sin(t * .5 + b.ph); y += Math.sin(t * 2.2 + b.ph) * .008; const h = b.at || (b.at = [0, 0, 0]); h[0] = Math.cos(w) * b.r; h[1] = Math.sin(w) * b.r * 1.6; h[2] = yaw; }
      m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(fl * .2, yaw, 0)), _s.setScalar(k))); f.setXY(i, fl, b.ph);
    });
    m.instanceMatrix.needsUpdate = f.needsUpdate = true;
  }
  for (const o of LIFE.F) {
    const G = o.g;
    if (o.b) { const S = WAY.span(o.b), L = S.x1 - S.x0; o.t += o.dir * o.v * (o.on ?? 1) * dt / L; if (o.t > .96) o.dir = -1; if (o.t < .05) o.dir = 1; const x = S.x0 + L * o.t; G.position.set(x, S.y(x), Z(o.b) + o.w); G.rotation.y = o.dir > 0 ? Math.PI / 2 : -Math.PI / 2; G.visible = Math.abs(o.b - me - 40) < 130; }
    else { o.d += o.dir * o.v * (o.on ?? 1) * dt; if (o.d > D + 480) o.dir = -1; if (o.d < D + 110) o.dir = 1; const [rx, rz] = frame(WAY.upper, o.d), x = WAY.upper(o.d) + rx * o.w * o.dir; G.position.set(x, WAY.ground(x, o.d) + .07, Z(o.d) + rz * o.w * o.dir); G.rotation.y = (o.bike ? 0 : Math.PI) * (o.dir > 0 ? 1 : 0) + (o.bike && o.dir < 0 ? Math.PI : 0) - Math.atan2(rz, rx); G.visible = Math.abs(o.d - me - 45) < 95; }
    { const y = o.yw || (o.yw = { x: G.rotation.y, v: 0 }), to = G.rotation.y; G.rotation.y = glide(y, y.x + wrap(to - y.x), 6, dt, 4); o.on = Math.max(0, Math.cos(to - y.x)); }   // round on the spot at the end of their way, not from one picture to the next
    if (G.visible) { G.userData.gait?.(o.v * Math.max(.35, o.on), dt); G.userData.pedal?.(dt * o.v / 6.2); }
  }
}

/* ---------- into the street ---------- */
function build() {
  M = materials(); if (!C.leaves.includes(M.blossom)) C.leaves.push(M.blossom);
  { const c = M.blossom.color; CITY.night.petals.push([M.blossom, c.clone(), c.clone().multiply(new THREE.Color(.34, .5, .22))]); }   // pink under a night's blue light turned a neon violet
  const g = new THREE.Group(), r = TX.rng(4218), run = f => f(g, r); g.userData.reuse = 1; g.userData.baked = 1; g.userData.span = WAY.G1 - A;
  for (const f of [groundMeshes, trails, waterMesh, built, stones, plants, bushes, skyline, life]) run(f);
  return g;
}
export const materialsOf = () => { warm(); return M; };   // lent to the 탄천 valley (riverside.js)
export const sunOn = sun => { WU.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity); };
export const warm = () => ROOT || (ROOT = build());   // made at load, once the trees' pictures are there
export function pieces() {
  const P = [{ d: A, make: () => { warm(); settle(); return { g: ROOT, d0: A }; } }];
  for (let d = A; d < WAY.G1; d += 116) P.push({ d, make: () => { warm(); const g = new THREE.Group(); g.userData.baked = 1; return { g, d0: d, extra: treesAt(d, d + 116) }; } });
  return P;
}
