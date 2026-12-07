// Builds public/data/mushaf.json — the 604-page Madani mushaf layout (15 line slots per page,
// words grouped exactly as printed) from the cached Quran.com v4 page data.
//
// Run:  node scripts/fetch-mushaf-pages.mjs   (once, needs network)
//       node scripts/build-mushaf.mjs         (offline)
//
// Layout source: Quran.com API v4 /verses/by_page — QPC Hafs page and line numbers, and the
// grouping of words into printed lines. The API's own line *numbers* drift by one on a few
// pages (e.g. page 586), so the groups are re-ordered by verse position and re-numbered
// top-down here instead of trusting the index.
// Text source: the same API (`text_uthmani`, Tanzil Uthmani orthography).
// The surah band and basmala rows are not words in that API; they are derived from the
// position of each surah's first ayah: a surah opens on a fresh line, with its band above it
// and the basmala between them — except Al-Fatiha, where the basmala is ayah 1, and At-Tawbah,
// which has none. When the band and basmala would push the page past 15 lines, the band moves
// to the last free line of the page before (as in the print).
//
// scripts/verify-mushaf.mjs checks the result against public/data/quran.json,
// public/data/pages.json and the reference line dataset in .cache/mushaf-ref.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const cacheDir = path.join(root, '.cache', 'mushaf-pages');
const outFile = path.join(root, 'public', 'data', 'mushaf.json');

if (!fs.existsSync(cacheDir)) {
  throw new Error(`missing ${cacheDir} — run scripts/fetch-mushaf-pages.mjs first`);
}

const LINE_COUNT = 15;

// ---- read the cached pages ------------------------------------------------
// Verse data is merged across page responses: a verse that straddles a page boundary is
// returned by either request, and a few appear in only one of them.
const verses = new Map(); // "s:a" -> { s, a, juz, hizb, sajdah, words: Map(position -> word) }
for (let p = 1; p <= 604; p++) {
  const file = path.join(cacheDir, `${p}.json`);
  if (!fs.existsSync(file)) throw new Error(`missing cached page ${p}`);
  for (const v of JSON.parse(fs.readFileSync(file, 'utf8'))) {
    if (!verses.has(v.key)) {
      const [s, a] = v.key.split(':').map(Number);
      verses.set(v.key, { s, a, juz: v.juz, hizb: v.hizb, sajdah: !!v.sajdah, words: new Map() });
    }
    const rec = verses.get(v.key);
    for (const w of v.words) rec.words.set(w.p, w);
  }
}

const pages = new Map(); // p -> { byLine: Map(line -> tokens) }
for (let p = 1; p <= 604; p++) pages.set(p, { byLine: new Map() });

const ordered = [...verses.values()].sort((x, y) => x.s - y.s || x.a - y.a);
for (const v of ordered) {
  const words = [...v.words.values()].sort((x, y) => x.p - y.p);
  const lastWordPos = Math.max(
    0,
    ...words.filter((w) => w.type === 'word').map((w) => w.p),
  );
  let i = 0;
  while (i < words.length) {
    const w = words[i];
    const page = pages.get(w.page);
    if (!page) {
      i++;
      continue;
    }
    const line = w.line;
    if (!page.byLine.has(line)) page.byLine.set(line, []);
    const bucket = page.byLine.get(line);
    if (w.type === 'end') {
      bucket.push({ s: v.s, a: v.a, marker: true });
      i++;
      continue;
    }
    const run = [];
    while (
      i < words.length &&
      words[i].type === 'word' &&
      words[i].line === line &&
      words[i].page === w.page
    ) {
      run.push(words[i]);
      i++;
    }
    const ends = run[run.length - 1].p === lastWordPos;
    bucket.push({ s: v.s, a: v.a, text: run.map((x) => x.text).join(' '), end: ends });
  }
}

for (const [p, page] of pages) {
  const groups = [];
  for (const tokens of page.byLine.values()) {
    const first = tokens.find((t) => !t.marker);
    if (!first) continue;
    groups.push({ first: [first.s, first.a], tokens });
  }
  groups.sort((x, y) => x.first[0] - y.first[0] || x.first[1] - y.first[1]);
  const lead = groups.length ? verses.get(`${groups[0].first[0]}:${groups[0].first[1]}`) : null;
  page.info = {
    juz: lead ? lead.juz : 1,
    hizb: lead ? lead.hizb : 1,
    sajdah: groups.some((g) => verses.get(`${g.first[0]}:${g.first[1]}`)?.sajdah),
  };
  page.groups = groups;
  delete page.byLine;
  pages.set(p, page);
}

