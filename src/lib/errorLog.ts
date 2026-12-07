/**
 * A small local log of the last errors, so a broken screen leaves a trace the
 * user can read or send instead of only a sentence on the phone.
 *
 * Nothing leaves the device: the list lives in localStorage under its own key,
 * outside the settings store, so it never takes part in a backup or a migration.
 */

export interface LoggedError {
  /** ISO time of when it happened */
  at: string;
  /** the message, trimmed so one long error cannot fill the quota */
  message: string;
  /** where it came from: render, window, promise */
  where: string;
}

const KEY = 'noor-errors';
const MAX = 20;
const MAX_MESSAGE = 300;

function read(): LoggedError[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(
      (item): item is LoggedError =>
        typeof item === 'object' && item !== null && 'message' in item && 'at' in item,
    );
  } catch {
    return [];
  }
}

export function logError(message: string, where = 'app'): void {
  const entry: LoggedError = {
    at: new Date().toISOString(),
    message: message.slice(0, MAX_MESSAGE),
    where,
  };
  const next = [entry, ...read()].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked: the log is best effort, never a reason to fail
  }
}

export function readErrors(): LoggedError[] {
  return read();
}

export function clearErrors(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to do
  }
}

/** Catches what React cannot: script errors and rejected promises. */
export function installGlobalErrorLog(): void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  window.addEventListener('error', (event) => {
    logError(event.message || 'خطأ غير معروف', 'window');
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason: unknown = event.reason;
    const message =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
          ? reason
          : 'وعد مرفوض بلا رسالة';
    logError(message, 'promise');
  });
}
