/* 킥라니 — how the one line of words over the road looks (js/msgline.js says which one): always on a plate, so that it is read over sky, trees and signs alike.
   Dark for what is told, red for a danger, lime for "now", the blue road sign for a place. On a phone nothing is under 16 px. */
import { rows } from './msgline.js';
const SANS = '"Noto Sans KR",sans-serif', BHS = '"Black Han Sans",sans-serif', DARK = 'rgba(8,12,24,.84)', LIME = '#c8f25a', INK = '#16210a', LEAST = 16;
const STYLE = {
  tip: { bg: 'rgba(8,12,24,.9)', size: 20 }, ok: { bg: LIME, fg: INK, size: 20 }, walk: { bg: DARK, size: 17 }, warn: { bg: '#d8263f', size: 19 }, fall: { bg: DARK, fg: '#ff9aa5', size: 18 }, news: { bg: DARK, size: 17 },
  points: { bg: 'rgba(8,12,24,.7)', size: 17 }, cue: { bg: DARK, fg: '#9affd0', size: 17 }, far: { bg: 'rgba(8,12,24,.8)', size: 17 }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// hx: the 2d context, rr: a rounded box, icon: a small picture, note(t): what was said (dev)
export function lineView({ hx, rr, icon, note }) {
  const wide = (t, s, f = SANS, w = 900) => { hx.font = `${w} ${s}px ${f}`; return hx.measureText(t).width; };
  // a pointed road sign with a white line round it; m.no: "4/13", the first time a place is found
  function place(m, mid, y, max, sm) {
    let fs = sm ? 20 : 24; const no = m.no ? wide(m.no, 15) + 12 : 0; while (fs > LEAST && wide(m.t, fs, BHS, 400) + 52 + no > max) fs--;
    const wt = wide(m.t, fs, BHS, 400), w = wt + 52 + no, h = sm ? 38 : 44, x = mid - w / 2, tip = 14;
    const shape = i => { hx.beginPath(); hx.moveTo(x + 9 + i, y + i); hx.lineTo(x + w - tip - i * .6, y + i); hx.lineTo(x + w - i * 1.4, y + h / 2); hx.lineTo(x + w - tip - i * .6, y + h - i); hx.lineTo(x + 9 + i, y + h - i); hx.quadraticCurveTo(x + i, y + h - i, x + i, y + h - 9 - i); hx.lineTo(x + i, y + 9 + i); hx.quadraticCurveTo(x + i, y + i, x + 9 + i, y + i); hx.closePath(); };
    shape(0); hx.fillStyle = '#17357e'; hx.fill(); shape(3); hx.strokeStyle = m.no ? LIME : 'rgba(255,255,255,.85)'; hx.lineWidth = 1.5; hx.stroke();
    hx.textAlign = 'left'; hx.fillStyle = '#fff'; hx.font = `400 ${fs}px ${BHS}`; hx.fillText(m.t, x + 18, y + h / 2 + fs * .36); if (m.no) { hx.font = `900 15px ${SANS}`; hx.fillStyle = LIME; hx.fillText(m.no, x + 18 + wt + 10, y + h / 2 + 5.4); }
    note(m.t); return [w, h, fs, 1];
  }
  // the customer (or a golden cup) ahead: how far, which way; lime when the wheels are in line with it
  function ring(m, mid, y, max, T) {
    const h = 38, bg = m.on ? m.gold ? '#ffd23f' : LIME : 'rgba(8,12,24,.8)', fg = m.on ? INK : '#fff'; let fs = 18; while (fs > LEAST && wide(m.t, fs) + 82 > max) fs--; const w = wide(m.t, fs) + 84, x = mid - w / 2;
    hx.fillStyle = bg; rr(x, y, w, h, h / 2); hx.fill(); icon(m.icon, x + 8, y + 5, 27); hx.font = `900 ${fs}px ${SANS}`; hx.textAlign = 'left'; hx.fillStyle = fg; hx.fillText(m.t, x + 38, y + h / 2 + fs * .36); note(m.t);
    const ax = x + w - 23, ay = y + h / 2; hx.fillStyle = m.on ? INK : LIME; hx.beginPath(); if (m.on) { hx.moveTo(ax, ay - 8); hx.lineTo(ax + 8, ay + 6); hx.lineTo(ax - 8, ay + 6); } else { const s = m.side * (1 + .15 * Math.sin(T * 9)); hx.moveTo(ax + 9 * s, ay); hx.lineTo(ax - 6 * s, ay - 8); hx.lineTo(ax - 6 * s, ay + 8); } hx.closePath(); hx.fill();
    return [w, h, fs, 1];
  }
  // m: what stands there (msgline.js), its middle and its top edge, how wide it may be; full: how wide something long may be if need be.
  // Returns [x0, y0, x1, y1, size of the letters, rows]
  return function draw(m, { mid, y, max, full, T, sm }) {
    const age = m.age ?? 1, left = m.show ? m.show - age : 1; hx.save(); hx.globalAlpha = clamp(Math.min(age * 9, left * 6), 0, 1);
    if (m.kind === 'points' && age < .16) { const k = 1.14 - .14 * age / .16; hx.translate(mid, y + 18); hx.scale(k, k); hx.translate(-mid, -y - 18); }
    let r; if (m.kind === 'place') r = place(m, mid, y, max, sm); else if (m.icon) r = ring(m, mid, y, max, T);
    else {
      const st = STYLE[m.look || m.kind], arrow = m.side ? 30 : 0, size = Math.round(st.size * (sm ? 1 : 1.15) * (m.kind === 'points' ? clamp(m.s || 1, 1, 1.2) : 1)); let f = rows(m.t, max - 32 - arrow, size, LEAST, (t, s) => wide(t, s));
      if (f.rows.length > 2) f = rows(m.t, full - 32, size, LEAST, (t, s) => wide(t, s));
      const n = f.rows.length, fs = f.size, lh = Math.round(fs * 1.35), w = Math.max(...f.rows.map(t => wide(t, fs))) + 32 + arrow, h = n * lh + (n > 1 ? 14 : 14), x = mid - w / 2; if (m.kind === 'warn') hx.globalAlpha *= .88 + .12 * Math.sin(T * 18);
      hx.fillStyle = st.bg; rr(x, y, w, h, n > 1 ? 14 : h / 2); hx.fill(); hx.fillStyle = m.c || st.fg || '#fff'; hx.textAlign = 'center'; wide(f.rows[0], fs); f.rows.forEach((t, i) => hx.fillText(t, mid - (m.side || 0) * arrow / 2, y + 7 + lh * (i + .5) + fs * .36)); note(m.t);
      if (m.side) { const s = m.side, ax = mid + s * (w / 2 - 20 + 2 * Math.sin(T * 14)), ay = y + h / 2; hx.fillStyle = '#fff'; hx.beginPath(); hx.moveTo(ax + 9 * s, ay); hx.lineTo(ax - 6 * s, ay - 9); hx.lineTo(ax - 6 * s, ay + 9); hx.closePath(); hx.fill(); }
      r = [w, h, fs, n];
    }
    hx.restore(); return [mid - r[0] / 2, y, mid + r[0] / 2, y + r[1], r[2], r[3]];
  };
}
