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
    <h2 className="mb-2 mt-1 px-1 text-[var(--text-sm)] font-semibold tracking-[0.01em] text-muted">
      {children}
    </h2>
  );
}
