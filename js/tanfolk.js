// 킥라니 — the people of the 탄천 trail who never come into the rider's way: strolling and running on the red walk, two by two, with a dog or
// a pram, on the benches, at the exercise corners, on the golf lawn, the court, the clay path, by the children's pool, across the river. Made
// and drawn the way js/crowd.js does it: each figure caught in four moments of what it does, all who wear it one draw, the shader blending
// between the moments. They cannot be hit and take no part in the traffic of a mission: the dice are their own (js/tanworld.js has the
// people who may stand in the rider's way). They stay on the red walk and beyond it, never on the lanes.
import * as THREE from 'three';
import * as CROWD from './crowd.js';
import * as ACT from './actors.js';
import * as PPL from './people.js';
import * as CO from './course.js';
import * as TC from './tancheon.js';
import * as TX from './tex.js';
import * as SS from './streamside.js';
import * as SHADE from './shade.js';
import * as RV from './riverside.js';
import { thin } from './thin.js';
import { glide, wrap, WALK as ONFOOT, RUN as ATARUN } from './carry.js';
import { underBenches } from './tanbridges.js';
import { CLAY } from './tanplaces.js';

const W = TC.WATER, V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1), L = RV.L, OFF = RV.OFF, TAU = Math.PI * 2;
let MOB = false, KIND = null, shade = null, scene = null, tiles = [], next = null, how = { n: 1, salt: 0, kids: true }, inGap = () => false;
export const stats = { n: 0, kinds: 0 };

