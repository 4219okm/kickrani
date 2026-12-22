/* 킥라니 — the real buildings of 판교 along the ride, each kind built the way it is built there: offices behind the same traced glass as the
   square's towers (js/plaza.js), apartment slabs with sliding balcony windows and their block number on the end wall, shop blocks under a
   coat of signs, brick 빌라, schools. Where a building stands, how high and in what outline comes from the map (js/pangyo.js); the fronts are
   ours. A front is one flat wall: windows, frames, the depth they sit in, the shadow that depth and every ledge throws as the sun goes
   round, and the rooms behind are worked out per pixel, so a whole block is two or three draws.
   Signs say only what a place is (a chemist, a maths school); no real or made-up company is named. */
import * as THREE from 'three';
import * as PZ from './plaza.js';
import * as CITY from './city.js';
import * as FC from './facade.js';
import * as LM from './landmark.js';
import { BUILDINGS } from './pangyo.js';
import { GROUND, noiseTex } from './gfx.js';

const { Build, ring } = PZ, hx = c => new THREE.Color(c);
const hsh = i => ((Math.imul(i + 11, 2654435761)) >>> 0) / 4294967296;

/* ---------- signs: one sheet for all of them ---------- */
const WORDS = ['약국', '치과', '수학학원', '영어학원', '분식', '김밥', '부동산', '세탁소', '피아노', '태권도', '편의점', '안경', '문구점', '빵집', '커피', '미용실', '내과', '소아과', '정육점', '꽃집', '국수', '치킨', '미술학원', '필라테스', '한의원', '과일가게', '반찬', '떡볶이', '동물병원', '이비인후과', '독서실', '네일', '서점', '만두', '초밥', '돈가스', '삼겹살', '보습학원', '요가', '자전거', '피자', '칼국수', '정형외과', '코딩학원', '스터디카페', '헬스장', '사진관', '열쇠·도장'];
const SHORT = ['약', '치과', '학원', '커피', '빵', '내과', '헤어', '부동산', '김밥', '안경'], N = WORDS.length;
function sheet() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), F = (n, w = 900) => `${w} ${n}px "Noto Sans KR",sans-serif`;
  const LOOK = [['#f7f7f4', '#1c4fa0'], ['#f7f7f4', '#c22a2a'], ['#17345f', '#ffffff'], ['#1f7a4d', '#ffffff'], ['#f3c332', '#2a2320'], ['#b8262b', '#ffffff'], ['#f4efe6', '#3a2c22'], ['#26292e', '#f6e7c4'], ['#f7f7f4', '#1f7a4d'], ['#e8662a', '#ffffff'], ['#3a2c22', '#f0d9b0'], ['#dfe9f2', '#17345f']];
  g.textAlign = 'center'; g.textBaseline = 'middle';
  WORDS.forEach((t, i) => { const x = i % 4 * 256, y = (i >> 2) * 64, [b, f] = LOOK[(i * 7 + (i >> 2)) % LOOK.length]; g.fillStyle = b; g.fillRect(x, y, 256, 64); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 60, 256, 4);
    if (i % 3) { g.fillStyle = f; g.globalAlpha = .9; g.beginPath(); g.arc(x + 32, y + 31, 15, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = b; g.beginPath(); g.arc(x + 32 + (i % 2) * 4, y + 31, 7, 0, 7); g.fill(); }
    g.fillStyle = f; g.font = F(t.length > 4 ? 34 : 40); g.fillText(t, x + (i % 3 ? 146 : 128), y + 33, 196); });
  for (let i = 0; i < 10; i++) { g.fillStyle = '#fff'; g.font = F(168); g.fillText(i, i * 102 + 51, 858, 96); }   // block numbers: white letters cut out of nothing
  SHORT.forEach((t, i) => { const x = i * 102, [b, f] = LOOK[(i * 5 + 2) % LOOK.length]; g.fillStyle = b; g.fillRect(x, 938, 100, 86); g.fillStyle = f; g.font = F(t.length > 2 ? 30 : 42); g.fillText(t, x + 50, 982, 92); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const cell = (x, y, w, h) => { const e = .002; return [(x / 1024) + e, 1 - (y + h) / 1024 + e, ((x + w) / 1024) - e, 1 - y / 1024 - e]; };
const uvOf = ([a, b, c, d]) => [a, b, c, b, c, d, a, d];

/* ---------- the wall ---------- */
// bay, floor: metres from window to window and storey to storey; base: height of the street storey; deep: how far the glass sits back
// win: [half width, sill, head]; ledge: how far each floor's edge stands out; kind: 0 flats, 1 villa, 2 shops, 3 school
function wall({ a, b, c, fr = '#e8eaea', bay, floor, base, deep = .16, win, ledge = 0, kind, brick = 0 }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .88, metalness: 0, envMapIntensity: .85, emissive: 0xffffff });
  const u = { uA: { value: hx(a) }, uB: { value: hx(b) }, uC: { value: hx(c) }, uFr: { value: hx(fr) }, uS: { value: new THREE.Vector4(bay, floor, base, deep) }, uW: { value: new THREE.Vector4(...win, ledge) }, uK: { value: kind }, uBr: { value: brick } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, PZ.uniforms, u, { tGNoise: GROUND.noise });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aw; varying vec3 vWP, vWN, vW; varying vec2 vMU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvMU = uv; vW = aw; vWP = ( modelMatrix * vec4( position, 1. ) ).xyz; vWN = mat3( modelMatrix ) * normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP, vWN, vW; varying vec2 vMU; uniform vec3 uA, uB, uC, uFr, uHaze, uZen, uSun; uniform vec4 uS, uW; uniform float uK, uBr, uDay, uNight; uniform sampler2D tGNoise;
float hs( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) + .07 ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float aa( float d, float w ) { return clamp( d / w + .5, 0., 1. ); }
float gGlass; vec3 gGlow;`)
      .replace('#include <map_fragment>', `{
	vec2 q = vMU, w = fwidth( q ) + 1e-4; float L = vW.x, H = vW.y, sd = vW.z;
	vec3 Nw = normalize( vWN ), T = normalize( cross( Nw, vec3( 0., 1., 0. ) ) ), V = normalize( vWP - cameraPosition ), s = vec3( dot( uSun, T ), uSun.y, dot( uSun, Nw ) );
	float street = step( q.y, uS.z ), isFlat = step( uK, .5 ), isVilla = step( .5, uK ) * step( uK, 1.5 ), isShop = step( 1.5, uK ) * step( uK, 2.5 );
	// the street storey has its own rhythm: shop windows, a way in, the open parking under a 빌라
	float bay = mix( uS.x, mix( uS.x * 2., 4.5, isShop ), street ), fl = mix( uS.y, uS.z, street );
	float n = max( floor( ( L - .8 ) / bay ), 1. ), nf = max( floor( ( H - .9 - uS.z ) / uS.y ), 0. ), mg = ( L - n * bay ) * .5;
	float u = ( q.x - mg ) / bay, v = ( q.y - uS.z * ( 1. - street ) ) / fl; vec2 id = vec2( floor( u ), floor( v ) - street * 7. ), p = vec2( ( fract( u ) - .5 ) * bay, fract( v ) * fl );
	float into = step( 0., u ) * step( u, n ) * max( street, step( 0., v ) * step( v, nf ) );
	float gable = isFlat * step( L, 16.5 ) * ( 1. - street ), pick = hs( vec2( id.x + 3., floor( sd * 97. ) ) );
	vec3 W = uW.xyz;   // half width, sill, head of this window
	W.x *= mix( 1., mix( 1., .62, step( .6, pick ) ), isFlat ); W.xy = mix( W.xy, vec2( .42, 1.15 ), gable ); into *= 1. - gable * step( .5, abs( id.x - floor( n * .5 ) ) );
	float door = street * ( 1. - isShop ) * step( .55, hs( vec2( id.x, sd * 31. ) ) );
	W = mix( W, mix( vec3( bay * .5 - .45, .12, uS.z - .75 ), mix( vec3( 1.5, .02, 2.6 ), vec3( bay * .5 - .3, .02, 2.5 ), isVilla ), 1. - isShop ), street ); into *= mix( 1., max( max( isShop, isVilla ), door ), street );
	float R = mix( uS.w, .35, street ), px = abs( p.x );
	float hole = aa( W.x - px, w.x ) * aa( p.y - W.y, w.y ) * aa( W.z - p.y, w.y ) * into;
	// how deep the window sits, as the eye sees it: the reveal hides one side of the glass and shows its own on the other
	vec3 e = vec3( dot( V, T ), V.y, max( - dot( V, Nw ), .08 ) ); vec2 g = p + R * e.xy / e.z; float gin = aa( W.x - abs( g.x ), w.x ) * aa( g.y - W.y, w.y ) * aa( W.z - g.y, w.y );
	float lit = 1., wl = 1.;
	if ( s.z > .02 ) { vec2 o = g + R * s.xy / s.z; lit = aa( W.x - abs( o.x ), w.x + .03 ) * aa( W.z - o.y, w.y + .03 ); float fall = ( fl - p.y ) * s.z / max( s.y, .05 ); wl = mix( 1., smoothstep( uW.w * .9, uW.w * 1.1 + .01, fall ), step( .01, uW.w ) ); }
	// the wall itself
	vec3 nA = texture2D( tGNoise, vec2( q.x / 6.5 + sd * 7., q.y / 90. ) ).rgb, nB = texture2D( tGNoise, q / 41. + sd ).rgb;
	vec3 wall = uA; float bid = floor( u + .5 );
	float band = isFlat * ( 1. - gable ) * step( mod( bid + floor( sd * 9. ), 3. ), .5 ) * aa( .55 - abs( u - bid ) * bay, w.x );
	wall = mix( wall, uC, band ); wall = mix( wall, uC, isFlat * step( nf - 2., floor( v ) ) * ( 1. - street ) * .85 );
	wall = mix( wall, uB, isFlat * gable * aa( abs( q.x - L * .5 ) - L * .5 + 1.1, w.x ) );
	if ( uBr > .5 && w.x < .2 ) { vec2 bq = q / vec2( .2, .068 ); bq.x += .5 * mod( floor( bq.y ), 2. ); vec2 bf = fract( bq ), bw = fwidth( bq ); float mort = 1. - aa( min( bf.x, 1. - bf.x ) - .035, bw.x ) * aa( min( bf.y, 1. - bf.y ) - .1, bw.y ); wall *= .8 + .4 * hs( floor( bq ) ); wall = mix( wall, vec3( .52, .5, .47 ), mort * ( 1. - smoothstep( .25, .8, bw.y ) ) * .7 ); }
	else if ( uBr < .5 ) { float jt = max( aa( .02 - p.y, w.y ), aa( .012 - abs( p.x + bay * .5 - .02 ), w.x ) * isFlat ); wall *= 1. - jt * .22; }
	{ vec3 st = uB * ( .9 + .2 * hs( floor( q / vec2( 1.2, .6 ) ) ) ); vec2 sj = min( fract( q / vec2( 1.2, .6 ) ), 1. - fract( q / vec2( 1.2, .6 ) ) ) * vec2( 1.2, .6 ); st *= 1. - .3 * ( 1. - aa( min( sj.x - .008, sj.y - .008 ), max( w.x, w.y ) ) ); wall = mix( wall, st, street ); }
	float dirt = smoothstep( .42, .9, nA.g ) * .5 + smoothstep( .45, .85, nB.r ) * .35 + smoothstep( 1.4, 0., q.y ) * .35; wall *= mix( vec3( 1. ), vec3( .66, .63, .58 ), dirt * .75 );
	float lip = step( .01, uW.w ) * aa( .14 - ( fl - p.y ), w.y ) * ( 1. - street ); wall = mix( wall, uA * 1.08, lip ); wl = max( wl, lip );
	wall *= mix( 1., mix( .42, 1., wl ), step( .02, s.z ) );
	// jambs and sill, then what stands in the plane of the glass: frame, rail, sashes
	vec3 rev = mix( uA, uB, street ) * ( .55 + .35 * step( g.y, W.y ) );
	float fw = .055, fm = 1. - aa( W.x - fw - abs( g.x ), w.x ) * aa( g.y - W.y - fw, w.y ) * aa( W.z - fw - g.y, w.y );
	float sash = W.x > 1.2 ? min( abs( g.x ), abs( abs( g.x ) - W.x * .5 ) ) : abs( g.x ); fm = max( fm, aa( .028 - sash, w.x ) );
	float rail = ( 1. - street ) * isFlat * ( 1. - gable ); fm = max( fm, rail * aa( .035 - abs( g.y - W.y - .95 ), w.y ) ); if ( street > .5 ) fm = max( fm, aa( .05 - abs( g.y - 2.15 ), w.y ) * isShop );
	vec3 fr = uFr * mix( .5, 1., lit ); float open = street * isVilla;
	vec3 inside = mix( rev, fr, gin * ( 1. - open ) ); gGlass = hole * gin * ( 1. - fm ) * ( 1. - open ); gGlass = max( gGlass, hole * gin * open );
	diffuseColor.rgb = mix( mix( wall, inside, hole ), vec3( .02 ), gGlass );
	// behind the glass: a room each, curtains, a lamp in the evening; the sky and the roofs across the street lying on it
	gGlow = vec3( 0. );
	if ( gGlass > .01 ) {
		vec2 cid = id + floor( sd * 53. ); float r1 = hs( cid ), r2 = hs( cid + 17.3 ), r3 = hs( cid + 5.1 );
		vec3 sz = vec3( bay, fl, mix( 4.2, 7., street ) ), rd = e; vec2 rp = vec2( g.x + bay * .5, g.y );
		vec2 tt = vec2( ( rd.x > 0. ? sz.x - rp.x : - rp.x ) / ( abs( rd.x ) < 1e-3 ? 1e-3 : rd.x ), ( rd.y > 0. ? sz.y - rp.y : - rp.y ) / ( abs( rd.y ) < 1e-3 ? 1e-3 : rd.y ) );
		float t = min( min( abs( tt.x ), abs( tt.y ) ), sz.z / rd.z ); vec3 h = vec3( rp, 0. ) + rd * t;
		vec3 c = mix( vec3( .55, .5, .44 ), vec3( .5, .54, .56 ), r2 ); if ( t == abs( tt.y ) ) c = rd.y > 0. ? vec3( .75 ) : vec3( .34, .25, .17 );
		float on = step( mix( .42, .12, isShop * street ), r3 ), shop = isShop * street;
		if ( shop > .5 && h.y < 2.3 ) { vec2 gq = floor( vec2( h.x + h.z * .7, h.y ) * vec2( 5., 2.4 ) ); float gv = hs( gq + cid ); c *= mix( vec3( .55, .48, .4 ), mix( vec3( .9, .84, .7 ), vec3( .35, .3, .28 ), gv ) * ( .5 + .7 * hs( gq + 9. ) ), .8 ); }   // goods on the shelves
		float art = mix( .05 + shop * .5, .95, uNight ) * on, dayIn = uDay * ( .42 * exp( - h.z * .5 ) + .03 );
		c = c * ( dayIn * vec3( .92, .97, 1.05 ) + art * mix( vec3( 1., .8, .54 ), vec3( 1., .94, .84 ), step( .6, r2 ) ) * ( .5 + .5 * exp( - h.z * .2 ) ) );
		float cur = ( 1. - street ) * ( r1 < .35 ? 0. : smoothstep( W.x * ( 1. - ( r1 - .3 ) * 1.1 ) - .02, W.x * ( 1. - ( r1 - .3 ) * 1.1 ) + .02, abs( g.x ) ) );
		c = mix( c, mix( vec3( .78, .74, .66 ), vec3( .6, .64, .66 ), r2 ) * ( uDay * .42 * mix( .6, 1., lit ) + on * uNight * .5 ) * ( .8 + .2 * sin( g.x * 34. ) ), cur );
		vec2 tilt = ( vec2( hs( cid + step( 0., g.x ) ), hs( cid + 9.7 + step( 0., g.x ) ) ) - .5 ) * .03; vec3 rf = reflect( V, normalize( Nw + T * tilt.x + vec3( 0., tilt.y, 0. ) ) );
		float az = atan( rf.x, rf.z ) * 7. + sd * 20., sky = .10 + .16 * hs( vec2( floor( az ), 3. ) ) + .06 * nB.r; vec3 rc = mix( uHaze, uZen, smoothstep( .0, .7, rf.y ) ); rc = mix( uHaze * vec3( .30, .33, .36 ), rc, smoothstep( sky - .015, sky + .015, rf.y ) );
		float F = .10 + .9 * pow( 1. - max( - dot( V, Nw ), 0. ), 4. ); F = mix( F, F * .6, shop );
		vec3 o = c * ( 1. - F ) + rc * F + rail * step( g.y, W.y + .95 ) * vec3( .06, .09, .1 ) * uDay;
		float cave = open; vec3 park = mix( vec3( .05 ), vec3( .16, .155, .15 ), exp( - h.z * .35 ) * uDay ) + vec3( .5, .46, .38 ) * uNight * .25 * step( .4, r3 );
		gGlow = mix( o, park, cave ) * gGlass;
	}
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, .5, gGlass );')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = gGlow;');
  };
  m.customProgramCacheKey = () => 'streetwall1'; return m;
}

