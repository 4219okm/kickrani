const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');
test('the game opens to the title screen', () => withGame(async p => {
  assert.equal(await p.evaluate(() => __K.st.mode), 'title');
}));
