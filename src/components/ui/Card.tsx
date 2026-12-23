import type { HTMLAttributes, ReactNode } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={
        'rounded-[var(--radius-lg)] border border-line bg-card p-4 shadow-[var(--shadow-1)] ' + className
      }
      {...rest}
    />
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-2 mt-4 flex items-center gap-2 px-1 text-[12.5px] font-semibold text-muted">
      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold/70" />
      {children}
    </h2>
  );
}
