// Shared by the in-browser tests: open the game headless in dev mode (window.__K), hand the page to fn, close the browser.
// Uses the measuring tools' launcher (docs/autodrive/tools/kick.js): no server, the repo's files are served by page.route.
const K = require('../../docs/autodrive/tools/kick.js');
exports.K = K;
exports.withGame = async (fn, { viewport, context, init } = {}) => {
  const b = await K.launch();
  try {
    const from = context || init ? await b.newContext(context || {}) : b;
    if (init) await from.addInitScript(init);   // runs before the game's own scripts, e.g. to make localStorage throw
    const p = await K.open(from, viewport);
    const errors = []; p.on('pageerror', e => errors.push(e.message));
    await fn(p, errors);
  } finally { await b.close(); }
};
