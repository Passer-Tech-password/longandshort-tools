import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { APP_NAME } from '@/constants/app';
import { DemoModeBanner } from '@/components/layout/demo-mode-banner';

/**
 * Authentication screens are transactional and must never be indexed. They are
 * left crawlable (not blocked in robots.txt) so this directive is honoured.
 */
export const metadata: Metadata = {
  title: 'Sign in',
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-base safe-top safe-bottom">
      <header className="container-app flex h-14 items-center">
        <Link
          href="/"
          className="focus-ring inline-flex items-center gap-1.5 rounded-lg text-xs text-content-secondary hover:text-content"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </Link>
      </header>

      <main className="container-app flex flex-1 flex-col justify-center py-6">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-6 flex items-center gap-2">
            <img src="/icons/icon.svg" alt="" className="h-8 w-8" width={32} height={32} />
            <span className="text-sm font-semibold tracking-tight">{APP_NAME}</span>
          </div>

          <DemoModeBanner className="mb-4" />

          {children}
        </div>
      </main>
    </div>
  );
}
