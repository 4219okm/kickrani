/* 킥라니 — the back row: the houses that js/backplan.js puts where the map knows none near the road, 35 to 75 m out behind the street trees,
   with their car parks, hedges, paths and low walls; and the small parks along the way. They are far from the rider, so all of a lot (walls,
   windows, signs, ground, hedge) is one mesh in one material: what a point shows is worked out per pixel from the kind of thing it belongs
   to (aw.w), its size and a number of its own, the way js/facade.js does it for the near ones. They throw no shadow and nothing here can be hit. */
import * as THREE from 'three';
import * as CO from './course.js';
import * as CITY from './city.js';
import * as FC from './facade.js';
import * as BP from './backplan.js';

let MOB = false, M = null, LOTS = [], GREEN = []; const hsh = BP.hsh;
export const lots = () => LOTS;

/* ---------- the sheet of words: white letters on nothing, a cell of 256 x 64 each ---------- */
const TRADES = ['약국', '치과', '수학학원', '영어학원', '분식', '김밥', '부동산', '세탁소', '피아노', '태권도', '편의점', '안경', '문구점', '빵집', '커피', '미용실', '내과', '소아과', '꽃집', '국수', '치킨', '미술학원', '필라테스', '한의원', '반찬', '동물병원', '독서실', '공방'];
const PLAIN = ['A동', 'B동', 'C동', 'D동', '연구동 A', '연구동 B', '연구동 C', '실험동', '업무동', '본관', '별관', '주차장 입구', '어린이집', '작은도서관', '체육관', '경로당', '근린공원', '산책로'], WORDS = [...TRADES, ...PLAIN], ROWS = Math.ceil(WORDS.length / 4);
function sheet() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = ROWS * 64; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  WORDS.forEach((t, i) => { g.font = `900 ${t.length > 5 ? 40 : 48}px "Noto Sans KR",sans-serif`; g.fillText(t, (i % 4) * 256 + 128, (i >> 2) * 64 + 34, 236); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const cell = w => { const i = WORDS.indexOf(w), x = (i % 4) / 4, y = 1 - ((i >> 2) + 1) / ROWS, e = .002; return [x + e, y + e, x + .25 - e, y + e, x + .25 - e, y + 1 / ROWS - e, x + e, y + 1 / ROWS - e]; };

/* ---------- what a point shows ---------- */
// kinds: 0 plain, 1 bands of windows, 2 a window a bay, 3 glass, 4 flats, 5 their end walls, 6 shops, 7 an open car park, 8 a clipped hedge,
// 9 parking places, 10 paving, 11 a sign (uv on the sheet), 12 the crowns of a wood, 13 a public house (low, brick or render), 14 a park's path
const K = { plain: 0, rib: 1, grid: 2, glass: 3, flats: 4, end: 5, shops: 6, deck: 7, hedge: 8, bays: 9, pave: 10, sign: 11, wood: 12, hall: 13, path: 14 };
const BACK = `{
	vec2 q = vMU, w = fwidth( q ) + 1e-4; float L = vW.x, H = vW.y, sd = vW.z, kd = floor( vW.w + .5 ); vec3 col = vColor, wall = col;
	gGl = 0.; gGlow = vec3( 0. ); vec3 nB = texture2D( tGNoise, q / 37. + sd * 5. ).rgb;
	if ( kd > 6.5 && kd < 12.5 && kd != 7. || kd > 13.5 ) {
		vec3 n1 = texture2D( tGNoise, q / 2.3 + sd ).rgb, n2 = texture2D( tGNoise, q * 1.7 ).rgb; float far = clamp( 1.4 - max( w.x, w.y ) * 6., 0., 1. );
		if ( kd < 8.5 ) wall = mix( vec3( .035, .06, .016 ), vec3( .20, .28, .085 ), clamp( ( n2.g - .5 ) * 2.6 * far + .42 + ( n1.r - .5 ) * .6, 0., 1. ) ) * ( .45 + .7 * clamp( q.y / H, 0., 1. ) );   // leaves, dark between them
		else if ( kd < 9.5 ) {   // asphalt, white lines 2.5 m apart along both sides of the lane, a pale kerb round it
			wall = vec3( .115, .118, .12 ) * ( .8 + .4 * n1.g ); float c = min( q.y, H - q.y ), ln = pt( q.x / 2.5 + .024, .048, w.x / 2.5 ) * step( c, 5. ) * step( 1.3, q.x ) * step( q.x, L - 1.3 ) * step( .3, c ); if ( H < 15.5 && q.y < 6. ) ln = 0.;
			wall = mix( wall, vec3( .62 ), ln * .85 ); wall = mix( wall, vec3( .40, .395, .38 ), aa( .18 - min( min( q.x, L - q.x ), c ), max( w.x, w.y ) ) );
		} else if ( kd < 10.5 ) { vec2 b = q / vec2( .3, .3 ), f = w / .3; wall = col * ( .82 + .34 * hs( floor( b ) ) * clamp( 1.3 - f.x, 0., 1. ) + .1 * n1.g ) * ( 1. - .3 * max( pt( b.x, .06, f.x ), pt( b.y, .06, f.y ) ) ); }
		else if ( kd < 11.5 ) { float a = texture2D( tWords, q ).r; float dk = step( .32, dot( col, vec3( .3, .59, .11 ) ) ); wall = mix( col, mix( vec3( .82 ), vec3( .06, .065, .08 ), dk ), a ); gGlow = mix( col * .25, vec3( 1., .95, .85 ), a * ( 1. - dk ) ) * uNight * .7; }
		else if ( kd < 12.5 ) { vec2 cr = q / vec2( 5.2, 3.6 ); cr.x += .5 * mod( floor( cr.y ), 2. ); vec2 id = floor( cr ), o = fract( cr ) - .5 - ( vec2( hs( id ), hs( id + 7. ) ) - .5 ) * .3; float up = clamp( .55 + o.y * .9 - dot( o, o ) * 1.6, 0., 1. ); wall = mix( vec3( .022, .036, .012 ), mix( vec3( .10, .16, .045 ), vec3( .17, .20, .06 ), hs( id + 3. ) ), up * ( .5 + .9 * n1.g ) ); }
		else wall = col * ( .86 + .3 * n1.r ) * ( .92 + .16 * n2.g * far );
	} else if ( kd < .5 ) wall = col * ( .86 + .26 * nB.g );
	else {
		vec3 N = normalize( vWN ), T = normalize( cross( N, vec3( 0., 1., 0. ) ) ), V = normalize( vWP - cameraPosition ), e = vec3( dot( V, T ), V.y, max( - dot( V, N ), .08 ) ), s = vec3( dot( uSun, T ), uSun.y, dot( uSun, N ) );
		float st = fract( sd * 17.3 ), s2 = fract( sd * 41.7 ), isR = step( kd, 1.5 ), isF = step( 3.5, kd ) * step( kd, 5.5 ), isS = step( 5.5, kd ) * step( kd, 6.5 ), isD = step( 6.5, kd ) * step( kd, 7.5 );
		vec4 B = kd < 1.5 ? vec4( 3.9, 4.8, 1.5, .12 ) : kd < 2.5 ? vec4( 3.7, 4.8, mix( 2.4, 4.2, st ), .34 ) : kd < 3.5 ? vec4( 4., 4.8, 1.5, .05 ) : kd < 4.5 ? vec4( 2.85, 3.3, 3.9, .3 ) : kd < 5.5 ? vec4( 2.85, 3.3, 60., .16 ) : kd < 6.5 ? vec4( 3.6, 4.2, 3., .16 ) : kd < 7.5 ? vec4( 3., 0., 7.6, .9 ) : vec4( 3.9, 4.8, 3.2, .28 );   // storey, ground floor, bay, how deep the glass sits
		float fh = B.x, bs = B.y, foot = step( q.y, bs ), nf = max( floor( ( H - bs - .9 ) / fh + .5 ), 1. ), v = ( q.y - bs ) / fh, fi = floor( v ), y = ( v - fi ) * fh, up = ( 1. - foot ) * step( fi, nf - .5 ), cap = step( bs + nf * fh, q.y );
		float bz = mix( B.z, 4.4, foot ), n = max( floor( ( L - .7 ) / bz + .5 ), 1. ), bw = ( L - .7 ) / n, bu = ( q.x - .35 ) / bw, bi = floor( bu ), x = ( bu - bi - .5 ) * bw, into = step( 0., bu ) * step( bu, n );
		float live = step( mod( abs( bi - ( n - 1. ) * .5 ) + floor( sd * 7. ), 3. ), 1.4 );
		vec3 W = kd < 1.5 ? vec3( bw * .5 - .035, mix( .85, 1.05, s2 ), fh - .75 ) : kd < 2.5 ? vec3( bw * mix( .30, .40, s2 ), .8, fh - .5 ) : kd < 3.5 ? vec3( bw * .5 - .035, .06, fh - .02 ) : kd < 4.5 ? ( live > .5 ? vec3( bw * .5 - .22, .18, 2.42 ) : vec3( .95, .95, 2.3 ) ) : kd < 5.5 ? vec3( .55, 1., 2.1 ) : kd < 6.5 ? vec3( bw * .5 - .2, .95, 2.75 ) : kd < 7.5 ? vec3( bw * .5 - .28, 1.05, 2.72 ) : vec3( bw * .33, .9, fh - .8 );
		if ( kd > 4.5 && kd < 5.5 ) into *= step( .35, s2 ); if ( foot > .5 ) { W = vec3( bw * .5 - .3, .12, bs - mix( .85, 1.15, isS ) ); y = q.y; into *= 1. - step( 4.5, kd ) * step( kd, 5.5 ); }
		into *= max( up, foot ); float R = mix( B.w, .5, foot );
		vec2 p = vec2( x, y ), g = p + R * e.xy / e.z; float hole = aa( W.x - abs( p.x ), w.x ) * aa( p.y - W.y, w.y ) * aa( W.z - p.y, w.y ) * into, gin = aa( W.x - abs( g.x ), w.x ) * aa( g.y - W.y, w.y ) * aa( W.z - g.y, w.y ), lit = 1.;
		if ( s.z > .02 ) { vec2 o = g + R * s.xy / s.z; lit = aa( W.x - abs( o.x ), w.x + .04 ) * aa( W.z - o.y, w.y + .04 ); }
		vec3 acc = col * mix( .34, .62, s2 ) + mix( vec3( .02 ), vec3( .05, .035, .02 ), st ), nA = texture2D( tGNoise, vec2( q.x / 6. + sd * 7., q.y / 80. ) ).rgb;
		// the wall: joints of its panels, piers in the second colour, a line at each floor; the ends of flats painted
		float br = step( col.b * 1.55, col.r ); if ( br > .5 && w.x < .3 ) wall *= .84 + .3 * hs( floor( vec2( q.x / .24 + .5 * mod( floor( q.y / .075 ), 2. ), q.y / .075 ) ) );
		if ( isR > .5 ) { wall = mix( wall, acc, step( .6, st ) * up * pt( bu / 5. + .06, .12, w.x / bw / 5. ) ); wall *= 1. - .25 * pt( q.x / 3. , .012, w.x / 3. ); }
		else if ( kd < 2.5 ) wall = mix( wall, acc, step( .5, st ) * up * step( .5, fract( ( bi + fi ) * .5 ) ) * aa( W.x + .55 - abs( x ), w.x ) * aa( y - W.y, w.y ) * aa( W.z - y, w.y ) );
		else if ( kd < 3.5 ) wall = mix( col, acc, .35 );
		else if ( kd < 4.5 ) { wall = mix( wall, acc, ( 1. - foot ) * step( mod( abs( floor( bu + .5 ) - n * .5 ) + floor( sd * 5. ), 3. ), .6 ) * aa( .3 - abs( bu - floor( bu + .5 ) ) * bw, w.x ) ); wall = mix( wall, acc, step( nf - 2., fi ) * step( .4, st ) * ( 1. - cap ) * .8 ); }
		else if ( kd < 5.5 ) { float md = abs( q.x - L * .5 ); wall = mix( acc, col, aa( mix( 1.2, .5, step( .5, st ) ) - abs( md - step( .5, st ) * L * .27 ), w.x ) ); wall = mix( wall, col, step( nf - 2., fi ) ); }
		else if ( isS > .5 ) wall = mix( wall, acc, aa( .5 - abs( q.y - bs + .45 ), w.y ) );
		else if ( isD > .5 ) wall = mix( wall, acc, up * step( .55, hs( vec2( bi, fi ) + sd * 31. ) ) );
		wall *= 1. - .22 * aa( .03 - y, w.y ) * up; wall = mix( wall, acc * .9 + .06, foot * ( 1. - isD ) ); wall = mix( wall, mix( col, acc, .25 ), cap );
		wall *= mix( vec3( 1. ), vec3( .72, .70, .66 ), clamp( smoothstep( .45, .9, nA.g ) * .4 + smoothstep( .5, .85, nB.r ) * .3 + smoothstep( 1.6, 0., q.y ) * .3, 0., 1. ) );
		float fm = 1. - aa( W.x - .06 - abs( g.x ), w.x ) * aa( g.y - W.y - .06, w.y ) * aa( W.z - .06 - g.y, w.y ), sash = W.x > 1.1 ? min( abs( g.x ), abs( abs( g.x ) - W.x * .5 ) ) : abs( g.x ); fm = max( fm, aa( .028 - sash, w.x ) * ( 1. - isR * up ) ); if ( isD > .5 ) fm = 0.;
		float sp = step( 2.5, kd ) * step( kd, 3.5 ) * up * aa( 1.05 - g.y, w.y ), rail = step( 3.5, kd ) * step( kd, 4.5 ) * live * up; if ( rail > .5 ) fm = max( fm, aa( .04 - abs( g.y - 1.08 ), w.y ) );
		vec3 rev = col * ( .45 + .4 * step( g.y, W.y ) ), fr = mix( vec3( .10, .105, .11 ), vec3( .62 ), step( 3.5, kd ) * step( kd, 4.5 ) ) * mix( .55, 1., lit );
		gGl = hole * gin * ( 1. - fm ); diffuseColor.rgb = vec3( 0. ); wall = mix( mix( wall, mix( rev, fr, gin ), hole ), vec3( .012 ), gGl );
		if ( gGl > .01 ) {
			vec2 id = vec2( bi, fi + foot * 40. ) + floor( sd * 53. ); float r1 = hs( id ), r2 = hs( id + 17.3 ), on = step( mix( .74, mix( .45, .3, isF ), uNight ), hs( vec2( floor( bi / mix( 3., 1., isF ) ), id.y ) + 5.1 ) ); on = max( on, foot );
			vec3 c = mix( vec3( .20, .20, .20 ), vec3( .30, .27, .23 ), r2 ) * ( uDay * ( .22 + .3 * smoothstep( 0., W.z, g.y ) ) ) + mix( vec3( 1., .82, .58 ), vec3( .95, .97, 1. ), step( .5, r2 ) * ( 1. - isF ) ) * on * ( mix( .06, .62, uNight ) + foot * .10 ) * ( .55 + .45 * smoothstep( 0., W.z, g.y ) );
			float dr = r1 < .45 ? 0. : r1 < .8 ? .3 : .8, bl = ( 1. - foot ) * ( 1. - sp ) * mix( step( mix( W.z, W.y, dr ), g.y ), step( W.x * ( 1.05 - dr ), abs( g.x ) ), isF ); c = mix( c, mix( vec3( .58, .57, .53 ), vec3( .44, .47, .49 ), r2 ) * ( uDay * .42 * mix( .6, 1., lit ) + on * uNight * .5 ), bl );
			if ( isD > .5 ) { float cw = ( fract( g.x / 2.5 ) - .5 ) * 2.5, h1 = hs( vec2( floor( g.x / 2.5 ), id.x + id.y * 3. ) ), top = 1.5 - .5 * smoothstep( .5, 1., abs( cw ) ); c = vec3( .05, .052, .055 ) * uDay + vec3( .9, .85, .7 ) * ( .05 + uNight * .3 ) * smoothstep( 1.4, 2.7, g.y ); c = mix( c, mix( vec3( .10 ), vec3( .42 ), h1 ) * ( .25 * uDay + .1 ), step( .3, fract( h1 * 7. ) ) * step( abs( cw ), .95 ) * step( g.y, top ) ); gGlow = c * gGl; }
			else {
				vec2 be = ( vec2( hs( id + step( 0., g.x ) ), hs( id + 9.7 + step( 0., g.x ) ) ) - .5 ) * .035; vec3 n3 = normalize( N + T * be.x + vec3( 0., be.y, 0. ) ), Rr = reflect( V, n3 ); float F0 = mix( mix( .22, .34, step( 2.5, kd ) * step( kd, 3.5 ) ), .10, foot ), F = F0 + ( 1. - F0 ) * pow( 1. - max( - dot( V, n3 ), 0. ), 5. );
				vec3 gc = mix( mix( vec3( .62, .80, .82 ), vec3( .55, .66, .78 ), step( .5, st ) ), vec3( .70, .80, .74 ), isF ); c = mix( c, gc * .10 * uDay, sp ); if ( rail > .5 ) c = mix( c, gc * .15 * uDay, step( g.y, 1.08 ) * .7 );
				gGlow = ( c * gc * ( 1. - F ) + mirror( Rr, q.x, N, T, sd ) * mix( gc, vec3( 1. ), .4 ) * F ) * gGl;
			}
		}
	}
	diffuseColor.rgb = wall;
}`;
function material() {
  const m = FC.patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .86, metalness: 0, envMapIntensity: .85, emissive: 0xffffff, vertexColors: true }), { tWords: { value: sheet() } }, 'uniform sampler2D tWords;', BACK, 'back1');
  const f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', ''); }; return m;   // the colour in the vertices is the wall's: the code above uses it itself
}

