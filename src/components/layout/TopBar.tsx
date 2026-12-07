import { Link, useLocation } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { useSettings } from '../../app/store';

const TITLES: Record<string, string> = {
  '/': 'مواقيت وأذكار ومصحف',
  '/quran': 'المصحف',
  '/adhkar': 'الأذكار',
  '/qibla': 'القبلة',
  '/settings': 'الإعدادات',
};

export function TopBar() {
  const { pathname } = useLocation();
  const toggleTheme = useSettings((s) => s.toggleTheme);
  const isDark = document.documentElement.dataset.theme === 'dark';
  const subtitle = pathname.startsWith('/quran/') ? 'المصحف' : (TITLES[pathname] ?? 'نور');

  return (
    <header className="sticky top-0 z-20 rounded-b-[var(--radius-xl)] bg-gradient-to-b from-hero-from to-hero-to px-4 pb-3.5 pt-[calc(10px+env(safe-area-inset-top))] text-white shadow-[var(--shadow-2)]">
      <div className="mx-auto flex w-full max-w-[600px] items-center justify-between gap-3">
        <Link to="/" className="tap flex items-center gap-2.5 rounded-[var(--radius-md)]">
          <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-white/15 text-[15px] font-semibold">
            ن
          </span>
          <span className="leading-tight">
            <span className="block text-[17.5px] font-bold tracking-tight">نور</span>
            <span className="block text-[11.5px] font-normal text-white/75">{subtitle}</span>
          </span>
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="تبديل الوضع الليلي"
            className="tap grid h-11 w-11 place-items-center rounded-full bg-white/12 transition-colors active:bg-white/25"
          >
            <Icon name={isDark ? 'sun' : 'moon'} size={18} />
          </button>
          <Link
            to="/settings"
            aria-label="الإعدادات"
            className="tap grid h-11 w-11 place-items-center rounded-full bg-white/12 transition-colors active:bg-white/25"
          >
            <Icon name="settings" size={18} />
          </Link>
        </div>
      </div>
    </header>
  );
}
