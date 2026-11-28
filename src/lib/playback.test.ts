import { describe, expect, it } from 'vitest';
import { onAyahEnded } from './playback';

const base = { ayah: 1, playsDone: 0, repeat: 1, total: 4 };

describe('onAyahEnded', () => {
  it('ينتقل للآية اللي بعدها لما التكرار مرة واحدة', () => {
    expect(onAyahEnded({ ...base })).toEqual({ type: 'next', ayah: 2, playsDone: 0 });
  });

  it('يكرر نفس الآية لو التكرار 3 ولسه ما خلصهم', () => {
    expect(onAyahEnded({ ...base, repeat: 3 })).toEqual({ type: 'repeat', ayah: 1, playsDone: 1 });
    expect(onAyahEnded({ ...base, repeat: 3, playsDone: 1 })).toEqual({
      type: 'repeat',
      ayah: 1,
      playsDone: 2,
    });
  });

  it('ينتقل بعد ما يخلص عدد التكرار', () => {
    expect(onAyahEnded({ ...base, repeat: 3, playsDone: 2 })).toEqual({
      type: 'next',
      ayah: 2,
      playsDone: 0,
    });
  });

  it('يقف في آخر آية بعد التكرار', () => {
    expect(onAyahEnded({ ...base, ayah: 4, repeat: 3, playsDone: 2 })).toEqual({ type: 'stop' });
    expect(onAyahEnded({ ...base, ayah: 4 })).toEqual({ type: 'stop' });
  });

  it('يتعامل مع قيم تكرار غلط كأنها مرة واحدة', () => {
    expect(onAyahEnded({ ...base, repeat: 0 })).toEqual({ type: 'next', ayah: 2, playsDone: 0 });
    expect(onAyahEnded({ ...base, repeat: -5 })).toEqual({ type: 'next', ayah: 2, playsDone: 0 });
    expect(onAyahEnded({ ...base, repeat: 2.7 })).toEqual({ type: 'repeat', ayah: 1, playsDone: 1 });
  });
});
