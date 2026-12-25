/* 킥라니 — the way bends. The course is laid out straight along z so that lanes, traffic and collisions stay simple; what is drawn is
   bent: every built-in material sets its vertices along the way as it really runs, turned with it: round a corner of 판교 the road, the
   houses on both sides and everything on it swing round, and the sky with its sun swings past behind them. The bends stand still in
   the world (they are a heading and a grade by the metre, integrated), so a curve is seen coming, ridden through and left behind.
   Near the rider nothing moves: at z = 0 the drawing and the course are the same.
   Pure part first (tests/unit/bend.test.mjs), then the hook into three.js. */
export const REACH = 340;   // the horizon of the street; beyond it the way runs straight on
export const CELL = 4, BACK = 40, NODES = (REACH + 20 + BACK) / CELL;
const STEP = 2, TAU = Math.PI * 2, ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// a corner: the heading goes from 0 to 1 over the stretch, its curvature growing over the first quarter, steady, and dying away over the last
const EASE = .28, corner = t => { t = Math.max(0, Math.min(1, t)); const e = EASE, A = 1 - e, f = u => e * (u * u * u - u * u * u * u / 2); return (t < e ? f(t / e) : t > 1 - e ? A - f((1 - t) / e) : e / 2 + t - e) / A; };
// parts: [d0, d1, lateral, vertical]: where the way may sway and how strongly (1: the full swing); loop: the length of a lap
export class Way {
  // o.turns: the corners, [from, to, rad (right positive)]; o.at0: the bearing at 0 (rad, clockwise from north)
  // o.head, o.climb: the bearing (rad) and the grade by the metre, given as they are instead
  constructor(parts, loop, o = {}) {
    const { turn = .23, wave = 500, grade = .036, roll = 640, ease = 130, turns = [], at0 = 0 } = o, n = Math.ceil(loop / STEP);
    this.loop = loop; this.n = n; this.step = loop / n; this.H = new Float64Array(n + 1); this.V = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) { const d = i * this.step; this.H[i] = at0; for (const [a, b, r] of turns) this.H[i] += r * corner((d - a) / (b - a));
      if (i < n) for (const [a, b, k = 1, kv = k] of parts) { if (d <= a || d >= b) continue; const L = b - a, u = d - a, e = Math.min(ease, L * .35), w = ss(u / e) * ss((b - d) / e), W = L / Math.max(1, Math.round(L / wave)), G = L / Math.max(1, Math.round(L / roll)), s = Math.round(a / 7) % 2 ? 1 : -1;
        this.H[i] += k * w * turn * s * (Math.sin(TAU * u / W) + .34 * Math.sin(TAU * u / W * 2.3 + 1)); this.V[i] += kv * w * grade * (Math.sin(TAU * u / G + 2.1) + .3 * Math.sin(TAU * u / G * 2.6)); } }
    if (o.head) for (let i = 0; i <= n; i++) { this.H[i] = o.head(i * this.step); this.V[i] = o.climb ? o.climb(i * this.step) : 0; }
    // what a lap turns altogether: whole turns, or (a way with two ends) nothing is said about what comes after
    this.V[n] = this.V[0]; this.T = o.head ? 0 : this.H[n] - this.H[0];
    const int = f => { const r = new Float64Array(n + 1); for (let i = 0; i < n; i++) r[i + 1] = r[i] + f(i) * this.step; return r; }, mid = i => (this.H[i] + this.H[i + 1]) / 2;
    this.X = int(i => Math.sin(mid(i))); this.F = int(i => Math.cos(mid(i))); this.Y = int(i => (this.V[i] + this.V[i + 1]) / 2);
    // the bearing with its corners taken out, over 420 m either side: what the hour's sun goes by (skyTurn)
    // (a ramp that curls round by more than half a turn counts as what is left of it the other way: else the sun would walk once round the sky on the straight way before and after it)
    const curls = turns.filter(q => Math.abs(q[2]) > Math.PI + .01), J = this.H.slice(); for (const [a, b, r] of curls) { const w = Math.sign(r) * TAU; this.C = (this.C || 0) + w; for (let i = 0; i <= n; i++) J[i] -= w * Math.max(0, Math.min(1, (i * this.step - a) / (b - a))); }
    const R = Math.round(420 / this.step); this.S = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { let a = 0, w = 0; for (let k = -R; k <= R; k += 4) { let j = i + k, l = 0; if (o.head) j = Math.max(0, Math.min(n, j)); else { l = Math.floor(j / n); j -= l * n; } const q = R + 1 - Math.abs(k); a += (J[j] + l * (this.T - (this.C || 0))) * q; w += q; } this.S[i] = a / w; }
  }
  at(a, d) { const l = Math.floor(d / this.loop), f = (d - l * this.loop) / this.step, i = Math.min(this.n - 1, Math.floor(f)), t = f - i; return a[i] + (a[i + 1] - a[i]) * t + l * (a === this.H ? this.T : a === this.S ? this.T - (this.C || 0) : a === this.V ? 0 : a[this.n]); }
  heading(d) { return this.at(this.H, d); }          // which way it goes at d: radians, clockwise from north; it goes on counting through whole turns
  slow(d) { return this.at(this.S, d); }
  skyTurn(d) { return this.at(this.H, d) - this.at(this.S, d); }   // how far a corner has the rider turned away from where the stretch as a whole goes
  grade(d) { return this.at(this.V, d); }
  curve(d) { return (this.heading(d + 6) - this.heading(d - 6)) / 12; }   // 1/m, right turn positive
  // where the way at d + s lies, seen from the rider at d: [right, up, ahead, turned by (rad)]
  off(d, s) { const c = Math.cos(this.heading(d)), q = Math.sin(this.heading(d)), x = this.at(this.X, d + s) - this.at(this.X, d), f = this.at(this.F, d + s) - this.at(this.F, d); return [x * c - f * q, this.at(this.Y, d + s) - this.at(this.Y, d) - this.grade(d) * s, x * q + f * c, this.heading(d + s) - this.heading(d)]; }
  // the drawn way: a line through points that stand every CELL metres in the world, from BACK behind the rider to beyond REACH, seen from
  // d. out: [right, up, ahead, turned by] each; returns how far d is past the first point's cell. Fixed points, so what is drawn does not swim as they pass
  nodes(d, out) {
    const c = this.cell(d), a = d - c, t = c / CELL, mix = A => this.at(A, a) * (1 - t) + this.at(A, a + CELL) * t;
    // the line's own place at d, so that nothing moves at the rider; the bearing is the true one, evened out over a step, so that the view
    // swings round a sharp corner without a jerk at every point
    const H = this.H, h = (this.at(H, d - .75) + this.at(H, d - .25) + this.at(H, d + .25) + this.at(H, d + .75)) / 4, x0 = mix(this.X), f0 = mix(this.F), y0 = mix(this.Y), g = this.grade(d), C = Math.cos(h), S = Math.sin(h);
    for (let i = 0; i < NODES; i++) { const e = a - BACK + i * CELL, x = this.at(this.X, e) - x0, f = this.at(this.F, e) - f0, o = i * 4; out[o] = x * C - f * S; out[o + 1] = this.at(this.Y, e) - y0 - g * (e - d); out[o + 2] = x * S + f * C; out[o + 3] = this.at(this.H, e) - h; }
    return c;
  }
  cell(d) { return ((d % CELL) + CELL) % CELL; }
}
// how far aside something stands where the way turns: on the inner side of a sharp corner what stands far off is drawn together, never past
// the corner's own middle (k: 1/m, right positive)
const FOLD = .5, SOFT = .34;
export const inner = (x, k) => { const q = x * k; return q > FOLD ? (FOLD + SOFT * (1 - Math.exp(-(q - FOLD) / SOFT))) / k : x; };

