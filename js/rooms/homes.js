/* What the rooms among dwellings share (estate.js, hill.js, roofs.js): buildings that stay straight beside a corner of the way, painted signs,
   hedges and pines, parked cars, the houses of a hill with all that hangs on them.
   Straight beside a corner: a room is laid out along its way, and the shader bends whatever stands beside a corner with it. What is built inside
   rigid() is given in the metres of one straight leg carried on past the corner; its points are looked up on the bent way, so it is drawn
   square again. It works on the outer side of a corner and beside straight legs, not on the inner side. */
import * as THREE from 'three';
import * as BEND from '../bend.js';
import * as TX from '../tex.js';
import * as ROAD from '../roads.js';
import * as CITY from '../city.js';
import * as FC from '../facade.js';
import { KIT } from '../promenade.js';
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
    const bad = (i, j) => { const k = id(i, j); let b = far.get(k); if (b === undefined) { const a = i - v0, c = j - v0; if (Math.abs(T[a] - T[c]) < .02 && Math.abs(T[a]) < .01) b = 0; else { const q = map((pos[i * 3] + pos[j * 3]) / 2, (pos[i * 3 + 2] + pos[j * 3 + 2]) / 2); b = Math.hypot(q[0] - (X[a] + X[c]) / 2, q[1] - (U[a] + U[c]) / 2) > .07 + .004 * Math.abs(q[0]) ? 1 : 0; } far.set(k, b); } return b; };
    const half = (i, j) => { const k = id(i, j); let m = mid.get(k); if (m === undefined) { m = pos.length / 3; for (const q of A) for (let c = 0; c < q.s; c++) q.a.push((q.a[i * q.s + c] + q.a[j * q.s + c]) / 2); const q = map(pos[m * 3], pos[m * 3 + 2]); X.push(q[0]); U.push(q[1]); T.push(q[2] - L.H); mid.set(k, m); } return m; };
    const st = idx.splice(i0); while (st.length) { const c = st.pop(), b = st.pop(), a = st.pop(), p = bad(a, b), q = bad(b, c), r = bad(c, a);
      if (!p && !q && !r) idx.push(a, b, c); else if (p && q && r) { const x = half(a, b), y = half(b, c), z = half(c, a); st.push(a, x, z, x, b, y, z, y, c, x, y, z); }
      else if (p && q) { const x = half(a, b), y = half(b, c); st.push(x, b, y, a, x, y, a, y, c); } else if (q && r) { const x = half(b, c), y = half(c, a); st.push(x, c, y, b, x, y, b, y, a); } else if (r && p) { const x = half(c, a), y = half(a, b); st.push(x, a, y, c, x, y, c, y, b); }
      else if (p) { const x = half(a, b); st.push(a, x, c, x, b, c); } else if (q) { const x = half(b, c); st.push(b, x, a, x, c, a); } else { const x = half(c, a); st.push(c, x, b, x, a, b); } }
  }
  const nor = A[1].a; for (let v = v0; v < pos.length / 3; v++) { const i = v - v0, a = -T[i], c = Math.cos(a), s = Math.sin(a), nx = nor[v * 3], nz = nor[v * 3 + 2]; pos[v * 3] = X[i]; pos[v * 3 + 2] = dc - U[i]; nor[v * 3] = nx * c - nz * s; nor[v * 3 + 2] = nx * s + nz * c; }
}
// everything the piece P is given inside fn stands straight in the leg at u0; near: about where along the bent way it is
export function rigid(P, u0, near, fn) {
  const kits = () => [P.K, P.H, P.D, P.GL, ...P.mine.map(q => q.K)], was = new Map(kits().map(k => [k, [k.p.length / 3, k.i.length]])), l0 = P.L.p.length / 3, s0 = P.solid.length, e0 = P.extra.length; fn();
  for (const k of kits()) { const [v, i] = was.get(k) || [0, 0]; if (k.p.length / 3 > v) warp(P, u0, near, [{ a: k.p, s: 3 }, { a: k.n, s: 3 }, { a: k.c, s: 3 }, { a: k.x, s: 3 }], v, k.i, i); }
  if (P.L.p.length / 3 > l0) warp(P, u0, near, [{ a: P.L.p, s: 3 }, { a: P.L.n, s: 3 }], l0, null, 0);
  for (const s of P.solid.slice(s0)) { const q = spot(P, u0, s.x, s.u, near), c = Math.abs(Math.cos(q[2])), d = Math.abs(Math.sin(q[2])), hx = s.hx * c + s.hz * d; s.hz = s.hx * d + s.hz * c; s.hx = hx; s.x = q[0]; s.u = q[1]; }
  for (const e of P.extra.slice(e0)) { const o = e[0], q = spot(P, u0, o.position.x, e[1], near); o.position.x = q[0]; e[1] = q[1]; if (o.userData.prop) for (const i of o.userData.prop.items) i[3] = (i[3] || 0) - q[2]; else o.rotation.y -= q[2]; }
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
export function sheet(list, W0 = 1024, H0 = 1024) {
  let S = null; return () => { if (S) return S;
    const c = document.createElement('canvas'); c.width = W0; c.height = H0; const g = c.getContext('2d'), uv = {}, r = TX.rng(77); let x = 0, y = 0, row = 0;
    for (const [id, w, h, draw] of [...list].sort((a, b) => b[2] - a[2])) { if (x + w > W0) { x = 0; y += row + 2; row = 0; } if (y + h > H0) { console.warn('sheet is full', id); break; } g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h, r); g.restore(); uv[id] = [(x + .6) / W0, (y + .6) / H0, (x + w - .6) / W0, (y + h - .6) / H0]; x += w + 2; row = Math.max(row, h); }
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
export function mark(P, S, id, x, u, w, l, y = .03, tint = [1, 1, 1], turn = 0) { const s = S(), K = P.own(s.mat, { cast: false }), [a, b, c, d] = s.uv[id], z0 = P.z(u - l / 2), z1 = P.z(u + l / 2), Y = typeof y === 'function' ? y : () => y, q = turn ? [c, b, a, b, a, d, c, d] : [a, d, c, d, c, b, a, b]; K.quad([x - w / 2, Y(u - l / 2), z0], [x + w / 2, Y(u - l / 2), z0], [x + w / 2, Y(u + l / 2), z1], [x - w / 2, Y(u + l / 2), z1], 0, tint, q); }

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
// real ones (the lighter copies js/roads.js keeps of the models): list [[x, u, yaw, look (0 sedan, 1 suv, 2 small, 3 big, 4 truck), y]]; each look is one draw
export function cars(P, list, fine = 0) {
  const S = ROAD.shapes(), by = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1); if (!S.length) { for (const c of list) boxCar(P, c[0], c[1], c[2], c[4] || 0); return; }
  for (const c of list) { const k = c[3] % S.length; by.get(k) ? by.get(k).push(c) : by.set(k, [c]); }
  for (const [k, l] of by) { const M = new THREE.InstancedMesh(fine ? S[k].N : S[k].F, S[k].mat, l.length); l.forEach(([x, u, yaw, , y = 0], i) => M.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, P.z(u)), q.setFromAxisAngle(e, yaw), one))); M.castShadow = true; M.receiveShadow = true; M.computeBoundingSphere(); P.stand(M, 0, 0, P.dc); }
}
export const carLen = k => { const S = ROAD.shapes(); return S.length ? S[k % S.length].len : 4.5; };
