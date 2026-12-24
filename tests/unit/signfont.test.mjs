// The signs' letters (js/signfont.js): every one the game writes with is asked for before the first sign is painted, and nothing waits for ever.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { GLYPHS, FACES, load } from '../../js/signfont.js';
const JS = new URL('../../js/', import.meta.url), read = f => readFileSync(new URL(f, JS), 'utf8');
const files = [...readdirSync(JS), ...readdirSync(new URL('rooms/', JS)).map(f => 'rooms/' + f)].filter(f => f.endsWith('.js') && f !== 'signfont.js');
test('no letter painted anywhere is missing from the list', () => {
  const have = new Set(GLYPHS), miss = new Map();
  for (const f of files) for (const c of read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '').match(/[가-힣]/g) || []) if (!have.has(c)) miss.set(c, f);
  assert.equal([...miss.keys()].join(''), '', 'put these into GLYPHS of js/signfont.js: ' + [...miss].map(m => m.join(' ')).join(', '));
  assert.equal(have.size, GLYPHS.length, 'each once');
});
test('every weight a canvas is painted in is asked for', () => {
  const asked = FACES.map(f => f.slice(0, 3) + f.split('"')[1]);
  for (const f of files) for (const m of read(f).matchAll(/([1-9]00) (?:\$\{[^}]*\}|[\d.]+)px "(Black Han Sans|Noto Sans KR)"/g)) { const w = m[2][0] === 'B' ? 400 : m[1] <= 500 ? 400 : m[1] <= 700 ? 700 : 900; assert.ok(asked.includes(w + m[2]), `${f}: ${m[0]}`); }
});
test('they are waited for, but not for ever, and a browser without fonts goes on', async () => {
  const seen = []; let done; const fonts = { load: (f, t) => { seen.push([f, t.length]); return new Promise(r => done = r); } };
  const t0 = Date.now(); await load(fonts, 60); assert.ok(Date.now() - t0 >= 50 && Date.now() - t0 < 1000); assert.equal(seen.length, FACES.length);
  await load({ load: () => Promise.reject(new Error('blocked')) }, 5000); await load(undefined); done();
});
test('main.js waits for them before the first sign', () => {
  const s = read('main.js'), at = s.indexOf('await SIGNFONTS'); assert.ok(at > 0); for (const k of ['CITY.initCity(', 'CO.initCourse(', 'makeSkyCity({', 'TW.init(', 'Promise.all(loads)']) assert.ok(s.indexOf(k) > at, k);
  assert.ok(at > s.indexOf('const loads = ['), 'the models are already on their way');
});
