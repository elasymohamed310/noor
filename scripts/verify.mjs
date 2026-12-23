import fs from 'node:fs';
import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const quran = read('public/data/quran.json');
const report = {};

const stripMarks = (s) =>
  s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u06DD\u06DE\u06E9\u06DE\u08F0-\u08F2]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ؤئ]/g, 'ي')
    .replace(/[^\u0621-\u064A\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// ---------- 1) Quran text vs an independent source ----------
const remote = await fetch('https://api.alquran.cloud/v1/quran/quran-uthmani').then((r) => r.json());
const remoteSurahs = remote.data.surahs;
const canonCounts = remoteSurahs.map((s) => s.ayahs.length);
const localCounts = quran.surahs.map((s) => s.ayahs.length);
const countMismatch = quran.surahs
  .map((s, i) => ({ surah: s.n, local: s.ayahs.length, canonical: canonCounts[i] }))
  .filter((x) => x.local !== x.canonical);

let compared = 0;
let identical = 0;
const textDiffs = [];
for (let i = 0; i < quran.surahs.length; i++) {
  const local = quran.surahs[i];
  const ref = remoteSurahs[i];
  for (let j = 0; j < local.ayahs.length; j++) {
    const refAyah = ref.ayahs[j];
    if (!refAyah) continue;
    compared++;
    const a = stripMarks(local.ayahs[j]);
    const b = stripMarks(refAyah.text);
    if (a === b) identical++;
    else if (textDiffs.length < 12)
      textDiffs.push({
        ref: `${local.n}:${j + 1}`,
        local: local.ayahs[j].slice(0, 70),
        remote: refAyah.text.slice(0, 70),
        wordDelta: a.split(' ').length - b.split(' ').length,
      });
  }
}

report.quran = {
  surahs: quran.surahs.length,
  ayahs: quran.surahs.reduce((a, s) => a + s.ayahs.length, 0),
  canonicalAyahs: canonCounts.reduce((a, b) => a + b, 0),
  surahCountMismatches: countMismatch,
  comparedAyahs: compared,
  identicalAfterNormalization: identical,
  textDiffCount: compared - identical,
  sampleDiffs: textDiffs,
};

// ---------- 2) Prayer times vs official Egyptian table ----------
const methods = { egyptian: CalculationMethod.Egyptian() };
const official = [
  { city: 'القاهرة', lat: 30.0444, lng: 31.2357, fajr: '04:59', sunrise: '06:31', dhuhr: '11:43', asr: '14:35', maghrib: '16:55', isha: '18:17', src: 'dar-alifta.org' },
  { city: 'الإسكندرية', lat: 31.2001, lng: 29.9187, fajr: '05:06', sunrise: '06:38', dhuhr: '11:48', asr: '14:39', maghrib: '16:58', isha: '18:21', src: 'gate.ahram.org.eg' },
  { city: 'أسوان', lat: 24.0889, lng: 32.8998, fajr: '04:46', sunrise: '06:12', dhuhr: '11:36', asr: '14:39', maghrib: '17:00', isha: '18:18', src: 'gate.ahram.org.eg' },
  { city: 'مرسى مطروح', lat: 31.3543, lng: 27.2373, fajr: '05:17', sunrise: '06:50', dhuhr: '11:59', asr: '14:49', maghrib: '17:08', isha: '18:31', src: 'gate.ahram.org.eg' },
];
const day = new Date('2026-11-28T12:00:00+02:00');
const hhmm = (d) => d.toTimeString().slice(0, 5);
report.prayerTimes = official.map((o) => {
  const pt = new PrayerTimes(new Coordinates(o.lat, o.lng), day, methods.egyptian);
  const ours = {
    fajr: hhmm(pt.fajr),
    sunrise: hhmm(pt.sunrise),
    dhuhr: hhmm(pt.dhuhr),
    asr: hhmm(pt.asr),
    maghrib: hhmm(pt.maghrib),
    isha: hhmm(pt.isha),
  };
  const diff = Object.fromEntries(
    Object.keys(ours).map((k) => {
      const [oh, om] = ours[k].split(':').map(Number);
      const [rh, rm] = o[k].split(':').map(Number);
      return [k, oh * 60 + om - (rh * 60 + rm)];
    }),
  );
  return { city: o.city, source: o.src, ours, official: { fajr: o.fajr, sunrise: o.sunrise, dhuhr: o.dhuhr, asr: o.asr, maghrib: o.maghrib, isha: o.isha }, diffMinutes: diff };
});

// ---------- 3) Qibla bearings ----------
const KAABA = { lat: 21.4225, lng: 39.8262 };
const bearing = (lat, lng) => {
  const rad = (d) => (d * Math.PI) / 180;
  const p1 = rad(lat);
  const p2 = rad(KAABA.lat);
  const dl = rad(KAABA.lng - lng);
  return (((Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * 180) / Math.PI) + 360) % 360;
};
report.qibla = {
  cairo: +bearing(30.0444, 31.2357).toFixed(2),
  alexandria: +bearing(31.2001, 29.9187).toFixed(2),
  aswan: +bearing(24.0889, 32.8998).toFixed(2),
  makkah: +bearing(21.4225, 39.8262).toFixed(2),
  newYork: +bearing(40.7128, -74.006).toFixed(2),
};

// ---------- 4) Adhkar integrity ----------
const adhkar = read('public/data/adhkar.json');
const items = adhkar.flatMap((s) => s.items);
report.adhkar = {
  sections: adhkar.length,
  items: items.length,
  emptyTexts: items.filter((i) => !i.x || !i.x.trim()).length,
  badCounts: items.filter((i) => !(i.r >= 1)).length,
  htmlTags: items.filter((i) => /<[a-z/]/i.test(i.x)).length,
  sectionCounts: adhkar.map((s) => ({ title: s.t, items: s.items.length })),
};

// ---------- 5) Tafsir mapping spot checks ----------
const tafsirCheck = (edition, surah, ayah, keywords) => {
  const file = read(`public/data/tafsir/${edition}/surah-${String(surah).padStart(3, '0')}.json`);
  const text = file[ayah] ?? '';
  return {
    edition,
    ref: `${surah}:${ayah}`,
    present: Boolean(text),
    length: text.length,
    keywordsFound: keywords.filter((k) => text.includes(k)),
    keywordsMissing: keywords.filter((k) => !text.includes(k)),
  };
};
report.tafsir = [
  tafsirCheck('muntakhab', 2, 255, ['الكرسى', 'الكرسي']),
  tafsirCheck('wasit', 2, 255, ['الكرسى', 'الكرسي']),
  tafsirCheck('muyassar', 2, 255, ['الكرسي', 'الكرسى']),
  tafsirCheck('muntakhab', 1, 1, ['باسم الله', 'الله']),
  tafsirCheck('wasit', 112, 1, ['قل', 'أحد']),
  tafsirCheck('muyassar', 18, 10, ['الكهف', 'الفتية']),
];

// ---------- 6) Wasit line alignment (needs the git-ignored tools-source/noor.html; skipped when absent) ----------
const sourceHtml = new URL('../tools-source/noor.html', import.meta.url);
if (fs.existsSync(sourceHtml)) {
  const wasitLines = (await import('node:zlib')).gunzipSync(
    Buffer.from(/const GZ_WASIT="([^"]+)"/.exec(fs.readFileSync(sourceHtml, 'utf8'))[1], 'base64'),
  ).toString('utf8').split('\n');
  const offsets = [];
  let acc = 0;
  for (const s of quran.surahs) { offsets.push(acc); acc += s.ayahs.length; }
  report.wasitAlignment = {
    lines: wasitLines.length,
    expectedLines: acc,
    surah2Ayah1: wasitLines[offsets[1]].slice(0, 60),
    surah112Ayah1: wasitLines[offsets[111]].slice(0, 60),
    surah114Ayah1: wasitLines[offsets[113]].slice(0, 60),
  };
} else {
  report.wasitAlignment = 'skipped: tools-source/noor.html is not in the repo';
}

console.log(JSON.stringify(report, null, 2));
