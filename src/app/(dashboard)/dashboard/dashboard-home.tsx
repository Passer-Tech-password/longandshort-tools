'use client';

import Link from 'next/link';
import { ArrowRight, CandlestickChart, NotebookPen, Sparkles, Wrench } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge, StatusDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { useAuth } from '@/components/providers/auth-provider';
import { useQuotes } from '@/hooks/use-market-data';
import { getInstrument } from '@/engines/instruments';
import { formatPercent, formatPrice, formatRelativeTime } from '@/engines/format';
import { TOOL_LINKS } from '@/constants/navigation';
import { cn } from '@/lib/utils';

const SNAPSHOT = ['BTCUSDT', 'BTCUSDT.PERP', 'ETHUSDT.PERP', 'XAUUSD'];

export function DashboardHome() {
  const { user } = useAuth();
  const { data, loading, error } = useQuotes(SNAPSHOT, 15_000);

  const firstName = user?.displayName?.split(' ')[0] ?? 'trader';

  const newest = Object.values(data)
    .map((d) => d.quote?.updatedAt)
    .filter((t): t is number => typeof t === 'number')
    .reduce<number | undefined>((max, t) => (max === undefined || t > max ? t : max), undefined);

  return (
    <div className="container-app space-y-4 py-4">
      <div>
        <p className="text-2xs text-content-muted">Welcome back</p>
        <h1 className="text-xl font-semibold capitalize">{firstName}</h1>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CandlestickChart className="h-4 w-4 text-long" />
            <h2 className="text-sm font-semibold">Market snapshot</h2>
          </div>
          <div className="flex items-center gap-2">
            {newest ? <StatusDot status="live" /> : null}
            <span className="text-2xs text-content-muted">{newest ? formatRelativeTime(newest) : ''}</span>
          </div>
        </div>

        {error ? (
          <Alert tone="warning" className="mt-3">
            {error}
          </Alert>
        ) : loading && !Object.keys(data).length ? (
          <div className="mt-3">
            <LoadingState lines={4} />
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {SNAPSHOT.map((symbol) => {
              const spec = getInstrument(symbol);
              const entry = data[symbol];
              if (!spec) return null;
              const quote = entry?.quote;
              return (
                <Link
                  key={symbol}
                  href={`/markets/chart?symbol=${encodeURIComponent(symbol)}`}
                  className="focus-ring flex items-center justify-between gap-3 rounded-xl border border-line-soft p-2.5 hover:bg-base-raised"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{symbol}</p>
                    <p className="truncate text-2xs text-content-muted">{spec.name}</p>
                  </div>
                  {quote ? (
                    <div className="text-right">
                      <p className="text-xs font-semibold tabular-nums">{formatPrice(quote.price, spec.pricePrecision)}</p>
                      <p className={cn('text-2xs tabular-nums', (quote.changePercent24h ?? 0) >= 0 ? 'text-long' : 'text-short')}>
                        {quote.changePercent24h !== undefined ? formatPercent(quote.changePercent24h) : '—'}
                      </p>
                    </div>
                  ) : (
                    <span className="text-2xs text-content-muted">Unavailable</span>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        <Link href="/markets" className="mt-3 block">
          <Button variant="ghost" size="sm" fullWidth rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
            Open markets
          </Button>
        </Link>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-long" />
          <h2 className="text-sm font-semibold">Calculators</h2>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {TOOL_LINKS.slice(0, 6).map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="focus-ring rounded-xl border border-line-soft p-3 text-xs hover:bg-base-raised"
            >
              <span className="block font-medium">{tool.label}</span>
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-premium" />
            <h2 className="text-sm font-semibold">AI analysis</h2>
          </div>
          <p className="mt-1 text-2xs text-content-secondary">
            Grounded, data-backed analysis across instruments and timeframes.
          </p>
          <Link href="/ai-analysis" className="mt-3 block">
            <Button variant="outline" size="sm" fullWidth rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Analyse a market
            </Button>
          </Link>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4 w-4 text-long" />
            <h2 className="text-sm font-semibold">Trading journal</h2>
          </div>
          <p className="mt-1 text-2xs text-content-secondary">Log and review your trades to build discipline.</p>
          <Link href="/journal" className="mt-3 block">
            <Button variant="outline" size="sm" fullWidth rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Open journal
            </Button>
          </Link>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Premium</h2>
          <Badge tone="premium">Plans</Badge>
        </div>
        <p className="mt-1 text-2xs text-content-secondary">
          Unlock unlimited calculators, live charts, AI analysis and alerts.
        </p>
        <Link href="/subscription" className="mt-3 block">
          <Button variant="premium" size="sm" fullWidth>
            View plans
          </Button>
        </Link>
      </Card>

      <EmptyState
        title="Nothing to review yet"
        description="Your activity summary appears here once you log trades and run analyses."
        className="mt-2"
      />
    </div>
  );
}
