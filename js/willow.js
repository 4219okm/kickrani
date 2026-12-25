/* 킥라니 — weeping willows, grown in code: a short stem that forks, boughs that rise and arch over to a rounded crown, and from them bunches of
   thin twigs that spring out, bend down and hang in curves of different length. A bunch is one bent strip with a picture of seven twigs on it, narrow
   where it leaves its bough: the twigs come to their ends one by one, so the hem is ragged and the tips thin out to nothing.
   The outer curtain lets the sun through and glows, inside it is dark. All the willows of a piece of the way are one mesh, with a second, plain one
   (every third bunch, twice as wide) for far off. Everything here is painted and grown in code. */
import * as THREE from 'three';
import * as TX from './tex.js';
import { leafMat } from './trees.js';

const TAU = Math.PI * 2, GOLD = 2.39996, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const MATS = {}, once = (k, f) => MATS[k] || (MATS[k] = f());

/* ---------- the picture: four strips side by side. 0-2: seven hanging twigs, their leaves in slanting pairs; 3: bark ---------- */
const W = 512, H = 1024, CELL = 128, LONG = 4.6;   // LONG: how many metres of twig the picture is high
function paint() {
  const r = TX.rng(4417), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  for (let q = 0; q < 3; q++) for (let k = 0; k < 7; k++) {
    const m = (k + .5) / 7, x0 = q * CELL + lerp(17, CELL - 17, m) + (r() - .5) * 7, end = H * ((k * 5 + q * 2) % 7 === 3 ? .985 : clamp(lerp(.7, 1.12, 1 - Math.abs(m - .5) * 1.4) * (.64 + .38 * r()), .45, .97)), f = r() * TAU, sw = 2 + r() * 4, light = 27 + ((k * 3 + q) % 7) * 2.6;
    const X = y => clamp(x0 + Math.sin(y / H * 5.2 + f) * sw + Math.sin(y / H * 13 + f * 2) * 1.4, q * CELL + 8, (q + 1) * CELL - 8);
    g.strokeStyle = `hsl(62,34%,${light - 2}%)`; for (let y = -8; y < end; y += 12) { g.lineWidth = lerp(2.6, 1.1, y / end); g.beginPath(); g.moveTo(X(y), y); g.lineTo(X(y + 12), Math.min(end, y + 12)); g.stroke(); }
    for (let y = 4 + r() * 16; y < end; y += 15 + r() * 9) { const t = y / end, small = lerp(1, .42, ss(.72, 1, t)); if (r() < ss(.5, 1, t) * .4) continue;   // toward the tip they are smaller and stand further apart
      for (const s of [-1, 1]) { const l = (30 + r() * 17) * small, a = s * (.2 + r() * .34), w = (2.5 + r() * .8) * lerp(1, .8, t), L = light + (r() - .35) * 15 + t * 5; g.save(); g.translate(X(y), y + (s > 0 ? 3 : -3)); g.rotate(-a); g.fillStyle = `hsl(${75 + r() * 17 - t * 7},${36 + r() * 10}%,${L}%)`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w * 1.5, l * .36, 0, l); g.quadraticCurveTo(-w * 1.5, l * .36, 0, 0); g.fill(); g.restore(); } }
  }
  g.fillStyle = '#4a4034'; g.fillRect(3 * CELL, 0, CELL, H); g.save(); g.beginPath(); g.rect(3 * CELL, 0, CELL, H); g.clip();
  for (let k = 0; k < 420; k++) { const x = 3 * CELL + r() * CELL, y = r() * H, h = 30 + r() * 120, b = (r() - .5) * 16; g.strokeStyle = `hsl(${30 + r() * 14},${12 + r() * 10}%,${14 + r() * 26}%)`; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(x, y - h / 2); g.quadraticCurveTo(x + b, y, x + b * .3, y + h / 2); g.stroke(); } g.restore();
  return g.getImageData(0, 0, W, H).data;
}
// its smaller copies are made here, not by the driver: an average thins the twigs out until nothing is left at thirty metres, so each copy is filled up again to
// the share of the picture that the first one covers; and no copy has a dark rim round a leaf
const CUT = .5;
function chain(d) {
  let w = W, h = H, a = new Float32Array(d.length); const av = [0, 0, 0, 0]; for (let i = 0; i < d.length; i += 4) if ((i >> 2) % W < 3 * CELL && d[i + 3] > 200) { for (let j = 0; j < 3; j++) av[j] += d[i + j]; av[3]++; }
  for (let j = 0; j < 3; j++) av[j] /= av[3] || 1; for (let i = 0; i < d.length; i += 4) { const k = d[i + 3] / 255; for (let j = 0; j < 3; j++) a[i + j] = d[i + j] * k; a[i + 3] = k; }
  const twigs = i => (i >> 2) % w < w * .75, full = q => { let n = 0; for (let i = 3; i < a.length; i += 4) if (twigs(i) && a[i] * q > CUT) n++; return n / (w * h * .75); }, goal = full(1), out = [];
  for (;;) {
    let k = 1; if (w < W) { let lo = .5, hi = 6; for (let i = 0; i < 9; i++) { k = (lo + hi) / 2; full(k) < goal ? lo = k : hi = k; } }
    const o = new Uint8Array(w * h * 4); for (let i = 0; i < a.length; i += 4) { const q = a[i + 3]; for (let j = 0; j < 3; j++) o[i + j] = q > .02 ? Math.min(255, a[i + j] / q) : av[j]; o[i + 3] = Math.min(255, q * (twigs(i) ? k : 1) * 255); } out.push({ data: o, width: w, height: h });
    if (w === 1 && h === 1) return out; const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), b = new Float32Array(w2 * h2 * 4), sx = w > 1 ? 1 : 0, sy = h > 1 ? 1 : 0;
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let j = 0; j < 4; j++) { const X = x << sx, Y = y << sy; b[(y * w2 + x) * 4 + j] = (a[(Y * w + X) * 4 + j] + a[(Y * w + X + sx) * 4 + j] + a[((Y + sy) * w + X) * 4 + j] + a[((Y + sy) * w + X + sx) * 4 + j]) / 4; }
    a = b; w = w2; h = h2;
  }
}
// The colour brings the picture down to the town's trees (their leaves throw back .11 of the green light, these .19 before their own shade: a willow is a little lighter than they are, by day and by night).
// aH: how many metres of twig lie between here and the bough (it swings by that), when in the swing it is, how much sky it sees
export const material = wind => once('mat', () => {
  const mips = chain(paint()), t = new THREE.DataTexture(mips[0].data, W, H); Object.assign(t, { mipmaps: mips, generateMipmaps: false, colorSpace: THREE.SRGBColorSpace, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, needsUpdate: true });
  const m = leafMat(t, null, null, new THREE.Color(.79, .72, .6), wind, { key: 'willow', vert: ' attribute vec3 aH; varying float vOpen;', frag: ' varying float vOpen;',
    sway: `vOpen = aH.z; float ph = wx * .7 + wd * .31 + position.x * .22 + position.z * .16 + aH.y, k = aH.x * sqrt( aH.x ) * .038 * gust, slow = sin( uWind * .8 + ph ) + .5 * sin( uWind * .37 + ph * .6 );
        transformed.x += slow * k + sin( uWind * 2.1 - aH.x * 1.3 + aH.y * 3. ) * aH.x * .012; transformed.z += cos( uWind * .66 + ph * 1.4 ) * k * .7 + cos( uWind * 1.8 - aH.x * 1.1 + aH.y * 2. ) * aH.x * .012; transformed.y += abs( slow ) * k * .12;`,
    // a curtain of twigs is no wall: the shade on it is that of what stands 8 m and more before it (houses, other trees), its own crown's is reckoned by how open it hangs
    past: 80, thru: `reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3( 1.12, 1.26, .4 ) * ( pow( thr, 3. ) * .55 + wrap * .21 ) * RECIPROCAL_PI * vOpen; directLight.color *= .4 + .6 * vOpen;` });
  m.roughness = .95; m.alphaTest = CUT * .8; m.userData.depth.alphaTest = CUT; return m; });

