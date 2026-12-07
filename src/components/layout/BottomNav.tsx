import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from '../ui/Icon';

const ITEMS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'الرئيسية', icon: 'home' },
  { to: '/quran', label: 'المصحف', icon: 'book' },
  { to: '/adhkar', label: 'الأذكار', icon: 'beads' },
  { to: '/qibla', label: 'القبلة', icon: 'compass' },
  { to: '/settings', label: 'الإعدادات', icon: 'settings' },
];

export function BottomNav() {
  return (
    <nav className="safe-b fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/92 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[600px] items-stretch justify-between px-1.5 pt-1">
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              'tap flex flex-1 flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] px-1 py-1.5 text-[11px] ' +
              (isActive ? 'font-semibold text-accent' : 'text-muted')
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={
                    'grid h-7 w-12 place-items-center rounded-full transition-colors ' +
                    (isActive ? 'bg-accent-soft' : 'bg-transparent')
                  }
                >
                  <Icon name={item.icon} size={20} />
                </span>
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
