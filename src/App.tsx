import { lazy, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './features/home/HomePage';
import { QuranPage } from './features/quran/QuranPage';
import { useSettings } from './app/store';
import { resync } from './features/settings/NotificationsSection';
import { pushPrayerWidget } from './lib/prayerWidget';
import { FirstRun } from './features/onboarding/FirstRun';

const MushafPage = lazy(() => import('./features/quran/MushafPage').then((m) => ({ default: m.MushafPage })));
const DownloadsPage = lazy(() => import('./features/downloads/DownloadsPage').then((m) => ({ default: m.DownloadsPage })));
const KhatmaPage = lazy(() => import('./features/khatma/KhatmaPage').then((m) => ({ default: m.KhatmaPage })));
const SurahPage = lazy(() => import('./features/quran/SurahPage').then((m) => ({ default: m.SurahPage })));
const BookmarksPage = lazy(() => import('./features/quran/BookmarksPage').then((m) => ({ default: m.BookmarksPage })));
const TasbihPage = lazy(() => import('./features/tasbih/TasbihPage').then((m) => ({ default: m.TasbihPage })));
const CalendarPage = lazy(() => import('./features/calendar/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const AdhkarPage = lazy(() => import('./features/adhkar/AdhkarPage').then((m) => ({ default: m.AdhkarPage })));
const QiblaPage = lazy(() => import('./features/qibla/QiblaPage').then((m) => ({ default: m.QiblaPage })));
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const MonthTimesPage = lazy(() => import('./features/times/MonthTimesPage').then((m) => ({ default: m.MonthTimesPage })));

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
    // keep the home-screen widget fed with the same locally computed times
    pushPrayerWidget(city, { method, madhab, adjustments }).catch(() => undefined);
  }, [city, method, madhab, adjustments, notif]);
  // Re-plan when the app comes back to the foreground (extends the 30-day window and picks up a
  // changed exact-alarm permission). Unchanged items are skipped inside the sync.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      resync().catch(() => undefined);
      pushPrayerWidget(city, { method, madhab, adjustments }).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [city, method, madhab, adjustments]);
}

export default function App() {
  useTheme();
  useNotificationSync();
  const onboarded = useSettings((s) => s.onboarded);
  return (
    <ErrorBoundary>
      {!onboarded ? (
        <FirstRun />
      ) : (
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
      )}
    </ErrorBoundary>
  );
}
