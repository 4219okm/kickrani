/* 킥라니 — the places of the ride (js/roomplan.js ROOMS): which of them a player has found, where the next one is, and from which one a ride that
   ended can be taken up again. Pure but for the strip's drawing (tests/unit/found.test.mjs). Distances are metres ridden from 판교역 exit 1 on;
   a lap brings the same places round again. */
const KEY = 'kickrani-places';
// places: [{ id, d0, d1 }], start: where a ride begins (metres along the loop), loop: how long the loop is
export class Places {
  constructor(places, start, loop, store) {
    this.loop = loop; const at = d => ((d - start) % loop + loop) % loop; this.list = places.map(p => ({ id: p.id, at: at(p.d0), end: at(p.d0) + p.d1 - p.d0, p })).sort((a, b) => a.at - b.at);
    this.store = store; this.found = new Set(); try { for (const id of JSON.parse(store.getItem(KEY)) || []) if (this.list.some(q => q.id === id)) this.found.add(id); } catch (e) { }
  }
  // a place reached: true if it is the first time ever
  reach(id) { if (this.found.has(id) || !this.list.some(q => q.id === id)) return false; this.found.add(id); try { this.store.setItem(KEY, JSON.stringify([...this.found])); } catch (e) { } return true; }
  // the last place reached m metres from the start (0: none yet), and the next one with the metres to it
  last(m) { if (m < 0) return -1; const u = m % this.loop; let k = -1; this.list.forEach((q, i) => { if (q.at <= u) k = i; }); return k < 0 && m >= this.loop ? this.list.length - 1 : k; }
  next(m) { const u = ((m % this.loop) + this.loop) % this.loop, q = this.list.find(q => q.at > u) || this.list[0]; return { ...q, left: q.at > u ? q.at - u : q.at + this.loop - u }; }
  // where a ride that got m metres along can be taken up: at the last place reached, once the first one lies behind; null before that
  from(m) { const k = this.last(m); return k < 0 || m < this.list[0].end ? null : this.list[k].p; }
  // the strip: a line with a mark for every place, the ones found lit, `here` with a ring. Words for those who hear the page
  strip(el, here = -1, label = '') {
    el.textContent = ''; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label);
    this.list.forEach((q, i) => { const d = el.ownerDocument.createElement('i'); d.className = (this.found.has(q.id) ? 'on' : '') + (i === here ? ' here' : ''); el.append(d); });
  }
}
