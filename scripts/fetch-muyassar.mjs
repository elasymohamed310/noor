// Downloads Tafsir al-Muyassar (quran.com resource 16) chapter by chapter
// and writes public/data/tafsir/muyassar/surah-XXX.json  { ayah: text }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'public/data/tafsir/muyassar');
fs.mkdirSync(outDir, { recursive: true });

const stripHtml = (html) =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .trim();

const getJson = async (url) => {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }
};

const fetchChapter = async (n) => {
  const map = {};
  let page = 1;
  for (;;) {
    const url = `https://api.quran.com/api/v4/tafsirs/16/by_chapter/${n}?per_page=50&page=${page}`;
    const data = await getJson(url);
    for (const t of data.tafsirs ?? []) {
      const [, ayah] = t.verse_key.split(':').map(Number);
      const text = stripHtml(t.text ?? '');
      if (text) map[ayah] = text;
    }
    if (!data.pagination?.next_page) break;
    page = data.pagination.next_page;
  }
  return map;
};

const results = new Map();
const queue = Array.from({ length: 114 }, (_, i) => i + 1);
const workers = Array.from({ length: 5 }, async () => {
  while (queue.length) {
    const n = queue.shift();
    results.set(n, await fetchChapter(n));
  }
});
await Promise.all(workers);

let total = 0;
for (const [n, map] of results) {
  total += Object.keys(map).length;
  fs.writeFileSync(path.join(outDir, `surah-${String(n).padStart(3, '0')}.json`), JSON.stringify(map));
}
console.log(JSON.stringify({ chapters: results.size, ayahsWithTafsir: total }));