/* ---------- what they do: k is the moment, 0..3 ---------- */
const legs = (b, l, r) => { ACT.twoBone(b.LeftUpLeg, b.LeftLeg, b.LeftFoot, l, V(l.x, .9, 2)); ACT.twoBone(b.RightUpLeg, b.RightLeg, b.RightFoot, r, V(r.x, .9, 2)); for (const [s, t] of [['Left', l], ['Right', r]]) ACT.aim(b[s + 'Foot'], b[s + 'ToeBase'], V(t.x * 1.15, Math.max(.02, t.y - .06), t.z + .16)); };
const hands = (b, l, r, pole = V(0, .2, -.6)) => { ACT.twoBone(b.LeftArm, b.LeftForeArm, b.LeftHand, l, V(.8, pole.y, pole.z)); ACT.twoBone(b.RightArm, b.RightForeArm, b.RightHand, r, V(-.8, pole.y, pole.z)); };
const DO = {
  twist(b, k) { const a = [.62, 0, -.62, 0][k]; ACT.rotWorld(b.Hips, Y, a); ACT.rotWorld(b.Spine, Y, -a * .8); ACT.rotWorld(b.Spine2, Y, -a * .4); hands(b, V(.27, 1.12, .42), V(-.27, 1.12, .42)); },
  air(b, k, g, root) { const a = [1, 0, -1, 0][k]; root.position.y += .24; g.updateMatrixWorld(true); hands(b, V(.3, 1.5, .4), V(-.3, 1.5, .4)); legs(b, V(.12, .4 + Math.abs(a) * .06, a * .5), V(-.12, .4 + Math.abs(a) * .06, -a * .5)); },
  stretch(b, k) { const a = [.3, .05, -.3, -.05][k]; ACT.rotWorld(b.Spine, Z, a); ACT.rotWorld(b.Spine1, Z, a * .6); const x = -a * 1.5; hands(b, V(x + .1, 2.02, .06), V(x - .1, 2.02, .06), V(0, 1.6, -.2)); },
  shoot(b, k) { const a = [0, .5, 1, .5][k]; hands(b, V(.14, 1.25 + a * .85, .4 - a * .12), V(-.14, 1.2 + a * .85, .42 - a * .12), V(0, .7, .3)); },
  golf(b, k) { ACT.rotWorld(b.Spine, X, .42); const a = [0, -1, 0, 1][k]; ACT.rotWorld(b.Spine1, Y, a * .5); hands(b, V(.04 + a * .42, .84 + Math.abs(a) * .28, .5), V(-.05 + a * .42, .78 + Math.abs(a) * .3, .52), V(0, .3, -.2)); ACT.rotWorld(b.Neck, X, .25); },
  push(b, k) { ACT.rotWorld(b.Spine, X, .08); hands(b, V(.2, 1.0, .46), V(-.2, 1.0, .46)); },
  skate(b, k, g, root) { const s = k < 2 ? 1 : -1, far = k % 2 ? .3 : 1; root.position.y -= .1; g.updateMatrixWorld(true); ACT.rotWorld(b.Spine, X, .45); legs(b, V(s > 0 ? .06 : .06 + .42 * far, s > 0 ? .1 : .13, s > 0 ? .1 : -.4 * far), V(s < 0 ? -.06 : -.06 - .42 * far, s < 0 ? .1 : .13, s < 0 ? .1 : -.4 * far)); hands(b, V(.32, .95, s > 0 ? -.35 : .35), V(-.32, .95, s > 0 ? .35 : -.35)); }
};
const kidHead = b => b.Head.scale.setScalar(1.28);
// kind: [figure, clip, what it does on top, seconds for a round of it]; the ones a phone draws first. Those on foot by pace: w stroll, j run
const CAST = {
  w1: ['casual_f', 'walk'], w2: ['casual_m2', 'walk'], w3: ['elder_f', 'walk'], w4: ['elder_m', 'walk'], j1: ['jog_f', 'run'], j2: ['jog_m', 'run'], s1: ['casual_m', 'idle'], s2: ['casual_f2', 'idle'],
  sit1: ['casual_f2', 'sit', 1], sit2: ['elder_m', 'sit', 3], twist: ['elder_f', 'idle', 'twist', 2.1], air: ['casual_m2', 'idle', 'air', 1.7], stretch: ['casual_m', 'idle', 'stretch', 4], golf: ['elder_m', 'idle', 'golf', 3.4], push: ['casual_f', 'walk', 'push'], skate: ['jog_f', 'idle', 'skate', 1.5], shoot: ['jog_m', 'idle', 'shoot', 2.6], kid: ['casual_f', 'run', 'kid'], kid2: ['casual_m', 'idle', 'kid'], dog: ['dog'], pram: ['pram'],
  ...(1 ? { w5: ['casual_m', 'walk'], w6: ['casual_f2', 'walk'], w7: ['jog_m', 'walk', 0, 0, 'pc'], w8: ['jog_f', 'walk', 0, 0, 'pc'] } : {})
};
const WALK = ['w1', 'w2', 'w3', 'w4'], WALK2 = ['w1', 'w2', 'w5', 'w6', 'w1', 'w2', 'w5', 'w6', 'w3', 'w4', 'w7', 'w8'], SEATS = ['sit1', 'sit2'];   // (the two elders in their bright jackets half as often: one sees at once that they are the same person again)
const PACE = { walk: ONFOOT * .89, run: ATARUN * .89 };   // the speed at which the feet of a clip stand still where they tread, on a figure of the middle height

