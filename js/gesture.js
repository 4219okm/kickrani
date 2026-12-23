/* 킥라니 — a prompt shown instead of explained: the finger that drags, taps or flicks (the keys, where there are keys), drawn on the HUD.
   kind: 'steer', 'jump', 'flick', or 'boost': an arrow that points down at the button, (x, y) its upper edge; t: seconds it has been shown; (x, y): its middle; touch: a finger, else keys. */
const TAU = Math.PI * 2, ease = u => u * u * (3 - 2 * u);
export function drawGesture(c, kind, t, x, y, touch) {
  c.save(); c.globalAlpha = Math.min(1, t * 6); c.lineJoin = c.lineCap = 'round';
  if (kind === 'boost') { const d = 12 + Math.abs(Math.sin(t * 5)) * 12; for (const [w, s] of [[13, 'rgba(8,12,24,.75)'], [8, '#c8f25a']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(x, y - d - 38); c.lineTo(x, y - d); c.moveTo(x - 15, y - d - 15); c.lineTo(x, y - d); c.lineTo(x + 15, y - d - 15); c.stroke(); } c.restore(); return; }
  if (touch) {
    if (kind === 'jump') { const u = t * 1.4 % 1; ring(c, x, y, 16 + ease(u) * 30, 1 - u); finger(c, x, y, u < .22 ? 15 : 18); }
    else {
      const flick = kind === 'flick', u = flick ? t * 1.7 % 1 : t * .55 % 1, a = flick ? 58 : 46;
      const px = flick ? -a + 2 * a * ease(Math.min(1, u / .5)) : Math.sin(u * TAU) * a, py = flick ? -Math.sin(Math.min(1, u / .5) * Math.PI) * 10 : 0;
      arrow(c, x, y, a + 24, 1); if (!flick) arrow(c, x, y, a + 24, -1);
      if (flick) { const g = c.createLinearGradient(x - a, 0, x + px, 0); g.addColorStop(0, 'rgba(200,242,90,0)'); g.addColorStop(1, 'rgba(200,242,90,.9)'); c.strokeStyle = g; c.lineWidth = 12; c.beginPath(); c.moveTo(x - a, y); c.lineTo(x + px, y + py); c.stroke(); c.globalAlpha *= u < .62 ? 1 : Math.max(0, 1 - (u - .62) / .2); }
      finger(c, x + px, y + py, 18);
    }
  } else {
    const on = Math.floor(t * 2.5) % 2;
    if (kind === 'jump') key(c, x, y, 128, 'SPACE', on); else { key(c, x - 28, y, 48, '←', !on); key(c, x + 28, y, 48, '→', on); }
  }
  c.restore();
}
function finger(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = 'rgba(255,255,255,.94)'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,24,.75)'; c.stroke(); }
function ring(c, x, y, r, a) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.lineWidth = 7; c.strokeStyle = `rgba(8,12,24,${a * .5})`; c.stroke(); c.lineWidth = 4; c.strokeStyle = `rgba(200,242,90,${a})`; c.stroke(); }
function arrow(c, x, y, d, s) { c.beginPath(); c.moveTo(x + s * (d - 9), y - 11); c.lineTo(x + s * d, y); c.lineTo(x + s * (d - 9), y + 11); c.lineWidth = 9; c.strokeStyle = 'rgba(8,12,24,.7)'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#c8f25a'; c.stroke(); }
function key(c, x, y, w, s, on) {
  c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - 22 + (on ? 3 : 0), w, 44, 10) : c.rect(x - w / 2, y - 22, w, 44); c.fillStyle = on ? '#c8f25a' : 'rgba(255,255,255,.94)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(8,12,24,.75)'; c.stroke();
  c.font = '900 19px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#14180a'; c.fillText(s, x, y + 7 + (on ? 3 : 0));
}
