/* 킥라니 — the way bends. The course is laid out straight along z so that lanes, traffic and collisions stay simple; what is drawn is
   bent: every built-in material moves its vertices sideways and up by how far the way swings from here to there. The bends stand
   still in the world (they are a heading and a grade by the metre, integrated), so a curve is seen coming, ridden through and left
   behind. Near the rider nothing moves: at z = 0 the drawing and the course are the same.
   Pure part first (tests/unit/bend.test.mjs), then the hook into three.js. */
export const REACH = 340;   // the horizon of the street; what stands further (the skyline) keeps its bearing while the way turns
export const CELL = 8, BACK = 40, NODES = (REACH + 20 + BACK) / CELL;
const STEP = 10, TAU = Math.PI * 2, ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// parts: [d0, d1, lateral, vertical]: where the way may bend and how strongly (1: the full swing); loop: the length of a lap
export class Way {
  // o.head, o.climb: the bearing (rad) and the grade by the metre, given as they are instead
  constructor(parts, loop, o = {}) {
    const { turn = .23, wave = 500, grade = .036, roll = 640, ease = 130 } = o, n = Math.ceil(loop / STEP);
    this.loop = loop; this.n = n; this.step = loop / n; this.H = new Float64Array(n + 1); this.V = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { const d = i * this.step; for (const [a, b, k = 1, kv = k] of parts) { if (d <= a || d >= b) continue; const L = b - a, u = d - a, e = Math.min(ease, L * .35), w = ss(u / e) * ss((b - d) / e), W = L / Math.max(1, Math.round(L / wave)), G = L / Math.max(1, Math.round(L / roll)), s = Math.round(a / 7) % 2 ? 1 : -1;
      this.H[i] += k * w * turn * s * (Math.sin(TAU * u / W) + .34 * Math.sin(TAU * u / W * 2.3 + 1)); this.V[i] += kv * w * grade * (Math.sin(TAU * u / G + 2.1) + .3 * Math.sin(TAU * u / G * 2.6)); } }
    if (o.head) for (let i = 0; i < n; i++) { this.H[i] = o.head(i * this.step); this.V[i] = o.climb ? o.climb(i * this.step) : 0; }
    this.H[n] = this.H[0]; this.V[n] = this.V[0];
    const int = a => { const r = new Float64Array(n + 1); for (let i = 0; i < n; i++) r[i + 1] = r[i] + (a[i] + a[i + 1]) / 2 * this.step; return r; }; this.X = int(this.H); this.Y = int(this.V);
  }
  at(a, d) { const l = Math.floor(d / this.loop), f = (d - l * this.loop) / this.step, i = Math.min(this.n - 1, Math.floor(f)), t = f - i; return [a[i] + (a[i + 1] - a[i]) * t, l * (a === this.X || a === this.Y ? a[this.n] : 0)]; }
  heading(d) { return this.at(this.H, d)[0]; }          // which way it goes at d: radians, right of the lap's straight line
  grade(d) { return this.at(this.V, d)[0]; }
  curve(d) { return (this.heading(d + 6) - this.heading(d - 6)) / 12; }   // 1/m, right turn positive
  // how far the way at d + s lies to the right of (and above) the straight on from d
  off(d, s) { const g = (a, h) => { const p = this.at(a, d + s), q = this.at(a, d); return p[0] + p[1] - q[0] - q[1] - this.at(h, d)[0] * s; }; return [g(this.X, this.H), g(this.Y, this.V)]; }
  // the drawn way: a line through points that stand every CELL metres in the world, from BACK behind the rider to beyond REACH, seen from
  // d. out: [x, y] pairs; returns how far d is past the first point's cell. Fixed points, so what is drawn does not swim as they pass
  nodes(d, out) {
    const c = this.cell(d), hx = this.heading(d), hy = this.grade(d), P = (a, e) => { const p = this.at(a, e); return p[0] + p[1]; };
    // the line's own place at d, so that nothing moves at the rider
    const a = d - ((d % CELL) + CELL) % CELL, t = (d - a) / CELL, x0 = P(this.X, a) * (1 - t) + P(this.X, a + CELL) * t, y0 = P(this.Y, a) * (1 - t) + P(this.Y, a + CELL) * t;
    for (let i = 0; i < NODES; i++) { const e = a - BACK + i * CELL, s = e - d; out[i * 2] = P(this.X, e) - x0 - hx * s; out[i * 2 + 1] = P(this.Y, e) - y0 - hy * s; }
    return c;
  }
  cell(d) { return ((d % CELL) + CELL) % CELL; }
}

