import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSON, isPerson, launchable, nearMissCounts } from '../../js/rules.js';

const THINGS = ['car', 'taxi', 'bus', 'oncoming', 'cone', 'fence', 'jersey', 'kiosk', 'planter', 'robot'];
const PEOPLE = ['ped', 'walker', 'waiting', 'pwalk', 'bike', 'gorani', 'dog'];

test('people and animals are never launched and never score a near miss', () => {
  for (const t of PEOPLE) { assert.ok(PERSON.has(t), t); assert.equal(isPerson(t), true, t); assert.equal(launchable(t), false, t); assert.equal(nearMissCounts(t), false, t); }
});
test('vehicles and street objects can be smashed through and skimmed for points', () => {
  for (const t of THINGS) { assert.equal(isPerson(t), false, t); assert.equal(launchable(t), true, t); assert.equal(nearMissCounts(t), true, t); }
});
