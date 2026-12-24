// Reads the texts out of a source: for tests/unit/words.test.mjs (has each of them its English?) and tests/e2e/ui.e2e.cjs (does each fit on the line over the road?)
import { readFileSync, readdirSync } from 'node:fs';
// the texts of a source and where they begin, comments and patterns left out; what a template is filled in with stands as 7
export function texts(src) {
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
// everything that can stand on the line: [Korean, English or null (the game's own L finds it)]. Points and metres as they may well be
export function lines() {
  const JS = new URL('../../js/', import.meta.url), read = f => readFileSync(new URL(f, JS), 'utf8'), KO = /[가-힣]/, out = new Map(), add = (k, e = null, how = 'news') => { if (KO.test(k) && !/^(한|두|세|네|다섯|여섯)$/.test(k)) out.set(k, [k, e, how]); }, big = s => s.replace(/\+7(?!\d)/g, /배터리|부스트 |라떼/.test(s) ? '+30' : '+1,240').replace(/-7초/, '-0.5초').replace(/7(?=m|바퀴|초)/g, '12');
  for (const f of ['main.js', 'mfeat.js', 'tanworld.js', 'coffeerun.js', 'roomshows.js', 'handoff.js']) { let src; try { src = read(f); } catch (e) { continue; } const all = texts(src);
    for (const m of src.matchAll(/\b(pop|tell|warn|c\.side|say\.push)\(/g)) { let d = 0, k = m.index + m[0].length - 1; const inText = all.map(([s, at]) => [at, at + s.length + 2]); for (; k < src.length; k++) { const t = inText.find(([a, b]) => k >= a && k < b && src[a] !== '`'); if (t) { k = t[1] - 1; continue; } if (src[k] === '(') d++; else if (src[k] === ')' && !--d) break; } for (const [s, at] of all) if (at > m.index && at < k) add(big(s), null, m[1] === 'warn' ? 'warn' : 'news'); } }
  for (const f of [...readdirSync(JS).filter(f => f.endsWith('.js')), ...readdirSync(new URL('rooms/', JS)).map(f => 'rooms/' + f)]) for (const m of read(f).matchAll(/(?:wtxt|told): '([^']*)'/g)) add(m[1], null, 'warn');
  for (const f of ['acts.js', 'surprise.js']) for (const m of read(f).matchAll(/(?:ko|say): '([^']+)', en: (?:'([^']*)'|"([^"]*)")/g)) add(m[1], m[2] ?? m[3], f === 'surprise.js' ? 'warn' : 'news');
  return [...out.values()];
}
