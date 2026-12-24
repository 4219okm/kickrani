/* The rooms' modules (js/rooms/<id>.js) in plain Node, for what is numbers in them: rows, rails, roofs. three.js is not there: every name of it is a stand-in
   that can be made, called and asked for anything. Not a test itself: `import { ROWS, MOD, DIM } from './rooms-node.mjs'` */
import { registerHooks } from 'node:module'; import { readdirSync, readFileSync } from 'node:fs';
const js = new URL('../../js/', import.meta.url), files = [...readdirSync(js).map(f => f), ...readdirSync(new URL('rooms/', js)).map(f => 'rooms/' + f)].filter(f => f.endsWith('.js')), names = new Set(['Object3D']);
for (const f of files) { const s = readFileSync(new URL(f, js), 'utf8'); for (const m of s.matchAll(/THREE\.([A-Za-z]\w*)/g)) names.add(m[1]); for (const m of s.matchAll(/import \{([^}]*)\} from 'three/g)) for (const n of m[1].split(',')) names.add(n.trim().split(/\s/)[0]); }
const src = `const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === Symbol.iterator ? undefined : k === 'then' ? undefined : k in t && k !== 'name' && k !== 'length' ? t[k] : (t[k] = any()), set: (t, k, v) => (t[k] = v, true), apply: () => any(), construct: () => any() });
${[...names].map(n => `export const ${n} = any();`).join('\n')}`;
registerHooks({
  resolve(s, c, next) { return s === 'three' || s.startsWith('three/') ? { url: 'stub:three', shortCircuit: true } : next(s, c); },
  load(u, c, next) { return u === 'stub:three' ? { format: 'module', source: src, shortCircuit: true } : next(u, c.format ? c : { ...c, format: u.startsWith('file:') ? 'module' : undefined }); }
});
const doc = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k === 'data' ? new Uint8ClampedArray(4) : k === 'width' || k === 'height' ? 1 : doc(), set: () => true, apply: () => doc() });
globalThis.document ??= doc(); globalThis.window ??= globalThis; globalThis.location ??= { hash: '', search: '' };
export const RP = await import('../../js/roomplan.js'), RS = await import('../../js/roomsight.js'), { rng } = await import('../../js/tex.js');
const { THINGS } = await import('../../js/rooms/things.js'); export const MOD = {};
for (const r of RP.ROOMS) { MOD[r.id] = await import(`../../js/rooms/${r.id}.js`); Object.assign(THINGS, MOD[r.id].things || {}); }
export { THINGS };
// how big each kind is (js/main.js DIM, for what is not in THINGS)
export const DIM = { cone: [.25, .25, .8], walk: [.3, .3, 1.8], pbike: [.4, 1, 1.7], robot: [.3, .38, .9], car: [.95, 2.4, 1.5], own: [.8, .8, 1.3] }; for (const k in THINGS) DIM[k] = THINGS[k].dim;
export const ceil = d => { const m = ((d % 7788) + 7788) % 7788, r = RP.ROOMS.find(q => m >= q.d0 && m < q.d1), h = r && MOD[r.id].roof?.(m - r.d0); return h === undefined || !r ? undefined : RP.lineAt(r, m - r.d0)[1] + h; };
