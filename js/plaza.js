/* The way the ride starts on: the square at 판교역 exit 1 with its towers and ring walkway, the two streets across it, the bridge over
   the 운중천, the boardwalk over the 봇들저류지 and the offices behind it. Outlines and heights come from OpenStreetMap (js/station.js);
   the fronts are our own: real mullions and slab edges in front of a photo-like front (assets/tex/front_day, front_night: eight windows
   by four floors, the same rooms by day and by night) under glass whose reflection is a picture of this very square. No name or sign of any real company appears.
   Places here are in s, metres past exit 1 along the way (js/course.js: S(s) is the course distance), x to the right of the way. */
import * as THREE from 'three';
import * as CO from './course.js';
import * as CITY from './city.js';
import * as ACT from './actors.js';
import { TOWERS, POND } from './station.js';

const { C, mesh, labelMesh } = CITY, Y = CO.SLAB, WATER = .3, LAWN = .5;
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
let M = null, MOB = false;

/* ---------- a mesh put together from flat pieces ---------- */
export class Build {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  quad(a, b, c, d, n, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {   // a b c d counter-clockwise seen from the side n points to
    const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); this.n.push(...n, ...n, ...n, ...n); this.t.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // a box standing at (x, y0..y1, z), hw to each side along its own x and hd along its z, turned by the unit vector (ux, uz) of its x
  box(x, y0, y1, z, hw, hd, ux = 1, uz = 0, bottom = false) {
    const P = (a, y, b) => [x + ux * a * hw - uz * b * hd, y, z + uz * a * hw + ux * b * hd], v = y1 - y0;
    this.quad(P(-1, y0, 1), P(1, y0, 1), P(1, y1, 1), P(-1, y1, 1), [-uz, 0, ux], [0, 0, hw * 2, 0, hw * 2, v, 0, v]);
    this.quad(P(1, y0, -1), P(-1, y0, -1), P(-1, y1, -1), P(1, y1, -1), [uz, 0, -ux], [0, 0, hw * 2, 0, hw * 2, v, 0, v]);
    this.quad(P(1, y0, 1), P(1, y0, -1), P(1, y1, -1), P(1, y1, 1), [ux, 0, uz], [0, 0, hd * 2, 0, hd * 2, v, 0, v]);
    this.quad(P(-1, y0, -1), P(-1, y0, 1), P(-1, y1, 1), P(-1, y1, -1), [-ux, 0, -uz], [0, 0, hd * 2, 0, hd * 2, v, 0, v]);
    this.quad(P(-1, y1, 1), P(1, y1, 1), P(1, y1, -1), P(-1, y1, -1), [0, 1, 0], [0, 0, hw * 2, 0, hw * 2, hd * 2, 0, hd * 2]);
    if (bottom) this.quad(P(-1, y0, -1), P(1, y0, -1), P(1, y0, 1), P(-1, y0, 1), [0, -1, 0]);
  }
  rect(x0, x1, z0, z1, y, tile = 1) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0 / tile, -z1 / tile, x1 / tile, -z1 / tile, x1 / tile, -z0 / tile, x0 / tile, -z0 / tile]); }
  add(geo) { const k = this.p.length / 3, a = geo.attributes; for (const v of a.position.array) this.p.push(v); for (const v of a.normal.array) this.n.push(v); for (const v of a.uv.array) this.t.push(v); for (const v of geo.index.array) this.i.push(v + k); geo.dispose(); }
  mesh(mat, cast = false, recv = true) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = recv; return m;
  }
}
// a group that goes into the street as it is: already few meshes, its geometry its own
const group = span => { const g = new THREE.Group(); g.userData.own = 1; g.userData.baked = 1; g.userData.span = span; return g; };

/* ---------- glass ---------- */
const PANE = 2.1;   // one window of the picture: half as wide as a floor is high
// uv: metres along the wall, metres up it. Behind each window a room is traced (ceiling lights, back wall, blinds); on it lies the
// reflection of the square (a picture taken once, see capture), each pane set a hair differently, as glazing really is
const U = { tDay: { value: null }, tNight: { value: null }, tRefl: { value: null }, uOn: { value: 0 }, uDay: { value: 1 }, uNight: { value: 0 }, uHaze: { value: new THREE.Color(.7, .76, .84) }, uZen: { value: new THREE.Color(.2, .36, .7) }, uSun: { value: new THREE.Vector3(0, 1, 0) } };
export { U as uniforms };
function glass({ pane = PANE, room = 3, floor = 4.2, base = 6.5, tint = [.72, .84, .88], refl = [.9, .97, 1], f0 = .34, span = [.055, .07, .085], line = [.2, .21, .22], metal = [1.3, 1.28, 1.24] }) {
  const f = v => (+v).toFixed(4), v3 = a => `vec3( ${a.map(f).join(', ')} )`;
  const m = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: .1, metalness: 0, envMapIntensity: 0, emissive: 0xffffff });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vWN; varying vec2 vMU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvMU = uv; vWP = ( modelMatrix * vec4( position, 1. ) ).xyz; vWN = mat3( modelMatrix ) * normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP, vWN; varying vec2 vMU; uniform samplerCube tRefl; uniform sampler2D tDay, tNight; uniform float uOn, uDay, uNight; uniform vec3 uHaze, uZen;
