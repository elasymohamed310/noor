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
    <header className="sticky top-0 z-20 rounded-b-[22px] bg-gradient-to-b from-hero-from to-hero-to px-3.5 pb-3 pt-[calc(10px+env(safe-area-inset-top))] text-white shadow-[0_6px_18px_rgba(15,118,110,0.18)]">
      <div className="mx-auto flex max-w-[560px] items-center justify-between gap-2.5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-white/20 text-base">ن</span>
          <span className="leading-tight">
            <span className="block text-[17px] font-bold">نور</span>
            <span className="block text-[11.5px] text-white/90">{subtitle}</span>
          </span>
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="تبديل الوضع الليلي"
            className="grid h-11 w-11 place-items-center rounded-[12px] bg-white/20 active:scale-95"
          >
            <Icon name={isDark ? 'sun' : 'moon'} size={18} />
          </button>
          <Link
            to="/settings"
            aria-label="الإعدادات"
            className="grid h-11 w-11 place-items-center rounded-[12px] bg-white/20 active:scale-95"
          >
            <Icon name="settings" size={18} />
          </Link>
        </div>
      </div>
    </header>
  );
}
