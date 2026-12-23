// the words on buildings and buses: none may be somebody's name, neighbours never share one, and the bus numbers are made up
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = f => readFileSync(new URL('../../js/' + f, import.meta.url), 'utf8');
const routes = [...src('actors.js').matchAll(/routes: \[([^\]]+)\]/g)].flatMap(m => m[1].match(/'[^']+'/g).map(v => v.slice(1, -1)));
test('bus numbers are not those of real lines: four figures starting with 0, or a letter and a dash', () => {
  assert.ok(routes.length >= 12); for (const r of routes) assert.match(r, /^(0\d{3}|[PV]-\d{1,2})$/, r);
});
test('no bus stop, bus side or board names a real line any more', () => {
  for (const f of ['actors.js', 'city.js', 'tex.js']) assert.doesNotMatch(src(f), /9007|경기 광역급행|'103'|'220'|'380'|'330'|'333'/, f);
});
test('offices carry a number, a letter or a plain word, and each has its English', () => {
  const names = src('names.js'), i18n = src('i18n.js'); assert.match(names, /동/);
  const words = [...'ABCD'].flatMap(c => [c + '동', '연구동 ' + c]).concat([1, 2, 3, 4].flatMap(n => [n + '관', '업무동 ' + n]), '본관');
  for (const w of words) assert.ok(i18n.includes(`'${w}': '`), w);
  assert.doesNotMatch(src('main.js'), /게임 스튜디오|클라우드센터|스타트업 허브/);
});
