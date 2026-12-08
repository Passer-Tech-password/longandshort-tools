import type { ReactNode } from 'react';
import { BottomNav } from '@/components/navigation/bottom-nav';

/** Authenticated application shell with mobile bottom navigation. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-base">
      <main className="pb-nav">{children}</main>
      <BottomNav />
    </div>
  );
}
