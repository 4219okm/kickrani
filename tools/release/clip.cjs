// A share clip from the auto-drive, frame by frame so a slow machine still gives smooth 30 fps:
//   node tools/release/clip.cjs <out.mp4> <mission id | classic> [seconds=20] [skip seconds=0]
// The page's clock is frozen and stepped 1/30 s per frame; each step is drawn and photographed, then ffmpeg joins the frames.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const K = require('../../docs/autodrive/tools/kick.js');
(async () => {
  const [out, what = 'classic', secs = '20', skip = '0'] = process.argv.slice(2);
  if (!out) { console.error('usage: node tools/release/clip.cjs <out.mp4> <mission id | classic> [seconds] [skip]'); process.exit(2); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-')), b = await K.launch();
  try {
    const p = await K.open(b, { width: 1280, height: 900 });
    await p.evaluate(w => { window.__ql = 6; __K.setAuto(true); if (w === 'classic') __K.start(); else __K.startMission(w); }, what);
    await p.addStyleTag({ content: '.ctl{display:none!important}' });   // no buttons in the picture
    const game = p.locator('#box');
    await p.clock.install(); await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000));
    const n = Math.round(+secs * 30), sk = Math.round(+skip * 30);
    for (let i = 0; i < sk + n; i++) {
      await p.clock.runFor(1000 / 30);
      if (i >= sk) await game.screenshot({ path: path.join(dir, String(i - sk).padStart(5, '0') + '.png') });
    }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(dir, '%05d.png'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', out]);
    console.log(out, n, 'frames');
  } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})();
