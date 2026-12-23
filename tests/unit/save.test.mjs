import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSave } from '../../js/save.js';

const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), m }; };

test('recordKeepsBest', () => { const s = makeSave(mem()); assert.equal(s.record('1-1', 60, 'silver').newBest, true); assert.equal(s.record('1-1', 70, 'bronze').newBest, false); assert.equal(s.get('1-1').best, 60); });
test('medalNeverDowngrades', () => { const s = makeSave(mem()); s.record('1-1', 50, 'gold'); s.record('1-1', 49, 'silver'); assert.equal(s.get('1-1').medal, 'gold'); assert.equal(s.get('1-1').best, 49); });
test('saveSurvivesThrowingStorage', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const s = makeSave(bad); assert.deepEqual(s.get('1-1'), { best: null, medal: null }); assert.deepEqual(s.record('1-1', 50, 'gold'), { newBest: true });
  assert.equal(s.ghost('1-1'), null); s.setGhost('1-1', [1, 2, 3]);
});
test('the score at each customer is kept with the best run only', () => { const st = mem(), s = makeSave(st); assert.deepEqual(s.splits('1-1'), []); s.record('1-1', 60, null, [20, 40]); s.record('1-1', 70, null, [10, 30]); assert.deepEqual(s.splits('1-1'), [20, 40]); s.record('1-1', 50, null, [18, 33.456]); assert.deepEqual(makeSave(st).splits('1-1'), [18, 33.46]); s.record('1-1', 49, null); assert.deepEqual(s.splits('1-1'), []); });
test('a mission finished without all its customers is done, with no time and no medal to its name', () => { const st = mem(), s = makeSave(st); assert.equal(s.done('1-1'), false); s.pass('1-1'); assert.equal(s.done('1-1'), true); assert.deepEqual(s.get('1-1'), { best: null, medal: null }); assert.equal(makeSave(st).done('1-1'), true); assert.equal(s.record('1-1', 60, null).newBest, true); s.record('1-2', 60, null); assert.equal(s.done('1-2'), true, 'a time says so too'); });
test('corruptJson', () => { const st = mem(); st.setItem('kickrani-save1', '{'); assert.deepEqual(makeSave(st).get('1-1'), { best: null, medal: null }); });
test('persists across instances', () => { const st = mem(); makeSave(st).record('1-1', 52, 'gold'); makeSave(st).setGhost('1-1', [5, 6]); const s = makeSave(st); assert.equal(s.get('1-1').best, 52); assert.deepEqual(s.ghost('1-1'), [5, 6]); });
test('saveSurvivesThrowingStorageGetter', () => {
  const d = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try { const s = makeSave(); assert.deepEqual(s.get('1-1'), { best: null, medal: null }); s.record('1-1', 50, 'gold'); }
  finally { if (d) Object.defineProperty(globalThis, 'localStorage', d); else delete globalThis.localStorage; }
});
