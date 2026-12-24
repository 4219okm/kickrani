/* What the rooms among dwellings share (estate.js, hill.js, roofs.js): buildings that stay straight beside a corner of the way, painted signs,
   hedges and pines, parked cars, the houses of a hill with all that hangs on them.
   Straight beside a corner: a room is laid out along its way, and the shader bends whatever stands beside a corner with it. What is built inside
   rigid() is given in the metres of one straight leg carried on past the corner; its points are looked up on the bent way, so it is drawn
   square again. It works on the outer side of a corner and beside straight legs, not on the inner side. */
import * as THREE from 'three';
import * as BEND from '../bend.js';
import * as TX from '../tex.js';
import * as CITY from '../city.js';
import * as FC from '../facade.js';
import { KIT } from '../promenade.js';
import * as FL from './fleet.js';
const { G, W, HC, hex, mul, PANE, LAMP, CLOTH, GLOW } = KIT, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const any = (r, a) => a[Math.floor(r() * a.length)];

/* ---------- the room as it lies in the world: metres, the way starts at 0 and goes north ---------- */
export class Plan {
  constructor(room) { this.way = new BEND.Way([], 1200, { turns: (room.corners || []).map(([a, b, q]) => [a + 300, b + 300, q]) }); }
  at(u) { const w = this.way, d = u + 300; return [w.at(w.X, d), w.at(w.F, d), w.at(w.H, d)]; }
  // the leg u0 lies in, carried on straight both ways: its heading, and where a point (x, u) of it is
  leg(u0) { const [X, F, H] = this.at(u0), c = Math.cos(H), s = Math.sin(H); return { H, to: (x, u) => [X + x * c + (u - u0) * s, F - x * s + (u - u0) * c] }; }
  // a point of the world on the bent way: [x, u, how far the way has turned there]; near: about where along it
  from(X, F, near) {
    let u = near, x = 0, h = 0; for (let i = 0; i < 30; i++) { const [a, b, H] = this.at(u), s = Math.sin(H), c = Math.cos(H), f = (X - a) * s + (F - b) * c; h = H; x = (X - a) * c - (F - b) * s; const k = (this.at(u + 2)[2] - this.at(u - 2)[2]) / 4, st = clamp(f / Math.max(.7, 1 - k * x), -9, 9); if (Math.abs(st) < .002) break; u += st; }
    return [x, u, h];
  }
}
const PLANS = new Map();
export const plan = room => PLANS.get(room) || PLANS.set(room, new Plan(room)).get(room);
// where something small (a tree, a car, a post) of the leg at u0 stands on the bent way: [x, u, what is added to its yaw]
export function spot(P, u0, x, u, near = u) { const M = plan(P.room), L = M.leg(u0), [X, F] = L.to(x, u), q = M.from(X, F, near); return [q[0], q[1], q[2] - L.H]; }
// the points of a list of attributes (the first is the place, the second the normal) from v0 on, moved from a leg onto the bent way; long edges get points in between
function warp(P, u0, near, A, v0, idx, i0) {
  const M = plan(P.room), L = M.leg(u0), pos = A[0].a, dc = P.dc, n0 = pos.length / 3, X = [], U = [], T = []; let hint = near;
  const map = (x, z) => { const [a, b] = L.to(x, dc - z), q = M.from(a, b, hint); return q; };
  for (let v = v0; v < n0; v++) { const q = map(pos[v * 3], pos[v * 3 + 2]); if (Math.abs(q[1] - near) < 90) hint = q[1]; X.push(q[0]); U.push(q[1]); T.push(q[2] - L.H); }
  if (idx) {
    const mid = new Map(), far = new Map(), id = (i, j) => i < j ? i * 1e6 + j : j * 1e6 + i;
    const bad = (i, j) => { const k = id(i, j); let b = far.get(k); if (b === undefined) { const a = i - v0, c = j - v0; if ((Math.abs(T[a] - T[c]) < .02 && Math.abs(T[a]) < .01) || Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]) < .8) b = 0; else { const q = map((pos[i * 3] + pos[j * 3]) / 2, (pos[i * 3 + 2] + pos[j * 3 + 2]) / 2); b = Math.hypot(q[0] - (X[a] + X[c]) / 2, q[1] - (U[a] + U[c]) / 2) > .07 + .004 * Math.abs(q[0]) ? 1 : 0; } far.set(k, b); } return b; };
    const half = (i, j) => { const k = id(i, j); let m = mid.get(k); if (m === undefined) { m = pos.length / 3; for (const q of A) for (let c = 0; c < q.s; c++) q.a.push((q.a[i * q.s + c] + q.a[j * q.s + c]) / 2); const q = map(pos[m * 3], pos[m * 3 + 2]); X.push(q[0]); U.push(q[1]); T.push(q[2] - L.H); mid.set(k, m); } return m; };
    const st = idx.splice(i0); while (st.length) { const c = st.pop(), b = st.pop(), a = st.pop(), p = bad(a, b), q = bad(b, c), r = bad(c, a);
      if (!p && !q && !r) idx.push(a, b, c); else if (p && q && r) { const x = half(a, b), y = half(b, c), z = half(c, a); st.push(a, x, z, x, b, y, z, y, c, x, y, z); }
      else if (p && q) { const x = half(a, b), y = half(b, c); st.push(x, b, y, a, x, y, a, y, c); } else if (q && r) { const x = half(b, c), y = half(c, a); st.push(x, c, y, b, x, y, b, y, a); } else if (r && p) { const x = half(c, a), y = half(a, b); st.push(x, a, y, c, x, y, c, y, b); }
      else if (p) { const x = half(a, b); st.push(a, x, c, x, b, c); } else if (q) { const x = half(b, c); st.push(b, x, a, x, c, a); } else { const x = half(c, a); st.push(c, x, b, x, a, b); } }
  }
  const nor = A[1].a; for (let v = v0; v < pos.length / 3; v++) { const i = v - v0, a = -T[i], c = Math.cos(a), s = Math.sin(a), nx = nor[v * 3], nz = nor[v * 3 + 2]; pos[v * 3] = X[i]; pos[v * 3 + 2] = dc - U[i]; nor[v * 3] = nx * c - nz * s; nor[v * 3 + 2] = nx * s + nz * c; }
}
// a tree of the city's models is bent with the way: far out beside a corner it would be drawn out of shape, so it is left away there. For the end of a piece
export const tidy = f => P => { f(P); P.extra = P.extra.filter(([o, u]) => !o.userData.tree || !(P.room.corners || []).some(([a, b]) => u > a - 7 && u < b + 7 && Math.abs(o.position.x) > .8 * (b - a) / 1.571)); };
// everything the piece P is given inside fn stands straight in the leg at u0; near: about where along the bent way it is
export function rigid(P, u0, near, fn) {
  const kits = () => [P.K, P.H, P.D, P.GL, ...P.mine.map(q => q.K)], was = new Map(kits().map(k => [k, [k.p.length / 3, k.i.length]])), l0 = P.L.p.length / 3, c0 = P.crown ? P.crown.p.length / 3 : 0, s0 = P.solid.length, e0 = P.extra.length; fn();
  for (const k of kits()) { const [v, i] = was.get(k) || [0, 0]; if (k.p.length / 3 > v) warp(P, u0, near, [{ a: k.p, s: 3 }, { a: k.n, s: 3 }, { a: k.c, s: 3 }, { a: k.x, s: 3 }], v, k.i, i); }
  if (P.L.p.length / 3 > l0) warp(P, u0, near, [{ a: P.L.p, s: 3 }, { a: P.L.n, s: 3 }], l0, null, 0);
  if (P.crown && P.crown.p.length / 3 > c0) warp(P, u0, near, [{ a: P.crown.p, s: 3 }, { a: P.crown.n, s: 3 }], c0, null, 0);
  for (const s of P.solid.slice(s0)) { const q = spot(P, u0, s.x, s.u, near), c = Math.abs(Math.cos(q[2])), d = Math.abs(Math.sin(q[2])), hx = s.hx * c + s.hz * d; s.hz = s.hx * d + s.hz * c; s.hx = hx; s.x = q[0]; s.u = q[1]; }
  for (const e of P.extra.slice(e0)) { const o = e[0], q = spot(P, u0, o.position.x, e[1], near); o.position.x = q[0]; e[1] = q[1]; if (o.userData.prop) for (const i of o.userData.prop.items) i[3] = (i[3] || 0) - q[2]; else o.rotation.y -= q[2]; }
}

// a finished geometry (its own z against P.z(m)) set square in the leg at u0; it comes back lying against P.dc (z 0)
export function squared(P, u0, near, geo, m) {
  const names = ['position', 'normal', ...Object.keys(geo.attributes).filter(k => k !== 'position' && k !== 'normal')], A = names.map(k => ({ a: Array.from(geo.attributes[k].array), s: geo.attributes[k].itemSize })), idx = geo.index ? Array.from(geo.index.array) : A[0].a.slice(0, A[0].a.length / 3).map((v, i) => i);
  for (let i = 2; i < A[0].a.length; i += 3) A[0].a[i] += P.dc - m; warp(P, u0, near, A, 0, idx, 0);
  const g = new THREE.BufferGeometry(); names.forEach((k, i) => { const o = geo.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(new o.array.constructor(A[i].a), A[i].s, o.normalized)); }); g.setIndex(idx); g.userData = geo.userData; return g;
}

