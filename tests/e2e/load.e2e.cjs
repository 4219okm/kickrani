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
