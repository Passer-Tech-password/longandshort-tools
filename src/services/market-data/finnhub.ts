import type { Candle, Quote, Timeframe } from '@/types/market';
import type { MarketDataProvider } from './types';

/**
 * Finnhub — equities and ETF proxies for indices. Requires an API key.
 * Note: intraday candles may require a paid plan; failures degrade to an honest
 * "unavailable" state rather than a fabricated series.
 */
const RESOLUTIONS: Record<Timeframe, string> = {
  '1m': '1',
  '5m': '5',
  '15m': '15',
  '30m': '30',
  '1h': '60',
  '4h': '60', // Finnhub offers up to 60m intraday on the free resolution set
  '1d': 'D',
  '1w': 'W',
};

export class FinnhubProvider implements MarketDataProvider {
  readonly id = 'finnhub';
  private apiKey: string;
  private base = 'https://finnhub.io/api/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  unavailableReason(): string {
    return 'Set FINNHUB_API_KEY to enable equity and index data.';
  }

  async getQuote(symbol: string, providerSymbol: string): Promise<Quote> {
    const url = `${this.base}/quote?symbol=${encodeURIComponent(providerSymbol)}&token=${this.apiKey}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Finnhub quote failed (${res.status})`);
    const data = (await res.json()) as Record<string, number>;
    const price = Number(data.c);
    if (!Number.isFinite(price) || price === 0) throw new Error('Finnhub returned no price.');

    const prev = Number(data.pc);
    return {
      symbol,
      price,
      high24h: numberOrUndefined(data.h),
      low24h: numberOrUndefined(data.l),
      change24h: Number.isFinite(prev) && prev > 0 ? price - prev : undefined,
      changePercent24h: Number.isFinite(prev) && prev > 0 ? ((price - prev) / prev) * 100 : undefined,
      status: 'delayed',
      source: this.id,
      updatedAt: Number(data.t) ? Number(data.t) * 1000 : Date.now(),
    };
  }

  async getCandles(symbol: string, providerSymbol: string, timeframe: Timeframe, limit: number): Promise<Candle[]> {
    const seconds = timeframeToSeconds(timeframe) * limit;
    const to = Math.floor(Date.now() / 1000);
    const from = to - seconds;
    const url = `${this.base}/stock/candle?symbol=${encodeURIComponent(providerSymbol)}&resolution=${
      RESOLUTIONS[timeframe]
    }&from=${from}&to=${to}&token=${this.apiKey}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Finnhub candles failed (${res.status})`);
    const data = (await res.json()) as { s?: string; t?: number[]; o?: number[]; h?: number[]; l?: number[]; c?: number[]; v?: number[] };
    if (data.s !== 'ok' || !data.t || !data.c) throw new Error('Finnhub candle data is unavailable on this plan.');

    return data.t.map((t, i) => ({
      time: t,
      open: data.o![i],
      high: data.h![i],
      low: data.l![i],
      close: data.c![i],
      volume: data.v?.[i],
    }));
  }
}

function timeframeToSeconds(tf: Timeframe): number {
  const map: Record<Timeframe, number> = {
    '1m': 60,
    '5m': 300,
    '15m': 900,
    '30m': 1800,
    '1h': 3600,
    '4h': 14400,
    '1d': 86400,
    '1w': 604800,
  };
  return map[tf];
}

function numberOrUndefined(v: unknown): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) && n !== 0 ? n : undefined;
}
