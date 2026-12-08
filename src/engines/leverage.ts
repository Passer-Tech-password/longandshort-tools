import type { InstrumentSpec, MarginMode } from '@/types/market';
import { add, div, isPositive, mul, round, sub } from './decimal';

/**
 * Leverage & margin calculator (spec section 15).
 *
 * Distinguishes exchange-specific models (where the instrument declares a
 * supported liquidation model) from simplified estimates. A precise liquidation
 * price is NEVER shown when the required exchange information is unavailable.
 */

export interface LeverageInput {
  entryPrice: number;
  quantity: number;
  leverage: number;
  marginMode: MarginMode;
  accountBalance: number;
  contractMultiplier?: number;
  conversionRate?: number;
  /** Only used for the estimate path when the instrument supports it. */
  maintenanceMarginRate?: number;
  spec?: InstrumentSpec | null;
}

export interface LeverageResult {
  notionalExposure: number;
  initialMargin: number;
  maintenanceMargin?: number;
  marginUtilization: number;
  effectiveLeverage: number;
  liquidationPrice?: number;
  liquidationIsEstimate: boolean;
  liquidationSupported: boolean;
  notes: string[];
}

export function calculateLeverage(input: LeverageInput): LeverageResult {
  const notes: string[] = [];
  const multiplier = input.contractMultiplier ?? input.spec?.contractMultiplier ?? 1;
  const conversionRate = input.conversionRate ?? 1;
  const inverse = input.spec?.category === 'crypto-futures-inverse';

  const notionalLocal = inverse ? mul(input.quantity, multiplier) : mul(input.quantity, multiplier, input.entryPrice);
  const notionalExposure = round(mul(notionalLocal, conversionRate), 2);

  const initialMarginRate = input.spec?.initialMarginRate ?? div(1, Math.max(input.leverage, 1));
  const initialMargin = round(mul(notionalExposure, initialMarginRate), 2);

  const mmr = input.maintenanceMarginRate ?? input.spec?.maintenanceMarginRate;
  const maintenanceMargin = mmr !== undefined ? round(mul(notionalExposure, mmr), 2) : undefined;

  const marginUtilization = input.accountBalance > 0 ? round(mul(div(initialMargin, input.accountBalance), 100), 2) : 0;
  const effectiveLeverage = initialMargin > 0 ? round(div(notionalExposure, initialMargin), 2) : 0;

  let liquidationPrice: number | undefined;
  let liquidationIsEstimate = false;
  const supported = Boolean(input.spec?.liquidationModelSupported);

  if (supported && input.marginMode === 'isolated' && mmr !== undefined && initialMarginRate < 1) {
    const imr = initialMarginRate;
    // Liquidation estimate assumes isolated margin with no funding and a constant MMR.
    liquidationPrice = round(div(mul(input.entryPrice, sub(1, imr)), sub(1, mmr)), input.spec?.pricePrecision ?? 2);
    liquidationIsEstimate = true;
    notes.push('Liquidation price is an estimate. Exact values depend on exchange rules, funding and fees.');
  } else if (supported && input.marginMode === 'cross') {
    notes.push('Cross-margin liquidation cannot be estimated without full account and position data.');
  } else {
    notes.push('A precise liquidation price is unavailable for this instrument without exchange-specific margin rules.');
  }

  if (input.leverage > (input.spec?.maxLeverage ?? 1000)) {
    notes.push(`Requested leverage exceeds the instrument maximum of ${input.spec?.maxLeverage}×.`);
  }

  return {
    notionalExposure,
    initialMargin,
    maintenanceMargin,
    marginUtilization,
    effectiveLeverage,
    liquidationPrice,
    liquidationIsEstimate,
    liquidationSupported: supported,
    notes,
  };
}

/** Convert a target margin into the maximum leverage available for a notional. */
export function maxLeverageForMargin(notionalExposure: number, availableMargin: number): number {
  if (!isPositive(availableMargin)) return 0;
  return round(div(notionalExposure, availableMargin), 2);
}

export { add };
