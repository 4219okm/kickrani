/* 벽돌 상가 거리: the shopping street of red brick near the station. Two rows of two storeys look at each other over ten metres of paving: piers of mottled brick, wide arches with
   pale stone rims on the upper floor, a gallery behind dark railings, a stone band, dark fascias, dark shop windows, orange awnings low over the edge of the way; beds of shrubs down the
   middle, so that one passes left or right; a grey bridge from gallery to gallery with a lattice tower beside it, and the pale towers of flats right behind the roofs. The fronts bend with
   the way round its two corners. What stands beside the way stands on its raised edges, one low kerb higher. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import * as FC from '../facade.js';
import * as TX from '../tex.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import { standers } from './people.js';
const { G, W, HC, hex, mul, LAMP, CLOTH } = KIT, { lerp, clamp, noise, blend } = GR, R = ROOMS.find(r => r.id === 'alley'), LEN = R.d1 - R.d0, L0 = [], HW = u => lineAt(R, clamp(u, 0, LEN), L0)[2];
const FACE = 5.2, KERB = .12, FROM = 9.4, TO = 225.4, PIER = 1.1, BAY = 6;   // the fronts of the piers from the way's middle; the raised edges; the rows' two ends; a pier's width, from pier to pier
const SHOP = 3.3, BAND = 4.32, FL = 4.74, RAIL = 1.12, LINT = 7.16, SPR = 7.36, RISE = 1.5, TOP = 9.9;   // the shops' height, the stone band, the upper floor, its railing, the steel over the opening, the arch's foot and rise, the parapet
const BR = [50, 54], SOF = 3.95;   // the bridge and its underside
const C = { stone: hex('#cfc6b8'), stoneD: hex('#b3aa9c'), steel: hex('#2b3035'), panel: hex('#33363b'), plum: hex('#38323a'), rail: hex('#31363a'), pipe: hex('#17191b'), orange: hex('#cb660c'), red: hex('#a8140d'), cream: hex('#d9ceb8'), wood: hex('#8a5f3c'), tub: hex('#a5644a'), slab: hex('#b9b5ad'), dark: hex('#87857f'), grey: hex('#d3d1ca'), buff: hex('#cbae8c'), bridge: hex('#d3d3cd'), terra: hex('#b9603f'), gal: hex('#6a665f'), warm: hex('#ffe2b0'), asph: hex('#5c5c60'), line: hex('#dedacd'), soil: hex('#3a2f26') };

/* ---------- pictures of its own ---------- */
const MATS = {}, once = (k, f) => MATS[k] || (MATS[k] = f());
const tiled = (n, m, draw) => { const t = TX.canvasTex(n, n, draw, { repeat: 1 }); t.repeat.set(1 / m, 1 / m); t.anisotropy = 8; return t; };
// brick, 2.4 m of it: every one its own tone, burnt orange most of them, some dark, some pale, a few violet; light joints
const brickM = () => once('brick', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .6, map: tiled(1024, 2.4, (g, w) => { const r = TX.rng(811), nx = 12, ny = 36, bw = w / nx, bh = w / ny; g.fillStyle = '#c2b2a0'; g.fillRect(0, 0, w, w);
  const H = [[17, 50, 53, .42], [20, 46, 59, .22], [13, 42, 43, .13], [24, 42, 67, .12], [30, 28, 76, .06], [352, 12, 50, .05]];
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let q = r(), k = 0; while (k < 5 && q > H[k][3]) q -= H[k++][3]; const [h, s, l] = H[k], o = y % 2 ? bw / 2 : 0, X = x * bw + o + 2, Y = y * bh + 1.6 + r() * .8, L = l + (r() - .5) * 9, c = `hsl(${h + (r() - .5) * 7},${s + (r() - .5) * 9}%,${L}%)`;
    for (const e of x === nx - 1 && o ? [0, -w] : [0]) { g.fillStyle = c; g.fillRect(X + e, Y, bw - 4 - r() * 1.6, bh - 3.6); g.fillStyle = 'rgba(40,20,16,.28)'; g.fillRect(X + e, Y + bh - 5.4, bw - 5, 1.8); g.fillStyle = 'rgba(255,226,200,.16)'; g.fillRect(X + e, Y, bw - 5, 1.6); for (let i = 0; i < 5; i++) { g.fillStyle = r() < .55 ? `rgba(50,26,24,${r() * .3})` : `rgba(236,206,180,${r() * .3})`; g.fillRect(X + e + r() * (bw - 16), Y + r() * (bh - 9), 3 + r() * 13, 2 + r() * 5); } } } }) }));
// small paving stones in courses across the way, 2.4 m
const paveM = () => once('pave', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, envMapIntensity: .55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: tiled(1024, 2.4, (g, w) => { const r = TX.rng(812), nx = 10, ny = 20, bw = w / nx, bh = w / ny; g.fillStyle = '#8d867b'; g.fillRect(0, 0, w, w);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const o = y % 2 ? bw / 2 : 0, v = 196 + (r() - .5) * 46, c = `rgb(${v + 3 | 0},${v | 0},${v - 5 - r() * 8 | 0})`; for (const e of x === nx - 1 && o ? [0, -w] : [0]) { g.fillStyle = c; g.fillRect(x * bw + o + e + 1.6, y * bh + 1.6, bw - 3.2, bh - 3.2); } }
  for (let i = 0; i < 16000; i++) { g.fillStyle = r() < .5 ? `rgba(60,54,48,${r() * .22})` : `rgba(255,252,244,${r() * .2})`; g.fillRect(r() * w, r() * w, 1 + r() * 2.4, 1 + r() * 2.4); } }) }));
// the great slabs of granite along the fronts, 3.6 m (on a phone those of the street's own ground: one draw less for each piece)
const slabM = () => once('slab', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, envMapIntensity: .5, map: tiled(512, 3.6, (g, w) => { const r = TX.rng(813), nx = 4, ny = 6, bw = w / nx, bh = w / ny; g.fillStyle = '#7c776f'; g.fillRect(0, 0, w, w);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const v = 204 + (r() - .5) * 26; g.fillStyle = `rgb(${v + 3 | 0},${v | 0},${v - 7 | 0})`; g.fillRect(x * bw + .8, y * bh + .8, bw - 1.6, bh - 1.6); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < .55 ? `rgba(48,46,46,${r() * .26})` : `rgba(255,255,250,${r() * .3})`; g.fillRect(r() * w, r() * w, 1 + r() * 1.2, 1 + r() * 1.2); } }) }));
/* the windows: frames, what stands behind them and what is mirrored in them are worked out for each point (js/facade.js). kind 0: a shop in dark steel, 1: one in cream wood with round heads,
   2: the upper floor. uv: metres from the right edge (as one looks at it) and from the foot; aw: width, height, a number of its own, kind */
