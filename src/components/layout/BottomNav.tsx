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
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-[560px] items-stretch justify-between px-1">
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              'flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ' +
              (isActive ? 'text-accent' : 'text-muted')
            }
          >
            <Icon name={item.icon} size={21} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
