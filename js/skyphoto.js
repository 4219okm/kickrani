/* 킥라니 — the sky as it was photographed (Poly Haven's skies, CC0; tools/sky.py makes the strips in assets/sky). Each strip has its
   sun in the middle, so any of them can be turned until its sun stands where the game's does, and stretched a little up or down
   until it stands as high. Two of them are blended by the hour, a grey one comes over them with the weather, and after dark
   what is left of the last light's picture keeps its clouds, faint and blue.
   The colour goes into the sky's own shader (gfx.js), so the light probe sees the same clouds the player does. */
import * as THREE from 'three';

export const PHOTO_PARS = `uniform sampler2D phA, phB, phO; uniform vec4 phK; uniform vec4 phEl; uniform vec3 phTint, phFog; uniform float phDark;
vec3 phPic( sampler2D t, float u, float el, float his, float ours ){
	float e = el < ours ? el * his / ours : his + ( el - ours ) * ( 90. - his ) / ( 90. - ours );
	return texture2D( t, vec2( u, clamp( ( e + 2. ) / 92., .002, .998 ) ) ).rgb * 6.;
}
vec3 phSky( vec3 d, vec3 s ){
	float u = atan( d.z * s.x - d.x * s.z, d.x * s.x + d.z * s.z ) / 6.2831853 + .5, el = degrees( asin( clamp( d.y, -1., 1. ) ) );
	vec3 c = phPic( phA, u, el, phEl.x, phEl.z );
	if ( phK.y > .003 ) c = mix( c, phPic( phB, u, el, phEl.y, phEl.w ), phK.y );
	if ( phK.z > .003 ) c = mix( c, phPic( phO, u, el, 35., 35. ), phK.z );
	c = mix( c, dot( c, vec3( .3, .5, .2 ) ) * vec3( .055, .075, .15 ), phDark ) * phTint;
	float day = smoothstep( .14, .4, s.y );   // the sun well up. A low one keeps its deep colours
	// clouds and blue held apart from the glare round the sun, as an eye does it; not under grey cloud, not by night
	{ float l = max( dot( c, vec3( .3, .5, .2 ) ), .001 ), w = ( 1. - phDark ) * ( 1. - phK.z ); c = max( mix( vec3( l ), c, 1. + mix( .4, .14, day ) * w ), 0. ) * mix( 1., mix( .85, .92, day ), w ) * pow( clamp( l / 1.3, .04, 1.6 ), mix( .3, .16, day ) * w ); }
	// the deep blue high up is a light one over a town: haze takes the navy out of it by day (cloud, gold and grey are left as they are)
	{ float b = smoothstep( .3, .75, ( c.b - c.r ) / max( c.b, .001 ) ) * day * ( 1. - phDark ) * ( 1. - phK.z ), l = dot( c, vec3( .3, .5, .2 ) ); c = mix( c, vec3( .33, .55, .84 ) * max( l * 2.3, .5 ), b * .75 ); }
	// what is not the sun itself is held down round it, and high up away from it the sky turns blue again: gold stands against blue; the disc shows
	{ float l = max( dot( c, vec3( .3, .5, .2 ) ), .001 ), q = dot( d, s ), w = ( 1. - phDark ) * ( 1. - phK.z ), far = smoothstep( .9985, .9, q );
		c *= 1. - .44 * w * mix( .45, 1., far ) * smoothstep( .35, 1.5, l ); c *= mix( vec3( 1. ), mix( vec3( .9, .975, 1.11 ), vec3( .95, .99, 1.06 ), day ), w * far * smoothstep( .1, .9, el / 60. + .2 ) );
		c += vec3( 1., .86, .62 ) * w * ( smoothstep( .99955, .9998, q ) * 5. + pow( max( q, 0. ), 700. ) * .8 + pow( max( q, 0. ), 60. ) * .12 ); }
	return mix( c, phFog, smoothstep( .11, -.012, d.y ) * phK.w );
}`;
export const PHOTO_USE = 'if ( phK.x > .003 ) c = mix( c, phSky( direction, normalize( vSunDirection ) ), phK.x );';

