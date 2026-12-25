/* The way the ride starts on: the square at 판교역 exit 1 with its towers and ring walkway, the two streets across it, the bridge over
   the 운중천, the boardwalk over the 봇들저류지 and the offices behind it. Outlines and heights come from OpenStreetMap (js/station.js);
   the fronts are our own (js/facade.js), the ring and its arm over the way stand in js/landmark.js. No name or sign of any real company appears.
   Places here are in s, metres past exit 1 along the way (js/course.js: S(s) is the course distance), x to the right of the way. */
import * as THREE from 'three';
import * as CO from './course.js';
import * as CITY from './city.js';
import * as ACT from './actors.js';
import { TOWERS, POND } from './station.js';
import { Build, ring, flat, uniforms as U } from './facade.js';
import * as FC from './facade.js';
import * as LM from './landmark.js';
import * as KIT from './squarekit.js';
import * as NM from './names.js';
export { Build, ring, flat, U as uniforms };

const { C, mesh, labelMesh } = CITY, Y = CO.SLAB, WATER = .3, LAWN = .5;
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
let M = null, MOB = false;

// a group that goes into the street as it is: already few meshes, its geometry its own
const group = span => { const g = new THREE.Group(); g.userData.own = 1; g.userData.baked = 1; g.userData.span = span; return g; };

