import type { Candle, Quote, Timeframe } from '@/types/market';

/**
 * Market data provider contract.
 *
 * Providers are additive and optional. A provider that is not configured simply
 * reports itself as unavailable — the app must never substitute fabricated or
 * stale values for missing data.
 */
export interface MarketDataProvider {
  /** Stable provider id, e.g. "binance". */
  readonly id: string;
  /** Whether the provider has everything it needs to make requests. */
  isConfigured(): boolean;
  /** Human-readable reason when not configured. */
  unavailableReason(): string;
  getQuote(symbol: string, providerSymbol: string): Promise<Quote>;
  getCandles(symbol: string, providerSymbol: string, timeframe: Timeframe, limit: number): Promise<Candle[]>;
}

/** Thrown when no provider can serve a symbol. Surfaced honestly in the UI. */
export class MarketDataUnavailableError extends Error {
  code = 'MARKET_DATA_UNAVAILABLE';
  constructor(message: string) {
    super(message);
    this.name = 'MarketDataUnavailableError';
  }
}

export interface ProviderStatus {
  id: string;
  label: string;
  configured: boolean;
  covers: string[];
  reason: string;
}
