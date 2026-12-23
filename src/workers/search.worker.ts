/// <reference lib="webworker" />
import { normalizeArabic, queryWords } from '../lib/arabic';
import type { QuranData, SearchHit } from '../types';

interface IndexEntry {
  surah: number;
  ayah: number;
  text: string;
  norm: string;
}

let index: IndexEntry[] = [];
let names: string[] = [];

self.addEventListener('message', (event: MessageEvent) => {
  const message = event.data as
    | { type: 'init'; data: QuranData }
    | { type: 'search'; id: number; query: string; limit?: number };

  if (message.type === 'init') {
    names = message.data.surahs.map((s) => s.name);
    index = [];
    for (const surah of message.data.surahs) {
      for (let i = 0; i < surah.ayahs.length; i++) {
        index.push({
          surah: surah.n,
          ayah: i + 1,
          text: surah.ayahs[i],
          norm: normalizeArabic(surah.ayahs[i]),
        });
      }
    }
    self.postMessage({ type: 'ready', count: index.length });
    return;
  }

  if (message.type === 'search') {
    const words = queryWords(message.query);
    if (!words.length) {
      self.postMessage({ type: 'results', id: message.id, hits: [] });
      return;
    }
    const hits: SearchHit[] = [];
    for (const entry of index) {
      let score = 0;
      let matchedAll = true;
      for (const word of words) {
        const occurrences = entry.norm.split(word).length - 1;
        if (!occurrences) {
          matchedAll = false;
          break;
        }
        score += occurrences;
      }
      if (!matchedAll) continue;
      // whole-word matches rank higher than substrings
      if (words.every((w) => ` ${entry.norm} `.includes(` ${w} `))) score += 5;
      hits.push({
        surah: entry.surah,
        surahName: names[entry.surah - 1] ?? '',
        ayah: entry.ayah,
        text: entry.text,
        score,
      });
    }
    hits.sort((a, b) => b.score - a.score || a.surah - b.surah || a.ayah - b.ayah);
    self.postMessage({
      type: 'results',
      id: message.id,
      hits: hits.slice(0, message.limit ?? 60),
      total: hits.length,
    });
  }
});

export {};
