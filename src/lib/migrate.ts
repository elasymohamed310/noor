import { normaliseFasting } from './fasting';
import { normalisePrePrayer } from './prePrayer';

export const STORE_KEY = 'noor-settings';
/**
 * Bumped when the persisted shape changes. 4 -> 5 added the optional lastRead.name;
 * 5 -> 6 added adhkarRulings (the adhkar status line), defaulting to on for
 * every stored payload that predates it.
 * 6 -> 7 added notif.dhikrReminders (one reminder per dhikr section); older
 * payloads get the defaults, which keep the old morning/evening behaviour.
 * 7 -> 8 added prayerLog (the prayer tracker); an older payload simply has no
 * days marked, and nothing else is touched.
 * 8 -> 9 added hifz (the memorisation plan, its progress and the hidden words);
 * an older payload starts with an empty plan and nothing hidden.
 * 7 -> 8 added notif.prePrayer and notif.fasting; both come from their defaults
 * switched off, so an existing install schedules exactly what it did before.
 */
export const STORE_VERSION = 9;

import { normalisePrayerLog } from './prayerLog';
import { normaliseHifz } from './hifz';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const numbersOnly = (value: unknown, fallback: Record<string, number>): Record<string, number> => {
  if (!isObject(value)) return fallback;
  const out: Record<string, number> = { ...fallback };
  for (const [key, raw] of Object.entries(value)) {
    if (typeof raw === 'number' && Number.isFinite(raw)) out[key] = raw;
  }
  return out;
};

/**
 * Brings a stored or imported settings object up to the current shape.
 *
 * Only the fields the app knows are kept, each one is checked before it is
 * accepted, and anything missing keeps the value passed in as `defaults` (the
 * live state, when importing) so an old or partial backup never wipes data it
 * does not mention.
 */
export function migrateState<T extends Record<string, unknown>>(
  persisted: unknown,
  version: number,
  defaults: T,
): T {
  const base: Record<string, unknown> = { ...defaults };
  // A payload with no version at all predates the versioned store: start clean.
  if (version < 1) return base as T;
  if (!isObject(persisted)) return base as T;

  for (const key of Object.keys(defaults)) {
    if (!(key in persisted)) continue;
    const value = persisted[key];
    if (value === undefined || value === null) {
      if (key === 'khatma' || key === 'lastRead') base[key] = null;
      continue;
    }
    const fallback = defaults[key];

    switch (key) {
      case 'adjustments':
        base[key] = numbersOnly(value, fallback as Record<string, number>);
        break;
      case 'downloaded':
      case 'adhkarProgress':
        base[key] = numbersOnly(value, {});
        break;
      case 'prayerLog':
        base[key] = normalisePrayerLog(value);
        break;
      case 'hifz':
        base[key] = normaliseHifz(value);
        break;
      case 'notif':
        base[key] = isObject(value)
          ? {
              ...(fallback as Record<string, unknown>),
              ...value,
              prayers: isObject(value.prayers)
                ? { ...((fallback as { prayers: Record<string, boolean> }).prayers), ...value.prayers }
                : (fallback as { prayers: Record<string, boolean> }).prayers,
              // both normalised field by field: a payload from before they existed
              // gets the defaults, and a hand-edited one cannot store junk
              prePrayer: normalisePrePrayer(value.prePrayer),
              fasting: normaliseFasting(value.fasting),
            }
          : fallback;
        break;
      case 'tasbih':
        base[key] = isObject(value) ? { ...(fallback as Record<string, unknown>), ...value } : fallback;
        break;
      case 'city':
        base[key] =
          isObject(value) && typeof value.lat === 'number' && typeof value.lng === 'number' && typeof value.name === 'string'
            ? { ...(fallback as Record<string, unknown>), ...value }
            : fallback;
        break;
      case 'lastRead':
        base[key] =
          isObject(value) && Number.isInteger(value.surah) && Number.isInteger(value.ayah)
            ? {
                surah: value.surah as number,
                ayah: value.ayah as number,
                ...(typeof value.name === 'string' ? { name: value.name } : {}),
              }
            : null;
        break;
      case 'khatma':
        base[key] = isObject(value)
          ? {
              startedAt: typeof value.startedAt === 'string' ? value.startedAt : String(fallback ?? ''),
              targetDays: typeof value.targetDays === 'number' ? value.targetDays : 30,
              read: Array.isArray(value.read) ? value.read.filter((p): p is number => Number.isInteger(p)) : [],
              log: numbersOnly(value.log, {}),
              completed: typeof value.completed === 'number' ? value.completed : 0,
            }
          : fallback;
        break;
      case 'bookmarks':
        base[key] = Array.isArray(value)
          ? value.filter(
              (b): b is Record<string, number> => isObject(b) && Number.isInteger(b.surah) && Number.isInteger(b.ayah),
            )
          : fallback;
        break;
      case 'favorites':
        base[key] = Array.isArray(value) ? value.filter((f): f is string => typeof f === 'string') : fallback;
        break;
      case 'custom':
        base[key] = Array.isArray(value)
          ? value.filter(
              (c): c is Record<string, unknown> =>
                isObject(c) && typeof c.id === 'string' && typeof c.text === 'string' && typeof c.count === 'number',
            )
          : fallback;
        break;
      default:
        base[key] = typeof value === typeof fallback ? value : fallback;
    }
  }
  return base as T;
}