function darkest(mat, geo) {   // a point of the picture that is dark and plain, for what they carry
  try { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(mat.map.image, 0, 0, 64, 64); const D = g.getImageData(0, 0, 64, 64).data, u = geo.attributes.uv; let b = 0, v = 1e9; for (let i = 0; i < u.count; i += 7) { const x = Math.min(63, Math.max(0, Math.floor(u.getX(i) * 64))), q = mat.map.flipY ? 1 - u.getY(i) : u.getY(i), y = Math.min(63, Math.max(0, Math.floor(q * 64))), o = (y * 64 + x) * 4, l = D[o] + D[o + 1] + D[o + 2]; if (l < v) { v = l; b = i; } } return [u.getX(b), u.getY(b)]; } catch (e) { return [0, 0]; }
}
// thin rods added to a figure, moment by moment: at(k) -> [[from, to, half as thick], …]
function rods(s, at) {
  const G = s.geo, n0 = G.attributes.position.count, l0 = at(0), n = l0.length * 6, uv = darkest(s.mat, G), I = [], out = new THREE.BufferGeometry(); const a = V(), b = V(), d = V(), e = V(), f = V();
  for (let k = 0; k < 4; k++) { const name = k ? 'pose' + k : 'position', src = G.attributes[name].array, p = new Float32Array((n0 + n) * 3); p.set(src); let o = n0; for (const [A, B, r] of at(k)) { a.fromArray(A); b.fromArray(B); d.subVectors(b, a).normalize(); e.crossVectors(d, Math.abs(d.y) > .9 ? X : Y).normalize(); f.crossVectors(d, e); for (const q of [a, b]) for (let j = 0; j < 3; j++) { const w = j / 3 * TAU; p[o * 3] = q.x + (e.x * Math.cos(w) + f.x * Math.sin(w)) * r; p[o * 3 + 1] = q.y + (e.y * Math.cos(w) + f.y * Math.sin(w)) * r; p[o * 3 + 2] = q.z + (e.z * Math.cos(w) + f.z * Math.sin(w)) * r; o++; } } out.setAttribute(name, new THREE.BufferAttribute(p, 3)); }
  const U = new Float32Array((n0 + n) * 2); U.set(G.attributes.uv.array); for (let i = n0; i < n0 + n; i++) { U[i * 2] = uv[0]; U[i * 2 + 1] = uv[1]; } out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  for (let r = 0; r < l0.length; r++) { const o = n0 + r * 6; for (let j = 0; j < 3; j++) { const q = (j + 1) % 3; I.push(o + j, o + q, o + 3 + j, o + q, o + 3 + q, o + 3 + j); } }
  out.setIndex([...G.index.array, ...I]); out.computeVertexNormals(); G.dispose(); return { ...s, geo: out };
}
function dogStill() {   // a small dog at a trot, on a lead held up and behind it to its right
  const g = ACT.dog(); if (!g) return null; let m = null; g.traverse(o => { if (o.isSkinnedMesh) m = o; }); const G0 = m.geometry, n = G0.attributes.position.count, geo = new THREE.BufferGeometry(), v = V(); g.userData.trot(-1e-6, 0);
  for (let k = 0; k < 4; k++) { if (k) g.userData.trot(.075, .06); g.updateMatrixWorld(true); m.skeleton.update(); const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v.fromBufferAttribute(G0.attributes.position, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).toArray(p, i * 3); } geo.setAttribute(k ? 'pose' + k : 'position', new THREE.BufferAttribute(p, 3)); }
  const u = G0.attributes.uv, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = u.getX(i); a[i * 2 + 1] = u.getY(i); } geo.setAttribute('uv', new THREE.BufferAttribute(a, 2)); geo.setIndex(Array.from(G0.index.array)); geo.computeVertexNormals(); const mat = m.material; g.userData.free();
  return rods({ geo, mat }, () => [[[0, .24, .1], [-.2, .3, -.3], .006], [[-.2, .3, -.3], [-.42, .82, -.75], .006]]);
}
function pram() {   // the pushing hands are at (±.2, 1.0, .46) of the one behind it, who stands 0.95 m back
  const s = new SS.Solid(), dk = SS.col(0x2c3036), cl = SS.col(0x3d5a78), gr = SS.col(0x8a9096); for (const [x, z] of [[-.24, -.26], [.24, -.26], [-.22, .34], [.22, .34]]) { const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; p.push([x, .13 + Math.sin(a) * .11, z + Math.cos(a) * .11]); } s.tube(p, .025, dk, 4); }
  for (const e of [-.23, .23]) { s.bar([e, .14, -.26], [e, .62, .2], .015, .02, gr); s.bar([e, .14, .34], [e, 1, -.5], .015, .02, gr); } s.bar([-.24, 1, -.5], [.24, 1, -.5], .02, .02, dk);
  s.box(0, .42, .68, .06, .2, .3, cl); const n = 6; for (let i = 0; i < n; i++) { const a = i / n * 1.75, b = (i + 1) / n * 1.75, P = q => [.68 + Math.sin(q) * .42, -.06 - Math.cos(q) * .34]; const [y0, z0] = P(a), [y1, z1] = P(b); s.quad([-.21, y0, z0], [.21, y0, z0], [.21, y1, z1], [-.21, y1, z1], [0, Math.sin((a + b) / 2), -Math.cos((a + b) / 2)], cl.map(v => v * 1.15)); }
  const m = s.mesh(null, false); return m.geometry;
}
function make(key) {
  const [name, clip, act, dur, pc] = CAST[key]; if (pc && MOB) return null; const keep = MOB ? .2 : .4; let s = null, rate = 1;
  try {
    if (key === 'dog') { s = dogStill(); rate = 1 / .24; }
    else if (key === 'pram') { const g = pram(), q = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide }), 6); return add(key, q, null, 0); }
    else if (clip === 'sit') { const q = ACT.seated(name, act); if (!q) return null; return add(key, new THREE.InstancedMesh(thin(q.geo, MOB ? .25 : .5, .03), q.mat, 24), null, 0); }
    else { const fix = typeof act === 'string' ? act === 'kid' ? f => kidHead(f.b) : (f, k, g) => { if (f.y0 === undefined) f.y0 = f.root.position.y; f.root.position.y = f.y0; g.updateMatrixWorld(true); DO[act](f.b, k, g, f.root); } : undefined; s = CROWD.still(name, clip, keep, fix); if (!s) return null; rate = 1 / (dur || s.dur);
      if (key === 'golf') s = rods(s, k => { const a = [0, -1, 0, 1][k], h = [a * .42, .78 + Math.abs(a) * .3, .54]; return [[h, a ? [a * 1.05, 1.3, .5] : [0, .05, .86], .012], [a ? [a * 1.05, 1.3, .5] : [-.04, .05, .84], a ? [a * 1.1, 1.36, .56] : [.05, .05, .94], .03]]; }); }
  } catch (e) { console.warn('folk', key, e); return null; }
  if (!s) return null; const m = new THREE.InstancedMesh(s.geo, CROWD.alive(s.mat), 32), st = new THREE.InstancedBufferAttribute(new Float32Array(64), 2); st.setUsage(THREE.DynamicDrawUsage); s.geo.setAttribute('iStep', st); return add(key, m, st, rate);
}
function add(key, m, st, rate) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (st) m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.count = 0; m.visible = false; m.name = 'tanfolk'; scene.add(m); return { m, st, rate, n: 0, key }; }
// made before the first ride on the trail begins
export function init(o) {
  if (KIND) return; MOB = o.mob; scene = o.scene; KIND = {}; for (const k in CAST) { const q = make(k); if (q) KIND[k] = q; }
  shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ACT.M.blob, 120); shade.frustumCulled = false; shade.renderOrder = 1; shade.count = 0; shade.visible = false; shade.name = 'tanfolk'; scene.add(shade); stats.kinds = Object.keys(KIND).length;
}

