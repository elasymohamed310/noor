// Verifies the audio player: per-surah download into Cache API, ayah playback,
// highlight, and playback with the network switched off.
// usage: node scripts/audio-test.mjs [--route /quran/112]
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const baseUrl = getArg('--url', 'http://localhost:4173');
const route = getArg('--route', '/quran/112');
const port = Number(getArg('--port', '9224'));
const skipDownload = args.includes('--skip-download');
const outShot = getArg('--out', '/downloads/noor-shots/p5-player.png');

const profile = fs.mkdtempSync('/tmp/chrome-audio-');
const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--disable-dev-shm-usage',
    '--font-render-hinting=none',
    '--autoplay-policy=no-user-gesture-required',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore', env: { ...process.env, TZ: 'Africa/Cairo' } },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDevtools() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return (await res.json()).webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error('chrome devtools did not start');
}

const wsUrl = await waitForDevtools();
const ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.method === 'Runtime.consoleAPICalled') {
    const text = msg.params.args.map((x) => x.value ?? x.description ?? '').join(' ');
    if (text.includes('noor:')) console.log('PAGE LOG:', String(text).slice(0, 200));
  }
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
  }
});

function send(method, params = {}, sessionId) {
  const id = nextId++;
  const payload = { id, method, params };
  if (sessionId) payload.sessionId = sessionId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify(payload));
  });
}

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (method, params) => send(method, params, sessionId);

await S('Page.enable');
await S('Runtime.enable');
await S('Network.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await S('Emulation.setTouchEmulationEnabled', { enabled: true });

const evalJs = async (expression) => {
  const { result } = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return result?.value;
};

const BAR = "document.querySelector('.fixed.inset-x-0.bottom-\\\\[64px\\\\]')";

await S('Page.navigate', { url: `${baseUrl}/#/` });
await sleep(1200);
if (args.includes('--repeat')) {
  await evalJs(`localStorage.setItem('noor-settings', JSON.stringify({ state: { repeat: 3 }, version: 4 }))`);
} else {
  await evalJs(`localStorage.removeItem('noor-settings')`);
}
await S('Page.navigate', { url: `${baseUrl}/?t=${Date.now()}#${route}` });
await sleep(2800);

console.log('page loaded:', await evalJs(`document.body.innerText.length > 80`));
if (!skipDownload) {

// 1) download the surah
console.log(
  'download click:',
  await evalJs(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'حمّل السورة');
    if (!b) return 'missing';
    b.click();
    return 'clicked';
  })()`),
);

for (let i = 0; i < 60; i++) {
  if (await evalJs(`document.body.innerText.includes('محمّلة')`)) break;
  await sleep(500);
}
console.log('downloaded label:', await evalJs(`document.body.innerText.includes('محمّلة')`));
console.log(
  'cache entries:',
  await evalJs(`(async () => {
    const c = await caches.open('noor-audio-v1');
    const keys = await c.keys();
    return keys.length + ' -> ' + keys.map((k) => k.url.split('/').pop()).join(',');
  })()`),
);

}

// 2) play from ayah 1 (trusted mouse click after scrolling the button into view)
const btn = await evalJs(`(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'اسمع');
  if (!b) return null;
  b.scrollIntoView({ block: 'center' });
  const r = b.getBoundingClientRect();
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
})()`);
console.log('listen button:', JSON.stringify(btn));
if (btn) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await S('Input.dispatchMouseEvent', { type, x: btn.x, y: btn.y, button: 'left', clickCount: 1 });
  }
}
await sleep(3500);
console.log('bar:', (await evalJs(`${BAR}?.innerText || 'no-bar'`)).replace(/\n/g, ' | '));
console.log(
  'highlighted ayah:',
  await evalJs(`(() => {
    const spans = [...document.querySelectorAll('p.select-none > span > span')];
    const idx = spans.findIndex((el) => el.className.includes('bg-accent-soft'));
    return idx >= 0 ? Math.floor(idx / 2) + 1 : -1;
  })()`),
);
console.log(
  'audio requests:',
  await evalJs(`(() => {
    const els = performance.getEntriesByType('resource').filter((e) => e.name.includes('everyayah'));
    return els.length ? els.map((e) => e.name.split('/').pop() + ':' + Math.round(e.transferSize / 1024) + 'KB').join(',') : 'none';
  })()`),
);

if (args.includes('--repeat')) {
  console.log('repeat chip active:', await evalJs(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '٣ مرات');
    return b ? b.className.includes('font-semibold') : 'missing';
  })()`));
  await sleep(8000);
  console.log('after 12s with repeat=3 (should still be on ayah 1):', (await evalJs(`${BAR}?.innerText || 'no-bar'`)).split('\n')[0]);
  console.log('dbg:', JSON.stringify(await evalJs(`window.__noorDbg || null`)));
}

// 3) offline: switch the network off and move to the next ayah
await S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await sleep(400);
await evalJs(`(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'الآية اللي بعدها');
  b && b.click();
  return true;
})()`);
await sleep(2500);
console.log('offline next shows ayah 2:', await evalJs(`(${BAR}?.innerText || '').includes('آية ٢')`));
console.log('offline error shown:', await evalJs(`document.body.innerText.includes('مفيش نت')`));
console.log('autoplay blocked:', await evalJs(`document.body.innerText.includes('منع التشغيل')`));

const shot = await S('Page.captureScreenshot', { format: 'png', fromSurface: true });
fs.writeFileSync(outShot, Buffer.from(shot.data, 'base64'));
console.log('shot -> ' + outShot);

ws.close();
chrome.kill('SIGTERM');
await sleep(300);
fs.rmSync(profile, { recursive: true, force: true });