float hs( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) + .07 ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }`)
      // the picture's own metal (posts, heads, the bar across each window) takes the sun and the shadows like any metal; the glass between it does not
      .replace('#include <map_fragment>', `vec2 fuv = vec2( - vMU.x / ${f(pane * 8)}, ( vMU.y - ${f(base)} ) / ${f(floor * 4)} ), fc = fract( fuv * vec2( 8., 4. ) ), fw2 = fwidth( fuv ) * vec2( 8., 4. );
	float up = step( ${f(base)}, vMU.y ), bar = max( smoothstep( .055 + fw2.x, .05, min( fc.x, 1. - fc.x ) ), max( smoothstep( .905 - fw2.y, .91, fc.y ), smoothstep( .018 + fw2.y, .014, abs( fc.y - .205 ) ) ) ) * up;
	vec3 pD = texture2D( tDay, fuv ).rgb, pN = texture2D( tNight, fuv ).rgb;
	diffuseColor.rgb = mix( diffuseColor.rgb, pD * ${v3(metal)}, bar );`)
      .replace('#include <emissivemap_fragment>', `{
	vec3 N = normalize( vWN ), V = normalize( vWP - cameraPosition ), T = normalize( cross( N, vec3( 0., 1., 0. ) ) );   // the way u runs
	float lob = step( vMU.y, ${f(base)} );
	vec2 size = mix( vec2( ${f(room)}, ${f(floor)} ), vec2( 9., ${f(base)} ), lob ), q = vec2( vMU.x, vMU.y - ( 1. - lob ) * ${f(base)} ) / size, id = floor( q ) + lob * 71., p = fract( q ) * size;
	float deep = mix( 7., 13., lob ), r1 = hs( id ), r2 = hs( id + 17.3 ), on = step( .3, hs( vec2( floor( id.x / 3. ), id.y ) + 5.1 ) );
	vec3 rd = vec3( dot( V, T ), V.y, max( - dot( V, N ), .03 ) );
	vec3 tt = vec3( ( rd.x > 0. ? size.x - p.x : - p.x ) / ( abs( rd.x ) < 1e-3 ? 1e-3 * ( rd.x < 0. ? - 1. : 1. ) : rd.x ), ( rd.y > 0. ? size.y - p.y : - p.y ) / ( abs( rd.y ) < 1e-3 ? 1e-3 * ( rd.y < 0. ? - 1. : 1. ) : rd.y ), deep / rd.z );
	float t = min( tt.x, min( tt.y, tt.z ) ); vec3 h = vec3( p, 0. ) + rd * t, wall = mix( vec3( .5, .47, .43 ), vec3( .3, .34, .4 ), step( .55, r2 ) );
	vec3 c = wall; float lamp = 0.;
	if ( t == tt.y ) { if ( rd.y > 0. ) { c = vec3( .72 ); lamp = step( .32, abs( fract( h.z / 2.4 ) - .5 ) ) * step( abs( fract( h.x / 1.5 ) - .5 ), .36 ); } else c = mix( vec3( .16, .15, .15 ), vec3( .42, .39, .35 ), lob ); }
	else if ( h.y < 1.15 && lob < .5 ) c *= .35 + .3 * hs( floor( vec2( h.x * 2.2, h.z * 1.6 ) ) + id );
	float dayIn = uDay * ( .4 * exp( - h.z * .34 ) + .03 ), art = mix( .28, .95, uNight ) * on * ( .35 + .65 * exp( - h.z * .06 ) );
	c = c * ( dayIn * vec3( .92, .97, 1.05 ) + art * mix( vec3( 1., .93, .82 ), vec3( 1., .86, .66 ), lob ) ) + lamp * on * mix( .85, 1.8, uNight ) * vec3( 1., .95, .86 );
	float drop = r1 < .42 ? 0. : r1 < .7 ? .22 : r1 < .9 ? .5 : .96, bl = step( size.y * ( 1. - drop ), p.y ) * ( 1. - lob );   // a blind, some way down
	c = mix( c, vec3( .62, .61, .58 ) * ( uDay * .34 + on * uNight * .45 ) * ( .86 + .14 * step( .5, fract( p.y * 7. ) ) ), bl );
	vec2 w = fwidth( q ); float far = smoothstep( .3, .9, max( w.x, w.y ) );
	c = mix( c, vec3( .3, .31, .32 ) * ( uDay * .3 + uNight * .5 ), far );
	float sp = ( 1. - lob ) * max( 1. - smoothstep( .78, .8 + w.y * ${f(floor)}, p.y ), smoothstep( ${f(floor - .32)}, ${f(floor - .3)}, p.y ) );   // the floor slabs behind their own dark glass
	c = mix( c, ${v3(span)} * ( .25 + uDay ), sp );
	float pu = vMU.x / ${f(pane)}, fw = fwidth( pu ), ln = 1. - smoothstep( .035, .035 + fw * 1.4, abs( fract( pu + .5 ) - .5 ) ); ln *= 1. - smoothstep( .25, 1., fw ) * .7;
	vec2 pid = vec2( floor( pu ), floor( vMU.y / ${f(floor)} * 2. ) );
	vec2 bend = ( vec2( hs( pid ), hs( pid + 9.7 ) ) - .5 ) * .022 + vec2( sin( vMU.y * .9 + pid.x * 2. ), sin( vMU.x * 1.1 + pid.y * 3. ) ) * .0016;
	vec3 n2 = normalize( N + T * bend.x + vec3( 0., bend.y, 0. ) ), R = reflect( V, n2 );
	vec3 sky = mix( uHaze, uZen, smoothstep( -.02, .65, R.y ) ); sky = mix( sky, uHaze * .32, smoothstep( .03, -.1, R.y ) );
	vec3 rf = uOn > .5 ? mix( sky, min( textureCube( tRefl, R ).rgb, vec3( 6. ) ), uDay ) : sky;
	float F = ${f(f0)} + ( 1. - ${f(f0)} ) * pow( 1. - max( - dot( V, n2 ), 0. ), 5. );
	vec3 o = c * ${v3(tint)} * ( 1. - F ) * 1.15 + rf * ${v3(refl)} * F; o = mix( o, ${v3(line)} * ( .12 + uDay * .8 ), ln * .85 );
	vec3 room = mix( vec3( dot( pD, vec3( .33 ) ) ), pD, .7 ) * ( pD.g * 1.5 + .05 ) * uDay + pN * uNight * ( .35 + 2.6 * smoothstep( .06, .22, pN.r ) );   // squared: more depth behind the glass than a flat picture has
	room = room * ${v3(tint)} * ( 1. - F ) + rf * ${v3(refl)} * F;
	totalEmissiveRadiance = mix( o, mix( room, pN * uNight * .5, bar ), up );
}`);
  };
  m.customProgramCacheKey = () => 'pzglass2' + [pane, room, floor, base, tint, refl, f0, span, line, metal].join();
  return m;
}
// water: the bed's green showing through, ripples drifting over it, the sky lying on it more the flatter it is looked at
export function waterMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x0a1210, roughness: .22, metalness: 0, envMapIntensity: 0, emissive: 0xffffff });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uT: C.wind });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec2 vMU;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvMU = position.xz; vWP = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP; varying vec2 vMU; uniform float uDay, uNight, uT; uniform vec3 uHaze, uZen;
float wh( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float wn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( wh( i ), wh( i + vec2( 1., 0. ) ), f.x ), mix( wh( i + vec2( 0., 1. ) ), wh( i + 1. ), f.x ), f.y ); }
float wv( vec2 p ) { return wn( p * vec2( .55, 1.1 ) + uT * vec2( .22, .13 ) ) * .6 + wn( p * vec2( 1.7, 2.9 ) - uT * vec2( .3, .42 ) ) * .28 + wn( p * vec2( 4.6, 6.2 ) + uT * .7 ) * .12; }`)
      .replace('#include <normal_fragment_maps>', `float wd = length( vWP - cameraPosition ), wk = 1. / ( 1. + wd * .035 ), w0 = wv( vMU ); vec3 wN = normalize( vec3( ( w0 - wv( vMU + vec2( .12, 0. ) ) ) * 1.6 * wk, 1., ( w0 - wv( vMU + vec2( 0., .12 ) ) ) * 1.6 * wk ) );
	normal = normalize( ( viewMatrix * vec4( wN, 0. ) ).xyz );`)
      .replace('#include <emissivemap_fragment>', `{ vec3 V = normalize( vWP - cameraPosition ), R = reflect( V, wN ); float F = .03 + .72 * pow( 1. - max( - dot( V, wN ), 0. ), 4. );
	vec3 sky = mix( mix( uHaze, uZen, .45 ), uZen, smoothstep( .0, .5, R.y + .12 ) ); sky = mix( vec3( .05, .075, .05 ), sky, smoothstep( .015, .16, R.y + ( w0 - .5 ) * .14 ) * .75 + .25 );   // the trees and walls of the far bank stand in the flattest of it
	vec3 bed = mix( vec3( .035, .075, .055 ), vec3( .09, .12, .075 ), wn( vMU * .13 ) ) * ( uDay * 1.3 + .04 );
	totalEmissiveRadiance = mix( bed, sky * .8, F ) + vec3( .9, .7, .45 ) * uNight * F * .06; }`);
  };
  m.customProgramCacheKey = () => 'pzwater'; return m;
}
// the light the glass answers to, set each frame: day 0..1, night 0..1, the sky at the horizon and overhead
export function light(day, night, haze, zen, sun) { if (sun) U.uSun.value.copy(sun); U.uDay.value = day; U.uNight.value = night; U.uHaze.value.copy(haze); U.uZen.value.copy(zen); }
// one picture of the square from its middle, for the glass to show: taken when the game loads, the square standing there
export function capture(R, scene, x, y, z) {
  const rt = new THREE.WebGLCubeRenderTarget(MOB ? 256 : 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cc = new THREE.CubeCamera(1, 4000, rt); cc.position.set(x, y, z); scene.add(cc); U.uOn.value = 0;
  const auto = R.shadowMap.autoUpdate; cc.update(R, scene); R.shadowMap.autoUpdate = auto; scene.remove(cc);
  U.tRefl.value = rt.texture; U.uOn.value = 1;
}

/* ---------- styles ---------- */
let ST = null;
function styles() {
  const metal = (c, r = .42, m = .55) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  return {
    // fins: every so many metres, how far they stand out and how wide; slab: the height of the strip at each floor and how far it stands out
    fin: { glass: glass({ tint: [.8, .92, .98], refl: [.86, .95, 1], f0: .28 }), frame: metal(0xdfe3e6), fin: 4.2, out: .42, wide: .1, slab: .18, slabOut: .1 },
    band: { glass: glass({ room: 4.5, tint: [.95, 1, .97], refl: [.93, .97, .96], f0: .24 }), frame: metal(0xe9e7e1, .5, .2), fin: 8.4, out: .16, wide: .2, slab: 1.05, slabOut: .5 },
    grid: { glass: glass({ tint: [.82, .92, .92], refl: [.84, .95, .97], f0: .28 }), frame: metal(0xb9b2a6, .55, .25), fin: 4.2, out: .55, wide: .32, slab: .6, slabOut: .5 },
    bronze: { glass: glass({ tint: [1, .9, .76], refl: [1, .94, .84], f0: .28, metal: [.8, .62, .45] }), frame: metal(0x8b6f55, .4, .7), fin: 2.1, out: .34, wide: .1, slab: .22, slabOut: .08 },
    dark: { glass: glass({ room: 2.8, tint: [.6, .72, .84], refl: [.8, .92, 1], f0: .26, metal: [.4, .44, .5] }), frame: metal(0x4a5058, .4, .7), fin: 4.2, out: .22, wide: .1, slab: .16, slabOut: .08 }
  };
}
const area = o => { let a = 0; for (let i = 0; i < o.length; i++) { const [x0, z0] = o[i], [x1, z1] = o[(i + 1) % o.length]; a += x0 * z1 - x1 * z0; } return a; };
// the outline as points wound so that (dz, -dx) points out of it
export const ring = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return area(o) > 0 ? o : o.reverse(); };
const shrink = (o, k, ox, oz) => o.map(([x, z]) => [ox + (x - ox) * k, oz + (z - oz) * k]);
export function flat(o, y, b) {   // the roof over an outline
  const tri = THREE.ShapeUtils.triangulateShape(o.map(p => new THREE.Vector2(p[0], p[1])), []), k = b.p.length / 3;
  for (const [x, z] of o) { b.p.push(x, y, z); b.n.push(0, 1, 0); b.t.push(x / 4, z / 4); }
  for (const [p, q, r] of tri) { const [ax, az] = o[p], [bx, bz] = o[q], [cx, cz] = o[r]; (bx - ax) * (cz - az) - (cx - ax) * (bz - az) > 0 ? b.i.push(k + p, k + r, k + q) : b.i.push(k + p, k + q, k + r); }
}
// one storey block: glass all round from y0 to y1, its frame in front; the storeys are counted from the street (base, then every floor)
function shell(o, y0, y1, st, gl, fr, rich, u0 = 0) {
  let u = u0; const base = 6.5, fl = 4.2, rows = []; for (let y = base; y < y1 - 1; y += fl) if (y > y0 + .5) rows.push(y);
  for (let i = 0; i < o.length; i++) {
    const [ax, az] = o[i], [bx, bz] = o[(i + 1) % o.length], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux;
    gl.quad([bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz], [nx, 0, nz], [u + L, y0, u, y0, u, y1, u + L, y1]);
    const at = (t, out) => [ax + ux * t + nx * out, az + uz * t + nz * out];
    const strip = (y, hh, out) => { const [x, z] = at(L / 2, out / 2); fr.box(x, y - hh / 2, y + hh / 2, z, L / 2 + (L > 2 ? out / 2 : 0), out / 2, ux, uz, true); };
    if (rich || st.slab > .5) for (const y of rows) strip(y, st.slab, st.slabOut);
    if (rich && L > .8) for (let t = st.fin - (u % st.fin); t < L; t += st.fin) { const [x, z] = at(t, st.out / 2); fr.box(x, y0 ? y0 : base, y1, z, st.wide / 2, st.out / 2, ux, uz); }
    strip(y1 - .5, 1.6, Math.max(.3, st.slabOut));
    u += L;
  }
}
function tower(t, k, st, rich, split) {
  const [s, x, h, f] = t, o = ring(f), gl = new Build(), fr = new Build(), rf = new Build(), g = group(0);
  let half = 0; for (const p of o) half = Math.max(half, Math.abs(p[1]));
  if (split) {   // a broad foot of five storeys and the tower standing back on it, away from the square
    const pod = 6.5 + 4.2 * 4, bx = -Math.sign(x) * -14, up = shrink(o, .74, bx, 0);
    shell(o, 0, pod, st, gl, fr, rich); flat(o, pod, rf); shell(up, pod, h, st, gl, fr, rich, 3); flat(up, h, rf);
    crown(up, h, fr, rf);
  } else { shell(o, 0, h, st, gl, fr, rich); flat(o, h, rf); crown(o, h, fr, rf); }
  if (rich) for (let i = 0; i < o.length; i++) {   // the street storey: stone columns, a canopy running along over the doors
    const [ax, az] = o[i], [bx, bz] = o[(i + 1) % o.length], L = Math.hypot(bx - ax, bz - az); if (L < 6) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, n = Math.max(1, Math.round(L / 9));
    for (let c = 0; c <= n; c++) { const q = Math.min(L - .5, Math.max(.5, L * c / n)); rf.box(ax + ux * q + nx * .2, 0, 6.1, az + uz * q + nz * .2, .5, .35, ux, uz); }
    fr.box(ax + ux * L / 2 + nx * 1.2, 5.95, 6.35, az + uz * L / 2 + nz * 1.2, L / 2 - .4, 1.3, ux, uz, true);
  }
  g.add(gl.mesh(st.glass, false, false), fr.mesh(st.frame), rf.mesh(M.stone)); g.position.set(x, 0, 0);
  g.userData.tower = k + 1; g.userData.span = half; return { g, d0: CO.S(s), half };
}
// an office along the ride (js/street.js): f its outline, k picks the style
export function office(f, h, k, rich) { const n = ['fin', 'dark', 'grid', 'band', 'bronze', 'fin', 'grid']; const { g } = tower([0, 0, h, f], -1, ST[n[k % n.length]], rich, false); return g; }
function crown(o, h, fr, rf) {   // plant room behind louvres on the roof
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = (x1 - x0) * .27, hd = (z1 - z0) * .27;
  for (let y = 0; y < 4.4; y += .55) fr.box(cx, h + y, h + y + .34, cz, hw, hd); rf.box(cx, h, h + 4.5, cz, hw - .25, hd - .25);
}

