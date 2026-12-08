import type { Candle, Quote, Timeframe } from '@/types/market';
import type { MarketDataProvider } from './types';

/** Twelve Data — forex, commodities and indices. Requires an API key. */
const INTERVALS: Record<Timeframe, string> = {
  '1m': '1min',
  '5m': '5min',
  '15m': '15min',
  '30m': '30min',
  '1h': '1h',
  '4h': '4h',
  '1d': '1day',
  '1w': '1week',
};

export class TwelveDataProvider implements MarketDataProvider {
  readonly id = 'twelvedata';
  private apiKey: string;
  private base = 'https://api.twelvedata.com';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  unavailableReason(): string {
    return 'Set TWELVEDATA_API_KEY to enable forex, commodity and index data.';
  }

  async getQuote(symbol: string, providerSymbol: string): Promise<Quote> {
    const url = `${this.base}/quote?symbol=${encodeURIComponent(providerSymbol)}&apikey=${this.apiKey}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Twelve Data quote failed (${res.status})`);
    const data = (await res.json()) as Record<string, unknown>;
    if (data.status === 'error') throw new Error(String(data.message ?? 'Twelve Data error'));

    const price = Number(data.close);
    if (!Number.isFinite(price)) throw new Error('Twelve Data returned no close price.');

    return {
      symbol,
      price,
      high24h: numberOrUndefined(data.high),
      low24h: numberOrUndefined(data.low),
      change24h: numberOrUndefined(data.change),
      changePercent24h: numberOrUndefined(data.percent_change),
      volume24h: numberOrUndefined(data.volume),
      status: 'delayed',
      source: this.id,
      updatedAt: Date.now(),
    };
  }

  async getCandles(symbol: string, providerSymbol: string, timeframe: Timeframe, limit: number): Promise<Candle[]> {
    const url = `${this.base}/time_series?symbol=${encodeURIComponent(providerSymbol)}&interval=${
      INTERVALS[timeframe]
    }&outputsize=${limit}&apikey=${this.apiKey}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Twelve Data series failed (${res.status})`);
    const data = (await res.json()) as { values?: Array<Record<string, string>>; status?: string; message?: string };
    if (data.status === 'error') throw new Error(String(data.message ?? 'Twelve Data error'));
    if (!data.values) throw new Error('Twelve Data returned no series.');

    return data.values
      .map((v) => ({
        time: Math.floor(new Date(`${v.datetime}Z`).getTime() / 1000),
        open: Number(v.open),
        high: Number(v.high),
        low: Number(v.low),
        close: Number(v.close),
        volume: v.volume ? Number(v.volume) : undefined,
      }))
      .filter((c) => Number.isFinite(c.close))
      .reverse();
  }
}

function numberOrUndefined(v: unknown): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}
