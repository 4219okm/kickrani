// The people of the town who never come into the rider's way: along both pavements, about the square, past the cafes, on the far bank of
// the stream. Each figure is one of the modelled people caught in four moments of a step, its triangles thinned out (js/thin.js); all who
// wear the same figure are one draw, and the shader blends from moment to moment, so a hundred people cost about ten draws.
// env.stage: where the coffee run's shots are taken (js/coffeerun.js) nobody walks through the picture.
// They stand and walk only where the rider can never be, clear of trees and furniture. Dice of their own: nothing here touches a ride's.
import * as THREE from 'three';
import * as PPL from './people.js';
import * as CO from './course.js';
import * as VALLEY from './streamway.js';
import * as TX from './tex.js';
import { thin } from './thin.js';
import { M } from './actors.js';
import { glide, RUN, WALK } from './carry.js';

const lerp = THREE.MathUtils.lerp, POSES = 4, CELL = 8, CAP = 40;
let KIND = null, shade = null, MOB = false, cells = [], next = 0, built = false;
export const stats = { n: 0, kinds: 0 };
// a figure in the moments of a clip, as one shape with four positions a point. fix(f, k, g): bends its bones further at moment k (js/tanfolk.js)
export function still(name, clip, keep, fix) {
  const f = PPL.folkFigure(name); if (!f) return null;
  const c = PPL.clip(clip), g = new THREE.Group(); f.root.scale.setScalar(f.tall); g.add(f.root);
  const mix = new THREE.AnimationMixer(f.root), act = mix.clipAction(c); act.play();
  const G0 = f.mesh.geometry, src = thin(G0, keep, .03).index.array, used = new Map(), idx = new Uint16Array(src.length), from = [];
  for (let i = 0; i < src.length; i++) { let j = used.get(src[i]); if (j === undefined) { j = from.length; used.set(src[i], j); from.push(src[i]); } idx[i] = j; }
  const geo = new THREE.BufferGeometry(), P = G0.attributes.position, v = new THREE.Vector3(), n = from.length;
  for (let k = 0; k < POSES; k++) {
    act.time = k / POSES * c.duration; mix.update(0); if (fix) { g.updateMatrixWorld(true); fix(f, k, g); } g.updateMatrixWorld(true); f.mesh.skeleton.update(); f.mesh.updateMatrixWorld(true);
    const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, from[i]); f.mesh.applyBoneTransform(from[i], v); v.applyMatrix4(f.mesh.matrixWorld).toArray(p, i * 3); }
    if (clip !== 'idle') { let x = 0, z = 0; for (let i = 0; i < n; i++) { x += p[i * 3]; z += p[i * 3 + 2]; } x /= n; z /= n; for (let i = 0; i < n; i++) { p[i * 3] -= x; p[i * 3 + 2] -= z; } }   // on the spot: the walk itself is the instance's
    geo.setAttribute(k ? 'pose' + k : 'position', new THREE.BufferAttribute(p, 3));
  }
  if (G0.attributes.uv) { const u = G0.attributes.uv, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = u.getX(from[i]); a[i * 2 + 1] = u.getY(from[i]); } geo.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); f.mesh.skeleton.dispose();
  return { geo, mat: f.mesh.material, dur: c.duration, tall: f.tall };
}
export function alive(mat) {   // the picture of the figure, its shape blended between the four moments. iStep: who it is (0..1), how many rounds of its clip it has done: counted by whoever moves it, so that it may go faster and slower
  const m = new THREE.MeshStandardMaterial({ map: mat.map, roughness: .9, metalness: 0, envMapIntensity: mat.envMapIntensity ?? 1 }); m.name = 'crowd';
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pose1, pose2, pose3; attribute vec2 iStep; flat varying float vWho;').replace('#include <begin_vertex>', `vWho = fract( iStep.x * 7.31 ); float stepW = fract( iStep.y ) * 4., stepF = fract( stepW );
      vec3 transformed = stepW < 1. ? mix( position, pose1, stepF ) : stepW < 2. ? mix( pose1, pose2, stepF ) : stepW < 3. ? mix( pose2, pose3, stepF ) : mix( pose3, position, stepF );`);
    // the same figure in other clothes: what is blue or violet on its picture is dyed navy, moss, stone, wine or left as it is
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nflat varying float vWho;').replace('#include <map_fragment>', `#include <map_fragment>
      { diffuseColor.rgb = diffuseColor.rgb * .92 + vec3( .034, .035, .038 ); vec3 c = diffuseColor.rgb; float hi = max( c.r, max( c.g, c.b ) ), sat = ( hi - min( c.r, min( c.g, c.b ) ) ) / max( hi, .001 ), y = dot( c, vec3( .3, .59, .11 ) );
        vec3 dye = vWho < .2 ? vec3( .42, .55, 1.05 ) : vWho < .4 ? vec3( .95, 1.05, .6 ) : vWho < .6 ? vec3( 1.7, 1.62, 1.5 ) : vWho < .75 ? vec3( 1.35, .5, .55 ) : vec3( .75, 1.05, 1.5 );
        diffuseColor.rgb = mix( c, dye * y * 1.25, .85 * smoothstep( .35, .6, sat ) * step( c.r * 1.1, c.b ) ); }`).replace('#include <lights_fragment_end>', PPL.FOLK_LIGHT); };
  m.customProgramCacheKey = () => 'crowd'; return m;
}
// [figure, clip, where]: w walks the pavements, s stands about, j runs along the stream
const CAST = [['office_m', 'walk', 'w'], ['office_f', 'walk', 'w'], ['casual_m2', 'walk', 'w'], ['casual_f', 'walk', 'w'], ['office_f2', 'idle', 's'], ['office_m2', 'idle', 's'], ['jog_f', 'run', 'j'], ['elder_m', 'walk', 'e'], ['office_m2', 'walk', 'w'], ['elder_f', 'walk', 'e'], ['casual_m', 'idle', 's'], ['jog_m', 'run', 'j'], ['office_f2', 'walk', 'w']];
export function init({ scene, mob }) {
  MOB = !!mob; KIND = [];
  for (const [name, clip, at] of CAST.slice(0, MOB ? 8 : 13)) {
    let s = null; try { s = still(name, clip, MOB ? .2 : .4); } catch (e) { console.warn('crowd', name, e); } if (!s) continue;
    const m = new THREE.InstancedMesh(s.geo, alive(s.mat), CAP), st = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 2), 2); st.setUsage(THREE.DynamicDrawUsage);
    s.geo.setAttribute('iStep', st); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.visible = false; m.name = 'crowd'; scene.add(m);
    KIND.push({ m, st, at, n: 0, dur: s.dur, pace: s.tall * (at === 'j' ? RUN : WALK) });   // pace: m/s at which its feet stand still where they tread
  }
  shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M.blob, CAP * 8); shade.frustumCulled = false; shade.renderOrder = 1; shade.count = 0; shade.visible = false; shade.name = 'crowd'; scene.add(shade); stats.kinds = KIND.length;
}
const some = (r, at) => { const l = KIND.filter(k => at.includes(k.at)); return l.length ? l[Math.floor(r() * l.length)] : null; };
/* who is out in one stretch of 8 m: { k figure, x, d, y, yaw, v (m/s along the way, + away from the rider's start), ph, s size, c colour }
   env.clear(x, d, r): no tree, post, bench or wall stands there, nor is it the riders' way */
function people(i, env) {
  const d0 = i * CELL, d = d0 + CELL / 2, w = CO.wrap(d), s = CO.segAt(d), out = [], r = TX.rng((Math.floor(w / CELL) * 7919 + 13) % 2147483647 || 1); r(); r();
  const day = 1 - .62 * env.night, hw = CO.phw(d), px = CO.px(d);
  // how far the line at x is clear to both sides of dd: at its ends they turn round. 0: not far enough to walk. (Felt along every .7 m: at 1.4 m a post could stand between two feels, and they went through it)
  const room = (x, dd) => { if (!env.clear(x, dd, .42)) return 0; let a = dd, b = dd; while (dd - a < 21 && env.clear(x, a - .7, .42)) a -= .7; while (b - dd < 21 && env.clear(x, b + .7, .42)) b += .7; return b - a < 7 ? 0 : [a, b]; };
  const put = (k, x, dd, yaw, v, y, low) => { if (!k) return; let d0 = dd, d1 = dd;
    if (v) { let q = 0; for (const e of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, 2.8, -2.8]) if (q = room(x + e, dd)) { x += e; break; } if (!q) return; [d0, d1] = q; }   // a little to the side where the line is not clear
    else if (!low && !env.clear(x, dd, .42)) return;
    const b = .86 + r() * .28; out.push({ k, x, d: dd, d0, d1, y, yaw, v, ph: r(), s: .95 + r() * .1, c: [b * (.96 + r() * .08), b, b * (.96 + r() * .08)] }); };
  const walk = (x, at, y, sp = 1) => { const k = some(r, at), dir = r() < .5 ? 1 : -1, v = dir * (k && k.at === 'j' ? 2.9 + r() * .7 : k && k.at === 'e' ? .8 + r() * .2 : 1.15 + r() * .35) * sp; put(k, x, d0 + r() * CELL, dir > 0 ? Math.PI : 0, v, y); if (r() < .3) { const q = some(r, at); if (q && q.at === k.at) put(q, x + (x > px ? .62 : -.62), out.length ? out[out.length - 1].d + .2 : d, dir > 0 ? Math.PI : 0, v, y); } };
  const group = (x, y, n) => { const dd = d0 + r() * CELL, a0 = r() * 6.28; for (let q = 0; q < n; q++) { const a = a0 + q / n * 6.28 + r() * .4, gx = x + Math.cos(a) * .62, gd = dd - Math.sin(a) * .62; put(some(r, 's'), gx, gd, Math.atan2(-Math.cos(a), -Math.sin(a)), 0, y); } };
  // someone who goes to and fro across, between x = a and b, clear of the riders' way
  const across = (a, b, y) => { const lo = Math.min(a, b), hi = Math.max(a, b), dd = d0 + r() * CELL, k = some(r, 'w'), dir = r() < .5 ? 1 : -1; for (let x = lo; x <= hi; x += .7) if (!env.clear(x, dd, .42)) return; const n = out.length; put(k, lerp(lo, hi, r()), dd, dir * Math.PI / 2, 0, y); if (out.length > n) Object.assign(out[n], { vx: dir * (1.15 + r() * .3), lo, hi }); };
  if (s.room) {   // a room of the free ride says itself who is about (js/rooms.js folk)
    for (const f of env.room(d0, d0 + CELL)) { if (r() > (f.p ?? 1) * day) continue; const k = some(r, f.at || (f.v || f.hi !== undefined ? 'w' : 's')), n = out.length; put(k, f.x + (r() - .5) * .3, f.d, f.yaw ?? (f.v ? f.v > 0 ? Math.PI : 0 : r() * 6.28), f.v || 0, f.y, f.low); if (f.hi !== undefined && out.length > n) { const dir = r() < .5 ? 1 : -1; Object.assign(out[n], { x: lerp(f.lo, f.hi, r()), yaw: dir * Math.PI / 2, vx: dir * (1.1 + r() * .3), lo: f.lo, hi: f.hi }); } }
    return out;
  }
  if (s.indoor || s.kind === 'door' || s.bridge) return out;
  if (s.pl) {   // the square and the pond park: people cross it on both sides of the riders' way
    if (s.deck) return out;
    const at = w - CO.S(0), sq = at > -140 && at < 320, y = env.floor(d);   // on the square itself they come and go in numbers, the thickest by the way down to the trains
    for (const e of [-1, 1]) { const x0 = px + e * (hw + 1.4), n = (sq ? (MOB ? 1.9 : 3) * (at > -70 && at < 60 ? 1.35 : 1) : MOB ? 1.1 : 1.7) * day; for (let q = 0; q < (sq ? 4 : 2); q++) if (r() < n / (sq ? 4 : 2)) walk(x0 + e * r() * r() * 24, 'wwe', y); if (r() < (sq ? .42 : .3) * day) group(x0 + e * (2 + r() * 14), y, 2 + Math.floor(r() * 3));
      if (sq && r() < (MOB ? .35 : .6) * day) across(x0 + e * 1.2, x0 + e * (12 + r() * 14), y);   // over the square, to and from the towers at its sides
      if ([93, 111, 297, 316].some(q => Math.abs(at - q) < CELL / 2)) for (let q = 0; q < 2; q++) if (r() < .8 * day) { const dir = at < 102 || at > 200 && at < 306 ? 1 : -1; put(some(r, 's'), x0 + e * (.6 + q * 1.1 + r() * .5), d, dir > 0 ? Math.PI : 0, 0, y); } }   // waiting to cross
    return out;
  }
  if (CO.inCafe(d, 4)) {   // the cafe street is thick with people, on both banks
    const [a, b] = env.foot(d); for (const [lo, hi] of [[a, px - hw - .7], [px + hw + .7, b]]) if (hi - lo > .5) { for (let q = 0; q < 2; q++) if (r() < .62 * day) walk(lo + r() * (hi - lo), 'we', env.promY(lo, d)); if (hi - lo > 1.8 && r() < .3 * day) group(lo + .8 + r() * (hi - lo - 1.6), env.promY(lo, d), 2 + Math.floor(r() * 2)); }
    return out;
  }
  if (s.way) {   // the stream: walkers and runners on the upper walk of the far bank
    if (VALLEY.inValley(w, -20) && r() < .5 * day) { const x = VALLEY.upper(w) + (r() - .5) * 1.4; walk(x, 'jje', VALLEY.ground(x, w) + .07); } return out;
  }
  const kd = env.kind(d), n = { station: 1.3, tech: 1.15, cafe: 1.2, park: .5, stream: .4 }[kd] ?? .8;
  for (const e of [1, -1]) { if (CO.blocked(e, d) || CO.riding(e, d) || CO.blocked(e, d + 16) || CO.blocked(e, d - 16)) continue;
    for (let q = 0; q < 2; q++) if (r() < n * day * (MOB ? .42 : .55)) walk(e > 0 ? (r() < .4 ? 6.2 + r() * .6 : 8.05 + r() * .4) : -17.2 + r() * 2.1, kd === 'park' || kd === 'stream' ? 'jew' : 'wwwe', .16);
    if (e > 0 && r() < .12 * n * day) group(8.2, .16, 2); }
  if (env.greens) for (const g of env.greens(d)) { if (r() < .45 * day) walk(g.x + (r() - .5) * 1.2, 'jewe', .07); if (r() < .16 * day) group(g.x + g.side * (3 + r() * 5), .03, 2 + Math.floor(r() * 2)); }   // in the parks beside the way (js/backrow.js)
  return out;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
export function clear() { cells = []; built = false; }
export const all = () => cells.flatMap(c => c[1]);
/* one more moment of somebody's walk to and fro: at the end of their line they slow, turn round on the spot in small steps and walk back (they went on backwards at full pace while they turned) */
export function stroll(o, dt) {
  const y = o.yw || (o.yw = { x: o.yaw, v: 0 }), v = o.v || o.vx, a = Math.abs(v), left = o.v ? o.v > 0 ? o.d1 - o.d : o.d - o.d0 : o.vx > 0 ? o.hi - o.x : o.x - o.lo, off = Math.cos(o.yaw - y.x), to = Math.min(1, Math.max(.35, left / (.55 * a))) * Math.max(0, off);
  o.go = (o.go ?? 1) + (to - (o.go ?? 1)) * (1 - Math.exp(-dt * 9)); if (o.v) o.d += o.v * o.go * dt; else o.x += o.vx * o.go * dt; if (left <= a * .07) { o.go = -o.go; if (o.v) o.v = -o.v; else o.vx = -o.vx; o.yaw += Math.PI; } glide(y, o.yaw, 7, dt, 4.2);
  return Math.max(a * o.go, off < .9 ? .55 : 0);   // the pace its feet go at
}
export function tick(dist, t, dt, env) {   // t: the clock (everybody has steps of their own to go by: o.w)
  if (!KIND) return; const AHEAD = MOB ? 120 : 200, on = env.on && CO.COURSE === 'pangyo';
  const last = Math.floor((dist + AHEAD) / CELL), first = Math.floor((dist - 14) / CELL);
  if (!built || next > last + 2 || next < first - 2) { cells = []; next = first; built = true; }
  let made = 0; while (on && next <= last && made < 40) { cells.push([next, people(next, env)]); next++; made++; }
  while (cells.length && cells[0][0] < first) cells.shift();
  for (const k of KIND) k.n = 0; let b = 0;
  if (on) for (const [, l] of cells) for (const o of l) {
    const k = o.k; o.w = ((o.w ?? o.ph) + dt / k.dur * (o.v || o.vx ? stroll(o, dt) / (k.pace * o.s) : .5 + o.ph * .3)) % 1; const yaw = o.yw ? o.yw.x : o.yaw, a = o.d - dist; if (a < -12 || a > AHEAD || env.stage != null && o.x > 5 && Math.abs(a - env.stage) < 12) continue; if (k.n >= CAP) continue;
    const e = Math.min(1, (AHEAD - a) / 6);   // the furthest grow in: no one stands there all at once
    k.m.setMatrixAt(k.n, _m.compose(_p.set(o.x, o.y, -a), _q.setFromAxisAngle(_y, yaw), _s.setScalar(o.s * e))); k.st.setXY(k.n, o.ph, o.w); k.m.setColorAt(k.n, _c.setRGB(...o.c)); k.n++;
    if (a < 42 && env.shade) env.shade(o.x, o.y, -a, yaw, .2, .12, 1.68, 0, 2);
    if (a < 60 && b < shade.instanceMatrix.count) shade.setMatrixAt(b++, _m.makeScale(1.05, 1, 1.05).setPosition(o.x, o.y + .02, -a));
  }
  stats.n = 0; for (const k of KIND) { k.m.count = k.n; k.m.visible = k.n > 0; stats.n += k.n; if (k.n) { k.m.instanceMatrix.needsUpdate = k.st.needsUpdate = k.m.instanceColor.needsUpdate = true; } }
  shade.count = b; shade.visible = b > 0; if (b) shade.instanceMatrix.needsUpdate = true;
}