/* ---------- apartment towers: the fronts of js/facade.js, as many as wear one paint in one draw ---------- */
// (x0..x1, u0..u1) of the leg at leg; lift: how high its foot hangs over the street (on columns); v: its paint, 0 to 5
export function tower(P, leg, near, [x0, x1, u0, u1], h, seed, v, lift = 0, front = true) {
  const { g } = FC.flats([x0, P.dc - u0, x1, P.dc - u0, x1, P.dc - u1, x0, P.dc - u1], h, seed, v, front), T = P.towers || (P.towers = new Map());
  for (const m of g.children) { const a = m.geometry.attributes, key = m.material, t = T.get(key) || T.set(key, { A: {}, i: [], cast: m.castShadow }).get(key), base = t.A.position ? t.A.position.a.length / 3 : 0, i0 = t.i.length;
    for (const k of ['position', 'normal', 'uv', 'color', 'aw']) if (a[k]) { const q = t.A[k] || (t.A[k] = { a: [], s: a[k].itemSize }); for (const e of a[k].array) q.a.push(e); } for (const e of m.geometry.index.array) t.i.push(e + base);
    // on columns: the shops at its foot (3.4 m) are left out
    if (lift) { const p = t.A.position.a, w = t.A.uv.a; for (let j = base; j < p.length / 3; j++) { if (p[j * 3 + 1] < .01) { p[j * 3 + 1] = 3.4; if (a.aw) w[j * 2 + 1] = 3.4; } p[j * 3 + 1] += lift - 3.4; } }
    if (leg !== null) warp(P, leg, near, [t.A.position, t.A.normal, ...['uv', 'color', 'aw'].filter(k => t.A[k]).map(k => t.A[k])], base, t.i, i0); }
}
export function towersUp(P) {
  for (const [mat, t] of P.towers || []) { const g = new THREE.BufferGeometry(); for (const k in t.A) g.setAttribute(k, new THREE.Float32BufferAttribute(t.A[k].a, t.A[k].s)); g.setIndex(t.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = t.cast; m.receiveShadow = true; P.stand(m, 0, 0, P.dc); }
  P.towers = null;
}

/* ---------- signs and paint: one picture for a room, drawn when its first piece is built ---------- */
// list: [id, width, height (dots), draw(g, w, h, r)]; returns { mat, uv }
export function sheet(list, W0 = 1024) {
  let S = null; return () => { if (S) return S;
    const at = new Map(), rows = []; for (const e of [...list].sort((a, b) => b[2] - a[2])) { let q = rows.find(q => q.x + e[1] <= W0); if (!q) rows.push(q = { x: 0, y: rows.length ? rows[rows.length - 1].y + rows[rows.length - 1].h + 2 : 0, h: e[2] }); at.set(e, [q.x, q.y]); q.x += e[1] + 2; }
    const H0 = Math.ceil((rows[rows.length - 1].y + rows[rows.length - 1].h) / 256) * 256, c = document.createElement('canvas'); c.width = W0; c.height = H0; const g = c.getContext('2d'), uv = {}, r = TX.rng(77);
    for (const [e, [x, y]] of at) { const [id, w, h, draw] = e; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h, r); g.restore(); uv[id] = [(x + .6) / W0, (y + .6) / H0, (x + w - .6) / W0, (y + h - .6) / H0]; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return S = { uv, mat: new THREE.MeshStandardMaterial({ map: t, vertexColors: true, transparent: true, alphaTest: .03, roughness: .72, envMapIntensity: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) }; };
}
const font = (n, w = 800, f = '"Noto Sans KR"') => `${w} ${n}px ${f},sans-serif`;
export function word(g, t, x, y, w, h, big = .7, wt = 800) { g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * big; g.font = font(s, wt); while (g.measureText(t).width > w * .92 && s > 6) { s -= 1; g.font = font(s, wt); } g.fillText(t, x + w / 2, y + h * .54); }
// a board with words on it: one line or several; o: { edge, big, wt, round, arrow }
export const board = (t, bg, fg, o = {}) => (g, w, h, r) => { g.fillStyle = bg; if (o.round) { g.beginPath(); g.roundRect(0, 0, w, h, o.round); g.fill(); } else g.fillRect(0, 0, w, h); if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = Math.max(2, h * .035); g.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1); }
  const L = [].concat(t); g.fillStyle = fg; L.forEach((s, i) => word(g, s, 0, h * (i + .06 * (1 - i)) / L.length, w, h / L.length * .95, o.big ?? .68, o.wt)); g.globalAlpha = .1; g.fillStyle = '#4a3a28'; for (let i = 0; i < 14; i++) g.fillRect(r() * w, r() * h, 1 + r() * 2, h * r() * .5); g.globalAlpha = 1; };
// words painted on a wall or on the ground: no board, the paint worn off here and there
export const paint = (t, fg, o = {}) => (g, w, h, r) => { g.fillStyle = fg; const L = [].concat(t); L.forEach((s, i) => word(g, s, 0, h * i / L.length, w, h / L.length, o.big ?? .86, o.wt ?? 900)); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < (o.worn ?? 60); i++) { g.globalAlpha = .25 + r() * .5; g.fillRect(r() * w, r() * h, 1 + r() * w * .05, 1 + r() * 3); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
// a sign on the front plane of the frame f, its middle at x, its foot at y, w metres wide and h high
export function sign(P, S, id, f, x, y, w, h, z = .02, tint = [1, 1, 1], o = {}) { const s = S(), K = P.own(s.mat, { cast: false, ...o }), [a, b, c, d] = s.uv[id]; P.on(f, () => K.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], 0, tint, [a, d, c, d, c, b, a, b]), [K]); }
// the same lying on the ground, to be read by the rider (or, turn: 1, by whoever comes the other way)
export function mark(P, S, id, x, u, w, l, y = .03, tint = [1, 1, 1], turn = 0) { const s = S(), K = P.own(s.mat, { cast: false }), [a, b, c, d] = s.uv[id], Y = typeof y === 'function' ? y : () => y, q = turn ? [c, b, a, b, a, d, c, d] : [a, d, c, d, c, b, a, b], n = typeof y === 'function' ? Math.ceil(l / .6) : 1, at = (i, j, k) => q[i] + (q[j] - q[i]) * k;
  for (let i = 0; i < n; i++) { const e = i / n, g = (i + 1) / n, U = u - l / 2 + l * e, V = u - l / 2 + l * g; K.quad([x - w / 2, Y(U), P.z(U)], [x + w / 2, Y(U), P.z(U)], [x + w / 2, Y(V), P.z(V)], [x - w / 2, Y(V), P.z(V)], 0, tint, [at(0, 6, e), at(1, 7, e), at(2, 4, e), at(3, 5, e), at(2, 4, g), at(3, 5, g), at(0, 6, g), at(1, 7, g)]); } }   // over a slope in short lengths, so that it lies on the ground everywhere

