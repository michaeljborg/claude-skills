// Setup walkthrough: passcode, settings, names, picture, notifications, done.
const { chromium } = require('playwright-core');
const { PNG } = require('pngjs');
const { GIFEncoder, quantize, applyPalette } = require('gifenc');
const fs = require('fs');

const BASE = 'http://localhost:5173/';
const OUT = process.argv[2];
const W = 520, H = 880, OUT_W = 400, FPS = 15;
const PIC = fs.readFileSync(__dirname + '/../portrait.svg');

(async () => {
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  // Fake iPhone push so "Turn on notifications" works in a desktop browser.
  await ctx.addInitScript(() => {
    const sub = { endpoint: 'https://web.push.apple.com/demo', keys: { p256dh: 'p', auth: 'a' } };
    sub.toJSON = () => ({ endpoint: sub.endpoint, keys: sub.keys });
    let perm = 'default';
    window.PushManager = function () {};
    Object.defineProperty(Notification, 'permission', { get: () => perm });
    Notification.requestPermission = async () => (perm = 'granted');
    Object.defineProperty(navigator, 'serviceWorker', { value: { register: async () => {}, addEventListener() {},
      ready: Promise.resolve({ pushManager: { getSubscription: async () => (perm === 'granted' ? sub : null), subscribe: async () => sub } }) } });
  });
  // Pretend server, so nothing real is touched.
  let names = { owner: 'Person 1', partner: 'Person 2' }, hasPic = false;
  await ctx.route('**/api/config', async (r) => {
    if (r.request().method() === 'POST') { const b = r.request().postDataJSON(); names = { owner: b.owner, partner: b.partner }; await new Promise((s) => setTimeout(s, 250)); }
    r.fulfill({ json: names });
  });
  await ctx.route('**/api/picture*', async (r) => {
    if (r.request().method() === 'POST') { hasPic = true; await new Promise((s) => setTimeout(s, 400)); return r.fulfill({ json: { ok: true } }); }
    return hasPic ? r.fulfill({ contentType: 'image/svg+xml', body: PIC }) : r.fulfill({ status: 404 });
  });
  await ctx.route('**/api/subscribe', (r) => r.fulfill({ json: { ok: true } }));
  let chosen = false;
  await ctx.route('**/api/passcode', (r) => { if (r.request().method() === 'POST') chosen = true; r.fulfill({ json: r.request().method() === 'GET' ? { set: chosen } : { ok: true } }); });
  await ctx.route('**/api/count', (r) => r.fulfill({ json: { owner: 0, partner: 0 } }));
  await ctx.route('**/api/key', (r) => r.fulfill({ json: { key: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM' } }));
  await ctx.route('**/__stage.html', (r) => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(__dirname + '/setup-stage.html', 'utf8') }));

  const page = await ctx.newPage();
  await page.goto(BASE + '__stage.html');
  await page.waitForFunction(() => window.ready);
  await page.evaluate(() => document.fonts.ready);
  const app = page.frameLocator('#app');
  const cap = (n, t) => page.evaluate(([n, t]) => window.caption(n, t), [n, t]);
  const tap = async (sel) => {
    const b = await app.locator(sel).boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up();
  };
  const wait = (ms) => page.waitForTimeout(ms);
  const tapStage = async (sel) => {
    const b = await page.locator(sel).boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up();
  };
  await cap('Step 1', 'Open your site in Safari');
  await wait(500);

  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });

  await wait(1000);
  await cap('Step 2', 'Choose a passcode');
  await tap('#code'); await app.locator('#code').pressSequentially('pancakes', { delay: 90 }); await wait(300);
  await tap('#unlock button'); await wait(1200);

  await cap('Step 3', 'Pick who you are');
  await wait(600); await tap('#pickOwner'); await wait(1300);

  await cap('Step 4', 'Set both names');
  await tap('#meName'); await app.locator('#meName').fill(''); await app.locator('#meName').pressSequentially('Sam', { delay: 110 }); await wait(250);
  await tap('#otherName'); await app.locator('#otherName').fill(''); await app.locator('#otherName').pressSequentially('Alex', { delay: 110 }); await wait(300);
  await tap('#namesForm button[type=submit]'); await wait(1600);

  await cap('Step 5', 'Add a picture');
  const chooser = page.waitForEvent('filechooser');
  await tap('#picPick');
  await (await chooser).setFiles({ name: 'us.svg', mimeType: 'image/svg+xml', buffer: PIC });
  await wait(1600);

  await cap('Step 6', 'Tap Share, then Add to Home Screen');
  await tap('#opts'); await wait(700);
  await page.evaluate(() => window.safari(true, false)); await wait(700);
  await tapStage('#shareBtn'); await page.evaluate(() => window.safari(true, true)); await wait(1300);
  await tapStage('#addHome'); await wait(500);
  await page.evaluate(() => window.safari(false, false)); await wait(900);

  await cap('Step 7', 'Open the app, turn on notifications');
  await wait(500); await tap('#opts'); await wait(900);
  await tap('#enable'); await wait(2200);

  await cdp.send('Page.stopScreencast');
  await browser.close();
  fs.writeFileSync(__dirname + '/setup-last.png', Buffer.from(frames.at(-1).data, 'base64'));
  for (const s of [11, 12.3, 14.5]) { const f = frames.find((x) => x.t - frames[0].t >= s) || frames.at(-1); fs.writeFileSync(__dirname + `/setup-${s}.png`, Buffer.from(f.data, 'base64')); }
  let blank = 0; for (const f of frames.slice(5)) { const png = PNG.sync.read(Buffer.from(f.data, 'base64')); let dark = 0;
    for (let x = 100; x < 420; x++) { const i = (48 * png.width + x) * 4; if (png.data[i] < 120) dark++; } if (!dark) blank++; }
  console.log('frames with no caption:', blank);
  console.log('captured', frames.length, 'frames over', (frames.at(-1).t - frames[0].t).toFixed(1), 's');

  const t0 = frames[0].t, end = frames.at(-1).t + 2;
  const gif = GIFEncoder();
  const outH = Math.round(H * OUT_W / W);
  let j = 0, lastIdx = -1, pending = null, count = 0;
  const flush = () => { const pal = quantize(pending, 128); gif.writeFrame(applyPalette(pending, pal), OUT_W, outH, { palette: pal, delay: Math.round(1000 / FPS * count) }); };
  for (let t = t0; t <= end; t += 1 / FPS) {
    while (j + 1 < frames.length && frames[j + 1].t <= t) j++;
    if (j !== lastIdx) { if (pending) flush(); pending = scale(PNG.sync.read(Buffer.from(frames[j].data, 'base64')), OUT_W, outH); count = 1; lastIdx = j; }
    else count++;
  }
  flush(); gif.finish();
  fs.writeFileSync(OUT, gif.bytes());
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1e6).toFixed(2), 'MB');
})();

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
