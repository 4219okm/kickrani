// Shared by the in-browser tests: open the game headless in dev mode (window.__K), hand the page to fn, close the browser.
// Uses the measuring tools' launcher (docs/autodrive/tools/kick.js): no server, the repo's files are served by page.route.
const K = require('../../docs/autodrive/tools/kick.js');
exports.K = K;
// BLIND=1: the street is not drawn, which makes a run many times faster while something is being worked on; the whole suite is run drawn (the
// default) before anything goes out. A test that needs the picture says { drawn: true }
exports.withGame = async (fn, { viewport, context, init, drawn } = {}) => {
  const blind = process.env.BLIND && !drawn;
  const b = await K.launch();
  try {
    const from = context || init || blind ? await b.newContext(context || (viewport ? { viewport } : { viewport: { width: 640, height: 400 } })) : b;
    if (blind) await from.addInitScript(() => { window.__blind = 1; });
    if (init) await from.addInitScript(init);   // runs before the game's own scripts, e.g. to make localStorage throw
    const p = await K.open(from, viewport);
    const errors = []; p.on('pageerror', e => errors.push(e.message));
    await fn(p, errors);
  } finally { await b.close(); }
};