const SHOPS = `{
	vec2 q = vMU, w = fwidth( q ) + 1e-4; float L = vW.x, H = vW.y, sd = vW.z, kd = vW.w, pale = step( .5, kd ) * step( kd, 1.5 ), up = step( 1.5, kd );
	vec3 N = normalize( vWN ), T = normalize( cross( N, vec3( 0., 1., 0. ) ) ), V = normalize( vWP - cameraPosition ), e = vec3( dot( V, T ), V.y, max( - dot( V, N ), .06 ) );
	float np = max( floor( L / mix( 1.22, .82, up ) + .5 ), 1. ), pw = L / np, pu = q.x / pw, x = ( fract( pu ) - .5 ) * pw, d = mix( .055, .12, pale ), tr = mix( 2.42, H - .62, up );
	float so = pt( pu + d * .5 / pw, d / pw, w.x / pw ); so = max( so, max( aa( .04 - abs( q.y - tr ), w.y ), max( aa( .06 - q.y, w.y ), aa( q.y - H + .06, w.y ) ) ) ); so = max( so, ( 1. - up ) * aa( mix( .34, .62, pale ) - q.y, w.y ) );
	if ( pale > .5 ) { float r = pw * .5 - .13, y = q.y - ( tr - r ); so = max( so, step( 0., y ) * aa( length( vec2( x, y ) ) - r, w.y ) * step( q.y, tr ) ); so = max( so, step( tr, q.y ) * .0 + aa( .02 - abs( x ), w.x ) ); so = max( so, step( q.y, tr ) * aa( .02 - abs( mod( q.y - .62, .62 ) - .31 ), w.y ) ); }
	vec3 fr = mix( vec3( .021, .025, .029 ), vec3( .56, .50, .39 ), pale ); fr *= 1. - .35 * ( 1. - up ) * aa( .02 - abs( q.y - .3 ), w.y );
	gGl = 1. - so; gGlow = vec3( 0. ); diffuseColor.rgb = mix( fr, vec3( .012 ), gGl );
	if ( gGl > .01 ) {
		vec2 id = vec2( floor( sd * 97. ), floor( sd * 31. ) ); vec3 rm = vec3( L, H + .3, mix( 5., 6., up ) ), c = inside( q, e, rm, id, 1., 0. ) * vec3( 1.06, .92, .76 ) * mix( 1., .7, up );
		vec2 a = q + e.xy * .75 / e.z; float sh = step( .42, hs( vec2( floor( a.x / 1.5 ), sd * 13. ) ) ) * ( 1. - up ), row = floor( a.y / .42 ), g1 = hs( vec2( floor( a.x / .17 ), row + sd * 71. ) ), it = sh * step( a.y, 1.68 ) * step( .3, a.y ) * step( fract( a.y / .42 ), .3 + .5 * g1 ) * step( .12, fract( a.x / .17 ) );   // goods on their boards
		vec3 gc = mix( mix( vec3( .50, .34, .19 ), vec3( .62, .57, .48 ), step( .4, g1 ) ), mix( vec3( .27, .34, .25 ), vec3( .44, .17, .12 ), step( .85, g1 ) ), step( .7, g1 ) ); c = mix( c, gc * ( .20 * uDay + .42 ), it ); c = mix( c, vec3( .22, .14, .08 ) * ( .3 * uDay + .4 ), sh * step( a.y, 1.72 ) * step( .3, a.y ) * step( .93, fract( a.y / .42 ) ) );
		vec2 b = q + e.xy * 1.7 / e.z; float px = ( fract( b.x / 1.3 + sd ) - .5 ) * 1.3, ly = b.y - ( H - 1.15 ), bulb = smoothstep( .13, .09, length( vec2( px, ly * 1.2 ) ) ), halo = exp( - 14. * length( vec2( px, ly ) ) ); c *= .6; c = mix( c, vec3( .02 ), step( abs( px ), .008 ) * step( 0., ly ) ); c += vec3( 1., .72, .42 ) * ( bulb * mix( .75, 1.7, uNight ) + halo * .3 );
		vec3 rr = reflect( V, normalize( N + T * ( hs( id + floor( pu ) ) - .5 ) * .03 ) ); float t = 11. / max( dot( rr, N ), .05 ), y = vWP.y + rr.y * t, al = fract( ( q.x + dot( rr, T ) * t ) / 6. + sd ), pier = step( abs( al - .5 ), .41 ), hole = pier * max( step( y, 3.3 ), step( 5.7, y ) * step( y, 7.2 ) );   // across the way: the other row, and the sky over it
		vec3 wl = mix( vec3( .30, .145, .09 ), vec3( .03 ), hole ); wl = mix( wl, vec3( .5, .47, .42 ), step( 4.3, y ) * step( y, 4.75 ) ); vec3 rf = mix( wl * ( .2 + .55 * uDay ), mix( uHaze, uZen, .35 ), smoothstep( 9.6, 10.2, y ) ); rf = mix( rf, vec3( .30, .28, .25 ) * ( .1 + uDay * .6 ), step( y, .1 ) );
		float F = .07 + .93 * pow( 1. - max( - dot( V, N ), 0. ), 5. ); gGlow = ( c * vec3( .86, .9, .88 ) * ( 1. - F ) + rf * F ) * gGl;
	}
}`;
const shopM = () => once('shop', () => FC.patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, metalness: .1, envMapIntensity: .6, emissive: 0xffffff }), {}, '', SHOPS, 'brickshop'));
// letters that stand on the dark fascias, and the banners: soft washes of colour, no words
const wash = cs => (g, w, h, r) => { const q = g.createLinearGradient(0, 0, w * .5, h); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, s = 14 + r() * 40, m = g.createRadialGradient(x, y, 0, x, y, s), c = r() < .5 ? '255,255,255' : '236,190,206'; m.addColorStop(0, `rgba(${c},.34)`); m.addColorStop(1, `rgba(${c},0)`); g.fillStyle = m; g.fillRect(x - s, y - s, s * 2, s * 2); } g.fillStyle = 'rgba(90,70,80,.22)'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); };
const S = HM.sheet([...['빵집', '꽃집', '국수', '커피', '책방', '찻집'].map((t, i) => ['t' + i, 256, 116, HM.paint(t, i % 3 === 2 ? '#e9d3a6' : '#efece4', { worn: 0, big: .82, wt: i % 2 ? 700 : 900 })]), ['f0', 128, 320, wash(['#dc92ae', '#efd2da', '#cf83a6'])], ['f1', 128, 320, wash(['#cfd6ee', '#eceaf3', '#a4aedb'])], ['f2', 128, 320, wash(['#e4c6de', '#bd9acb', '#eabfd1'])]], 512);

/* ---------- the rows: from pier to pier along each side, in metres of the front itself, however the way bends it ---------- */
// how long a metre of the way is on the line of the fronts at side s
const long = (s, u) => { for (const [a, b, t] of R.corners) if (u > a && u < b) return 1 - s * FACE * t / (b - a); return 1; };
const piers = s => { const at = [], run = [0]; for (let u = FROM; u < TO; u += .1) run.push(run[run.length - 1] + long(s, u + .05) * .1); const all = run[run.length - 1], n = Math.round(all / BAY); let i = 0; for (let k = 0; k <= n; k++) { const q = all * k / n; while (i < run.length - 1 && run[i] < q) i++; at.push([FROM + i * .1, q]); } return at; };
const ROWS = { 1: piers(1), [-1]: piers(-1) };
// a frame whose metres along the front are k of the way's; what is built in it gets its normals back to length
const on = (P, f, fn) => { const ks = [P.H, P.D, P.K, P.own(brickM(), { cast: false }), P.own(S().mat, { cast: false })], n0 = ks.map(k => k.n.length), was = ks.map(k => k.at); for (const k of ks) k.at = f; fn(...ks); ks.forEach((k, i) => { k.at = was[i]; const n = k.n; for (let j = n0[i]; j < n.length; j += 3) { const l = Math.hypot(n[j], n[j + 1], n[j + 2]) || 1; n[j] /= l; n[j + 1] /= l; n[j + 2] /= l; } }); };
const at = (f, x, z) => [f.x + f.ux * x + f.wx * z, f.z + f.uz * x + f.wz * z];
// glass from x0 to x1 before the frame f (kind: SHOPS), in lengths that can bend
function glass(P, f, x0, x1, y0, y1, z, kind, sd) { FC.init(P.mob); const B = P.shop || (P.shop = new FC.Build()), n = Math.max(1, Math.ceil((x1 - x0) * Math.hypot(f.ux, f.uz) / 2.6)), l = x1 - x0; B.w = B.w || [];
  for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), [ax, az] = at(f, a, z), [bx, bz] = at(f, b, z); B.quad([ax, f.y + y0, az], [bx, f.y + y0, bz], [bx, f.y + y1, bz], [ax, f.y + y1, az], [f.wx, 0, f.wz], [x1 - a, 0, x1 - b, 0, x1 - b, y1 - y0, x1 - a, y1 - y0]); for (let c = 0; c < 4; c++) B.w.push(l, y1 - y0, sd, kind); } }