// ---- three.js ----
// what is drawn this picture. z: where the rider stands in it: a little behind 0 when the picture falls between two steps of the game (js/main.js between). The way
// turns about that point: about any other, everything close by would swing from side to side in a corner with every picture that comes early or late
const NOW = { n: new Float32Array(NODES * 4), c: 0, z: 0, on: false };
const _o = { x: 0, y: 0, z: 0, a: 0 };
// where something at (x, y, z) of the course is drawn (world; ahead is negative), and how far it is turned (a, rad, right positive). One object, used again
export function put(x, y, z, o = _o) {
  if (!NOW.on) { o.x = x; o.y = y; o.z = z; o.a = 0; return o; }
  const s = NOW.z - z, v = (s + BACK + NOW.c) / CELL, u = Math.max(0, Math.min(NODES - 1.001, v)), i = Math.floor(u), t = u - i, n = NOW.n, m = k => n[i * 4 + k] * (1 - t) + n[i * 4 + 4 + k] * t;
  const a = m(3), i0 = Math.max(0, i - 1), i1 = Math.min(NODES - 1, i + 2), k0 = (n[i * 4 + 7] - n[i0 * 4 + 3]) / ((i + 1 - i0) * CELL), k1 = (n[i1 * 4 + 3] - n[i * 4 + 3]) / ((i1 - i) * CELL), X = inner(x, k0 + (k1 - k0) * t), r = (v - u) * CELL, C = Math.cos(a), S = Math.sin(a);
  o.x = m(0) + X * C + r * S; o.y = y + m(1); o.z = NOW.z - m(2) + X * S - r * C; o.a = a; return o;
}
// the way's own line: how far it is drawn beside and above where it stands
export const bendX = z => put(0, 0, z).x, bendY = z => put(0, 0, z).y;
let uN = null, uC = null;
export const GLSL = `uniform vec4 bendN[ ${NODES} ]; uniform vec4 bendC;
vec3 bendWay( vec3 w ){ if ( bendC.z < .5 ) return w; float v = ( ${BACK}. + bendC.y - w.z + bendC.x ) / ${CELL}., u = clamp( v, 0., ${NODES - 1}. - .001 ), i = floor( u ), t = u - i; int j = int( i );
  vec4 a = bendN[ j ], b = bendN[ j + 1 ], n = mix( a, b, t ); int p = max( 0, j - 1 ), q = min( ${NODES - 1}, j + 2 );
  float k = mix( ( b.w - bendN[ p ].w ) / ( float( j + 1 - p ) * ${CELL}. ), ( bendN[ q ].w - a.w ) / ( float( q - j ) * ${CELL}. ), t ), g = w.x * k, r = ( v - u ) * ${CELL}., C = cos( n.w ), S = sin( n.w );
  float x = g > ${FOLD} ? ( ${FOLD} + ${SOFT} * ( 1. - exp( - ( g - ${FOLD} ) / ${SOFT} ) ) ) / k : w.x;
  return vec3( n.x + x * C + r * S, w.y + n.y, bendC.y - n.z + x * S - r * C ); }`;
