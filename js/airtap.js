/* 킥라니 — the one hint about the tap in big air (what it does there: js/main.js jump). It hangs on the moment itself: high over a big ramp or a leap
   between two places, and the finger has never tapped there yet. From the first such leap on it is shown, with time slowed for a moment, until it has
   been done once; one who will not is asked three times in all and then left alone. Kept with the player, not with the ride.
   Pure (tests/unit/airtap.test.mjs); js/hudkit.js Lesson shows it. */
const KEY = 'kickrani-airtap'; export const ASKS = 3;
export class AirTap {
  constructor(store) { this.store = store; this.did = false; this.asked = 0; this.up = this.here = false; try { const v = store.getItem(KEY); this.did = v === 'y'; this.asked = +v || 0; } catch (e) { } }
  keep() { try { this.store.setItem(KEY, this.did ? 'y' : String(this.asked)); } catch (e) { } }
  // every step. big: in big air now; tap: the finger tapped in this step. The tap that took off is none, so it has to have been in the air before
  step(big, tap) { const was = this.up; this.up = big; if (!big) this.here = false; if (!was || !tap || this.did) return false; this.did = true; this.keep(); return true; }
  get due() { return !this.did && this.asked < ASKS; }
  // shown in this leap; here: this leap has had its hint
  ask() { this.asked++; this.here = true; this.keep(); }
}