/* ---------- plants ---------- */
const DARK = hex('#2c3a1c');
// a clipped hedge from (x0, u0) to (x1, u1), one of the two the same: w wide, h high, standing at y
export function hedge(P, x0, u0, x1, u1, w = .9, h = 1, o = {}) {
  const { L, r } = P, y = o.y || 0, cell = o.cell ?? 1, tint = o.tint || [1, 1, 1], along = Math.abs(u1 - u0) > Math.abs(x1 - x0), len = along ? Math.abs(u1 - u0) : Math.abs(x1 - x0), cx = (x0 + x1) / 2, cu = (u0 + u1) / 2, dn = o.dens ?? 1, s = o.size ?? .36, k = .86;
  const Y = typeof y === 'function' ? y : () => y, hl = len / 2, n = Math.max(1, Math.ceil(len / 8)); for (let i = 0; i < n; i++) { const m = -hl + len * (i + .5) / n, hh = hl / n - (n === 1 ? .1 : 0), X = along ? cx : cx + m, U = along ? cu + m : cu; P.box(P.K, X, U, along ? w / 2 * k : hh, along ? hh : w / 2 * k, Y(U) - .05, Y(U) + h * .95, G.GRASS, DARK, 'FBRLT'); }
  const put = (a, b, up, side) => { const X = along ? cx + side * b : cx + a, U = along ? cu + a : cu + side * b, v = .62 + .5 * up + (r() - .5) * .22, t = [tint[0] * v, tint[1] * v, tint[2] * v]; return [X, U, t]; };
  for (let a = -hl + s * .5; a < hl; a += s * (1.15 / dn)) {
    for (const side of o.sides || [-1, 1]) for (let q = s * .55; q < h - s * .1; q += s * 1.1) { const [X, U, t] = put(a + (r() - .5) * s * .6, w / 2, q / h, side), sp = r() * 6.28, c = Math.cos(sp) * s, d = Math.sin(sp) * s, tl = .16 * (r() - .5); const A = along ? [tl * c, d, c] : [c, d, tl * c], B = along ? [tl * d, c, -d] : [-d, c, tl * d]; L.card([X + (along ? side * (r() - .4) * .1 : 0), Y(U) + q, P.z(U + (along ? 0 : side * (r() - .4) * .1))], A, B, cell, t, along ? [side * .85, .5, .1] : [.1, .5, -side * .85]); }
    for (let b = -w / 2 + s * .4; b < w / 2; b += s * 1.1) { const [X, U, t] = put(a + (r() - .5) * s * .6, b, 1, 1), sp = r() * 6.28, c = Math.cos(sp) * s, d = Math.sin(sp) * s; L.card([X, Y(U) + h + (r() - .5) * .06, P.z(U)], [c, .12 * (r() - .5), d], [-d, .12 * (r() - .5), c], cell, t, [0, 1, .1]); }
  }
}
// a pine as they are planted before Korean houses: a bent, bare stem, red above, and a few flat clouds of needles. h: its height
export function pine(P, x, u, h = 6, y = 0, o = {}) {
  const { L, r } = P, bk = hex('#5d4636'), rd = hex('#8a5638'), z = P.z(u), a = r() * 6.28, lean = (o.lean ?? .12) * h, S = [[x, y - .1, z]]; for (let i = 1; i <= 4; i++) { const t = i / 4; S.push([x + Math.cos(a + i * 1.1) * lean * t * (.4 + r() * .6), y + h * .92 * t, z + Math.sin(a + i * 1.3) * lean * t * (.4 + r() * .6)]); }
  const th = .055 + h * .017; for (let i = 0; i < 4; i++) P.H.rod(S[i], S[i + 1], th * (1 - i * .2), W.OLD, i < 2 ? bk : rd, 7, th * (1 - (i + 1) * .2));
  const n = o.n ?? Math.round(4 + h * .5); for (let i = 0; i < n; i++) { const t = o.low ?? .5, q = i === n - 1 ? 1 : t + (1 - t) * (i / n), k = Math.min(3, Math.floor(q * 4)), f = q * 4 - k, p = [0, 1, 2].map(j => lerp(S[k][j], S[k + 1][j], Math.min(1, f))), b = i * 2.4 + r(), R = i === n - 1 ? 0 : (.35 + r() * .5) * h * .2 * (1.25 - q * .6), c = [p[0] + Math.cos(b) * R, p[1] + .1 + r() * .2, p[2] + Math.sin(b) * R], w = h * (.13 + r() * .06) * (1.3 - q * .35);
    if (R) P.H.rod(p, [c[0], c[1] - .05, c[2]], th * .45, W.OLD, rd, 4, th * .25); L.dome(c[0], c[1], c[2], w, w * .46, w * (.85 + r() * .3), o.cards ?? 15, 0, w * .82, r, { seg: 6, ring: 2, base: -.35, tint: [.78, .84, .72] }); }
}
// a small tree with fruit: persimmons in their yellowing leaves. s: how far its crown reaches
export function fruitTree(P, x, u, h = 4.4, y = 0, o = {}) {
  const { L, D, r } = P, z = P.z(u), s = o.s ?? 1.5, c = hex('#5a4a3c'), top = [x + (o.dx ?? 0) * .5, y + h * .58, z], T = o.tint || [1.05, .92, .55]; P.H.rod([x, y - .1, z], top, .13, W.OLD, c, 7, .09);
  const N = o.n ?? 6; for (let i = 0; i < N; i++) { const a = i / N * 6.28 + r() * .7, q = s * (.45 + r() * .3), p = [x + (o.dx ?? 0) + Math.cos(a) * q * (i ? 1 : .2), y + h * (.68 + r() * .24), z + Math.sin(a) * q * (i ? 1 : .2)]; P.H.rod(top, p, .055, W.OLD, c, 4, .03); const R = s * (.42 + r() * .16); L.dome(p[0], p[1], p[2], R, R * .78, R, o.cards ?? 20, 1, R * .72, r, { seg: 6, ring: 2, base: -.6, tint: T, free: 1 });
    for (let k = 0; k < (o.fruit ?? 7); k++) { const b = r() * 6.28, e = -.75 + r() * 1.1, m = Math.sqrt(1 - Math.min(.95, e * e)), X = p[0] + Math.cos(b) * m * R * 1.02, Y = p[1] + e * R * .8, Z = p[2] + Math.sin(b) * m * R * 1.02, f = .055 + r() * .02, C = any(r, [hex('#d9641e'), hex('#c85314'), hex('#e08a2c')]); D.rod([X, Y - f, Z], [X, Y, Z], f * .5, W.PLAIN, C, 5, f); D.rod([X, Y, Z], [X, Y + f * .8, Z], f, W.PLAIN, C, 5, f * .5); } }
}
export function pot(P, x, u, y = 0, o = {}) { const { D, L, r } = P, k = o.k ?? Math.floor(r() * 5), h = o.h ?? .24 + r() * .18, R = o.r ?? .13 + r() * .07, z = P.z(u), c = [hex('#8f5a44'), hex('#4c5358'), hex('#a39a89'), hex('#6e4a3a'), hex('#8f3f33')][k % 5]; D.rod([x, y, z], [x, y + h, z], R * .78, W.PLAIN, c, 8, R); D.disc(x, y + h - .02, z, R * .9, W.PLAIN, hex('#3a2f26'), 8); L.tuft(x, y + h - .05, z, R * 3.6, .4 + r() * .5, [7, 1, 3, 4, 2][Math.floor(r() * 5)], [.95, 1, .9], r, .3); }
export function tree(P, x, u, s = 1, kind = 0, y = 0, o = {}) { const t = CITY.tree(x, s, kind, !!o.bg, false); t.position.y = y; if (o.sc) { t.userData.tree.sc = o.sc; t.userData.tree.sy = o.sy ?? o.sc; } P.extra.push([t, u]); return t; }
// a model of the street's furniture (js/city.js PROPS): pubbike, kick, cat, bins, pmA pmB pmC (a table and its chairs), pmSit0..2 (someone sitting)
export function prop(P, k, x, u, y = 0, yaw = 0, far = 70, r = 1.2) { const o = new THREE.Object3D(); o.position.set(x, y, 0); o.userData.prop = { k, items: [[0, 0, 0, yaw]], c: [0, .8, 0], r, far }; P.extra.push([o, u]); return o; }

/* ---------- cars that stand ---------- */
export const frame = (x, y, z, yaw) => ({ x, y, z, ux: Math.cos(yaw), uz: -Math.sin(yaw), wx: Math.sin(yaw), wz: Math.cos(yaw) });
const PAINTS = ['#c9cac8', '#c9cac8', '#16181b', '#23262a', '#5b6063', '#8d9194', '#1f2f4e', '#b9b2a2', '#6b1c20', '#2f5077'].map(v => hex(v));
// a plain one of a few flat faces, for the rows further off: its nose to -z of its frame
export function boxCar(P, x, u, yaw, y = 0, c = any(P.r, PAINTS), o = {}) {
  const K = P.H, was = K.at, L = o.L ?? 4.3 + P.r() * .5, b = L / 2, h = o.h ?? 1.42 + P.r() * .22, w = .9, gl = hex('#14181c'); K.at = frame(x, y, P.z(u), yaw);
  const ring = (y0, y1, a, m) => { const A = [[-a[0], a[1]], [a[0], a[1]], [a[0], a[2]], [-a[0], a[2]]], B = [[-m[0], m[1]], [m[0], m[1]], [m[0], m[2]], [-m[0], m[2]]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; K.quad([A[i][0], y0, A[i][1]], [A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], [B[i][0], y1, B[i][1]], W.PLAIN, m[3]); } if (m[4]) K.quad([B[0][0], y1, B[0][1]], [B[1][0], y1, B[1][1]], [B[2][0], y1, B[2][1]], [B[3][0], y1, B[3][1]], W.PLAIN, m[4]); };
  ring(.22, .52, [w - .03, b - .06, -b + .06], [w, b, -b, mul(c, .8)]); ring(.52, .86, [w, b, -b], [w - .04, b - .05, -b + .12, c, c]); ring(.86, h, [w - .08, b - .35, -b * .42], [w - .24, b - 1.05, -b * .02, gl, c]);
  for (const s of [-1, 1]) for (const z of [-b * .62, b * .62]) { const X = s * (w + .004); s > 0 ? K.quad([X, .02, z + .3], [X, .02, z - .3], [X, .6, z - .24], [X, .6, z + .24], W.PLAIN, hex('#0f1012')) : K.quad([X, .02, z - .3], [X, .02, z + .3], [X, .6, z + .24], [X, .6, z - .24], W.PLAIN, hex('#0f1012')); }
  for (const s of [-1, 1]) { K.quad([s * .68 - .17, .62, b + .003], [s * .68 + .17, .62, b + .003], [s * .68 + .17, .78, b - .02], [s * .68 - .17, .78, b - .02], W.PLAIN, hex('#7e1512')); K.quad([s * .68 + .17, .6, -b - .003], [s * .68 - .17, .6, -b - .003], [s * .68 - .17, .74, -b + .02], [s * .68 + .17, .74, -b + .02], W.PLAIN, hex('#c9ccc8')); } K.at = was;
}
// one that bears being looked at from two metres: its body a smooth skin over a few ribs, glass, lamps, wheels in their arches; about 400 triangles, all of a piece in one draw
// kind: 0 saloon, 1 tall one, 2 small one, 3 box on wheels, 4 small truck
const KINDS = [
  { L: 4.75, w: .92, h: 1.46, rib: [[-1, .72, .34, .6, .62], [-.95, .85, .26, .7, .73], [-.62, .92, .22, .8, .87], [-.3, .92, .22, .9, .96], [.25, .92, .22, .94, .97], [.7, .92, .24, .99, 1.03], [.95, .87, .3, .98, 1.02], [1, .78, .38, .9, .93]], top: [-.32, -.04, .36, .74], win: [.02, .3] },
  { L: 4.6, w: .94, h: 1.68, rib: [[-1, .76, .38, .7, .72], [-.95, .88, .3, .84, .87], [-.6, .94, .26, .97, 1.03], [-.36, .94, .26, 1.03, 1.08], [.2, .94, .26, 1.05, 1.08], [.72, .94, .28, 1.07, 1.1], [.96, .9, .34, 1.06, 1.09], [1, .82, .42, .98, 1.02]], top: [-.4, -.12, .78, .95], win: [-.02, .38] },
  { L: 3.6, w: .8, h: 1.5, rib: [[-1, .62, .34, .66, .68], [-.92, .75, .26, .8, .84], [-.62, .8, .22, .92, .98], [-.42, .8, .22, .96, 1], [.2, .8, .22, .99, 1.01], [.7, .8, .24, 1.01, 1.03], [.95, .76, .32, 1, 1.02], [1, .68, .42, .92, .95]], top: [-.46, -.08, .7, .93], win: [.12, .5] },
  { L: 4.9, w: .95, h: 1.95, rib: [[-1, .8, .36, .74, .76], [-.96, .9, .28, .92, .96], [-.76, .95, .26, 1.06, 1.12], [-.6, .95, .26, 1.1, 1.14], [.2, .95, .26, 1.12, 1.14], [.8, .95, .26, 1.12, 1.14], [.97, .93, .32, 1.12, 1.14], [1, .88, .4, 1.06, 1.1]], top: [-.7, -.36, .92, .97], win: [-.3, .2, .6] },
  { L: 4.95, w: .86, h: 1.95, rib: [[-1, .78, .38, .9, .92], [-.98, .85, .3, 1.02, 1.05], [-.9, .86, .3, 1.08, 1.1], [-.7, .86, .3, 1.1, 1.12], [-.5, .86, .3, 1.1, 1.12], [-.4, .86, .3, 1.1, 1.12], [-.36, .86, .34, 1.1, 1.12], [-.35, .84, .4, 1.06, 1.1]], top: [-.96, -.78, -.42, -.36], win: [], truck: 1 }];
