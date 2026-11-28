// Screenshots a built app through the Chrome DevTools Protocol.
// usage: node scripts/shoot.mjs --url http://localhost:4173 --out /downloads/shots --shot home / --shot dark /#/ --theme dark
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const baseUrl = getArg('--url', 'http://localhost:4173');
const outDir = getArg('--out', '/tmp/shots');
const port = Number(getArg('--port', '9222'));
const width = Number(getArg('--width', '390'));
const height = Number(getArg('--height', '844'));
const scrollY = Number(getArg('--scroll', '0'));
const evalJs = getArg('--eval', '');
fs.mkdirSync(outDir, { recursive: true });

const shots = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--shot') {
    const name = args[i + 1];
    const route = args[i + 2] ?? '/';
    let theme = null;
    const t = args.indexOf('--theme', i);
    if (t > 0 && t < i + 4) theme = args[t + 1];
    shots.push({ name, route, theme });
    i += 2;
  }
}

const profile = fs.mkdtempSync('/tmp/chrome-shot-');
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
  { stdio: 'ignore', env: { ...process.env, TZ: process.env.SHOT_TZ || 'Africa/Cairo' } },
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
await S('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 2,
  mobile: true,
});
await S('Emulation.setTouchEmulationEnabled', { enabled: true });

for (const shot of shots) {
  const url = new URL(shot.route.replace(/^\/?#?/, '/'), baseUrl);
  const target = `${baseUrl}/#${shot.route.startsWith('/') ? shot.route : '/' + shot.route}`;

  // warm the origin so localStorage can be set for the right host
  await S('Page.navigate', { url: `${baseUrl}/#/` });
  await sleep(1200);

  if (shot.theme) {
    await S('Runtime.evaluate', {
      expression: `localStorage.setItem('noor-settings', JSON.stringify({state:{theme:'${shot.theme}'},version:1}));`,
    });
  } else {
    await S('Runtime.evaluate', { expression: `localStorage.removeItem('noor-settings');` });
  }

  const bust = `?shot=${Date.now()}`;
  const withBust = target.replace(baseUrl, baseUrl + '/' + bust);
  await S('Page.navigate', { url: withBust });
  await sleep(2600);
  if (scrollY) {
    await S('Runtime.evaluate', { expression: 'window.scrollTo(0, ' + scrollY + ')' });
    await sleep(500);
  }

  if (evalJs) {
    await S('Runtime.evaluate', { expression: evalJs });
    await sleep(1400);
  }

  const { data } = await S('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const file = path.join(outDir, `${shot.name}.png`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`${shot.name} -> ${file}`);
}

ws.close();
chrome.kill('SIGTERM');
await sleep(300);
fs.rmSync(profile, { recursive: true, force: true });