// ---- three.js ----
const NOW = { n: new Float32Array(NODES * 2), c: 0, fx: 0, on: false };   // what is drawn this frame (fx: where the skyline lies, per metre beyond REACH)
const look = (z, k) => { if (!NOW.on) return 0; const s = -z, u = Math.max(0, Math.min(NODES - 1.001, (Math.min(s, REACH) + BACK + NOW.c) / CELL)), i = Math.floor(u), t = u - i, n = NOW.n; return n[i * 2 + k] * (1 - t) + n[i * 2 + 2 + k] * t + (k ? 0 : Math.max(0, s - REACH) * NOW.fx); };
// the same shift on this side: how far something at z is drawn from where it stands (z: world, ahead is negative)
export const bendX = z => look(z, 0), bendY = z => look(z, 1);
let uN = null, uC = null;
export const GLSL = `uniform vec2 bendN[ ${NODES} ]; uniform vec4 bendC;
vec3 bendWay( vec3 w ){ if ( bendC.z < .5 ) return w; float s = - w.z, u = clamp( ( min( s, ${REACH}. ) + ${BACK}. + bendC.x ) / ${CELL}., 0., ${NODES - 1}. - .001 ), i = floor( u );
  w.xy += mix( bendN[ int( i ) ], bendN[ int( i ) + 1 ], u - i ); w.x += max( 0., s - ${REACH}. ) * bendC.y; return w; }`;
export const uniforms = () => ({ bendN: { value: uN }, bendC: { value: uC } });
export function install(THREE) {
  // one set of values for every material: clone() hands back the same one (of an array three.js copies only the list), so setting it once a frame is enough
  class Shared extends THREE.Vector4 { clone() { return this; } }
  uC = new Shared(0, 0, 0, 0); uN = Array.from({ length: NODES }, () => new THREE.Vector2());
  const C = THREE.ShaderChunk, was = C.project_vertex, line = 'mvPosition = modelViewMatrix * mvPosition;'; if (!was.includes(line)) throw new Error('project_vertex');
  C.project_vertex = was.replace(line, `#ifdef HAS_BEND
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
  P.intersectsSphere = function (s) { if (!NOW.on || this.straight) return test.call(this, s); const z = s.center.z; S.center.set(s.center.x + bendX(z), s.center.y + bendY(z), z); S.radius = s.radius * 1.35; return test.call(this, S); };
}
export function set(way, d) {   // way: null for none
  if (!way) { NOW.on = false; uC.set(0, 0, 0, 0); return; }
  NOW.c = way.nodes(d, NOW.n); NOW.fx = -way.heading(d); NOW.on = NOW.fx !== 0 || NOW.n.some(v => Math.abs(v) > 1e-4);
  for (let i = 0; i < NODES; i++) uN[i].set(NOW.n[i * 2], NOW.n[i * 2 + 1]); uC.set(NOW.c, NOW.fx, NOW.on ? 1 : 0, 0);
}

// geometry with long pieces along the way gets vertices in between, or it would cut the corner. az: how much each local axis runs along
// the way (the third row of the object's matrix). Every edge longer than max is halved, whichever triangle asks, so no cracks open
export function split(g, max = 16, az = [0, 0, 1]) {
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