const norm3 = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export function car(P, x, u, yaw, y = 0, o = {}) {
  const A = P.fleet || (P.fleet = { p: [], n: [], c: [], i: [], real: [] }), r = P.r, kn = o.kind ?? [0, 0, 0, 1, 1, 1, 2, 2, 3, 0][Math.floor(r() * 10)], k = KINDS[kn], co = Math.cos(yaw), si = Math.sin(yaw), Z0 = P.z(u), real = FL.shape(kn);
  if (real) { A.real.push({ k: kn, c: o.c ? FL.paintAs(real, o.c) : FL.paintOf(real, r()), x, y, u, yaw }); return k; }   // one of the street's own cars; where the models could not come in, the one built below
  const c = o.c || any(r, PAINTS), b = k.L / 2;
  const vert = (q, n, col) => { A.p.push(x + q[0] * co + q[2] * si, y + q[1], Z0 - q[0] * si + q[2] * co); A.n.push(n[0] * co + n[2] * si, n[1], -n[0] * si + n[2] * co); A.c.push(col[0], col[1], col[2]); return A.p.length / 3 - 1; };
  const quad = (p, q, s, t, col, n) => { if (!n) { const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f = [t[0] - p[0], t[1] - p[1], t[2] - p[2]]; n = norm3([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]); } const v = [p, q, s, t].map(w => vert(w, n, col)); A.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
  const blk = hex('#0e0f11'), gl = hex('#12171b'), low = mul(c, .82), chrome = hex('#9da2a4');
  // the skin: ribs along, a dozen points round
  { const ring = k.rib.map(([t, w, yb, ys, yt]) => { const R = [[w * .9, yb], [w, yb + .13], [w, (yb + ys) / 2 + .04], [w - .025, ys - .07], [w - .12, ys], [w * .45, yt - .008], [0, yt]], full = [...R, ...R.slice(0, -1).reverse().map(([a, e]) => [-a, e])]; return full.map(([a, e]) => [a, e, t * b]); }), m = ring[0].length, N = ring.length, id = [];
    for (let i = 0; i < N; i++) { id.push([]); for (let j = 0; j < m; j++) { const a = ring[Math.max(0, i - 1)][j], e = ring[Math.min(N - 1, i + 1)][j], f = ring[i][Math.max(0, j - 1)], g = ring[i][Math.min(m - 1, j + 1)], s = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], t = [g[0] - f[0], g[1] - f[1], g[2] - f[2]], n = norm3([s[2] * t[1] * -1 + s[1] * t[2], s[0] * t[2] * -1 + s[2] * t[0], s[1] * t[0] * -1 + s[0] * t[1]]); const out = n[0] * ring[i][j][0] + n[1] * (ring[i][j][1] - .5) < 0 ? -1 : 1; id[i].push(vert(ring[i][j], [n[0] * out, n[1] * out, n[2] * out], j === 0 || j === m - 1 ? mul(c, .35) : j === 1 || j === m - 2 ? low : c)); } }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < m - 1; j++) A.i.push(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j], id[i + 1][j + 1], id[i][j + 1]);
    for (const [i, s] of [[0, -1], [N - 1, 1]]) { const v = ring[i].map((q, j) => vert(q, [0, .15, s], j < 2 || j > m - 3 ? mul(c, .35) : c)); for (let j = 1; j < m - 1; j++) s < 0 ? A.i.push(v[0], v[j], v[j + 1]) : A.i.push(v[0], v[j + 1], v[j]); } }
  // the glasshouse and the roof
  { const [t0, t1, t2, t3] = k.top.map(t => t * b), y0 = k.rib[4][3] - .03, h = k.h, wb = k.w - .1, wt = k.w - .25, y1 = h - .07, B = [[-wb, y0, t3], [wb, y0, t3], [wb, y0, t0], [-wb, y0, t0]], T = [[-wt, y1, t2], [wt, y1, t2], [wt, y1, t1], [-wt, y1, t1]], q = .12, C = [[-wt + q, h, t2 - .2], [wt - q, h, t2 - .2], [wt - q, h, t1 + .25], [-wt + q, h, t1 + .25]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(B[i], B[j], T[j], T[i], gl); quad(T[i], T[j], C[j], C[i], c); } quad(C[0], C[1], C[2], C[3], c, [0, 1, 0]);
    const at = (s, z, v) => { const lo = t0 + (t3 - t0) * z, hi = t1 + (t2 - t1) * z, X = (wb + (wt - wb) * v + .006) * s; return [X, y0 + (y1 - y0) * v, lo + (hi - lo) * v]; }, bar = (s, z, d, col) => { const a = at(s, z - d, 0), e = at(s, z + d, 0), f = at(s, z + d, 1), g = at(s, z - d, 1); s > 0 ? quad(e, a, g, f, col) : quad(a, e, f, g, col); };
    for (const s of [-1, 1]) { bar(s, .03, .03, c); bar(s, .965, .035, c); for (const z of k.win) bar(s, (z * b - t0) / (t3 - t0) + .12, .018, blk); const M = s * (k.w + .02), mz = t0 + .32; quad([M + s * .16, y0 + .02, mz + .05], [M, y0 + .02, mz + .05], [M, y0 + .2, mz + .05], [M + s * .16, y0 + .2, mz + .05], blk, [0, 0, 1]); quad([M, y0 + .02, mz - .06], [M + s * .16, y0 + .02, mz - .06], [M + s * .16, y0 + .2, mz - .06], [M, y0 + .2, mz - .06], c, [0, 0, -1]); quad([M + s * .16, y0 + .02, mz - s * .06], [M + s * .16, y0 + .02, mz + s * .05], [M + s * .16, y0 + .2, mz + s * .05], [M + s * .16, y0 + .2, mz - s * .06], c, [s, 0, 0]); } }
  // wheels
  for (const s of [-1, 1]) for (const z of [-b * .6, b * .6]) { const D = (X, R, col, n, y1 = .33) => { const v = vert([s * X, y1, z], [s, 0, 0], col), e = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; e.push(vert([s * X, y1 + Math.sin(a) * R, z + Math.cos(a) * R], [s, 0, 0], col)); } for (let i = 0; i < n; i++) s > 0 ? A.i.push(v, e[i + 1], e[i]) : A.i.push(v, e[i], e[i + 1]); }; D(k.w + .005, .4, blk, 10, .36); D(k.w + .012, .325, hex('#1a1b1d'), 12); D(k.w + .02, .215, chrome, 9); D(k.w + .026, .06, blk, 5); for (const e of [-1, 1]) quad([s * (k.w - .2) - e * .11, .01, z + e * .27], [s * (k.w - .2) + e * .11 + 0, .01, z + e * .27], [s * (k.w - .2) + e * .11, .4, z + e * .31], [s * (k.w - .2) - e * .11, .4, z + e * .31], blk, [0, 0, e]); }
  // lamps, plates, the grille, the lines of the doors
  const W0 = k.w; for (const s of [-1, 1]) { const f = [s * W0 * .86, s * W0 * .5], ys = k.rib[1][3], yr = k.rib[6][3]; const q = (z, a, e, y0, y1, col, n) => n < 0 ? quad([Math.max(a, e), y0, z], [Math.min(a, e), y0, z], [Math.min(a, e), y1, z], [Math.max(a, e), y1, z], col, [0, .1, -1]) : quad([Math.min(a, e), y0, z], [Math.max(a, e), y0, z], [Math.max(a, e), y1, z], [Math.min(a, e), y1, z], col, [0, .1, 1]); q(-b - .012, f[0] * .9, f[1], ys - .16, ys - .05, hex('#cfd4d2'), -1); if (!k.truck) { q(b + .012, f[0] * .94, f[1] * .9, yr - .2, yr - .07, hex('#8a1713'), 1); }
    if (!k.truck) for (const t of k.win) { const z = t * b; quad(...(s > 0 ? [[W0 + .003, .34, z + .007], [W0 + .003, .34, z - .007], [W0 - .02, k.rib[4][3] - .06, z - .007], [W0 - .02, k.rib[4][3] - .06, z + .007]] : [[-W0 - .003, .34, z - .007], [-W0 - .003, .34, z + .007], [-W0 + .02, k.rib[4][3] - .06, z + .007], [-W0 + .02, k.rib[4][3] - .06, z - .007]]), mul(c, .3), [s, 0, 0]); } }
  { const g = k.rib[1][3]; quad([.36, .36, -b - .014], [-.36, .36, -b - .014], [-.36, g - .18, -b - .014], [.36, g - .18, -b - .014], blk, [0, 0, -1]); quad([.26, .42, -b - .02], [-.26, .42, -b - .02], [-.26, .53, -b - .02], [.26, .53, -b - .02], hex('#cfd0cb'), [0, 0, -1]); if (!k.truck) { quad([-.26, .52, b + .014], [.26, .52, b + .014], [.26, .64, b + .014], [-.26, .64, b + .014], hex('#cfd0cb'), [0, 0, 1]); quad([-W0 * .7, .36, b + .01], [W0 * .7, .36, b + .01], [W0 * .7, .46, b + .01], [-W0 * .7, .46, b + .01], blk, [0, 0, 1]); } }
  if (k.truck) { const f = -b * .3, c2 = o.bed || hex('#7f8a90'), bx = (x0, x1, y0, y1, z0, z1, col) => { quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col); quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col); }; bx(-.84, .84, .62, .78, f, b, blk); for (const s of [-1, 1]) bx(s * .86 - .03, s * .86 + .03, .78, 1.16, f, b, c2); bx(-.86, .86, .78, 1.16, b - .05, b, c2); bx(-.86, .86, .78, 1.24, f, f + .05, c2); for (const s of [-1, 1]) quad([s * .7 - .12, .5, b + .01], [s * .7 + .12, .5, b + .01], [s * .7 + .12, .6, b + .01], [s * .7 - .12, .6, b + .01], hex('#8a1713'), [0, 0, 1]); quad([-.26, .46, b + .014], [.26, .46, b + .014], [.26, .58, b + .014], [-.26, .58, b + .014], hex('#cfd0cb'), [0, 0, 1]); }
  { const v = [[-W0 * .96, .014, b * .97], [W0 * .96, .014, b * .97], [W0 * .96, .014, -b * .97], [-W0 * .96, .014, -b * .97]]; quad(...v, hex('#0b0b0d'), [0, 1, 0]); }
  return k;
}
let carMat = null;
// the dark under them
function under(P, L) { for (const q of L) { const s = FL.shape(q.k), w = s.wid / 2 * .93, l = s.len / 2 * .96, co = Math.cos(q.yaw), si = Math.sin(q.yaw), at = (a, b) => [q.x + a * co + b * si, (q.y || 0) + .014, P.z(q.u) - a * si + b * co]; P.H.quad(at(-w, l), at(w, l), at(w, -l), at(-w, -l), W.PLAIN, [.004, .004, .005]); } }
export function carsUp(P) { const A = P.fleet; if (!A) return; P.fleet = null; if (A.real.length) { FL.stand(P, A.real); under(P, A.real); } if (!A.i.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3)); g.setIndex(A.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, carMat || (carMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .05, envMapIntensity: 1.15 }))); m.castShadow = m.receiveShadow = true; P.stand(m, 0, 0, P.dc); }

