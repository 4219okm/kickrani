/* People who stand about in a room, many of them in few draws: [x, y, u, which way they look (0: towards those who come), who]. The street's crowd has only a few kinds of
   clothes on a phone, and most of them suits; here is whoever is asked for. k1: how light they are (a place in the dark). */
import * as THREE from 'three';
import * as TX from '../tex.js';
import { still, alive } from '../crowd.js';
const WHO = ['casual_m', 'casual_f', 'casual_m2', 'staff_f', 'staff_m'], MADE = {};
const made = (k, mob) => MADE[k] || (MADE[k] = (() => { const s = still(WHO[k], 'idle', mob ? .1 : .3); return s && { geo: s.geo, mat: alive(s.mat), dur: s.dur }; })());
// the soft dark on the ground beneath each of them
let dark = null; const shade = () => dark || (dark = new THREE.MeshBasicMaterial({ map: TX.canvasTex(64, 64, (g, w) => { g.clearRect(0, 0, w, w); const q = g.createRadialGradient(w / 2, w / 2, w * .06, w / 2, w / 2, w / 2 - 1); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.6, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }, { repeat: 1 }), color: 0x0b0907, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
export function standers(P, list, k1 = 1) {
  const by = {}, o = new THREE.Object3D(), near = new THREE.Group(), live = [], l = new THREE.LOD(), g = new THREE.Group(); for (const q of list) (by[q[4]] ??= []).push(q);
  for (const k in by) { const p = made(k, P.mob); if (!p) continue; const n = by[k].length, geo = new THREE.BufferGeometry(), st = new Float32Array(n * 2), pace = new Float32Array(n); for (const a in p.geo.attributes) if (a !== 'iStep') geo.setAttribute(a, p.geo.attributes[a]); geo.setIndex(p.geo.index); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2);
    const m = new THREE.InstancedMesh(geo, p.mat, n), c = new THREE.Color(); by[k].forEach(([x, y, u, a], i) => { o.position.set(x, y, -u); o.rotation.y = a; o.scale.setScalar(.95 + P.r() * .1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); st[i * 2] = st[i * 2 + 1] = P.r(); pace[i] = (.8 + P.r() * .4) / p.dur; const v = (.85 + P.r() * .3) * k1; m.setColorAt(i, c.setRGB(v, v * (.94 + P.r() * .08), v * (.86 + P.r() * .16))); { const e = .43, Y = y + .03; P.own(shade(), { cast: false, recv: false, order: 1 }).quad([x - e, Y, P.z(u - e)], [x + e, Y, P.z(u - e)], [x + e, Y, P.z(u + e)], [x - e, Y, P.z(u + e)], 0, [1, 1, 1], [0, 0, 1, 0, 1, -1, 0, -1]); } }); const at = new THREE.InstancedBufferAttribute(st, 2); at.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iStep', at); live.push([at, st, pace]); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.position.z = P.dc; near.add(m); }
  l.addLevel(near, 0); l.addLevel(new THREE.Group(), P.mob ? 75 : 120); g.add(l); P.stand(g, 0, 0, P.dc);
  P.tick((u, dt) => { if (l.getCurrentLevel()) return; for (const [at, st, pace] of live) { for (let i = 0; i < pace.length; i++) st[i * 2 + 1] = (st[i * 2 + 1] + pace[i] * dt) % 1; at.needsUpdate = true; } });
}