// ---- rows each page needs --------------------------------------------------
const hasBasmala = (s) => s !== 1 && s !== 9;

// band rows moved onto the page above: `${page}:${line}` -> surah
const bandOnPage = new Map();

function plan(p) {
  const { groups } = pages.get(p);
  const rows = []; // 'h' | 'b' | 't'
  let prevSurah = null;
  groups.forEach((group, idx) => {
    const [s, a] = group.first;
    // A surah opens a line only on its first ayah, and only once per page.
    const opens = idx === 0 ? a === 1 : s !== prevSurah;
    if (opens) {
      rows.push(['h', s]);
      if (hasBasmala(s)) rows.push(['b']);
    }
    prevSurah = s;
    rows.push(['t', idx]);
  });
  return rows;
}

const plans = new Map();
for (let p = 1; p <= 604; p++) plans.set(p, plan(p));

const overfull = [];
for (let p = 1; p <= 604; p++) {
  const rows = plans.get(p);
  if (rows.length <= LINE_COUNT) continue;
  // Too tall: the surah band that opens this page belongs to the page before, when there is
  // room for it there. Otherwise the page keeps one extra line (the print's grouping differs
  // from the API's on a handful of pages; text is never dropped).
  const firstBand = rows[0] && rows[0][0] === 'h' ? rows[0] : null;
  const prev = plans.get(p - 1);
  if (firstBand && prev && prev.length < LINE_COUNT) {
    bandOnPage.set(`${p - 1}:${LINE_COUNT}`, firstBand[1]);
    prev.push(['h', firstBand[1]]);
    rows.shift();
    if (rows.length > LINE_COUNT) overfull.push([p, rows.length]);
  } else {
    overfull.push([p, rows.length]);
  }
}
if (overfull.length) {
  console.warn(`pages with more than ${LINE_COUNT} rows: ${overfull.map(([p, n]) => `${p}(${n})`).join(', ')}`);
}

// ---- assemble --------------------------------------------------------------
function buildPage(p) {
  const { info, groups } = pages.get(p);
  const rows = plans.get(p);
  const banded = bandOnPage.get(`${p}:${LINE_COUNT}`);
  const lines = [];
  for (const row of rows) {
    if (row[0] === 'h') {
      if (row[1] === banded) continue; // this band is drawn on the page's last line
      lines.push(['h', row[1]]);
      continue;
    }
    if (row[0] === 'b') {
      lines.push(['b']);
      continue;
    }
    const group = groups[row[1]];
    const parts = [];
    for (const t of group.tokens) {
      if (t.marker) {
        const prevPart = parts[parts.length - 1];
        if (prevPart) prevPart[3] = 1;
        continue;
      }
      parts.push([t.s, t.a, t.text, t.end ? 1 : 0]);
    }
    lines.push(['t', ...parts]);
  }
  const target = banded ? LINE_COUNT - 1 : LINE_COUNT;
  if (lines.length > target) {
    // keep the extra lines rather than dropping any text
    if (banded) lines.push(['h', banded]);
    return { p, juz: info.juz, hizb: info.hizb, sajdah: info.sajdah, lines };
  }
  while (lines.length < target) lines.push([]);
  if (banded) lines.push(['h', banded]);
  return { p, juz: info.juz, hizb: info.hizb, sajdah: info.sajdah, lines };
}

const out = [];
for (let p = 1; p <= 604; p++) out.push(buildPage(p));

// The API's per-verse `sajdah` flag misses 22:77 and 96:19, which the print marks with ۩.
// Derive the page flag from the mark in the text, so the page header can never disagree
// with what is printed on the page.
for (const page of out) {
  page.sajdah = page.lines.some(
    (line) => line[0] === 't' && line.slice(1).some((part) => part[2].includes('۩')),
  );
}

const payload = {
  source:
    'Quran.com API v4 (QPC Hafs page/line layout, text_uthmani). Band and basmala rows derived from surah start positions.',
  pages: out,
};
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(payload));

const bytes = fs.statSync(outFile).size;
const ayahs = new Set();
let bands = 0;
let basmalas = 0;
for (const pg of out) {
  for (const line of pg.lines) {
    if (line[0] === 'h') bands++;
    if (line[0] === 'b') basmalas++;
    if (line[0] === 't') for (let i = 1; i < line.length; i++) ayahs.add(`${line[i][0]}:${line[i][1]}`);
  }
}
console.log(`wrote ${outFile} (${(bytes / 1024).toFixed(0)} KB)`);
console.log(`pages=${out.length} ayahs=${ayahs.size} bands=${bands} basmalas=${basmalas}`);
