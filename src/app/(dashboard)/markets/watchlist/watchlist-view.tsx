'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { StatusDot } from '@/components/ui/badge';
import { QuoteRow } from '@/components/markets/quote-row';
import { useQuotes } from '@/hooks/use-market-data';
import { INSTRUMENTS, getInstrument } from '@/engines/instruments';
import { formatRelativeTime } from '@/engines/format';

const WATCHLIST_KEY = 'lst.watchlist';
const DEFAULT_SYMBOLS = ['BTCUSDT', 'BTCUSDT.PERP', 'ETHUSDT.PERP', 'EURUSD', 'XAUUSD', 'AAPL'];

export function WatchlistView() {
  const symbols = useWatchlistSymbols();
  const specs = symbols.map((s) => getInstrument(s)).filter((s): s is NonNullable<typeof s> => Boolean(s));
  const { data, loading, error, refresh } = useQuotes(symbols, 15_000);

  const newest = Object.values(data)
    .map((d) => d.quote?.updatedAt)
    .filter((t): t is number => typeof t === 'number')
    .reduce<number | undefined>((max, t) => (max === undefined || t > max ? t : max), undefined);

  return (
    <div className="space-y-4">
      {error ? <Alert tone="warning">{error}</Alert> : null}
      <Card className="p-3">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StatusDot status={newest ? 'live' : 'offline'} />
            <span className="text-2xs text-content-muted">{newest ? `Updated ${formatRelativeTime(newest)}` : 'Loading…'}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void refresh()} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
            Refresh
          </Button>
        </div>
        <div className="space-y-2">
          {specs.map((spec) => (
            <QuoteRow key={spec.symbol} spec={spec} quote={data[spec.symbol]?.quote} error={data[spec.symbol]?.error} loading={loading} />
          ))}
        </div>
      </Card>
      <p className="text-2xs text-content-muted">
        Your watchlist is stored on this device. {INSTRUMENTS.length} instruments are available across all markets.
      </p>
    </div>
  );
}

function useWatchlistSymbols(): string[] {
  if (typeof window === 'undefined') return DEFAULT_SYMBOLS;
  try {
    const raw = window.localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return DEFAULT_SYMBOLS;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.every((s) => typeof s === 'string')) return parsed as string[];
  } catch {
    /* ignore */
  }
  return DEFAULT_SYMBOLS;
}