/* ---------- a mesh put together from flat pieces, each vertex knowing what it is part of ---------- */
class Row extends FC.Build {
  constructor() { super(); this.w = []; this.k4 = [0, 0, 0, 0]; }
  as(kind, L = 0, H = 0, sd = 0) { this.k4 = [L, H, sd, K[kind]]; return this; }
  quad(...a) { super.quad(...a); for (let i = 0; i < 4; i++) this.w.push(...this.k4); }
  // a wall from (x0, z0) to (x1, z1), seen from the side (nx, nz); no piece longer than 12 m (the road's bends)
  side(x0, z0, x1, z1, nx, nz, y0, y1, H, kind, sd) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 12)); this.as(kind, L, H, sd); const flip = (x1 - x0) * nz - (z1 - z0) * nx < 0;   // u must run to the right as one looks at it
    if (flip) [x0, z0, x1, z1] = [x1, z1, x0, z0];
    for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, X = t => x0 + (x1 - x0) * t, Z = t => z0 + (z1 - z0) * t; this.quad([X(p), y0, Z(p)], [X(q), y0, Z(q)], [X(q), y1, Z(q)], [X(p), y1, Z(p)], [nx, 0, nz], [L * p, y0, L * q, y0, L * q, y1, L * p, y1]); }
  }
  // flat ground from x0 to x1 and z0 to z1 at the height y; uv in metres from its corner: x along the way, y across it
  ground(x0, x1, z0, z1, y, kind, sd = 0) {
    const L = z1 - z0, W = x1 - x0, n = Math.max(1, Math.ceil(L / 12)); this.as(kind, L, W, sd);
    for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n; this.quad([x0, y, z0 + b], [x1, y, z0 + b], [x1, y, z0 + a], [x0, y, z0 + a], [0, 1, 0], [b, 0, b, W, a, W, a, 0]); }
  }
  // a plain block; long ones are cut along the way
  block(x0, x1, y0, y1, z0, z1, kind = 'plain') { const n = Math.max(1, Math.ceil((z1 - z0) / 12)); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; this.as(kind, b - a, y1 - y0, .3); this.box((x0 + x1) / 2, y0, y1, (a + b) / 2, (x1 - x0) / 2, (b - a) / 2); } }
}
const FRONTS = { rib: 'rib', grid: 'grid', glass: 'glass', flats: 'flats', shops: 'shops', deck: 'deck', hall: 'hall' };
const BOARD = ['#f1efe8', '#2a5a96', '#b23a33', '#2f7a52', '#e4b53a', '#34383d', '#d9d2c2', '#6a4630'];
// one lot of the plan: a mesh whose z 0 lies at the lot's beginning
function build(l) {
  const b = new Row(), s = l.side, X = u => s * u, Z = d => l.d0 - d, sd0 = hsh(l.seed), rect = (u0, u1, d0, d1, y, kind, sd) => b.ground(Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1)), Z(d1), Z(d0), y, kind, sd);
  const block = (u0, u1, y0, y1, d0, d1, kind) => b.block(Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1)), y0, y1, Z(d1), Z(d0), kind);
  l.parts.forEach((p, i) => {
    const sd = (sd0 + i * .137) % 1, end = p.kind === 'flats' ? 'end' : FRONTS[p.kind], cap = p.h; b.tint(l.coat[0]);
    b.side(X(p.u0), Z(p.d0), X(p.u0), Z(p.d1), -s, 0, p.y0, cap, p.h, FRONTS[p.kind], sd); b.side(X(p.u0), Z(p.d0), X(p.u1), Z(p.d0), 0, 1, p.y0, cap, p.h, end, sd); b.side(X(p.u0), Z(p.d1), X(p.u1), Z(p.d1), 0, -1, p.y0, cap, p.h, end, sd);
    // on the roof: a parapet's rim, the lift house or the plant behind its louvres
    b.tint(l.coat[1]); block(p.u0 - .12, p.u0 + .2, p.h - .12, p.h + .16, p.d0 - .1, p.d1 + .1);
    const m = (p.d0 + p.d1) / 2 + (hsh(l.seed + i * 5) - .5) * (p.d1 - p.d0) * .4, c = p.u0 + 6.5, hw = Math.min(p.kind === 'flats' ? 2.6 : 4.4, (p.d1 - p.d0) * .24); if (p.h > 14) { b.tint(p.kind === 'flats' ? l.coat[0] : '#8b9092'); block(c - 2, c + 2, p.h, p.h + 3.1, m - hw, m + hw); b.tint('#5f6467'); block(c - 2.2, c + 2.2, p.h + 3.1, p.h + 3.4, m - hw - .2, m + hw + .2); }
    if (p.kind === 'glass' && hsh(l.seed + 3) < .6) { b.tint(l.coat[1]); for (let d = p.d0 + 3; d < p.d1 - 2; d += 6) block(p.u0 - .5, p.u0, 4.8, p.h, d - .07, d + .07); }   // fins
    if (p.kind === 'rib' && hsh(l.seed + 4) < .5) { b.tint(l.coat[0]); for (let y = 4.8; y < p.h - 1.2; y += 3.9) block(p.u0 - .55, p.u0, y - .25, y + .1, p.d0, p.d1); }
    if (p.kind === 'flats') { b.tint(l.coat[1]); for (const d of [p.d0, p.d1]) block(p.u0 - .25, p.u0 + .3, 0, p.h + (i ? 0 : 1.6), d - .25, d + .25); }
  });
  const f = l.parts[0], front = l.parts.filter(p => l.path > p.d0 && l.path < p.d1).sort((p, q) => p.u0 - q.u0)[0] || f;
  // the way in, with a canopy over it, and the name of the house beside the door or high on its shoulder
  if (l.kind !== 'shops') { b.tint('#d6d5d0'); block(front.u0 - 2.4, front.u0, 3.05, 3.3, l.path - 3, l.path + 3); b.tint('#4b5054'); for (const e of [-1, 1]) block(front.u0 - 2.2, front.u0 - 2.05, 0, 3.05, l.path + e * 2.7 - .07, l.path + e * 2.7 + .07); }
  const face = (u, d, y, w, h, uv, hex) => { b.tint(hex).as('sign'); const z = Z(d), x = X(u); s > 0 ? b.quad([x, y, z - w / 2], [x, y, z + w / 2], [x, y + h, z + w / 2], [x, y + h, z - w / 2], [-1, 0, 0], uv) : b.quad([x, y, z + w / 2], [x, y, z - w / 2], [x, y + h, z - w / 2], [x, y + h, z + w / 2], [1, 0, 0], uv); };
  if (l.name) { const p = l.parts.reduce((a, q) => q.h > a.h ? q : a), hall = l.kind === 'hall' || l.kind === 'deck', w = Math.min(hall ? 7.5 : 9, (p.d1 - p.d0) * .5), h = w / 4; if (hall) face(front.u0 - 2.46, l.path, 3.32, w, h, cell(l.name), l.kind === 'deck' ? '#2a5a96' : '#efece4'); else face(p.u0 - .1, p.d1 - w / 2 - 1, p.h - h - .5, w, h, cell(l.name), l.coat[0]); }
  if (l.kind === 'shops') { const p = l.parts[0], n = Math.max(1, Math.round((p.d1 - p.d0 - .7) / 4.4)), bw = (p.d1 - p.d0 - .7) / n; for (let y = 0; y < 3; y++) for (let i = 0; i < n; i++) { const h1 = hsh(l.seed * 7 + i * 13 + y * 41); if (y && (h1 > .62 || 4.2 + y * 3.6 > p.h - 1)) continue; const w = bw - .5, yy = y ? 4.2 + (y - 1) * 3.6 + 2.8 + .02 : 3.12; face(p.u0 - .14, p.d0 + .35 + bw * (i + .5), yy, w * (y ? .8 : 1), y ? .72 : .92, cell(TRADES[Math.floor(h1 * 997) % TRADES.length]), BOARD[Math.floor(h1 * 7919) % BOARD.length]); } }
  // the ground: an apron before the house, the path, the parking places, hedges, a low wall where the next plot begins
  b.tint('#a9a49a'); rect(f.u0 - 3.4, f.u0 + 5, f.d0 - 1.4, f.d1 + 1.4, .07, 'pave', sd0); b.tint('#b3a799'); rect(BP.EDGE[s], l.yard ? l.yard.u0 : front.u0 - 3.4, l.path - 1.5, l.path + 1.5, .06, 'pave', sd0);
  if (l.yard) { b.tint('#888888'); rect(l.yard.u0, l.yard.u1, l.yard.d0, l.yard.d1, .085, 'bays', sd0); b.tint('#b3a799'); rect(l.yard.u1, front.u0 - 3.3, l.path - 1.5, l.path + 1.5, .08, 'pave', sd0); }
  b.tint('#6d8a4a'); for (const [u, d0, d1] of l.hedge) block(u - .45, u + .45, 0, .95, d0, d1, 'hedge');
  b.tint(hsh(l.seed + 9) < .5 ? '#a3694f' : '#b9b5ac'); block(l.u - 1, Math.min(l.u + 22, 76), 0, 1.5, l.d1 - .35, l.d1 - .1);
  if (l.wood) { b.tint('#5d7a3a').as('wood', 0, 0, sd0); const n = Math.ceil((l.d1 - l.d0) / 11), P = [[66, 0], [74, 7], [86, 12], [104, 15]]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = l.d0 + (l.d1 - l.d0) * i / n, c = l.d0 + (l.d1 - l.d0) * (i + 1) / n, [u0, y0] = P[k], [u1, y1] = P[k + 1], nl = Math.hypot(u1 - u0, y1 - y0), nn = [-s * (y1 - y0) / nl, (u1 - u0) / nl, 0], uv = [a, u0, c, u0, c, u1, a, u1], q = [[X(u0), y0, Z(a)], [X(u0), y0, Z(c)], [X(u1), y1, Z(c)], [X(u1), y1, Z(a)]]; s > 0 ? b.quad(q[0], q[3], q[2], q[1], nn, [a, u0, a, u1, c, u1, c, u0]) : b.quad(...q, nn, uv); } }
  return b;
}
// a bed of a park: the path, benches beside it, clipped bushes, a shelter of timber posts under a slatted roof
function buildPark(l) {
  const b = new Row(), s = l.side, X = u => s * u, Z = d => l.d0 - d, block = (u0, u1, y0, y1, d0, d1, kind) => b.block(Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1)), y0, y1, Z(d1), Z(d0), kind), n = Math.ceil((l.d1 - l.d0) / 4), at = d => BP.pathAt(s, d);
  b.tint('#b08d6a').as('path'); for (let i = 0; i < n; i++) { const d = l.d0 + (l.d1 - l.d0) * i / n, e = l.d0 + (l.d1 - l.d0) * (i + 1) / n, P = (o, q) => [X(at(q) + o), .06, Z(q)], q = [P(-1.3, d), P(-1.3, e), P(1.3, e), P(1.3, d)], uv = [d, 0, e, 0, e, 2.6, d, 2.6]; s > 0 ? b.quad(q[0], q[3], q[2], q[1], [0, 1, 0], [d, 0, d, 2.6, e, 2.6, e, 0]) : b.quad(...q, [0, 1, 0], uv); }
  { const d = (l.d0 + l.d1) / 2; b.tint('#a9a49a'); b.ground(Math.min(X(BP.EDGE[s]), X(at(d))), Math.max(X(BP.EDGE[s]), X(at(d))), Z(d + 1.2), Z(d - 1.2), .055, 'pave', .4); }   // in from the pavement
  for (const [u, d] of l.benches) { b.tint('#8a6242'); block(u - .22, u + .22, .42, .48, d - .85, d + .85); block(u + .2, u + .26, .55, .9, d - .85, d + .85); b.tint('#3f4448'); for (const e of [-.65, .65]) block(u - .2, u + .2, 0, .42, d + e - .04, d + e + .04); }
  b.tint('#6d8a4a'); for (const [u, d, k] of l.bushes) dome(b, X(u), Z(d), 1.5 * k, 1.15 * k);
  if (l.hut) { const [u, d] = l.hut; b.tint('#a39e94'); b.ground(Math.min(X(u - 3), X(u + 3)), Math.max(X(u - 3), X(u + 3)), Z(d + 4), Z(d - 4), .08, 'pave', .2); b.tint('#6f4c33'); for (const a of [-2.4, 2.4]) for (const c of [-3.2, 0, 3.2]) block(u + a - .09, u + a + .09, 0, 2.7, d + c - .09, d + c + .09); for (const a of [-2.4, 2.4]) block(u + a - .08, u + a + .08, 2.7, 2.95, d - 3.7, d + 3.7); b.tint('#8a6242'); for (let c = -3.5; c <= 3.5; c += .7) block(u - 2.9, u + 2.9, 2.95, 3.07, d + c - .06, d + c + .06); block(u - .6, u + .6, .45, .52, d - 2, d + 2); block(u - .5, u + .5, 0, .45, d - 1.8, d - 1.6); block(u - .5, u + .5, 0, .45, d + 1.6, d + 1.8); }
  return b;
}
function dome(b, x, z, r, h) { b.as('hedge', 1, h, 0); const N = 7, R = [[1, 0], [.94, .5], [.6, .88], [0, 1]], P = (k, i) => { const a = i / N * 6.283; return [x + Math.cos(a) * r * R[k][0], h * R[k][1], z + Math.sin(a) * r * R[k][0]]; }; for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) { const a = (i + .5) / N * 6.283, up = [.2, .6, 1][k], l = Math.hypot(1, up), u0 = i / N * 6.283 * r, u1 = (i + 1) / N * 6.283 * r; b.quad(P(k, i + 1), P(k, i), P(k + 1, i), P(k + 1, i + 1), [Math.cos(a) / l, up / l, Math.sin(a) / l], [u1, h * R[k][1], u0, h * R[k][1], u0, h * R[k + 1][1], u1, h * R[k + 1][1]]); } }
const own = (b, span) => { const g = new THREE.Group(); g.userData.own = 1; g.userData.baked = 1; g.userData.span = span; g.userData.back = 1; const m = b.mesh(M, false, true); m.userData.keep = 1; g.add(m); return g; };
const tree = (x, sz, seed, y = 0) => { const t = CITY.tree(x, sz, [0, 1, 3][Math.floor(hsh(seed) * 3)], true, false); t.position.y = y; t.userData.back = 1; return t; };
// somebody who sits there (js/promenade.js gives the figures); y: how high the ground is
export function sitter(x, d, turn, seed, y = 0, far = MOB ? 55 : 110) { const o = new THREE.Object3D(), z = (hsh(seed) - .5) * .8; o.position.set(x, y, 0); o.userData.prop = { k: 'pmSit' + Math.floor(hsh(seed * 3 + 1) * (MOB ? 2 : 4)), items: [[0, 0, z, turn]], c: [0, 1, z], r: 1, far }; return o; }
function lotPiece(l) {
  return { d: l.d0, make: () => ({ g: own(build(l), l.d1 - l.d0), d0: l.d0, extra: l.trees.map(([u, d, sz], i) => [tree(l.side * u, sz, l.seed * 31 + i, u > 67 && l.wood ? (u - 66) * .8 : 0), l.d0 - d]) }) };
}