const ARC = (a => { const r = (a * a + RISE * RISE) / (2 * RISE); return { r, t: Math.asin(a / r), y: SPR + RISE - r }; });

/* one bay, from the middle of a pier to the middle of the next: hb: half of it in metres of the front, q0: how far along the row its middle is.
   o: shop (0 dark, 1 cream), open: a gallery behind the railing (else glass), awn: the awning's colour, can: a black canopy instead, sign: which letters, flag: which banner, pipe, tub, green */
function bay(P, f, hb, q0, o = {}) {
  const a = hb - PIER / 2, { L, r } = P, U = f.s > 0 ? -q0 : q0, sd = (Math.abs(q0) * .137 + (f.s > 0 ? .31 : .07)) % 1, mob = P.mob;
  on(P, f, (H, D, K, B, N) => {
    const uv = (...p) => p.flatMap(([x, y, z], i) => [x + U + (z || 0), -y]), wq = (p, q, s, t, c = [1, 1, 1]) => B.quad(p, q, s, t, 0, c, uv(p, q, s, t)), face = (x0, x1, y0, y1, z, c) => wq([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c), side = (x, y0, y1, z0, z1, s, c) => s > 0 ? wq([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], c) : wq([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], c);
    const foot = [.68, .62, .59], full = [.9, .82, .77], white = [1, 1, 1], shade = [.58, .53, .51];
    // the two half piers: brick from the plinth to the band and on from the band to the arch's foot; their sides run back into the openings
    for (const s of [-1, 1]) { const x0 = s > 0 ? a : -hb, x1 = s > 0 ? hb : -a, e = s * a; face(x0, x1, .9, BAND, 0, [foot, foot, full, full]); face(x0, x1, FL, SPR, 0, full); side(e, .1, BAND, -.46, 0, -s, shade); side(e, FL, SPR, o.open ? -2.3 : -.8, 0, -s, [[.5, .48, .48], [.8, .78, .77], [.8, .78, .77], [.5, .48, .48]]);
      H.box(s > 0 ? a - .06 : -hb, s > 0 ? hb : -a + .06, KERB, .94, -.46, .07, W.STONE, C.stone, s > 0 ? 'FLT' : 'FRT'); H.box(s > 0 ? a - .1 : -hb, s > 0 ? hb : -a + .1, BAND, 4.5, 0, .17, W.STONE, C.stone, s > 0 ? 'FLD' : 'FRD'); H.box(s > 0 ? a - .1 : -hb, s > 0 ? hb : -a + .1, 4.5, FL, 0, .3, W.STONE, C.stone, s > 0 ? 'FLTD' : 'FRTD'); }
    H.box(-a + .1, a - .1, BAND, 4.5, 0, .06, W.STONE, C.stoneD, 'FD'); H.box(-a + .1, a - .1, 4.5, FL, 0, .18, W.STONE, C.stone, 'FTD');
    // the fascia of dark sheet between them, its lip of steel
    H.box(-a, a, SHOP, BAND, -.3, -.08, W.PLAIN, o.plum ? C.plum : C.panel, 'F'); H.box(-a, a, SHOP - .06, SHOP + .08, -.46, .16, W.PLAIN, C.steel, 'FTD'); if (o.sign !== undefined) { const [p, q, c, d] = S().uv['t' + o.sign], x = o.sx ?? 0; N.quad([x - .84, 3.44, -.06], [x + .84, 3.44, -.06], [x + .84, 4.2, -.06], [x - .84, 4.2, -.06], 0, white, [p, d, c, d, c, q, p, q]); }
    // the arch: brick over it, the pale rim, its underside; dark sheets fill it down to the steel
    const A = ARC(a), n = mob ? 8 : 12, pt = (t, e) => [Math.sin(t) * (A.r + e), A.y + Math.cos(t) * (A.r + e)], RIM = .34; for (let i = 0; i < n; i++) { const t0 = lerp(-A.t, A.t, i / n), t1 = lerp(-A.t, A.t, (i + 1) / n), p = pt(t0, RIM), q = pt(t1, RIM), i0 = pt(t0, 0), i1 = pt(t1, 0); wq([p[0], p[1], 0], [q[0], q[1], 0], [q[0], TOP, 0], [p[0], TOP, 0], full);
      H.quad([i0[0], i0[1], .06], [i1[0], i1[1], .06], [q[0], q[1], .06], [p[0], p[1], .06], W.STONE, C.stone); H.quad([i0[0], i0[1], -.3], [i1[0], i1[1], -.3], [i1[0], i1[1], .06], [i0[0], i0[1], .06], W.STONE, mul(C.stoneD, .8)); H.quad([p[0], p[1], .06], [q[0], q[1], .06], [q[0], q[1], 0], [p[0], p[1], 0], W.STONE, C.stone); const m = mul(C.panel, i % 2 ? .92 : 1.08); H.quad([i0[0], SPR, -.24], [i1[0], SPR, -.24], [i1[0], i1[1], -.24], [i0[0], i0[1], -.24], W.PLAIN, m); }
    { const p = pt(A.t, RIM), y = p[1]; for (const s of [-1, 1]) { const x0 = s > 0 ? p[0] : -hb, x1 = s > 0 ? hb : -p[0]; if (x1 > x0) face(x0, x1, SPR, TOP, 0, full); H.quad([s > 0 ? a : -a - .3, y - .02, .06], [s > 0 ? a + .3 : -a, y - .02, .06], [s > 0 ? a + .3 : -a, SPR + .02, .06], [s > 0 ? a : -a - .3, SPR + .02, .06], W.STONE, C.stone); } }
    H.box(-a - .04, a + .04, LINT, SPR, -.34, .14, W.PLAIN, C.steel, 'FTD'); if (!mob) for (let x = -a + .7; x < a - .3; x += .98) D.box(x - .012, x + .012, SPR, A.y + Math.sqrt(A.r * A.r - x * x), -.24, -.225, W.PLAIN, C.pipe, 'F');
    // behind the railing: the gallery with its dark ceiling, or glass
    const zb = o.open ? -2.3 : -.8; K.quad([-a, FL + .01, 0], [a, FL + .01, 0], [a, FL + .01, zb], [-a, FL + .01, zb], G.GRAIN, C.gal); H.quad([-a, LINT + .04, zb], [a, LINT + .04, zb], [a, LINT + .04, -.3], [-a, LINT + .04, -.3], W.PLAIN, mul(C.gal, .5)); glass(P, f, -a, a, FL, LINT + .1, zb, 2, sd);
    if (o.open) for (const x of [-1.2, 1.2]) D.box(x - .12, x + .12, LINT, LINT + .035, -1.4, -1.16, LAMP, C.warm, 'D');
    // the railing: posts, a bar on top, thin bars along
    H.box(-a, a, FL + RAIL - .05, FL + RAIL, .0, .07, W.PLAIN, C.rail, 'FTD'); for (let i = 0, m = Math.round(a / .62); i <= m; i++) { const x = lerp(-a + .03, a - .03, i / m); H.box(x - .022, x + .022, FL, FL + RAIL, .0, .05, W.PLAIN, C.rail, i % 2 || mob ? 'F' : 'FRL'); } for (let i = 1; i < 7; i++) (i % 2 ? H : D).box(-a, a, FL + .08 + i * .135, FL + .108 + i * .135, .02, .045, W.PLAIN, C.rail, mob ? 'F' : 'FT');
    if (o.boxes) for (const x of [-a * .5, a * .5]) { D.box(x - .55, x + .55, FL + .02, FL + .34, -.36, -.06, W.WOOD, C.tub, 'FT'); }
    // the shop
    glass(P, f, -a, a, KERB, SHOP, -.46, o.shop || 0, (sd * 7.3) % 1);
    if (o.awn) { const c = o.awn, x = a - .12, y1 = 3.3, y0 = 2.42, z1 = 1.5, n = mob ? 2 : 4; for (let i = 0; i < n; i++) { const p = lerp(-x, x, i / n), q = lerp(-x, x, (i + 1) / n), m = mul(c, .95 + (i % 2) * .07); H.quad([p, y0, z1], [q, y0, z1], [q, y1, -.02], [p, y1, -.02], W.STUCCO, m); D.quad([q, y0 - .02, z1], [p, y0 - .02, z1], [p, y1 - .02, -.02], [q, y1 - .02, -.02], CLOTH, mul(c, .8)); } H.box(-x, x, y0 - .2, y0, z1 - .01, z1, W.STUCCO, mul(c, .88), 'FB'); for (const s of [-1, 1]) { D.rod([s * x, y0 - .02, z1 - .04], [s * x, 2.5, -.3], .018, W.PLAIN, C.steel, 4); } }
    if (o.can) H.box(o.can[0], o.can[1], 2.76, 2.92, -.46, .85, W.PLAIN, C.steel, 'FRLTD');
    if (o.leaf) for (const x of o.leaf) { H.box(x - .03, x + .03, KERB + .02, 2.4, -.46, .42, W.PLAIN, C.terra, 'FRL'); D.box(x - .036, x + .036, KERB + .02, .5, -.46, .43, W.PLAIN, C.steel, 'FRL'); D.box(x - .036, x + .036, 2.32, 2.42, -.46, .43, W.PLAIN, C.steel, 'FRL'); }
    // the parapet's stone, and on some a rail over it; behind it all one plain wall that throws the shadow for the brick
    H.box(-hb, hb, 0, TOP, -2.6, -2.4, W.PLAIN, C.steel, 'B'); H.box(-hb, hb, TOP, TOP + .15, -2.6, .1, W.STONE, C.stone, 'FT'); if (o.top) { H.box(-hb, hb, TOP + .82, TOP + .87, -.16, -.11, W.PLAIN, C.rail, 'FT'); for (let i = 0; i < 4; i++) { const x = -hb + (i + .5) * hb / 2; D.box(x - .02, x + .02, TOP + .15, TOP + .84, -.16, -.12, W.PLAIN, C.rail, 'F'); } D.box(-hb, hb, TOP + .48, TOP + .51, -.15, -.12, W.PLAIN, C.rail, 'F'); }
    // at the pier on the right: the lantern beside the arch, a banner on two arms, the pipe
    const X = hb; { const y = 6.62, z = .34; D.box(X - .02, X + .02, y + .3, y + .34, 0, z, W.PLAIN, C.pipe, 'FRLTD'); D.rod([X, y + .02, 0], [X, y + .3, z * .8], .012, W.PLAIN, C.pipe, 3); D.box(X - .13, X + .13, y + .14, y + .17, z - .13, z + .13, W.PLAIN, C.pipe, 'FBRLTD'); D.box(X - .07, X + .07, y + .17, y + .27, z - .07, z + .07, W.PLAIN, C.pipe, 'FBRL'); D.box(X - .085, X + .085, y - .16, y + .14, z - .085, z + .085, LAMP, C.warm, 'FBRLD'); for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) D.box(X + i * .09 - .008, X + i * .09 + .008, y - .16, y + .14, z + j * .09 - .008, z + j * .09 + .008, W.PLAIN, C.pipe, 'FBRL'); }
    if (o.flag !== undefined) { const [p, q, c, d] = S().uv['f' + o.flag], x = X - .1; for (const y of [2.5, 4.16]) D.rod([x, y, 0], [x, y, .92], .014, W.PLAIN, C.pipe, 4); N.quad([x + .012, 2.5, .88], [x + .012, 2.5, .14], [x + .012, 4.16, .14], [x + .012, 4.16, .88], 0, white, [p, d, c, d, c, q, p, q]); N.quad([x - .012, 2.5, .14], [x - .012, 2.5, .88], [x - .012, 4.16, .88], [x - .012, 4.16, .14], 0, white, [p, d, c, d, c, q, p, q]); }
    if (o.pipe) { const x = X + .32; for (const [p, q] of [[[x, TOP - .5, .1], [x, 5, .1]], [[x, 5, .1], [x, FL - .05, .38]], [[x, FL - .05, .38], [x, 4.2, .38]], [[x, 4.2, .38], [x, 3.95, .1]], [[x, 3.95, .1], [x, KERB, .14]]]) H.rod(p, q, .055, W.PLAIN, C.pipe, 6); H.box(x - .13, x + .13, TOP - .55, TOP - .3, 0, .22, W.PLAIN, C.pipe, 'FRLTD'); }
    if (o.tub) H.box(X - .24, X + .24, KERB, KERB + .42, .3, .78, W.WOOD, o.tub > 1 ? C.tub : C.wood, 'FBRLT');
  });
  if (o.tub) { const [x, z] = at(f, hb, .54), k = P.r(); L.dome(x, KERB + .74, z, .27, .84, .27, mob ? 44 : 120, 1, .18, r, { seg: 7, ring: 4, base: -.34, tint: [.95 + k * .15, 1.15, .72] }); }
  if (o.boxes) for (const e of [-a * .5, a * .5]) { const [x, z] = at(f, e, -.2); L.dome(x, FL + .42, z, .52, .24, .22, mob ? 14 : 30, r() < .5 ? 2 : 1, .17, r, { seg: 5, ring: 2, tint: [.85, 1, .7] }); }
  if (o.green) { const [x, z] = at(f, 0, -.25); for (const e of [-1.5, 0, 1.4]) { const [X, Z] = at(f, e, -.3); L.dome(X, TOP + .5, Z, .95, .8, .5, mob ? 9 : 16, 1, .5, r, { seg: 5, ring: 2, base: -.5, tint: [.8, 1, .55] }); } void x; void z; }
}
// what each bay of the two rows wears, by its number from the start
const WEAR = { 1: ['r', 'o', 'o', 'o', 'o', 'g', 'd', 'o', 'c', 'o', 'o', 'd'], [-1]: ['d', 'c', 'd', 't', 'd', 'c', 'd', 'o', 'd', 't', 'c', 'd'] };
const dress = (s, i) => { const k = WEAR[s][i % 12], o = { flag: i % 3 === 2 && s > 0 ? undefined : (i + (s > 0 ? 0 : 1)) % 3, tub: 1 + (i % 2), pipe: i % 4 === (s > 0 ? 1 : 3), top: s > 0, plum: s < 0, open: s < 0 ? i % 5 !== 3 : i % 6 === 5, boxes: s > 0 && i % 2 === 0, green: i % 7 === (s > 0 ? 3 : 5) };
  if (k === 'r') o.awn = C.red; else if (k === 'o') o.awn = C.orange; else if (k === 'c') o.shop = 1; else if (k === 'd') o.can = i % 2 ? [-1.9, .4] : [-.3, 2]; else if (k === 't') { o.leaf = [-.9, .3]; o.can = [-1.1, .5]; } if (i % 6 === (s > 0 ? 0 : 2)) o.sign = (Math.floor(i / 6) + (s > 0 ? 0 : 3)) % 6; return o; };
