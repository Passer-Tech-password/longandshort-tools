import type { Candle, Quote, Timeframe } from '@/types/market';
import type { MarketDataProvider } from './types';

/**
 * Binance public market data (spot, USDT-M futures, COIN-M futures).
 * These REST endpoints require no API key.
 */
const HOSTS: Record<BinanceVariant, string> = {
  spot: 'https://api.binance.com',
  futures: 'https://fapi.binance.com',
  coinm: 'https://dapi.binance.com',
};

type BinanceVariant = 'spot' | 'futures' | 'coinm';

const INTERVALS: Record<Timeframe, string> = {
  '1m': '1m',
  '5m': '5m',
  '15m': '15m',
  '30m': '30m',
  '1h': '1h',
  '4h': '4h',
  '1d': '1d',
  '1w': '1w',
};

export class BinanceProvider implements MarketDataProvider {
  readonly id: string;
  private base: string;
  private variant: BinanceVariant;

  constructor(variant: BinanceVariant, id: string, baseUrl?: string) {
    this.variant = variant;
    this.id = id;
    this.base = baseUrl || HOSTS[variant];
  }

  isConfigured(): boolean {
    return true;
  }

  unavailableReason(): string {
    return '';
  }

  private tickerPath(): string {
    return this.variant === 'spot' ? '/api/v3/ticker/24hr' : this.variant === 'futures' ? '/fapi/v1/ticker/24hr' : '/dapi/v1/ticker/24hr';
  }

  private klinesPath(): string {
    return this.variant === 'spot' ? '/api/v3/klines' : this.variant === 'futures' ? '/fapi/v1/klines' : '/dapi/v1/klines';
  }

  async getQuote(symbol: string, providerSymbol: string): Promise<Quote> {
    const url = `${this.base}${this.tickerPath()}?symbol=${encodeURIComponent(providerSymbol)}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Binance ticker failed (${res.status})`);
    const data = (await res.json()) as Record<string, string>;

    const price = Number(data.lastPrice);
    if (!Number.isFinite(price)) throw new Error('Binance returned no last price.');

    const changePercent = Number(data.priceChangePercent);
    const change = Number(data.priceChange);

    return {
      symbol,
      price,
      high24h: numberOrUndefined(data.highPrice),
      low24h: numberOrUndefined(data.lowPrice),
      change24h: Number.isFinite(change) ? change : undefined,
      changePercent24h: Number.isFinite(changePercent) ? changePercent : undefined,
      volume24h: numberOrUndefined(data.quoteVolume ?? data.volume),
      status: 'live',
      source: this.id,
      updatedAt: Number(data.closeTime) || Date.now(),
    };
  }

  async getCandles(symbol: string, providerSymbol: string, timeframe: Timeframe, limit: number): Promise<Candle[]> {
    const url = `${this.base}${this.klinesPath()}?symbol=${encodeURIComponent(providerSymbol)}&interval=${
      INTERVALS[timeframe]
    }&limit=${Math.min(Math.max(limit, 1), 1000)}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Binance klines failed (${res.status})`);
    const rows = (await res.json()) as unknown[];
    if (!Array.isArray(rows)) throw new Error('Binance returned an unexpected klines payload.');

    return rows.map((row) => {
      const r = row as (string | number)[];
      return {
        time: Math.floor(Number(r[0]) / 1000),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]),
      };
    });
  }
}

function numberOrUndefined(v: string | undefined): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}
