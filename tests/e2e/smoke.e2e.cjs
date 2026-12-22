const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');
test('the game opens to the title screen', () => withGame(async p => {
  assert.equal(await p.evaluate(() => __K.st.mode), 'title');
}));
// what is drawn in batches or in a lighter form in the distance (js/thin.js, city.js drawBatched) always has a shape: a model put among
// the props without a far form once left empty meshes, so its tables and guests vanished a few metres away
test('farForms: nothing in the street is an empty mesh, near or far', () => withGame(async p => {
  const bad = await p.evaluate(async () => { const K = __K, out = new Set(), drawn = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); window.__god = 1; K.airDone && K.airDone();
    for (const d of [K.CO.START, 640, 1300, 1900, 2150, 3300, 4500]) { K.start(d); K.settle && K.settle(); for (let i = 0; i < 4; i++) { K.sim(.6); K.camStep(1 / 60); await drawn();   // the lighter forms are chosen as a frame is drawn
      K.scene.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && !(o.isInstancedMesh && !o.count) && !(o.geometry.attributes.position && o.geometry.attributes.position.count)) out.add(d + ' ' + (o.name || o.material.name || o.material.type)); }); } }
    const c = K.dynList.filter(o => o.thin); return { bad: [...out], thin: c.length }; });
  assert.deepEqual(bad.bad, []); assert.ok(bad.thin > 0, 'nothing that moves has a lighter form');
}));
