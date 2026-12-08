/**
 * Market taxonomy shared by the calculation engine, market data adapters and UI.
 * Nothing here is a price — instruments describe *contract specifications* only.
 */

export type MarketCategory =
  | 'crypto-spot'
  | 'crypto-futures-linear'
  | 'crypto-futures-inverse'
  | 'forex'
  | 'stocks'
  | 'indices'
  | 'commodities'
  | 'futures';

export type MarginMode = 'isolated' | 'cross';

export type FeeModel = 'percentage' | 'flat' | 'tiered';

export interface InstrumentSpec {
  /** Stable internal id, e.g. "BTCUSDT". */
  symbol: string;
  /** Human readable name, e.g. "Bitcoin / TetherUS". */
  name: string;
  category: MarketCategory;
  /** Currency the instrument is quoted in (P&L denomination for linear). */
  quoteCurrency: string;
  /** Base currency / contract asset (crypto inverse P&L is in base). */
  baseCurrency: string;
  /** Currency the contract settles in when different from quote. */
  settlementCurrency?: string;
  /** Units of the underlying per 1 unit of quantity. */
  contractMultiplier: number;
  /** Minimum tradable quantity. */
  minQuantity: number;
  /** Quantity step. */
  quantityStep: number;
  /** Decimal places for price display. */
  pricePrecision: number;
  /** Decimal places for quantity display. */
  quantityPrecision: number;
  /** Default leverage when the exchange offers tiers. */
  defaultLeverage: number;
  maxLeverage: number;
  /** Initial margin rate as a fraction (0.01 = 1%). Overrides 1/leverage when set. */
  initialMarginRate?: number;
  /** Maintenance margin rate as a fraction. */
  maintenanceMarginRate?: number;
  /** Taker fee rate as a fraction (0.0004 = 0.04%) for percentage models. */
  takerFeeRate: number;
  feeModel: FeeModel;
  /** For forex: value of 1 pip in quote currency per 1 unit. */
  pipSize?: number;
  /** Whether the exchange liquidation model is known/derivable. */
  liquidationModelSupported: boolean;
  /** Free-form assumptions surfaced in the UI. */
  assumptions?: string[];
}

export type DataStatus = 'live' | 'delayed' | 'stale' | 'unavailable';

export interface Quote {
  symbol: string;
  price: number;
  bid?: number;
  ask?: number;
  change24h?: number;
  changePercent24h?: number;
  volume24h?: number;
  high24h?: number;
  low24h?: number;
  /** Data freshness marker — never present stale data as live. */
  status: DataStatus;
  /** Source provider id, e.g. "binance". */
  source: string;
  /** Server timestamp (ms) when the value was observed. */
  updatedAt: number;
}

export interface Candle {
  /** Unix seconds. */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w';

export const TIMEFRAMES: { id: Timeframe; label: string; seconds: number }[] = [
  { id: '1m', label: '1m', seconds: 60 },
  { id: '5m', label: '5m', seconds: 300 },
  { id: '15m', label: '15m', seconds: 900 },
  { id: '30m', label: '30m', seconds: 1800 },
  { id: '1h', label: '1H', seconds: 3600 },
  { id: '4h', label: '4H', seconds: 14400 },
  { id: '1d', label: '1D', seconds: 86400 },
  { id: '1w', label: '1W', seconds: 604800 },
];