/* ---------- houses of a hill: brick and render, verandas behind glass, pipes, meters, stairs up the outside ---------- */
export const WALLS = { red: [W.BRICK, hex('#8a4a38')], brown: [W.BRICK, hex('#6d4a3b')], beige: [W.BRICK, hex('#b19b7c')], cream: [W.STUCCO, hex('#cdbf9f')], white: [W.STUCCO, hex('#cbc8bf')], grey: [W.STUCCO, hex('#a3a39c')], green: [W.STUCCO, hex('#8fa58c')], pink: [W.STUCCO, hex('#c3a08e')], blue: [W.STUCCO, hex('#8ba3b0')], stone: [W.STONE, hex('#a59d90')], conc: [W.CONC, hex('#9f9c95')] };
const PV = [.006, .49, .244, .49, .244, .01, .006, .01], WH = [1, 1, 1]; export const pane = k => PV.map((v, i) => v + (i % 2 ? (k & 4 ? .5 : 0) : (k & 3) * .25));
const ALU = [hex('#c4c7c6'), hex('#8d9294'), hex('#5a4334'), hex('#e0ddd4')], UNIT = hex('#cdccc4'), YEL = hex('#c39a36');
// in the frame that is set: a sliding window with its sill, sometimes bars before it
export function win(P, x, y, w, h, o = {}) {
  const { H: B, D, r } = P, z = o.z || 0, c = o.c || ALU[0]; B.quad([x - w / 2, y, z + .02], [x + w / 2, y, z + .02], [x + w / 2, y + h, z + .02], [x - w / 2, y + h, z + .02], PANE, WH, pane(o.k ?? Math.floor(r() * 8))); B.box(x - w / 2 - .08, x + w / 2 + .08, y - .1, y, z, z + .1, W.PLAIN, o.sill || hex('#a7a297'), 'FTRL'); if (o.far) return;
  D.box(x - w / 2, x + w / 2, y + h - .05, y + h + .03, z, z + .07, W.PLAIN, c, 'FTD'); for (const q of w > 1 ? [-w / 2, 0, w / 2] : [-w / 2, w / 2]) D.box(x + q - .03, x + q + .03, y, y + h, z, z + .06, W.PLAIN, c, 'FRL');
  if (o.bars) { const n = Math.round(w / .16); for (let i = 0; i <= n; i++) D.rod([x - w / 2 + w * i / n, y - .06, z + .2], [x - w / 2 + w * i / n, y + h + .06, z + .2], .009, W.PLAIN, o.barC || ALU[3], 3); for (const q of [0, h * .5, h]) D.box(x - w / 2 - .04, x + w / 2 + .04, y + q - .012, y + q + .012, z + .02, z + .21, W.PLAIN, o.barC || ALU[3], 'FTRL'); }
}
const fanD = (K, x, y, z, R = .24) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, b = (i + 1) / 9 * 6.283; K.quad([x, y, z], [x + Math.cos(a) * R, y + Math.sin(a) * R, z], [x + Math.cos(b) * R, y + Math.sin(b) * R, z], [x + Math.cos(b) * R, y + Math.sin(b) * R, z], W.PLAIN, hex('#3a3d40')); } };
export function acUnit(P, x, y, z = 0) { const { D } = P; D.box(x - .42, x + .42, y, y + .64, z + .12, z + .44, W.PLAIN, UNIT, 'FRLTD'); fanD(D, x - .1, y + .32, z + .465); D.box(x + .24, x + .38, y + .08, y + .56, z + .44, z + .46, W.PLAIN, hex('#8f918c'), 'F'); for (const q of [-.34, .34]) D.box(x + q - .02, x + q + .02, y - .06, y, z, z + .44, W.PLAIN, HC.zinc, 'FRLD'); }
export function meters(P, x, y, n = 3) { const { D } = P; D.box(x - .1, x + n * .3 + .02, y - .14, y - .1, 0, .06, W.PLAIN, YEL, 'FTD'); for (let i = 0; i < n; i++) { D.box(x + i * .3, x + .22 + i * .3, y, y + .3, .03, .2, W.PLAIN, UNIT, 'FRLTD'); D.box(x + .04 + i * .3, x + .18 + i * .3, y + .16, y + .25, .2, .205, W.PLAIN, hex('#33393c'), 'F'); D.rod([x + .11 + i * .3, y - .12, .06], [x + .11 + i * .3, y, .08], .015, W.PLAIN, YEL, 3); } }
// stairs up along a front: from (x0, y0) n steps toward dir, standing out by w; a rail beside them
export function stairs(P, x0, y0, dir, n, w = 1, o = {}) {
  const { H: B, D } = P, t = o.tread || .27, h = o.rise || .175, c = o.c || hex('#9b978d'), z0 = o.z || 0, rc = o.rail || hex('#4a5a5e'), X = i => x0 + dir * t * i; for (let i = 0; i < n; i++) { const a = X(i), b = X(i + 1); B.box(Math.min(a, b), Math.max(a, b), o.solid ? y0 : Math.max(y0, y0 + (i - 1.4) * h), y0 + (i + 1) * h, z0, z0 + w, W.CONC, mul(c, .92 + (i % 2) * .1), 'FTRL' + (o.solid ? '' : 'D')); }
  const e = z0 + w - .05; for (let i = 0; i <= n; i += 2) D.rod([X(i), y0 + i * h, e], [X(i), y0 + i * h + .95, e], .018, W.PLAIN, rc, 4); for (const q of [.95, .5]) D.rod([X(0), y0 + q, e], [X(n), y0 + n * h + q, e], q > .9 ? .028 : .016, W.PLAIN, rc, 5); return [X(n), y0 + n * h];
}
// a house: its front in frame f (its middle at 0, the ground before it at 0). bays, from left to right: w window, b veranda standing out behind glass, s small, t the glass of the stairs, d door, n nothing
export function villa(P, f, o = {}) {
  const { H: B, D, r } = P, w = o.W || 9, dp = o.D || 8, n = o.n || 3, fh = o.fh || 2.75, up = o.up || 0, Hh = n * fh + up, [L, c] = WALLS[o.wall || 'red'], tr = o.trim || hex('#a8a296'), bays = (o.bays || 'bwt').split(''), bw = w / bays.length, far = o.far, foot = o.foot || 0, alu = o.alu || any(r, ALU), v = mul(c, .94 + r() * .12);
  P.on(f, () => {
    B.box(-w / 2, w / 2, -foot, Hh, -dp, 0, L, v, o.back === false ? 'FRL' : 'FRLB'); if (o.back !== false) for (let k = o.from || 0; k < n; k++) for (let i = 0; i < bays.length; i++) { const x = w / 2 - bw * (i + .5), y = k * fh + up + 1, q = i % 2 ? .3 : .75, z = -dp - .02; B.quad([x + q, y, z], [x - q, y, z], [x - q, y + (i % 2 ? .6 : 1.3), z], [x + q, y + (i % 2 ? .6 : 1.3), z], PANE, WH, pane((i * 5 + k * 3 + (o.seed || 0)) % 8)); } if (!far) B.box(-w / 2 - .02, w / 2 + .02, -foot, .5, -dp, .03, W.STONE, hex('#8d877c'), 'FRLT');
    for (let k = 1; k < n; k++) if (!far || k === n - 1) B.box(-w / 2 - .03, w / 2 + .03, k * fh + up - .1, k * fh + up + .06, -dp - .03, .05, W.CONC, tr, 'FRLTDB');
    bays.forEach((b, i) => { const x = -w / 2 + bw * (i + .5); for (let k = o.from || 0; k < n; k++) { const y = k * fh + up, q = (i * 3 + k * 5 + (o.seed || 0)) % 8;
      if (b === 'w') win(P, x, y + .9, Math.min(1.9, bw * .62), 1.35, { k: q, c: alu, bars: !far && k === 0 && !o.nobars, far });
      else if (b === 's') win(P, x, y + 1.5, .62, .55, { k: q, c: alu, far });
      else if (b === 't') { if (k) { B.quad([x - .55, y - .6, .03], [x + .55, y - .6, .03], [x + .55, y + 1.5, .03], [x - .55, y + 1.5, .03], PANE, WH, pane(3)); if (!far) for (const e of [-.58, .58]) D.box(x + e - .04, x + e + .04, y - .6, y + 1.5, 0, .09, W.PLAIN, alu, 'FRL'); } else { B.quad([x - .6, 0, .03], [x + .6, 0, .03], [x + .6, 2.1, .03], [x - .6, 2.1, .03], W.PLAIN, hex('#3f474b')); B.box(x - .95, x + .95, 2.25, 2.4, 0, .9, W.PLAIN, tr, 'FRLTD'); if (!far) D.box(x - .1, x + .1, 2.18, 2.25, .3, .5, LAMP, hex('#ffe2b0'), 'FRLD'); } }
      else if (b === 'd') { if (!k) { B.quad([x - .5, 0, .03], [x + .5, 0, .03], [x + .5, 2.05, .03], [x - .5, 2.05, .03], W.PLAIN, any(r, [hex('#5a3a2a'), hex('#3f5a52'), hex('#6b6f70')])); if (!far) { D.box(x - .58, x + .58, 2.05, 2.12, 0, .1, W.PLAIN, alu, 'FTD'); B.box(x - .9, x + .9, 2.3, 2.4, 0, .8, W.PLAIN, tr, 'FRLTD'); } } else win(P, x, y + .9, 1.2, 1.3, { k: q, c: alu, far }); }
      else if (b === 'b') { if (k || o.lowbal) { const e = bw * .47, z = .95, a = y + .05; B.box(x - e, x + e, a - .15, a, 0, z, W.CONC, tr, 'FRLTD'); B.box(x - e, x + e, a, a + 1.02, 0, z - .06, L, mul(v, i % 2 ? 1 : .96), 'FRL'); B.box(x - e - .03, x + e + .03, a + 1, a + 1.08, 0, z, W.CONC, tr, 'FRLT'); B.quad([x - e, a + 1.08, z - .08], [x + e, a + 1.08, z - .08], [x + e, a + 2.45, z - .08], [x - e, a + 2.45, z - .08], PANE, WH, pane(q)); if (!far) for (const s of [-1, 1]) s > 0 ? B.quad([x + e, a + 1.08, z - .08], [x + e, a + 1.08, 0], [x + e, a + 2.45, 0], [x + e, a + 2.45, z - .08], PANE, WH, pane(q ^ 1)) : B.quad([x - e, a + 1.08, 0], [x - e, a + 1.08, z - .08], [x - e, a + 2.45, z - .08], [x - e, a + 2.45, 0], PANE, WH, pane(q ^ 1)); if (!far) for (let j = 0; j <= 4; j++) D.box(x - e + e * j / 2 - .03, x - e + e * j / 2 + .03, a + 1.08, a + 2.45, z - .1, z - .03, W.PLAIN, alu, 'FRL'); if (k === n - 1) B.box(x - e - .04, x + e + .04, a + 2.45, a + 2.6, 0, z + .04, W.CONC, tr, 'FRLTD'); } else if (!up) win(P, x, y + .8, bw * .6, 1.45, { k: q, c: alu, bars: !far, far }); } } });
    if (!far) { // what hangs on it
      const X = w / 2 - .16; D.rod([X, .1, .09], [X, Hh, .09], .05, W.PLAIN, hex('#a3a098'), 6); const g = -w / 2 + .22; D.rod([g, .3, .06], [g, Hh - .8, .06], .02, W.PLAIN, YEL, 4); for (let k = 1; k < n; k++) D.rod([g, k * fh + 2.35, .06], [g + bw * .8, k * fh + 2.35, .06], .018, W.PLAIN, YEL, 4); if (!up) meters(P, g + .1, 1.25, Math.min(4, n)); for (let i = 0; i < (o.ac ?? 2); i++) acUnit(P, -w / 2 + bw * (Math.floor(r() * bays.length) + .5) + bw * .36, (1 + Math.floor(r() * (n - 1))) * fh + up + .25); }
    if (!o.roof || o.roof === 'flat') { const y = Hh, q = hex('#a19c90'); B.box(-w / 2, w / 2, y, y + .95, -.16, 0, L, v, 'FBT'); B.box(-w / 2, w / 2, y, y + .95, -dp, -dp + .16, L, v, 'FBT'); for (const s of [-1, 1]) B.box(Math.min(s * w / 2, s * (w / 2 - .16)), Math.max(s * w / 2, s * (w / 2 - .16)), y, y + .95, -dp, 0, L, v, 'RLT'); B.box(-w / 2 - .05, w / 2 + .05, y + .92, y + 1.02, -.2, .06, W.PLAIN, q, 'FBTD'); if (o.back !== false) B.box(-w / 2 - .05, w / 2 + .05, y + .92, y + 1.02, -dp - .06, -dp + .2, W.PLAIN, q, 'FBTD'); B.quad([-w / 2, y + .02, 0], [w / 2, y + .02, 0], [w / 2, y + .02, -dp], [-w / 2, y + .02, -dp], W.PLAIN, hex('#3f7a5c')); }
    else { const y = Hh, e = .55, R = o.roof === 'hip' ? w * .28 : 0, t = y + (o.pitch || 1.9), rc = o.roofC || hex('#5b4a42'), F = [[-w / 2 - e, y, e], [w / 2 + e, y, e], [w / 2 + e, y, -dp - e], [-w / 2 - e, y, -dp - e]], A = [-w / 2 + (R || -e), t, -dp / 2], Z = [w / 2 - (R || -e), t, -dp / 2]; B.quad(F[0], F[1], Z, A, W.SEAM, rc); B.quad(F[2], F[3], A, Z, W.SEAM, rc); if (R) { B.quad(F[1], F[2], Z, Z, W.SEAM, mul(rc, .92)); B.quad(F[3], F[0], A, A, W.SEAM, mul(rc, .92)); } else { B.quad([w / 2, y, 0], [w / 2, y, -dp], [w / 2, t, -dp / 2], [w / 2, t, -dp / 2], L, v); B.quad([-w / 2, y, -dp], [-w / 2, y, 0], [-w / 2, t, -dp / 2], [-w / 2, t, -dp / 2], L, v); } B.box(-w / 2 - e, w / 2 + e, y - .16, y + .02, -dp - e, e, W.PLAIN, hex('#b9b3a4'), 'FRLD'); if (!far) B.rod([A[0], t + .04, -dp / 2], [Z[0], t + .04, -dp / 2], .11, W.PLAIN, mul(rc, .8), 6); }
  });
  return { w, dp, H: Hh };
}
// a row of roof tiles on a wall from u0 to u1, y its height there; the wall is w thick, its middle at x
export function tiled(P, u0, u1, x, y, w = .34, c = hex('#4b5257')) {
  const Y = typeof y === 'function' ? y : () => y, { H: B, D } = P, e = w / 2 + .16, n = Math.max(1, Math.ceil((u1 - u0) / Math.min(4, P.max))); for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, A = P.z(a), Z = P.z(b); B.quad([x - e, Y(a), A], [x, Y(a) + .26, A], [x, Y(b) + .26, Z], [x - e, Y(b), Z], W.PLAIN, c); B.quad([x, Y(a) + .26, A], [x + e, Y(a), A], [x + e, Y(b), Z], [x, Y(b) + .26, Z], W.PLAIN, c); B.quad([x + e, Y(a) - .02, A], [x - e, Y(a) - .02, A], [x - e, Y(b) - .02, Z], [x + e, Y(b) - .02, Z], W.PLAIN, mul(c, .6)); D.rod([x, Y(a) + .3, A], [x, Y(b) + .3, Z], .07, W.PLAIN, mul(c, .85), 5); }
  for (let u = u0 + .12; u < u1; u += .3) for (const s of [-1, 1]) D.rod([x + s * e * 1.02, Y(u) + .02, P.z(u)], [x + s * .06, Y(u) + .27, P.z(u)], .045, W.PLAIN, mul(c, 1.15), 4);
  B.box(x - e, x + e, Y(u0) - .02, Y(u0) + .1, P.z(u0) - .01, P.z(u0) + .03, W.PLAIN, mul(c, .8), 'F');
}
// a pole of concrete with all its wires' irons, a transformer, a lamp over the way (s: the side it stands on)
export function pole(P, s, x, u, y, o = {}) {
  const { H: B, D } = P, z = P.z(u), h = o.h || 9.4, c = hex('#96938b'); B.rod([x, y, z], [x, y + h, z], .17, W.CONC, c, 8, .11); if (o.guard !== 0) for (let i = 0; i < 6; i++) D.rod([x, y + .3 + i * .26, z], [x, y + .43 + i * .26, z], .175, W.PLAIN, i % 2 ? HC.black : YEL, 8, .174);
  for (const q of [h - 1.4, h - .5]) B.box(x - .85, x + .85, y + q, y + q + .09, z - .05, z + .05, W.PLAIN, HC.zinc, 'FBTD'); for (const q of [-.75, -.3, .3, .75]) D.rod([x + q, y + h - .42, z], [x + q, y + h - .2, z], .05, W.PLAIN, hex('#b9b2a4'), 6, .03);
  if (o.tr) for (const v of [-.4, .4]) { B.rod([x + v, y + h - 2.7, z + .05], [x + v, y + h - 1.75, z + .05], .24, W.PLAIN, HC.zinc, 9); D.rod([x + v, y + h - 1.75, z + .05], [x + v, y + h - 1.5, z + .05], .05, W.PLAIN, hex('#6e4a3a'), 5); }
  D.box(x - .17, x + .17, y + 2.5, y + 3.05, z + .12, z + .36, W.PLAIN, UNIT, 'FRLTD'); D.box(x - .13, x + .13, y + 3.5, y + 3.8, z + .1, z + .3, W.PLAIN, HC.dark, 'FRLTD');
  D.rod([x, y + 5.3, z], [x - s * 1.1, y + 5.7, z], .03, W.PLAIN, HC.zinc, 5); D.box(x - s * 1.4 - .24, x - s * 1.4 + .24, y + 5.62, y + 5.76, z - .11, z + .11, W.PLAIN, HC.zinc, 'FBRLT'); D.box(x - s * 1.4 - .2, x - s * 1.4 + .2, y + 5.6, y + 5.62, z - .08, z + .08, LAMP, hex('#ffe2b0'), 'D');
}

