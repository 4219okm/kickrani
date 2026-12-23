/* 킥라니 — the sky over Pangyo. Each mission fixes one sky: a date, an hour and the weather (a preset below). The sun and
   the moon stand where they really are at Pangyo at that moment, and the corridor's heading turns them into the game's frame.
   Pure: no three.js, tested in Node. The look (colours of light and haze) follows the sun's height; a preset may tint it.
   Game frame: the road runs toward -z, +x is to the right, +y up. Azimuths are degrees from north, clockwise. */
import { MAP, LEN } from './pangyo.js';
import { MAP as TMAP, LEN as TLEN } from './tancheon.js';

export const PANGYO = { lat: 37.394, lon: 127.111 };   // 판교역
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const sin = a => Math.sin(a * RAD), cos = a => Math.cos(a * RAD);
const norm = a => ((a % 360) + 360) % 360;

// Julian day number from a JS time (ms since 1970 UTC)
const jd = ms => ms / 86400000 + 2440587.5;
// local sidereal time (deg) at a longitude
const lst = (J, lon) => norm(280.46061837 + 360.98564736629 * (J - 2451545) + lon);
// right ascension / declination (deg) to elevation and azimuth (deg) as seen from lat, lon
function horizon(ra, dec, J, lat, lon) {
  const H = lst(J, lon) - ra;
  const el = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H)) * DEG;
  const az = norm(Math.atan2(-cos(dec) * sin(H), sin(dec) * cos(lat) - cos(dec) * cos(H) * sin(lat)) * DEG);
  return { el, az };
}
// what the air does to a body low over the horizon: it is seen a little higher than it is (Bennett's formula, deg)
const refract = el => el < -1.5 ? 0 : 1.02 / Math.tan((el + 10.3 / (el + 5.11)) * RAD) / 60;
const ecl2eq = (lon, lat, eps) => ({
  ra: norm(Math.atan2(sin(lon) * cos(eps) - Math.tan(lat * RAD) * sin(eps), cos(lon)) * DEG),
  dec: Math.asin(sin(lat) * cos(eps) + cos(lat) * sin(eps) * sin(lon)) * DEG
});

// The sun (NOAA's low-precision formulas, good to about 0.01 deg in these years). el includes refraction.
export function sunPos(ms, lat = PANGYO.lat, lon = PANGYO.lon) {
  const J = jd(ms), T = (J - 2451545) / 36525;
  const L0 = norm(280.46646 + T * (36000.76983 + T * .0003032)), M = 357.52911 + T * (35999.05029 - .0001537 * T);
  const C = sin(M) * (1.914602 - T * (.004817 + .000014 * T)) + sin(2 * M) * (.019993 - .000101 * T) + sin(3 * M) * .000289;
  const om = 125.04 - 1934.136 * T, lam = L0 + C - .00569 - .00478 * sin(om);
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (.00059 - T * .001813))) / 60) / 60 + .00256 * cos(om);
  const { ra, dec } = ecl2eq(lam, 0, eps), h = horizon(ra, dec, J, lat, lon);
  return { el: h.el + refract(h.el), az: h.az, lam };
}
// The moon (the main terms only, good to about a degree: enough to place a disc in the sky), with its phase:
// lit = the lit share of its face, waxing = growing toward full
export function moonPos(ms, lat = PANGYO.lat, lon = PANGYO.lon) {
  const J = jd(ms), d = J - 2451545;
  const L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.22935 * d, D = 297.850 + 12.190749 * d, Ms = 357.529 + .98560028 * d;
  const lon_ = L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + .658 * sin(2 * D) + .214 * sin(2 * M) - .186 * sin(Ms) - .114 * sin(2 * F);
  const lat_ = 5.128 * sin(F) + .281 * sin(M + F) + .278 * sin(M - F) + .173 * sin(2 * D - F);
  const { ra, dec } = ecl2eq(lon_, lat_, 23.4397 - 3.6e-7 * d), h = horizon(ra, dec, J, lat, lon);
  const el = h.el - .95 * cos(h.el);   // seen from the ground, not the earth's centre: the moon is close enough to sit a degree lower
  const s = sunPos(ms, lat, lon), el2 = norm(lon_ - s.lam), cpsi = cos(lat_) * cos(el2);
  return { el: el + refract(el), az: h.az, lit: (1 - cpsi) / 2, waxing: el2 < 180 };
}

