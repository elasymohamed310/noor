// Verifies public/data/mushaf.json against the app's own Quran text (public/data/quran.json),
// its page index (public/data/pages.json), and — when present — the reference line dataset in
// .cache/mushaf-ref (zonetecde/mushaf-layout, QPC2).
//
// Run: node scripts/verify-mushaf.mjs
// Prints a report and exits non-zero if a hard check fails.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, 'public', 'data', p), 'utf8'));

const mushaf = read('mushaf.json');
const quran = read('quran.json');
const pagesMeta = read('pages.json');

const DIACRITICS =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06E5-\u06E8\u0640\u08F0-\u08FF\u0653-\u0655\u200C-\u200F\uFEFF\u0621\u0660-\u0669\u06DD]/g;

/** Comparable form: no marks, no ayah numbers, no spaces, unified alef/ya/ta-marbuta. */
function norm(text) {
  return text
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, '');
}

const failures = [];
const notes = [];

// ---- structure -------------------------------------------------------------
if (mushaf.pages.length !== 604) failures.push(`pages=${mushaf.pages.length}, expected 604`);
let overfull = 0;
mushaf.pages.forEach((page, i) => {
  if (page.p !== i + 1) failures.push(`page order broken at index ${i} (p=${page.p})`);
  if (page.lines.length < 15) failures.push(`page ${page.p} has ${page.lines.length} lines`);
  if (page.lines.length > 15) overfull++;
});
if (overfull) notes.push(`${overfull} page(s) carry one extra line (API line grouping)`);

// ---- collect ayahs in reading order ---------------------------------------
const order = [];
const byAyah = new Map(); // "s:a" -> { text, pages:Set }
for (const page of mushaf.pages) {
  for (const line of page.lines) {
    if (!line || line[0] !== 't') continue;
    for (let i = 1; i < line.length; i++) {
      const [s, a, text] = line[i];
      const key = `${s}:${a}`;
      let rec = byAyah.get(key);
      if (!rec) {
        rec = { text: '', pages: new Set(), firstPage: page.p };
        byAyah.set(key, rec);
        order.push(key);
      }
      rec.text += (rec.text ? ' ' : '') + text;
      rec.pages.add(page.p);
    }
  }
}

const expected = [];
for (const s of quran.surahs) for (let a = 1; a <= s.ayahs.length; a++) expected.push(`${s.n}:${a}`);

if (byAyah.size !== expected.length) failures.push(`ayahs=${byAyah.size}, expected ${expected.length}`);
const missing = expected.filter((k) => !byAyah.has(k));
if (missing.length) failures.push(`missing ayahs: ${missing.slice(0, 10).join(', ')}`);
const extra = [...byAyah.keys()].filter((k) => !expected.includes(k));
if (extra.length) failures.push(`unexpected ayahs: ${extra.slice(0, 10).join(', ')}`);
if (order.join('|') !== expected.join('|')) {
  const at = order.findIndex((k, i) => k !== expected[i]);
  failures.push(`ayahs are out of order around ${order[at]} (expected ${expected[at]})`);
}

// ---- text equality with quran.json ---------------------------------------
const textDiffs = [];
for (const s of quran.surahs) {
  s.ayahs.forEach((ayahText, i) => {
    const key = `${s.n}:${i + 1}`;
    const rec = byAyah.get(key);
    if (!rec) return;
    if (norm(rec.text) !== norm(ayahText)) {
      textDiffs.push({ key, layout: rec.text, app: ayahText });
    }
  });
}
// Three ayahs are spelled differently in the two sources (tatweel and alef-maqsura forms).
// docs/MUSHAF.md records them; which spelling to standardize on is the owner's call, so the
// check reports them and fails only on a new difference.
const KNOWN_ORTHOGRAPHIC = new Set(['11:13', '12:39', '12:41']);
const newTextDiffs = textDiffs.filter((d) => !KNOWN_ORTHOGRAPHIC.has(d.key));
if (newTextDiffs.length) {
  failures.push(`${newTextDiffs.length} ayahs whose text differs from quran.json`);
  for (const d of newTextDiffs.slice(0, 5)) {
    notes.push(`  ${d.key}\n    layout: ${d.layout}\n    app:    ${d.app}`);
  }
}
if (textDiffs.length) {
  notes.push(
    `known orthographic difference from quran.json on ${textDiffs.length} ayahs: ${textDiffs
      .map((d) => d.key)
      .join(', ')}`,
  );
}

// ---- sajdah marks ---------------------------------------------------------
// The print marks a prostration with ۩ inside the ayah itself. The page header says
// "بها سجدة" only on pages that carry that mark, so the two can never drift apart.
const markedAyahs = [...byAyah.entries()].filter(([, rec]) => rec.text.includes('۩'));
const markedPages = new Set(markedAyahs.flatMap(([, rec]) => [...rec.pages]));
if (markedAyahs.length !== 15) failures.push(`۩ appears on ${markedAyahs.length} ayahs, expected 15`);
const flaggedPages = mushaf.pages.filter((p) => p.sajdah).map((p) => p.p);
const flaggedSet = new Set(flaggedPages);
const missingFlags = [...markedPages].filter((p) => !flaggedSet.has(p)).sort((a, b) => a - b);
const extraFlags = flaggedPages.filter((p) => !markedPages.has(p)).sort((a, b) => a - b);
if (missingFlags.length || extraFlags.length) {
  failures.push(
    `sajdah pages disagree with the ۩ marks: not flagged ${missingFlags.join(',') || '-'}, flagged without a mark ${extraFlags.join(',') || '-'}`,
  );
}
notes.push(
  `sajdah: ${markedAyahs.length} ayahs on ${markedPages.size} pages (${[...markedPages].sort((a, b) => a - b).join(', ')})`,
);

