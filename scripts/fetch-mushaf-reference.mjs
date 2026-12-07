// One-off: caches the reference Madani mushaf line dataset (zonetecde/mushaf-layout, QPC2)
// page by page, for cross-checking the page/line structure built from the Quran.com API.
import fs from 'node:fs';
import path from 'node:path';

const outDir = '/tmp/mushaf-ref';
fs.mkdirSync(outDir, { recursive: true });
const queue = Array.from({ length: 604 }, (_, i) => i + 1);

async function worker() {
  for (;;) {
    const p = queue.shift();
    if (!p) return;
    const file = path.join(outDir, `${p}.json`);
    if (fs.existsSync(file)) continue;
    const n = String(p).padStart(3, '0');
    const url = `https://raw.githubusercontent.com/zonetecde/mushaf-layout/v2/mushaf/QPC2/page-${n}.json`;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        fs.writeFileSync(file, await res.text());
        break;
      } catch (err) {
        if (attempt === 3) console.error('failed', p, err.message);
        else await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
}
await Promise.all(Array.from({ length: 10 }, worker));
console.log('cached', fs.readdirSync(outDir).length);