const SUN = { day: 47.9, gold: 10, dusk: 2.3, after: 2.1, dawn: 4.7, grey: 35 };   // how high each picture's own sun stands
// by the sun's height (deg): [height, picture] from the top of its way down, in the afternoon and in the morning
const PM = [[90, 'day'], [30, 'day'], [17, 'gold'], [10, 'gold'], [5, 'dusk'], [1, 'dusk'], [-4, 'after'], [-90, 'after']];
const AM = [[90, 'day'], [28, 'day'], [15, 'dawn'], [1, 'dawn'], [-5, 'after'], [-90, 'after']];
// which two pictures, and how much of the second
export function pair(el, morning) {
  const K = morning ? AM : PM; let i = 0; while (i < K.length - 2 && el <= K[i + 1][0]) i++;
  const [e0, a] = K[i], [e1, b] = K[i + 1]; if (a === b) return { a, b, k: 0 };
  const t = Math.max(0, Math.min(1, (e0 - el) / (e0 - e1))); return { a, b, k: t * t * (3 - 2 * t) };
}
// the height the picture is hung at: the game's sun, but never stretched so far that its clouds go out of shape
const hang = (n, el) => Math.max(SUN[n] * .55, Math.min(SUN[n] * 1.9 + 1, Math.max(el, 1)));

export function uniforms() {
  const none = new THREE.DataTexture(new Uint8Array([90, 120, 160, 255]), 1, 1); none.needsUpdate = true;
  return { phA: { value: none }, phB: { value: none }, phO: { value: none }, phK: { value: new THREE.Vector4(0, 0, 0, .8) }, phEl: { value: new THREE.Vector4(48, 48, 48, 48) }, phTint: { value: new THREE.Vector3(1, 1, 1) }, phFog: { value: new THREE.Color() }, phDark: { value: 0 } };
}

export function makeSkyPhoto(R, U, width = 4096) {
  const T = {}, used = {}; let clock = 0, k = 0;
  const load = n => T[n] || (T[n] = (() => {
    const o = { t: null }, im = new Image(), src = 'assets/sky/' + n + '.jpg'; im.decoding = 'async'; let tries = 0;
    im.onload = () => {
      let src = im; if (im.width > width) { src = document.createElement('canvas'); src.width = width; src.height = im.height * width / im.width; src.getContext('2d').drawImage(im, 0, 0, src.width, src.height); }
      const t = new THREE.Texture(src); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; o.t = t;
    };
    im.onerror = () => { if (++tries < 3) setTimeout(() => { im.src = src; }, 500 * tries); else o.bad = 1; };
    im.src = src; return o;
  })());
  const get = n => { const o = load(n); used[n] = clock; return o.t; };
  return {
    get on() { return k > .5; },
    get failed() { return Object.values(T).some(o => o.bad); },   // a picture that will not come: the drawn clouds stand in (js/skyfx.js)
    // the pictures the ride starts with, fetched and handed to the GPU while the loading bar runs
    async warm(el, morning) { const p = pair(el, morning); for (const n of [p.a, p.b]) { load(n); for (let i = 0; i < 400 && !T[n].t && !T[n].bad; i++) await new Promise(r => setTimeout(r, 25)); if (T[n].t) R.initTexture(T[n].t); } },
    // el: the sun's height (deg); cl: overcast 0..1; night 0..1; fog: the horizon's colour; tint: brightness; pic: this picture, whatever the hour
    update(el, morning, cl, night, fog, tint, pic) {
      clock++; const p = pic ? { a: pic, b: pic, k: 0 } : pair(el, morning), a = get(p.a), b = p.k > .003 ? get(p.b) : null, o = cl > .05 ? get('grey') : null;
      if (!a) return false;
      U.phA.value = a; if (b) U.phB.value = b; if (o) U.phO.value = o;
      k = 1; U.phK.value.set(1, b ? p.k : 0, o ? THREE.MathUtils.smoothstep(cl, .15, .85) : 0, .82); U.phEl.value.set(SUN[p.a], SUN[p.b], hang(p.a, el), hang(p.b, el));
      U.phDark.value = night; U.phTint.value.setScalar(tint); U.phFog.value.copy(fog);
      // a picture not seen for a while gives its room on the GPU back (it is kept, unpacked, for the next lap)
      if (clock % 300 === 0) for (const n in T) if (T[n].t && clock - used[n] > 1500) { T[n].t.dispose(); used[n] = clock; }
      return true;
    }
  };
}