// the bays whose middle lies between a and b
const row = (P, a, b) => { for (const s of [-1, 1]) { const A = ROWS[s]; for (let i = 0; i < A.length - 1; i++) { const u = (A[i][0] + A[i + 1][0]) / 2; if (u < a || u >= b) continue; const hb = (A[i + 1][1] - A[i][1]) / 2, k = (A[i + 1][0] - A[i][0]) / 2 / hb, f = P.frame(s, s * FACE, u); f.uz *= k; f.s = s; bay(P, f, hb, (A[i][1] + A[i + 1][1]) / 2, dress(s, i)); } } };

/* ---------- the ground ---------- */
// lays slabs of granite: (v, y): four corners [x, u], counted from the left near one to the left; also for the square before the street (link.js)
export const granite = P => { const m = P.mob, e = m ? P.K : P.own(slabM(), { cast: false }), d = P.room.d0 % 360; return (v, y) => e.quad(...v.map(([x, u]) => [x, y, P.z(u)]), m ? G.GRAIN : 0, m ? mul(C.slab, .9 + noise(v[0][0] * 3.1 + 5, (v[0][1] + d) * 1.7) * .2) : C.slab, v.flatMap(([x, u]) => [x, m ? -u - d : u + d])); };
function ground(P, a, b) {
  const K = P.own(paveM(), { cast: false }), lay = granite(P), d = P.room.d0, tone = (x, u) => mul(blend(C.grey, C.buff, clamp((noise(x * .22 + 9, (u + d) * .055) - .34) * 3.2, 0, 1)), .9 + .16 * noise(x * .7, (u + d) * .4)), n = Math.ceil((b - a) / 2.4), at4 = [-1, -.45, .1, .55, 1], BW = .42;
  for (let j = 0; j < n; j++) { const p = lerp(a, b, j / n), q = lerp(a, b, (j + 1) / n), h0 = HW(p) - BW, h1 = HW(q) - BW; for (let i = 0; i < 4; i++) { const A = [at4[i] * h0, p], B = [at4[i + 1] * h0, p], D = [at4[i + 1] * h1, q], E = [at4[i] * h1, q], v = [A, B, D, E]; K.quad(...v.map(([x, u]) => [x, .012, P.z(u)]), 0, v.map(([x, u]) => tone(x, u)), v.flatMap(([x, u]) => [x, (u + d) % 240])); } }
  // the darker borders, the kerb, the slabs along the fronts
  for (const s of [-1, 1]) { const i = u => s * (HW(u) - BW), o = u => s * HW(u), w = s * (FACE + .6), F = (x0, x1, y, L, c, k = P.K) => { if (s > 0) P.floor(a, b, x0, x1, y, L, c, 2.4); else P.floor(a, b, x1, x0, y, L, c, 2.4); void k; }; F(i, o, .014, G.SETT, C.dark); P.wall(a, b, o, 0, KERB, s, W.STONE, C.stoneD, P.H, 2.4); F(o, u => s * (HW(u) + .22), KERB + .004, G.GRAIN, C.stoneD);
    for (let j = 0; j < n; j++) { const p = lerp(a, b, j / n), q = lerp(a, b, (j + 1) / n), x0 = s * (HW(p) + .22), x1 = s * (HW(q) + .22), v = s > 0 ? [[x0, p], [w, p], [w, q], [x1, q]] : [[w, p], [x0, p], [x1, q], [w, q]]; lay(v, KERB); } }
}
/* ---------- in the middle: beds of shrubs, a small lamp and a round bench at the first one ---------- */
const post = (P, x, u, y = 0, h = 2.3) => { const { H, D } = P, z = P.z(u); H.rod([x, y, z], [x, y + h, z], .035, W.PLAIN, C.pipe, 6); H.rod([x, y, z], [x, y + .3, z], .07, W.PLAIN, C.pipe, 7, .04); D.rod([x, y + h, z], [x, y + h + .26, z], .075, LAMP, C.warm, 6, .11); H.rod([x, y + h + .26, z], [x, y + h + .4, z], .15, W.PLAIN, C.pipe, 6, .03); H.box(x - .1, x + .1, y + h - .03, y + h, z - .1, z + .1, W.PLAIN, C.pipe, 'FBRLTD'); };
function bed(P, u, o = {}) {
  const { H, L, D, r } = P, z = P.z(u), q = .98, m = P.mob ? .6 : 1; H.rod([0, 0, z], [0, .4, z], q, W.STONE, C.stone, 16); H.disc(0, .4, z, q, W.STONE, mul(C.stone, 1.05), 16); H.disc(0, .404, z, q - .16, W.PLAIN, C.soil, 14);
  const B = (x, dz, y, s, h, n, t = [1.15, 1.25, .8]) => L.dome(x, y, z + dz, s, h, s, Math.round(n * m), 1, .22, r, { seg: 8, ring: 3, base: -.3, tint: t });
  B(-.34, .3, .6, .52, .46, 60); B(.38, .22, .58, .5, .42, 56, [1.05, 1.15, .72]); B(.05, -.36, .68, .56, .56, 64, [1.25, 1.3, .85]); if (o.tall) { H.rod([0, .4, z], [.05, 1.6, z], .04, W.OLD, C.wood, 5); B(0, 0, 1.2, .5, .6, 60, [1.15, 1.25, .8]); B(.12, -.06, 1.95, .34, .62, 50, [1.3, 1.35, .85]); }
  // its flowers: small cups of red among the leaves, where the three bushes are highest
  const up = (x, w) => Math.max(...[[-.34, .3, .6, .52, .46], [.38, .22, .58, .5, .42], [.05, -.36, .68, .56, .56], ...(o.tall ? [[0, 0, 1.2, .5, .6]] : [])].map(([a, b, y, s, h]) => { const q = 1 - ((x - a) ** 2 + (w - b) ** 2) / (s * s); return q > .06 ? y + h * Math.sqrt(q) : 0; }));
  for (let i = 0, k = P.mob ? 18 : 40; i < k; i++) { const a = i * 2.4 + r() * .6, e = Math.sqrt((i + .5) / k) * .84, x = Math.cos(a) * e, w = Math.sin(a) * e, y = up(x, w) - .02, t = r() < .75 ? hex('#b92a18') : hex('#cf6240'); if (y < .5) continue; D.rod([x, y, z + w], [x * 1.03, y + .05, z + w * 1.03], .014, W.PLAIN, t, 6, .05); D.disc(x * 1.03, y + .047, z + w * 1.03, .049, W.PLAIN, t, 6); }
  let far = .98; if (o.bench) { far = 1.5; for (let i = 0; i < 6; i++) { const p = lerp(-.86, .86, i / 6), e = lerp(-.86, .86, (i + 1) / 6), w = (t, R1) => [Math.sin(t) * R1, .44, z - Math.cos(t) * R1]; for (const [R0, R1] of [[1.08, 1.27], [1.3, 1.5]]) { H.quad(w(p, R0), w(e, R0), w(e, R1), w(p, R1), W.WOOD, mul(C.wood, .9 + (i % 2) * .2)); } const a = w(p, 1.08), b = w(e, 1.08); H.quad([a[0], .3, a[2]], [b[0], .3, b[2]], b, a, W.WOOD, mul(C.wood, .7)); } for (const t of [-.8, 0, .8]) { const x = Math.sin(t) * 1.3, w = z - Math.cos(t) * 1.3; H.box(x - .05, x + .05, 0, .43, w - .14, w + .14, W.PLAIN, C.steel, 'FBRL'); } post(P, 0, u + .3, .4, 2.1); }
  P.hard(0, u + (far - .98) / 2, 1, .98 + (far - .98) / 2, 0, 1.4, 'furn');
}
const BEDS = [[29, { bench: 1 }], [41, { tall: 1 }], [132, { tall: 1 }], [144, { bench: 1 }]];
// a small round table, two chairs with coloured backs, a cream parasol over them; and who sits there. K: the kit, its frame set
const chairs = (K, c, e = .54) => { const wood = hex('#a47d54'); K.rod([0, .02, 0], [0, .7, 0], .026, W.PLAIN, C.steel, 6); K.rod([0, 0, 0], [0, .03, 0], .2, W.PLAIN, C.steel, 8); K.rod([0, .69, 0], [0, .73, 0], .33, W.WOOD, wood, 12); K.disc(0, .732, 0, .33, W.WOOD, wood, 12);
  for (const s of [-1, 1]) { const x = s * e; K.box(x - .19, x + .19, .43, .46, -.19, .19, W.PLAIN, C.steel, 'FBRLT'); for (const i of [-.16, .16]) for (const j of [-.16, .16]) K.rod([x + i, 0, j], [x + i, .44, j], .013, W.PLAIN, C.steel, 4); K.box(x + s * .17, x + s * .2, .56, .84, -.19, .19, W.PLAIN, c, 'FBRLT'); } };
