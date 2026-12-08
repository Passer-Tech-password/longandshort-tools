'use client';

import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { QuoteRow } from '@/components/markets/quote-row';
import { useQuotes } from '@/hooks/use-market-data';
import { getInstrumentsByCategory, listCategories } from '@/engines/instruments';
import { mappingNote } from '@/services/market-data/symbol-map';
import { formatRelativeTime } from '@/engines/format';
import { cn } from '@/lib/utils';
import type { MarketCategory } from '@/types/market';

export function MarketsOverview({ initialCategory }: { initialCategory?: MarketCategory }) {
  const categories = useMemo(() => listCategories(), []);
  const [category, setCategory] = useState<MarketCategory>(initialCategory ?? 'crypto-futures-linear');

  const instruments = useMemo(() => getInstrumentsByCategory(category), [category]);
  const symbols = useMemo(() => instruments.map((i) => i.symbol), [instruments]);
  const { data, loading, error, refresh } = useQuotes(symbols, 15_000);

  const newest = useMemo(() => {
    const times = Object.values(data)
      .map((d) => d.quote?.updatedAt)
      .filter((t): t is number => typeof t === 'number');
    return times.length ? Math.max(...times) : undefined;
  }, [data]);

  const note = useMemo(() => {
    for (const i of instruments) {
      const n = mappingNote(i.symbol);
      if (n) return n;
    }
    return undefined;
  }, [instruments]);

  return (
    <div className="space-y-4">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={cn(
              'focus-ring shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
              category === c.id ? 'border-long bg-long/15 text-long' : 'border-line text-content-secondary hover:bg-base-raised'
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {error ? <Alert tone="warning">{error}</Alert> : null}

      <Card className="p-3">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-2xs text-content-muted">
            {newest ? `Updated ${formatRelativeTime(newest)}` : 'Loading quotes…'}
          </p>
          <Button variant="ghost" size="sm" onClick={() => void refresh()} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
            Refresh
          </Button>
        </div>

        {loading && !Object.keys(data).length ? (
          <LoadingState lines={6} />
        ) : instruments.length === 0 ? (
          <EmptyState title="No instruments in this category" />
        ) : (
          <div className="space-y-2">
            {instruments.map((spec) => {
              const entry = data[spec.symbol];
              return (
                <QuoteRow
                  key={spec.symbol}
                  spec={spec}
                  quote={entry?.quote}
                  error={entry?.error}
                  loading={loading}
                />
              );
            })}
          </div>
        )}
      </Card>

      {note ? <p className="text-2xs text-content-muted">{note}</p> : null}
      <p className="text-2xs text-content-muted">
        Prices are sourced from third-party providers and may be delayed. Unavailable instruments are labelled rather than
        estimated.
      </p>
    </div>
  );
}
