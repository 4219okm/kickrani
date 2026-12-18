/* The best run's ghost: where the rider was every 0.1 s (distance along the course, side position, height), kept as whole
   numbers in tenths so two minutes stay small in localStorage; read back between samples by straight lines. Pure: no three.js. */
export const STEP = .1;
export function packSamples(samples) {
  const out = [];
  for (const s of samples) out.push(Math.round(s.d * 10), Math.round(s.x * 10), Math.round(s.y * 10));
  return out;
}
export function sampleAt(packed, t) {
  const n = packed ? packed.length / 3 : 0, f = t / STEP, i = Math.floor(f);
  if (!n || t < 0 || i > n - 1 || (i === n - 1 && f > i)) return null;
  const j = Math.min(n - 1, i + 1), u = f - i, at = k => (packed[i * 3 + k] + (packed[j * 3 + k] - packed[i * 3 + k]) * u) / 10;
  return { d: at(0), x: at(1), y: at(2) };
}
