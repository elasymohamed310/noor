import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// The first visit should not download the mushaf layout (1.6 MB) before the
// reader ever opens the mushaf. It is fetched on demand and cached then.
const config = readFileSync(new URL('../../vite.config.ts', import.meta.url), 'utf8');

describe('first-load precache', () => {
  const globs = config
    .slice(config.indexOf('globPatterns'), config.indexOf('maximumFileSizeToCacheInBytes'))
    .split('\n')
    .filter((line: string) => !line.trim().startsWith('//'))
    .join('\n');

  it('keeps the Quran and adhkar available offline from the first visit', () => {
    for (const file of ['quran', 'adhkar', 'cities']) expect(globs).toContain(file);
  });

  it('leaves the mushaf layout to be fetched on demand', () => {
    expect(globs).not.toContain('mushaf');
  });

  it('never precaches the tafsir corpus', () => {
    expect(globs).not.toContain('tafsir');
  });
});