/* ---------- a mesh of bent strips ---------- */
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
class Strips {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.h = []; this.i = []; }
  v(p, n, u, v, c, h, f, o) { this.p.push(...p); this.n.push(...n); this.u.push(u, v); this.c.push(...c); this.h.push(h, f, o); }
  quad(k) { this.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  geometry() { const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); F('position', this.p, 3); F('normal', this.n, 3); F('uv', this.u, 2); F('color', this.c, 3); F('aH', this.h, 3); g.setIndex(this.i); g.computeBoundingSphere(); g.boundingSphere.radius += .4; return g; }
}
const wood = (S, pts, rs, n) => {   // a bough: n sides, or (n = 1) one upright strip
  const k0 = S.p.length / 3, m = n > 1 ? n + 1 : 2, u0 = 3 / 4 + .02, du = .21, v0 = Math.abs(pts[0][0] * 1.7 + pts[1][2]) % .5; pts.forEach((p, i) => { const d = unit(add(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)], -1)), a = unit(cross(d, Math.abs(d[1]) > .97 ? [1, 0, 0] : [0, 1, 0])), b = cross(a, d);
    for (let j = 0; j < m; j++) { const t = n > 1 ? j / n * TAU : j * Math.PI, e = n > 1 ? add(add([0, 0, 0], a, Math.cos(t)), b, Math.sin(t)) : add([0, 0, 0], b, Math.cos(t)), q = .8 - .3 * i / pts.length; S.v(add(p, e, rs[i]), n > 1 ? e : a, u0 + du * j / (m - 1), v0 + i / pts.length * .5, [q, q, q], 0, 0, 0); } });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = k0 + i * m + j; S.i.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
};
const bez = (a, b, c, d, t) => { const s = 1 - t, q = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; return [0, 1, 2].map(i => a[i] * q[0] + b[i] * q[1] + c[i] * q[2] + d[i] * q[3]); };

