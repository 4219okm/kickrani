/* The missions. d0/d1: where it starts and ends along the course (m); handoffs: the kerb posts where a customer waits (m);
   tod: the time of day, as dayState's t (0..1); medals: seconds (set from the auto-drive's runs by tools/medals.cjs). */
export const MISSIONS = [
  { id: '1-1', zone: 'pangyo', seed: 1101,
    name: { ko: '노트북 배달', en: 'Laptop Run' },
    brief: { ko: '동판교로 정류장 손님 세 명에게 노트북을 건네세요. 링 한가운데를 지나면 PERFECT!', en: 'Hand laptops to three customers at the Dongpangyo-ro stops. Ride through the middle of the ring for a PERFECT!' },
    d0: 2280, d1: 4080, handoffs: [2700, 3200, 3700],   // 동판교로: the long straight road between the cafe street and the stream trail
    tod: .12, weather: 'clear', traffic: 1, clock: null,
    medals: { dev: 42.1, gold: 45.6, silver: 52.1, bronze: 60.8 } },   // node tools/medals.cjs 1-1 (bot 43.45 s)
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
    medals: { dev: 63.1, gold: 68.3, silver: 78, bronze: 91 } },   // node tools/medals.cjs 1-2 3 (bot 65.02 s)
  { id: '1-3', zone: 'pangyo', seed: 1301,
    name: { ko: '버스 점프', en: 'Bus Jump' },
    brief: { ko: '점프대를 타고 서 있는 버스를 넘으세요. 공중에서 한 번 더 뛰어 황금 컵 링을 지나면 2초 단축!', en: 'Take the ramp over the waiting bus. Jump again in the air through the golden-cup ring for 2 s off!' },
    d0: 2250, d1: 4150, handoffs: [3000, 3550],   // 동판교로
    ramps: [2700, 3250, 3800],   // a ramp in the middle lane, a bus standing 22 m past it, a golden-cup ring over the bus
    tod: .52, weather: 'cloudy', sky: 'late-summer-evening', bay: 1, traffic: 1, clock: null,
    medals: { dev: 46.8, gold: 50.6, silver: 57.9, bronze: 67.5 } },   // node tools/medals.cjs 1-3 3 (bot 48.22 s)
  { id: '1-4', zone: 'pangyo', seed: 1401,
    name: { ko: '골든 커피', en: 'Golden Coffee' },
    brief: { ko: '위험한 길 위의 황금 컵! 3개면 완료, 5개 모두 모으면 배지. 컵 하나에 1초 단축.', en: 'Golden cups on a dangerous road! Three to finish, all five for the badge. Each cup takes 1 s off.' },
    d0: 4300, d1: 6450, handoffs: [],   // the end of the stream trail, then the Techno Valley road in thick traffic
    cups: { at: [[4450, 0], [4700, -1], [5150, 0], [5500, 3], [5850, -3]], need: 3, badge: 5 },   // [distance, metres from the course centre]
    tod: .56, weather: 'clear', sky: 'equinox-gold', traffic: 1.4, clock: null,
    medals: { dev: 43.6, gold: 47.2, silver: 54, bronze: 63 } },   // node tools/medals.cjs 1-4 3 (bot 44.97 s)
  { id: '1-5', zone: 'pangyo', seed: 1501,
    name: { ko: '출근 러시', en: 'Rush Hour' },
    brief: { ko: '30초 안에! PERFECT는 5초, GOOD은 3초를 벌어 줍니다. 시계가 0이 되면 실패.', en: '30 seconds! A PERFECT earns 5 s, a GOOD 3 s. When the clock hits zero, you fail.' },
    d0: 2240, d1: 4150, handoffs: [2400, 2640, 2880, 3120, 3360, 3600, 3840, 4080],   // 동판교로: a post every 240 m, all on the road
    tod: .08, weather: 'cloudy', sky: 'morning-fog', bay: 1, traffic: 1, clock: { start: 30, perfect: 5, good: 3 },
    medals: { dev: 44.7, gold: 48.4, silver: 55.3, bronze: 64.5 } },   // node tools/medals.cjs 1-5 3 (bot 46.05 s)
  { id: '1-6', zone: 'pangyo', seed: 1601,
    name: { ko: '동지 노을', en: 'Solstice Sunset' },
    brief: { ko: '해 질 녘, 하늘을 보며 천천히. 손님 세 명에게 건네면 끝.', en: 'Sunset. Take it easy and watch the sky. Three customers and you are done.' },
    d0: 4230, d1: 6300, handoffs: [4500, 5100, 5700],   // the stream trail, then the Techno Valley road with little traffic
    tod: .63, weather: 'clear', sky: 'winter-sunset', bay: 1, traffic: .5, clock: null,
    medals: { dev: 43.7, gold: 47.3, silver: 54.1, bronze: 63.1 } },   // node tools/medals.cjs 1-6 3 (bot 45.05 s)
  { id: 'boss', zone: 'pangyo', seed: 1901,
    name: { ko: '9시 셔틀', en: 'The 9 O\'Clock Shuttle' },
    brief: { ko: '떠나는 셔틀버스를 따라잡아 창문으로 USB를 건네세요. 링이 버스와 함께 움직여요!', en: 'Catch the departing shuttle and hand the USB in at its window. The ring moves with the bus!' },
    d0: 4350, d1: 6480, handoffs: [],   // the stream trail, then the Techno Valley road
    shuttle: { d: 5550, v: 12, x: 3, windows: [0], swerve: 120 },   // starts 1050 m ahead; windows: metres from its middle; it moves over a lane when 120 m ahead of the rider
    tod: .114, weather: 'clear', sky: 'oct-clear', traffic: 1, clock: null,
    medals: { dev: 45.5, gold: 49.2, silver: 56.3, bronze: 65.7 } }   // node tools/medals.cjs boss 3 (bot 46.90 s)
];
export const byId = id => MISSIONS.find(m => m.id === id);