/* ---------- who is out in one length of the valley ---------- */
const RED = [-4.2, -4.75, -5.3], HAND = .045;   // where on the red walk they go; its height
const under = TC.BRIDGES.filter(b => b[2] === 'road');
function people(k) {
  const r = TX.rng((k * 7919 + how.salt * 104729 + 17) % 2147483647 || 1), out = [], d0 = OFF + k * L, g = (u, d) => RV.groundAt(u, d); r(); r(); r();
  const some = (l, not) => { const q = l.filter(n => KIND[n] && n !== not); return q[Math.floor(r() * q.length)]; }, tint = () => { const b = .84 + r() * .3; return [b * (.95 + r() * .1), b, b * (.95 + r() * .1)]; };
  const put = (key, u, d, y, o = {}) => { if (!KIND[key]) return null; const q = { key, u, d, y, yaw: 0, v: 0, ph: r(), s: .95 + r() * .1, c: tint(), side: 0, ...o }; out.push(q); return q; };
  const stand = (u, d, o = {}) => put(r() < .5 ? 's1' : 's2', u, d, g(u, d), { yaw: r() * 6.28, ...o });
  // on the red walk: one, two side by side, a runner, somebody with a dog, a pram
  for (let c = 0; c < 12; c++) {
    if (r() > .8 * how.n) { r(); continue; } const d = d0 + (c + r()) * 8; if (inGap(d)) continue; const dir = r() < .5 ? 1 : -1, t = r(), u = dir > 0 ? RED[0] : RED[2], yaw = dir > 0 ? Math.PI : 0, go = (key, u, d, v) => put(key, u, d, HAND, { v: dir * v, yaw, walk: 1 });
    if (t < .16) go(r() < .5 ? 'j1' : 'j2', u, d, 2.6 + r() * .8);
    else if (t < .3) { const v = 1.05 + r() * .25, q = go(some(WALK2), u + (dir > 0 ? 0 : .1), d, v); if (q) go('dog', u - .55 * dir, d + .85 * dir, v).lead = q; }
    else if (t < .36) { const v = 1 + r() * .15, q = go('push', u, d, v); if (q && KIND.pram) { const p = go('pram', u, d + .95 * dir, v); if (p) { p.lead = q; p.s = 1; } } if (q && r() < .6) go(some(WALK2), u + (dir > 0 ? -.68 : .68), d + .1, v); }
    else if (t < .7) { const v = 1 + r() * .35, a = some(WALK2); go(a, u, d, v); go(some(WALK2, a), u + (dir > 0 ? -.62 : .62), d + .15 - r() * .3, v); }   // never two in the same clothes
    else { const key = some(WALK2); go(key, u, d, key === 'w3' || key === 'w4' ? .85 + r() * .25 : 1.15 + r() * .4); }
  }
  // two or three who have stopped to talk, on the lawn beside the walk
  if (r() < .5 * how.n) { const d = d0 + 10 + r() * 76, u = -7.3 - r() * .5; if (!inGap(d) && RV.freeAt(u, d, .5) && [16, 27, 48, 68, 80].every(q => Math.abs(d - d0 - q) > 2.2) && !under.some(b => d > b[0] - 2 && d < b[1] + 2)) { const n = 2 + Math.floor(r() * 2), a0 = r() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, x = Math.cos(a) * .55, z = Math.sin(a) * .55; put(i % 2 ? 's1' : 's2', u + x, d - z, g(u, d), { yaw: Math.atan2(-x * W, -z) }); } } }
  // on the far bank
  for (let c = 0; c < 4; c++) if (r() < .42 * how.n) { const d = d0 + (c + r()) * 24, dir = r() < .5 ? 1 : -1, w = r(); if (inGap(d)) continue; const f = () => RV.FAR_WALK - .5 * dir; put(w < .3 ? 'j1' : some(WALK2), 0, d, .76, { v: dir * (w < .3 ? 2.9 : 1.2), yaw: dir > 0 ? Math.PI : 0, bank: f() }); }
  // where something stands to be used
  for (const [what, u, q, o = {}] of RV.spots(k)) {
    const d = d0 + q; if (what !== 'cross' && inGap(d)) continue; const s = r();
    if (what === 'bench') { if (s < .34 * how.n + .02) { const two = r() < .45, e = r() < .5 ? .42 : -.42; put(some(SEATS), u, d + e, g(u, d) - .02, { yaw: W * Math.PI / 2 }); if (two) put(some(SEATS), u, d - e, g(u, d) - .02, { yaw: W * Math.PI / 2 }); } }
    else if (what === 'sit') { if (s < .25 + .7 * how.n) put(some(SEATS), u, d, (o.y ?? 0) + g(u, d) + .02, { yaw: W * (o.yaw ?? 1.57) }); }
    else if (what === 'gym') { const n = Math.round(3 + 2 * how.n * r()), all = [['twist', -.35, .6, -1.57], ['air', -1.05, -2.7, -1.57], ['stretch', 1.6, 1.2, 1.2], ['twist', -.35, -.7, -1.57], [r() < .5 ? 's1' : 'stretch', .4, -3.9, .4]]; for (const [key, du, dd, yaw] of all.slice(0, n)) put(key, u + du * W, d + dd, .26, { yaw }); if (r() < .5) stand(u + 3.3, d + 1.2, { yaw: -1.3 }); }
    else if (what === 'kid') { if (how.kids && s < .3 + .7 * how.n) put('kid', u, d, .2, { loop: [o.ru, o.rd, o.w], s: .58 + r() * .1 }); }
    else if (what === 'kidstand') { if (how.kids) put('kid2', u, d, o.y ?? g(u, d), { yaw: W * o.yaw, s: .62 }); }
    else if (what === 'stand') { if (s < .3 + .7 * how.n) put(r() < .5 ? 's1' : 's2', u, d, o.y ?? g(u, d) + .02, { yaw: W * (o.yaw ?? r() * 6) }); }
    else if (what === 'golf') put('golf', u, d, g(u, d) + (Math.abs(u) > 0 ? .1 : 0), { yaw: W * o.yaw });
    else if (what === 'play') { if (s < .35 + .65 * how.n) put(r() < .6 ? 'j2' : 'j1', u, d, .17, { loop: [o.ru, o.rd, o.w] }); }
    else if (what === 'shoot') put('shoot', u, d, .17, { yaw: o.yaw });
    else if (what === 'skate') { if (s < .3 + .7 * how.n) put('skate', u, d, .17, { loop: [o.ru, o.rd, o.w], s: o.k ? .7 : 1 }); }
    else if (what === 'clay') { for (let i = 0; i < 2; i++) { const dir = r() < .5 ? 1 : -1; if (r() < .35 + .6 * how.n) put(i ? 'w3' : some(WALK), CLAY(q), d + (i ? 6 + r() * 14 : -r() * 16), .21, { v: dir * (.7 + r() * .25), yaw: dir > 0 ? Math.PI : 0, clay: [d0, o.a, o.b] }); } }
    else if (what === 'cross') { const a = 8.4, b = RV.farAt(d) + .4; put(some(WALK), a + 2 + s * (b - a - 4), d, RV.LV + .28, { over: [a, b], v: o.v }); }
  }
  // on the benches under a road bridge
  for (const [a, b] of under) { const m = (a + b) / 2, h = (b - a) / 2; for (const z of underBenches(h)) { const d = m - z; if (d < d0 || d >= d0 + L) continue; const s = r(); if (s < .5 * how.n + .1) { put(some(SEATS), -14.3, d + .4, .08, { yaw: W * 1.57 }); if (r() < .5) put(some(SEATS), -14.3, d - .42, .08, { yaw: W * 1.57 }); } if (r() < .22 * how.n) put(r() < .5 ? 'stretch' : 's1', -11.5 + r() * 3.4, d + 3, .1, { yaw: r() * 6 }); } }
  return out;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = V(), _s = V(), _c = new THREE.Color();
