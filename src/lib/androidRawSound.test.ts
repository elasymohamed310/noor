import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { installAdhanSound, RAW_SOUND } from '../../scripts/android-raw.mjs';

// The adhan is a notification sound: Android only plays a file that sits in res/raw, so a
// build that skips this step ships a silent adhan and looks fine until the first prayer.
describe('android adhan sound', () => {
  it('copies the mp3 into res/raw under the name the app asks for', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'noor-raw-'));
    try {
      const out = installAdhanSound({ root: process.cwd(), resDir: dir });
      expect(path.basename(out.dest)).toBe(RAW_SOUND);
      expect(out.dest).toBe(path.join(dir, RAW_SOUND));
      expect(statSync(out.dest).size).toBeGreaterThan(1_000_000);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('is the same name the notification channel asks the system for', () => {
    const src = readFileSync('src/lib/notifications.ts', 'utf8');
    expect(src).toContain(`export const ADHAN_SOUND = '${RAW_SOUND}';`);
  });
});