export const uniforms = () => ({ bendN: { value: uN }, bendC: { value: uC } });
export function install(THREE) {
  // one set of values for every material: clone() hands back the same one (of an array three.js copies only the list), so setting it once a frame is enough
  class Shared extends THREE.Vector4 { clone() { return this; } }
  uC = new Shared(0, 0, 0, 0); uN = Array.from({ length: NODES }, () => new THREE.Vector4());
  const C = THREE.ShaderChunk, was = C.project_vertex, line = 'mvPosition = modelViewMatrix * mvPosition;'; if (!was.includes(line)) throw new Error('project_vertex');
  C.project_vertex = was.replace(line, `#if defined( HAS_BEND ) && ! defined( NO_BEND )
	mvPosition = modelMatrix * mvPosition; mvPosition.xyz = bendWay( mvPosition.xyz ); mvPosition = viewMatrix * mvPosition;
#else
	${line}
#endif`);
  // shadows are cast and received on the straight course (the depth materials do not bend, nor does worldPosition), so they agree
  for (const k of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap', 'points', 'dashed', 'sprite', 'normal']) {
    const l = THREE.ShaderLib[k]; if (!l) continue; Object.assign(l.uniforms, uniforms());
    l.vertexShader = '#define HAS_BEND\n' + l.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL);
    if (k === 'sprite') { const a = 'vec4 mvPosition = modelViewMatrix[ 3 ];'; if (!l.vertexShader.includes(a)) throw new Error('sprite'); l.vertexShader = l.vertexShader.replace(a, 'vec4 mvPosition = viewMatrix * vec4( bendWay( modelMatrix[ 3 ].xyz ), 1. );'); }
  }
  // what is tested against the view is tested where it is drawn; the sun's own box (straight = 1) sees the course
  const P = THREE.Frustum.prototype, test = P.intersectsSphere, S = new THREE.Sphere();
  P.intersectsSphere = function (s) {
    if (!NOW.on || this.straight || s.radius > 600) return test.call(this, s);
    // a long piece is looked at in three places of its length: its ends swing further than its middle
    const { x, y, z } = s.center, r = s.radius; if (r < 14) { const o = put(x, y, z); S.center.set(o.x, o.y, o.z); S.radius = r * 1.35; return test.call(this, S); }
    for (const k of [0, .55, -.55]) { const o = put(x, y, z - r * k); S.center.set(o.x, o.y, o.z); S.radius = r * .95; if (test.call(this, S)) return true; } return false; };
}
export function set(way, d, z = 0) {   // way: null for none; d: how far along it the rider is, z: where they stand
  if (!way) { NOW.on = false; uC.set(0, 0, 0, 0); return; }
  NOW.z = z; NOW.c = way.nodes(d, NOW.n); const n = NOW.n; NOW.on = false; for (let i = 0; i < NODES * 4; i++) if (i % 4 !== 2 && Math.abs(n[i]) > 1e-4) { NOW.on = true; break; }
  for (let i = 0; i < NODES; i++) uN[i].set(n[i * 4], n[i * 4 + 1], n[i * 4 + 2], n[i * 4 + 3]); uC.set(NOW.c, z, NOW.on ? 1 : 0, 0);
}

