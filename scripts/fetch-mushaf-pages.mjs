// One-off fetch of the Madani mushaf page layout (page / line / word positions) from the
// public Quran.com v4 API. Writes one cached JSON per page under .cache/mushaf-pages/ so the
// layout build can be re-run offline.
//
// The API carries three line systems per word: `line_number` (its default), `line_v1` (QPC1)
// and `line_v2` (QPC2). Noor renders the QPC2 edition, so `v2_page` / `line_v2` are stored.
//
// Usage: node scripts/fetch-mushaf-pages.mjs [fromPage] [toPage]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cacheDir = path.resolve(here, '..', '.cache', 'mushaf-pages');
fs.mkdirSync(cacheDir, { recursive: true });

const from = Number(process.argv[2] || 1);
const to = Number(process.argv[3] || 604);

const API = 'https://api.quran.com/api/v4/verses/by_page';
const WORD_FIELDS = 'text_uthmani,v1_page,line_v1,v2_page,line_v2';

async function fetchPage(page) {
  const verses = [];
  let p = 1;
  for (;;) {
    const url = `${API}/${page}?words=true&word_fields=${WORD_FIELDS}&per_page=50&page=${p}`;
    const res = await fetch(url, { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`page ${page} -> HTTP ${res.status}`);
    const body = await res.json();
    verses.push(...body.verses);
    const pg = body.pagination || {};
    if (!pg.next_page) break;
    p = pg.next_page;
  }
  return verses.map((v) => ({
    key: v.verse_key,
    page: v.page_number,
    juz: v.juz_number,
    hizb: v.hizb_number,
    sajdah: v.sajdah_number ?? null,
    words: v.words.map((w) => ({
      p: w.position,
      line: w.line_v2 ?? w.line_number,
      page: w.v2_page ?? w.page_number,
      type: w.char_type_name,
      text: w.text_uthmani,
    })),
  }));
}

async function worker(queue) {
  for (;;) {
    const page = queue.shift();
    if (page === undefined) return;
    const file = path.join(cacheDir, `${page}.json`);
    if (fs.existsSync(file)) continue;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const verses = await fetchPage(page);
        fs.writeFileSync(file, JSON.stringify(verses));
        break;
      } catch (err) {
        if (attempt === 4) {
          console.error(`FAILED page ${page}: ${err.message}`);
          fs.writeFileSync(path.join(cacheDir, `${page}.error`), String(err.message));
        } else {
          await new Promise((r) => setTimeout(r, 500 * attempt));
        }
      }
    }
    if (page % 100 === 0) console.log(`done ${page}`);
  }
}

const queue = [];
for (let p = from; p <= to; p++) queue.push(p);
await Promise.all(Array.from({ length: 8 }, () => worker(queue)));
const files = fs.readdirSync(cacheDir);
console.log(
  `finished, cached=${files.filter((f) => f.endsWith('.json')).length}, errors=${files.filter((f) => f.endsWith('.error')).length}`,
);
