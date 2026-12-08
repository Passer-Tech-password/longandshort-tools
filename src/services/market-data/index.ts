import type { Candle, Quote, Timeframe } from '@/types/market';
import { serverConfig } from '@/lib/server-config';
import { BinanceProvider } from './binance';
import { FinnhubProvider } from './finnhub';
import { TwelveDataProvider } from './twelvedata';
import { resolveMapping, SYMBOL_MAP, type ProviderId } from './symbol-map';
import { MarketDataUnavailableError, type MarketDataProvider, type ProviderStatus } from './types';
import { getInstrument } from '@/engines/instruments';

/**
 * Market data router + short-lived cache.
 *
 * Resolves an internal instrument symbol to a provider chain, applies a small
 * server-side TTL cache, and returns honest status markers. When nothing can
 * serve a symbol we throw MarketDataUnavailableError — we never fabricate a
 * price or present stale data as live.
 */

const providers: Record<ProviderId, MarketDataProvider> = {
  binance: new BinanceProvider('spot', 'binance', serverConfig.marketData.binanceBaseUrl),
  'binance-futures': new BinanceProvider('futures', 'binance-futures'),
  'binance-coinm': new BinanceProvider('coinm', 'binance-coinm'),
  twelvedata: new TwelveDataProvider(serverConfig.marketData.twelveDataApiKey),
  finnhub: new FinnhubProvider(serverConfig.marketData.finnhubApiKey),
};

export function getProviderStatuses(): ProviderStatus[] {
  return [
    {
      id: 'binance',
      label: 'Binance (crypto spot & futures)',
      configured: true,
      covers: ['crypto-spot', 'crypto-futures-linear', 'crypto-futures-inverse'],
      reason: 'Public REST endpoints — no key required.',
    },
    {
      id: 'twelvedata',
      label: 'Twelve Data (forex & commodities)',
      configured: providers.twelvedata.isConfigured(),
      covers: ['forex', 'commodities'],
      reason: providers.twelvedata.unavailableReason(),
    },
    {
      id: 'finnhub',
      label: 'Finnhub (equities & index proxies)',
      configured: providers.finnhub.isConfigured(),
      covers: ['stocks', 'indices'],
      reason: providers.finnhub.unavailableReason(),
    },
  ];
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const quoteCache = new Map<string, CacheEntry<Quote>>();
const candleCache = new Map<string, CacheEntry<Candle[]>>();

const QUOTE_TTL_MS = 5_000;
const CANDLE_TTL_MS = 20_000;

function fromCache<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}

function toCache<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T, ttl: number) {
  cache.set(key, { value, expiresAt: Date.now() + ttl });
}

export function isSymbolSourceable(symbol: string): boolean {
  return Boolean(resolveMapping(symbol));
}

export async function getQuote(symbol: string): Promise<Quote> {
  const cached = fromCache(quoteCache, symbol);
  if (cached) return cached;

  const mapping = resolveMapping(symbol);
  if (!mapping) {
    throw new MarketDataUnavailableError(
      `No market data provider is mapped for ${symbol}. Historical and live data are not available for this instrument yet.`
    );
  }

  const provider = providers[mapping.provider];
  if (!provider.isConfigured()) {
    throw new MarketDataUnavailableError(provider.unavailableReason() || `Provider ${provider.id} is not configured.`);
  }

  const quote = await provider.getQuote(symbol, mapping.providerSymbol);
  toCache(quoteCache, symbol, quote, QUOTE_TTL_MS);
  return quote;
}

/** Returns a Quote, or an explicit unavailable marker — never a fake price. */
export async function getQuoteSafe(symbol: string): Promise<{ quote?: Quote; error?: string }> {
  try {
    return { quote: await getQuote(symbol) };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Market data unavailable.' };
  }
}

export async function getQuotes(symbols: string[]): Promise<Array<{ symbol: string; quote?: Quote; error?: string }>> {
  return Promise.all(symbols.map(async (symbol) => ({ symbol, ...(await getQuoteSafe(symbol)) })));
}

export async function getCandles(symbol: string, timeframe: Timeframe, limit = 200): Promise<Candle[]> {
  const key = `${symbol}:${timeframe}:${limit}`;
  const cached = fromCache(candleCache, key);
  if (cached) return cached;

  const mapping = resolveMapping(symbol);
  if (!mapping) {
    throw new MarketDataUnavailableError(`Candles are not available for ${symbol} yet.`);
  }
  const provider = providers[mapping.provider];
  if (!provider.isConfigured()) {
    throw new MarketDataUnavailableError(provider.unavailableReason());
  }

  const candles = await provider.getCandles(symbol, mapping.providerSymbol, timeframe, limit);
  toCache(candleCache, key, candles, CANDLE_TTL_MS);
  return candles;
}

export function instrumentSupportsLiveData(symbol: string): boolean {
  const spec = getInstrument(symbol);
  if (!spec) return false;
  return isSymbolSourceable(symbol);
}

export * from './types';
export { SYMBOL_MAP, mappingNote } from './symbol-map';
