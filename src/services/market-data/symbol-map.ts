import type { MarketCategory } from '@/types/market';

export type ProviderId = 'binance' | 'binance-futures' | 'binance-coinm' | 'twelvedata' | 'finnhub';

export interface ProviderMapping {
  provider: ProviderId;
  providerSymbol: string;
  /** Optional per-provider note shown in the UI (e.g. proxy symbol used). */
  note?: string;
}

/**
 * Maps internal instrument symbols to provider-specific symbols.
 *
 * Only markets we can genuinely source are mapped. Symbols without a mapping
 * resolve to an honest "unavailable" state rather than a fabricated price.
 */
export const SYMBOL_MAP: Record<string, ProviderMapping> = {
  // Crypto · spot (Binance public REST — no key required)
  BTCUSDT: { provider: 'binance', providerSymbol: 'BTCUSDT' },
  'ETHUSDT.SPOT': { provider: 'binance', providerSymbol: 'ETHUSDT' },

  // Crypto · linear perpetual futures (Binance USDT-M)
  'BTCUSDT.PERP': { provider: 'binance-futures', providerSymbol: 'BTCUSDT' },
  'ETHUSDT.PERP': { provider: 'binance-futures', providerSymbol: 'ETHUSDT' },
  'SOLUSDT.PERP': { provider: 'binance-futures', providerSymbol: 'SOLUSDT' },

  // Crypto · inverse (Binance COIN-M)
  'BTCUSD.INVERSE': { provider: 'binance-coinm', providerSymbol: 'BTCUSD_PERP' },

  // Forex (Twelve Data)
  EURUSD: { provider: 'twelvedata', providerSymbol: 'EUR/USD' },
  GBPUSD: { provider: 'twelvedata', providerSymbol: 'GBP/USD' },
  USDJPY: { provider: 'twelvedata', providerSymbol: 'USD/JPY' },

  // Commodities (Twelve Data)
  XAUUSD: { provider: 'twelvedata', providerSymbol: 'XAU/USD' },
  XAGUSD: { provider: 'twelvedata', providerSymbol: 'XAG/USD' },
  WTIUSD: { provider: 'twelvedata', providerSymbol: 'WTI/USD' },

  // Equities (Finnhub)
  AAPL: { provider: 'finnhub', providerSymbol: 'AAPL' },
  MSFT: { provider: 'finnhub', providerSymbol: 'MSFT' },
  NVDA: { provider: 'finnhub', providerSymbol: 'NVDA' },
  TSLA: { provider: 'finnhub', providerSymbol: 'TSLA' },

  // Indices — mapped via ETF proxies where a direct index feed is unavailable.
  NAS100: { provider: 'finnhub', providerSymbol: 'QQQ', note: 'Tracked via the QQQ ETF as a proxy for NASDAQ 100.' },
  SPX500: { provider: 'finnhub', providerSymbol: 'SPY', note: 'Tracked via the SPY ETF as a proxy for the S&P 500.' },
  US30: { provider: 'finnhub', providerSymbol: 'DIA', note: 'Tracked via the DIA ETF as a proxy for the Dow Jones.' },

  // Exchange-listed futures (ES, NQ, GC) have no free real-time feed mapped here.
};

export function resolveMapping(symbol: string): ProviderMapping | undefined {
  return SYMBOL_MAP[symbol];
}

/** Provider mapping note (e.g. proxy symbol) for transparent UI labelling. */
export function mappingNote(symbol: string): string | undefined {
  return SYMBOL_MAP[symbol]?.note;
}

/** Categories we can currently source. */
export const SUPPORTED_CATEGORIES: MarketCategory[] = [
  'crypto-spot',
  'crypto-futures-linear',
  'crypto-futures-inverse',
  'forex',
  'commodities',
  'stocks',
  'indices',
];
