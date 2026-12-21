/* The result card a player can share (the system share sheet, or the clipboard), and the feedback page. Pure: tested in Node.
   Nothing is sent anywhere by the game itself: the text goes only where the player sends it. */
export const PLAY_URL = 'https://4219okm.github.io/kickrani/';
export const FEEDBACK_URL = '';   // the itch.io page's comments, once it exists ('' hides the link)
const MED = { ko: { dev: '개발자 메달', gold: '금메달', silver: '은메달', bronze: '동메달' }, en: { dev: 'Developer medal', gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } };
const EMO = { dev: '🏆', gold: '🥇', silver: '🥈', bronze: '🥉' };
export function shareText({ name, time, medal, lang }) {
  const en = lang === 'en', t = en ? `${time.toFixed(1)} s` : `${time.toFixed(1)}초`;
  const m = medal ? ` ${EMO[medal]} ${MED[en ? 'en' : 'ko'][medal]}` : '';
  return (en ? `🛴 Kickrani · ${name} ${t}${m}\nRide a shared kick scooter through Pangyo, in the browser: ` : `🛴 킥라니 · ${name} ${t}${m}\n판교를 킥보드로 달리는 브라우저 게임: `) + PLAY_URL;
}
