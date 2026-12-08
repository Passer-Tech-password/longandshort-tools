import type { MarketCategory, Timeframe } from './market';

export type AiSignal = 'LONG' | 'SHORT' | 'NEUTRAL' | 'WAIT' | 'INSUFFICIENT_DATA';

export type TrendStrength = 'weak' | 'moderate' | 'strong';

export interface AiTechnicalObservation {
  indicator: string;
  value?: number;
  reading: string;
}

/**
 * Structured, schema-validated AI analysis. The model may only describe data we
 * supplied; numeric fields are cross-checked against the market context.
 */
export interface AiAnalysis {
  id: string;
  symbol: string;
  category: MarketCategory;
  timeframe: Timeframe;

  signal: AiSignal;
  bias: 'bullish' | 'bearish' | 'neutral';
  trendStrength: TrendStrength;

  /** Reference price used for the analysis (from market data, never invented). */
  referencePrice: number;

  entryZone?: { low: number; high: number };
  invalidationLevel?: number;
  targetZones?: { low: number; high: number }[];

  riskRewardEstimate?: number;
  /** Only populated when statistically calibrated; otherwise null. */
  confidenceScore: number | null;

  observations: AiTechnicalObservation[];
  reasoning: string;
  riskWarnings: string[];

  /** Provider + model that produced this analysis. */
  provider: string;
  model: string;

  /** When the analysis was generated. */
  createdAt: number;
  /** Timestamp of the newest market data point used. */
  dataTimestamp: number;
  /** Whether the underlying data was fresh enough to analyse. */
  dataFresh: boolean;
}

export interface MarketContext {
  symbol: string;
  category: MarketCategory;
  timeframe: Timeframe;
  quote: {
    price: number;
    changePercent24h?: number;
    status: 'live' | 'delayed' | 'stale' | 'unavailable';
    updatedAt: number;
  };
  candles: {
    closes: number[];
    highs: number[];
    lows: number[];
    volumes: number[];
    lastTime: number;
  };
  indicators: Record<string, number | null>;
}
