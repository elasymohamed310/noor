// Verifies the share-as-image flow: long-press an ayah, tap شارك, capture the generated PNG.
// usage: node scripts/share-test.mjs [--route /surah/2] [--out /downloads/noor-shots/p4-share.png]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const baseUrl = getArg('--url', 'http://localhost:4173');
const route = getArg('--route', '/quran/2');
const out = getArg('--out', '/downloads/noor-shots/p4-share.png');
const port = Number(getArg('--port', '9223'));
const index = Number(getArg('--index', '1'));
const width = 390;
const height = 844;

const profile = fs.mkdtempSync('/tmp/chrome-share-');
const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--disable-dev-shm-usage',
    '--font-render-hinting=none',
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
    const a = msg.params.args.map((x) => x.value ?? x.description ?? '').join(' ');
    if (msg.params.type === 'error' || msg.params.type === 'warning') console.log('CONSOLE:', String(a).slice(0, 800));
  }
  if (msg.method === 'Runtime.exceptionThrown' || msg.method === 'Log.entryAdded') {
    console.log('PAGE:', JSON.stringify(msg.params).slice(0, 600));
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
await S('Log.enable');
await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
await S('Emulation.setTouchEmulationEnabled', { enabled: true });

const evalJs = async (expression) => {
  const { result } = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return result?.value;
};

await S('Page.navigate', { url: `${baseUrl}/#/` });
await sleep(1200);
await evalJs(`localStorage.removeItem('noor-settings')`);
await S('Page.navigate', { url: `${baseUrl}/#${route}` });
await sleep(2800);

await evalJs(`(() => {
  window.__blob = null;
  URL.createObjectURL = (b) => { window.__blob = b; return 'blob:stub'; };
  HTMLAnchorElement.prototype.click = function () {};
  return true;
})()`);

console.log('url:', await evalJs(`location.href`));
console.log('root:', await evalJs(`document.getElementById('root')?.innerHTML.slice(0,120)`));
console.log('debug:', await evalJs(`document.body.innerText.slice(0, 160)`));
console.log('has p.select-none:', await evalJs(`!!document.querySelector('p.select-none')`));
console.log('ps:', await evalJs(`[...document.querySelectorAll('p')].map(p=>p.className).slice(0,6).join(' | ')`));

const pressed = await evalJs(`(() => {
  const p = document.querySelector('p.select-none');
  if (!p) return 'no-ayah';
  const el = p.querySelectorAll(':scope > span > span')[${index} - 1];
  if (!el) return 'no-span';
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  return 'ok';
})()`);
console.log('press:', pressed);
await sleep(750);
await evalJs(`(() => {
  const el = document.querySelectorAll('p.select-none :scope > span > span')[${index} - 1];
  el && el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  return true;
})()`);
await sleep(500);

const menu = await evalJs(`document.body.innerText.includes('اسمع الآية')`);
console.log('menu open:', menu);

const clicked = await evalJs(`(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'شارك');
  if (!b) return 'no-share-button';
  b.click();
  return 'clicked';
})()`);
console.log('share:', clicked);
await sleep(2600);

const b64 = await evalJs(`(async () => {
  const b = window.__blob;
  if (!b) return null;
  const buf = new Uint8Array(await b.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
  return btoa(s);
})()`);

if (!b64) {
  console.log('NO IMAGE PRODUCED');
} else {
  fs.writeFileSync(out, Buffer.from(b64, 'base64'));
  console.log(`image -> ${out} (${Math.round(Buffer.from(b64, 'base64').length / 1024)} KB)`);
}

ws.close();
chrome.kill('SIGTERM');
await sleep(300);
fs.rmSync(profile, { recursive: true, force: true });
