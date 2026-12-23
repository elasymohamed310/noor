import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';

/** Back button + page title, the same shape on every inner screen. */
export function PageHeader({
  title,
  subtitle,
  to,
  action,
}: {
  title: string;
  subtitle?: ReactNode;
  to: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Link
        to={to}
        aria-label="رجوع"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-md)] border border-line bg-card text-ink active:bg-surface-2"
      >
        <Icon name="back" size={18} />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[16.5px] font-bold leading-tight">{title}</h1>
        {subtitle ? <p className="mt-0.5 truncate text-[11.5px] text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