let S = null, WEAR = null, HOME = null;
export function init(mob) {
  if (!GROUND.noise.value) GROUND.noise.value = noiseTex();
  const metal = (c, r = .5, m = .3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const villa = o => wall({ bay: 3.3, floor: 3, base: 2.9, deep: .2, win: [.95, .85, 2.35], kind: 1, brick: 1, ...o }), shop = o => wall({ bay: 3, floor: 3.7, base: 4.3, deep: .14, win: [1.32, .95, 2.95], ledge: .12, kind: 2, ...o });
  const tex = sheet(), signs = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .2, alphaTest: .5, roughness: .5 }); CITY.night.signs.push(signs); LM.signs.mat = signs;
  const num = new THREE.MeshStandardMaterial({ map: tex, color: 0xf0eee8, alphaTest: .5, roughness: .8 }), numD = new THREE.MeshStandardMaterial({ map: tex, color: 0x4d443c, alphaTest: .5, roughness: .8 });   // light on the dark end walls, dark on white
  S = { mob, signs, num, numD, trim: { h: metal(0x6d6a66, .8, 0), o: metal(0xdadcdb, .6, .1), s: metal(0xd8d2c4, .8, 0) },
    h: [villa({ a: '#a05a43', b: '#8d8a84', c: '#5a3a2e', fr: '#3a3c40' }), villa({ a: '#e9e6df', b: '#77746f', c: '#444444', fr: '#33363a', brick: 0 }), villa({ a: '#8c8781', b: '#6f6c68', c: '#444444', fr: '#2c2e31' }), villa({ a: '#c9a184', b: '#928c84', c: '#5a3a2e', fr: '#e6e6e2' })],
    o: [shop({ a: '#dcd6ca', b: '#8f8a82', c: '#555555' }), shop({ a: '#b9bdc0', b: '#76797c', c: '#555555', fr: '#3a3f45' }), shop({ a: '#b4745a', b: '#8b857d', c: '#555555', fr: '#3b3d40', brick: 1 }), shop({ a: '#efeee9', b: '#9a958c', c: '#555555' })],
    s: [wall({ a: '#e6d9c0', b: '#a8644c', c: '#a8644c', bay: 3.2, floor: 3.6, base: 3.8, deep: .18, win: [1.4, .9, 2.8], ledge: .3, kind: 3 }), wall({ a: '#d9dedd', b: '#7f8a94', c: '#5f7488', bay: 3.2, floor: 3.6, base: 3.8, deep: .18, win: [1.4, .9, 2.8], ledge: .3, kind: 3 })] };
  // what each block of the map wears (js/facade.js): no two offices alike side by side, every apartment tower its own paint and number
  const all = BUILDINGS.map((b, i) => ({ i, t: b[4], h: b[3], d: b[0], x: b[1], side: b[1] > 0 ? 1 : -1 }));
  WEAR = FC.dress(all.filter(r => r.t === 'o' && r.h > 17)); HOME = FC.plan(all.filter(r => r.t === 'a'));
}