/* ---------- on a roof ---------- */
// a tank of blue or yellow plastic on its stand
export function tank(P, x, u, y, c = 0, R = .85, h = 1.5) {
  const { H: B, D } = P, z = P.z(u), k = [hex('#2f62a0'), hex('#d3a02c'), hex('#c9c6bc')][c], s = .5; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(x + a * R * .6 - .05, x + a * R * .6 + .05, y, y + s, z + b * R * .6 - .05, z + b * R * .6 + .05, W.PLAIN, HC.zinc, 'FBRL'); B.box(x - R * .8, x + R * .8, y + s - .08, y + s, z - R * .8, z + R * .8, W.PLAIN, HC.zinc, 'FBRLT');
  B.rod([x, y + s, z], [x, y + s + h, z], R, W.PLAIN, k, 14); for (const q of [.12, .38, .64, .9]) B.rod([x, y + s + h * q - .04, z], [x, y + s + h * q + .04, z], R * 1.03, W.PLAIN, mul(k, .86), 14, R * 1.03); B.rod([x, y + s + h, z], [x, y + s + h + R * .3, z], R, W.PLAIN, mul(k, 1.06), 14, R * .34); B.disc(x, y + s + h + R * .3, z, R * .34, W.PLAIN, k, 10); B.rod([x, y + s + h + R * .3, z], [x, y + s + h + R * .42, z], R * .22, W.PLAIN, mul(k, .7), 8);
  D.rod([x + R * .7, y + .02, z + R * .8], [x + R * .7, y + s + .3, z + R * .8], .03, W.PLAIN, hex('#a3a098'), 5); P.hard(x, u, R * .85, R * .85, y, y + s + h, 'furn');
}
// the little house of the stairs: a door toward the rider (s 0) or to a side
export function stairHouse(P, x, u, y, o = {}) {
  const { H: B, D } = P, [L, c] = WALLS[o.wall || 'white'], hx = o.hx || 1.35, hz = o.hz || 1.7, h = o.h || 2.4, f = P.frame(o.s ?? 0, o.s === 1 ? x - hx : o.s === -1 ? x + hx : x, o.s ? u : u - hz, y), dc = o.door || hex('#4f6b62'); P.box(B, x, u, hx, hz, y, y + h, L, c, 'FBRL'); P.box(B, x, u, hx + .22, hz + .22, y + h, y + h + .16, W.CONC, hex('#a7a297'), 'FBRLTD');
  P.on(f, () => { B.quad([-.45, .05, .02], [.45, .05, .02], [.45, 2, .02], [-.45, 2, .02], W.PLAIN, dc); D.box(-.52, .52, 2, 2.08, 0, .07, W.PLAIN, HC.zinc, 'FTD'); for (const q of [-.5, .5]) D.box(q - .03, q + .03, 0, 2, 0, .06, W.PLAIN, HC.zinc, 'FRL'); D.box(.28, .36, .95, 1.1, .02, .08, W.PLAIN, HC.zinc, 'FRLT'); D.box(-.09, .09, 2.14, 2.28, .02, .16, LAMP, hex('#ffe2b0'), 'FRLD'); }); P.hard(x, u, hx, hz, y, y + h, 'furn');
}
export function dish(P, x, u, y, a = .6) { const { D } = P, z = P.z(u), c = hex('#c2c4c0'); D.rod([x, y, z], [x, y + .8, z], .03, W.PLAIN, HC.zinc, 5); const m = [x + Math.sin(a) * .1, y + .95, z + Math.cos(a) * .1], n = [Math.sin(a) * .85, .5, Math.cos(a) * .85]; D.rod([m[0] - n[0] * .12, m[1] - n[1] * .12, m[2] - n[2] * .12], m, .06, W.PLAIN, c, 10, .38); D.rod(m, [m[0] + n[0] * .02, m[1] + n[1] * .02, m[2] + n[2] * .02], .38, W.PLAIN, mul(c, .8), 10, .05); D.rod(m, [m[0] + n[0] * .4, m[1] + n[1] * .4, m[2] + n[2] * .4], .015, W.PLAIN, HC.dark, 3); }
// a rack of solar panels facing where the sun stands (toward the far end)
export function solar(P, x, u, y, n = 3, rows = 1) { const { H: B, D } = P, bl = hex('#16233c'), w = 1.05; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * (w + .06), z0 = P.z(u + j * 2.1 - .8), z1 = P.z(u + j * 2.1 + .8), a = y + 1.25, b = y + .45; B.quad([X + w / 2, a, z0], [X + w / 2, b, z1], [X - w / 2, b, z1], [X - w / 2, a, z0], W.PLAIN, bl); B.quad([X - w / 2, a - .03, z0], [X - w / 2, b - .03, z1], [X + w / 2, b - .03, z1], [X + w / 2, a - .03, z0], W.PLAIN, hex('#8d9092')); for (const q of [-w / 2, w / 2]) D.rod([X + q, a, z0], [X + q, b, z1], .02, W.PLAIN, hex('#aeb2b2'), 4); D.rod([X, y, z0], [X, a, z0], .025, W.PLAIN, HC.zinc, 4); D.rod([X, y, z1], [X, b, z1], .025, W.PLAIN, HC.zinc, 4); for (const t of [.33, .66]) D.rod([X - w / 2, a + (b - a) * t + .005, z0 + (z1 - z0) * t], [X + w / 2, a + (b - a) * t + .005, z0 + (z1 - z0) * t], .006, W.PLAIN, hex('#7f8890'), 3); } }
// washing on a line from a to b ([x, y, u]): shirts, towels, sheets; it only hangs there. o.n: how many pieces
const LINEN = ['#d9d6cf', '#6c86a0', '#b98a7a', '#d8c48a', '#6f8a78', '#a85a50', '#c8ccd0', '#3f4a5c'].map(v => hex(v));
export function washing(P, a, b, o = {}) { const { D, r } = P, n = o.n || 7, sag = o.sag ?? .22, at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), P.z(a[2] + (b[2] - a[2]) * t)]; P.cable(a, b, sag, .01, HC.dark, 8); const dx = b[0] - a[0], dz = -(b[2] - a[2]), l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
  for (let i = 0; i < n; i++) { const t = (i + .5 + (r() - .5) * .3) / n, p = at(t), k = o.k ?? Math.floor(r() * 4), h = (o.h || .6) * (.8 + r() * .5), w = Math.min(l / n * .46, k === 1 ? h * .3 : k === 2 ? h * .24 : h * (.36 + r() * .3)), c = any(r, LINEN), d = mul(c, .8), q = .16 * (r() - .5), pt = (a, y) => [p[0] + ux * a + uz * q * y / h, p[1] - y, p[2] + uz * a - ux * q * y / h];
    const f = (a0, a1, y0, y1, b0 = a0, b1 = a1) => { const A = pt(a0, y0), B2 = pt(a1, y0), C2 = pt(b1, y1), D2 = pt(b0, y1); D.quad(D2, C2, B2, A, CLOTH, c); D.quad(C2, D2, A, B2, CLOTH, d); };
    if (k === 1) { f(-w, w, 0, h); f(-w * 1.85, -w, .04, h * .42, -w * 1.95, -w); f(w, w * 1.85, .04, h * .42, w, w * 1.95); } else if (k === 2) { f(-w, w, 0, h * .3); f(-w, -w * .08, h * .3, h * 1.15, -w * 1.05, -w * .2); f(w * .08, w, h * .3, h * 1.15, w * .2, w * 1.05); } else f(-w, w, 0, h); for (const e of k === 3 ? [-w * .8, 0, w * .8] : [-w * .7, w * .7]) { const e2 = pt(e, -.03); D.box(e2[0] - .012, e2[0] + .012, e2[1] - .05, e2[1] + .03, e2[2] - .012, e2[2] + .012, W.PLAIN, hex('#c9a23a'), 'FBRL'); } } }
