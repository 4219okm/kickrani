/* The missions. d0/d1: where it starts and ends along the course (m); handoffs: the kerb posts where a customer waits (m);
   tod: the time of day, as dayState's t (0..1); medals: seconds (set from the auto-drive's runs by tools/medals.cjs). */
export const MISSIONS = [
  { id: '1-1', zone: 'pangyo', seed: 1101,
    name: { ko: '노트북 배달', en: 'Laptop Run' },
    brief: { ko: '동판교로 정류장 손님 세 명에게 노트북을 건네세요. 링 한가운데를 지나면 PERFECT!', en: 'Hand laptops to three customers at the Dongpangyo-ro stops. Ride through the middle of the ring for a PERFECT!' },
    d0: 2280, d1: 4080, handoffs: [2700, 3200, 3700],   // 동판교로: the long straight road between the cafe street and the stream trail
    tod: .12, weather: 'clear', traffic: 1, clock: null,
    medals: { dev: 43, gold: 45.6, silver: 52.1, bronze: 60.8 }, sky: 'oct-clear' }   // node tools/medals.cjs 1-1 (bot 43.45 s, PERFECT 2 of 3)
];
export const byId = id => MISSIONS.find(m => m.id === id);
