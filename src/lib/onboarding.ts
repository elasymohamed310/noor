export const FIRST_RUN_STEPS = ['city', 'method', 'notif'] as const;

export type FirstRunStep = (typeof FIRST_RUN_STEPS)[number];

export const STEP_TITLES: Record<FirstRunStep, string> = {
  city: 'مدينتك',
  method: 'طريقة حساب المواقيت',
  notif: 'تنبيهات الصلاة',
};

/** The next step, or 'done' after the last one. */
export function nextStep(step: FirstRunStep): FirstRunStep | 'done' {
  const i = FIRST_RUN_STEPS.indexOf(step);
  return FIRST_RUN_STEPS[i + 1] ?? 'done';
}

/**
 * Every step is optional: skipping the city keeps the default one, skipping the
 * notifications never blocks the Quran or the adhkar. Nothing here is required.
 */
export function canSkip(_step: FirstRunStep): boolean {
  return true;
}

/** 1-based position for the progress line. */
export function stepNumber(step: FirstRunStep): number {
  return FIRST_RUN_STEPS.indexOf(step) + 1;
}
