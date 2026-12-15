// Records the demo: three presses (998, 999, 1000), the milestone show, then the leaderboard.
const { chromium } = require('playwright-core');
const { PNG } = require('pngjs');
const { GIFEncoder, quantize, applyPalette } = require('gifenc');
const fs = require('fs');

const URL = 'http://localhost:5173/';
const OUT = process.argv[2];
const W = 900, H = 880;          // stage with two phones
const OUT_W = 560;               // GIF width
const FPS = 15;

(async () => {
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: 'light',
    hasTouch: false, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.route('**/api/bother', async (r) => { await new Promise((s) => setTimeout(s, 150)); r.fulfill({ json: { ok: true, id: 'demo' } }); });
  await page.route('**/api/config', (r) => r.fulfill({ json: { owner: 'Michael', partner: 'Vittoria' } }));
  await page.route('**/api/picture*', (r) => r.fulfill({ contentType: 'image/svg+xml', body: fs.readFileSync(__dirname + '/../portrait.svg') }));
  await page.route('**/__stage.html', (r) => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(__dirname + '/stage.html', 'utf8') }));

  await page.goto(URL);
  await page.evaluate(() => {
    localStorage.setItem('bother-passcode', 'demo');
    localStorage.setItem('notify-prompted', '1');
    localStorage.setItem('bother-count', '41');
  });
  await page.goto(URL + '__stage.html');
  await page.waitForFunction(() => window.ready);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);

  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });

  const box = await page.frameLocator('#sender').locator('#big').boundingBox();
  const tap = async () => { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up(); };
  await page.waitForTimeout(900);
  for (const gap of [1500, 1500, 320, 320, 320]) { await tap(); await page.waitForTimeout(gap); }
  await page.waitForTimeout(1200);
  for (const s of [99]) { const f = frames.at(-1); fs.writeFileSync(__dirname + '/last2.png', Buffer.from(f.data, 'base64')); }
  console.log('captured', frames.length, 'frames over', (frames.at(-1).t - frames[0].t).toFixed(1), 's');

  // Resample to a steady FPS (screencast only sends frames when something changes) and encode.
  const t0 = frames[0].t, end = frames.at(-1).t + 2; // hold the last frame
  const gif = GIFEncoder();
  const outH = Math.round(H * OUT_W / W);
  let j = 0, last = null, lastIdx = -1, hold = 0;
  const step = 1 / FPS;
  const flush = (img, frames) => {
    const palette = quantize(img, 128);
    gif.writeFrame(applyPalette(img, palette), OUT_W, outH, { palette, delay: Math.round(1000 * step * frames) });
  };
  let pending = null, pendingCount = 0;
  for (let t = t0; t <= end; t += step) {
    while (j + 1 < frames.length && frames[j + 1].t <= t) j++;
    if (j !== lastIdx) {
      if (pending) flush(pending, pendingCount);
      pending = scale(PNG.sync.read(Buffer.from(frames[j].data, 'base64')), OUT_W, outH);
      pendingCount = 1; lastIdx = j;
    } else pendingCount++;
  }
  if (pending) flush(pending, pendingCount);
  gif.finish();
  fs.writeFileSync(OUT, gif.bytes());
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1e6).toFixed(2), 'MB');
})();

// Box-filter downscale to RGBA.
function scale(png, w, h) {
  const out = new Uint8Array(w * h * 4), sx = png.width / w, sy = png.height / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let yy = Math.floor(y * sy); yy < Math.floor((y + 1) * sy); yy++)
      for (let xx = Math.floor(x * sx); xx < Math.floor((x + 1) * sx); xx++) {
        const i = (yy * png.width + xx) * 4; r += png.data[i]; g += png.data[i + 1]; b += png.data[i + 2]; n++;
      }
    const o = (y * w + x) * 4; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
  }
  return out;
}
