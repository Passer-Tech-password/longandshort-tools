import type { AiAnalysis, MarketContext } from '@/types/ai';
import type { Timeframe } from '@/types/market';
import { getInstrument } from '@/engines/instruments';
import { buildMarketContext, isContextFresh } from './context';
import { createAiProvider } from './provider';
import { aiResponseSchema, checkGrounding, extractJson, sanitizeLevels, type AiResponse } from './schema';
import { AiAnalysisError, AiUnavailableError, type AiStatus } from './types';

export * from './types';
export { createAiProvider } from './provider';

const SYSTEM_PROMPT = [
  'You are a market analysis assistant embedded in a trading calculator app.',
  'Base every statement strictly on the market data provided in the user message.',
  'NEVER invent, recall or guess prices, levels, indicators or news that were not supplied.',
  'If the supplied data is insufficient to form a view, set "signal" to "INSUFFICIENT_DATA",',
  'set "confidenceScore" to null and explain why in "reasoning".',
  'Only set a numeric "confidenceScore" when the supplied data genuinely justifies it; otherwise null.',
  'Return ONLY a single JSON object — no prose, no markdown fences — with these fields:',
  'signal (LONG | SHORT | NEUTRAL | WAIT | INSUFFICIENT_DATA), bias (bullish | bearish | neutral),',
  'trendStrength (weak | moderate | strong), referencePrice (the current price from the data),',
  'entryZone {low, high}? , invalidationLevel?, targetZones [{low, high}]?, riskRewardEstimate?,',
  'confidenceScore (0-100 or null), observations [{indicator, value?, reading}], reasoning, riskWarnings [].',
].join(' ');

export function getAiStatus(): AiStatus {
  const provider = createAiProvider();
  const configured = provider.isConfigured();
  return {
    configured,
    provider: provider.id,
    model: provider.model,
    reason: configured ? 'AI provider configured.' : provider.unavailableReason(),
  };
}

function analysisId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildPrompt(context: MarketContext): string {
  const n = context.candles.closes.length;
  const tail = 60;
  const recentCandles: { open: number; high: number; low: number; close: number; volume: number }[] = [];
  for (let i = Math.max(0, n - tail); i < n; i++) {
    recentCandles.push({
      open: i > 0 ? context.candles.closes[i - 1] : context.candles.closes[i],
      high: context.candles.highs[i],
      low: context.candles.lows[i],
      close: context.candles.closes[i],
      volume: context.candles.volumes[i],
    });
  }

  return JSON.stringify({
    symbol: context.symbol,
    category: context.category,
    timeframe: context.timeframe,
    currentPrice: context.quote.price,
    changePercent24h: context.quote.changePercent24h ?? null,
    quoteStatus: context.quote.status,
    quotesObservedAt: new Date(context.quote.updatedAt).toISOString(),
    latestCandleAt: new Date(context.candles.lastTime).toISOString(),
    candleCount: n,
    indicators: context.indicators,
    recentCandles,
  });
}

function insufficientAnalysis(
  symbol: string,
  timeframe: Timeframe,
  category: MarketContext['category'],
  reason: string,
  context: MarketContext | null
): AiAnalysis {
  return {
    id: analysisId(),
    symbol,
    category,
    timeframe,
    signal: 'INSUFFICIENT_DATA',
    bias: 'neutral',
    trendStrength: 'weak',
    referencePrice: context?.quote.price ?? 0,
    confidenceScore: null,
    observations: [],
    reasoning: reason,
    riskWarnings: [],
    provider: 'none',
    model: 'none',
    createdAt: Date.now(),
    dataTimestamp: context?.candles.lastTime ?? 0,
    dataFresh: false,
  };
}

function toAnalysis(parsed: AiResponse, context: MarketContext, dataFresh: boolean, warnings: string[]): AiAnalysis {
  const provider = createAiProvider();
  return {
    id: analysisId(),
    symbol: context.symbol,
    category: context.category,
    timeframe: context.timeframe,
    signal: parsed.signal,
    bias: parsed.bias,
    trendStrength: parsed.trendStrength,
    referencePrice: parsed.referencePrice,
    entryZone: parsed.entryZone,
    invalidationLevel: parsed.invalidationLevel,
    targetZones: parsed.targetZones,
    riskRewardEstimate: parsed.riskRewardEstimate,
    confidenceScore: parsed.confidenceScore,
    observations: parsed.observations,
    reasoning: parsed.reasoning,
    riskWarnings: [...parsed.riskWarnings, ...warnings],
    provider: provider.id,
    model: provider.model,
    createdAt: Date.now(),
    dataTimestamp: context.candles.lastTime,
    dataFresh,
  };
}

/**
 * Produce a grounded analysis for a symbol/timeframe.
 *
 * Returns an INSUFFICIENT_DATA analysis (never a fabricated one) when the
 * underlying market data is missing or too thin. Throws AiUnavailableError when
 * no provider is configured and AiAnalysisError when the provider fails.
 */
export async function analyzeMarket(symbol: string, timeframe: Timeframe): Promise<AiAnalysis> {
  const provider = createAiProvider();
  if (!provider.isConfigured()) throw new AiUnavailableError(provider.unavailableReason());

  const spec = getInstrument(symbol);
  if (!spec) throw new AiAnalysisError(`Unknown instrument "${symbol}".`);

  const result = await buildMarketContext(symbol, timeframe);
  if (!result.ok) {
    return insufficientAnalysis(symbol, timeframe, spec.category, result.reason, null);
  }

  const context = result.context;
  const dataFresh = isContextFresh(context);

  let raw: string;
  try {
    raw = await provider.complete(SYSTEM_PROMPT, buildPrompt(context));
  } catch (err) {
    throw err instanceof AiUnavailableError ? err : new AiUnavailableError('Could not reach the AI provider.');
  }

  const json = extractJson(raw);
  const parsedResult = aiResponseSchema.safeParse(json);
  if (!parsedResult.success) {
    throw new AiAnalysisError(
      'The AI provider returned a response that did not match the required structure. Please try again.'
    );
  }

  const grounding = checkGrounding(parsedResult.data, context);
  if (!grounding.ok) throw new AiAnalysisError(grounding.reason);

  const { parsed, warnings } = sanitizeLevels(parsedResult.data, context);
  return toAnalysis(parsed, context, dataFresh, warnings);
}