/* ---------- the square ---------- */
// paving from s0 to s1 (y: its height), with gaps for the streets across
function paving(g, s0, s1, sRef, x0 = -170, x1 = 170) {
  const b = new Build(); b.rect(x0, x1, -(s1 - sRef), -(s0 - sRef), Y, 6); const m = b.mesh(M.pave); g.add(m); return m;
}
const STREETS = [{ s: 102, w: 13 }, { s: 306, w: 15 }];
function squarePiece() {
  const s0 = -138, g = group(330 + 130), z = s => -(s - s0), dark = new Build(), st = new Build(), tac = new Build(), road = new Build(), wh = new Build();
  let a = s0; for (const q of STREETS) { paving(g, a, q.s - q.w / 2, s0); a = q.s + q.w / 2; } paving(g, a, 326, s0);
  // the front edge: a low granite wall, broken by the ramp the way comes up on
  for (const [xa, xb] of [[-170, -4], [4, 170]]) st.box((xa + xb) / 2, 0, Y + .02, z(s0) + .2, (xb - xa) / 2, .2);
  // bands of dark granite across the square and along the way, and the yellow guiding line people who cannot see follow
  for (let s = -126; s < 326; s += 12) if (!STREETS.some(q => Math.abs(s - q.s) < q.w / 2 + 1)) dark.rect(-60, 60, z(s + .45), z(s - .45), Y + .006, 6);
  for (const x of [-4.2, 4.2, -16, 16]) { let c = s0; for (const q of [...STREETS, { s: 326, w: 0 }]) { dark.rect(x - .3, x + .3, z(q.s - q.w / 2), z(c), Y + .008, 6); if (x === -4.2) tac.rect(x - 1.1, x - .8, z(q.s - q.w / 2), z(c), Y + .012, .3); c = q.s + q.w / 2; } }
  for (const q of STREETS) {   // the streets across, on the level of the square, a wide zebra where the way goes over
    road.rect(-170, 170, z(q.s + q.w / 2), z(q.s - q.w / 2), Y - .03, 5);
    for (let x = -4.6; x < 4.6; x += 1.15) wh.rect(x, x + .6, z(q.s + 2.6), z(q.s - 2.6), Y - .018);
    for (const e of [-1, 1]) { wh.rect(e > 0 ? 7 : -170, e > 0 ? 170 : -7, z(q.s + .1), z(q.s - .1), Y - .018); wh.rect(e * 7 - .2, e * 7 + .2, z(q.s + (e > 0 ? q.w / 2 - .4 : 0)), z(q.s - (e > 0 ? 0 : q.w / 2 - .4)), Y - .018); }
    for (const e of [-1, 1]) st.box(0, Y - .1, Y + .012, z(q.s + e * (q.w / 2 + .12)), 170, .12);
  }
  const ramp = rampPiece(-150, -138, s0); g.add(ramp);
  g.add(dark.mesh(M.paveDark), st.mesh(M.stone), tac.mesh(M.tactile), road.mesh(M.asphalt), wh.mesh(M.paint));
  // stone seats that are also planters, a tree in each; slim lamps between them
  const ex = [], seat = new Build(), soil = new Build(), pole = new Build(), wood = new Build(), r = lcg(91);
  for (let s = -20; s < 322; s += 13) for (const e of [-1, 1]) {
    if (STREETS.some(q => Math.abs(s - q.s) < q.w / 2 + 4) || s < 14) continue;
    const x = e * 9.6; seat.box(x, Y, Y + .48, z(s), 1.5, 1.5); soil.rect(x - 1.2, x + 1.2, z(s) - 1.2, z(s) + 1.2, Y + .49); wood.box(x - e * 1.25, Y + .48, Y + .54, z(s), .24, 1.45);
    const t = CITY.tree(x, 1 + r() * .15, undefined, false, false); t.position.y = Y + .4; ex.push([t, z(s)]);
    if (Math.round(s) % 2) { const px = e * 6.4, pz = z(s + 6.5); pole.box(px, Y, Y + 5.2, pz, .06, .06); pole.box(px - e * .35, Y + 5.12, Y + 5.2, pz, .42, .09, 1, 0, true); }
  }
  for (const s of [-150 + 14, 93, 111, 296, 316]) for (let x = -14; x <= 14; x += 2) if (Math.abs(x) > 3.9) { pole.box(x, Y, Y + .85, z(s), .09, .09); }
  g.add(seat.mesh(M.stone, true), soil.mesh(C.soil), pole.mesh(C.darkMetal, true), wood.mesh(M.deck));
  // people about, and cars waiting at the crossings
  const who = [];
  for (let i = 0; i < 34; i++) { const s = -28 + r() * 345, e = r() < .5 ? -1 : 1; if (STREETS.some(q => Math.abs(s - q.s) < q.w / 2 + 2)) continue; who.push({ s, x: e * (r() < .5 ? 5.1 + r() * 1 : 11.8 + r() * 9), walk: r() < .72, dir: r() < .5 ? 1 : -1, r: r() }); }
  for (const [s, x, q] of [[-6, -6.4, 1.3], [-8.5, -7.3, 2.6], [-13, 5.6, -1.6], [-22, -9.5, .4], [-23, -10.4, 2.2]]) who.push({ s, x, walk: false, turn: q, r: .3 });
  const cars = []; for (const q of STREETS) for (const [e, lane] of [[1, 1], [-1, -1]]) for (let i = 0; i < 3; i++) if (i < 1 || r() < .6) cars.push({ s: q.s + lane * q.w / 4, x: e * (10.4 + i * 6.6), yaw: e > 0 ? Math.PI / 2 : -Math.PI / 2 });
  return { g, d0: CO.S(s0), extra: ex, who, cars };
}
// the slope the way takes on and off the square: as wide as the way, following the course's own height
function rampPiece(s0, s1, ref, w = 4) {
  const b = new Build(); for (let s = s0; s < s1; s++) { const ya = CO.py(CO.S(s)) + .005, yb = CO.py(CO.S(s + 1)) + .005, za = -(s - ref), zb = za - 1; b.quad([-w, ya, za], [w, ya, za], [w, yb, zb], [-w, yb, zb], [0, 1, 0], [-w / 6, s / 6, w / 6, s / 6, w / 6, (s + 1) / 6, -w / 6, (s + 1) / 6]); }
  return b.mesh(M.pave);
}
// the walkway that rings the square three storeys up and ties the towers together
function ringPiece() {
  const s = -66, cx = -1, RX = 41, RZ = 32, W = 3.2, y0 = 10.6, y1 = 11.9, n = MOB ? 64 : 96, g = group(RZ + 160), wt = new Build(), gl = new Build(), led = new Build(), pl = new Build();
  const P = (a, o) => [cx + Math.cos(a) * (RX + o), Math.sin(a) * (RZ + o)];
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, m = (a + b) / 2, nx = Math.cos(m), nz = Math.sin(m), [ix, iz] = P(a, -W), [jx, jz] = P(b, -W), [ox, oz] = P(a, W), [qx, qz] = P(b, W);
    wt.quad([qx, y0 + .5, qz], [ox, y0 + .5, oz], [ox, y1, oz], [qx, y1, qz], [nx, 0, nz]); wt.quad([ix, y0 + .5, iz], [jx, y0 + .5, jz], [jx, y1, jz], [ix, y1, iz], [-nx, 0, -nz]);
    const [kx, kz] = P(a, -1.6), [lx, lz] = P(b, -1.6), [mx, mz] = P(a, 1.6), [hx, hz] = P(b, 1.6);   // the belly: a flat strip and two chamfers
    wt.quad([kx, y0, kz], [mx, y0, mz], [hx, y0, hz], [lx, y0, lz], [0, -1, 0]); wt.quad([mx, y0, mz], [ox, y0 + .5, oz], [qx, y0 + .5, qz], [hx, y0, hz], [nx * .3, -.95, nz * .3]); wt.quad([ix, y0 + .5, iz], [kx, y0, kz], [lx, y0, lz], [jx, y0 + .5, jz], [-nx * .3, -.95, -nz * .3]);
    wt.quad([ix, y1 - .02, iz], [jx, y1 - .02, jz], [qx, y1 - .02, qz], [ox, y1 - .02, oz], [0, 1, 0]);
    const [e0, f0] = P(a, -.12), [e1, f1] = P(b, -.12), [e2, f2] = P(a, .12), [e3, f3] = P(b, .12); led.quad([e0, y0 - .01, f0], [e2, y0 - .01, f2], [e3, y0 - .01, f3], [e1, y0 - .01, f1], [0, -1, 0]);
    gl.quad([qx, y1, qz], [ox, y1, oz], [ox, y1 + 1.25, oz], [qx, y1 + 1.25, qz], [nx, 0, nz]); gl.quad([ix, y1, iz], [jx, y1, jz], [jx, y1 + 1.25, jz], [ix, y1 + 1.25, iz], [-nx, 0, -nz]);
    for (const o of [-W, W]) { const [x, z] = P(m, o); wt.box(x, y1 + 1.23, y1 + 1.3, z, Math.hypot(qx - ox, qz - oz) / 2 + .03, .04, -nz * RX / Math.hypot(nz * RX, nx * RZ), nx * RZ / Math.hypot(nz * RX, nx * RZ), true); }
  }
  for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * 6.28319, [x, z] = P(a, 0); if (Math.abs(x) < 6) continue; const lean = .06; for (const e of [-1, 1]) { const q = new THREE.Mesh(M.colGeo, M.white); q.position.set(x + e * .75, Y, z); q.rotation.z = -e * lean; q.castShadow = true; g.add(q); } pl.box(x, Y, Y + .3, z, 1.3, .7); }
  g.add(wt.mesh(M.white, true), gl.mesh(M.rail, false, false), led.mesh(M.led, false, false), pl.mesh(M.stone)); return { g, d0: CO.S(s) };
}
// a round bar through the points given, for rails and roof tubes
const tube = (pts, r, mat) => { const v = pts.map(p => new THREE.Vector3(...p)); const c = new THREE.CurvePath(); for (let i = 1; i < v.length; i++) { const a = v[i - 1].clone(), b = v[i].clone(), d = b.clone().sub(a), L = d.length(), k = Math.min(.14, L * .3); d.normalize(); if (i > 1) a.addScaledVector(d, k); if (i < v.length - 1) b.addScaledVector(d, -k); c.add(new THREE.LineCurve3(a, b)); if (i < v.length - 1) { const e = v[i + 1].clone().sub(v[i]), m = Math.min(.14, e.length() * .3); c.add(new THREE.QuadraticBezierCurve3(b, v[i].clone(), v[i].clone().addScaledVector(e.normalize(), m))); } }
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, v.length > 2 ? v.length * (MOB ? 5 : 9) : 1, r, MOB ? 6 : 10), mat); m.castShadow = true; m.receiveShadow = true; return m; };
// exit 1: a granite plinth, glass held by steel spiders, white tubes under a thin roof that rises toward the way in, two steps up, then the stairs down
function exitPiece() {
  const s0 = -7, g = group(150), hw = 2.5, hd = 4.9, P = .85, R0 = 3.35, R1 = 4.15, st = new Build(), cap = new Build(), gl = new Build(), ed = new Build(), sp = new Build(), wt = new Build(), box = new Build(), lamp = new Build(); g.userData.exit1 = 1;
  const ry = z => Y + R0 + (R1 - R0) * (hd - z) / (2 * hd), W = M.white;   // the roof's underside at z: low at the back, high in front (-z)
  // plinth: along both sides and across the back, its cap a little proud; it runs on past the glass in front
  for (const e of [-1, 1]) { st.box(e * hw, Y, Y + P, -.55, .17, hd + .55); cap.box(e * hw, Y + P, Y + P + .07, -.55, .22, hd + .6, 1, 0, true); } st.box(0, Y, Y + P, hd - .17, hw - .17, .17); cap.box(0, Y + P, Y + P + .07, hd - .17, hw - .2, .22, 1, 0, true);
  for (const [k, z] of [[1, -hd - .95], [2, -hd - .55]]) st.box(0, Y, Y + k * .15, (z + -hd + .5) / 2, hw - .17, (-hd + .5 - z) / 2);
  const stair = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 - .3, hd * 2 - .7).rotateX(-Math.PI / 2), M.stairs); stair.position.set(0, Y + .305, .1); g.add(stair);
  // glass, pane by pane, with the green of its edges and a steel spider at every joint
  const n = 4, zp = i => -hd + .15 + i * (hd * 2 - .3) / n, spider = (x, y, z, ax) => { sp.box(x, y - .016, y + .016, z, ax ? .16 : .02, ax ? .02 : .16, 1, 0, true); for (const e of [-1, 1]) sp.box(x + (ax ? e * .15 : 0), y - .04, y + .04, z + (ax ? 0 : e * .15), .035, .035, 1, 0, true); sp.box(x - (ax ? 0 : Math.sign(x) * .1), y - .02, y + .02, z - (ax ? .1 : 0), ax ? .02 : .1, ax ? .1 : .02, 1, 0, true); };
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
    const za = zp(i) + .02, zb = zp(i + 1) - .02, x = e * (hw + .02), y0 = Y + P + .07; gl.quad([x, y0, zb], [x, y0, za], [x, ry(za) - .06, za], [x, ry(zb) - .06, zb], [e, 0, 0]);
    for (const z of [za, zb]) ed.box(x, y0, ry(z) - .06, z, .012, .008); if (i) for (const k of [.12, .5, .88]) spider(x, y0 + (ry(zp(i)) - y0) * k, zp(i), false);
  }
  for (let i = 0; i < 2; i++) { const xa = -hw + .1 + i * (hw - .1) + .02, xb = xa + hw - .14, y0 = Y + P + .07, y1 = ry(hd) - .06; gl.quad([xa, y0, hd], [xb, y0, hd], [xb, y1, hd], [xa, y1, hd], [0, 0, 1]); for (const x of [xa, xb]) ed.box(x, y0, y1, hd, .008, .012); } for (const k of [.12, .5, .88]) spider(0, Y + P + .07 + (R0 - P) * k, hd, true);
  // white tubes: three posts a side, a beam along each row, bars across
  const bx = hw - .3; for (const e of [-1, 1]) { for (const z of [-hd + .35, 0, hd - .5]) g.add(tube([[e * bx, Y + .1, z], [e * bx, ry(z) - .1, z]], .1, W)); g.add(tube([[e * bx, ry(-hd - 1.15) - .12, -hd - 1.15], [e * bx, ry(hd - .2) - .12, hd - .2]], .085, W)); }
  for (const z of [-hd - .75, -hd * .5, 0, hd * .5, hd - .5]) g.add(tube([[-hw + .05, ry(z) - .11, z], [hw - .05, ry(z) - .11, z]], .055, W));
  // the roof: a thin plate between two lips, sloping
  const plate = (y, t, o) => { const za = -hd - 1.45 - o, zb = hd + .4 + o, x = hw + .45 + o, a = ry(za) + y, b = ry(zb) + y, q = (p, nn) => wt.quad(...p, nn);
    q([[-x, b + t, zb], [x, b + t, zb], [x, a + t, za], [-x, a + t, za]], [0, 1, 0]); q([[-x, a, za], [x, a, za], [x, b, zb], [-x, b, zb]], [0, -1, 0]); q([[x, a, za], [-x, a, za], [-x, a + t, za], [x, a + t, za]], [0, 0, -1]); q([[-x, b, zb], [x, b, zb], [x, b + t, zb], [-x, b + t, zb]], [0, 0, 1]);
    q([[x, b, zb], [x, a, za], [x, a + t, za], [x, b + t, zb]], [1, 0, 0]); q([[-x, a, za], [-x, b, zb], [-x, b + t, zb], [-x, a + t, za]], [-1, 0, 0]); };
  plate(0, .06, .05); plate(.06, .16, 0); plate(.22, .06, .05);
  for (const e of [-1, 1]) lamp.box(e * 1.1, ry(0) - .2, ry(0) - .17, 0, .06, 1.6, 1, 0, true);
  // the sign hangs under the front of the roof; the same on the side people come along
  const sign = (w, h, px, py, pz, rot) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.sign); l.position.set(px, py, pz); l.rotation.y = rot; g.add(l); };
  { const z = -hd - .42, y = ry(z) - .72; box.box(0, y - .4, y + .4, z, 2.12, .07, 1, 0, true); for (const e of [-1, 1]) { sign(4.14, .78, 0, y, z + e * .075, e > 0 ? 0 : Math.PI); g.add(tube([[e * 1.5, y + .38, z], [e * 1.5, ry(z), z]], .025, C.metal)); } }
  { const x = -hw - .16, y = Y + 2.72; box.box(x, y - .4, y + .4, .3, .06, 2.12, 1, 0, true); sign(4.14, .78, x - .07, y, .3, -Math.PI / 2); }   // and one along the glass, to the people passing
  // rails: two bars, from a post on the plinth down into the stairs; one more in the middle of the steps
  for (const x of [-hw + .02, 0, hw - .02]) { const b = x ? Y + P + .07 : Y + .3, t = x ? .72 : .95, z = -hd - .95 + (x ? 0 : .35), xi = x ? x - Math.sign(x) * .42 : 0;
    g.add(tube([[x, b, z], [x, b + t, z], [x, b + t, z + .75], [xi, b + t - .1, z + 1.3], [xi, Y + .35, z + 4.3]], .03, M.steel), tube([[x, b + t * .55, z], [x, b + t * .55, z + .75], [xi, b + t * .55 - .1, z + 1.3], [xi, Y + .1, z + 3.9]], .022, M.steel), tube([[x, b, z + .6], [x, b + t, z + .6]], .026, M.steel)); }
  // the post with the exit's number, by the way in
  { const px = -hw - 1.2, pz = hd - .2; g.add(tube([[px, Y, pz], [px, Y + 3.5, pz]], .07, M.steel)); box.box(px, Y + 2.5, Y + 3.62, pz, .52, .09, 1, 0, true); for (const e of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.96, 1.06), M.num); l.position.set(px, Y + 3.06, pz + e * .1); l.rotation.y = e > 0 ? 0 : Math.PI; g.add(l); } }
  for (const m of g.children.filter(m => m.geometry.type === 'TubeGeometry')) { (m.material === W ? wt : sp).add(m.geometry); g.remove(m); }   // the bars go into one mesh with the roof, one with the spiders
  g.add(st.mesh(M.granite, true), cap.mesh(M.granite, true), wt.mesh(W, true), box.mesh(C.darkMetal, true), sp.mesh(M.steel, true), gl.mesh(M.pane, false, false), ed.mesh(M.edge, false, false), lamp.mesh(M.led, false, false)); g.position.x = 9.6; return { g, d0: CO.S(s0) };
}
// the steel ribbon on the square: one band looping over itself on a granite block. Each point: where its middle runs, and which way its width lies
function ribbonPiece() {
  const K = [[-.02, 4.25, .55, -.5, .85, .1], [.62, 3.95, .25, -.42, .9, .15], [1.22, 3.3, -.25, -.55, .78, .3], [1.5, 2.55, -.6, -.45, .7, .5], [1.22, 1.95, -.85, -.1, .95, .3], [.55, 1.62, -.95, .05, 1, .1], [-.3, 1.55, -.75, .05, 1, 0], [-1.05, 1.88, -.2, .1, 1, 0], [-1.32, 2.45, .3, .1, 1, 0], [-.95, 2.95, .72, .05, 1, .1], [-.2, 3.08, .85, 0, 1, .2], [.42, 2.78, .72, .4, .85, .2], [.4, 2.3, .55, .8, .45, .3], [-.1, 1.9, .55, .95, .1, .3], [-.6, 1.3, .5, .95, -.1, .35], [-.58, .62, .3, .75, -.35, .6], [-.1, .2, .1, .35, -.1, .95], [.5, .12, 0, .1, .1, 1], [1.05, .55, -.15, -.35, .3, .9], [1.38, 1.3, -.35, -.45, .5, .75], [1.52, 2.2, -.62, -.45, .65, .6]];
  const c = new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(k[0], k[1], k[2]))), w = new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(k[3], k[4], k[5]).normalize())), n = MOB ? 110 : 220, b = new Build(), H = .37, T = .045, f = [];
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), d = c.getTangent(t), v = w.getPoint(t); v.addScaledVector(d, -v.dot(d)).normalize(); const q = new THREE.Vector3().crossVectors(d, v), at = (a, e) => [p.x + v.x * a * H + q.x * e * T, p.y + v.y * a * H + q.y * e * T, p.z + v.z * a * H + q.z * e * T]; f.push({ q, v, c: [at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)] }); }
  for (let e = 0; e < 4; e++) { const o = b.p.length / 3; for (let i = 0; i <= n; i++) { const A = f[i], m = e % 2 ? A.v : A.q, s = e === 0 || e === 1 ? 1 : -1; for (const k of [e, (e + 1) % 4]) { b.p.push(...A.c[k]); b.n.push(m.x * s, m.y * s, m.z * s); b.t.push(i / 8, k === e ? 0 : 1); } if (i < n) { const k = o + i * 2; b.i.push(k, k + 1, k + 3, k, k + 3, k + 2); } } }
  for (const [i, s] of [[0, -1], [n, 1]]) { const A = f[i].c, d = c.getTangent(i / n); b.quad(A[0], A[1], A[2], A[3], [d.x * s, d.y * s, d.z * s]); }
  const g = group(150), m = b.mesh(M.brushed, true), pl = new Build(); m.position.y = Y + .57; m.rotation.y = Math.PI; m.scale.setScalar(1.12); pl.box(0, Y, Y + .5, 0, 2.1, 1.35); g.add(m, pl.mesh(M.granite, true)); g.position.x = -8.6; g.userData.ribbon = 1; return { g, d0: CO.S(-15) };
}
/* ---------- the river, the pond ---------- */
function deckPiece(s0, s1, hw, ref) {   // boards with a rail each side, on posts, following the course's height
  const top = new Build(), fr = new Build(), rail = new Build(), g = [], yAt = s => CO.py(CO.S(s)) + .004;
  for (let s = s0; s < s1; s += 2) {
    const ya = yAt(s), yb = yAt(s + 2), za = -(s - ref), zb = za - 2, k = hw + .35;
    top.quad([-k, ya, za], [k, ya, za], [k, yb, zb], [-k, yb, zb], [0, 1, 0], [s / 2, 0, s / 2, k, s / 2 + 1, k, s / 2 + 1, 0]);
    for (const e of [-1, 1]) {
      fr.quad(...(e > 0 ? [[k, ya - .35, za], [k, yb - .35, zb], [k, yb, zb], [k, ya, za]] : [[-k, yb - .35, zb], [-k, ya - .35, za], [-k, ya, za], [-k, yb, zb]]), [e, 0, 0]);
      fr.box(e * (k - .06), ya - .1, ya + 1.12, za, .03, .03);
      for (const [h, t] of [[1.12, .05], [.3, .02], [.55, .02], [.8, .02]]) rail.quad(...(q => e > 0 ? q : [q[1], q[0], q[3], q[2]])([[(k - .06) * e, ya + h - t, za], [(k - .06) * e, yb + h - t, zb], [(k - .06) * e, yb + h + t, zb], [(k - .06) * e, ya + h + t, za]]), [e, 0, 0]);
      if ((s - s0) % 6 === 0) fr.box(e * (k - .4), 0, ya - .1, za, .13, .13);
    }
  }
  return [top.mesh(M.deck, true), fr.mesh(C.darkMetal, true), rail.mesh(M.railBar, true)];
}
function waterPiece() {
  const s0 = 326, g = group(180 + 20), z = s => -(s - s0), bank = new Build(), wt = new Build(), st = new Build();
  // the 운중천: stone foot, grass bank, water; then the park's lawn with the pond let into it
  wt.rect(-170, 170, z(372), z(328), WATER, 8);
  bank.quad([-170, Y, z(326)], [170, Y, z(326)], [170, WATER - .05, z(332)], [-170, WATER - .05, z(332)], [0, 1, 0], [-28, 0, 28, 0, 28, 1, -28, 1]);
  bank.quad([-170, WATER - .05, z(367)], [170, WATER - .05, z(367)], [170, LAWN, z(373)], [-170, LAWN, z(373)], [0, 1, 0], [-28, 6, 28, 6, 28, 7, -28, 7]);
  for (const s of [332.2, 366.8]) for (let i = -60; i < 60; i++) st.box(i * 1.4 + (i % 3) * .1, WATER - .1, WATER + .12 + (i * 7 % 5) * .03, z(s), .62, .35);
  const P = []; for (let i = 0; i < POND.length; i += 2) P.push(new THREE.Vector2(POND[i], POND[i + 1])); if (THREE.ShapeUtils.area(P) > 0) P.reverse();
  const out = [new THREE.Vector2(-170, 373), new THREE.Vector2(170, 373), new THREE.Vector2(170, 494), new THREE.Vector2(-170, 494)], all = out.concat(P), geo = new THREE.BufferGeometry(), idx = [];
  for (const t of THREE.ShapeUtils.triangulateShape(out, [P])) idx.push(...t);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap(p => [p.x, LAWN, z(p.y)]), 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(all.flatMap(() => [0, 1, 0]), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(all.flatMap(p => [p.x / 6, p.y / 6]), 2)); geo.setIndex(idx);
  const lawn = new THREE.Mesh(geo, M.lawn); lawn.receiveShadow = true; g.add(lawn);
  wt.rect(-115, 116, z(490), z(406), WATER, 8);
  const r = lcg(7), F = CITY.flora();
  for (let i = 0; i < P.length; i++) {   // the pond's edge: a kerb of stones, reeds standing in places
    const a = P[i], b = P[(i + 1) % P.length], L = a.distanceTo(b), ux = (b.x - a.x) / L, uz = -(b.y - a.y) / L;
    bank.quad([a.x, WATER - .1, z(a.y)], [b.x, WATER - .1, z(b.y)], [b.x, LAWN, z(b.y)], [a.x, LAWN, z(a.y)], [-uz, 0, ux]); bank.quad([b.x, WATER - .1, z(b.y)], [a.x, WATER - .1, z(a.y)], [a.x, LAWN, z(a.y)], [b.x, LAWN, z(b.y)], [uz, 0, -ux]);
    for (let t = .5; t < L; t += .9 + r() * .7) { const x = a.x + ux * t, zz = z(a.y) + uz * t; if (Math.abs(x) < 3.4) continue; if (Math.abs(x) < 75) st.box(x, WATER - .1, LAWN + .04 + r() * .12, zz, .3 + r() * .25, .25 + r() * .15, ux, uz);
      if (Math.abs(x) < 60 && Math.sin(x * .21 + zz * .13) > -.2) for (let k = 0; k < (MOB ? 1 : 2); k++) { const v = .7 + r() * .35; F.tuft(x + (r() - .5) * 2.2, LAWN - .12, zz + (r() - .5) * 2.2, .9 + r() * .6, 1.1 + r() * .9, 6, [v, v * .98, v * .8], r() * 3.14, (r() - .5) * .2); } }
  }
  for (let i = 0; i < (MOB ? 260 : 560); i++) { const s = 374 + r() * 31, x = (r() - .5) * 90; if (Math.abs(x) < 3.6) continue; const v = .75 + r() * .35; F.tuft(x, LAWN, z(s), .5 + r() * .5, .26 + r() * .4, r() < .12 ? 4 + Math.floor(r() * 2) : Math.floor(r() * 4), [v * .98, v, v * .82], r() * 3.14, (r() - .5) * .16); }
  { const f = F.done(); if (f) g.add(f); }
  g.add(bank.mesh(M.lawn), wt.mesh(M.water, false, true), st.mesh(M.rock, true)); for (const m of deckPiece(326, 496, 2.7, s0)) g.add(m);
  g.add(rampPiece(496, 506, s0, 3.6));
  { const e = new Build(); for (const q of [-1, 1]) e.quad([q > 0 ? 3.6 : -170, LAWN, z(494)], [q > 0 ? 170 : -3.6, LAWN, z(494)], [q > 0 ? 170 : -3.6, .02, z(505)], [q > 0 ? 3.6 : -170, .02, z(505)], [0, 1, 0], [0, 0, 28, 0, 28, 2, 0, 2]); g.add(e.mesh(M.lawn)); }
  const ex = [], tr = (x, s, k, y = LAWN - .1) => { const t = CITY.tree(x, k, undefined, Math.abs(x) > 34, false); t.position.y = y; ex.push([t, z(s)]); };
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) tr(e * (7 + i * 7.5 + r() * 3), 377 + r() * 24, 1 + r() * .3);
  for (let i = 0; i < 10; i++) for (const e of [-1, 1]) tr(e * (9 + i * 8 + r() * 3), 491.5 + r() * 2, 1 + r() * .3);
  const who = []; for (let i = 0; i < 9; i++) { const e = r() < .5 ? -1 : 1; who.push({ s: 376 + r() * 26, x: e * (5 + r() * 13), walk: r() < .5, dir: r() < .5 ? 1 : -1, y: LAWN, r: r() }); }
  return { g, d0: CO.S(s0), extra: ex, who, cars: [] };
}
/* ---------- where the cars leave: a street across, just before the square and just after the park ---------- */
export const TURN_S = [-164, 520];
export function sideStreet(s, half) {
  const g = group(20), b = new Build(), w = new Build(); for (const [xa, xb] of half) { b.rect(xa, xb, -6.5, 6.5, .19, 5); w.rect(xa, xb, -.07, .07, .2); }
  g.add(b.mesh(M.asphalt), w.mesh(M.paint)); return { g, d0: CO.S(s) };
}