/* what main.js asks for. real: its buildings (REAL) as they will stand; returns the pieces of the way. park: a hook of js/roads.js for parked cars */
export function init({ mob, real }) {
  MOB = mob; M = material(); LOTS = BP.plan(real.map(r => ({ side: r.side, t: r.t, d0: r.d - r.half, d1: r.d + r.half, near: r.near, far: 2 * Math.abs(r.x) - r.near })));
  GREEN = BP.parks(); return [...LOTS.map(lotPiece), ...GREEN.map(l => ({ d: l.d0, make: () => ({ g: own(buildPark(l), l.d1 - l.d0), d0: l.d0, extra: [...l.trees.map(([u, d, sz], i) => [tree(l.side * u, sz, l.seed * 31 + i), l.d0 - d]), ...l.benches.filter((_, i) => hsh(l.seed + i * 7) < .6).map(([u, d], i) => [sitter(l.side * (u - .02), d, -l.side * Math.PI / 2, l.seed + i), l.d0 - d])] }) }))];
}
// the parks beside this place (d) of the way: { side, x: where its path runs } (js/crowd.js sets people there)
export const greens = d => { const w = CO.wrap(d), o = []; for (const l of GREEN) if (w >= l.d0 && w < l.d1) o.push({ side: l.side, x: l.side * BP.pathAt(l.side, w) }); return o; };
export const cars = () => LOTS.filter(l => l.yard && l.yard.cars.length).map(l => ({ d: (l.d0 + l.d1) / 2, cars: l.yard.cars.map(([k, u, d, turn]) => [k, l.side * u, d, turn]) }));
// may a tree of the street stand here (x, d)? not among the parked cars nor on a path (js/main.js sceneryAt)
export const free = (x, d) => { const w = CO.wrap(d), s = x > 0 ? 1 : -1, u = Math.abs(x); return !LOTS.some(l => l.side === s && w > l.d0 && w < l.d1 && (Math.abs(w - l.path) < 2.4 || l.yard && u > l.yard.u0 - 1 && w > l.yard.d0 - 1 && w < l.yard.d1 + 1)) && !GREEN.some(l => l.side === s && w >= l.d0 && w < l.d1 && Math.abs(u - BP.pathAt(s, w)) < 2.2); };
// the plots' hard ground, for the verge plants (js/main.js floraAt)
export const hard = () => LOTS.flatMap(l => [{ side: l.side, d: l.path, half: 1.5, near: BP.EDGE[l.side], b: [], rot: 1 }, ...(l.yard ? [{ side: l.side, d: (l.yard.d0 + l.yard.d1) / 2, half: (l.yard.d1 - l.yard.d0) / 2, near: l.yard.u0 - 1.4, b: [], rot: 1 }] : [])]).concat(GREEN.flatMap(l => { const o = []; for (let d = l.d0; d < l.d1; d += 8) o.push({ side: l.side, d: d + 4, half: 4, near: BP.pathAt(l.side, d + 4) - 2, b: [], rot: 1 }); return o; }));
export const materialOf = () => M;
