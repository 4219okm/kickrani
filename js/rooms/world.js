/* What stands beside a way that curls over itself (bridge.js). A room is laid out along its way and the shader bends all of it with the way (js/bend.js),
   so a house beside a curl, a mast in its middle or the road it crosses has to be given where it will be bent back into its own shape. Here a thing
   is built in the metres of the map (X to the right, F ahead, as the way starts: a plot whose z(F) is -F), and each of its points is then looked up
   along the way as it is drawn: a line straight from node to node. No edge gets points in between, so an edge that is straight on the map is
   straight in the picture. Which stretch [n0, n1] of the way a thing hangs on is up to who builds it: the way is known from 340 m before the rider to
   40 m behind, so it should be one the rider comes to after having seen the thing, or passes at that moment. */
import * as THREE from 'three';
import * as BEND from '../bend.js';
import { KIT } from '../promenade.js';
import * as H from './homes.js';
const S = BEND.CELL, FOLD = .5, SOFT = .34;   // how what stands inside a sharp bend is drawn together: bend.js inner
export class World {
  constructor(room) {
    const plan = H.plan(room), off = room.d0 % S, n = Math.ceil((room.d1 - room.d0 + 80) / S); this.room = room; this.plan = plan; this.N = []; this.O = plan.at(0);
    for (let i = 0; i <= n; i++) { const u = i * S - 40 - off, [X, F, a] = this.at(u); this.N.push({ u, X, F, a, s: Math.sin(a), c: Math.cos(a) }); }
  }
  // the way at u: place and heading; the room's start is 0, 0
  at(u) { const [X, F, a] = this.plan.at(u); return [X - this.O[0], F - this.O[1], a]; }
  index(u) { return Math.max(0, Math.min(this.N.length - 2, Math.floor((u - this.N[0].u) / S))); }
  // where on the way (x to the side, u along it) the point (X, F) of the map is, looked for from n0 to n1; the way's heading there, and how much longer than on the map what lies along the way is drawn there
  from(X, F, n0, n1) {
    const N = this.N, a = this.index(n0), b = Math.max(a, this.index(n1)); let best = null, cost = 1e9; const g = i => (X - N[i].X) * N[i].s + (F - N[i].F) * N[i].c;
    const side = (i, t) => { const p = N[i], q = N[i + 1], h = p.a + (q.a - p.a) * t, X0 = p.X + (q.X - p.X) * t, F0 = p.F + (q.F - p.F) * t, c = Math.cos(h), s = Math.sin(h), e = N[Math.max(0, i - 1)], f = N[Math.min(N.length - 1, i + 2)], k0 = (q.a - e.a) / (q.u - e.u), k1 = (f.a - p.a) / (f.u - p.u); return { r: (X - X0) * c - (F - F0) * s, f: (X - X0) * s + (F - F0) * c, k: k0 + (k1 - k0) * t, h, u: p.u + S * t }; };
    const take = (o, more = 0) => { let q = o.r * o.k, x = o.r, bad = 0; if (q > FOLD) { if (q > FOLD + SOFT * .985) { bad = 500 + q * 50; q = FOLD + SOFT * .985; } x = (FOLD - SOFT * Math.log(1 - (q - FOLD) / SOFT)) / o.k; } const c = Math.abs(o.r) + bad + more; if (c < cost) { cost = c; best = [x, o.u, o.h, 1 - o.k * x]; } };
    let was = g(a); for (let i = a; i <= b; i++) { const next = g(i + 1); if (was >= 0 && next < 0 || was <= 0 && next > 0) { let lo = 0, hi = 1, s0 = Math.sign(was) || -Math.sign(next); for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; Math.sign(side(i, m).f) === s0 ? lo = m : hi = m; } take(side(i, (lo + hi) / 2)); } was = next; }
    // beyond the stretch's ends the way is taken to go straight on there
    for (const [i, t, d] of [[a, 0, -1], [b, 1, 1]]) { const o = side(i, t); if (o.f * d > 0) { o.u += o.f; take(o, 0); } }
    return best;
  }
  /* builds what fn(Q) makes, Q being a plot on the map. o.face: the heading its faces are lit by (rad; else the way's in the middle of the stretch): the
     sun goes by the way; o.near: the details (D) and the plants only close by; o.show(u): when it is there at all; o.recv, o.cast: shadows */
  build(P, n0, n1, fn, o = {}) {
    const Q = Object.create(P); Object.assign(Q, { dc: 0, max: 999, z: f => -f, K: new KIT.Kit(KIT.GT), H: new KIT.Kit(KIT.WT), D: new KIT.Kit(KIT.WT), GL: new KIT.Kit(KIT.WT), L: new KIT.Leaves(), mine: [], extra: [], solid: [], add: [] }); fn(Q);
    const h = o.face ?? this.at((n0 + n1) / 2)[2], c = Math.cos(h), s = Math.sin(h), M = KIT.M, top = new THREE.Group(), near = o.near ? new THREE.Group() : top, dc = P.dc;
    const turn = k => { const p = k.p, n = k.n; for (let i = 0; i < p.length; i += 3) { const q = this.from(p[i], -p[i + 2], n0, n1), a = n[i], b = n[i + 2]; p[i] = q[0]; p[i + 2] = dc - q[1]; n[i] = a * c + b * s; n[i + 2] = -a * s + b * c; } return k; };
    const put = (m, to, e) => { if (!m) return; if (e) Object.assign(m, e); m.geometry.computeBoundingSphere(); to.add(m); }, recv = o.recv ?? false, cast = o.cast ?? false;
    put(turn(Q.K).mesh(M.ground, cast, recv), top); put(turn(Q.H).mesh(M.wall, cast, recv), top); put(turn(Q.D).mesh(M.wall, false, recv), near); put(turn(Q.GL).mesh(M.glass, false, false), near, { renderOrder: 2 }); turn(Q.L); { const m = Q.L.mesh(M.leaf, cast); if (m) m.receiveShadow = recv; put(m, near); }
    for (const { mat, o: e, K } of Q.mine) { const m = turn(K).mesh(mat, false, recv); if (!m) continue; const t = m.geometry.attributes.tx.array, k = t.length / 3, uv = new Float32Array(k * 2); for (let i = 0; i < k; i++) { uv[i * 2] = t[i * 3]; uv[i * 2 + 1] = -t[i * 3 + 1]; } m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); put(m, e.near ? near : top, e.order ? { renderOrder: e.order } : null); }
    for (const [t, F] of Q.extra) { const q = this.from(t.position.x, F, n0, n1); t.position.x = q[0]; t.rotation.y -= q[2]; if (t.userData.tree) { const e = t.userData.tree; e.ry = e.ry > 3.1 ? Math.PI : 0; e.sz = e.sc / Math.max(1, q[3]); } P.extra.push([t, q[1]]); }
    // a finished mesh of the towers (js/facade.js), its vertices in the metres of the map
    for (const m of Q.add) { const A = m.geometry.attributes, p = A.position, n = A.normal; for (let i = 0; i < p.count; i++) { const q = this.from(p.getX(i) + m.position.x, -(p.getZ(i) + m.position.z), n0, n1), a = n.getX(i), b = n.getZ(i); p.setXYZ(i, q[0], p.getY(i) + m.position.y, dc - q[1]); n.setXYZ(i, a * c + b * s, n.getY(i), -a * s + b * c); } m.position.set(0, 0, 0); m.castShadow = false; m.receiveShadow = false; put(m, top); }
    if (o.near) { const l = new THREE.LOD(); l.addLevel(near, 0); l.addLevel(new THREE.Group(), typeof o.near === 'number' ? o.near : P.mob ? 90 : 130); top.add(l); }
    P.stand(top, 0, 0, dc); if (o.show) P.tick(u => { top.visible = o.show(u); }); return top;
  }
}
// the towers of js/facade.js on the map: f makes one ({ g } or a group of meshes, its z = -F), all that wear the same are one mesh
export function towers(Q, list) {
  const by = new Map(); for (const g of list) for (const m of (g.g || g).children) { const a = m.geometry.attributes, k = m.material, t = by.get(k) || by.set(k, { A: {}, i: [] }).get(k), b = t.A.position ? t.A.position.a.length / 3 : 0; for (const n in a) { const q = t.A[n] || (t.A[n] = { a: [], s: a[n].itemSize, T: a[n].array.constructor, norm: a[n].normalized }); for (const e of a[n].array) q.a.push(e); } if (m.geometry.index) for (const e of m.geometry.index.array) t.i.push(e + b); else for (let i = 0; i < a.position.count; i++) t.i.push(i + b); }
  for (const [mat, t] of by) { const g = new THREE.BufferGeometry(); for (const n in t.A) g.setAttribute(n, n === 'position' || n === 'normal' ? new THREE.Float32BufferAttribute(t.A[n].norm ? t.A[n].a.map(v => v / 127) : t.A[n].a, t.A[n].s) : new THREE.BufferAttribute(new t.A[n].T(t.A[n].a), t.A[n].s, t.A[n].norm)); g.setIndex(t.i); Q.add.push(new THREE.Mesh(g, mat)); }
}
