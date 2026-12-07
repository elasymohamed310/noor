import { describe, expect, it } from 'vitest';
import { FIRST_RUN_STEPS, canSkip, nextStep, stepNumber } from './onboarding';

describe('first run', () => {
  it('walks the three steps once and then finishes', () => {
    expect(nextStep('city')).toBe('method');
    expect(nextStep('method')).toBe('notif');
    expect(nextStep('notif')).toBe('done');
  });

  it('lets the user skip every step', () => {
    for (const step of FIRST_RUN_STEPS) expect(canSkip(step)).toBe(true);
  });

  it('numbers the steps from one', () => {
    expect(FIRST_RUN_STEPS.map(stepNumber)).toEqual([1, 2, 3]);
  });
});
