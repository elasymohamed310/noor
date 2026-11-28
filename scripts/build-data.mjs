// Extracts the embedded data from the original single-file noor.html and
// writes clean JSON assets + the adhan mp3 into public/.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const srcPath = process.argv[2] ?? path.join(root, 'tools-source/noor.html');
const src = fs.readFileSync(srcPath, 'utf8');

const readConst = (name) => {
  const m = new RegExp(`const ${name}="([^"]+)"`).exec(src);
  if (!m) throw new Error(`missing const ${name}`);
  return m[1];
};
const gunzipJson = (name) =>
  JSON.parse(zlib.gunzipSync(Buffer.from(readConst(name), 'base64')).toString('utf8'));
const gunzipText = (name) =>
  zlib.gunzipSync(Buffer.from(readConst(name), 'base64')).toString('utf8');

function toJson(literal) {
  // JS array literal with single quotes -> JSON
  let res = '', i = 0, inStr = false, quote = '';
  while (i < literal.length) {
    const c = literal[i];
    if (inStr) {
      if (c === '\\') { res += literal.slice(i, i + 2); i += 2; continue; }
      if (c === quote) { res += '"'; inStr = false; i++; continue; }
      if (c === '"') res += '\\"';
      else res += c;
      i++;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; inStr = true; res += '"'; i++; continue; }
    res += c; i++;
  }
  return res;
}

function readArrayLiteral(startMarker) {
  const start = src.indexOf(startMarker);
  if (start < 0) throw new Error(`missing ${startMarker}`);
  let i = src.indexOf('[', start);
  let depth = 0, inStr = false, esc = false, quote = '"';
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === quote) inStr = false;
      continue;
    }
    if (c === '"' || c === "'") { inStr = true; quote = c; }
    else if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) return JSON.parse(toJson(src.slice(i, j + 1))); }
  }
  throw new Error('unbalanced array');
}

const out = (...p) => { const d = path.join(root, 'public', ...p); fs.mkdirSync(path.dirname(d), { recursive: true }); return d; };
const write = (file, data) => fs.writeFileSync(file, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));

// ---------- Quran ----------
const quranRaw = gunzipJson('GZ_QURAN'); // { s: [[name, type, [ayahs]]] }
const typeMap = { Meccan: 'مكية', Medinan: 'مدنية' };

// Some surahs carry the basmala inside ayah 1 in the source data; the app draws
// it as a separate header, so strip it there (surah 1 and 9 are untouched).
const NORM_STRIP = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
function stripBasmalaPrefix(raw) {
  let norm = '';
  const map = [];
  for (let i = 0; i < raw.length; i++) {
    let c = raw[i].replace(NORM_STRIP, '');
    if (!c) continue;
    if ('أإآٱ'.includes(c)) c = 'ا';
    if (c === 'ى') c = 'ي';
    if (c === 'ة') c = 'ه';
    if (!/[\u0621-\u064A\s]/.test(c)) continue;
    if (/\s/.test(c)) {
      if (norm.endsWith(' ')) continue;
      c = ' ';
    }
    norm += c;
    map.push(i);
  }
  const target = 'بسم الله الرحمن الرحيم';
  if (!norm.startsWith(target)) return raw;
  const endIdx = map[target.length] ?? raw.length;
  return raw.slice(endIdx).trim();
}

const surahs = quranRaw.s.map(([name, type, ayahs], idx) => ({
  n: idx + 1,
  name,
  type: typeMap[type] ?? type,
  ayahs: idx === 0 ? ayahs : [stripBasmalaPrefix(ayahs[0]), ...ayahs.slice(1)],
}));
let ayahTotal = 0;
surahs.forEach((s) => (ayahTotal += s.ayahs.length));
const offsets = []; // offsets[n-1] = global ayah number of surah n ayah 1
let acc = 0;
for (const s of surahs) { offsets.push(acc); acc += s.ayahs.length; }

write(out('data/quran.json'), { surahs });

// ---------- Tafsir: Al-Muntakhab ----------
// rows are [fromGlobalAyah, toGlobalAyah, text]; the first row covering an ayah wins.
const mont = gunzipJson('GZ_MONT');
const surahIndexForAyah = (g) => {
  let idx = 0;
  for (let k = 0; k < surahs.length; k++) if (g > offsets[k]) idx = k;
  return idx;
};
const montBySurah = new Map();
for (const [from, to, text] of mont) {
  for (let g = from; g <= to; g++) {
    const idx = surahIndexForAyah(g);
    const s = surahs[idx];
    const ayahNo = g - offsets[idx];
    const m = montBySurah.get(s.n) ?? {};
    if (!(ayahNo in m)) m[ayahNo] = String(text).trim();
    montBySurah.set(s.n, m);
  }
}
for (const s of surahs) {
  write(out(`data/tafsir/muntakhab/surah-${String(s.n).padStart(3, '0')}.json`), montBySurah.get(s.n) ?? {});
}

// ---------- Tafsir: Al-Wasit (line per ayah, global order) ----------
const wasitLines = gunzipText('GZ_WASIT').split('\n');
const wasitBySurah = new Map();
let wasitEmpty = 0;
wasitLines.forEach((line, i) => {
  const globalAyah = i + 1;
  let surahNo = 1;
  for (let k = surahs.length - 1; k >= 0; k--) {
    if (offsets[k] < globalAyah) { surahNo = k + 1; break; }
  }
  const text = line.trim();
  const m = wasitBySurah.get(surahNo) ?? {};
  if (text) m[globalAyah - offsets[surahNo - 1]] = text;
  else wasitEmpty++;
  wasitBySurah.set(surahNo, m);
});
for (const s of surahs) {
  write(out(`data/tafsir/wasit/surah-${String(s.n).padStart(3, '0')}.json`), wasitBySurah.get(s.n) ?? {});
}

// ---------- Adhkar + cities ----------
const adhkar = readArrayLiteral('const ADHKAR=');
write(out('data/adhkar.json'), adhkar);
const cities = readArrayLiteral('const CITIES=').map(([name, lat, lng]) => ({ name, lat, lng }));
write(out('data/cities.json'), cities);

// ---------- Adhan audio ----------
const adhanB64 = readConst('ADHAN_B64');
write(out('audio/adhan-tobar.mp3'), Buffer.from(adhanB64, 'base64'));

// ---------- Report ----------
const muntakhabCount = mont.length;const report = {
  surahs: surahs.length,
  ayahs: ayahTotal,
  muntakhabEntries: mont.length,
  muntakhabCoveredAyahs: [...montBySurah.values()].reduce((a, m) => a + Object.keys(m).length, 0),
  muntakhabCoverage: +((muntakhabCount / ayahTotal) * 100).toFixed(1),
  wasitAyahsWithText: ayahTotal - wasitEmpty,
  wasitEmpty,
  adhkarSections: adhkar.length,
  adhkarItems: adhkar.reduce((a, s) => a + s.items.length, 0),
  cities: cities.length,
  adhanBytes: Buffer.from(adhanB64, 'base64').length,
};
write(out('data/manifest.json'), report);
console.log(JSON.stringify(report, null, 2));
console.log('surahs with no muntakhab at all:', surahs.filter((s) => !montBySurah.has(s.n)).map((s) => s.n).join(',') || 'none');
