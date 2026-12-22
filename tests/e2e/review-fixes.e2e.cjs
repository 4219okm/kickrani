// Fixes from the Plan 1 review: blocked storage, Space at the finish, the mission HUD, endless misses, the customer's bones.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

test('blockedStorageStillPlays: with localStorage throwing, the title comes up and 1-1 finishes', () => withGame(async (p, errors) => {
  const r = await p.evaluate(() => { __K.setAuto(true); __K.startMission('1-1'); __K.sim(150); return __K.run.state; });
  assert.equal(r, 'done'); assert.deepEqual(errors, []);
}, { init: () => Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } }) }));

test('spaceAtFinishKeepsResult: Space pressed right after the finish line still shows the result', () => withGame(async p => {
  await p.evaluate(() => { __K.setAuto(true); __K.startMission('1-1'); __K.sim(150); });
  await p.keyboard.press('Space');
  await p.waitForSelector('#result', { state: 'visible', timeout: 8000 });
  assert.ok(await p.evaluate(() => !!__K.run));
}));

test('missionHud: on a mission the HUD shows the mission time and hand-offs, not points or battery', () => withGame(async p => {
  await p.evaluate(() => { __K.startMission('1-1'); __K.P.inv = 999; __K.sim(3); });
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const s = (await p.evaluate(() => __K.hudText)).join('|');
  assert.match(s, /0\/3/); assert.match(s, /\d+\.\d초/); assert.doesNotMatch(s, /점|배터리/);
}));

test('missesNeverPassTheEnd: a customer missed again and again stops moving on and the mission ends at d1', () => withGame(async p => {
  const r = await p.evaluate(() => {
    __K.startMission('1-1'); __K.P.inv = 999;
    for (let i = 0; i < 3000 && __K.run.state === 'run'; i++) { if (__K.hand) __K.P.x = __K.P.cx = __K.hand.x + 3; __K.sim(.1); }
    return { state: __K.run.state, max: Math.max(...__K.run.hs), d1: __K.run.def.d1, miss: __K.run.grades.MISS };
  });
  assert.equal(r.state, 'done', JSON.stringify(r)); assert.ok(r.max <= r.d1, JSON.stringify(r)); assert.ok(r.miss >= 3);
}));

test('customerBonesFreed: hand-offs over several rides do not pile up bone textures', () => withGame(async p => {
  const t = await p.evaluate(() => {
    const ride = () => { __K.setAuto(true); __K.startMission('1-1'); __K.sim(150); };
    ride(); const a = __K.R.info.memory.textures; ride(); ride(); ride(); return [a, __K.R.info.memory.textures];
  });
  assert.ok(t[1] - t[0] < 6, JSON.stringify(t));
}, { drawn: true }));