const parasol = (K, y, q, h) => { K.rod([0, 0, 0], [0, y + h, 0], .024, W.WOOD, C.wood, 6); for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map(j => [Math.cos((j + .5) * .7854) * q, y, Math.sin((j + .5) * .7854) * q]), t = [0, y + h, 0], c = mul(C.cream, i % 2 ? 1 : .93), dn = p => [p[0], y - .13, p[2]]; K.quad(b, a, t, t, W.STUCCO, c); K.quad(a, b, [0, y + h - .02, 0], [0, y + h - .02, 0], CLOTH, mul(c, .8)); K.quad(dn(b), dn(a), a, b, W.STUCCO, mul(c, .9)); K.quad(dn(a), dn(b), b, a, W.STUCCO, mul(c, .7)); } };
function table(P, s, u, k = 0) { const x = s * 4.38, ry = k * 1.1 + .3, f = { ...P.frame(0, x, u, KERB), ux: Math.cos(ry), uz: -Math.sin(ry), wx: Math.sin(ry), wz: Math.cos(ry) }; P.on(f, () => { chairs(P.D, k % 2 ? C.terra : C.orange, .72); if (k % 3 !== 2) parasol(P.H, 2.28, 1.3, .44); }, [P.H, P.D]);
  if (!P.mob || k === 1) for (const e of k % 2 ? [-1, 1] : [-1]) HM.prop(P, 'pmSit' + (k + (e > 0) + 1) % 3, x + Math.cos(ry) * .72 * e, u + Math.sin(ry) * .72 * e, KERB, ry - e * Math.PI / 2, 50, 1); }
