'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { APP_NAME } from '@/constants/app';
import { Button } from '@/components/ui/button';

const links = [
  { href: '/about', label: 'About' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
];

export function MarketingHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line-soft bg-base/90 backdrop-blur safe-top">
      <div className="container-app flex h-14 items-center justify-between">
        <Link href="/" className="focus-ring flex items-center gap-2 rounded-lg">
          <img src="/icons/icon.svg" alt="" className="h-7 w-7" width={28} height={28} />
          <span className="text-sm font-semibold tracking-tight">{APP_NAME}</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Marketing">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="focus-ring rounded-lg px-3 py-2 text-xs text-content-secondary hover:bg-base-raised hover:text-content">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/login" className="hidden md:block">
            <Button variant="ghost" size="sm">Log in</Button>
          </Link>
          <Link href="/register" className="hidden md:block">
            <Button size="sm">Get started</Button>
          </Link>
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="focus-ring rounded-lg p-2 text-content-secondary hover:bg-base-raised md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-line-soft bg-base-soft md:hidden">
          <nav className="container-app flex flex-col py-2" aria-label="Mobile marketing">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="focus-ring rounded-lg px-2 py-3 text-sm text-content-secondary hover:bg-base-raised hover:text-content"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 pb-3">
              <Link href="/login" className="flex-1" onClick={() => setOpen(false)}>
                <Button variant="outline" fullWidth>Log in</Button>
              </Link>
              <Link href="/register" className="flex-1" onClick={() => setOpen(false)}>
                <Button fullWidth>Get started</Button>
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
