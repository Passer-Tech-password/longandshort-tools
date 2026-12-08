'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BOTTOM_NAV } from '@/constants/navigation';
import { cn } from '@/lib/utils';

/**
 * Mobile bottom navigation with five sections (spec section 26).
 * Hidden from assistive tech duplication by using a nav landmark with labels.
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-base-soft/95 backdrop-blur safe-bottom"
      style={{ paddingBottom: 'max(var(--safe-bottom), 0px)' }}
    >
      <ul className="mx-auto flex max-w-5xl items-stretch justify-between px-1">
        {BOTTOM_NAV.map((item) => {
          const active = pathname === item.match || pathname.startsWith(`${item.match}/`);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'focus-ring flex h-16 flex-col items-center justify-center gap-1 rounded-lg text-2xs font-medium transition-colors',
                  active ? 'text-long' : 'text-content-secondary hover:text-content'
                )}
              >
                <Icon className={cn('h-5 w-5', active && 'drop-shadow-[0_0_6px_rgba(22,163,106,0.5)]')} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
