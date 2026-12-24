// What is made ready behind the loading cover is what the first pictures draw with. A shader belongs to a number of lights and to whether there is a sky to reflect: made with others
// than the title has, not one of them was used, a hundred were made again at its first picture, and the title answered no touch for half a minute.
const test = require('node:test'), assert = require('node:assert/strict'), { withGame } = require('./lib.cjs');
test('titleReady: the first pictures make next to no shaders of their own, and those that were made are the ones they use', () => withGame(async p => {
  const r = await p.evaluate(() => new Promise(done => { const s = window.__sh; const t = setInterval(() => { if (performance.now() - s.up > 3000 && s.up < 1e12) { clearInterval(t); done({ before: s.before, after: s.after, waited: Math.round(s.waited), up: Math.round(s.up) }); } }, 100); }));
  const all = JSON.stringify(r); assert.ok(r.before > 60, 'the street\'s are made behind the cover ' + all); assert.ok(r.after <= 12, 'few after it ' + all); assert.ok(r.waited < 1500, 'and none waited for ' + all);
}, { drawn: true, context: { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, init: () => {
  const s = window.__sh = { before: 0, after: 0, waited: 0, up: 1e12 }, P = WebGL2RenderingContext.prototype, link = P.linkProgram, log = P.getProgramInfoLog;
  P.linkProgram = function (q) { performance.now() > s.up ? s.after++ : s.before++; return link.call(this, q); };
  P.getProgramInfoLog = function (q) { const t = performance.now(), r = log.call(this, q); if (t > s.up) s.waited += performance.now() - t; return r; };
  const o = new MutationObserver(() => { const e = document.getElementById('startPanel'); if (e && !e.hidden) { s.up = performance.now(); o.disconnect(); } }); o.observe(document, { attributes: true, subtree: true, attributeFilter: ['hidden'] });   // at that very moment: asked for now and then, it was seen only after the first picture
} }));
// a phone on the move loses a file now and then: it is asked for again (js/again.js), and the start comes all the same
test('lostFiles: every seventh file fails the first time it is asked for, and the game starts with all of them', () => withGame(async (p, errors) => {
  const r = await p.evaluate(() => ({ lost: window.__lost.length, never: window.__lost.filter(u => (window.__asked.get(u) || 0) < 2), up: !document.getElementById('startPanel').hidden }));
  assert.ok(r.up && r.lost > 20, JSON.stringify(r)); assert.deepEqual(r.never, []); assert.deepEqual(errors, []);
}, { init: () => {
  const asked = window.__asked = new Map(), lost = window.__lost = []; let n = 0;
  const gone = u => { u = String(u); if (!/assets\//.test(u)) return false; const k = (asked.get(u) || 0) + 1; asked.set(u, k); if (k > 1 || ++n % 7) return false; lost.push(u); return true; };
  const f = window.fetch; window.fetch = (u, o) => gone(u) ? Promise.reject(new TypeError('Failed to fetch')) : f(u, o);
  const S = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...S, set(u) { S.set.call(this, gone(u) ? '/none/' + lost.length + '.jpg' : u); } });
} }));
// three's Material.clone writes a material's userData out as text: with a leaf's shadow material in it, that was a big picture packed as a PNG for every copy, half a second in all
test('noPicturesAsText: nothing turns a picture into text on the way to the first screen', () => withGame(async p => {
  assert.deepEqual(await p.evaluate(() => window.__urls), []);
}, { init: () => { window.__urls = []; const W = HTMLCanvasElement.prototype, o = W.toDataURL; W.toDataURL = function (...a) { __urls.push(this.width + ' x ' + this.height); return o.apply(this, a); }; } }));
