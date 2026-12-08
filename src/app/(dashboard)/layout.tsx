import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { RequireAuth } from '@/components/layout/require-auth';
import { DemoModeBanner } from '@/components/layout/demo-mode-banner';

/**
 * The authenticated application area is user-specific and login-gated. It must
 * never be indexed; every child page inherits this directive.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>
        <DemoModeBanner className="container-app pt-3" />
        {children}
      </AppShell>
    </RequireAuth>
  );
}
