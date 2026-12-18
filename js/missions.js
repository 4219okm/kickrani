/* The missions. d0/d1: where it starts and ends along the course (m); handoffs: the kerb posts where a customer waits (m);
   tod: the time of day, as dayState's t (0..1); medals: seconds (set from the auto-drive's runs by tools/medals.cjs). */
export const MISSIONS = [
  { id: '1-1', zone: 'pangyo', seed: 1101,
    name: { ko: '노트북 배달', en: 'Laptop Run' },
    brief: { ko: '판교역로 정류장 손님 세 명에게 노트북을 건네세요. 링 한가운데를 지나면 PERFECT!', en: 'Hand laptops to three customers at the Pangyoyeok-ro stops. Ride through the middle of the ring for a PERFECT!' },
    d0: 0, d1: 1800, handoffs: [500, 1000, 1500], tod: .12, weather: 'clear', traffic: 1, clock: null,
    medals: { dev: 50, gold: 55, silver: 65, bronze: 80 } }
];
export const byId = id => MISSIONS.find(m => m.id === id);
