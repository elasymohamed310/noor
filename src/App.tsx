import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './features/home/HomePage';
import { QuranPage } from './features/quran/QuranPage';
import { MushafPage } from './features/quran/MushafPage';
import { DownloadsPage } from './features/downloads/DownloadsPage';
import { KhatmaPage } from './features/khatma/KhatmaPage';
import { SurahPage } from './features/quran/SurahPage';
import { BookmarksPage } from './features/quran/BookmarksPage';
import { TasbihPage } from './features/tasbih/TasbihPage';
import { CalendarPage } from './features/calendar/CalendarPage';
import { AdhkarPage } from './features/adhkar/AdhkarPage';
import { QiblaPage } from './features/qibla/QiblaPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { MonthTimesPage } from './features/times/MonthTimesPage';
import { useSettings } from './app/store';
import { resync } from './features/settings/NotificationsSection';

function useTheme() {
  const theme = useSettings((s) => s.theme);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'auto' ? (media.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', resolved === 'dark' ? '#12433d' : '#0f766e');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}

function useNotificationSync() {
  const city = useSettings((s) => s.city);
  const method = useSettings((s) => s.method);
  const madhab = useSettings((s) => s.madhab);
  const adjustments = useSettings((s) => s.adjustments);
  const notif = useSettings((s) => s.notif);
  useEffect(() => {
    resync().catch(() => undefined);
  }, [city, method, madhab, adjustments, notif]);
  // Re-plan when the app comes back to the foreground (extends the 30-day window and picks up a
  // changed exact-alarm permission). Unchanged items are skipped inside the sync.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') resync().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
}

export default function App() {
  useTheme();
  useNotificationSync();
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="quran" element={<QuranPage />} />
        <Route path="quran/:surah" element={<SurahPage />} />
        <Route path="mushaf/:page" element={<MushafPage />} />
        <Route path="downloads" element={<DownloadsPage />} />
        <Route path="khatma" element={<KhatmaPage />} />
        <Route path="bookmarks" element={<BookmarksPage />} />
        <Route path="adhkar" element={<AdhkarPage />} />
        <Route path="qibla" element={<QiblaPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="times" element={<MonthTimesPage />} />
        <Route path="tasbih" element={<TasbihPage />} />
        <Route path="calendar" element={<CalendarPage />} />
      </Route>
    </Routes>
  );
}
