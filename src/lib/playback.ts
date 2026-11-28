export interface PlaybackState {
  /** الآية اللي شغالة دلوقتي (1-based) */
  ayah: number;
  /** كام مرة خلصت من الآية دي */
  playsDone: number;
  /** كام مرة المفروض تتكرر */
  repeat: number;
  /** عدد آيات السورة */
  total: number;
}

export type PlaybackStep =
  | { type: 'repeat'; ayah: number; playsDone: number }
  | { type: 'next'; ayah: number; playsDone: number }
  | { type: 'stop' };

/**
 * اللي يحصل لما آية تخلص: تكرر نفسها لو لسه فيه تكرار، وإلا تروح للي بعدها،
 * وإلا تقف في آخر السورة.
 */
export function onAyahEnded(state: PlaybackState): PlaybackStep {
  const repeat = Math.max(1, Math.floor(state.repeat) || 1);
  const playsDone = state.playsDone + 1;

  if (playsDone < repeat) {
    return { type: 'repeat', ayah: state.ayah, playsDone };
  }
  if (state.ayah < state.total) {
    return { type: 'next', ayah: state.ayah + 1, playsDone: 0 };
  }
  return { type: 'stop' };
}