const signQuad = (b, at, y0, y1, t0, t1, out, n, uv) => { const [ax, az] = at(t0, out), [bx, bz] = at(t1, out); b.quad([bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz], n, [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]]); };   // seen from outside, a wall runs from b on the left to a

// boards for the shops at the towers' feet (js/landmark.js)
LM.signs.quads = (b, at, i, y, h, t, w, n) => signQuad(b, at, y, y + h, t - w / 2, t + w / 2, .46, n, cell(...(k => [k % 4 * 256, (k >> 2) * 64, 256, 64])(i % N)));
// an apartment tower (js/facade.js) with its number high on the end wall that faces the way the rider comes
function home(r, f, front, cr, sr) {
  const { v, no } = HOME.get(r.i) || { v: Math.floor(hsh(r.i * 13 + 1) * 6), no: String(1101 + r.i % 28) }, { g, ends } = FC.flats(f, r.h, r.i, v, front), k = q => (-q.nx * sr + q.nz * cr) + (q.short ? .5 : 0) - Math.max(0, q.L - 20) * .02 + q.H * .004, e = ends.filter(q => -q.nx * sr + q.nz * cr > .5).sort((a, b) => k(b) - k(a))[0];
  if (e && r.h > 20) {
    const nm = new Build(), { a, b, L, H } = e, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, at = (t, o) => [a[0] + ux * t + e.nx * o, a[1] + uz * t + e.nz * o], n = no.length, w = Math.min(1.9, (L - 1.6) / n / 1.05), h = w * 1.55, y = H - 7.6 - h;
    for (let c = 0; c < n; c++) signQuad(nm, at, y, y + h, L / 2 + (n / 2 - 1 - c) * w, L / 2 + (n / 2 - c) * w, .07, [e.nx, 0, e.nz], cell(+no[c] * 102 + 2, 768, 98, 162)); g.add(nm.mesh(e.short ? S.num : S.numD, false, false));
  } return g;
}
// (a block that is not on the map's list, such as the stream's far skyline, gets its front by its number)
// r: { t: kind, h, i: number on the map, side, near: metres from the road's middle, b: [.., outline or width, depth] }; front: it stands on the street
export function make(r, front) {
  const f = r.b.length === 7 ? [-r.b[5] / 2, -r.b[6] / 2, r.b[5] / 2, -r.b[6] / 2, r.b[5] / 2, r.b[6] / 2, -r.b[5] / 2, r.b[6] / 2] : r.b[5], k = hsh(r.i), j = Math.floor(k * 997);
  const cr = Math.cos(r.rot || 0), sr = Math.sin(r.rot || 0), road = [-r.side * cr, -r.side * sr];   // the way to the street, as the block sees it
  if (r.t === 'o' && r.h > 17) return FC.office(f, r.h, r.i, WEAR.get(r.i) || FC.FAMILIES[Math.floor(hsh(r.i * 7 + 3) * FC.FAMILIES.length)], { rich: front, road, out: Math.max(.6, Math.min(2.6, r.near - (r.side > 0 ? 11.2 : 20.6))) });
  if (r.t === 'a') return home(r, f, front, cr, sr);
  const type = r.t === 'r' ? 'o' : S[r.t] ? r.t : 'o', set = S[type], style = j % set.length, o = ring(f), g = new THREE.Group(); g.userData.own = 1; g.userData.baked = 1;
  const wl = new Build(), tr = new Build(), sg = new Build(), aw = [], H = r.h;
  for (let i = 0; i < o.length; i++) {
    const [ax, az] = o[i], [bx, bz] = o[(i + 1) % o.length], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, n3 = [nx, 0, nz], at = (t, out) => [ax + ux * t + nx * out, az + uz * t + nz * out];
    const sd = hsh(r.i * 31 + i), ns = Math.max(1, Math.ceil(L / 12)); for (let c = 0; c < ns; c++) { const t0 = L * c / ns, t1 = L * (c + 1) / ns, [px, pz] = at(t0, 0), [qx, qz] = at(t1, 0); wl.quad([qx, 0, qz], [px, 0, pz], [px, H, pz], [qx, H, qz], n3, [t1, 0, t0, 0, t0, H, t1, H]); for (let k = 0; k < 4; k++) aw.push(L, H, sd); }   // in lengths the road's bend can follow
    const box = (t, w, y0, y1, out, d) => { const [x, z] = at(t, out); tr.bar(x, y0, y1, z, w / 2, d / 2, ux, uz); };
    box(L / 2, L + .3, H - .2, H + .95, .1, .3);   // parapet
    const wx = nx * cr + nz * sr, wz = -nx * sr + nz * cr, road = wx * -r.side, back = wz;   // how far the wall faces the road, and the rider coming up
    if (type === 'o' && L > 5 && (road > .4 || back > .5)) {
      const n = Math.max(1, Math.floor((L - .8) / 4.5)), mg = (L - n * 4.5) / 2, nf = Math.max(0, Math.floor((H - .9 - 4.3) / 3.7));
      for (let c = 0; c < n; c++) for (let y = 0; y <= Math.min(nf, 4); y++) { const q = hsh(r.i * 97 + i * 13 + c * 7 + y * 41); if (y ? q > .5 - y * .06 : q > .94) continue; const y0 = y ? 4.3 + y * 3.7 - .78 + .06 : 3.42, hh = y ? .78 : .95, ww = y ? 2.3 + q * 2.6 : 3.9, u = cell(...(w => [w % 4 * 256, (w >> 2) * 64, 256, 64])(Math.floor(q * 9973) % N)), t = mg + (c + .5) * 4.5; box(t, ww + .1, y0 - .04, y0 + hh + .04, .09, .18); signQuad(sg, at, y0, y0 + hh, t - ww / 2, t + ww / 2, .2, n3, u); }
      if (road > .6 && nf > 0) for (let y = 0; y < Math.min(nf * 2 + 1, 6); y++) { const q = Math.floor(hsh(r.i * 7 + y * 3 + i) * 10), u = cell(q * 102 + 1, 939, 98, 84), y0 = 4.5 + y * 1.25, t = r.side > 0 ? .5 : L - .5, [x, z] = at(t, .75); tr.box(x, y0, y0 + 1.15, z, .1, .55, ux, uz, true);   // signs standing out from the corner, one over the other
        for (const e of [-1, 1]) { const p = (s, h) => [x + ux * e * .12 + nx * s * .52, h, z + uz * e * .12 + nz * s * .52], m = [ux * e, 0, uz * e], a = e > 0 ? 1 : -1; sg.quad(p(a, y0 + .04), p(-a, y0 + .04), p(-a, y0 + 1.11), p(a, y0 + 1.11), m, uvOf(u)); } }
      if (L > 8 && road > .6) box(L / 2, L - .6, 3.2, 3.36, .5, 1);   // the canopy over the pavement
    }
  }
  // the roof: lift houses; on tall flats the frame that crowns them
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  PZ.flat(o, H, tr); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = x1 - x0, sz = z1 - z0;
  if (H > 8) tr.box(cx + sx * (k - .5) * .3, H, H + 2.8, cz, Math.min(2.4, sx * .2), Math.min(3, sz * .2));
  const W = wl.mesh(set[style], true, true); W.geometry.setAttribute('aw', new THREE.Float32BufferAttribute(aw, 3)); g.add(W, tr.mesh(S.trim[type], false, true));
  if (sg.p.length) g.add(sg.mesh(S.signs));
  return g;
}
export const materials = () => S ? [...S.h, ...S.o, ...S.s, S.trim.h, S.trim.o, S.trim.s, S.signs, S.num, ...FC.materials()] : [];
