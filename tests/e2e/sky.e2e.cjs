// The fixed skies (js/sky.js): every preset applies without an error and gives its own sky colour; a mission brings its sky,
// the classic ride goes back to the day that turns over one lap.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

const IDS = ['oct-clear', 'late-summer-evening', 'winter-sunset', 'equinox-gold', 'cherry-morning', 'morning-fog', 'monsoon-drizzle', 'city-night'];

// the mean colour of the upper half of a drawn frame, with the camera above the roofs looking 30 degrees up at the sky ahead
// (a fixed view: what the riding camera happens to frame at the start says more about the street than about the sky)
const grab = () => new Promise(res => {
  const P = __K.POST, R = __K.R;
  if (!P._grab) { const r = P.render.bind(P); P.render = (s, c) => { r(s, c); if (P._want) { const w = P._want; P._want = null; w(); } }; P._grab = 1; }
  let n = 0; window.__camO = { fov: 60, p: [0, 60, 0], l: [0, 66, -10] };
  P._want = function again() {
    if (++n < 4) { P._want = again; return; }   // let a frame or two settle
    window.__camO = null;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 36; const g = cv.getContext('2d');
    g.drawImage(R.domElement, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 18).data; let r = 0, gg = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const k = d.length / 4; res([r / k, gg / k, b / k].map(Math.round));
  };
});

test('eachPresetApplies: every sky preset applies without page errors and gives a different sky colour', () => withGame(async (p, errors) => {
  const cols = {};
  for (const id of IDS) {
    const ok = await p.evaluate(id => { __K.startMission('1-1'); __K.setSky(id); __K.P.inv = 999; __K.sim(.5); return !!__K.sky && __K.sky === __K.SKY.PRESETS[id]; }, id);
    assert.ok(ok, id);
    cols[id] = await p.evaluate(grab);
  }
  for (const id of IDS) assert.ok(cols[id].some(v => v > 12) && cols[id].some(v => v < 250), id + ' ' + cols[id]);   // a picture, not a blank
  for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) {
    const a = cols[IDS[i]], b = cols[IDS[j]], dd = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    assert.ok(dd > 8, `${IDS[i]} and ${IDS[j]} look the same: ${JSON.stringify(cols)}`);
  }
  assert.deepEqual(errors, []);
}, { drawn: true }));
test('missionBringsItsSky: 1-1 rides under the clear October sky; the classic ride has none and its day turns again', () => withGame(async (p, errors) => {
  const r = await p.evaluate(() => {
    __K.startMission('1-1'); __K.sim(.2); const m = __K.sky && __K.sky.at;
    __K.start(); __K.sim(.2); return { m, classic: __K.sky, oct: __K.SKY.PRESETS['oct-clear'].at };
  });
  assert.equal(r.m, r.oct); assert.equal(r.classic, null);
  assert.deepEqual(errors, []);
}));
test('shaftsNeverNegative: at the top quality the light shafts add light, never take it away (1-6 at sunset, where the screen went red)', () => withGame(async p => {
  await p.evaluate(() => { window.__ql = 0; __K.setAuto(true); __K.startMission('1-6'); __K.sim(30.5); });
  await p.waitForTimeout(800);
  const min = await p.evaluate(() => { const P = __K.POST, T = __K.THREE, S = P.rayB, w = S.width, h = S.height, b = new Uint16Array(4); let m = Infinity;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { __K.R.readRenderTargetPixels(S, Math.floor(w * (i + .5) / 12), Math.floor(h * (j + .5) / 12), 1, 1, b); m = Math.min(m, T.DataUtils.fromHalfFloat(b[0])); }
    return m; });
  assert.ok(min >= 0, `shaft mask went to ${min}`);
}, { drawn: true }));
