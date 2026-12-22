/* 킥라니 — where the side streets cross the loop (js/roads.js builds them). Plain numbers, so that js/lines.js and the tests can read them
   without three.js. d: metres along the course, at the cross street that is really there (OpenStreetMap: 동판교로, 판교역로50번길, 판교역로28번길,
   동판교로52번길, 서현로, 대왕판교로606번길, 동판교로177번길, 대왕판교로644번길, 판교로, 대왕판교로 …), moved a few metres where a real building stands in the
   way; three (3166, 3644, 6232) fill a gap. r, l: how far the street runs out to the right and to the left (m from the kerb) */
export const JUNCTIONS = [
  { d: 1140, r: 66, l: 72, to: '동판교로' }, { d: 1428, r: 82, l: 72, to: '판교역로50번길' }, { d: 1645, r: 50, l: 72, to: '판교역로28번길' },
  { d: 2568, r: 82, l: 72, to: '동판교로' }, { d: 2837, r: 82, l: 72, to: '동판교로52번길' }, { d: 3166, r: 82, l: 58, to: '동판교로' }, { d: 3392, r: 82, l: 72, to: '서현로' }, { d: 3644, r: 38, l: 72, to: '동판교로' },
  { d: 3868, r: 82, l: 72, to: '대왕판교로606번길' }, { d: 4103, r: 82, l: 72, to: '동판교로177번길' },
  { d: 5064, r: 82, l: 72, to: '대왕판교로644번길' }, { d: 5438, r: 42, l: 72, to: '판교로' }, { d: 5726, r: 82, l: 72, to: '판교역로' }, { d: 5972, r: 82, l: 50, to: '판교역로226번길' }, { d: 6232, r: 82, l: 72, to: '판교로' }];
export const HS = 7, R = 5, GAP = 16;   // half the side street's width, the kerb corner's radius, half of what is cut out of the pavements for it
// the junction within m metres of d (off: how far past its middle), or null. lap: the length of a lap
export function junctionAt(d, m, lap = 7788) {
  const w = ((d % lap) + lap) % lap;
  for (const j of JUNCTIONS) { const off = w - j.d; if (off < m && off > -m) return { j, off }; }
  return null;
}
// what stands from d to d + len and may not lie across a junction: moved to the nearer end of it (js/lines.js)
export function besides(d, len = 0, J = JUNCTIONS, free = GAP + 4) {
  for (const j of J) if (d < j.d + free && d + len > j.d - free) { const a = j.d - free - len, b = j.d + free; return d - a < b - d ? a : b; }
  return d;
}
