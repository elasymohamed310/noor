// Verifies the PWA: service worker registration, manifest, and that the app
// still loads after a reload with the network switched off.
// usage: node scripts/pwa-test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const baseUrl = process.argv.includes('--url')
  ? process.argv[process.argv.indexOf('--url') + 1]
  : 'http://localhost:4173';
const port = 9225;

const profile = fs.mkdtempSync('/tmp/chrome-pwa-');
const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--disable-dev-shm-usage',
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

const ws = new WebSocket(await waitForDevtools());
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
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

const evalJs = async (expression) => {
  const { result } = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return result?.value;
};

await S('Page.navigate', { url: `${baseUrl}/#/` });
await sleep(3500);

console.log('manifest link:', await evalJs(`document.querySelector('link[rel=manifest]')?.href || 'none'`));
console.log(
  'manifest body:',
  await evalJs(`(async () => {
    const href = document.querySelector('link[rel=manifest]')?.href;
    if (!href) return 'no manifest';
    const res = await fetch(href);
    const json = await res.json();
    return [json.name, json.short_name, json.display, (json.icons || []).length + ' icons'].join(' | ');
  })()`),
);

for (let i = 0; i < 20; i++) {
  const controlled = await evalJs(`!!navigator.serviceWorker?.controller`);
  if (controlled) break;
  await sleep(500);
}
console.log('sw registered:', await evalJs(`(await navigator.serviceWorker.getRegistrations()).length`));
console.log('sw controlling:', await evalJs(`!!navigator.serviceWorker.controller`));
console.log(
  'cache names:',
  await evalJs(`(async () => (await caches.keys()).join(','))()`),
);

// reload with the network off
await S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await S('Page.navigate', { url: `${baseUrl}/#/adhkar` });
await sleep(3000);
console.log('offline reload shows app:', await evalJs(`document.body.innerText.includes('نور')`));
console.log('offline reload ayah/adhkar text:', await evalJs(`document.body.innerText.length > 200`));

ws.close();
chrome.kill('SIGTERM');
await sleep(300);
fs.rmSync(profile, { recursive: true, force: true });