/* ---------- the grey bridge from gallery to gallery, and the lattice tower beside it ---------- */
function bridge(P) {
  const { H, D } = P, [u0, u1] = BR, z1 = P.z(u0), z0 = P.z(u1), X = FACE + .3, panel = (y0, y1, z, f) => { const n = 9, w = X * 2 / n; for (let i = 0; i < n; i++) { const x = -X + i * w; H.box(x + .012, x + w - .012, y0, y1, z, z, W.PLAIN, mul(C.bridge, .94 + (i * 7 % 3) * .04), f); } H.box(-X, X, y0 - .012, y1 + .012, z + (f === 'F' ? -.03 : .03), z + (f === 'F' ? -.03 : .03), W.PLAIN, C.steel, f); };   // (the steel behind goes a little past each row: no daylight through the joint)
  for (const [y0, y1] of [[SOF, 5.42], [7.3, 9.2]]) { panel(y0, (y0 + y1) / 2 - .01, z1, 'F'); panel((y0 + y1) / 2 + .01, y1, z1, 'F'); H.box(-X, X, y0, y1, z0, z0, W.PLAIN, C.bridge, 'B'); H.quad([-X, y0, z0], [X, y0, z0], [X, y0, z1], [-X, y0, z1], W.PLAIN, [C.bridge[0] * .66, C.bridge[1] * .64, C.bridge[2] * .8]); H.box(-X, X, y1, y1 + .08, z0 - .06, z1 + .06, W.PLAIN, C.steel, 'FBT'); }
  P.K.quad([-X, 4.75, z1], [X, 4.75, z1], [X, 4.75, z0], [-X, 4.75, z0], G.GRAIN, C.gal);
  for (const z of [z1 - .08, z0 + .08]) { for (let i = 0; i < 5; i++) D.box(-X, X, 5.56 + i * .15, 5.585 + i * .15, z - .015, z + .015, W.PLAIN, C.rail, 'FB'); H.box(-X, X, 6.28, 6.33, z - .03, z + .03, W.PLAIN, C.rail, 'FBT'); for (let i = 0; i <= 8; i++) { const x = lerp(-X, X, i / 8); H.box(x - .025, x + .025, 5.42, i % 4 ? 6.3 : 7.3, z - .025, z + .025, W.PLAIN, C.rail, 'FBRL'); } }
  for (const x of [-3, 0, 3]) D.box(x - .09, x + .09, SOF - .03, SOF - .005, (z0 + z1) / 2 - .09, (z0 + z1) / 2 + .09, LAMP, C.warm, 'FBRLD');
  // the tower: four posts, crossed bars, glass behind them
  const x0 = 3.98, x1 = 5.12, za = P.z(u0 - .25), zb = P.z(u0 - 1.55), h = 10.7; for (const x of [x0, x1]) for (const z of [za, zb]) H.box(x - .06, x + .06, 0, h, z - .06, z + .06, W.PLAIN, C.steel, 'FBRL'); for (let i = 0; i < 8; i++) { const a = i * h / 8, b = (i + 1) * h / 8; H.rod([x0, a, zb], [x1, b, zb], .032, W.PLAIN, C.steel, 4); H.rod([x1, a, zb], [x0, b, zb], .032, W.PLAIN, C.steel, 4); D.rod([x0, a, zb], [x0, b, za], .03, W.PLAIN, C.steel, 4); D.rod([x0, b, zb], [x0, a, za], .03, W.PLAIN, C.steel, 4); H.box(x0, x1, b - .05, b, zb - .03, zb + .03, W.PLAIN, C.steel, 'FD'); H.box(x0 - .03, x0 + .03, b - .05, b, za, zb, W.PLAIN, C.steel, 'LD'); }
  H.box(x0 + .1, x1 - .1, .1, h - .4, za + .1, zb - .1, W.PLAIN, hex('#39474c'), 'FL'); H.box(x0 - .1, x1 + .1, h, h + .12, za - .1, zb + .1, W.PLAIN, C.steel, 'FBRLTD');
}
/* ---------- the pieces ---------- */
const people = (P, list, only) => standers(P, P.mob ? list.filter((q, i) => i % 3 !== 2).map(q => [...q.slice(0, 4), only ?? q[4] % 2]) : list);   // on a phone two kinds of them, or one: each kind is a draw of its own
// 0-62: over the square into the street, the long look down it
function first(P) {
  const { H, K, r } = P; ground(P, FROM, 62); row(P, 0, 62); for (const [u, o] of BEDS) if (u < 62) bed(P, u, o);
  // the square before it: slabs from side to side; the two ends of the rows look at it
  const e = granite(P), pv = P.own(paveM(), { cast: false }); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const a = s > 0 ? 4 + i * 6 : -10 - i * 6; e([[a, 0], [a + 6, 0], [a + 6, FROM], [a, FROM]], .012); } pv.quad([-4, .012, P.z(0)], [4, .012, P.z(0)], [4, .012, P.z(FROM)], [-4, .012, P.z(FROM)], 0, C.grey, [-4, 0, 4, 0, 4, FROM, -4, FROM]); for (const s of [-1, 1]) K.quad(...(s > 0 ? [[3.8, .02, P.z(0)], [4.2, .02, P.z(0)], [4.2, .02, P.z(FROM)], [3.8, .02, P.z(FROM)]] : [[-4.2, .02, P.z(0)], [-3.8, .02, P.z(0)], [-3.8, .02, P.z(FROM)], [-4.2, .02, P.z(FROM)]]), G.SETT, C.dark);
  for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { const f = P.frame(0, s * (FACE + PIER / 2 + 3 + i * 6), FROM); f.s = 1; bay(P, f, 3, 300 + s * (30 + i * 6), { shop: i ? 0 : 1, awn: i ? C.orange : null, open: !i, flag: undefined, tub: 1, pipe: s < 0 && !i, top: 1, sign: s > 0 && !i ? 3 : undefined, green: i && s < 0 }); } H.box(s > 0 ? 17.7 : -46, s > 0 ? 46 : -17.7, 0, 3.2, P.z(FROM + 2), P.z(FROM), W.STONE, C.stoneD, 'FT'); HM.hedge(P, s * 18.2, FROM - .8, s * 44, FROM - .8, 1.2, 1.1, { dens: .6, size: .5 }); for (const x of [20, 27, 35]) GR.tree(P, s * x, FROM - 2.4, 0, { s: .95 + r() * .2, type: 0, bg: 0 }); for (const u of [3.4]) { H.rod([s * 6.4, 0, P.z(u)], [s * 6.4, .5, P.z(u)], .62, W.STONE, C.stone, 12, .74); P.L.dome(s * 6.4, .72, P.z(u), .62, .5, .62, 16, 1, .34, r, { seg: 7, ring: 2, tint: [.75, .95, .5] }); } }
  { const f = P.frame(1, FACE, FROM), z = P.z(FROM); void f; for (const s of [-1, 1]) on(P, null, (A, D, G0, B) => { const c = [.9, .82, .77], x0 = s > 0 ? FACE : -FACE - PIER / 2, x1 = s > 0 ? FACE + PIER / 2 : -FACE; B.quad([x0, 0, z], [x1, 0, z], [x1, TOP, z], [x0, TOP, z], 0, c, [x0, 0, x1, 0, x1, -TOP, x0, -TOP]); A.box(x0 - .07, x1 + .07, 0, .94, z - .3, z + .07, W.STONE, C.stone, 'FRLT'); A.box(x0 - .1, x1 + .1, BAND, FL, z - .3, z + .2, W.STONE, C.stone, 'FRLTD'); A.box(x0 - .1, x1 + .1, TOP, TOP + .15, z - .4, z + .1, W.STONE, C.stone, 'FRLT'); }); }
  bridge(P); table(P, -1, 24.6, 0); table(P, -1, 27.6, 1); table(P, 1, 41.4, 2);
  // right behind the roofs: the towers of flats (on a phone all in one paint: each paint is a draw of its own)
  HM.tower(P, 31, 74, [-17, 9, 95, 109], 66, 41, 1); HM.tower(P, 31, 66, [-46, -25, 78, 92], 58, 43, P.mob ? 1 : 3); HM.tower(P, 31, 30, [-43, -27, 18, 46], 62, 47, 1); HM.tower(P, 31, 22, [27, 43, 6, 30], 60, 53, P.mob ? 1 : 3);
  people(P, [[4.5, KERB, 21.4, -1.2, 0], [4.7, KERB, 22.3, 2.2, 1], [-4.6, KERB, 37.6, 1.7, 2], [-4.4, KERB, 38.6, .2, 3], [4.6, KERB, 56.4, -1.8, 4], [-9.5, 0, 6.2, .6, 1], [8.6, 0, 5.4, 2.6, 0], [4.4, KERB, 34.8, -1.5, 2]]);
}
function round(P) { ground(P, 62, 92); row(P, 62, 92); table(P, -1, 80, 2); people(P, [[-4.6, KERB, 68.4, 1.4, 1], [-4.5, KERB, 69.3, 2.6, 0], [4.5, KERB, 84, -1, 3]], 1); }
function second(P) {
  ground(P, 92, 170); row(P, 92, 170); for (const [u, o] of BEDS) if (u > 92 && u < 170) bed(P, u, o); for (const [s, u, k] of [[1, 104, 0], [1, 107.2, 1], [-1, 133.4, 0], [1, 147, 2]]) table(P, s, u, k);
  HM.tower(P, 130, 178, [-14, 14, 202, 216], 64, 61, 0); HM.tower(P, 130, 172, [22, 44, 186, 200], 54, 67, P.mob ? 0 : 3); HM.tower(P, 130, 136, [26, 41, 122, 150], 60, 71, 0); HM.tower(P, 130, 118, [-44, -28, 104, 128], 56, 73, P.mob ? 0 : 3);
  people(P, [[-4.5, KERB, 101.6, 1.4, 0], [-4.6, KERB, 102.5, .3, 1], [4.6, KERB, 118.6, -1.4, 2], [-4.6, KERB, 119, 2, 3], [4.5, KERB, 131, -2, 4], [4.6, KERB, 132, -.6, 0], [-4.6, KERB, 158, 1.1, 1], [4.6, KERB, 165, -1.7, 2]]);
}
// round the second corner and out onto the street
function last(P) {
  const { H, r } = P; ground(P, 170, 200); ground(P, 200, TO); row(P, 170, TO); table(P, 1, 186, 1); table(P, -1, 206.6, 0); table(P, -1, 209.8, 1);
  P.floor(TO, 228.6, -46, 46, .15, G.WEAVE, C.slab, 6); P.floor(228.6, LEN + .05, -72, 62, .008, G.ASPH, C.asph, 4); P.floor(228.5, 228.7, -72, 62, .155, G.GRAIN, C.stoneD); H.box(-46, 46, 0, .15, P.z(TO) - .02, P.z(TO), W.PLAIN, C.stoneD, 'F'); H.box(-46, 46, 0, .15, P.z(228.7) - .01, P.z(228.7), W.PLAIN, C.stoneD, 'B');
  for (let i = 0; i < 9; i++) P.floor(229.6, 238.8, -4.2 + i * .98, -3.7 + i * .98, .022, G.GRAIN, C.line, 10); for (const s of [-1, 1]) for (const x of [9, 17, 26]) GR.tree(P, s * x, 227.6, .15, { s: .9 + r() * .2, type: 0, bg: 0 });
  people(P, [[4.6, KERB, 176, -1.4, 3], [4.5, KERB, 177, -.3, 0], [-4.5, KERB, 192, 1.2, 2], [4.6, KERB, 203.4, -1.3, 1], [4.5, KERB, 204.4, -2.4, 0], [-4.6, KERB, 221.6, 1.4, 4]], 1);
}
const finish = f => P => { f(P); if (P.shop) { const m = P.shop.mesh(shopM(), false, true); m.geometry.computeBoundingSphere(); P.stand(m, 0, 0, P.dc); P.shop = null; } GR.done(P, GR.leafy('green', 0xffffff)); HM.towersUp(P); };
export const pieces = [[0, 62, first], [62, 92, round], [92, 170, second], [170, LEN, last]].map(([a, b, f]) => [a, b, finish(f)]);
export const roof = u => u > BR[0] - .4 && u < BR[1] + .4 ? SOF - .05 : undefined;
export const mood = () => null;
export const folk = [
  { u: 14, x: -4.2, y: KERB, v: 1.2, low: 1 }, { u: 30, x: 4.2, y: KERB, v: -1.15, low: 1 }, { u: 46, x: -4.25, y: KERB, v: -1.25, low: 1 }, { u: 58, x: 4.2, y: KERB, v: 1.2, low: 1 },
  { u: 100, x: 4.2, y: KERB, v: 1.2, low: 1 }, { u: 114, x: -4.2, y: KERB, v: -1.2, low: 1 }, { u: 138, x: -4.2, y: KERB, v: 1.15, low: 1 }, { u: 156, x: 4.2, y: KERB, v: -1.25, low: 1 }, { u: 214, x: 4.2, y: KERB, v: 1.2, low: 1 },
  { u: 5.4, x: 9, y: 0, lo: 6, hi: 26 }, { u: 4.6, x: -10, y: 0, lo: -28, hi: -6 }, { u: 227, x: 10, y: .15, lo: 6, hi: 24 }, { u: 227.4, x: -12, y: .15, lo: -26, hi: -6 }];