// jars of soy and pepper paste, standing together
export function jars(P, x, u, y, n = 5, o = {}) { const { D, r } = P, c = hex('#4a2f24'); for (let i = 0; i < n; i++) { const X = x + (o.dx ?? 0) * i + (r() - .5) * .12 + (i % 2) * (o.dep ?? .38), z = P.z(u + (o.du ?? .5) * i), R = .17 + r() * .11, h = R * 2.3, k = mul(c, .8 + r() * .5); D.rod([X, y, z], [X, y + h * .55, z], R * .68, W.PLAIN, k, 9, R); D.rod([X, y + h * .55, z], [X, y + h, z], R, W.PLAIN, k, 9, R * .72); D.rod([X, y + h, z], [X, y + h + .05, z], R * .86, W.PLAIN, mul(k, 1.25), 9, R * .8); D.rod([X, y + h + .05, z], [X, y + h + .1, z], R * .4, W.PLAIN, mul(k, 1.1), 7, R * .2); D.disc(X, y + h + .05, z, R * .8, W.PLAIN, mul(k, 1.35), 9); } }
// the roof of a house from above: green or grey waterproof paint, a parapet. x0 x1 u0 u1: its edges; y: its floor; o.gap: sides without a parapet ('F' toward the rider, 'B', 'L', 'R'); o.foot: how far down its walls go
export const ROOFS = [hex('#3f7a5c'), hex('#4a8468'), hex('#7f7d76'), hex('#5a7f63'), hex('#8a6a55')];
export function roofTop(P, x0, x1, u0, u1, y, o = {}) {
  const { H: B, K } = P, c = o.c || ROOFS[0], [L, wc] = WALLS[o.wall || 'red'], ph = o.ph ?? .9, t = .16, foot = o.foot ?? 0; K.quad([x0, y, P.z(u0)], [x1, y, P.z(u0)], [x1, y, P.z(u1)], [x0, y, P.z(u1)], G.GRAIN, c); B.box(x0, x1, foot, y - .02, P.z(u1), P.z(u0), L, wc, o.walls || 'FBRL'); if (!ph) return;
  const gap = o.gap || '', q = hex('#a9a498'), cap = (a, b, e, f) => B.box(a, b, y + ph, y + ph + .08, e, f, W.PLAIN, q, 'FBRLT');
  if (!gap.includes('F')) { B.box(x0, x1, y - .02, y + ph, P.z(u0 + t), P.z(u0), L, wc, 'FB'); cap(x0 - .04, x1 + .04, P.z(u0 + t) - .04, P.z(u0) + .04); } if (!gap.includes('B')) { B.box(x0, x1, y - .02, y + ph, P.z(u1), P.z(u1 - t), L, wc, 'FB'); cap(x0 - .04, x1 + .04, P.z(u1) - .04, P.z(u1 - t) + .04); }
  if (!gap.includes('L')) { B.box(x0, x0 + t, y - .02, y + ph, P.z(u1), P.z(u0), L, wc, 'RL'); cap(x0 - .04, x0 + t + .04, P.z(u1), P.z(u0)); } if (!gap.includes('R')) { B.box(x1 - t, x1, y - .02, y + ph, P.z(u1), P.z(u0), L, wc, 'RL'); cap(x1 - t - .04, x1 + .04, P.z(u1), P.z(u0)); }
}

