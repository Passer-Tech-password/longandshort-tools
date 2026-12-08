import { z } from 'zod';
import type { MarketContext } from '@/types/ai';

/**
 * Structured schema for AI output plus grounding checks.
 *
 * The model may only describe the data we supplied. Its reference price is
 * verified against the live quote, and any price levels that fall implausibly
 * far from the market are discarded so a hallucinated level can never reach the
 * UI unflagged.
 */

const zone = z.object({ low: z.number().finite(), high: z.number().finite() });

export const aiResponseSchema = z.object({
  signal: z.enum(['LONG', 'SHORT', 'NEUTRAL', 'WAIT', 'INSUFFICIENT_DATA']),
  bias: z.enum(['bullish', 'bearish', 'neutral']),
  trendStrength: z.enum(['weak', 'moderate', 'strong']),
  referencePrice: z.number().finite().positive(),
  entryZone: zone.optional(),
  invalidationLevel: z.number().finite().positive().optional(),
  targetZones: z.array(zone).max(4).optional(),
  riskRewardEstimate: z.number().finite().nonnegative().optional(),
  confidenceScore: z.number().finite().min(0).max(100).nullable(),
  observations: z
    .array(
      z.object({
        indicator: z.string().min(1).max(60),
        value: z.number().finite().optional(),
        reading: z.string().min(1).max(400),
      })
    )
    .max(12),
  reasoning: z.string().min(1).max(2000),
  riskWarnings: z.array(z.string().min(1).max(400)).max(10),
});

export type AiResponse = z.infer<typeof aiResponseSchema>;

/** Max tolerated deviation between the model's reference price and the live price. */
const PRICE_TOLERANCE = 0.03;
/** Max distance a level may sit from the live price before it is discarded. */
const LEVEL_BAND = 0.3;

export type GroundingResult = { ok: true } | { ok: false; reason: string };

/** Reject an analysis whose reference price does not match the supplied data. */
export function checkGrounding(parsed: AiResponse, context: MarketContext): GroundingResult {
  const price = context.quote.price;
  if (!(price > 0)) return { ok: true };
  // An explicit INSUFFICIENT_DATA result makes no price claim, so there is nothing to verify.
  if (parsed.signal === 'INSUFFICIENT_DATA') return { ok: true };
  const drift = Math.abs(parsed.referencePrice - price) / price;
  if (drift > PRICE_TOLERANCE) {
    return {
      ok: false,
      reason: `The model reported a reference price (${parsed.referencePrice}) that does not match the live market price (${price}). The analysis was discarded.`,
    };
  }
  return { ok: true };
}

/** Drop levels that sit implausibly far from the live price, recording a warning. */
export function sanitizeLevels(parsed: AiResponse, context: MarketContext): { parsed: AiResponse; warnings: string[] } {
  const price = context.quote.price;
  if (!(price > 0)) return { parsed, warnings: [] };

  const warnings: string[] = [];
  const inBand = (v: number) => Number.isFinite(v) && Math.abs(v - price) <= price * LEVEL_BAND;

  let entryZone = parsed.entryZone;
  if (entryZone && (!inBand(entryZone.low) || !inBand(entryZone.high))) {
    entryZone = undefined;
    warnings.push('The suggested entry zone was discarded because it sits implausibly far from the live price.');
  }

  let invalidationLevel = parsed.invalidationLevel;
  if (invalidationLevel !== undefined && !inBand(invalidationLevel)) {
    invalidationLevel = undefined;
    warnings.push('The suggested invalidation level was discarded because it sits implausibly far from the live price.');
  }

  let targetZones = parsed.targetZones;
  if (targetZones) {
    const kept = targetZones.filter((z) => inBand(z.low) && inBand(z.high));
    if (kept.length !== targetZones.length) {
      warnings.push('Some suggested targets were discarded because they sit implausibly far from the live price.');
    }
    targetZones = kept.length ? kept : undefined;
  }

  return { parsed: { ...parsed, entryZone, invalidationLevel, targetZones }, warnings };
}

/** Extract a JSON object from model output that may be wrapped in prose or fences. */
export function extractJson(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}
