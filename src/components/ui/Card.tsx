import type { HTMLAttributes, ReactNode } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={'rounded-[18px] border border-line bg-card p-4 shadow-[var(--shadow-card)] ' + className}
      {...rest}
    />
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 mt-1 px-1 text-[13px] font-semibold text-muted">{children}</h2>;
}