/* ---------- a wall of field stones, as it holds the gardens of old lanes ---------- */
let stones = null;
export function rubble() {
  if (stones) return stones; const t = TX.canvasTex(512, 512, (g, w, h) => { const r = TX.rng(31); g.fillStyle = '#5d564a'; g.fillRect(0, 0, w, h); const n = 6, rh = h / n;
    for (let j = 0; j < n; j++) { let x = -(j % 2) * 46 - r() * 20; const cut = []; while (x < w + 60) { const q = 62 + r() * 56; cut.push([x, q]); x += q; }
      for (const [a, q] of cut) for (const off of [0, w, -w]) { const X = a + off; if (X > w || X + q < 0) continue; const y = j * rh, s = Math.floor(a * 7 + j * 131) >>> 0, e = k => ((s * (k + 3) * 2654435761 >>> 0) % 1000) / 1000, m = 5, base = 128 + e(1) * 62, warm = e(2) * 16; const pts = [[X + m + e(3) * 12, y + m + e(4) * 8], [X + q / 2, y + m * .6 + e(5) * 5], [X + q - m - e(6) * 12, y + m + e(7) * 8], [X + q - m * .6, y + rh / 2], [X + q - m - e(8) * 10, y + rh - m - e(9) * 8], [X + q / 2, y + rh - m * .6 - e(10) * 5], [X + m + e(11) * 10, y + rh - m - e(12) * 8], [X + m * .6, y + rh / 2]];
        g.beginPath(); pts.forEach((p, i) => { const z = pts[(i + 1) % 8], c = [(p[0] + z[0]) / 2, (p[1] + z[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], c[0], c[1]) : g.moveTo(c[0], c[1]); }); g.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); const l = g.createLinearGradient(0, y, 0, y + rh); l.addColorStop(0, `rgb(${base + 34 + warm},${base + 28 + warm * .6},${base + 14})`); l.addColorStop(.45, `rgb(${base + warm},${base - 4 + warm * .6},${base - 16})`); l.addColorStop(1, `rgb(${base - 40 + warm},${base - 44},${base - 50})`); g.fillStyle = l; g.fill(); }
    } for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .55 ? 'rgba(50,46,38,.13)' : 'rgba(255,248,230,.10)'; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(86,104,52,.16)'; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 16, 0, 7); g.fill(); } }, { repeat: true });
  t.repeat.set(.36, .36); return stones = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .93, envMapIntensity: .55 });
}

/* ---------- a room that got a new beginning: what was built for it before stays where it is in the town, n metres further from its start ---------- */
export const behind = (room, n) => { const s = l => l && l.filter(q => q[0] >= n - 1e-6).map(([a, b, ...o]) => [a - n, ...(Array.isArray(l[0]) && l !== room.keys ? [b - n] : [b]), ...o]); return { ...room, d0: room.d0 + n, keys: s(room.keys), corners: s(room.corners), leaps: s(room.leaps), swing: s(room.swing) }; };
// a piece made for the room as it was (old: what behind gave), j: which one it was
export const moved = (old, n, j, f) => P => { const Q = Object.assign(Object.create(P), { room: old, a: P.a - n, b: P.b - n, dc: P.dc - n, solid: [], extra: [], ticks: [], n: 0, r: TX.rng(4000 + old.d0 + j * 71) }); f(Q);
  for (const s of Q.solid) P.solid.push({ ...s, u: s.u + n }); for (const [o, u, ...e] of Q.extra) P.extra.push([o, u + n, ...e]); for (const t of Q.ticks) P.ticks.push((u, dt) => t(u - n, dt)); };
// and its numbers: rows, rails, people
export const later = (list, n) => list.map(q => Array.isArray(q) ? [q[0] + n, ...q.slice(1)] : { ...q, u: q.u + n });
