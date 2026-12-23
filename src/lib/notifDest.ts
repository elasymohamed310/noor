/**
 * Where a notification opens.
 *
 * Every planned notification carries one of these in its `extra`. A tap reads it
 * back through `parseNotifDest` and the app moves to `destPath(dest)`. Both sides
 * are pure and share one parser, so a malformed or missing `extra` (an old
 * notification, a hand-made one) lands on the home screen instead of nowhere.
 */

export type NotifDest =
  | { dest: 'home' }
  | { dest: 'adhkar'; sectionIndex: number }
  | { dest: 'khatma' }
  | { dest: 'calendar' };

export const HOME_DEST: NotifDest = { dest: 'home' };
export const KHATMA_DEST: NotifDest = { dest: 'khatma' };
export const CALENDAR_DEST: NotifDest = { dest: 'calendar' };

/** The adhkar screen, opened on one section (`DHIKR_REMINDERS[id].sectionIndex`). */
export function adhkarDest(sectionIndex: number): NotifDest {
  return { dest: 'adhkar', sectionIndex: Math.max(0, Math.trunc(sectionIndex) || 0) };
}

/** Read a destination out of a notification's `extra`; anything unusable means home. */
export function parseNotifDest(extra: unknown): NotifDest {
  if (typeof extra !== 'object' || extra === null) return HOME_DEST;
  const raw = extra as Record<string, unknown>;
  if (raw.dest === 'adhkar') {
    const index = raw.sectionIndex;
    if (typeof index === 'number' && Number.isInteger(index) && index >= 0) {
      return { dest: 'adhkar', sectionIndex: index };
    }
    return HOME_DEST;
  }
  if (raw.dest === 'khatma') return KHATMA_DEST;
  if (raw.dest === 'calendar') return CALENDAR_DEST;
  return HOME_DEST;
}

/** The in-app path for a destination. HashRouter turns it into `#/adhkar?section=3`. */
export function destPath(dest: NotifDest | null | undefined): string {
  switch (dest?.dest) {
    case 'adhkar':
      return `/adhkar?section=${dest.sectionIndex}`;
    case 'khatma':
      return '/khatma';
    case 'calendar':
      return '/calendar';
    default:
      return '/';
  }
}

/**
 * The adhkar section a location hash asks for, e.g. `#/adhkar?section=3` -> 3.
 * The adhkar screen reads this itself so a tap opens the right section without
 * needing a router around it.
 */
export function sectionFromHash(hash: string): number | null {
  const query = hash.indexOf('?');
  if (query < 0) return null;
  const raw = new URLSearchParams(hash.slice(query + 1)).get('section');
  if (raw === null || raw.trim() === '') return null;
  const index = Number(raw);
  return Number.isInteger(index) && index >= 0 ? index : null;
}
