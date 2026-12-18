/* The missions. d0/d1: where it starts and ends along the course (m); handoffs: the kerb posts where a customer waits (m);
   tod: the time of day, as dayState's t (0..1); medals: seconds (set from the auto-drive's runs by tools/medals.cjs). */
export const MISSIONS = [
  { id: '1-1', zone: 'pangyo', seed: 1101,
    name: { ko: '노트북 배달', en: 'Laptop Run' },
    brief: { ko: '동판교로 정류장 손님 세 명에게 노트북을 건네세요. 링 한가운데를 지나면 PERFECT!', en: 'Hand laptops to three customers at the Dongpangyo-ro stops. Ride through the middle of the ring for a PERFECT!' },
    d0: 2280, d1: 4080, handoffs: [2700, 3200, 3700],   // 동판교로: the long straight road between the cafe street and the stream trail
    tod: .12, weather: 'clear', traffic: 1, clock: null,
    medals: { dev: 43, gold: 45.6, silver: 52.1, bronze: 60.8 }, sky: 'oct-clear' },   // node tools/medals.cjs 1-1 (bot 43.45 s, PERFECT 2 of 3)
  // zone 2: the 탄천 trail (js/tancheon.js). d is along the trail from just before 백현교. Every bridge ridden under fills the boost.
  // tan* fields are this zone's own: tanPeloton (where a bunch of cyclists rides), tanDeer ([d, u]: the photo deer, u m toward the
  // water), tanStones (the 운중천 mouth by stepping stones), tanCherry (cherry blossom and petals), tanCups ([d, x, y]: golden cups)
  { id: 'T1', zone: 'tancheon', seed: 2101,
    name: { ko: '합류', en: 'Confluence' },
    brief: { ko: '운중천이 탄천으로 드는 곳에서 출발해 강변 손님 둘에게 건네세요. 다리 밑을 지날 때마다 부스트가 차요.', en: 'Start where Unjung Stream meets the Tancheon and hand over to two customers by the river. Every bridge you ride under fills the boost.' },
    d0: 2930, d1: 4900, handoffs: [3400, 4300],
    tod: .56, weather: 'clear', traffic: 1, clock: null, sky: 'equinox-gold',
    medals: { dev: 42.4, gold: 45.9, silver: 52.5, bronze: 61.2 } },   // node tools/medals.cjs T1 3 (bot 43.7 s)
  { id: 'T2', zone: 'tancheon', seed: 2102,
    name: { ko: '펠로톤', en: 'Peloton' },
    brief: { ko: '자전거 무리 뒤에 붙어 슬립스트림을 타고, 벨(Q)을 울려 넉넉히 추월하세요. 앞이 비었을 때만!', en: 'Tuck in behind the bunch for the slipstream, ring the bell (Q) and pass with room to spare. Only when the way ahead is clear!' },
    d0: 420, d1: 2350, handoffs: [], tanPeloton: [700, 1250, 1800], tanPelotonV: 8.5, tanFolk: 1.3,
    tod: .3, weather: 'clear', traffic: 1, clock: null, sky: 'oct-clear',
    medals: { dev: 52.4, gold: 56.8, silver: 64.9, bronze: 75.7 } },   // node tools/medals.cjs T2 3 (bot 54.1 s)
  { id: 'T3', zone: 'tancheon', seed: 2103,
    name: { ko: '고라니 인증샷', en: 'Water Deer Snapshot' },
    brief: { ko: '둔치에서 풀을 뜯는 고라니가 화면에 들어오면 사진(C)! 다가가거나 뛰어넘어서는 점수가 없어요.', en: 'When a water deer grazing on the riverbank is in the picture, take a photo (C)! Getting close or jumping over gives nothing.' },
    d0: 900, d1: 2950, handoffs: [], tanDeer: [[1300, -12.5], [1900, -14], [2620, -13]],
    tod: .03, weather: 'cloudy', traffic: 1, clock: null, sky: 'morning-fog',
    medals: { dev: 47.9, gold: 51.9, silver: 59.3, bronze: 69.2 } },   // node tools/medals.cjs T3 3 (bot 49.4 s)
  { id: 'T4', zone: 'tancheon', seed: 2104,
    name: { ko: '징검다리', en: 'Stepping Stones' },
    brief: { ko: '운중천 어귀의 징검다리: 물길 세 곳을 점프로 건너요. 빠지면 넘어짐 +3초.', en: 'The stepping stones at the mouth of Unjung Stream: jump the three channels. A splash is a fall, +3 s.' },
    d0: 2500, d1: 4250, handoffs: [3500, 4100], tanStones: true,
    tod: .6, weather: 'clear', traffic: 1, clock: null, sky: 'late-summer-evening',
    medals: { dev: 38.8, gold: 42, silver: 48, bronze: 56 } },   // node tools/medals.cjs T4 3 (bot 40.0 s)
  { id: 'T5', zone: 'tancheon', seed: 2105,
    name: { ko: '벚꽃 아침', en: 'Cherry Blossom Morning' },
    brief: { ko: '벚꽃잎이 날리는 봄 아침, 꽃잎 속 황금 컵 여섯 개. 하나마다 -1초.', en: 'A spring morning in falling cherry petals, six golden cups among them. Each one takes off 1 s.' },
    d0: 3300, d1: 4980, handoffs: [], tanCherry: true, tanCups: [[3560, 1.2], [3850, -1.2], [4050, 1.2], [4180, 0, 2.2], [4420, -1.2], [4640, 1.2]],
    tod: .08, weather: 'clear', traffic: 1, clock: null, sky: 'cherry-morning',
    medals: { dev: 33.1, gold: 35.8, silver: 40.9, bronze: 47.7 } }   // node tools/medals.cjs T5 3 (bot 34.1 s)
];
export const byId = id => MISSIONS.find(m => m.id === id);
