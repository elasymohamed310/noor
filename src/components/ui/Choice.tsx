import type { ReactNode } from 'react';
import { toArabicDigits } from '../../lib/format';

export function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="mb-1.5 block text-[12px] font-medium text-muted">{children}</span>;
}

/** Equal-width choice buttons: the one selected takes the accent surface. */
export function ChoiceGroup<T extends string | number>({
  value,
  options,
  onChange,
  columns,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
  columns?: number;
  label?: string;
}) {
  return (
    <div>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option) => {
          const on = option.id === value;
          return (
            <button
              key={String(option.id)}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(option.id)}
              className={
                'num min-h-[44px] rounded-[var(--radius-md)] border px-3 py-2 text-[13px] transition-colors ' +
                (on
                  ? 'border-accent bg-accent-soft font-semibold text-accent'
                  : 'border-line text-muted active:bg-bg')
              }
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** minus / value / plus with 44px targets, for minute adjustments and day counts. */
export function Stepper({
  value,
  onChange,
  min,
  max,
  label,
  unit,
  zeroLabel,
}: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  label: string;
  unit?: string;
  zeroLabel?: string;
}) {
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  return (
    <span className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label={'أنقص ' + label}
        onClick={() => onChange(clamp(value - 1))}
        className="grid h-11 w-11 place-items-center rounded-full border border-line text-[16px] leading-none active:bg-bg"
      >
        −
      </button>
      <span className="num min-w-[52px] whitespace-nowrap text-center text-[13px] font-semibold">
        {value === 0 && zeroLabel
          ? zeroLabel
          : (value > 0 ? '+' : value < 0 ? '−' : '') + toArabicDigits(Math.abs(value)) + (unit ?? '')}
      </span>
      <button
        type="button"
        aria-label={'زوّد ' + label}
        onClick={() => onChange(clamp(value + 1))}
        className="grid h-11 w-11 place-items-center rounded-full border border-line text-[16px] leading-none active:bg-bg"
      >
        +
      </button>
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={
        'relative h-7 w-12 shrink-0 rounded-full border transition-colors ' +
        (checked ? 'border-accent bg-accent' : 'border-line bg-bg')
      }
    >
      <span
        className={
          'absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all ' +
          (checked ? 'start-1' : 'end-1')
        }
      />
    </button>
  );
}
