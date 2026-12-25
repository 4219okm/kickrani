// 킥라니 — language support. Source strings are Korean; L() returns the English text when the
// player's language is not Korean (override with ?lang=ko / ?lang=en, remembered in localStorage).
import { UI, UI_RULES } from './i18n-ui.js';
let saved = null; try { saved = localStorage.getItem('kickrani-lang'); } catch (e) { }
const q = new URLSearchParams(location.search).get('lang');
export const LANG = (q === 'ko' || q === 'en') ? q : saved || ((navigator.language || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en');
if (q === 'ko' || q === 'en') { try { localStorage.setItem('kickrani-lang', q); } catch (e) { } }
export function setLang(l) { try { localStorage.setItem('kickrani-lang', l); } catch (e) { } const u = new URL(location.href); u.searchParams.set('lang', l); location.href = u.href; }

const EN = {
  ...UI,
  // missions: the list and the result
  '넘어짐': 'Fell', '개발자 메달': 'Developer medal', '금메달': 'Gold', '은메달': 'Silver', '동메달': 'Bronze',
  '탄천': 'Tancheon', '골목·테라스 코스': 'Alleys & Terraces', '다시': 'Again', '다음 임무': 'Next mission', '목록': 'List', '배달 완료!': 'Delivered!', '완벽!': 'Perfect!', '완벽': 'Perfect', '좋음': 'Good', '겨우': 'Sloppy', '놓침': 'Missed', '손님은 다음 정류장에': 'next stop',
  '첫 완주!': 'First finish!', '최고 기록!': 'New best!', '가장 높은 메달이에요': 'The highest medal there is', '다시 도전하세요': 'Try again', '앞 임무를 마치면 열려요': 'Finish the one before',
  // zone 1 missions (1-2 .. boss): cups, tricks, the shuttle, the locks, failures
  '묘기! -2초': 'Trick! -2 s', '황금 컵 -1초': 'Golden cup -1 s', '놓침 · 셔틀이 앞서 가요': 'Missed · the shuttle pulls ahead', '황금 컵 배지': 'Golden cup badge',
  '보스': 'Boss', '잠김': 'Locked', '시간 초과!': 'Out of time!', '황금 컵이 모자라요': 'Not enough golden cups',
  '공유하기': 'Share', '복사했어요': 'Copied', '공유하지 못했어요': 'Could not share', '황금 컵': 'Golden cups', '묘기': 'Tricks', '배지 획득': 'Badge earned',
  // zones
  '판교역': 'Pangyo Station', '판교역로 160': '160 Pangyoyeok-ro', '신분당선': 'Shinbundang Line', '경강선': 'Gyeonggang Line',
  '판교역로 인도': 'Pangyoyeok-ro Sidewalk', '보행자와 가로수 사이로 질주': 'Weave between walkers and street trees',
  '나드리육교': 'Nadeuri Footbridge', '판교역로를 건너는 보행육교': 'The footbridge over Pangyoyeok-ro',
  '판교 백화점': 'Pangyo Department Store', '1층 아트리움 관통': 'Straight through the atrium', '쇼핑객 주의': 'Mind the shoppers',
  '판교역로 횡단': 'Pangyoyeok-ro Crossing', '횡단보도 건너 차도 합류': 'Cross and rejoin the road',
  '판교테크노밸리': 'Pangyo Techno Valley', '삼평동 IT 캠퍼스': 'Sampyeong-dong IT campus', '오피스 타워 숲': 'A forest of office towers',
  // the places of the new course (js/roomplan.js) and the line under each name
  '판교역 공중 보행로': 'Pangyo Station Skywalk', '광장을 두르는 둥근 길': 'a ring round the square', '은빛 통로': 'a silver tube', '유리 피라미드': 'a glass pyramid',
  '백화점': 'Department Store', '흰 회랑': 'white galleries', '엇갈린 에스컬레이터': 'crossing escalators', '둥근 바를 뛰어넘어': 'a leap over the round bar',
  '판교역 연결통로': 'Pangyo Station Passage', '큰 벽 패널': 'large wall panels', '둥근 기둥': 'round columns', '화강석 바닥': 'granite floor',
  '운중천 둔치': 'Unjungcheon Bank', '흰 다리 밑으로': 'under the white bridge', '물 위로 훌쩍': 'one leap over the water',
  '사옥 벽돌길': 'Office Row', '유리 사옥 사이로': 'between glass offices', '데크에서 훌쩍': 'off the deck in one leap',
  '벽돌 상가 거리': 'Brick Shopping Street', '붉은 벽돌 아치': 'red-brick arches', '주황 차양': 'orange awnings', '가운데 꽃밭': 'flower beds down the middle', '아파트 단지': 'The Flats', '필로티': 'under the blocks', '놀이터': 'playground', '주차장': 'car park',
  '지하주차장': 'Underground Garage', '전조등을 켜고': 'headlight on', '천장 조심': 'mind the ceiling', '언덕 주택가': 'Hillside Houses', '꽃담 골목': 'a lane of flowers', '전망 길': 'a view', '계단': 'steps',
  '테라스하우스 단지': 'Terraced Houses', '2층 공동 데크': 'a shared deck on the second floor', '유리 현관방': 'entrance rooms of glass', '계단식 지붕 정원': 'planted roofs in steps', '잔디밭 산책길': 'a path over the lawns', '연못 데크': 'a deck across the pond', '메타세쿼이아': 'metasequoias', '토끼굴': 'The Rabbit Hole', '큰길 밑 지하보도': 'a foot tunnel under the main road', '자전거 길': 'a bicycle lane',
  '수공간 광장': 'Water Court', '물 위의 돌판': 'slabs on the water', '자작나무 섬': 'islands of birches', '굽은 데크': 'a curved deck', '사옥 필로티': 'Office Undercroft', '기둥 사이': 'between the pillars', '로비 통과': 'through the lobby',
  '운중천 징검다리': 'Stepping Stones', '물가로': 'down to the water', '돌에서 돌로': 'from stone to stone', '다리 밑': 'under the bridge', '운중천 여울': 'The Weir', '억새': 'silver grass', '보를 뛰어넘어': 'over the weir', '물 위로': 'across the shallows',
  '공중 보행교': 'Skywalk', '버스길 위로': 'over the bus lanes', '열린 층': 'through an open storey', '지상 9m': '9 m up', '선큰 광장': 'Sunken Plaza', '강철 틈새로': 'between steel blades', '대숲': 'a bamboo court', '분수 광장': 'fountains below the street', '계단 아래': 'down the steps', '분수': 'fountains', '식당가': 'food court',
  '낙생대공원 숲길': 'Naksaeng Park Woods', '소나무 흙길': 'a pine trail', '언덕 위 정자': 'hilltop pavilion', '침목 계단': 'sleeper steps', '판교역 지하통로': 'Pangyo Station Underpass', '개찰구': 'ticket gates', '무빙워크': 'moving ramp', '1번 출구': 'Exit 1',
  '화랑공원': 'Hwarang Park', '산책로 질주': 'Race the park trail', '조깅하는 시민 주의': 'Watch for joggers',
  '운중천': 'Unjung Stream', '고라니 출몰 지역': 'Water deer territory',
  '백현동 카페거리': 'Baekhyeon Cafe Street', '보행자 거리': 'A street for walkers', '개울을 끼고': 'Along the little stream',
  '제2테크노밸리': 'Techno Valley 2', '야근 행렬': 'The overtime crowd',
  '판교역로': 'Pangyoyeok-ro', '운중천을 건너 판교역 방면': 'Over Unjung Stream towards the station', '백현동': 'Baekhyeon-dong', '판교역로 남쪽 · 주택가': 'South Pangyoyeok-ro · houses',
  '동판교로': 'Dongpangyo-ro', '아파트 단지 사이 대로': 'The avenue between apartment blocks', '운중천 산책로': 'Unjung Stream trail',
  '분당내곡로 · IT 캠퍼스': 'Bundangnaegok-ro · IT campus', '판교로': 'Pangyo-ro', '테크노밸리 북쪽 대로': 'The avenue north of Techno Valley',
  '판교역로 북': 'North Pangyoyeok-ro', '운중천 다리 건너 출발점으로': 'Over the stream back to the start', '운중천 산책로 진입': 'Onto the stream trail',
  '판교역 · 판교 백화점 직진': 'Pangyo Station · Dept. store ahead',
  '판교역 방면': 'Towards the station', '판교역로 남쪽': 'South Pangyoyeok-ro', '광장으로': 'Back to the square', '판교역로 남쪽 · 광장으로': 'South Pangyoyeok-ro · back to the square',
  '판교역 광장': 'Pangyo Station Square', '판교역 1번 출구': 'Station exit 1', '판교역 1번 출구 · 신분당선 · 경강선': 'Station exit 1 · Shinbundang Line · Gyeonggang Line',
  '봇들저류지공원': 'Botdeul Pond Park', '낙생대공원': 'Naksaengdae Park', '운중천 다리 건너 저류지 데크길': 'Over the stream, along the pond boardwalk',
  '테크노밸리 사옥 앞': 'Techno Valley Offices', '저류지 앞 유리 사옥 · 인도 주행': 'Glass offices by the pond · on the sidewalk',
  // hints
  '판교역 광장 진입': 'Station square ahead', '운중천 보행교': 'Stream footbridge', '저류지 데크길': 'Pond boardwalk', '사옥 앞 인도로': 'Onto the office sidewalk',
  '인도로 올라갑니다': 'Up onto the sidewalk', '나드리육교 진입': 'Footbridge ahead', '백화점 정문 진입': 'Into the department store',
  '화랑공원 산책로 진입': 'Into Hwarang Park', '카페거리 보행로 진입': 'Into the cafe street',
  // HUD
  '맑음': 'Clear', '흐림': 'Cloudy', '비': 'Rain', '헬멧 ON': 'Helmet ON', '부스트!': 'BOOST!', '부스트 게이지': 'Boost gauge',
  '배달 오토바이!': 'Delivery bike!', '건너뛰기!': 'Gap cleared!', '코너 슬라이드!': 'Corner slide!', '코너 슬라이드': 'Corner slide', '부스트 준비!': 'Boost ready!', '체크무늬 줄까지 경주!': 'Race to the chequers!', '라이벌이 먼저!': 'The rival was first!',
  '카페 구경 중': 'Inside the cafe', '로비 구경 중': 'Inside the lobby', '킥보드는 손으로 끌고': 'pushing the scooter by hand',
  '화면을 끌어 걷기': 'Drag to walk', '입구로 나가면 다시 거리로': 'walk out the door to leave',
  '↑↓ 걷기': '↑↓ walk', '←→ 방향': '←→ turn', '입구로 나가면 거리로': 'exit through the door', 'E 바로 나가기': 'E to leave now',
  // pops and warnings
  '내려서 걷기': 'On foot', '인도 쪽 건물 앞에서 E로 입장': 'press E in front of a building to enter', '인도 쪽 건물 앞에서 버튼으로 입장': 'tap the button in front of a building to enter', '다시 탑승!': 'Back on the scooter!',
  '다시 거리로': 'Back on the street', '↓ 킥보드 타기': '↓ to ride', '카페인 부스트!': 'Caffeine boost!', '커피 심부름': 'Coffee run', '커피 심부름 완료': 'Coffee run done', '아무 키나 눌러 건너뛰기': 'Press any key to skip', '탭하여 건너뛰기': 'Tap to skip', '또 넘어지면 끝!': 'One more fall ends it!', '배터리 부족': 'Battery low',
  '비가 내리기 시작해요': 'It is starting to rain', '부스트 돌파!': 'Boost smash!', '헬멧 방어!': 'Helmet save!', '헬멧 착용': 'Helmet on',
  '점프대!': 'Ramp!', '배달 오토바이 역주행!': 'Wrong-way delivery bike!', '고라니 출몰!': 'Water deer!', '무단횡단 주의!': 'Jaywalker!',
  '인도 위 배달 오토바이!': 'Delivery bike on the sidewalk!', '나가기': 'Leave',
  // crash reasons
  '승용차 추돌': 'Rear-ended a car', '판교역로 출근길 정체를 얕봤어요.': 'You underestimated the morning jam.',
  '택시 끼어들기': 'Cut off by a taxi', '깜빡이 켜는 순간 이미 늦었다.': 'By the time the blinker came on, it was too late.',
  '시내버스와 충돌': 'Hit a city bus', '정류장마다 서는 버스, 미리 옆으로 비켜 가세요.': 'It stops at every stop. Move over early.',
  '좌석버스와 충돌': 'Hit a coach', '버스 뒤에 바짝 붙으면 피할 틈이 없어요.': 'Tailgate a bus and there is no way out.',
  '마을버스와 충돌': 'Hit a village bus', '작아도 버스는 버스다.': 'Small, but still a bus.',
  '광역버스와 충돌': 'Hit a commuter bus', '빨간 버스는 양보하지 않는다.': 'The red bus yields to no one.',
  '배달 오토바이 역주행': 'Wrong-way delivery bike', '점심시간 판교의 배달 전쟁.': 'The lunchtime delivery wars.',
  '옆에서 뛰어든 고라니와 정면충돌. 진짜 킥라니가 되었다.': 'A water deer leapt out from the side. Head-on.',
  '무단횡단 직장인': 'Jaywalking office worker', '폰 보며 건너던 개발자를 못 봤어요.': 'A developer crossing with eyes on the phone.',
  '라바콘 직격': 'Straight into a traffic cone', '공사 중인 판교 도로.': 'Roadworks, as always.',
  '공사 펜스 충돌': 'Hit a construction fence', '점프했어야 했는데.': 'Should have jumped.',
  '방호벽 충돌': 'Hit a concrete barrier', '콘크리트는 이길 수 없다.': 'Concrete always wins.',
  '배터리가 다 떨어졌어요': 'The battery ran out', '오늘은 걸어서 출근합니다.': 'Walking to work today.',
  '가로수 충돌': 'Hit a street tree', '인도 위 가로수는 피해서 달리세요.': 'Steer around the trees on the sidewalk.',
  '기둥 정면충돌': 'Head-on with a pole', '가로등·신호등 기둥은 움직이지 않는다.': 'Lamp posts do not move.',
  '시설물 충돌': 'Hit street furniture', '벤치·볼라드도 점프로 넘을 수 있어요.': 'Benches and bollards can be jumped.',
  '보행자와 충돌': 'Hit a pedestrian', '인도는 사람이 먼저예요.': 'People come first on the sidewalk.',
  '버스 기다리던 시민과 충돌': 'Hit someone at the bus stop', '정류장 앞은 천천히.': 'Slow down by bus stops.',
  '쇼핑객과 충돌': 'Hit a shopper', '백화점 1층을 킥보드로 질주한 대가.': 'The price of racing through a department store.',
  '조깅하는 시민과 충돌': 'Hit a jogger', '화랑공원 산책로는 보행자 우선.': 'Walkers have priority on the park trail.',
  '인도 위 배달 오토바이': 'Delivery bike on the sidewalk', '인도에서 마주친 배달 오토바이.': 'Met a delivery bike on the sidewalk.',
  '매장 키오스크 충돌': 'Hit a store kiosk', '쇼핑 대신 키오스크를 들이받았다.': 'Rammed a kiosk instead of shopping.',
  '대형 화분 충돌': 'Hit a large planter', '백화점 조경을 박살냈다.': 'So much for the landscaping.',
  '맞은편 차량과 정면충돌': 'Head-on with oncoming traffic', '횡단보도는 신호를 지켜서.': 'Mind the lights at the crossing.',
  '배달 로봇과 충돌': 'Hit a delivery robot', '인도의 배달 로봇은 천천히 간다. 옆으로 앞질러 가세요.': 'Sidewalk delivery robots are slow. Pass them on the side.',
  '카페 테라스 충돌': 'Hit a cafe terrace', '파라솔 아래 테이블은 넘을 수 없어요.': 'No jumping a table under a parasol.',
  '산책하던 강아지': 'A dog out for a walk', '목줄 맨 강아지 앞에서 급정거. 인도에서는 천천히.': 'Slammed on the brakes for a dog on a lead. Easy on the sidewalk.',
  '전기차 충전기 충돌': 'Hit an EV charger', '건물 앞 충전기는 피해서 달리세요.': 'Steer around the chargers by the buildings.',
  '사고 발생!': 'Crash!', '최고 기록 갱신!': 'New best!',
  // buildings
  'A동': 'Building A', 'B동': 'Building B', 'C동': 'Building C', 'D동': 'Building D', '연구동 A': 'Research Wing A', '연구동 B': 'Research Wing B', '연구동 C': 'Research Wing C', '연구동 D': 'Research Wing D',
  '1관': 'Hall 1', '2관': 'Hall 2', '3관': 'Hall 3', '4관': 'Hall 4', '업무동 1': 'Office Wing 1', '업무동 2': 'Office Wing 2', '업무동 3': 'Office Wing 3', '업무동 4': 'Office Wing 4', '본관': 'Main Building',
  '카페': 'Cafe', '커피': 'Coffee', '커피 · 디저트': 'Coffee & Dessert', '로스터리': 'Roastery', '브런치': 'Brunch', '빵집': 'Bakery', '베이커리': 'Bakery', '갓 구운 빵': 'Fresh Bread',
  // buttons
  '음악 켬': 'Music on', '음악 끔': 'Music off', '효과음 켬': 'Sound on', '효과음 끔': 'Sound off', '전체화면': 'Fullscreen', '일시정지': 'Pause', '부스트': 'Boost', '자동 켬': 'Auto on', '자동 끔': 'Auto off',
  // minimap
  '다음': 'Next',
  // zone 2, the Tancheon trail (tanworld.js), the bell and the zone screen
  '구역 지도': 'Map of the zones', '임무': 'Missions', '메달': 'Medals', '다리': 'Bridges', '고라니 사진': 'Deer photos', '황금 컵': 'Golden cups',
  '따르릉': 'Ring ring', '슬립스트림': 'Slipstream', '황금 컵 -1초': 'Golden cup -1 s', '고라니가 화면에 없어요': 'No deer in the picture',
  '탄천 산책로': 'Tancheon trail', '백현교에서 사송교까지': 'From Baekhyeongyo to Sasonggyo', '자전거길': 'bike path', '머리 위 다리': 'Bridge overhead', '부스트 체인': 'boost chain', '보행교': 'Footbridge',
  '운중천 합류부': 'Unjung Stream confluence', '운중천이 탄천으로': 'Unjung Stream joins the Tancheon',
  '백현교': 'Baekhyeon Bridge', '수내교': 'Sunae Bridge', '서현교': 'Seohyeon Bridge', '이매교': 'Imae Bridge', '방아교': 'Banga Bridge', '하탑교': 'Hatap Bridge', '야탑교': 'Yatap Bridge', '사송교': 'Sasong Bridge',
  '분당천': 'Bundang Stream', '여수천': 'Yeosu Stream', '마루공원': 'Maru Park',
  '자전거와 충돌': 'Hit a cyclist', '탄천 자전거길은 벨을 울리고 넉넉히 비켜 가세요.': 'On the Tancheon bike path, ring the bell and pass wide.',
  '물에 빠짐': 'Splash!', '징검다리 사이는 점프로 건너요.': 'Jump the gaps between the stepping stones.', '벨': 'Bell', '사진': 'Photo',
  '백플립': 'Backflip', '더블 백플립': 'Double backflip', '트리플 백플립': 'Triple backflip', '공중 묘기': 'Air trick', '노핸더': 'No-hander', '원풋': 'One-footer', '테일 그랩': 'Tail grab', '로데오': 'Rodeo', '슈퍼맨': 'Superman', '캔캔': 'Can-can', '낵낵': 'Nac-nac', '힐 클릭': 'Heel click', '킥아웃': 'Kick-out', '낫싱': 'Nothing', '테일윕': 'Tailwhip', '바디 버리얼': 'Body varial', '노풋': 'No-footer', '힐윕': 'Heelwhip', '바스핀': 'Barspin', '더블 공중 묘기': 'Double air trick', '트리플 공중 묘기': 'Triple air trick', '보내고 타기': 'Send & Chase', '더블 보내고 타기': 'Double Send & Chase', '트리플 보내고 타기': 'Triple Send & Chase',
  '카빙': 'Carve', '딥 카빙': 'Deep carve', '풀 카빙': 'Full carve', '점프': 'Jump', '대점프': 'Big air', '지붕 점프': 'Roof bounce', '슬립스트림': 'Slipstream', '아슬아슬': 'Close call', '초근접': 'So close', '틈새 돌파': 'Threaded the gap',
  '초록 고리로!': 'Green ring!', '좋아요!': 'Nice!',
  // what a fall was
  '자동차와 부딪힘': 'Hit a car', '택시와 부딪힘': 'Hit a taxi', '버스와 부딪힘': 'Hit a bus', '오토바이와 부딪힘': 'Hit a motorbike', '맞은편 차와 부딪힘': 'Hit an oncoming car', '고라니와 부딪힘': 'Hit a water deer', '보행자와 부딪힘': 'Hit a pedestrian', '자전거와 부딪힘': 'Hit a cyclist', '강아지 앞에서 넘어짐': 'Fell for a dog', '배달 로봇과 부딪힘': 'Hit a robot',
  '고깔에 부딪힘': 'Hit a cone', '펜스에 부딪힘': 'Hit a fence', '방호벽에 부딪힘': 'Hit a barrier', '나무에 부딪힘': 'Hit a tree', '기둥에 부딪힘': 'Hit a pole', '시설물에 부딪힘': 'Hit street furniture', '볼라드에 부딪힘': 'Hit a bollard', '분리수거함에 부딪힘': 'Hit the bins', '벽에 부딪힘': 'Hit a wall', '벽에 충돌': 'Hit a wall', '모퉁이는 미리 안쪽으로 붙어 도세요.': 'Keep to the inside before a corner.', '벤치에 부딪힘': 'Hit a bench', '소화전에 부딪힘': 'Hit a hydrant', '자전거 거치대에 부딪힘': 'Hit a bike rack', '세워 둔 킥보드에 부딪힘': 'Hit parked scooters', '정류장에 부딪힘': 'Hit a bus shelter', '안내기에 부딪힘': 'Hit a kiosk', '화분에 부딪힘': 'Hit a planter', '테이블에 부딪힘': 'Hit a table', '충전기에 부딪힘': 'Hit a charger',
  '지도 데이터 © OpenStreetMap contributors (ODbL)': 'Map data © OpenStreetMap contributors (ODbL)',
  '제때 도착! 두 배': 'In time! Double', '놓쳤어요 · 다음 정류장에서 기다려요': 'Missed · waiting at the next stop', '모두 전달하면 메달': 'serve them all for a medal', '다 모으면 메달': 'get them all for a medal', '묘기! +3,000': 'Trick! +3,000',
  '긁힘': 'Scrape', '긁힘 +1초': 'Scrape +1 s', '완벽 -0.5초': 'Perfect -0.5 s', '배터리 끝 · 이 배달까지만!': 'Battery empty · this job is the last!', '아슬아슬!': 'Close call!', '초근접!': 'By a hair!', '틈새 돌파!': 'Threaded the gap!', '새 색': 'New colour', '새 색이 열렸어요': 'New colour', '다음에 열릴 색': 'Next colour', '커피를 더 모아요': 'Collect more coffee', '첫 기록!': 'Your first record!', '오늘 최고 기록!': "Today's best!", '손님을 놓쳤어요': 'A customer was left out', '고라니 사진이 없어요': 'No photo of the deer', '오늘의 목표 모두 달성': "All of today's goals done", '손님을 지나쳤어요': 'Missed the customer', '처음으로': 'Title',
  '완벽한 전달': 'Perfect hand-off', '전달': 'Delivered', '무사 통과!': 'Safe and sound!', '가운데면 더 많이': 'more in the middle',
  '육교 난간': 'Footbridge rail', '데크 난간': 'Boardwalk rail', '가드레일': 'Guard rail', '통나무 난간': 'Log rail', '화강암 턱': 'Granite ledge', '착지 실패': 'Bad landing', '연속 끊김': 'chain lost'
};
const RULES = [
  [/^찾은 장소 ([\d/]+)$/, (m, a) => `Places found ${a}`], [/^다음 장소까지 ([\d.]+)(k?m)?$/, (m, a, u) => `${a} ${u} to the next place`],
  [/^버스 넘기 \+([\d,]+)$/, (m, a) => `Over the bus +${a}`], [/^황금 컵 모두! \+([\d,]+)$/, (m, a) => `All the golden cups! +${a}`], [/^황금 컵 (\d+)\/(\d+) \+([\d,]+)$/, (m, a, b, c) => `Golden cup ${a}/${b} +${c}`], [/^무사 통과! \+([\d,]+)$/, (m, a) => `Safe and sound! +${a}`],
  [/^황금 컵 (\d+)\/(\d+)$/, (m, a, b) => `Golden cups ${a}/${b}`], [/^컵 (\d+)\/(\d+)$/, (m, a, b) => `Cups ${a}/${b}`], [/^내가 먼저! \+([\d,]+)$/, (m, a) => `First! +${a}`], [/^공 차기! \+(\d+)$/, (m, a) => `Kick! +${a}`], [/^딸기 라떼 3잔! \+(\d+)$/, (m, a) => `3 berry lattes! +${a}`],
  [/^가운데 = 배터리 \+(\d+)$/, (m, a) => `Middle = battery +${a}`],
  [/^완벽 -0\.5초 · \+([\d,]+)$/, (m, a) => `Perfect -0.5 s · +${a}`], [/^-([\d.]+)초$/, (m, a) => `-${a} s`], [/^최고보다 ([-+][\d.]+)초$/, (m, a) => `${a} s vs best`], [/^손님 (\d+)\/(\d+)$/, (m, a, b) => `Customers ${a}/${b}`],
  ...UI_RULES,
  [/^목표 달성! (.+)$/, (m, a) => `Goal met! ${a}`], [/^ · (\d+)일 연속 달성$/, (m, a) => ` · ${a} days in a row`], [/^(\d+)일 연속$/, (m, a) => `${a} days in a row`], [/^최고 기록까지 ([\d,.]+)점$/, (m, a) => `${a} ${a === '1' ? 'pt' : 'pts'} to your best`],
  [/^완벽한 전달! 연속 ×(\d+) \+([\d,]+)$/, (m, a, b) => `Perfect hand-off! ×${a} chain +${b}`], [/^전달! 연속 ×(\d+) \+([\d,]+)$/, (m, a, b) => `Delivered! ×${a} chain +${b}`],   [/^완벽한 전달! \+([\d,]+)$/, (m, a) => `Perfect hand-off! +${a}`], [/^완벽 (\d+)연속! \+([\d,]+)$/, (m, a, b) => `${a} perfect in a row! +${b}`], [/^\+(\d+)초$/, (m, a) => `+${a} s`], [/^×(\d+) 연속$/, (m, a) => `×${a} chain`], [/^완벽한 전달 (\d+)번$/, (m, a) => a === '1' ? 'A perfect hand-off' : `${a} perfect hand-offs`], [/^배달 (\d+)번$/, (m, a) => a === '1' ? '1 delivery' : `${a} deliveries`],
  [/^(더블|트리플) (.+)$/, (m, a, b) => `${a === '더블' ? 'Double' : 'Triple'} ${L(b).toLowerCase()}`], [/^(\d+) 스핀$/, (m, a) => `${a} spin`], [/^(.+) 그라인드 (\d+)m \+(\d+)$/, (m, a, b, c) => `${L(a)} grind ${b} m +${c}`], [/^(.+) 그라인드 (\d+)m$/, (m, a, b) => `${L(a)} grind ${b} m`],
  [/^(.+) \+ (.+?) \+(\d+)$/, (m, a, b, c) => `${a.split(' + ').map(L).join(' + ')} + ${L(b)} +${c}`], [/^([^+]+) \+ (.+)$/, (m, a, b) => `${L(a)} + ${L(b)}`], [/^([^+!]+) \+([\d,]+)$/, (m, a, c) => `${L(a)} +${c}`], [/^한 바퀴! \+([\d,]+)$/, (m, a) => `One lap! +${a}`], [/^오늘 최고까지 ([\d,.]+)점$/, (m, a) => `${a} pts to today's best`],
  [/^([^·]+) 로비 입장$/, (m, a) => `Entered ${L(a)}`], [/^([^·]+) 입장$/, (m, a) => `Entered ${L(a)}`],
  [/^(E · )?(.+) 로비 들어가기$/, (m, e, a) => `${e || ''}Enter ${L(a)}`], [/^(E · )?(.+) 들어가기$/, (m, e, a) => `${e || ''}Enter ${L(a)}`],
  [/^E · (.+)$/, (m, a) => `E · ${L(a)}`],
  [/^(\d+)m 앞$/, (m, a) => `in ${a} m`], [/^(\d+)바퀴째$/, (m, a) => `Lap ${a}`], [/^다음 (.+)$/, (m, a) => `Next: ${L(a)}`], [/^아슬아슬! \+(\d+)$/, (m, a) => `Close call! +${a}`], [/^초근접! \+(\d+)$/, (m, a) => `By a hair! +${a}`], [/^틈새 돌파! \+(\d+)$/, (m, a) => `Threaded the gap! +${a}`], [/^배터리 \+(\d+)%$/, (m, a) => `Battery +${a}%`],
  [/^배터리 (\d+)%$/, (m, a) => `Battery ${a}%`], [/^손님 (\d+)\/(\d+) · 남은 (\d+)m$/, (m, a, b, c) => `Customers ${a}/${b} · ${c} m to go`], [/^남은 (\d+)m$/, (m, a) => `${a} m to go`], [/^([\d,.]+)점(?:\s+×(\d+) 콤보)?$/, (m, a, c) => `${a} pts${c ? `  ×${c} combo` : ''}`],
  [/^최고 기록 ([\d,.]+)점$/, (m, a) => `Best ${a} pts`], [/^(오전|오후) (\d+:\d+)$/, (m, p, t) => `${t} ${p === '오전' ? 'AM' : 'PM'}`],
  [/^화질 (\d+)\/(\d+)$/, (m, a, b) => `Quality ${a}/${b}`], [/^초당 ([\d-]+)프레임$/, (m, a) => `${a} fps`], [/^해상도 (\d+×\d+)$/, (m, a) => `${a} px`],
  [/^드로콜 ([\d,]+)회$/, (m, a) => `${a} draw calls`],
  [/^다리 (\d+)\/(\d+) · 부스트 \+(\d+)%$/, (m, a, b, c) => `Bridge ${a}/${b} · boost +${c}%`], [/^찰칵! 고라니 인증 (\d+)\/(\d+) · -1\.5초$/, (m, a, b) => `Snap! Deer ${a}/${b} · -1.5 s`],
  [/^(.+)부터 이어서$/, (m, a) => `Go on from ${L(a)}`],
  [/^([^+]+) \+([\d,]+)$/, (m, a, c) => `${L(a)} +${c}`],   // whatever else is said with its points
  [/^에셋 불러오는 중 (\d+)%$/, (m, a) => `Loading ${a}%`], [/^에셋을 불러오지 못했어요\. 새로고침해 주세요\. (.*)$/, (m, a) => `Could not load the game. Please reload. ${a}`]
];
const cache = new Map();
export const learn = m => Object.assign(EN, m);   // the texts of the rooms (js/rooms.js) come with them
export function L(s) {
  if (LANG === 'ko' || typeof s !== 'string' || !/[가-힣]/.test(s)) return s;
  let r = cache.get(s); if (r !== undefined) return r;
  if (EN[s] !== undefined) r = EN[s];
  else { for (const [re, f] of RULES) { const m = s.match(re); if (m) { r = f(...m); break; } } }
  if (r === undefined) r = s.includes(' · ') ? s.split(' · ').map(L).join(' · ') : s;
  if (cache.size > 3000) cache.clear(); cache.set(s, r); return r;
}
// static page text: elements carry their English text in data-en
export function applyDom() {
  document.documentElement.lang = LANG;
  if (LANG === 'ko') return;
  for (const el of document.querySelectorAll('[data-en]')) el.innerHTML = el.dataset.en;
  for (const el of document.querySelectorAll('[data-en-label]')) el.setAttribute('aria-label', el.dataset.enLabel);
  document.title = 'Kickrani — Pangyo scooter run';
}