/* ---------- water ---------- */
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
	vec3 bed = mix( vec3( .03, .048, .03 ), vec3( .066, .078, .046 ), wn( vMU * .13 ) ) * ( uDay * 1.3 + .04 );
	totalEmissiveRadiance = mix( bed, sky * vec3( .62, .66, .62 ), F ) + vec3( .9, .7, .45 ) * uNight * F * .06; }`);
  };
  m.customProgramCacheKey = () => 'pzwater'; return m;
}
// the light the glass answers to, set each frame: day 0..1, night 0..1, the sky at the horizon and overhead
export function light(day, night, haze, zen, sun) { if (M && M.pave) { const k = 1 - .42 * night; M.pave.color.setScalar(k); M.paveDark.color.set(0xa3a09a).multiplyScalar(k); }   // pale stone: by the lamps at night it must not outshine the shop fronts
  if (sun) U.uSun.value.copy(sun); U.uDay.value = day; U.uNight.value = night; U.uHaze.value.copy(haze); U.uZen.value.copy(zen); }
/* ---------- the towers round the square (js/facade.js) ---------- */
function tower(t, k, fam, rich, split, word) {
  const [s, x, h, f] = t; let half = 0; for (let i = 1; i < f.length; i += 2) half = Math.max(half, Math.abs(f[i]));
  const g = FC.office(f, h, k + 40, fam, { rich, road: [-Math.sign(x), 0], split: split ? Math.sign(x) * 14 : null, ends: !split && !(s > 100 && s < 200) }); g.position.set(x, 0, 0);
  const m = split ? Math.sign(x) * 14 : 0; if (h > 17 && (rich || split)) NM.put(g, split ? f.map((v, i) => i % 2 ? v * .74 : m + (v - m) * .74) : f, h, word, { road: [-Math.sign(x), 0], rider: [0, 1], mob: MOB });   // a letter, high on its wall
  g.userData.tower = k + 1; g.userData.span = half; return { g, d0: CO.S(s), half };
}

// what the town seen from the air (js/skycity.js) needs so that the fall out of the sky ends in the place it was heading for. x: metres
// east of the way, n: metres along it. The four towers on the square and the ring are drawn from the air as they are (layer 1)
const airWear = [];
export const fromAir = {
  own: p => p[1] < 100, slab: k => k === 5,   // the map has the ring walkway as one great block 60 m high
  wear(p) { let x = 0, n = 0, best = 0, bd = 30; for (let i = 0; i < p.length; i += 2) { x += p[i] * 2 / p.length; n += p[i + 1] * 2 / p.length; } TOWERS.forEach((t, k) => { const d = Math.hypot(t[1] - x, t[0] - n); if (d < bd) { bd = d; best = airWear[k]; } }); return best; },
  shade: LM.shade,
  ground(g) {   // the square's paving, its bands of dark granite and the yellow line
    g.fillStyle = '#c4c1b9'; g.fillRect(-118, -138, 250, 233); g.fillRect(-60, 109, 120, 189); g.fillStyle = '#8a8781';
    for (let s = -126; s < 298; s += 12) if (Math.abs(s - 102) > 8) g.fillRect(-60, s - .225, 120, .45);
    for (const x of [-16, -4.2, 4.2, 16]) { g.fillRect(x - .15, -138, .3, 233); g.fillRect(x - .15, 109, .3, 189); } g.fillStyle = '#d8ac2c'; g.fillRect(-5.3, -138, .5, 233); g.fillRect(-5.3, 109, .5, 189);
  }
};

/* ---------- the square ---------- */
// paving from s0 to s1 (y: its height), with gaps for the streets across
function paving(g, s0, s1, sRef, x0 = -170, x1 = 170) {
  const b = new Build(); b.rect(x0, x1, -(s1 - sRef), -(s0 - sRef), Y, 6); const m = b.mesh(M.pave); g.add(m); return m;
}
const STREETS = [{ s: 102, w: 13 }, { s: 306, w: 15 }];
export const streetAt = s => STREETS.some(q => Math.abs(s - q.s) < q.w / 2 + 2);
// raised beds out on the square, well beside the way: [s, x, half their length along the way, half their width]
const BEDS = [[-118, -15, 5.5, 2.6], [-118, 15, 5.5, 2.6], [-118, -28, 5.5, 3.4], [-118, 28, 5.5, 3.4], [-12, 23, 8, 2.8], [64, 19, 7, 2.8], [64, -18, 7, 2.8], [80, 29, 6, 3.6], [80, -29, 6, 3.6], [156, 26, 12, 3.4], [184, 26, 11, 3.4], [206, -22, 6, 3.2], [206, 26, 6, 3.2], [276, -20, 9, 3], [282, -34, 9, 4], [320, -18, 3.4, 5], [320, 18, 3.4, 5]].filter(b => [-1, 0, 1].every(k => LM.clear(b[1], b[0] + k * b[2], b[3] + 1)));
export const inBed = (x, s, m = .6) => BEDS.some(b => Math.abs(s - b[0]) < b[2] + m && Math.abs(x - b[1]) < b[3] + m);
// round planters with a tree each: [s, x, how wide, the tree's size]; and racks for bicycles: [s, x, how many fours]
const ROUND = [[-104, -9.5, 1.7, 1.05], [-98, 12.5, 1.9, 1.15], [-78, -12, 2, 1.2], [-66, 21, 1.8, 1], [-52, -19, 2, 1.15], [-40, 17.5, 1.8, 1.1], [-34, -24, 1.7, 1], [12, -15, 1.9, 1.1], [30, 20, 1.8, 1.05], [34, -22, 2, 1.2], [48, -13.5, 1.7, 1], [50, 14, 1.9, 1.1]];
const RACKS = [[-23, 15.5, 2], [-22, -14, 1], [40, 10.2, 2], [86, -12.5, 2]];
// the seats with a tree in them along both sides of the way: is there one at s, on side e?
const SEAT = { x: 9.6, r: 1.6, s0: -20, s1: 322, step: 13 }, seatAt = (s, e) => s >= 60 && !STREETS.some(q => Math.abs(s - q.s) < q.w / 2 + 4) && LM.clear(e * SEAT.x, s, 5);
const SEATS = []; for (let s = SEAT.s0; s < SEAT.s1; s += SEAT.step) for (const e of [-1, 1]) if (seatAt(s, e)) { SEATS.push([s, e * SEAT.x, SEAT.r]); if (Math.round(s) % 2) SEATS.push([s + 6.5, e * 6.4, .4]); }   // and the lamps between them (with room enough that nobody's step misses one)
const POSTS = [-150 + 14, 93, 111, 296, 316];   // the rows of posts at the streets, one every two metres
export const inRound = (x, s, m = .5) => Math.abs(x) < 14.2 + m && POSTS.some(p => Math.abs(s - p) < .3 + m) || ROUND.some(b => Math.hypot(s - b[0], x - b[1]) < b[2] + m) || SEATS.some(b => Math.hypot(s - b[0], x - b[1]) < b[2] + m) || RACKS.some(b => Math.abs(x - b[1]) < 1 + m && Math.abs(s - b[0]) < b[2] * 1.5 + m);
// no ground to stand on: the river, the pond (js/station.js), the banks down to them and to the road. And how high the park's ground is beside the way
export const wet = (x, s) => {
  if (s > 324 && s < 375 || s > 492 && s < 507 || LM.basinAt(x, s, .3)) return true; if (s < 404 || s > 492) return false; let c = false;
  for (let i = 0, j = POND.length - 2; i < POND.length; j = i, i += 2) { const a = POND[i], b = POND[i + 1], u = POND[j], v = POND[j + 1], q = Math.max(0, Math.min(1, ((x - a) * (u - a) + (s - b) * (v - b)) / ((u - a) ** 2 + (v - b) ** 2))); if (Math.hypot(a + (u - a) * q - x, b + (v - b) * q - s) < 1.2) return true; if (b > s !== v > s && x < (u - a) * (s - b) / (v - b) + a) c = !c; }
  return c;
};
export const floorAt = s => s > 324 && s < 507 ? LAWN : null;
// within m metres of a tower's wall, or inside it
const WALLS = TOWERS.map(([s, x, , f]) => { const p = []; let far = 0; for (let i = 0; i < f.length; i += 2) { p.push([x + f[i], s - f[i + 1]]); far = Math.max(far, Math.hypot(f[i], f[i + 1])); } return { s, x, p, far }; });
export const inTower = (x, s, m = .5) => WALLS.some(w => {
  if (Math.hypot(x - w.x, s - w.s) > w.far + m) return false; let inside = false;
  for (let i = 0, j = w.p.length - 1; i < w.p.length; j = i++) {
    const [ax, as] = w.p[i], [bx, bs] = w.p[j]; if (as > s !== bs > s && x < (bx - ax) * (s - as) / (bs - as) + ax) inside = !inside;
    const ux = bx - ax, us = bs - as, t = Math.max(0, Math.min(1, ((x - ax) * ux + (s - as) * us) / (ux * ux + us * us || 1))); if (Math.hypot(ax + ux * t - x, as + us * t - s) < m) return true;
  }
  return inside;
});
function sitter(x, y, yaw, k) { const o = new THREE.Object3D(); o.position.set(x, y, 0); o.userData.prop = { k: 'pmSit' + Math.floor(k * (MOB ? 3 : 4)), items: [[0, 0, 0, yaw]], c: [0, 1, 0], r: 1, far: MOB ? 60 : 110 }; return o; }
function squarePiece() {
  const s0 = -138, g = group(330 + 130), z = s => -(s - s0), dark = new Build(), st = new Build(), tac = new Build(), road = new Build(), wh = new Build();
  let a = s0; for (const q of STREETS) { paving(g, a, q.s - q.w / 2, s0); a = q.s + q.w / 2; } paving(g, a, 326, s0);
  // the front edge: a low granite wall, broken by the ramp the way comes up on
  for (const [xa, xb] of [[-170, -4], [4, 170]]) st.box((xa + xb) / 2, 0, Y + .02, z(s0) + .2, (xb - xa) / 2, .2);
  // bands of dark granite across the square and along the way, and the yellow guiding line people who cannot see follow
  for (let s = -126; s < 326; s += 12) if (!STREETS.some(q => Math.abs(s - q.s) < q.w / 2 + 1)) dark.rect(-60, 60, z(s + .225), z(s - .225), Y + .006, 6);
  for (const x of [-4.2, 4.2, -16, 16]) { let c = s0; for (const q of [...STREETS, { s: 326, w: 0 }]) { dark.rect(x - .15, x + .15, z(q.s - q.w / 2), z(c), Y + .008, 6); if (x === -4.2) tac.rect(x - 1.1, x - .8, z(q.s - q.w / 2), z(c), Y + .012, .3); c = q.s + q.w / 2; } }
  for (const q of STREETS) {   // the streets across, on the level of the square, a wide zebra where the way goes over
    road.rect(-170, 170, z(q.s + q.w / 2), z(q.s - q.w / 2), Y - .03, 5);
    for (let x = -4.6; x < 4.6; x += 1.15) wh.rect(x, x + .6, z(q.s + 2.6), z(q.s - 2.6), Y - .018);
    for (const e of [-1, 1]) { wh.rect(e > 0 ? 7 : -170, e > 0 ? 170 : -7, z(q.s + .1), z(q.s - .1), Y - .018); wh.rect(e * 7 - .2, e * 7 + .2, z(q.s + (e > 0 ? q.w / 2 - .4 : 0)), z(q.s - (e > 0 ? 0 : q.w / 2 - .4)), Y - .018); }
    for (const e of [-1, 1]) st.box(0, Y - .1, Y + .012, z(q.s + e * (q.w / 2 + .12)), 170, .12);
  }
  const ramp = rampPiece(-150, -138, s0); g.add(ramp);
  g.add(dark.mesh(M.paveDark), st.mesh(M.stone), tac.mesh(M.tactile), road.mesh(M.asphalt), wh.mesh(M.paint));
  // stone seats that are also planters, a tree in each; slim lamps between them
  const ex = [], seat = new Build(), soil = new Build(), pole = new Build(), sits = [], r = lcg(91);
  for (let s = SEAT.s0; s < SEAT.s1; s += SEAT.step) for (const e of [-1, 1]) {
    if (STREETS.some(q => Math.abs(s - q.s) < q.w / 2 + 4) || s < 14) continue; const big = 1 + r() * .15; if (!seatAt(s, e)) continue;   // the view of the arm over the way stays open; the number is drawn all the same, or everyone after it stands elsewhere
    const x = e * SEAT.x; KIT.drum(seat, soil, x, Y, Y + .48, z(s), SEAT.r, .42, MOB ? 14 : 20); sits.push([x, s, 1.42]);
    const t = CITY.tree(x, big, undefined, false, false); t.position.y = Y + .4; ex.push([t, z(s)]);
    if (Math.round(s) % 2) { const px = e * 6.4, pz = z(s + 6.5); pole.box(px, Y, Y + 5.2, pz, .06, .06); pole.box(px - e * .35, Y + 5.12, Y + 5.2, pz, .42, .09, 1, 0, true); }
  }
  for (const s of POSTS) for (let x = -14; x <= 14; x += 2) if (Math.abs(x) > 3.9) { pole.box(x, Y, Y + .85, z(s), .09, .09); }
  // more of them out on the open square, off the way so that the arm over it stays in sight; racks of bicycles by the way out of the station
  const shrub = [], k3 = lcg(1203); for (const [s, x, R, big] of ROUND) { if (!LM.clear(x, s, R + 1) || inBed(x, s, R + .5)) continue; KIT.drum(seat, soil, x, Y, Y + .5, z(s), R, .42, MOB ? 14 : 20); sits.push([x, s, R - .18]); const t = CITY.tree(x, big, Math.floor(k3() * 3), false, false); t.position.y = Y + .4; ex.push([t, z(s)]); for (let i = 0; i < 5; i++) { const a = i * 1.257 + k3() * .5; shrub.push([x + Math.cos(a) * (R - .8), z(s) + Math.sin(a) * (R - .8), .24 + k3() * .1, a]); } }
  for (const [s, x, n] of RACKS) { KIT.hoops(pole, x, Y, z(s), n * 4); for (let k = 0; k < n; k++) { const o = new THREE.Object3D(); o.position.set(x, Y, 0); o.userData.prop = { k: 'pubbike', items: [0, 1, 2, 3].filter(() => k3() < .8).map(i => [.12, 0, (i - 1.5) * .72, Math.PI / 2 * Math.sign(x) + (k3() - .5) * .1]), c: [0, .72, 0], r: 1.9, far: MOB ? 60 : 95 }; ex.push([o, z(s) + (k - (n - 1) / 2) * 2.88]); } }
  g.add(seat.mesh(M.stone, true), soil.mesh(C.soil), pole.mesh(C.darkMetal, true));
  // the raised beds: a granite rim one can sit on, grasses and low shrubs, three or four trees
  const rims = [];
  { const F = CITY.flora(), q = lcg(407), rim = new Build(), bed = new Build(), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sh = [];
    for (const [s, x, hs, hx] of BEDS) {
      for (const e of [-1, 1]) { rim.box(x + e * (hx - .22), Y, Y + .46, z(s), .22, hs); rim.box(x, Y, Y + .46, z(s) + e * (hs - .22), hx - .44, .22); } bed.rect(x - hx + .4, x + hx - .4, z(s) - hs + .4, z(s) + hs - .4, Y + .4, 3);
      const put = (n, f) => { for (let i = 0; i < n; i++) f(x + (q() - .5) * 2 * (hx - .75), z(s) + (q() - .5) * 2 * (hs - .75)); }, A = hs * hx * 4;
      put(A * (MOB ? .9 : 2), (a, b) => { const v = .7 + q() * .35; F.tuft(a, Y + .36, b, .5 + q() * .4, .3 + q() * .42, q() < .14 ? 4 + Math.floor(q() * 2) : Math.floor(q() * 4), [v * .9, v, v * .72], q() * 3.14, (q() - .5) * .2); });
      put(A * .16, (a, b) => sh.push([a, b, .3 + q() * .16, q() * 6.28]));
      const n = Math.max(2, Math.round(hs / 2.6)); for (let i = 0; i < n; i++) { const t = CITY.tree(x + (q() - .5) * (hx - 1.6), .95 + q() * .2, Math.floor(q() * 3), Math.abs(x) > 25, false); t.position.y = Y + .3; ex.push([t, z(s) + ((i + .5) / n - .5) * 2 * (hs - 1) + (q() - .5)]); }
      for (const e of [-1, 1]) for (let v = -hs + 1.2; v < hs - 1; v += 1.9) rims.push([x + e * (hx - .16), s + v, e * Math.PI / 2]);
    }
    for (const [x, zz, k, a] of shrub) sh.push([x, zz, k, a]);
    const im = new THREE.InstancedMesh(CITY.crown(3), C.hedge, sh.length); sh.forEach(([a, b, k, ry], i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(a, Y + .3 + k * .9, b), qt.setFromAxisAngle(up, ry), new THREE.Vector3(k, k * .75, k)))); im.computeBoundingSphere(); im.castShadow = !MOB; im.receiveShadow = true; im.customDepthMaterial = C.hedge.userData.depth; CITY.crown(3).userData.shared = 1;
    const fl = F.done(); if (fl) g.add(fl); g.add(rim.mesh(M.granite, true), bed.mesh(C.soil), im); }
  // people sitting on the rims, looking out: the figures of the cafe street's terraces (js/promenade.js)
  { const q = lcg(88), spot = [...rims.filter(() => q() < .3), ...sits.flatMap(([x, s, R]) => Array.from({ length: 1 + Math.floor(q() * 3) }, () => q() * 6.283).filter((a, i, l) => l.every((b, j) => j >= i || Math.abs(Math.sin((a - b) / 2)) > .3)).map(a => [x + Math.cos(a) * R, s - Math.sin(a) * R, Math.atan2(Math.cos(a), Math.sin(a))]))];
    for (const [x, s, yaw] of spot) ex.push([sitter(x, Y + .03, yaw, q()), z(s)]); }
  // people about, and cars waiting at the crossings
  const who = [];
  for (let i = 0; i < 34; i++) { const s = -28 + r() * 345, e = r() < .5 ? -1 : 1; if (STREETS.some(q => Math.abs(s - q.s) < q.w / 2 + 2)) continue; const w = { s, x: e * (r() < .5 ? 5.1 + r() * 1 : 11.8 + r() * 9), walk: r() < .72, dir: r() < .5 ? 1 : -1, r: r() }; if ((Math.abs(w.x) < 9 || LM.clear(w.x, s, 2)) && !(w.walk ? BEDS.some(b => Math.abs(w.x - b[1]) < b[3] + .6) : inBed(w.x, s)) && !inRound(w.x, s, w.walk ? 1 : .5) && !(w.walk && Array.from({ length: 24 }, (_, k) => s - w.dir * k * 1.5).some(q => inBed(w.x, q, .5) || inRound(w.x, q) || inTower(w.x, q) || !LM.clear(w.x, q, 1.2)))) who.push(w); }   // the line they walk is clear as far as they come
  for (const [s, x, q] of [[-6, -6.4, 1.3], [-8.5, -7.3, 2.6], [-13, 5.6, -1.6], [-22, -9.5, .4], [-23, -10.4, 2.2]]) who.push({ s, x, walk: false, turn: q, r: .3 });
  const cars = []; for (const q of STREETS) for (const [e, lane] of [[1, 1], [-1, -1]]) for (let i = 0; i < 3; i++) if (i < 1 || r() < .6) cars.push({ s: q.s + lane * q.w / 4, x: e * (10.4 + i * 6.6), yaw: e > 0 ? Math.PI / 2 : -Math.PI / 2 });
  return { g, d0: CO.S(s0), extra: ex, who, cars };
}
// the slope the way takes on and off the square: as wide as the way, following the course's own height
function rampPiece(s0, s1, ref, w = 4) {
  const b = new Build(); for (let s = s0; s < s1; s++) { const ya = CO.py(CO.S(s)) + .005, yb = CO.py(CO.S(s + 1)) + .005, za = -(s - ref), zb = za - 1; b.quad([-w, ya, za], [w, ya, za], [w, yb, zb], [-w, yb, zb], [0, 1, 0], [-w / 6, s / 6, w / 6, s / 6, w / 6, (s + 1) / 6, -w / 6, (s + 1) / 6]); }
  return b.mesh(M.pave);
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
  { const za = -hd - 1.3, zb = hd + .25, on = (t, x0, x1, u, v, y) => t.quad([x0, ry(v) + y, v], [x1, ry(v) + y, v], [x1, ry(u) + y, u], [x0, ry(u) + y, u], [0, 1, 0]);   // seen from above: panes let into the roof, dark joints between its sheets, a gutter at its low end
    for (let i = 0; i < 4; i++) { const u = za + (zb - za) * (i + .12) / 4, v = za + (zb - za) * (i + .88) / 4; for (const e of [-1, 1]) on(gl, e * hw * .5 - hw * .36, e * hw * .5 + hw * .36, u, v, .292); }
    for (let i = 0; i <= 4; i++) { const u = za + (zb - za) * i / 4; on(ed, -hw - .3, hw + .3, u - .02, u + .02, .287); } for (const x of [-hw - .02, 0, hw + .02]) on(ed, x - .02, x + .02, za, zb, .288); }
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
const VIEW = [{ e: 1, a: 428, b: 440, out: 5.2 }, { e: -1, a: 462, b: 472, out: 4.6 }];   // platforms to look out from, beside the deck
function deckPiece(s0, s1, hw, ref) {   // boards across with a rail and a kerb each side, on posts, following the course's height
  const T = { top: new Build(), wood: new Build(), wire: new Build() }, y = s => CO.py(CO.S(s)) + .004, who = []; KIT.deck(T, { s0, s1, hw, ref, y, open: VIEW.map(v => [v.e, v.a + 1, v.b - 1]) }); for (const v of VIEW) who.push(...KIT.platform(T, { ...v, hw, ref, y }));
  return { T, who, y, meshes: () => [T.top.mesh(M.planks, true), T.wood.mesh(M.kit, true), T.wire.mesh(M.railBar)] };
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
      if (Math.abs(x) < 70 && Math.sin(x * .16 + zz * .11) > -.62) { const thick = .6 + .4 * Math.sin(x * .33 - zz * .2); for (let k = 0; k < (MOB ? 5 : 10) * thick; k++) {   // reeds stand out from the edge, two or three metres of them
        const w = r() * (1.4 + 1.8 * thick), v = .62 + r() * .4, dry = r() < .22, rx = x + uz * w + (r() - .5) * .9, rz = zz - ux * w + (r() - .5) * .9; if (Math.abs(rx) < 3.6) continue;
        F.tuft(rx, WATER - .08, rz, .7 + r() * .6, 1.05 + r() * 1.05, dry ? 6 : Math.floor(r() * 4), dry ? [v, v * .96, v * .74] : [v * .62, v * .84, v * .42], r() * 3.14, (r() - .5) * .24); } } }
  }
  for (let i = 0; i < (MOB ? 260 : 560); i++) { const s = 374 + r() * 31, x = (r() - .5) * 90; if (Math.abs(x) < 3.6) continue; const v = .75 + r() * .35; F.tuft(x, LAWN, z(s), .5 + r() * .5, .26 + r() * .4, r() < .12 ? 4 + Math.floor(r() * 2) : Math.floor(r() * 4), [v * .98, v, v * .82], r() * 3.14, (r() - .5) * .16); }
  const poly = P.map(p => [p.x, p.y]), inside = (x, s) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [u, v] = poly[j]; if ((b > s) !== (v > s) && x < (u - a) * (s - b) / (v - b) + a) c = !c; } return c; };
  const deck = deckPiece(326, 496, 2.7, s0), cat = [], q9 = lcg(431), onView = (x, s, m) => VIEW.some(v => x * v.e > 0 && Math.abs(x) < 3.05 + v.out + m && s > v.a - m && s < v.b + m);
  // close to the deck on both sides: reeds and bulrushes out of the water, as high as its rail and here and there above it, with open places to
  // look through; on the lawn between river and pond tall grass and flowers
  for (let s = 329; s < 495; s += MOB ? .42 : .22) for (const e of [-1, 1]) {
    const x = e * (3.42 + q9() * q9() * 3.8), wet = s < 370 || inside(x, s), n = Math.sin(s * .19 + e * 1.7) + .7 * Math.sin(s * .073 + e * 2.9), v = .62 + q9() * .4, up = deck.y(s) + 1.02; if (onView(x, s, .5)) continue;
    if (wet && n > -1.2) { const y = WATER - .1, h = (up - y) * (1.02 + q9() * .56) * (.9 + .16 * Math.min(1, n)), dry = q9() < .2; F.tuft(x, y, z(s), .75 + q9() * .5, h, dry ? 6 : Math.floor(q9() * 4), dry ? [v, v * .96, v * .74] : [v * .62, v * .86, v * .42], q9() * 3.14, (q9() - .5) * .22); if (n > .1 && q9() < (MOB ? .3 : .42)) cat.push([x + (q9() - .5) * .8, y, z(s) + (q9() - .5) * .5, (up - y) * (.95 + q9() * .32), q9() * .2]); }
    else if (!wet && q9() < .8) F.tuft(x, LAWN - .02, z(s), .55 + q9() * .4, .4 + q9() * .7, q9() < .3 ? 4 + Math.floor(q9() * 2) : Math.floor(q9() * 4), [v * .95, v, v * .72], q9() * 3.14, (q9() - .5) * .2);
  }
  deck.T.wood.tint('#ffffff'); KIT.cattails(deck.T.wood, cat.filter(c => Math.abs(c[0]) > 3.35), q9); for (const [x, s, yaw, k, up] of [[9.6, 421, 2.2, 1.05, 1], [-6.4, 446, .7, 1, 0], [-10.5, 478, -1.2, 1.1, 1], [12.4, 452, -2.4, 1, 1], [7.2, 347, 1.4, 1, 0]]) KIT.heron(deck.T.wood, x, WATER - .16, z(s), yaw, k, up);
  { const f = F.done(); if (f) g.add(f); }
  { // lily pads, in rafts off the reeds and close along the deck; here and there one in flower
    const pad = new THREE.CircleGeometry(.24, 9, .25, 5.9).rotateX(-Math.PI / 2), L = [], q = lcg(77);
    for (let k = 0; k < 26; k++) { const cx = (q() - .5) * 96, cs = 408 + q() * 80; for (let i = 0, n = (MOB ? 9 : 18) * (.5 + q()); i < n; i++) { const a = q() * 6.28, m = Math.sqrt(q()) * 3.4, x = cx + Math.cos(a) * m, s = cs + Math.sin(a) * m; if (Math.abs(x) > 3.7 && inside(x, s)) L.push([x, z(s), .7 + q() * .9, q() * 6.28, q()]); } }
    for (let k = 0; k < 22; k++) { const cx = (k % 2 ? 1 : -1) * (5 + q() * 3.5), cs = 408 + (k + q()) / 22 * 80; for (let i = 0, n = (MOB ? 8 : 15) * (.6 + q() * .8); i < n; i++) { const a = q() * 6.28, m = Math.sqrt(q()) * 2.4, x = cx + Math.cos(a) * m, s = cs + Math.sin(a) * m * 1.5; if (Math.abs(x) > 3.4 && inside(x, s) && !onView(x, s, 0)) L.push([x, z(s), .7 + q() * .9, q() * 6.28, q()]); } }
    const im = new THREE.InstancedMesh(pad, new THREE.MeshStandardMaterial({ roughness: .55, side: THREE.DoubleSide }), L.length), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    L.forEach(([x, zz, k, ry, t], i) => { im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, WATER + .015 + t * .012, zz), qt.setFromAxisAngle(up, ry), new THREE.Vector3(k, 1, k))); im.setColorAt(i, t > .95 ? c.setRGB(.72, .36, .44) : c.setRGB(.045 + t * .06, .13 + t * .08, .03 + t * .02)); }); im.computeBoundingSphere(); im.receiveShadow = true; g.add(im); }
  g.add(bank.mesh(M.lawn), wt.mesh(M.water, false, true), st.mesh(M.rock, true)); for (const m of deck.meshes()) g.add(m);
  g.add(rampPiece(496, 506, s0, 3.6));
  { const e = new Build(); for (const q of [-1, 1]) e.quad([q > 0 ? 3.6 : -170, LAWN, z(494)], [q > 0 ? 170 : -3.6, LAWN, z(494)], [q > 0 ? 170 : -3.6, .02, z(505)], [q > 0 ? 3.6 : -170, .02, z(505)], [0, 1, 0], [0, 0, 28, 0, 28, 2, 0, 2]); g.add(e.mesh(M.lawn)); }
  const ex = [], tr = (x, s, k, y = LAWN - .1) => { const t = CITY.tree(x, k, undefined, Math.abs(x) > 34, false); t.position.y = y; ex.push([t, z(s)]); };
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) tr(e * (7 + i * 7.5 + r() * 3), 377 + r() * 24, 1 + r() * .3);
  for (let i = 0; i < 10; i++) for (const e of [-1, 1]) tr(e * (9 + i * 8 + r() * 3), 491.5 + r() * 2, 1 + r() * .3);
  const who = []; for (let i = 0; i < 9; i++) { const e = r() < .5 ? -1 : 1; who.push({ s: 376 + r() * 26, x: e * (5 + r() * 13), walk: r() < .5, dir: r() < .5 ? 1 : -1, y: LAWN, r: r() }); }
  for (const [x, s, yaw, sits] of deck.who) sits ? ex.push([sitter(x, deck.y(s) - .03, yaw, r()), z(s)]) : who.push({ s, x, walk: false, turn: yaw, y: deck.y(s), r: r() });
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
  MOB = mob; const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o }), cl = set => { const o = {}; for (const k in set) { const t = set[k].clone(); if (set[k].image) t.needsUpdate = true; else set[k].userData.clones.push(t); t.wrapS = t.wrapT = THREE.RepeatWrapping; o[k] = t; } return o; };
  const pave = KIT.slabs(mob);   // small pale granite slabs, .6 x .3 m
  M = {
    pave: uneven(new THREE.MeshStandardMaterial({ ...pave, roughness: .82 }), 1), paveDark: uneven(new THREE.MeshStandardMaterial({ ...pave, color: 0xa3a09a, roughness: .8 }), 1),
    asphalt: uneven(new THREE.MeshStandardMaterial({ ...cl(tex.asphalt), color: new THREE.Color(1.4, 1.4, 1.4) }), 0), lawn: uneven(new THREE.MeshStandardMaterial({ ...cl(tex.grass), color: 0xdce4d2 }), 2), deck: new THREE.MeshStandardMaterial({ ...cl(tex.planks), color: 0xc9b9a4 }), planks: new THREE.MeshStandardMaterial({ ...KIT.planks(mob), roughness: .86, envMapIntensity: .6, vertexColors: true }), kit: std(0xffffff, { vertexColors: true, roughness: .78 }),
    stone: std(0xc2b7a4, { roughness: .7 }), rock: std(0x8d8a82, { roughness: .95 }), white: std(0xeef0f1, { roughness: .35, metalness: .1 }), tactile: std(0xe0b23a, { roughness: .75 }), paint: std(0xe9e9e4, { roughness: .7 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xcfe3ea, roughness: .05, metalness: .1, transparent: true, opacity: .24, side: THREE.DoubleSide, depthWrite: false }), railBar: std(0xb9bec4, { roughness: .35, metalness: .85, side: THREE.DoubleSide }),
    water: waterMat(), led: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1dc, emissiveIntensity: 1.1 }),
    steel: std(0xc6cace, { roughness: .28, metalness: .95 }), brushed: std(0xd3d6d9, { roughness: .24, metalness: 1, side: THREE.DoubleSide, envMapIntensity: 1.5 }), edge: std(0x4fae97, { roughness: .2, emissive: 0x1c4a40, emissiveIntensity: .35 }),
    pane: new THREE.MeshPhysicalMaterial({ color: 0xbfe0d8, roughness: .04, metalness: 0, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 })
  };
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
  FC.init(mob); LM.init({ mob, water: M.water, pave: new THREE.MeshStandardMaterial({ ...cl(tex.pavers), color: 0xd9907a, vertexColors: true, envMapIntensity: .6 }) });
  const big = ['navy', 'band', 'check', 'check'], wear = FC.dress(TOWERS.map((t, i) => ({ i, d: t[0], side: t[1] > 0 ? 1 : -1 })));   // the four on the square, and what the rest wear
  let named = 0; const words = [...'ABCD'].map(c => c + '동').concat([...'ABCD'].map(c => '연구동 ' + c), [1, 2, 3, 4].map(n => '업무동 ' + n), [1, 2, 3, 4].map(n => n + '관'));   // each name once: two buildings called the same stood in one picture
  TOWERS.forEach((t, k) => {
    const near = Math.abs(t[0]) < 130 && t[2] > 60 && k < 4, office = t[0] > 500, front = near || office || Math.abs(t[1]) < 60, st = near ? big[k] : wear.get(k);
    let half = 0; for (let i = 1; i < t[3].length; i += 2) half = Math.max(half, Math.abs(t[3][i])); airWear[k] = 1 + FC.FAMILIES.indexOf(st); const word = front && t[2] > 17 ? words[named++] : null;
    PIECES.push({ d: CO.S(t[0]) - half, make: () => { const o = tower(t, k, st, front, near && k < 2, word); if (near) { o.g.userData.span = half + 170; for (const m of o.g.children) m.layers.enable(1); } return o; } });
  });
  PIECES.push({ d: CO.S(-164) - 8, make: () => sideStreet(-164, [[4.6, 70], [-60, -13.5]]) }, { d: CO.S(-138), make: squarePiece }, { d: CO.S(-98), make: LM.ringPiece }, { d: CO.S(-17), make: ribbonPiece }, { d: CO.S(-13), make: exitPiece }, { d: CO.S(326), make: waterPiece }, { d: CO.S(520) - 8, make: () => sideStreet(520, [[-60, -13.5]]) }, ...LM.pieces());
  return PIECES;
}
