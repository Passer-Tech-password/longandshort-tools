'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge, StatusDot } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { InstrumentSelect } from '@/components/calculators/instrument-select';
import { CandlestickChart, type OverlayLine } from '@/components/markets/candlestick-chart';
import { useCandles, useQuotes } from '@/hooks/use-market-data';
import { computeIndicatorBundle, ema } from '@/engines/indicators';
import { getInstrument } from '@/engines/instruments';
import { formatPercent, formatPrice, formatRelativeTime } from '@/engines/format';
import { TIMEFRAMES, type Timeframe } from '@/types/market';
import { cn } from '@/lib/utils';

export function ChartView({ initialSymbol }: { initialSymbol?: string }) {
  const [symbol, setSymbol] = useState(initialSymbol ?? 'BTCUSDT');
  const [timeframe, setTimeframe] = useState<Timeframe>('1h');
  const [showOverlays, setShowOverlays] = useState(true);

  const spec = getInstrument(symbol);
  const { candles, loading, error, refresh } = useCandles(symbol, timeframe, 300);
  const { data } = useQuotes([symbol], 15_000);
  const quote = data[symbol]?.quote;

  const overlays = useMemo<OverlayLine[]>(() => {
    if (!showOverlays || candles.length < 20) return [];
    const closes = candles.map((c) => c.close);
    return [
      { label: 'EMA 20', color: '#D6A84F', values: ema(closes, 20) },
      { label: 'EMA 50', color: '#4C8DF6', values: ema(closes, 50) },
    ];
  }, [candles, showOverlays]);

  const bundle = useMemo(() => {
    if (candles.length < 30) return null;
    return computeIndicatorBundle(
      candles.map((c) => c.high),
      candles.map((c) => c.low),
      candles.map((c) => c.close),
      candles.map((c) => c.volume ?? 0)
    );
  }, [candles]);

  const priceDp = spec?.pricePrecision ?? 2;

  return (
    <div className="space-y-4">
      <Card className="p-3">
        <InstrumentSelect value={symbol} onChange={setSymbol} />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="no-scrollbar flex gap-1 overflow-x-auto">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={cn(
                  'focus-ring shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                  timeframe === tf.id ? 'bg-base-raised text-content' : 'text-content-secondary hover:text-content'
                )}
              >
                {tf.label}
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowOverlays((v) => !v)}>
            {showOverlays ? 'Hide EMAs' : 'Show EMAs'}
          </Button>
        </div>

        {quote ? (
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold tabular-nums">{formatPrice(quote.price, priceDp)}</span>
              <span
                className={cn(
                  'text-xs tabular-nums',
                  (quote.changePercent24h ?? 0) >= 0 ? 'text-long' : 'text-short'
                )}
              >
                {quote.changePercent24h !== undefined ? formatPercent(quote.changePercent24h) : '—'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <StatusDot status={quote.status} />
              <span className="text-2xs text-content-muted">{formatRelativeTime(quote.updatedAt)}</span>
            </div>
          </div>
        ) : null}
      </Card>

      <Card className="p-2">
        {loading ? (
          <div className="p-4">
            <LoadingState lines={6} />
          </div>
        ) : error ? (
          <div className="p-4">
            <Alert tone="warning" title="Chart data unavailable">
              {error}
            </Alert>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void refresh()}>
              Retry
            </Button>
          </div>
        ) : candles.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No candles available" description="This instrument has no connected data provider." />
          </div>
        ) : (
          <CandlestickChart candles={candles} overlays={overlays} height={300} />
        )}
      </Card>

      {bundle ? (
        <Card className="p-4">
          <h3 className="text-sm font-semibold">Indicator snapshot</h3>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label="RSI (14)" value={bundle.rsi14 !== null ? bundle.rsi14.toFixed(1) : '—'} hint={rsiHint(bundle.rsi14)} />
            <Metric label="MACD" value={bundle.macd !== null ? bundle.macd.toFixed(2) : '—'} hint={bundle.macdHistogram !== null ? (bundle.macdHistogram >= 0 ? 'Bullish momentum' : 'Bearish momentum') : undefined} />
            <Metric label="ATR (14)" value={bundle.atr14 !== null ? formatPrice(bundle.atr14, priceDp) : '—'} />
            <Metric
              label="Trend"
              value={bundle.trend.direction}
              hint={`${bundle.trend.strengthPercent.toFixed(2)}%`}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {bundle.emaCross !== 'none' ? (
              <Badge tone={bundle.emaCross === 'bullish' ? 'long' : 'short'}>EMA 20/50 {bundle.emaCross}</Badge>
            ) : null}
            {bundle.ema20 !== null ? <Badge tone="muted">EMA20 {formatPrice(bundle.ema20, priceDp)}</Badge> : null}
            {bundle.ema50 !== null ? <Badge tone="muted">EMA50 {formatPrice(bundle.ema50, priceDp)}</Badge> : null}
          </div>
          <p className="mt-3 text-2xs text-content-muted">
            Indicators are computed from {candles.length} candles of provider data. Missing values are shown as “—” rather
            than filled in.
          </p>
        </Card>
      ) : null}
    </div>
  );
}

function rsiHint(rsi: number | null): string | undefined {
  if (rsi === null) return undefined;
  if (rsi >= 70) return 'Overbought';
  if (rsi <= 30) return 'Oversold';
  return 'Neutral';
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line-soft bg-base-soft/60 p-3">
      <p className="text-2xs uppercase tracking-wide text-content-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold capitalize tabular-nums">{value}</p>
      {hint ? <p className="mt-0.5 text-2xs text-content-secondary">{hint}</p> : null}
    </div>
  );
}
