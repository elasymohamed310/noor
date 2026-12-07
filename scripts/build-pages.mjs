// Regenerates public/data/pages.json from public/data/mushaf.json.
//
// mushaf.json (the printed 604-page layout) is the single source of page and
// juz numbers. pages.json is kept only as a derived mirror for older readers,
// and src/lib/pages.test.ts fails if the two ever disagree.
import { readFileSync, writeFileSync } from 'node:fs';

const mushaf = JSON.parse(readFileSync('public/data/mushaf.json', 'utf8'));
const quran = JSON.parse(readFileSync('public/data/quran.json', 'utf8'));

const page = quran.surahs.map((s) => new Array(s.ayahs.length).fill(1));
const juz = quran.surahs.map((s) => new Array(s.ayahs.length).fill(1));

for (const p of mushaf.pages) {
  for (const line of p.lines) {
    if (!line.length || line[0] !== 't') continue;
    for (let i = 1; i < line.length; i++) {
      const [surah, ayah] = line[i];
      page[surah - 1][ayah - 1] = p.p;
      juz[surah - 1][ayah - 1] = p.juz;
    }
  }
}

const ayahs = page.reduce((n, arr) => n + arr.length, 0);
writeFileSync('public/data/pages.json', JSON.stringify({ page, juz }));
console.log(`pages.json rebuilt from mushaf.json: ${mushaf.pages.length} pages, ${ayahs} ayahs`);