/* o: x y z its foot; h how high it stands, reach how far the boughs go; lean: metres its fork stands aside (x); low(x, z): how low a twig may hang there;
   tint; boughs. Returns the stem, for whoever draws trunks: { pts, rs } */
export class Willows {
  constructor() { this.near = new Strips(); this.far = new Strips(); }
  plant(o, r = TX.rng(Math.round(Math.abs(o.x * 131 + o.z * 17 + o.h * 1009)) + 7)) {
    const { x, y, z, h, reach } = o, lean = o.lean || 0, low = o.low || (() => -1e9), tint = o.tint || [1, 1, 1], nb = Math.min(11, o.boughs || 11), fork = [x + lean * .55, y + h * .3, z + (r() - .5) * .5], cx = x + lean * .8, cy = y + h * .5;
    const stem = { pts: [[x, y - .3, z], [x + lean * .08, y + h * .1, z], [x + lean * .3, y + h * .2, z + .06], fork], rs: [.46, .34, .28, .25].map(v => v * h / 9) };
    // how much sky a point of the crown sees: 0 at its heart, 1 on its outside; and the way out from there, for the light
    const open = p => ss(.42, .98, Math.hypot((p[0] - cx) / reach, Math.max(0, p[1] - cy) / (h * .5), (p[2] - fork[2]) / reach)), out = p => unit([(p[0] - cx) / reach, (p[1] - cy) / (h * .55) * .8 + .3, (p[2] - fork[2]) / reach]);
    // where bunches spring: on a bough or a side shoot, [place, the way it runs there, how far out (0..1), its top]
    const at = [], bough = (pts, rs, i) => { wood(this.near, pts, rs, 3); if (i % 3 !== 2) wood(this.far, [0, 2, 3].map(k => pts[k]), [0, 2, 3].map(k => rs[k]), 1); };
    for (let b = 0; b < nb; b++) {
      const q = Math.sqrt((b + .5) / nb), a = b * GOLD + (r() - .5) * .5 + (o.turn || 0), c = Math.cos(a), s = Math.sin(a), R = reach * (b ? lerp(.22, .86, q) : .1) * (.92 + r() * .16), hi = y + h * (1 - .23 * q * q) * (.97 + r() * .05), fall = h * lerp(.09, .2, q);
      const P = [fork, [fork[0] + c * R * .12, lerp(fork[1], hi, .72), fork[2] + s * R * .12], [fork[0] + c * R * .55, hi + fall * .8, fork[2] + s * R * .55], [fork[0] + c * R, hi - fall, fork[2] + s * R]], B = t => bez(...P, t), T = [0, .2, .42, .62, .82, 1], thick = h / 9 * lerp(.105, .14, q);
      bough(T.map(B), T.map(t => lerp(thick, .016, Math.pow(t, .7))), b);
      const dir = t => unit(add(B(Math.min(1, t + .04)), B(t - .04), -1)), n = Math.round(lerp(6, 9, q)); for (let i = 0; i < n; i++) { const t = i === n - 1 ? 1 : lerp(.36, .97, (i + r() * .8) / (n - 1)); at.push([B(t), dir(Math.min(.98, t)), q * t, i === n - 1 ? 0 : (i % 2 ? 1 : -1) * (.5 + r() * .8)]); }
      for (const t of [.42, .56, .7]) at.push([B(t + r() * .1), dir(t), q * t, (r() - .5) * 2.4, 1]);
      for (const [t, e] of [[.5 + r() * .1, 1], [.72 + r() * .1, -1]]) { const p = B(t), d = dir(t), w = e * (.7 + r() * .5), C = Math.cos(w), Z = Math.sin(w), f = unit([d[0] * C - d[2] * Z, .16, d[0] * Z + d[2] * C]), l = reach * lerp(.2, .36, q) * (.8 + r() * .4), m = add(add(p, f, l * .55), [0, .1, 0]), k = add(add(p, f, l), [0, -.22 * l, 0]), rr = lerp(thick, .016, Math.pow(t, .7)) * .7; wood(this.near, [p, m, k], [rr, rr * .6, .012], 1);
        for (const [g, sd] of [[.4, e], [.6, -e], [.8, e], [1, 0]]) at.push([g < 1 ? bez(p, p, m, k, g) : k, f, q * lerp(t, 1, .6 * g), sd * .8]); }
    }
    at.forEach(([p, d, q, sd, crest], i) => {
      const flat = unit([d[0], 0, d[2]]), side = [-flat[2], 0, flat[0]], up = crest ? 1 : lerp(.8, .25, q), d0 = unit(add(add([flat[0], up, flat[2]], side, sd), [0, 0, 0])), sky = open(p);   // crest: a short spray that rounds the crown's top
      const reachDown = crest ? 0 : y + h * (q > .4 ? .36 * r() * r() - .07 + (r() < .2 ? .16 : 0) : .06 + .32 * r()), X = p[0] + d0[0] * .7, Z = p[2] + d0[2] * .7, floor = Math.max(reachDown, low(X, Z)); let L = crest ? 1.5 + r() * 1 : p[1] - floor + .5; if (L < .9) return; L = Math.min(L, LONG * 1.4) * (crest ? 1 : .93 + r() * .07);
      const seg = crest ? 3 : L > 2.6 ? 5 : 4, bend = crest ? 1.7 : 1 + r() * .9, cell = Math.floor(r() * 3), phase = r() * 1.4, tone = .9 + r() * .2, bow = .05 + r() * .12, face = (r() - .5) * 1.5, tw = (r() - .5) * .5, w = (crest ? .34 : .3 + r() * .12) * (h / 9 * .4 + .6), far = i % 3 === 0;
      for (const [S, sg, wide] of far ? [[this.near, seg, w], [this.far, Math.min(3, seg - 1), w * 1.95]] : [[this.near, seg, w]]) {
        let c = p, was = 0; const k0 = S.p.length / 3; for (let j = 0; j <= sg; j++) {
          const t = Math.pow(j / sg, sg > 3 ? 1.45 : 1.25) * L; for (let m = 0; m < 3 && j; m++) { const u = was + (t - was) * (m + .5) / 3, b = ss(0, bend, u), dn = unit([flat[0] * bow * (1 - 1.7 * u / L), -1, flat[2] * bow * (1 - 1.7 * u / L)]); c = add(c, unit(add([d0[0] * (1 - b), d0[1] * (1 - b), d0[2] * (1 - b)], dn, b)), (t - was) / 3); } was = t;
          // the strip lies across the way out (it is seen broad from outside), turned a little, each bunch its own way
          const o1 = unit([c[0] - cx, 0, c[2] - fork[2]]), a = face + tw * t, C = Math.cos(a), Q = Math.sin(a), ax = [-o1[2] * C + o1[0] * Q, 0, o1[0] * C + o1[2] * Q], hw = Math.max(.05, wide * ss(-.15, .55, t / Math.min(L, 3)) * lerp(1, .84, t / L)), so = Math.max(sky * .55, open(c)), n = out(c);
          const sh = lerp(.34, 1, so) * lerp(.84, 1, ss(.1, .8, (c[1] - y) / h)) * tone, tip = t / L * .5 + (tone - 1), col = [sh * tint[0] * lerp(1, 1.1, tip), sh * tint[1] * lerp(1, 1.04, tip), sh * tint[2] * lerp(1, .84, tip)], v = L > LONG ? t / L : 1 - (L - t) / LONG;
          for (const e of [-1, 1]) S.v(add(c, ax, e * hw), unit(add(n, ax, e * .25)), (cell + .5 + e * .485) / 4, clamp(v, .002, .998), col, t, phase, so); if (j) S.quad(k0 + (j - 1) * 2);
        } } });
    return stem;
  }
  // one draw: the near mesh, from dist on the plain one. mid: where along z they stand
  lod(mat, cast, dist = 46) { const l = new THREE.LOD(), f = S => { const m = new THREE.Mesh(S.geometry(), mat); m.castShadow = cast; m.receiveShadow = true; m.customDepthMaterial = mat.userData.depth; return m; }, a = f(this.near), z = a.geometry.boundingSphere.center.z; l.position.z = z; l.addLevel(a, 0); l.addLevel(f(this.far), dist); for (const m of l.children) m.geometry.translate(0, 0, -z); return l; }
}
