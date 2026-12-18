import test from 'node:test';
import assert from 'node:assert/strict';
import { PANGYO, sunPos, moonPos, toGame, headingAt, PRESETS, SKY_IDS, skyState, presetTime } from '../../js/sky.js';
import { MISSIONS, byId } from '../../js/missions.js';

const KST = s => Date.parse(s + '+09:00');
const adiff = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
const nearA = (a, b, tol, what) => assert.ok(adiff(a, b) <= tol, `${what}: ${a} vs ${b} (±${tol})`);
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b} (±${tol})`);
// the highest the sun gets on a day at Pangyo, and when (a scan every minute)
function noon(day) {
  let best = { el: -99, t: 0 };
  for (let m = 9 * 60; m < 16 * 60; m++) { const t = KST(day + 'T00:00') + m * 60000, s = sunPos(t); if (s.el > best.el) best = { el: s.el, az: s.az, t }; }
  return best;
}

test('winterSolsticeNoon: at Pangyo the sun stands 29.2 deg high at noon on the winter solstice, due south, at about 12:29 KST', () => {
  const n = noon('2026-12-21');
  near(n.el, 90 - PANGYO.lat - 23.44, .15, 'elevation');
  near(n.az, 180, 1, 'azimuth');
  const hm = (n.t - KST('2026-12-21T00:00')) / 60000;
  near(hm, 12 * 60 + 29, 3, 'minute of noon');
});
test('summerSolsticeAndEquinoxNoon: 76.1 deg in June, 52.6 deg at the equinox', () => {
  near(noon('2026-06-21').el, 90 - PANGYO.lat + 23.44, .15, 'June');
  near(noon('2026-09-23').el, 90 - PANGYO.lat, .5, 'September');
});
test('winterSunrise: the sun comes up in the south-east around 07:45 KST on the solstice', () => {
  let t = KST('2026-12-21T06:00'); while (sunPos(t).el < -.83) t += 60000;
  const hm = (t - KST('2026-12-21T00:00')) / 60000; near(hm, 7 * 60 + 44, 6, 'sunrise minute');
  near(sunPos(t).az, 120, 3, 'sunrise azimuth');
});
test('moonPhase: full on 2024-01-25 17:54 UTC, new on 2024-01-11 11:57 UTC', () => {
  assert.ok(moonPos(Date.parse('2024-01-25T17:54Z')).lit > .98);
  assert.ok(moonPos(Date.parse('2024-01-11T11:57Z')).lit < .02);
  assert.equal(moonPos(Date.parse('2024-01-18T12:00Z')).waxing, true);
});
test('moonOppositeSunWhenFull: a full moon rises as the sun sets', () => {
  const t = Date.parse('2024-01-25T17:54Z'), s = sunPos(t), m = moonPos(t);
  near(((m.az - s.az) % 360 + 360) % 360, 180, 12, 'azimuth apart'); near(m.el, -s.el, 8, 'elevation');
});
test('toGame: straight down the road is -z, to the right is +x, up is +y', () => {
  const v = toGame(90, 0, 90); near(v[0], 0, 1e-9, 'x'); near(v[2], -1, 1e-9, 'z');
  const r = toGame(180, 0, 90); near(r[0], 1, 1e-9, 'x');
  const u = toGame(0, 90, 0); near(u[1], 1, 1e-9, 'y');
});
test('headingAt: 판교역로 runs south from the start, 동판교로 north', () => {
  nearA(headingAt(300), 180, 15, 'start');
  nearA(headingAt(3600), 0, 15, 'Dongpangyo-ro');
  const a = headingAt(0), b = headingAt(6307.9); assert.ok(Math.abs(((a - b + 540) % 360) - 180) < 10, 'the loop closes');
});
test('presets: exactly the eight agreed ids, each with a date, weather and a sun', () => {
  assert.deepEqual(SKY_IDS, ['oct-clear', 'late-summer-evening', 'winter-sunset', 'equinox-gold', 'cherry-morning', 'morning-fog', 'monsoon-drizzle', 'city-night']);
  for (const id of SKY_IDS) {
    const p = PRESETS[id]; assert.ok(p && p.at && p.weather, id);
    assert.ok(Number.isFinite(presetTime(p)), id);
  }
});
test('presetSuns: each preset puts the sun where its name says', () => {
  const el = id => sunPos(presetTime(PRESETS[id])).el;
  assert.ok(el('oct-clear') > 30, 'oct midday');
  assert.ok(el('winter-sunset') > -1 && el('winter-sunset') < 4, 'winter sunset ' + el('winter-sunset'));
  assert.ok(el('equinox-gold') > 3 && el('equinox-gold') < 12, 'golden hour');
  assert.ok(el('late-summer-evening') > 1 && el('late-summer-evening') < 10, 'evening');
  assert.ok(el('cherry-morning') > 8 && el('cherry-morning') < 25, 'morning');
  assert.ok(el('morning-fog') > 0 && el('morning-fog') < 10, 'fog morning');
  assert.ok(el('city-night') < -18, 'night');
  const m = moonPos(presetTime(PRESETS['city-night'])); assert.ok(m.el > 15 && m.lit > .5, 'a moon up at night ' + JSON.stringify(m));
});
test('skyState: a dayState for the renderer, the sun turned into the corridor', () => {
  const s = skyState(PRESETS['oct-clear'], 0);
  for (const k of ['t', 'el', 'sunCol', 'sunI', 'hemiI', 'fog', 'envI', 'expo']) assert.ok(Number.isFinite(s[k]), k);
  assert.equal(s.dir.length, 3); near(Math.hypot(...s.dir), 1, 1e-9, 'unit');
  const a = skyState(PRESETS['oct-clear'], 0), b = skyState(PRESETS['oct-clear'], 90);
  assert.notDeepEqual(a.dir, b.dir); near(a.dir[1], b.dir[1], 1e-9, 'the same height whichever way the road runs');
  assert.notEqual(skyState(PRESETS['winter-sunset'], 0).fog, s.fog);
});
test('mission11Sky: 1-1 rides under the clear October sky', () => {
  assert.equal(byId('1-1').sky, 'oct-clear');
  for (const m of MISSIONS) if (m.sky) assert.ok(SKY_IDS.includes(m.sky), m.id);
});
test('ridge: the hills round Pangyo, highest where the real peaks stand', async () => {
  const { ridgeAt } = await import('../../js/sky.js');
  const top = (a, b) => { let m = { el: -9 }; for (let x = a; x <= b; x += .5) { const r = ridgeAt(x); if (r.el > m.el) m = { ...r, az: x }; } return m; };
  const cg = top(270, 330), yj = top(50, 110), nh = top(15, 55), bg = top(150, 190);
  assert.ok(cg.el > 3.5 && cg.el < 5, '청계산 ' + JSON.stringify(cg));
  assert.ok(yj.el > 3.5 && yj.el < 5.5, '영장산 ' + JSON.stringify(yj));
  assert.ok(nh.el > 1.6 && nh.el < 3, '남한산성 ' + JSON.stringify(nh));
  assert.ok(bg.el > 1.5 && bg.el < 3, '불곡산 ' + JSON.stringify(bg));
  for (let a = 0; a < 360; a += 3) { const r = ridgeAt(a); assert.ok(r.el > 0 && r.el < 5.5 && r.km > 2 && r.km < 15, a + ' ' + JSON.stringify(r)); }
  assert.ok(cg.km > 6 && cg.km < 9 && nh.km > 9 && yj.km < 6, 'distances');
});
test('headingFollowsTheTancheonTrail: on the trail the sky turns with the trail (백현교 to 사송교 runs north), not the 판교 loop', async () => {
  const { headingAt } = await import('../../js/sky.js');
  for (const d of [1000, 2500, 4000]) { const h = headingAt(d, 'tancheon'); assert.ok(h > 300 || h < 60, d + ': ' + h); }
  assert.ok(Number.isFinite(headingAt(5013, 'tancheon')) && Number.isFinite(headingAt(-50, 'tancheon')));
});