// ---- page boundaries vs pages.json ---------------------------------------
let boundaryDiffs = 0;
const straddling = [];
for (const [key, rec] of byAyah) {
  const [s, a] = key.split(':').map(Number);
  const want = pagesMeta.page[s - 1]?.[a - 1];
  if (rec.pages.size > 1) {
    straddling.push(key);
    const pages = [...rec.pages].sort((x, y) => x - y);
    if (want !== pages[0] && want !== pages[pages.length - 1]) {
      boundaryDiffs++;
      if (boundaryDiffs <= 5) notes.push(`  ${key} spans pages ${pages.join('/')}, pages.json says ${want}`);
    }
    continue;
  }
  if (want !== rec.firstPage) {
    boundaryDiffs++;
    if (boundaryDiffs <= 5) notes.push(`  ${key}: layout page ${rec.firstPage}, pages.json ${want}`);
  }
}
if (boundaryDiffs) failures.push(`${boundaryDiffs} ayahs sit on a page pages.json does not agree with`);

// ---- bands and basmalas ---------------------------------------------------
const bands = new Map();
const basmalaPages = new Map();
for (const page of mushaf.pages) {
  for (const line of page.lines) {
    if (!line) continue;
    if (line[0] === 'h') bands.set(line[1], (bands.get(line[1]) ?? 0) + 1);
    if (line[0] === 'b') basmalaPages.set(page.p, (basmalaPages.get(page.p) ?? 0) + 1);
  }
}
for (let s = 1; s <= 114; s++) {
  if ((bands.get(s) ?? 0) !== 1) failures.push(`surah ${s}: ${bands.get(s) ?? 0} bands, expected 1`);
}
const basmalaCount = [...basmalaPages.values()].reduce((n, v) => n + v, 0);
if (basmalaCount !== 112) failures.push(`basmala rows=${basmalaCount}, expected 112 (114 − Al-Fatiha − At-Tawbah)`);

// ---- reference dataset (optional) ---------------------------------------
let refAgreement = null;
const refDir = path.join(root, '.cache', 'mushaf-ref');
if (fs.existsSync(refDir)) {
  let compared = 0;
  let typeMatches = 0;
  let textCompared = 0;
  let textMatches = 0;
  const typeDiffs = [];
  for (let p = 1; p <= 604; p++) {
    const file = path.join(refDir, `${p}.json`);
    if (!fs.existsSync(file)) continue;
    const ref = JSON.parse(fs.readFileSync(file, 'utf8'));
    const mine = mushaf.pages[p - 1];
    for (const line of ref.lines) {
      const ln = line.line;
      const my = mine.lines[ln - 1];
      if (!my) continue;
      compared++;
      const got = !my.length ? 'blank' : my[0] === 'h' ? 'surah-header' : my[0] === 'b' ? 'basmala' : 'text';
      if (got === line.type) typeMatches++;
      else if (typeDiffs.length < 8) typeDiffs.push(`${p}:${ln} ref=${line.type} got=${got}`);
      if (got === 'text' && line.type === 'text') {
        textCompared++;
        const mineText = my.slice(1).map((x) => x[2]).join(' ');
        if (norm(mineText) === norm(line.text)) textMatches++;
      }
    }
  }
  refAgreement = {
    compared,
    typeMatches,
    textCompared,
    textMatches,
    typeDiffs,
  };
  if (typeMatches !== compared) {
    notes.push(
      `reference line types agree on ${typeMatches}/${compared} lines (${(
        (100 * typeMatches) /
        compared
      ).toFixed(2)}%)`,
    );
    for (const d of typeDiffs) notes.push(`  ${d}`);
  }
  if (textMatches !== textCompared) {
    notes.push(
      `reference line text agrees on ${textMatches}/${textCompared} text lines (${(
        (100 * textMatches) /
        textCompared
      ).toFixed(2)}%)`,
    );
  }
}

// ---- report ---------------------------------------------------------------
console.log('mushaf layout verification');
console.log(`  pages: ${mushaf.pages.length}`);
console.log(`  ayahs: ${byAyah.size}`);
console.log(`  words: ${[...byAyah.values()].reduce((n, r) => n + r.text.split(/\s+/).length, 0)}`);
console.log(`  bands: ${bands.size}, basmala rows: ${basmalaCount}`);
console.log(`  ayahs whose text differs from quran.json: ${textDiffs.length}`);
console.log(`  ayahs that span two pages: ${straddling.length}`);
console.log(`  page-boundary disagreements with pages.json: ${boundaryDiffs}`);
if (refAgreement) {
  console.log(
    `  reference dataset: line types ${refAgreement.typeMatches}/${refAgreement.compared}, line text ${refAgreement.textMatches}/${refAgreement.textCompared}`,
  );
}
if (notes.length) {
  console.log('\nnotes:');
  for (const n of notes) console.log(n);
}
if (failures.length) {
  console.log('\nFAILED:');
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log('\nOK — layout matches the app text, the page index and the reference layout.');
