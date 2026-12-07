import { describe, expect, it } from 'vitest';
import { mushafUrls, offlineLabel, tafsirUrls } from './offlineData';

describe('offline data files', () => {
  it('lists one file per edition per surah, zero padded to three digits', () => {
    const urls = tafsirUrls(['muntakhab', 'muyassar', 'wasit']);
    expect(urls).toHaveLength(342);
    expect(urls[0]).toContain('tafsir/muntakhab/surah-001.json');
    expect(urls[1]).toContain('tafsir/muntakhab/surah-002.json');
    expect(urls[113]).toContain('tafsir/muntakhab/surah-114.json');
    expect(urls[114]).toContain('tafsir/muyassar/surah-001.json');
    expect(new Set(urls).size).toBe(342);
  });

  it('asks for the single layout file the mushaf needs', () => {
    const urls = mushafUrls();
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain('data/mushaf.json');
  });

  it('says the count in words, never a bare Arabic-Indic zero', () => {
    expect(offlineLabel(0, 342)).toBe('مش محمّل أوفلاين');
    expect(offlineLabel(0, 342)).not.toContain('٠');
    expect(offlineLabel(342, 342)).toBe('محفوظ أوفلاين كله');
    expect(offlineLabel(1, 1)).toBe('محفوظ أوفلاين كله');
    expect(offlineLabel(120, 342)).toBe('محفوظ ١٢٠ من ٣٤٢');
    expect(offlineLabel(0, 0)).toBe('مفيش ملفات');
  });
});
