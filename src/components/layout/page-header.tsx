import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  subtitle,
  backHref,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('sticky top-0 z-30 border-b border-line-soft bg-base/90 backdrop-blur safe-top', className)}>
      <div className="container-app flex items-center gap-3 py-3">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="Go back"
            className="focus-ring -ml-1 rounded-lg p-1.5 text-content-secondary hover:bg-base-raised hover:text-content"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold">{title}</h1>
          {subtitle ? <p className="truncate text-2xs text-content-secondary">{subtitle}</p> : null}
        </div>
        {action}
      </div>
    </header>
  );
}
