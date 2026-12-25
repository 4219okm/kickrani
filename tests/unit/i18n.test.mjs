// The English of the lines on the picture (js/i18n.js): none may be left in Korean.
import test from 'node:test'; import assert from 'node:assert/strict';
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
set('location', { search: '?lang=en', hash: '' }); set('navigator', { language: 'ko-KR' }); set('localStorage', { getItem: () => null, setItem() { } }); set('document', { documentElement: {} });
const { L, LANG } = await import('../../js/i18n.js');
test('what a mission and an event say has its English', () => {
  assert.equal(LANG, 'en');
  for (const [ko, en] of [['긁힘 +1초', 'Scrape +1 s'], ['손님 2/3 · 모두 전달하면 메달', 'Customers 2/3 · serve them all for a medal'], ['황금 컵 2/3 · 다 모으면 메달', 'Golden cups 2/3 · get them all for a medal'], ['놓쳤어요 · 다음 정류장에서 기다려요', 'Missed · waiting at the next stop'], ['완벽 -0.5초', 'Perfect -0.5 s'], ['완벽 -0.5초 · +1,480', 'Perfect -0.5 s · +1,480'], ['-0.3초', '-0.3 s'], ['최고보다 -0.8초', '-0.8 s vs best'], ['최고보다 +12.4초', '+12.4 s vs best'], ['손님 2/3', 'Customers 2/3'],
    ['배터리 끝 · 이 배달까지만!', 'Battery empty · this job is the last!'], ['딥 카빙', 'Deep carve'], ['슈퍼맨 + 캔캔 +450', 'Superman + Can-can +450'], ['더블 힐 클릭 +375', 'Double heel click +375'], ['바디 버리얼 +150', 'Body varial +150'], ['무사 통과! +2,000', 'Safe and sound! +2,000'], ['황금 컵 3/5 +300', 'Golden cup 3/5 +300'], ['황금 컵 모두! +2,300', 'All the golden cups! +2,300'], ['버스 넘기 +1,500', 'Over the bus +1,500'], ['제때 도착! 두 배', 'In time! Double'], ['720 스핀', '720 spin'], ['720 스핀 + 백플립', '720 spin + Backflip'], ['아슬아슬!', 'Close call!'], ['겨우', 'Sloppy'], ['배터리가 다 떨어졌어요', 'The battery ran out'], ['무사 통과!', 'Safe and sound!'], ['초근접!', 'By a hair!'], ['틈새 돌파!', 'Threaded the gap!']]) assert.equal(L(ko), en);
});
test('every place of the new course has an English name and line', async () => {
  const { ROOMS } = await import('../../js/roomplan.js'); for (const r of ROOMS) for (const t of [r.name, r.sub]) assert.ok(!/[가-힣]/.test(L(t)), `${r.id}: ${t} -> ${L(t)}`);
});
