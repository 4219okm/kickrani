/* 킥라니 — the signs' letters. A sign is painted once onto a canvas; a letter whose font is not there yet is painted in another one and stays
   so: posters in three kinds of letters. The fonts come in slices (index.html, Google Fonts), each fetched when a letter of it is first asked
   for; so all the letters the game writes with are asked for at the very start, beside the models and the pictures, and the first sign
   is painted when they are there. They are a hundredth of what is fetched, so nobody waits for them; if they do not come, the signs
   are painted without. tests/unit/signfont.test.mjs says which letters are missing here. */
export const GLYPHS = '가각간갈감갑갓갔강개객갠갱거건걷걸검것게겨격결겹경계고곡곧골곱곳공과관광교구국굴굽권귀귤그근긁금급기긴길김깃깅까깎깔깜깨꺾께꼬꼭꽃꿔끄끊끌끔끝끼나낙난날남낫났낮내낵냈너넉널넓넘네넨녀녁녘노녹놀농높놓누눌눕눗느는늘늦늬니님닝다닥닦단닫달닭담당닿대댓더덕던데도독돈돌동되된됩두둔둘둥뒤뒷드득든들등디딥딩딪따딸때떠떡떨떼또뛰뜯라락람랑래랩량러런럼렁레려렬렸례로록롤롱료루류륜르를름릇릉릎리릭린릴림립마막만많말맑망맞매맥맨머먹먼멀멍메멘멧며면명모목몬몰몸못묘무묵문물뭔미민밀밑바박밖반받발밟밤밥방밭배백밸버번벌벚베벤벨벽변별병보복볶본볼봄봇봉봐봤부북분불붉붕붙브블비빈빔빙빛빠빡빤빨빵사산살삼삿상새색샐생샷서석선설섬섯성세센셀셋셔소속손솔솟송쇠쇼수숙순술숯숲쉬쉼슈스슬습승시식신실심십싱쌀쌈쌓쏟쓰쓸씻아악안않알암았앞야약양얕어억언얼업없엇었엌에여역연열엽영옆예오옥온올옷와완왕왜외요용우운울움웃워원월위윕유육율으은을음의이인일임입잇있잎자작잔잘잠잡장재쟁저전점접정제져졌조족좁종좋좌주준줄줍중줘증지직진질짐집짓징짜짝째쩍쪽찐차착찬찰참찻창찾채책처천철첫청체쳤초최추축출충층치친칠침카칵칸칼캐캔캠커컨컬컵케켓켜켬코콘콜콤쿠쿼퀴크큰클키킥킨킹타탁탄탈탑탕태택탭탱터턱텃테토톡톤톳통퇴퉁튀트튼틀틈티틱파판팔패퍼페펜펠편평폐포폰표풀품풋풍프플피핀필핑하학한할함합해핸했행향허헌험헤헬혀현형혜호홈홍화활황회획횟횡효후훌휙흐흙흡흰히힌힐힘힣';
export const FACES = ['400 20px "Black Han Sans"', ...[400, 700, 900].map(w => `${w} 20px "Noto Sans KR"`)];
const WAIT = 3000;   // ms at the most
export const load = (fonts, ms = WAIT) => !fonts || !fonts.load ? Promise.resolve() : Promise.race([Promise.all(FACES.map(f => fonts.load(f, GLYPHS + 'Aa0').catch(() => 0))), new Promise(r => setTimeout(r, ms))]);
export const SIGNFONTS = load(globalThis.document?.fonts);
