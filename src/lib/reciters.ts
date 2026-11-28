export interface Reciter {
  id: string;
  name: string;
  dir: string;
  note: string;
}

/** القرّاء الثلاثة المعتمدين، ملفات كل آية على حدة من everyayah.com (بتدعم CORS) */
export const RECITERS: Reciter[] = [
  { id: 'minshawi', name: 'محمد صديق المنشاوي', dir: 'Minshawy_Murattal_128kbps', note: 'مرتّل' },
  { id: 'husary', name: 'محمود خليل الحصري', dir: 'Husary_128kbps', note: 'مرتّل' },
  { id: 'abdulbasit', name: 'عبد الباسط عبد الصمد', dir: 'Abdul_Basit_Murattal_192kbps', note: 'مرتّل' },
];

export const DEFAULT_RECITER = RECITERS[0].id;

export function reciterById(id: string): Reciter {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}

const pad3 = (n: number) => String(n).padStart(3, '0');

export function ayahAudioUrl(reciterId: string, surah: number, ayah: number): string {
  const reciter = reciterById(reciterId);
  return `https://everyayah.com/data/${reciter.dir}/${pad3(surah)}${pad3(ayah)}.mp3`;
}

export function surahAudioUrls(reciterId: string, surah: number, ayahCount: number): string[] {
  return Array.from({ length: ayahCount }, (_, i) => ayahAudioUrl(reciterId, surah, i + 1));
}
