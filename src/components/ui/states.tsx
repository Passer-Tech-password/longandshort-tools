import type { ReactNode } from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Shared loading / empty / error states (spec section 34, rule 15). */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />;
}

export function LoadingState({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)} role="status" aria-live="polite" aria-busy>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('h-4', i === 0 ? 'w-1/3' : i % 2 ? 'w-full' : 'w-4/5')} />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line p-8 text-center', className)}>
      <div className="text-content-muted">{icon ?? <Inbox className="h-6 w-6" />}</div>
      <p className="text-sm font-medium text-content">{title}</p>
      {description ? <p className="max-w-xs text-xs text-content-secondary">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 rounded-xl border border-short/30 bg-short/5 p-8 text-center', className)} role="alert">
      <AlertCircle className="h-6 w-6 text-short" />
      <p className="text-sm font-medium text-content">{title}</p>
      {description ? <p className="max-w-xs text-xs text-content-secondary">{description}</p> : null}
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="focus-ring mt-2 inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-content hover:bg-base-raised"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      ) : null}
    </div>
  );
}
