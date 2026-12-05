// usage: node render.js <out.mp4> <fps> <scale> [t0 t1]   (scale 1 = 1280x720, 1.5 = 1920x1080)
// also: node render.js --stills t1,t2,...  -> work/still_<t>.png
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const dir = __dirname, url = 'file://' + path.join(dir, 'film.html');
(async () => {
  const args = process.argv.slice(2);
  const stills = args[0] === '--stills';
  const scale = stills ? 1 : +args[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: scale });
  await p.goto(url); await p.evaluate(() => document.fonts.ready);
  const total = await p.evaluate(() => window.TOTAL);
  fs.mkdirSync(path.join(dir, 'work'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'work/events.json'), JSON.stringify({ total, events: await p.evaluate(() => window.EVENTS) }));
  if (stills) {
    for (const t of args[1].split(',').map(Number)) {
      await p.evaluate(t => window.render(t), t);
      await p.screenshot({ path: path.join(dir, `work/still_${t}.png`) });
    }
    await b.close(); return;
  }
  const out = args[0], fps = +args[1];
  const t0 = args[3] ? +args[3] : 0, t1 = args[4] ? +args[4] : total;
  const n = Math.round((t1 - t0) * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const started = Date.now();
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => window.render(t), t0 + i / fps);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 500 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  console.log('done', out, n, 'frames', ((Date.now() - started) / 1000).toFixed(0) + 's');
})();
