import { migrateState, STORE_KEY, STORE_VERSION } from './migrate';

/** The file the user keeps: one JSON object with every stored field. */
export interface BackupFile {
  app: 'noor';
  key: string;
  version: number;
  exportedAt: string;
  state: Record<string, unknown>;
}

export type BackupRead =
  | { ok: true; state: Record<string, unknown>; version: number }
  | { ok: false; error: string };

/** Serialises the live settings for download. */
export function buildBackup(state: Record<string, unknown>, now = new Date()): string {
  const file: BackupFile = {
    app: 'noor',
    key: STORE_KEY,
    version: STORE_VERSION,
    exportedAt: now.toISOString(),
    state,
  };
  return JSON.stringify(file, null, 2);
}

/**
 * Reads a backup file. Accepts the envelope above and also a raw Zustand
 * persist payload (`{state, version}`), which is what the browser stores.
 */
export function readBackup(text: string): BackupRead {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'الملف مش JSON صالح' };
  }
  if (typeof raw !== 'object' || raw === null) return { ok: false, error: 'الملف فاضي أو مش نسخة نور' };

  const file = raw as { app?: unknown; key?: unknown; version?: unknown; state?: unknown };
  if (file.app !== undefined && file.app !== 'noor') return { ok: false, error: 'الملف ده مش نسخة من نور' };
  if (typeof file.key === 'string' && file.key !== STORE_KEY) {
    return { ok: false, error: 'الملف ده مش نسخة من نور' };
  }
  if (typeof file.state !== 'object' || file.state === null) {
    return { ok: false, error: 'الملف مفيهوش بيانات' };
  }
  const version = typeof file.version === 'number' ? file.version : STORE_VERSION;
  return { ok: true, state: file.state as Record<string, unknown>, version };
}

/**
 * Applies a backup over the live settings. Anything the file has wins;
 * anything it does not mention keeps its current value, so an old or partial
 * backup can never wipe data.
 */
export function applyBackup<T extends Record<string, unknown>>(
  backup: { state: Record<string, unknown>; version: number },
  current: T,
): T {
  return migrateState(backup.state, backup.version, current);
}
