/* 킥라니 — the lines to ride on the 판교 loop: launch ramps and rails, laid out by the metre so that they can be learnt, with a run of
   coffee over each ramp. The footbridge's and the boardwalk's own handrails are rails too; on the roads there are guard rails at the kerb
   and along the centre line. The layout is plain numbers (tests/unit/lines.test.mjs); createLines puts it on the street as it comes near. */
import { besides } from './junctions.js';
import { RAMPS, flightTime, arcY } from './ride.js';
export const HOLD = { bridge: 1.15, deck: 1.15, guard: .82, log: .62 };   // how high each kind of rail's top is over the way
const NAMES = { bridge: '육교 난간', deck: '데크 난간', guard: '가드레일', log: '통나무 난간' };

// CO: what the course knows of itself (js/course.js). Returns features in order along the loop: {k: 'ramp', d, off, big} or {k: 'rail', kind, d, len, off, h, made}
export function layout(CO, J = []) {   // J: the junctions, which stay free (js/junctions.js)
  const out = [], S = CO.S, SG = CO.SEGS, rail = (kind, d, len, off, made) => out.push({ k: 'rail', kind, name: NAMES[kind], d, len, off, h: HOLD[kind], made: made ? 1 : 0 }), ramp = (d, off, big) => out.push({ k: 'ramp', d, off, big: big ? 1 : 0 });
  // the handrails that are there already
  { const b = SG.filter(s => s.bridge), a = b[0].d0 + 6, e = b[b.length - 1].d1 - 8; for (const s of [-1, 1]) rail('bridge', a, e - a, s * 1.93); }
  for (const s of [-1, 1]) rail('deck', S(330), S(484) - S(330), s * 2.99);
  // the square: over the two streets that cross it, in front of everybody
  ramp(S(74), 0, 1); ramp(S(196), -1.6, 0); ramp(S(276), 0, 1); ramp(S(596), 0, 0);
  // the roads: a rail, a ramp, a rail on the other side, a big ramp; the ramps stand on the lane lines, between the cars
  const at = (d, len) => besides(d, len, J), lip = (d, r) => at(d - r.len, r.len) + r.len;   // a ramp stands before its lip
  const road = (a, b, k0) => { let d = a, k = k0; const SEQ = [() => { ramp(lip(d, RAMPS.line), 1.5); return 95; }, () => { rail('guard', at(d, 46), 46, 4.3, 1); return 125; }, () => { ramp(lip(d, RAMPS.big), -1.5, 1); return 120; }, () => { rail('guard', at(d, 58), 58, -4.3, 1); return 140; }, () => { ramp(lip(d, RAMPS.big), 1.5, 1); return 72; }, () => { rail('guard', at(d, 40), 40, 4.3, 1); return 130; }];
    while (d < b - 70) d += SEQ[k++ % SEQ.length](); };
  let k = 0;
  for (const s of SG) {
    if (s.kind === 'road' && s.d1 - s.d0 > 180) road(s.d0 + 60, s.d1 - 30, k++ * 2);
    if (s.wig) { let d = s.d0 + 40, i = 0; while (d < s.d1 - 90) { if (i % 2) { rail('log', d, 30, i % 4 === 1 ? 2.35 : -2.35, 1); d += 84; } else { ramp(d, i % 4 ? .7 : -.7); d += 78; } i++; } }
    if (s.indoor) ramp(s.d0 + 70, 0);
    if (s.kind === 'walk' && s.onR && !s.pl && s.d1 - s.d0 > 250) for (let d = s.d0 + 90, i = 0; d < s.d1 - 80; d += 130, i++) ramp(d, i % 2 ? 1 : -1);
  }
  return out.sort((a, b) => a.d - b.d);
}
// is something that hangs over the road at d in the way of a rider flying off a ramp at one of D (15 to 80 m on)
export const flight = (d, D, loop = 7788) => D.some(r => { const u = ((d - r) % loop + loop) % loop; return u > 15 && u < 80; });
// on a rail's first and last metres its top comes down to the ground: ridden onto from the front, it takes the wheels up by itself
export const EASE = 2.2;
export function railTop(r, u) { const e = Math.max(0, Math.min(1, u / EASE, r.made ? (r.len - u) / EASE : 1)); return r.made ? r.h * e * (2 - e) : r.h; }