// a ride begins: how many are out (1: a fine evening), which of them (salt), whether the children play; gap(d): where there is no walk
export function reset(o) { how = o; inGap = o.gap; tiles = []; next = null; }
export function hide() { if (!KIND) return; for (const k in KIND) { KIND[k].m.visible = false; KIND[k].m.count = 0; } shade.visible = false; shade.count = 0; tiles = []; next = null; stats.n = 0; }
// each picture. dyn: whoever moves by the game's own rules: they are stepped round
export function tick(dist, t, dt, dyn) {
  if (!KIND) return; const AHEAD = MOB ? 130 : 230, first = Math.floor((dist - 16 - OFF) / L), last = Math.floor((dist + AHEAD - OFF) / L);
  if (next === null || next > last + 2 || next < first) { tiles = []; next = first; } while (next <= last) { tiles.push([next, people(next)]); next++; } while (tiles.length && tiles[0][0] < first) tiles.shift();
  for (const k in KIND) KIND[k].n = 0; let b = 0; const near = []; for (const o of dyn) if (o.t === 'pwalk' && !o.dead && o.off * W < -3) near.push([dist - o.g.position.z, o.off * W, o]);
  const walkers = []; for (const [, l] of tiles) for (const o of l) if (o.walk) walkers.push(o);
  for (const [, l] of tiles) for (const o of l) {
    let u = o.u, d, yaw = o.yaw, y = o.y, sp = Math.abs(o.v);
    if (o.loop) { const [ru, rd, w] = o.loop, a = o.ph * TAU + t * w; u += ru * Math.cos(a); d = o.d + rd * Math.sin(a); const dx = -W * ru * Math.sin(a) * w, dz = -rd * Math.cos(a) * w; yaw = Math.atan2(dx, dz); sp = Math.hypot(dx, dz); }
    else if (o.over) { const [a, c] = o.over, n = c - a, q = ((o.u - a + t * o.v) % (n * 2) + n * 2) % (n * 2), f = q < n ? 1 : -1; u = a + (f > 0 ? q : n * 2 - q); d = o.d; yaw = f * Math.sign(o.v) * W * Math.PI / 2; yaw = (q < n ? 1 : -1) * W * Math.PI / 2 * Math.sign(o.v || 1); }
    else if (o.v) {
      if (inGap(o.d + Math.sign(o.v) * 3)) { o.v = -o.v; o.yaw += Math.PI; if (o.lead) o.d += Math.sign(o.v) * 1.8; }
      if (o.clay) { const [d0, a, c] = o.clay, q = o.d - d0; if (q < a && o.v < 0 || q > c && o.v > 0) { o.v = -o.v; o.yaw += Math.PI; } u = CLAY(Math.max(a, Math.min(c, o.d - d0))); }
      o.d += o.v * dt; d = o.d; if (o.bank !== undefined) u = RV.farAt(d) + o.bank;
      if (o.walk) { let want = 0; if (o.lead) want = o.lead.side; else for (const q of walkers) { if (q === o || q.lead === o || o.lead === q) continue; const z = q.d - o.d; if (z * Math.sign(o.v) < -.4 || Math.abs(z) > 3.4) continue; const x = q.u + q.side - o.u - o.side; if (Math.abs(x) < .55 && (Math.abs(q.v) < Math.abs(o.v) || Math.sign(q.v) !== Math.sign(o.v))) want = o.v > 0 ? .3 : -.95; }
        if (!o.lead) for (const [e, w] of near) { const z = e - o.d; if (Math.abs(z) < 3.2 && Math.abs(w - o.u - want) < .62) want = w > -4.75 ? w - .75 - o.u : w + .75 - o.u; }
        o.side += Math.max(-1.1 * dt, Math.min(1.1 * dt, want - o.side)); u = Math.min(-3.75, o.u + o.side); }
    } else d = o.d;
    // they turn as people do, the feet with them: into a step aside, and round where their way ends (they were the other way round from one picture to the next)
    const go = o.key !== 'dog' && o.walk ? Math.atan2(W * (o.side - (o.was ?? o.side)) / Math.max(dt, 1e-3), Math.max(.5, sp)) * Math.sign(-Math.cos(yaw) || 1) : 0; if (dt > 0) o.was = o.side; const yw = o.yw || (o.yw = { x: yaw, v: 0 }); yaw = glide(yw, yw.x + wrap(yaw - Math.max(-.7, Math.min(.7, go)) - yw.x), 7, dt, 4.5);
    o.at = u; const a = d - dist; if (a < -14 || a > AHEAD) continue; const K = KIND[o.key]; if (K.n >= K.m.instanceMatrix.count) continue; const x = CO.px(d) + W * u, e = Math.min(1, (AHEAD - a) / 6) * o.s;
    K.m.setMatrixAt(K.n, _m.compose(_p.set(x, y, -a), _q.setFromAxisAngle(Y, yaw), _s.setScalar(e))); if (K.st) { o.w = ((o.w ?? o.ph) + dt * K.rate * (o.key[0] === 'w' || o.key === 'push' ? sp / PACE.walk / o.s : o.key[0] === 'j' || o.key === 'kid' ? Math.max(.4, sp / PACE.run / o.s) : 1)) % 1; K.st.setXY(K.n, o.ph, o.w); K.m.setColorAt(K.n, _c.setRGB(...o.c)); } K.n++;
    const dog = o.key === 'dog', low = dog ? .3 : o.key === 'pram' ? 1 : 1.68 * o.s; if (a < 44 && a > -8) SHADE.put(x, y - .02, -a, yaw, dog ? .1 : .2, dog ? .26 : .13, low, 0, 2); if (a < 64 && b < 120) { const w = dog ? .55 : 1.05 * o.s; shade.setMatrixAt(b++, _m.makeScale(w, 1, w).setPosition(x, y + .012, -a)); }
  }
  stats.n = 0; for (const k in KIND) { const K = KIND[k]; K.m.count = K.n; K.m.visible = K.n > 0; stats.n += K.n; if (K.n) { K.m.instanceMatrix.needsUpdate = true; if (K.st) K.st.needsUpdate = K.m.instanceColor.needsUpdate = true; } }
  shade.count = b; shade.visible = b > 0; if (b) shade.instanceMatrix.needsUpdate = true;
}
// where everybody is drawn now (for the tests): [what, metres ahead, u]
export const list = dist => tiles.flatMap(([, l]) => l.filter(o => o.at !== undefined).map(o => [o.key, o.d - dist, o.at]));
