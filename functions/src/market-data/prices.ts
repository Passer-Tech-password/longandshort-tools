/**
 * Minimal, self-contained price lookup for background jobs.
 *
 * Background jobs cannot import the Next.js market-data service, so this module
 * mirrors the subset of symbol mappings required for alert evaluation and
 * payment reconciliation. Unmapped symbols return `null` — a price is NEVER
 * fabricated.
 */

import {
  BINANCE_FUTURES_URL,
  BINANCE_SPOT_URL,
  FINNHUB_API_KEY,
  FINNHUB_URL,
  TWELVEDATA_API_KEY,
  TWELVEDATA_URL,
} from '../config';

type Provider = 'binance-spot' | 'binance-futures' | 'twelvedata' | 'finnhub';

interface Mapping {
  provider: Provider;
  providerSymbol: string;
}

const SYMBOL_MAP: Record<string, Mapping> = {
  BTCUSDT: { provider: 'binance-spot', providerSymbol: 'BTCUSDT' },
  'ETHUSDT.SPOT': { provider: 'binance-spot', providerSymbol: 'ETHUSDT' },
  'BTCUSDT.PERP': { provider: 'binance-futures', providerSymbol: 'BTCUSDT' },
  'ETHUSDT.PERP': { provider: 'binance-futures', providerSymbol: 'ETHUSDT' },
  'SOLUSDT.PERP': { provider: 'binance-futures', providerSymbol: 'SOLUSDT' },
  EURUSD: { provider: 'twelvedata', providerSymbol: 'EUR/USD' },
  GBPUSD: { provider: 'twelvedata', providerSymbol: 'GBP/USD' },
  USDJPY: { provider: 'twelvedata', providerSymbol: 'USD/JPY' },
  XAUUSD: { provider: 'twelvedata', providerSymbol: 'XAU/USD' },
  XAGUSD: { provider: 'twelvedata', providerSymbol: 'XAG/USD' },
  AAPL: { provider: 'finnhub', providerSymbol: 'AAPL' },
  MSFT: { provider: 'finnhub', providerSymbol: 'MSFT' },
  NVDA: { provider: 'finnhub', providerSymbol: 'NVDA' },
  TSLA: { provider: 'finnhub', providerSymbol: 'TSLA' },
  NAS100: { provider: 'finnhub', providerSymbol: 'QQQ' },
  SPX500: { provider: 'finnhub', providerSymbol: 'SPY' },
  US30: { provider: 'finnhub', providerSymbol: 'DIA' },
};

async function getJson(url: string, headers?: Record<string, string>): Promise<unknown | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function asNumber(value: unknown): number | null {
  // Providers return prices as strings or numbers; accept both.
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(n) ? n : null;
}

/** Latest price for an internal symbol, or `null` when genuinely unavailable. */
export async function fetchPrice(symbol: string): Promise<number | null> {
  const mapping = SYMBOL_MAP[symbol];
  if (!mapping) return null;

  switch (mapping.provider) {
    case 'binance-spot': {
      const json = (await getJson(`${BINANCE_SPOT_URL}/api/v3/ticker/price?symbol=${mapping.providerSymbol}`)) as
        | { price?: string }
        | null;
      return json ? asNumber(json.price) : null;
    }
    case 'binance-futures': {
      const json = (await getJson(`${BINANCE_FUTURES_URL}/fapi/v1/ticker/price?symbol=${mapping.providerSymbol}`)) as
        | { price?: string }
        | null;
      return json ? asNumber(json.price) : null;
    }
    case 'twelvedata': {
      if (!TWELVEDATA_API_KEY) return null;
      const json = (await getJson(
        `${TWELVEDATA_URL}/price?symbol=${encodeURIComponent(mapping.providerSymbol)}&apikey=${TWELVEDATA_API_KEY}`
      )) as { price?: string } | null;
      return json ? asNumber(json.price) : null;
    }
    case 'finnhub': {
      if (!FINNHUB_API_KEY) return null;
      const json = (await getJson(
        `${FINNHUB_URL}/quote?symbol=${encodeURIComponent(mapping.providerSymbol)}&token=${FINNHUB_API_KEY}`
      )) as { c?: number } | null;
      return json ? asNumber(json.c) : null;
    }
    default:
      return null;
  }
}