export function createLines(ctx) {
  const { CO, THREE, place, addDyn, addItem, ACT, mat } = ctx, L = layout(CO, ctx.junctions); let n = 0, lap = 0, near = [];
  const geo = r => {   // a made rail: a round top on posts, a beam under it on the road, following the way
    const g = new THREE.Group(), T = CO.wrap ? 1 : 0, A = r.d, pts = [], Y = d => CO.py(d), at = (d, y, o = 0) => { const sx = CO.slopeX(d), l = Math.hypot(1, sx); return new THREE.Vector3(CO.px(d) + (r.off + o) / l, Y(d) + y, -(d - A) + (r.off + o) * sx / l); };
    for (let u = 0; u <= r.len + .001; u += u < EASE || u > r.len - EASE - .4 ? .3 : 1.5) pts.push(at(A + Math.min(u, r.len), railTop(r, u) - .045));
    const wood = r.kind === 'log', c = new THREE.CatmullRomCurve3(pts), tube = new THREE.Mesh(new THREE.TubeGeometry(c, Math.round(r.len * 1.2), wood ? .09 : .045, 8), wood ? mat.wood : mat.steel); tube.castShadow = true; g.add(tube);
    const P = [], N = [], U = [], I = [], quad = (a, b, c2, d, nx, ny, nz) => { const i = P.length / 3; for (const p of [a, b, c2, d]) { P.push(p.x, p.y, p.z); N.push(nx, ny, nz); } U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const box = (p, hx, hy, hz) => { const v = (x, y, z) => new THREE.Vector3(p.x + x * hx, p.y + y * hy, p.z + z * hz); quad(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1), 0, 0, 1); quad(v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), 1, 0, 0); quad(v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), -1, 0, 0); quad(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1), 0, 1, 0); };
    for (let u = EASE; u <= r.len - EASE + .01; u += wood ? 2.4 : 2) { const h = railTop(r, u); box(at(A + u, h / 2 - .04), wood ? .07 : .045, h / 2, wood ? .07 : .045); }
    if (!wood) { // the W-shaped beam, both faces
      const prof = [[.03, .28], [.065, .33], [.065, .4], [.03, .45], [.03, .49], [.065, .54], [.065, .61], [.03, .66]];
      for (let u = EASE; u < r.len - EASE - .01; u += 2) { const v = Math.min(u + 2, r.len - EASE); for (const s of [-1, 1]) for (let i = 0; i < prof.length - 1; i++) { const [o0, y0] = prof[i], [o1, y1] = prof[i + 1], nl = Math.hypot(y1 - y0, o1 - o0), nx = s * (y1 - y0) / nl, ny = -(o1 - o0) / nl; const a = at(A + u, y0, s * o0), b = at(A + v, y0, s * o0), c3 = at(A + v, y1, s * o1), d = at(A + u, y1, s * o1); s > 0 ? quad(a, b, c3, d, nx, ny, 0) : quad(b, a, d, c3, nx, ny, 0); } }
    }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); m.setIndex(I);
    const body = new THREE.Mesh(m, wood ? mat.wood : mat.beam); body.castShadow = body.receiveShadow = true; g.add(body);
    if (!wood) { const R = new THREE.Mesh(new THREE.BoxGeometry(.02, .1, .02), mat.eye); for (let u = EASE + 1; u < r.len - EASE; u += 8) { const e = R.clone(), p = at(A + u, .47, -Math.sign(r.off) * .07); e.position.copy(p); e.scale.set(1, .8, 4); g.add(e); } }
    g.userData.own = 1; g.userData.span = r.len; return g;
  };
  const put = (f, off) => {
    const d = f.d + off, z = ctx.dist - d;
    if (f.k === 'rail') { if (f.made) place(geo({ ...f, d }), z); near.push({ ...f, d }); return; }
    const x = CO.wasX(d) + f.off; const r = f.big ? RAMPS.big : RAMPS.line; if (!ctx.spotFree(x, z - 6, z + r.len + 3, .8, 'static')) return;
    const g = ACT.ramp(f.big ? 'big' : 'line'); g.position.set(x, CO.py(d), z); g.rotation.set(Math.atan(CO.slopeY(d)), -Math.atan(CO.slopeX(d)), 0, 'YXZ'); addDyn({ g, t: 'ramp', v: 0, x, line: 1, r, sl: CO.slopeX(d), big: f.big });
    const T = flightTime(r), sp = 27, m = f.big ? 9 : 6;
    for (let i = 1; i <= m; i++) { const t = T * i / (m + 1), dd = d + sp * t; addItem('coffee', CO.wasX(dd) + f.off * (1 - t / T), CO.py(dd) + 1 + arcY(r, t), ctx.dist - dd); }
  };
  return {
    L, near: () => ctx.more ? near.concat(ctx.more()) : near, flight: d => flight(d, L.filter(f => f.big).map(f => f.d), CO.LOOP),
    // the ride begins at distance d: what lies from there to the horizon is put down at once
    reset(d) { near = []; lap = Math.floor(d / CO.LOOP); n = 0; while (n < L.length && L[n].d + lap * CO.LOOP < d + 40) n++; if (n >= L.length) { n = 0; lap++; } },
    step() {   // up to the horizon, but not where a mission's own pieces stand
      for (;;) { const f = L[n], off = lap * CO.LOOP; if (f.d + off > ctx.dist - ctx.SP) break; if (ctx.open(f.d + off)) put(f, off); else if (f.k === 'rail' && !f.made) near.push({ ...f, d: f.d + off }); if (++n >= L.length) { n = 0; lap++; } }
      if (near.length && near[0].d + near[0].len < ctx.dist - 20) near.shift();
    },
    // is there a made rail within m metres of d (nothing else may cross the way there)
    covers(d, m) { for (let k = 0; k < 2; k++) for (const f of L) if (f.k === 'rail' && f.made) { const a = f.d + (Math.floor(d / CO.LOOP) + k) * CO.LOOP; if (d > a - m && d < a + f.len + m) return true; } return false; }
  };
}
