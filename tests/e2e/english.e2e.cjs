// The English game: a whole ride through all rooms, everything that is said, shown and written on the pages, without one Korean letter. (The unit test
// tests/unit/words.test.mjs looks up every string in the sources; here is what really comes up.)
const test = require('node:test'), assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs'); const go = (p, f, a) => p.evaluate(f, a);
test('englishRide: no Hangul on the line, in the figures, on the banners and on the end page of a ride round the whole course', () => withGame(async (p, errs) => {
  p.setDefaultTimeout(600000); await p.goto('about:blank'); await p.goto('http://kick.test/index.html?lang=en#dev'); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 });
  const r = await go(p, async () => {
    const K = __K, KO = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/, seen = new Set(), note = (w, t) => { if (t) seen.add(w + ': ' + t); }, push = K.ML.push; let said = 0; K.ML.push = function (k, o) { said++; note(k, o.t); return push.call(this, k, o); };
    const page = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (!e || e.closest('script,style,#langBtn,[lang=ko]') || !e.getClientRects().length) continue; if (KO.test(w.currentNode.data)) note(e.closest('[id]')?.id || e.tagName, w.currentNode.data.trim()); } for (const e of document.querySelectorAll('[title],[aria-label],[placeholder]')) for (const a of ['title', 'aria-label', 'placeholder']) if (!e.closest('#langBtn') && KO.test(e.getAttribute(a) || '')) note(e.id + '@' + a, e.getAttribute(a)); };
    page(); K.tut.rides = 5; K.tut.served = true; K.start(); K.airDone(); K.settle(); K.setAuto(true); window.__god = 1;
    for (let i = 0; i < 1100 && K.st.mode === 'play' && K.st.dist < 6900; i++) { K.setBatt(90); K.sim(.4); if (i % 40 === 20) { window.__god = 0; K.P.inv = 0; K.setBatt(90); K.hitBy(['fence', 'bus', 'pwalk', 'bench', 'hydrant', 'moto', 'wall'][i / 40 % 7 | 0]); window.__god = 1; } await new Promise(r => requestAnimationFrame(r)); for (const t of K.hudText) note('hud', t); if (i % 10 === 0) page(); }
    const dist = K.st.dist, bad = [...seen].filter(t => KO.test(t)); return { dist, bad, n: seen.size, said };
  });
  assert.deepEqual(r.bad, []); assert.ok(r.dist > 6500 && r.said > 20, JSON.stringify({ dist: r.dist, said: r.said }));
  await go(p, () => { document.getElementById('pauseBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }); const text = () => go(p, () => [...document.querySelectorAll('.ov')].filter(e => !e.hidden).map(e => e.innerText).join('\n').split('\n').filter(t => /[\uac00-\ud7a3]/.test(t) && t.trim() !== '한국어')); assert.deepEqual(await text(), []);
  await p.click('#quit'); await p.waitForSelector('#over', { state: 'visible' }); assert.deepEqual(await text(), []); assert.deepEqual(errs, []);
}, { viewport: { width: 390, height: 844 } }));