// geometry with long pieces along the way gets vertices in between, or it would cut the corner. az: how much each local axis runs along
// the way (the third row of the object's matrix). Every edge longer than max is halved, whichever triangle asks, so no cracks open
export function split(g, max = 10, az = [0, 0, 1]) {
  const P = g.attributes.position, names = Object.keys(g.attributes); if (names.some(k => g.attributes[k].isInterleavedBufferAttribute) || Object.keys(g.morphAttributes || {}).length) return g;
  const zOf = new Array(P.count); let lo = Infinity, hi = -Infinity; for (let i = 0; i < P.count; i++) { const z = zOf[i] = P.getX(i) * az[0] + P.getY(i) * az[1] + P.getZ(i) * az[2]; lo = Math.min(lo, z); hi = Math.max(hi, z); }
  if (hi - lo <= max) return g;
  const src = g.index ? Array.from(g.index.array) : Array.from({ length: P.count }, (_, i) => i), A = names.map(k => ({ k, n: g.attributes[k].itemSize, T: g.attributes[k].array.constructor, norm: g.attributes[k].normalized, a: Array.from(g.attributes[k].array) })), mid = new Map(); let any = false;
  const half = (i, j) => { const key = i < j ? i * 1e7 + j : j * 1e7 + i; let m = mid.get(key); if (m === undefined) { m = zOf.length; for (const q of A) for (let c = 0; c < q.n; c++) q.a.push((q.a[i * q.n + c] + q.a[j * q.n + c]) / 2); zOf.push((zOf[i] + zOf[j]) / 2); mid.set(key, m); } return m; };
  const long = (i, j) => Math.abs(zOf[i] - zOf[j]) > max;
  const cut = list => { const st = list, out = []; while (st.length) { const c = st.pop(), b = st.pop(), a = st.pop(), ab = long(a, b), bc = long(b, c), ca = long(c, a); if (!ab && !bc && !ca) { out.push(a, b, c); continue; } any = true;
      if (ab && bc && ca) { const x = half(a, b), y = half(b, c), z = half(c, a); st.push(a, x, z, x, b, y, z, y, c, x, y, z); }
      else if (ab && bc) { const x = half(a, b), y = half(b, c); st.push(x, b, y, a, x, y, a, y, c); } else if (bc && ca) { const x = half(b, c), y = half(c, a); st.push(x, c, y, b, x, y, b, y, a); } else if (ca && ab) { const x = half(c, a), y = half(a, b); st.push(x, a, y, c, x, y, c, y, b); }
      else if (ab) { const x = half(a, b); st.push(a, x, c, x, b, c); } else if (bc) { const x = half(b, c); st.push(b, x, a, x, c, a); } else { const x = half(c, a); st.push(c, x, b, x, a, b); } } return out; };
  const gs = g.groups && g.groups.length ? g.groups : null, idx = [], groups = [];
  if (gs) for (const q of gs) { const o = cut(src.slice(q.start, q.start + q.count)); groups.push({ start: idx.length, count: o.length, materialIndex: q.materialIndex }); for (const i of o) idx.push(i); } else for (const i of cut(src)) idx.push(i);
  if (!any) return g;
  const n = g.clone(); n.userData = {}; for (const q of A) { const at = g.attributes[q.k].clone(); at.array = new q.T(q.a); at.count = q.a.length / q.n; at.normalized = q.norm; n.setAttribute(q.k, at); }
  n.setIndex(idx); n.clearGroups(); for (const q of groups) n.addGroup(q.start, q.count, q.materialIndex); n.boundingBox = n.boundingSphere = null; return n;
}
