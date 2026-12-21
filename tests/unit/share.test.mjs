// The result card a player shares: the mission, the time, the medal, the link. Nothing leaves the device unless the player sends it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shareText, PLAY_URL, FEEDBACK_URL } from '../../js/share.js';

test('koreanCard: mission name, time, medal and the play link', () => {
  const s = shareText({ name: '노트북 배달', time: 44.45, medal: 'gold', lang: 'ko' });
  assert.match(s, /노트북 배달/); assert.match(s, /44\.4초|44\.5초/); assert.match(s, /금메달/); assert.ok(s.includes(PLAY_URL));
});
test('englishCard: in English', () => {
  const s = shareText({ name: 'Laptop Run', time: 38.08, medal: 'dev', lang: 'en' });
  assert.match(s, /Laptop Run/); assert.match(s, /38\.1 s/); assert.match(s, /Developer medal/); assert.ok(s.includes(PLAY_URL));
});
test('noMedal: a ride without a medal still makes a card, with no medal word', () => {
  const s = shareText({ name: '출근 러시', time: 70, medal: null, lang: 'ko' });
  assert.doesNotMatch(s, /메달/); assert.match(s, /70\.0초/);
});
test('linksAreTheGamesOwn: the play link is the public page, feedback is empty or https', () => {
  assert.equal(PLAY_URL, 'https://4219okm.github.io/kickrani/');
  assert.ok(FEEDBACK_URL === '' || /^https:\/\//.test(FEEDBACK_URL));
});
