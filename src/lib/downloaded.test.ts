import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { reconcileDownloaded } from './downloaded';
import { SW_AUDIO_CACHE, USER_AUDIO_CACHE } from './cacheNames';

describe('downloaded marks follow the cache', () => {
  it('keeps a surah whose ayahs are all cached', () => {
    const { marks, dropped } = reconcileDownloaded({ 'minshawi:1': 7 }, { 'minshawi:1': 7 });
    expect(marks).toEqual({ 'minshawi:1': 7 });
    expect(dropped).toEqual([]);
  });

  it('drops a surah the cache evicted', () => {
    const { marks, dropped } = reconcileDownloaded({ 'minshawi:1': 7 }, { 'minshawi:1': 0 });
    expect(marks).toEqual({});
    expect(dropped).toEqual(['minshawi:1']);
  });

  it('drops a surah with only part of its files left', () => {
    const { marks, dropped } = reconcileDownloaded({ 'husary:2': 286 }, { 'husary:2': 12 });
    expect(marks).toEqual({});
    expect(dropped).toEqual(['husary:2']);
  });

  it('keeps the good marks and drops the bad ones', () => {
    const { marks, dropped } = reconcileDownloaded(
      { 'minshawi:1': 7, 'minshawi:2': 286, 'minshawi:3': 200 },
      { 'minshawi:1': 7, 'minshawi:2': 0, 'minshawi:3': 200 },
    );
    expect(marks).toEqual({ 'minshawi:1': 7, 'minshawi:3': 200 });
    expect(dropped).toEqual(['minshawi:2']);
  });

  it('drops a mark with no expected count', () => {
    const { dropped } = reconcileDownloaded({ 'minshawi:1': 0 }, { 'minshawi:1': 7 });
    expect(dropped).toEqual(['minshawi:1']);
  });
});

describe('user downloads live in their own cache', () => {
  it('the app and the service worker use different buckets', () => {
    expect(USER_AUDIO_CACHE).not.toBe(SW_AUDIO_CACHE);
  });

  it('the service worker audio rule uses the SW bucket, never the user one', () => {
    const config = readFileSync('vite.config.ts', 'utf8');
    expect(config).toContain('SW_AUDIO_CACHE');
    expect(config).not.toContain('noor-audio-v1');
    expect(config).not.toContain(USER_AUDIO_CACHE);
  });

  it('the app cache module uses the user bucket', () => {
    const module = readFileSync('src/lib/audioCache.ts', 'utf8');
    expect(module).toContain('USER_AUDIO_CACHE');
    expect(module).not.toContain('noor-audio-v1');
  });
});
