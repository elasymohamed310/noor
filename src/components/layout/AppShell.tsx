import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';

export function AppShell() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-bg pb-[calc(78px+env(safe-area-inset-bottom))]">
      <TopBar />
      <main className="mx-auto w-full max-w-[600px] px-4 pt-4">
        <Suspense fallback={<p className="p-6 text-center text-[var(--text-sm)] text-muted">بنحمّل…</p>}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
