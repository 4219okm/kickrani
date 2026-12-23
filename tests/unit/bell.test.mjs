// The bell (spec 7.3): people and cyclists 40-50 m ahead step 1.2 m aside; passing one of them more than 1 m clear is chain +1,
// at most +5 for one ring. Animals, cars and things never hear it. And the Tancheon rules: bridges, the photo.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../../js/bell.js';
import * as TR from '../../js/tanrules.js';

const who = (t, z, x = 0, o = {}) => ({ t, g: { position: { x, z } }, x, ...o });
test('ring: walkers and cyclists ahead within reach are warned, others not', () => {
  const list = [who('walker', -30, 1), who('cyclist', -48, -1, { path: 1, off: -1 }), who('pwalk', -55, 0, { path: 1, off: 0 }), who('car', -20), who('gorani', -20, 3), who('walker', 5)];
  const r = B.ring(list, 0);
  assert.equal(r.n, 2);
  assert.ok(list[0].bell === r && list[1].bell === r);
  for (const o of list.slice(2)) assert.equal(o.bell, undefined);
});
test('ring: a warned person steps 1.2 m aside, away from the rider', () => {
  const w = who('walker', -30, 1), c = who('cyclist', -40, -.5, { path: 1, off: -.5 }), c2 = who('cyclist', -40, 0, { path: 1, off: 0 });
  B.ring([w, c, c2], .2);
  assert.equal(w.x, 2.2);                        // right of the rider: further right
  assert.equal(c.offT, -1.7);                    // left: further left
  assert.equal(c2.offT, -1.2);                   // just left of a rider at .2
  // easing: path folk move at a walking pace to where they were asked to go
  for (let i = 0; i < 60; i++) B.ease([c], 1 / 60);
  assert.ok(c.off < -.5 && c.off > -1.7);
  for (let i = 0; i < 120; i++) B.ease([c], 1 / 60);
  assert.equal(c.off, -1.7);
});
test('ring: the same person is not moved twice by one ring, and a new ring moves them again only once', () => {
  const w = who('walker', -30, 1); const r1 = B.ring([w], 0); B.ring([w], 0);
  assert.equal(w.x, 2.2); assert.equal(w.bell, r1);
});
test('passed: more than 1 m clear of a warned person is +1, at most 5 per ring', () => {
  const r = { n: 9, left: B.CAP };
  let got = 0; for (let i = 0; i < 9; i++) got += B.passed({ bell: r }, 1.3);
  assert.equal(got, 5);
  assert.equal(B.passed({ bell: { left: 5 } }, .8), 0, 'too close: nothing');
  assert.equal(B.passed({}, 3), 0, 'not warned: nothing');
});
test('bridges: each one passed counts once and the streak grows the boost it gives', () => {
  const s = TR.bridgeRun([[100, 120], [300, 305], [900, 950]], 0, 600);
  assert.equal(s.total, 2);
  assert.deepEqual(TR.bridgeStep(s, 110), []);
  const a = TR.bridgeStep(s, 121); assert.equal(a.length, 1); assert.equal(s.passed, 1);
  assert.deepEqual(TR.bridgeStep(s, 200), []);
  const b = TR.bridgeStep(s, 999); assert.equal(b.length, 1); assert.equal(s.passed, 2);
  assert.ok(TR.bridgeGain(2) > TR.bridgeGain(1)); assert.ok(TR.bridgeGain(20) <= .5);
  TR.bridgeFall(s); assert.equal(s.streak, 0); assert.equal(s.passed, 2);
});
test('photo: the deer counts only when on screen and at a distance; never for getting close', () => {
  assert.equal(TR.photoOk({ x: .1, y: .2, z: .9 }, 15), true);
  assert.equal(TR.photoOk({ x: .95, y: .2, z: .9 }, 15), false, 'off the edge');
  assert.equal(TR.photoOk({ x: 0, y: 0, z: 1.2 }, 15), false, 'behind the camera');
  assert.equal(TR.photoOk({ x: 0, y: 0, z: .9 }, 4), false, 'too close: no score for coming near');
  assert.equal(TR.photoOk({ x: 0, y: 0, z: .9 }, 60), false, 'too far');
});
// zone 2: the red walk lies 3.6-5.8 m from the middle, on the side away from the river (water = +1: the river on the right)
test('refuge: on the riverside trail those asked aside go to the red walk, never stop on the grass between the paths', () => {
  for (const water of [1, -1]) {
    const at = off => water * TR.refuge(water * off, water);
    for (const off of [-2.4, -2.8, -3.3, -3.6]) assert.equal(at(off), -4.2, 'from the edge of the bike path to the red walk');
    assert.equal(at(-5), -5); assert.equal(at(-6.6), -5.5, 'not off the walk into the lamps');
    for (const off of [2.8, 3.3, 1.2, 0, -1.6, -2.2]) assert.equal(at(off), off, 'on the bike path and by the river: as asked');
  }
  const w = who('pwalk', -30, -1.8, { path: 1, off: -1.8, refuge: o => TR.refuge(o, 1) }), c = who('cyclist', -30, -1.2, { path: 1, off: -1.2 });
  B.ring([w, c], 0); assert.equal(w.offT, -4.2); assert.equal(c.offT, -2.4);
});
// T4: a hop (7.6 m/s up, 20 m/s2 down) keeps the wheels over the water's .28 m from .04 to .72 s after it began, and lands after .76 s
test('stones: a hop begun anywhere from the yellow line to the edge clears its channel and lands well before the next', () => {
  const { half, gaps, L, line } = TR.STONES, up = .04, down = .72, land = .76, edge = L / 2 + .45;   // edge: from the channel's middle to where the wheels are over it
  assert.equal(gaps.length, 3); assert.ok(half <= 42.5, 'more than one length of the valley (96 m) can hold');
  assert.ok(gaps.every(g => Math.abs(g) + L / 2 < half), 'stones on both sides of every channel');
  for (const v of [27, 33, 36]) for (let before = line; before >= v * up; before -= .25) {   // metres from the start of the hop to that edge, at the speeds ridden there
    assert.ok(v * down > before + 2 * edge, `at ${v} m/s from ${before} m the far edge is cleared`);
    const free = gaps[1] - gaps[0] - v * land + before; assert.ok(free > 10, `at ${v} m/s from ${before} m: ${free.toFixed(1)} m of stones before the next channel`);
  }
});
