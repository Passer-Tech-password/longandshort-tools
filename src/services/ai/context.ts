import type { MarketContext } from '@/types/ai';
import type { Timeframe } from '@/types/market';
import { TIMEFRAMES } from '@/types/market';
import { getInstrument } from '@/engines/instruments';
import { computeIndicatorBundle } from '@/engines/indicators';
import { getCandles, getQuote } from '@/services/market-data';

/**
 * Builds the grounded market context handed to the AI. Every value originates
 * from the live market data service; when data is missing we fail with an
 * explicit reason instead of substituting estimates.
 */

const MIN_CANDLES = 50;
const CANDLE_LIMIT = 250;

export type ContextResult = { ok: true; context: MarketContext } | { ok: false; reason: string };

function timeframeSeconds(tf: Timeframe): number {
  return TIMEFRAMES.find((t) => t.id === tf)?.seconds ?? 3600;
}

export async function buildMarketContext(symbol: string, timeframe: Timeframe): Promise<ContextResult> {
  const spec = getInstrument(symbol);
  if (!spec) return { ok: false, reason: `Unknown instrument "${symbol}".` };

  let quote;
  try {
    quote = await getQuote(symbol);
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'Live quote unavailable.' };
  }

  let candles;
  try {
    candles = await getCandles(symbol, timeframe, CANDLE_LIMIT);
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'Historical candles unavailable.' };
  }

  if (candles.length < MIN_CANDLES) {
    return {
      ok: false,
      reason: `Only ${candles.length} ${timeframe} candles are available for ${symbol}; at least ${MIN_CANDLES} are required for a reliable analysis.`,
    };
  }

  const closes = candles.map((c) => c.close);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);
  const volumes = candles.map((c) => c.volume ?? 0);

  const bundle = computeIndicatorBundle(highs, lows, closes, volumes);
  const indicators: Record<string, number | null> = {
    ema20: bundle.ema20,
    ema50: bundle.ema50,
    ema200: bundle.ema200,
    sma20: bundle.sma20,
    rsi14: bundle.rsi14,
    macd: bundle.macd,
    macdSignal: bundle.macdSignal,
    macdHistogram: bundle.macdHistogram,
    bbUpper: bundle.bbUpper,
    bbMiddle: bundle.bbMiddle,
    bbLower: bundle.bbLower,
    atr14: bundle.atr14,
    avgVolume: bundle.avgVolume,
    lastVolume: bundle.lastVolume,
    volumeRatio: bundle.volumeRatio,
    trendStrengthPercent: bundle.trend.strengthPercent,
  };

  const lastCandleMs = (candles[candles.length - 1]?.time ?? Math.floor(Date.now() / 1000)) * 1000;

  return {
    ok: true,
    context: {
      symbol,
      category: spec.category,
      timeframe,
      quote: {
        price: quote.price,
        changePercent24h: quote.changePercent24h,
        status: quote.status,
        updatedAt: quote.updatedAt,
      },
      candles: { closes, highs, lows, volumes, lastTime: lastCandleMs },
      indicators,
    },
  };
}

/** Whether the underlying data is fresh enough to analyse. */
export function isContextFresh(context: MarketContext, now = Date.now()): boolean {
  if (context.quote.status === 'unavailable') return false;
  const window = Math.max(2 * timeframeSeconds(context.timeframe) * 1000, 5 * 60_000);
  return now - context.candles.lastTime <= window;
}
