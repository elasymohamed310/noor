import { useState, type ReactNode } from 'react';

/**
 * One top-level settings group: a title, a one-line summary of what is inside
 * right now, and the controls folded under it. The summary means nothing is
 * hidden behind a tap that the user has to go hunting for.
 */
export function SettingsSection({
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[16px] border border-line bg-card px-4 py-3 text-start shadow-[var(--shadow-card)]"
      >
        <span className="flex min-w-0 flex-col">
          <span className="text-[14px] font-semibold">{title}</span>
          {summary && <span className="mt-0.5 truncate text-[11px] text-muted">{summary}</span>}
        </span>
        <span
          aria-hidden
          className={'shrink-0 text-[13px] text-muted transition-transform ' + (open ? 'rotate-90' : '')}
        >
          ‹
        </span>
      </button>
      {open && <div className="mt-2 space-y-3">{children}</div>}
    </section>
  );
}
