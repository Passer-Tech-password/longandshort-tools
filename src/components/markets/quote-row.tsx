'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { StatusDot } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/states';
import { formatCompact, formatPercent, formatPrice, formatRelativeTime } from '@/engines/format';
import type { Quote } from '@/types/market';
import type { InstrumentSpec } from '@/types/market';
import { cn } from '@/lib/utils';

export function QuoteRow({
  spec,
  quote,
  error,
  loading,
}: {
  spec: InstrumentSpec;
  quote?: Quote;
  error?: string;
  loading?: boolean;
}) {
  const up = (quote?.changePercent24h ?? 0) >= 0;

  return (
    <Link
      href={`/markets/chart?symbol=${encodeURIComponent(spec.symbol)}`}
      className="focus-ring flex items-center gap-3 rounded-xl border border-line-soft bg-base-card p-3 transition-colors hover:bg-base-raised"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{spec.symbol}</p>
        <p className="truncate text-2xs text-content-muted">{spec.name}</p>
      </div>

      <div className="text-right">
        {loading && !quote ? (
          <Skeleton className="ml-auto h-4 w-20" />
        ) : quote ? (
          <>
            <p className="text-sm font-semibold tabular-nums">{formatPrice(quote.price, spec.pricePrecision)}</p>
            <p className={cn('text-2xs tabular-nums', up ? 'text-long' : 'text-short')}>
              {quote.changePercent24h !== undefined ? formatPercent(quote.changePercent24h) : '—'}
            </p>
          </>
        ) : (
          <p className="text-2xs text-content-muted">{error ? 'Unavailable' : '—'}</p>
        )}
      </div>

      <div className="hidden w-16 shrink-0 flex-col items-end gap-1 sm:flex">
        <StatusDot status={quote?.status ?? 'unavailable'} />
        {quote ? <span className="text-2xs text-content-muted">{formatCompact(quote.volume24h)}</span> : null}
      </div>

      <ChevronRight className="h-4 w-4 shrink-0 text-content-muted" />
    </Link>
  );
}

export function QuoteTableHeader({ updatedAt }: { updatedAt?: number }) {
  return (
    <div className="flex items-center justify-between text-2xs text-content-muted">
      <span>Market · 24h change · volume</span>
      <span>{updatedAt ? `Updated ${formatRelativeTime(updatedAt)}` : 'Awaiting data'}</span>
    </div>
  );
}
