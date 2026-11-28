import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';

export function AppShell() {
  return (
    <div className="min-h-dvh bg-bg pb-28">
      <TopBar />
      <main className="mx-auto max-w-[560px] px-3.5 pt-3.5">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
