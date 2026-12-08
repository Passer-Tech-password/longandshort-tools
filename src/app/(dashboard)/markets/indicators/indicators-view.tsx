'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { InstrumentSelect } from '@/components/calculators/instrument-select';
import { useCandles } from '@/hooks/use-market-data';
import { bollingerBands, computeIndicatorBundle, lastValue, macd, rsi, sma, supportResistance } from '@/engines/indicators';
import { getInstrument } from '@/engines/instruments';
import { formatPercent, formatPrice } from '@/engines/format';
import { TIMEFRAMES, type Timeframe } from '@/types/market';
import { cn } from '@/lib/utils';

export function IndicatorsView({ initialSymbol }: { initialSymbol?: string }) {
  const [symbol, setSymbol] = useState(initialSymbol ?? 'BTCUSDT');
  const [timeframe, setTimeframe] = useState<Timeframe>('4h');
  const { candles, loading, error } = useCandles(symbol, timeframe, 300);
  const spec = getInstrument(symbol);
  const dp = spec?.pricePrecision ?? 2;

  const derived = useMemo(() => {
    if (candles.length < 60) return null;
    const closes = candles.map((c) => c.close);
    const highs = candles.map((c) => c.high);
    const lows = candles.map((c) => c.low);
    const bundle = computeIndicatorBundle(highs, lows, closes, candles.map((c) => c.volume ?? 0));
    const bb = bollingerBands(closes, 20, 2);
    const macdRes = macd(closes);
    const levels = supportResistance(highs, lows, 4);
    return {
      bundle,
      bbUpper: lastValue(bb.upper),
      bbMiddle: lastValue(bb.middle),
      bbLower: lastValue(bb.lower),
      sma50: lastValue(sma(closes, 50)),
      sma200: lastValue(sma(closes, 200)),
      rsiSeries: lastValue(rsi(closes, 14)),
      macdHist: lastValue(macdRes.histogram),
      support: levels.support.slice(-3),
      resistance: levels.resistance.slice(-3),
    };
  }, [candles]);

  return (
    <div className="space-y-4">
      <Card className="p-3">
        <InstrumentSelect value={symbol} onChange={setSymbol} />
        <div className="no-scrollbar mt-3 flex gap-1 overflow-x-auto">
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
      </Card>

      {loading ? (
        <Card className="p-4">
          <LoadingState lines={8} />
        </Card>
      ) : error ? (
        <Alert tone="warning" title="Indicator data unavailable">
          {error}
        </Alert>
      ) : !derived ? (
        <Alert tone="info">Not enough candle history to compute indicators for {symbol}.</Alert>
      ) : (
        <>
          <Card className="p-4">
            <h3 className="text-sm font-semibold">Trend &amp; momentum</h3>
            <div className="mt-3 space-y-2 text-xs">
              <Line label="Trend" value={derived.bundle.trend.direction} hint={formatPercent(derived.bundle.trend.strengthPercent)} />
              <Line label="RSI (14)" value={derived.rsiSeries !== null ? derived.rsiSeries.toFixed(2) : '—'} />
              <Line label="MACD" value={derived.bundle.macd !== null ? derived.bundle.macd.toFixed(4) : '—'} />
              <Line label="MACD signal" value={derived.bundle.macdSignal !== null ? derived.bundle.macdSignal.toFixed(4) : '—'} />
              <Line label="MACD histogram" value={derived.macdHist !== null ? derived.macdHist.toFixed(4) : '—'} />
              <div className="flex items-center gap-2 pt-1">
                {derived.bundle.emaCross !== 'none' ? (
                  <Badge tone={derived.bundle.emaCross === 'bullish' ? 'long' : 'short'}>
                    EMA 20/50 {derived.bundle.emaCross}
                  </Badge>
                ) : (
                  <Badge tone="muted">No recent EMA cross</Badge>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-sm font-semibold">Moving averages &amp; bands</h3>
            <div className="mt-3 space-y-2 text-xs">
              <Line label="EMA 20" value={fmt(derived.bundle.ema20, dp)} />
              <Line label="EMA 50" value={fmt(derived.bundle.ema50, dp)} />
              <Line label="EMA 200" value={fmt(derived.bundle.ema200, dp)} />
              <Line label="SMA 50" value={fmt(derived.sma50, dp)} />
              <Line label="SMA 200" value={fmt(derived.sma200, dp)} />
              <Line label="Bollinger upper" value={fmt(derived.bbUpper, dp)} />
              <Line label="Bollinger middle" value={fmt(derived.bbMiddle, dp)} />
              <Line label="Bollinger lower" value={fmt(derived.bbLower, dp)} />
              <Line label="ATR (14)" value={fmt(derived.bundle.atr14, dp)} />
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-sm font-semibold">Volume</h3>
            <div className="mt-3 space-y-2 text-xs">
              <Line label="Last volume" value={fmt(derived.bundle.lastVolume, 2)} />
              <Line label="Average volume" value={fmt(derived.bundle.avgVolume, 2)} />
              <Line label="Volume ratio" value={derived.bundle.volumeRatio !== null ? `${derived.bundle.volumeRatio.toFixed(2)}×` : '—'} />
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-sm font-semibold">Support &amp; resistance</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xs uppercase tracking-wide text-content-muted">Resistance</p>
                <ul className="mt-1 space-y-1 text-xs">
                  {derived.resistance.length === 0 ? <li className="text-content-muted">—</li> : null}
                  {derived.resistance
                    .slice()
                    .reverse()
                    .map((l) => (
                      <li key={l.price} className="flex justify-between tabular-nums">
                        <span className="text-content">{formatPrice(l.price, dp)}</span>
                        <span className="text-content-muted">{l.touches}×</span>
                      </li>
                    ))}
                </ul>
              </div>
              <div>
                <p className="text-2xs uppercase tracking-wide text-content-muted">Support</p>
                <ul className="mt-1 space-y-1 text-xs">
                  {derived.support.length === 0 ? <li className="text-content-muted">—</li> : null}
                  {derived.support.map((l) => (
                    <li key={l.price} className="flex justify-between tabular-nums">
                      <span className="text-content">{formatPrice(l.price, dp)}</span>
                      <span className="text-content-muted">{l.touches}×</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-3 text-2xs text-content-muted">
              Levels are derived from swing pivots in the loaded candles and are informational only.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}

function fmt(v: number | null, dp: number): string {
  return v === null ? '—' : formatPrice(v, dp);
}

function Line({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="capitalize text-content-secondary">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-medium capitalize tabular-nums text-content">{value}</span>
        {hint ? <span className="text-2xs text-content-muted">{hint}</span> : null}
      </span>
    </div>
  );
}