/* ---------- what is in the way ---------- */
export const en = { '배달 오토바이!': 'Delivery bike ahead!' };
export const things = {
  bistro: { dim: [.74, .42, .86], n: 2, say: '카페 테이블에 걸림', why: ['카페 테이블에 걸림', '작은 테이블은 뛰어넘거나 옆으로 비켜 가세요.'], en: ['Caught on a café table', 'Caught on a café table', 'The small table can be jumped, or go round.'], make(K, r, k) {
    chairs(K, k ? C.terra : C.orange); for (const [x, z] of [[.1, .1], [-.12, -.05]]) K.rod([x, .73, z], [x, .82, z], .035, W.PLAIN, hex('#e3ddd0'), 7); } },
  boxtub: { dim: [.4, .4, 1.4], n: 2, say: '화분에 부딪힘', why: ['나무 화분 충돌', '키 큰 화분은 뛰어넘을 수 없어요. 옆으로 돌아가세요.'], en: ['Hit a tub', 'Hit a wooden tub', 'The tall tubs cannot be jumped: go round.'], make(K, r, k) {
    K.box(-.3, .3, 0, .46, -.3, .3, W.WOOD, k ? C.tub : C.wood, 'FBRLT'); for (const y of [.06, .34]) K.box(-.31, .31, y, y + .05, -.31, .31, W.PLAIN, C.steel, 'FBRL'); for (let i = 0; i < 34; i++) { const t = i / 34, y = .5 + t * .86, q = .33 * (1 - t * .82), a = i * 2.4, s = .1; K.rod([Math.cos(a) * q * .5, y - .02, Math.sin(a) * q * .5], [Math.cos(a) * q, y + .05, Math.sin(a) * q], s, W.PLAIN, mul(hex('#4f7034'), .7 + r() * .5), 5, .03); } } },
  // its own surprise (js/roomshows.js): a parasol blown over, lying on its rim and the end of its pole; that axis runs along the way
  parasol: { dim: [1, .9, 1.9], n: 1, say: '구르는 파라솔에 부딪힘', why: ['파라솔 충돌', '바람에 구르는 파라솔은 반대쪽으로 피하세요.'], en: ['Hit a parasol', 'Hit a rolling parasol', 'When a parasol rolls across, keep to the other side.'], make(K) {
    const n = 8, q = 1.02, h = .42, at = i => { const a = (i + .5) / n * 6.2832; return [Math.cos(a) * q, Math.sin(a) * q, 0]; }; for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), t = [0, 0, -h], c = mul(C.cream, i % 2 ? 1 : .92), dn = p => [p[0], p[1], .12]; K.quad(b, a, t, t, W.PLAIN, c); K.quad(a, b, [0, 0, -h + .02], [0, 0, -h + .02], W.PLAIN, mul(c, .8)); K.quad(b, dn(b), dn(a), a, W.PLAIN, mul(c, .86)); K.quad(a, dn(a), dn(b), b, W.PLAIN, mul(c, .7)); K.rod([0, 0, -h + .03], [a[0], a[1], 0], .011, W.WOOD, C.wood, 3); } K.rod([0, 0, -h - .06], [0, 0, 1.9], .024, W.WOOD, C.wood, 6); } }
};
export function rows(r) {
  const out = [], L = [-2, 0, 2], any1 = a => a[Math.floor(r() * a.length)]; let free = 1; const still = ['boxtub', 'bistro', 'board', 'planter', 'parcels'];
  // between the beds, about every 20 m: two of three lanes are taken; the clear one, marked by its cups, is never the last one again
  for (const u of [58, 74, 120, 160, 182]) {
    const c = free === 1 || u === 120 ? (r() < .5 ? 0 : 2) : r() < .65 ? 1 : 2 - free; free = c; const t = [0, 1, 2].filter(i => i !== c);
    out.push([u, any1(still), L[t[0]] + (r() - .5) * .2]); out.push(r() < .4 ? [u + 2, 'walk', L[t[1]] * 1.05, { to: r() < .5 ? 1 : -1 }] : [u + (r() - .5) * 3, any1(still), L[t[1]] + (r() - .5) * .2]); out.push([u, 'cups', L[c], { n: 4 }]);
  }
  // past each bed on one side or the other; cups lead out to the street
  for (const [u] of BEDS) out.push([u, 'cups', r() < .5 ? -2 : 2, { n: 4 }]);
  out.push([214, 'cups', any1(L), { n: 5 }], [104, 'pbike', any1([-1.6, 1.6])]); return out;
}
