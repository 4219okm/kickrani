// The screens around a mission: the list from the start screen, the result after the finish, its keys, a best time kept on the device.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

const finish = p => p.evaluate(() => { __K.setAuto(true); __K.startMission('1-1'); __K.sim(150); __K.setAuto(false); return __K.run.state; });
const reopen = async (p, q) => { const u = 'http://kick.test/index.html?' + q + '#dev'; if (p.url() === u) await p.reload(); else await p.goto(u); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 }); };

test('listShowsMission: the Missions button lists mission 1-1, in English with ?lang=en', () => withGame(async (p, errors) => {
  await p.click('#missionsBtn'); await p.click('#zPangyo');   // the zone screen first (spec 7.7)
  await p.waitForSelector('#missions', { state: 'visible' });
  assert.match(await p.textContent('#missions'), /노트북 배달/);
  await reopen(p, 'lang=en'); await p.click('#missionsBtn'); await p.click('#zPangyo');
  assert.match(await p.textContent('#missions'), /Laptop Run/);
  assert.deepEqual(errors, []);
}));
test('resultAfterFinish: finishing 1-1 opens the result screen with the time', () => withGame(async p => {
  assert.equal(await finish(p), 'done');
  await p.waitForSelector('#result', { state: 'visible', timeout: 5000 });
  assert.match((await p.textContent('#rTime')).trim(), /^\d+\.\d s$|^\d+\.\d초$/);
  assert.equal(await p.evaluate(() => document.getElementById('over').hidden), true);
}));
test('retryMashStartsOneRun: R pressed five times on the result screen starts one ride', () => withGame(async p => {
  await finish(p); await p.waitForSelector('#result', { state: 'visible', timeout: 5000 });
  const s0 = await p.evaluate(() => __K.starts);
  for (let i = 0; i < 5; i++) await p.keyboard.press('KeyR');
  assert.equal(await p.evaluate(() => __K.starts) - s0, 1);
  assert.equal(await p.evaluate(() => __K.st.mode), 'play');
}));
test('bestPersists: after a reload the list shows the best time', () => withGame(async p => {
  await finish(p); await p.waitForSelector('#result', { state: 'visible', timeout: 5000 });
  await reopen(p, 'lang=ko'); await p.click('#missionsBtn'); await p.click('#zPangyo');
  assert.match(await p.textContent('#missions'), /\d+\.\d초/);
}));
