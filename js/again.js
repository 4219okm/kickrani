// A file that does not come is asked for again: some two hundred and fifty of them are fetched before the start, and a phone on the move
// loses one now and then. Without this, one lost file was the end of it ("please reload").
export const TRIES = 4;
const later = (f, ms) => setTimeout(f, ms), pause = n => 400 * 3 ** n;   // .4, 1.2, 3.6 s
// as: what is wanted of an answer that is well (its reading may fail half way, too: then it is asked for again as well)
export function get(url, { ask = u => fetch(u), wait = later, as = r => r } = {}, n = 0) {
  const again = e => n + 1 < TRIES ? new Promise((ok, no) => wait(() => get(url, { ask, wait, as }, n + 1).then(ok, no), pause(n))) : Promise.reject(e);
  return ask(url).then(r => r.ok ? as(r) : r.status >= 500 || r.status === 429 || r.status === 408 ? Promise.reject(new Error(url + ' ' + r.status)) : r).catch(again);
}
// the same for every picture three.js loads: Loader is THREE.ImageLoader
export function images(Loader, wait = later) {
  const load = Loader.prototype.load;
  Loader.prototype.load = function (url, done, going, fail) {
    // while it waits to ask again it still counts among what is being fetched (three's LoadingManager), or all would seem to be there
    const M = this.manager, go = n => load.call(this, url, done, going, e => { if (n + 1 >= TRIES) return fail && fail(e); if (M) M.itemStart(url); wait(() => { go(n + 1); if (M) M.itemEnd(url); }, pause(n)); }); return go(0);
  };
}
