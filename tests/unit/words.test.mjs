// Every word the game says has its English (js/i18n.js): the ride in English is English throughout; only the signs of the street stay as they are.
// The sources themselves are read: each Korean text in the modules that speak, whatever it is said with, has to have an English form.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
set('location', { search: '?lang=en', hash: '' }); set('navigator', { language: 'ko-KR' }); set('localStorage', { getItem: () => null, setItem() { } }); set('document', { documentElement: {} });
const JS = new URL('../../js/', import.meta.url), read = f => readFileSync(new URL(f, JS), 'utf8'), KO = /[가-힣]/;
const { L, learn } = await import('../../js/i18n.js');
// the texts of a source and where they begin, comments and patterns left out; what a template is filled in with stands as 7
function texts(src) {
  const out = []; let i = 0, prev = ';';
  const code = end => { for (let deep = 0; i < src.length;) { const c = src[i], at = i;
    if (c === end && !deep) { i++; return; } if (c === '{') deep++; if (c === '}') deep--;
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; continue; }
    if (c === '/' && /[=(,:!&|?{};[]/.test(prev)) { let k = false; for (i++; src[i] !== '/' || k; i++) { if (src[i] === '\\') i++; else if (src[i] === '[') k = true; else if (src[i] === ']') k = false; } i++; prev = ')'; continue; }
    if (c === "'" || c === '"') { let s = ''; for (i++; src[i] !== c; i++) { if (src[i] === '\\') i++; s += src[i]; } i++; out.push([s, at]); prev = ')'; continue; }
    if (c === '`') { let s = ''; for (i++; src[i] !== '`';) { if (src[i] === '\\') { s += src[i + 1]; i += 2; } else if (src[i] === '$' && src[i + 1] === '{') { i += 2; code('}'); s += '7'; } else s += src[i++]; } i++; out.push([s, at]); prev = ')'; continue; }
    if (!/\s/.test(c)) prev = c; i++; } };
  code(); return out;
}
for (const f of readdirSync(new URL('rooms/', JS))) learn(Object.fromEntries([...read('rooms/' + f).matchAll(/'([^'\n]*[가-힣][^'\n]*)': ?(?:'([^'\n]*)'|"([^"\n]*)")/g)].map(m => [m[1], m[2] ?? m[3]])));
// written twice where they stand, once in each tongue (LANG === 'en' ? ... : ...), or put together from such halves; and names on signs
const BOTH = new Set(['한국어', '오전', '오후', '분당', '서울', '후드티', '헬멧', '바퀴 불빛', '다음: 7', '7초', '을', '를', '77 끝내면 열려요', '7까지 7초', '한', '두', '세', '네', '다섯', '여섯', '7 바퀴! +7 · 7', ' 들어가기', ' 로비 들어가기',
  '다음 ', '바퀴째', '최고보다 77초', 'AI 연구소', '배터리 -', '셔틀']);
const SPEAK = ['main.js', 'hudkit.js', 'moves.js', 'mfeat.js', 'tanworld.js', 'bell.js', 'orders.js', 'slide.js', 'lines.js', 'rival.js', 'handoff.js', 'feel.js', 'rooms.js', 'roomplan.js', 'coffeerun.js', 'mission.js'];
test('every Korean text in the modules that speak has its English', () => {
  const left = []; for (const f of SPEAK) for (const [s, at] of texts(read(f))) if (KO.test(s) && !BOTH.has(s) && KO.test(L(s))) left.push(`${f}:${read(f).slice(0, at).split('\n').length} ${s} -> ${L(s)}`);
  assert.deepEqual(left, []);
});
test('a move says its points in English too, whatever it ends with', () => {
  const left = []; let n = 0;
  for (const f of ['main.js', 'moves.js', 'lines.js']) for (const [s] of texts(read(f))) if (KO.test(s) && !BOTH.has(s) && s.length < 14 && !/[7+·:,%]/.test(s)) for (const t of [`${s} +180`, `${s} +1,500`]) { n++; if (KO.test(L(t))) left.push(`${t} -> ${L(t)}`); }
  assert.ok(n > 60, `${n} looked at`); assert.deepEqual(left, []); assert.equal(L('코너 슬라이드! +180'), 'Corner slide! +180'); assert.equal(L('건너뛰기! +150'), 'Gap cleared! +150'); assert.ok(!KO.test(L('제때 도착! 두 배 +2,400')));
});
test('what the rooms put in the way is told in English: the fall, the two lines at its end and the names of the edges to slide on', () => {
  const left = []; let n = 0;
  for (const f of readdirSync(new URL('rooms/', JS))) { const src = read('rooms/' + f);
    for (const m of src.matchAll(/say: '([^']+)', why: \['([^']+)', '([^']+)'\](, en: \[([^\]]*)\])?/g)) { n++; if (!m[4] || KO.test(m[5]) || m[5].split(/['"], ['"]/).length !== 3) left.push(`${f} ${m[1]}`); }
    for (const m of src.matchAll(/(?:wtxt|name): '([^']*[가-힣][^']*)'/g)) { n++; if (KO.test(L(m[1]))) left.push(`${f} ${m[1]}`); } }
  assert.ok(n > 60, `${n} looked at`); assert.deepEqual(left, []);
});
