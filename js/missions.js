/* The missions. d0/d1: where it starts and ends along the course (m); handoffs: the kerb posts where a customer waits (m);
   tod: the time of day, as dayState's t (0..1); medals: seconds (set from the auto-drive's runs by tools/medals.cjs). */
export const MISSIONS = [
  { id: '1-1', zone: 'pangyo', seed: 1101,
    name: { ko: '노트북 배달', en: 'Laptop Run' },
    brief: { ko: '동판교로 정류장 손님 세 명에게 노트북을 건네세요. 고리 한가운데를 지나면 완벽!', en: 'Hand laptops to three customers at the Dongpangyo-ro stops. Ride through the middle of the ring for a perfect!' },
    d0: 2280, d1: 4080, handoffs: [2700, 3200, 3700],   // 동판교로: the long straight road between the cafe street and the stream trail
    tod: .12, weather: 'clear', traffic: .5, vmax: 25, clock: null,   // the first one of all: half the traffic, no faster than 90 km/h without a boost
    medals: { dev: 47.6, gold: 51.5, silver: 59, bronze: 68.8 }, sky: 'oct-clear' },   // node tools/medals.cjs 1-1 (bot 48.6 s)
  // 1-2 .. boss (zone 1). Stretches of the loop (6308 m): road 865-1780, the cafe street walk 1780-2233, 동판교로 2233-4218,
  // the stream trail 4218-4867, the Techno Valley road to the end. A ring stands at the kerb lane on a road; on the stream trail
  // at the path's outer edge (away from the road), its post just beyond it (CO.px + CO.phw). No post on a sidewalk walk: its outer
  // edge is the street trees' line and its middle the walkers', so the cafe street walk is only ridden through.
  { id: '1-2', zone: 'pangyo', seed: 1201,
    name: { ko: '정류장 체인', en: 'Stop Chain' },
    brief: { ko: '정류장 여섯 곳의 손님을 차례로! 깜빡이를 켜고 정류장에 들어오는 버스를 조심하세요.', en: 'Six stops, six customers in a row! Mind the buses signalling into their stops.' },
    d0: 870, d1: 3050, handoffs: [1050, 1300, 1550, 2450, 2700, 2950],   // 백현동 판교역로, the cafe street walk, the head of 동판교로
    stopBuses: [1110, 1360, 1610, 2510, 2760, 3010],   // a bus pulls in to the kerb 60 m past each post, waits, pulls out
    tod: .2, weather: 'clear', sky: 'oct-clear', bay: 1, traffic: 1, clock: null,
    medals: { dev: 64.6, gold: 68.3, silver: 78, bronze: 91 } },   // node tools/medals.cjs 1-2 (bot 65.02 s)
  { id: '1-3', zone: 'pangyo', seed: 1301,
    name: { ko: '버스 점프', en: 'Bus Jump' },
    brief: { ko: '점프대를 타고 서 있는 버스를 넘으세요. 공중에서 한 번 더 뛰어 황금 컵 고리를 지나면 2초 단축!', en: 'Take the ramp over the waiting bus. Jump again in the air through the golden-cup ring for 2 s off!' },
    d0: 2250, d1: 4150, handoffs: [3000, 3550],   // 동판교로
    ramps: [2700, 3250, 3800],   // a ramp in the middle lane, a bus standing 22 m past it, a golden-cup ring over the bus
    tod: .52, weather: 'cloudy', sky: 'late-summer-evening', bay: 1, traffic: 1, clock: null,
    medals: { dev: 52.8, gold: 55.4, silver: 63.3, bronze: 73.8 } },   // node tools/medals.cjs 1-3 (bot 52.72 s)
  { id: '1-4', zone: 'pangyo', seed: 1403,
    name: { ko: '골든 커피', en: 'Golden Coffee' },
    brief: { ko: '위험한 길 위의 황금 컵! 3개면 완료, 5개 모두 모으면 배지. 컵 하나에 1초 단축.', en: 'Golden cups on a dangerous road! Three to finish, all five for the badge. Each cup takes 1 s off.' },
    d0: 4300, d1: 6450, handoffs: [],   // the end of the stream trail, then the Techno Valley road in thick traffic
    cups: { at: [[4450, 0], [4700, -1], [5150, 0], [5500, 3], [5850, -3]], need: 3, badge: 5 },   // [distance, metres from the course centre]
    tod: .56, weather: 'clear', sky: 'equinox-gold', traffic: 1.4, clock: null,
    medals: { dev: 48.9, gold: 51.3, silver: 58.6, bronze: 68.4 } },   // node tools/medals.cjs 1-4 (bot 48.87 s)
  { id: '1-5', zone: 'pangyo', seed: 1501,
    name: { ko: '출근 러시', en: 'Rush Hour' },
    brief: { ko: '30초 안에! 고리 한가운데는 5초, 그 옆은 3초를 벌어 줘요.', en: '30 seconds! Mid-ring earns 5 s, near it 3 s.' },
    d0: 2240, d1: 4150, handoffs: [2400, 2640, 2880, 3120, 3360, 3600, 3840, 4080],   // 동판교로: a post every 240 m, all on the road
    tod: .08, weather: 'cloudy', sky: 'morning-fog', bay: 1, traffic: 1, clock: { start: 30, perfect: 5, good: 3 },
    medals: { dev: 48.7, gold: 51.6, silver: 59, bronze: 68.8 } },   // node tools/medals.cjs 1-5 (bot 49.15 s)
  { id: '1-6', zone: 'pangyo', seed: 1601,
    name: { ko: '동지 노을', en: 'Solstice Sunset' },
    brief: { ko: '해 질 녘, 하늘을 보며 천천히. 손님 세 명에게 건네면 끝.', en: 'Sunset. Take it easy and watch the sky. Three customers and you are done.' },
    d0: 4230, d1: 6300, handoffs: [4500, 5100, 5700],   // the stream trail, then the Techno Valley road with little traffic
    tod: .63, weather: 'clear', sky: 'winter-sunset', bay: 1, traffic: .5, clock: null,
    medals: { dev: 50.1, gold: 52.6, silver: 60.1, bronze: 70.1 } },   // node tools/medals.cjs 1-6 (bot 50.07 s)
  { id: 'boss', zone: 'pangyo', seed: 1901,
    name: { ko: '9시 셔틀', en: 'The 9 O\'Clock Shuttle' },
    brief: { ko: '떠나는 셔틀버스를 따라잡아 창문으로 USB를 건네세요. 고리가 버스와 함께 움직여요!', en: 'Catch the departing shuttle and hand the USB in at its window. The ring moves with the bus!' },
    d0: 4350, d1: 6480, handoffs: [],   // the stream trail, then the Techno Valley road
    shuttle: { d: 5550, v: 12, x: 3, windows: [0], swerve: 120 },   // starts 1050 m ahead; windows: metres from its middle; it moves over a lane when 120 m ahead of the rider
    tod: .114, weather: 'clear', sky: 'oct-clear', traffic: 1, clock: null,
    medals: { dev: 51.1, gold: 53.6, silver: 61.2, bronze: 71.4 } },   // node tools/medals.cjs boss (bot 51.02 s)
  // zone 2: the 탄천 trail (js/tancheon.js). d is along the trail from just before 백현교. Every bridge ridden under fills the boost.
  // tan* fields are this zone's own: tanPeloton (where a bunch of cyclists rides), tanDeer ([d, u]: the photo deer, u m toward the
  // water), tanStones (the 운중천 mouth by stepping stones), tanCherry (cherry blossom and petals), tanCups ([d, x, y]: golden cups)
  { id: 'T1', zone: 'tancheon', seed: 2101,
    name: { ko: '합류', en: 'Confluence' },
    brief: { ko: '강변 손님 두 명에게 커피를 건네세요. 다리 밑을 지나면 부스트가 차요.', en: 'Hand coffee to two customers by the river. Riding under a bridge fills the boost.' },
    d0: 2930, d1: 4900, handoffs: [3400, 4300],
    tod: .56, weather: 'clear', traffic: 1, clock: null, sky: 'equinox-gold',
    medals: { dev: 47.9, gold: 50.3, silver: 57.5, bronze: 67 } },   // node tools/medals.cjs T1 (bot 47.88 s)
  { id: 'T2', zone: 'tancheon', seed: 2102,
    name: { ko: '펠로톤', en: 'Peloton' },
    brief: { ko: '자전거 무리를 뒤따라 달리다가, 벨(Q)을 울리고 넉넉히 비켜 앞지르세요. 앞이 비었을 때만!', en: 'Tuck in behind the bunch for the slipstream, ring the bell (Q) and pass with room to spare. Only when the way ahead is clear!' },
    d0: 420, d1: 2350, handoffs: [], tanPeloton: [700, 1250, 1800], tanPelotonV: 8.5, tanFolk: 1.3,
    tod: .3, weather: 'clear', traffic: 1, clock: null, sky: 'oct-clear',
    medals: { dev: 61.3, gold: 64.3, silver: 73.5, bronze: 77 } },   // node tools/medals.cjs T2 (bot 61.23 s); bronze: under the 78.2 s of holding the middle
  { id: 'T3', zone: 'tancheon', seed: 2103,
    name: { ko: '고라니 인증샷', en: 'Water Deer Snapshot' },
    brief: { ko: '둔치에서 풀을 뜯는 고라니가 화면에 들어오면 사진(C)! 다가가거나 뛰어넘어서는 점수가 없어요.', en: 'When a water deer grazing on the riverbank is in the picture, take a photo (C)! Getting close or jumping over gives nothing.' },
    d0: 900, d1: 2950, handoffs: [], tanDeer: [[1300, -12.5], [1900, -14], [2620, -13]],
    tod: .03, weather: 'cloudy', traffic: 1, clock: null, sky: 'morning-fog',
    medals: { dev: 56.9, gold: 59.7, silver: 68.2, bronze: 79.6 } },   // node tools/medals.cjs T3 (bot 56.85 s)
  { id: 'T4', zone: 'tancheon', seed: 2104,
    name: { ko: '징검다리', en: 'Stepping Stones' },
    brief: { ko: '운중천 어귀의 징검다리: 물길 세 곳을 점프로 건너요. 빠지면 넘어짐 +3초.', en: 'The stepping stones at the mouth of Unjung Stream: jump the three channels. A splash is a fall, +3 s.' },
    d0: 2500, d1: 4250, handoffs: [3500, 4100], tanStones: true,
    tod: .6, weather: 'clear', traffic: 1, clock: null, sky: 'late-summer-evening',
    medals: { dev: 43.9, gold: 46.1, silver: 52.7, bronze: 61.5 } },   // node tools/medals.cjs T4 (bot 43.9 s)
  { id: 'T5', zone: 'tancheon', seed: 2105,
    name: { ko: '벚꽃 아침', en: 'Cherry Blossom Morning' },
    brief: { ko: '벚꽃잎이 날리는 봄 아침, 꽃잎 속 황금 컵 여섯 개. 하나마다 -1초.', en: 'A spring morning in falling cherry petals, six golden cups among them. Each one takes off 1 s.' },
    d0: 3300, d1: 4980, handoffs: [], tanCherry: true, tanCups: [[3560, 1.2], [3850, -1.2], [4050, 1.2], [4180, 0, 2.2], [4420, -1.2], [4640, 1.2]],
    tod: .08, weather: 'clear', traffic: 1, clock: null, sky: 'cherry-morning',
    medals: { dev: 34.9, gold: 36.6, silver: 41.8, bronze: 44 } }   // node tools/medals.cjs T5 (bot 34.83 s); bronze: under the 44.5 s of holding the middle
];
export const byId = id => MISSIONS.find(m => m.id === id);