/* ---------- what the game asks for ---------- */
export const PIECES = [];
export function init({ mob, tex, uneven }) {
  U.tDay.value = tex.front[0]; U.tNight.value = tex.front[1]; MOB = mob; const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o }), cl = set => { const o = {}; for (const k in set) { const t = set[k].clone(); if (set[k].image) t.needsUpdate = true; else set[k].userData.clones.push(t); t.wrapS = t.wrapT = THREE.RepeatWrapping; o[k] = t; } return o; };
  const pave = cl(tex.plaza);
  M = {
    pave: uneven(new THREE.MeshStandardMaterial({ ...pave, color: 0xf2ebe0, envMapIntensity: .6 }), 1), paveDark: uneven(new THREE.MeshStandardMaterial({ ...pave, color: 0x7d756c, envMapIntensity: .6 }), 1),
    asphalt: uneven(new THREE.MeshStandardMaterial({ ...cl(tex.asphalt), color: 0x8a8a8a }), 0), lawn: uneven(new THREE.MeshStandardMaterial({ ...cl(tex.grass), color: 0xb8c8a8 }), 2), deck: new THREE.MeshStandardMaterial({ ...cl(tex.planks), color: 0xc9b9a4 }),
    stone: std(0xc2b7a4, { roughness: .7 }), rock: std(0x8d8a82, { roughness: .95 }), white: std(0xeef0f1, { roughness: .35, metalness: .1 }), tactile: std(0xe0b23a, { roughness: .75 }), paint: std(0xe9e9e4, { roughness: .7 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xcfe3ea, roughness: .05, metalness: .1, transparent: true, opacity: .24, side: THREE.DoubleSide, depthWrite: false }), railBar: std(0xb9bec4, { roughness: .35, metalness: .85, side: THREE.DoubleSide }),
    water: waterMat(), led: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1dc, emissiveIntensity: 1.1 }),
    colGeo: new THREE.CylinderGeometry(.24, .3, 10.2, 14).translate(0, 5.1, 0), steel: std(0xc6cace, { roughness: .28, metalness: .95 }), brushed: std(0xd3d6d9, { roughness: .24, metalness: 1, side: THREE.DoubleSide, envMapIntensity: 1.5 }), edge: std(0x4fae97, { roughness: .2, emissive: 0x1c4a40, emissiveIntensity: .35 }),
    pane: new THREE.MeshPhysicalMaterial({ color: 0xbfe0d8, roughness: .04, metalness: 0, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 })
  };
  M.colGeo.userData.shared = 1;
  const pic = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const lit = (t, k) => new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k, roughness: .4 }), F = (n, w = 900) => `${w} ${n}px "Noto Sans KR",sans-serif`;
  M.sign = lit(pic(1040, 196, (g, w, h) => {
    g.fillStyle = '#1d2733'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc91f'; g.beginPath(); g.roundRect(34, 28, 140, 140, 22); g.fill(); g.fillStyle = '#161b22'; g.font = F(118); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 104, 104);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = F(104); g.fillText('판교역', 216, 84); g.font = F(38, 700); g.fillStyle = '#cfd8e2'; g.fillText('Pangyo Station', 220, 160); g.font = F(38, 700); g.textAlign = 'right'; g.fillText('신분당선 · 경강선', w - 36, 160); g.fillText('나가는 곳 Exit 1', w - 36, 60);
  }), .5);
  M.num = lit(pic(256, 282, (g, w, h) => { g.fillStyle = '#ffc91f'; g.fillRect(0, 0, w, h); g.fillStyle = '#161b22'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = F(190); g.fillText('1', w / 2, 118); g.font = F(44); g.fillText('판교역', w / 2, 246); }), .4);
  // granite in blocks 1.1 m long: speckled, a dark joint at each end
  M.granite = std(0xffffff, { roughness: .82, map: pic(256, 256, (g, w, h) => { const r = lcg(33), d = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 150 + (r() - .5) * 46 + (r() < .06 ? -48 : 0) + Math.sin(i % w / w * 6.28) * 4; d.data[i * 4] = v; d.data[i * 4 + 1] = v - 1; d.data[i * 4 + 2] = v - 5; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); g.fillStyle = 'rgba(40,38,36,.75)'; g.fillRect(0, 0, 2, h); }) });
  M.granite.map.wrapS = M.granite.map.wrapT = THREE.RepeatWrapping; M.granite.map.repeat.set(1 / 1.1, 1 / 1.1);
  M.stairs = new THREE.MeshStandardMaterial({ roughness: .9, map: pic(128, 512, (g, w, h) => { for (let i = 0; i < 16; i++) { const k = Math.pow(1 - i / 16, 1.7), y = i / 16 * h, c = v => Math.round(v * (.1 + .8 * k)); g.fillStyle = `rgb(${c(196)},${c(190)},${c(180)})`; g.fillRect(0, y, w, h / 16); g.fillStyle = `rgba(0,0,0,${.25 + .3 * (1 - k)})`; g.fillRect(0, y + h / 32, w, h / 32); g.fillStyle = `rgba(224,178,58,${k})`; g.fillRect(0, y, w, 4); } }) });
  ST = styles();
  const big = ['band', 'fin', 'grid', 'bronze'];   // the four on the square
  TOWERS.forEach((t, k) => {
    const near = Math.abs(t[0]) < 130 && t[2] > 60 && k < 4, office = t[0] > 500, front = near || office || Math.abs(t[1]) < 60, st = ST[near ? big[k] : office ? (k % 2 ? 'dark' : 'fin') : ['dark', 'grid', 'fin', 'band', 'bronze'][(k * 7) % 5]];
    let half = 0; for (let i = 1; i < t[3].length; i += 2) half = Math.max(half, Math.abs(t[3][i]));
    PIECES.push({ d: CO.S(t[0]) - half, make: () => { const o = tower(t, k, st, front, near); if (near) o.g.userData.span = half + 170; return o; } });
  });
  PIECES.push({ d: CO.S(-164) - 8, make: () => sideStreet(-164, [[4.6, 70], [-60, -13.5]]) }, { d: CO.S(-138), make: squarePiece }, { d: CO.S(-98), make: ringPiece }, { d: CO.S(-17), make: ribbonPiece }, { d: CO.S(-13), make: exitPiece }, { d: CO.S(326), make: waterPiece }, { d: CO.S(520) - 8, make: () => sideStreet(520, [[-60, -13.5]]) });
  return PIECES;
}