// direction (unit vector, game frame) of something at azimuth az, elevation el, seen from a road that runs toward heading
export function toGame(az, el, heading) {
  const b = (az - heading) * RAD, e = el * RAD;
  return [Math.cos(e) * Math.sin(b), Math.sin(e), -Math.cos(e) * Math.cos(b)];
}
// Which way the course runs (deg from north) at distance d, from the real route (the minimap's points, every 20 m).
// Ruling: the mean direction over 400 m either side, nearer counting more. The corridor is straightened, so the sky has to turn
// when the real road turns; taken corner by corner, the sun would swing half round the sky in seconds (the route doubles back
// on itself at the end of the cafe street, just where 1-1 starts). Over 800 m only the big turns move it, and slowly.
// loop: the 판교 course closes on itself; the 탄천 trail has two ends, so its first and last steps hold at the ends.
function headTable(map, len, loop) {
  const p = map.p, n = p.length, out = new Float32Array(n), at = i => loop ? p[((i % n) + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  const seg = i => { const a = at(i), b = at(i + 1); return [b[0] - a[0], a[1] - b[1]]; };   // east, north (the map's y runs south)
  for (let i = 0; i < n; i++) { let e = 0, nn = 0; for (let k = -20; k < 20; k++) { const [x, y] = seg(i + k), l = Math.hypot(x, y) || 1, w = 20.5 - Math.abs(k + .5); if (x || y) { e += x / l * w; nn += y / l * w; } } out[i] = norm(Math.atan2(e, nn) * DEG); }
  return { out, len, step: len / n, loop };
}
const HEADS = { pangyo: headTable(MAP, LEN, true), tancheon: headTable(TMAP, TLEN, false) };
export function headingAt(d, course = 'pangyo') {
  const H = HEADS[course] || HEADS.pangyo, n = H.out.length;
  let f = (H.loop ? (((d % H.len) + H.len) % H.len) : Math.max(0, Math.min(H.len, d))) / H.step, i = Math.floor(f), t = f - i;
  if (!H.loop && i >= n - 1) { i = n - 1; t = 0; }
  const a = H.out[i % n], b = H.out[(i + 1) % n], dd = ((b - a + 540) % 360) - 180;
  return norm(a + dd * t);
}

/* ---------------- the presets ---------------- */
// at: local time in Pangyo (KST, UTC+9). weather: the game's weather word (rain particles, the HUD). overcast: 0..1 how grey the
// whole sky goes (the renderer's cloud blend). rain: 0..1 how hard it rains. low, high: cover of the two cloud layers (0..1).
// fog: [near, far] of the haze in m. turb, ray: the sky model's turbidity and Rayleigh scale. tint: [fog hex, share],
// sunTint: [sun hex, share]. wet: how wet the road is. stars: how many stars the city's glow leaves (1 = all). pic: the photo to hang (js/skyphoto.js) where the sun's height alone would give two of them the same one. Colours were judged by eye against photos of Pangyo's skies.
export const PRESETS = {
  'oct-clear': { at: '2026-10-15T10:40', weather: 'clear', overcast: .04, rain: 0, low: .3, high: .28, fog: [140, 900], turb: 1.1, ray: 3.1,
    name: { ko: '맑은 10월 낮', en: 'Clear October day' } },
  'late-summer-evening': { at: '2026-08-28T18:35', weather: 'clear', overcast: .12, rain: 0, low: .5, high: .35, fog: [110, 700], turb: 2.4, ray: 2.6, wet: .55, pic: 'dawn',
    tint: ['#d8b9a0', .35], name: { ko: '비 갠 늦여름 저녁', en: 'Late-summer evening after rain' } },
  'winter-sunset': { at: '2026-12-22T17:08', weather: 'clear', overcast: .06, rain: 0, low: .12, high: .5, fog: [120, 800], turb: 1.8, ray: 2.4,
    tint: ['#e3a888', .25], name: { ko: '동지 노을', en: 'Winter-solstice sunset' } },
  'equinox-gold': { at: '2026-09-23T17:45', weather: 'clear', overcast: .06, rain: 0, low: .25, high: .3, fog: [120, 760], turb: 2, ray: 2.7,
    tint: ['#e6c49a', .3], sunTint: ['#ffc27a', .3], name: { ko: '추분 황금빛', en: 'Equinox golden hour' } },
  'cherry-morning': { at: '2027-04-06T07:50', weather: 'clear', overcast: .18, rain: 0, low: .2, high: .4, fog: [90, 620], turb: 3.2, ray: 2.4,
    tint: ['#e4d6d4', .4], name: { ko: '벚꽃 아침', en: 'Cherry-blossom morning' } },
  'morning-fog': { at: '2026-11-05T07:35', weather: 'cloudy', overcast: .78, rain: 0, low: 0, high: .1, fog: [12, 190], turb: 6, ray: 1.6, wet: .2,
    tint: ['#cbd5dd', .94], sunTint: ['#fff4ea', .7], name: { ko: '아침 안개', en: 'Morning fog' } },
  'monsoon-drizzle': { at: '2027-07-08T14:10', weather: 'rain', overcast: 1, rain: .45, low: 1, high: 0, fog: [40, 330], turb: 10, ray: 1.4, wet: 1,
    name: { ko: '장마 이슬비', en: 'Monsoon drizzle' } },
  'city-night': { at: '2026-12-26T22:10', weather: 'clear', overcast: .1, rain: 0, low: .18, high: .1, fog: [100, 650], turb: 1.6, ray: 3, stars: .18,
    name: { ko: '도시 밤', en: 'City night' } }
};
export const SKY_IDS = Object.keys(PRESETS);
export const presetTime = p => Date.parse(p.at + ':00+09:00');

// the light by the sun's height (from the classic ride's day: noon, afternoon, a low sun, the sun on the horizon, twilight, night)
// el, sunCol, sunI, hemiI, fog, envI, expo
const LOOK = [
  [-20, 0x9fb6ff, .5, .04, 0x121a2c, 1, 1.35],
  [-6, 0x7a6aa0, .25, .2, 0x3b3a5c, 1.3, 1.5],
  [2, 0xff8a4c, 1.6, .36, 0xd79a78, 1.3, 1.45],
  [8, 0xffb878, 2.2, .42, 0xd6bca4, 1.28, 1.32],
  [16, 0xffdcb0, 2.6, .45, 0xc4cfdc, 1.25, 1.25],
  [38, 0xfff3e0, 3.3, .26, 0xb4cbe4, 1, .95],
  [55, 0xffffff, 3.5, .24, 0xb6cce6, 1, .88]
];
const lerp = (a, b, t) => a + (b - a) * t;
const mixHex = (a, b, t) => {
  const c = s => [(a >> s) & 255, (b >> s) & 255];
  return [16, 8, 0].reduce((o, s) => { const [x, y] = c(s); return o | (Math.round(lerp(x, y, t)) << s); }, 0);
};
const hex = s => parseInt(s.slice(1), 16);
function lookAt(el) {
  let i = 0; while (i < LOOK.length - 2 && LOOK[i + 1][0] <= el) i++;
  const a = LOOK[i], b = LOOK[i + 1], u = Math.max(0, Math.min(1, (el - a[0]) / (b[0] - a[0]))), f = u * u * (3 - 2 * u);
  return { sunCol: mixHex(a[1], b[1], f), sunI: lerp(a[2], b[2], f), hemiI: lerp(a[3], b[3], f), fog: mixHex(a[4], b[4], f), envI: lerp(a[5], b[5], f), expo: lerp(a[6], b[6], f) };
}
const clock = ms => { const k = new Date(ms + 9 * 3600000), h = k.getUTCHours(), m = k.getUTCMinutes(); return `${h < 12 ? '오전' : '오후'} ${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`; };

// The sky for a preset, seen from a road that runs toward heading: a dayState for the renderer (js/main.js) plus
// dir (to the sun), moon {dir, el, lit, waxing}, clock (the HUD's time) and the preset itself
export function skyState(p, heading) {
  const ms = presetTime(p), s = sunPos(ms), m = moonPos(ms), L = lookAt(s.el);
  if (p.tint) L.fog = mixHex(L.fog, hex(p.tint[0]), p.tint[1]);
  if (p.sunTint) L.sunCol = mixHex(L.sunCol, hex(p.sunTint[0]), p.sunTint[1]);
  const k = new Date(ms + 9 * 3600000), t = (k.getUTCHours() * 60 + k.getUTCMinutes()) / 1440;
  return { t, el: s.el, az: s.az, ...L, dir: toGame(s.az, s.el, heading), moon: { dir: toGame(m.az, m.el, heading), el: m.el, lit: m.lit, waxing: m.waxing }, clock: clock(ms), sky: p };
}

/* ---------------- the hills on the horizon ---------------- */
// Pangyo lies in a bowl of low hills. Ruling: no elevation download (SRTM tiles need an account and a converter); the profile is
// built from the public heights of the peaks and their rough place on the map: bearing (deg from 판교역), distance (km), height (m),
// half-width of the hill (deg). The hills are never labelled. The valley floor is about 70 m up.
export const PEAKS = [
  [302, 7.4, 618, 9], [281, 7.2, 540, 7], [318, 8.2, 375, 6],   // 청계산 (망경대, 국사봉 쪽, 옥녀봉 쪽) to the west
  [256, 11, 567, 9], [233, 10.2, 582, 10],                         // 바라산·백운산 and 광교산, south-west, farther off
  [167, 7.3, 335, 10], [190, 9, 300, 8],                           // 불곡산 to the south
  [74, 4.2, 414, 10], [100, 4.6, 330, 8], [56, 5, 220, 6],         // 영장산 to the east and its ridge
  [36, 10.4, 482, 12], [18, 11, 420, 7],                           // 남한산성 ridge, north-east
  [332, 5.8, 326, 7], [355, 8.7, 293, 7], [92, 10.5, 497, 9]       // 인릉산, 대모산, 문형산 behind 영장산
];
const FLOOR = 70;
const elOf = (km, h) => Math.atan((h - FLOOR) / (km * 1000)) * DEG;
// how high the skyline stands at a bearing (deg above the horizon) and how far off it is (km, for the haze)
export function ridgeAt(az) {
  let el = .45, km = 12;   // a low far ridge everywhere between
  for (const [b, k, h, w] of PEAKS) {
    const d = ((az - b + 540) % 360) - 180, f = Math.exp(-(d * d) / (2 * w * w * .45));
    const e = elOf(k, h) * (.55 + .45 * f) * f;
    if (e > el) { el = e; km = k; }
  }
  // a little roughness along the crest so it reads as wooded hills, not a curve
  const r = .07 * Math.sin(az * .9) + .05 * Math.sin(az * 2.3 + 1) + .03 * Math.sin(az * 5.7 + 2);
  return { el: Math.max(.3, el + r * Math.min(1, el)), km };
}
