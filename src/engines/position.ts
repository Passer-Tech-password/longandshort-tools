import type { CalculationIssue, PositionInput, PositionResult } from '@/types/trading';
import type { InstrumentSpec } from '@/types/market';
import { getInstrument, isInverseContract } from './instruments';
import { Decimal, abs, add, clamp, div, floorToStepDec, isPositive, mul, round, sub } from './decimal';

/**
 * Centralised position calculation engine (spec section 12).
 *
 * ONE implementation powers the LONG calculator, the SHORT calculator, position
 * sizing and the margin tools. Direction-specific behaviour is expressed through
 * `direction` plus validation rules — formulas are never duplicated in the UI.
 *
 * Instrument adapters change the P&L model:
 *  - linear  : gross P&L = ± quantity × multiplier × (exit − entry)
 *  - inverse : gross P&L = ± quantity × multiplier × (1/entry − 1/exit)  (in base asset)
 *
 * All monetary outputs are converted into the account currency via
 * `conversionRate` before rounding.
 */

export interface EngineOptions {
  /** Override the instrument catalogue spec (used by tests / admin config). */
  spec?: InstrumentSpec | null;
  /** Treat a missing spec as fatal instead of falling back to safe defaults. */
  requireSpec?: boolean;
}

function issue(
  code: CalculationIssue['code'],
  severity: CalculationIssue['severity'],
  message: string
): CalculationIssue {
  return { code, severity, message };
}

/** Signed gross P&L for one unit of quantity at `exit`, in the settlement currency. */
export function grossPerUnit(
  inverse: boolean,
  direction: 'long' | 'short',
  entry: number,
  exit: number,
  multiplier: number
): number {
  if (inverse) {
    const a = div(1, entry);
    const b = div(1, exit);
    return mul(multiplier, direction === 'long' ? sub(a, b) : sub(b, a));
  }
  return mul(multiplier, direction === 'long' ? sub(exit, entry) : sub(entry, exit));
}

/** Notional value in the settlement currency (used for fees + margin). */
export function notionalAt(inverse: boolean, quantity: number, multiplier: number, price: number): number {
  return inverse ? mul(quantity, multiplier) : mul(quantity, multiplier, price);
}

export function calculatePosition(input: PositionInput, options: EngineOptions = {}): PositionResult {
  const issues: CalculationIssue[] = [];
  const assumptions: string[] = [];

  const spec = 'spec' in options ? options.spec ?? undefined : getInstrument(input.symbol);
  if (!spec) {
    issues.push(
      issue(
        'MISSING_SPEC',
        options.requireSpec ? 'error' : 'warning',
        'No exchange specification found for this instrument. A generic linear model with a multiplier of 1 and zero fees is assumed.'
      )
    );
    assumptions.push('Contract specification unavailable — generic linear model applied.');
  }

  const direction = input.direction;
  const inverse = spec ? isInverseContract(spec) : false;

  const multiplier = input.contractMultiplier ?? spec?.contractMultiplier ?? 1;
  const conversionRate = input.conversionRate ?? 1;
  const notionalConversionRate = input.notionalConversionRate ?? conversionRate;
  const pricePrecision = spec?.pricePrecision ?? 2;
  const quantityStep = spec?.quantityStep ?? 0.0001;
  const quantityPrecision = spec?.quantityPrecision ?? 4;
  const minQuantity = spec?.minQuantity ?? quantityStep;
  const feeModel = spec?.feeModel ?? 'percentage';
  const feeRate = input.feeRate ?? (feeModel === 'percentage' ? spec?.takerFeeRate ?? 0 : 0);
  const flatFee = input.flatFee ?? (feeModel === 'flat' ? spec?.takerFeeRate ?? 0 : 0);
  const slippagePercent = input.slippagePercent ?? 0;
  const holdingCost = input.holdingCost ?? 0;

  const { entryPrice, stopPrice, takeProfitPrice, accountBalance, riskPercent } = input;
  const hasTakeProfit = takeProfitPrice !== undefined && isPositive(takeProfitPrice);

  // ── Input validation ─────────────────────────────────────────────────────
  if (!isPositive(entryPrice)) issues.push(issue('MISSING_SPEC', 'error', 'Entry price must be greater than zero.'));
  if (!isPositive(stopPrice)) issues.push(issue('ZERO_STOP_DISTANCE', 'error', 'Stop-loss price must be greater than zero.'));
  if (takeProfitPrice !== undefined && !isPositive(takeProfitPrice)) {
    issues.push(issue('MISSING_SPEC', 'error', 'Take-profit price must be greater than zero.'));
  }

  const leverage = clamp(input.leverage || 1, 1, spec?.maxLeverage ?? 1000);
  if (input.leverage && spec && input.leverage > spec.maxLeverage) {
    issues.push(issue('LEVERAGE_CLAMPED', 'warning', `Leverage limited to the maximum of ${spec.maxLeverage}× for this instrument.`));
  }

  const initialMarginRate = input.initialMarginRate ?? spec?.initialMarginRate ?? div(1, leverage);
  const maintenanceMarginRate = input.maintenanceMarginRate ?? spec?.maintenanceMarginRate;

  // ── Direction validation ─────────────────────────────────────────────────
  const stopDistance = round(Math.abs(sub(entryPrice, stopPrice)), pricePrecision + 4);
  if (direction === 'long' && isPositive(stopPrice) && stopPrice >= entryPrice) {
    issues.push(issue('STOP_DIRECTION_INVALID', 'error', 'For a LONG position the stop-loss must be below the entry price.'));
  }
  if (direction === 'short' && isPositive(stopPrice) && stopPrice <= entryPrice) {
    issues.push(issue('STOP_DIRECTION_INVALID', 'error', 'For a SHORT position the stop-loss must be above the entry price.'));
  }
  if (direction === 'long' && hasTakeProfit && takeProfitPrice! <= entryPrice) {
    issues.push(issue('TAKE_PROFIT_DIRECTION_INVALID', 'error', 'For a LONG position the take-profit must be above the entry price.'));
  }
  if (direction === 'short' && hasTakeProfit && takeProfitPrice! >= entryPrice) {
    issues.push(issue('TAKE_PROFIT_DIRECTION_INVALID', 'error', 'For a SHORT position the take-profit must be below the entry price.'));
  }
  if (isPositive(stopPrice) && stopDistance === 0) {
    issues.push(issue('ZERO_STOP_DISTANCE', 'error', 'Stop-loss distance is zero — risk cannot be calculated.'));
  }

  if (issues.some((i) => i.severity === 'error')) {
    return emptyResult(input, issues, assumptions);
  }

  // ── Risk-based position sizing ───────────────────────────────────────────
  // Risk per unit = magnitude of the loss between entry and stop, in account currency.
  // Computed in Decimal end-to-end: inverse contracts derive risk from 1/entry − 1/stop,
  // whose subtraction loses precision if any intermediate step is collapsed to a float.
  const riskPerUnitDec = inverse
    ? new Decimal(1).div(entryPrice).minus(new Decimal(1).div(stopPrice)).abs().times(multiplier).times(conversionRate)
    : new Decimal(stopPrice).minus(entryPrice).abs().times(multiplier).times(conversionRate);
  const riskPerUnit = riskPerUnitDec.toNumber();
  const riskBudget = mul(accountBalance, div(riskPercent, 100));

  let positionSize: number;
  if (isPositive(input.quantity)) {
    positionSize = input.quantity;
    assumptions.push('Quantity supplied manually — risk-based position sizing was not applied.');
  } else {
    positionSize = riskPerUnitDec.greaterThan(0)
      ? floorToStepDec(new Decimal(riskBudget).div(riskPerUnitDec), quantityStep).toNumber()
      : 0;
    if (positionSize < minQuantity) {
      issues.push(
        issue(
          'QUANTITY_BELOW_MINIMUM',
          'warning',
          `The risk budget produces ${positionSize}, below the minimum tradable quantity (${minQuantity}). Increase risk or account balance.`
        )
      );
    }
  }
  positionSize = round(positionSize, quantityPrecision);

  const actualRiskBudget = round(mul(positionSize, riskPerUnit), 2);

  // ── Exposure & margin ────────────────────────────────────────────────────
  const notionalExposure = round(mul(notionalAt(inverse, positionSize, multiplier, entryPrice), notionalConversionRate), 2);
  const initialMargin = round(mul(notionalExposure, initialMarginRate), 2);
  const maintenanceMargin = maintenanceMarginRate !== undefined ? round(mul(notionalExposure, maintenanceMarginRate), 2) : undefined;

  // ── Gross P&L ────────────────────────────────────────────────────────────
  const takeProfitDistance = hasTakeProfit ? round(Math.abs(sub(takeProfitPrice!, entryPrice)), pricePrecision + 4) : undefined;

  const grossProfit = hasTakeProfit
    ? round(mul(abs(grossPerUnit(inverse, direction, entryPrice, takeProfitPrice!, multiplier)), conversionRate, positionSize), 2)
    : 0;
  const grossLoss = round(mul(abs(grossPerUnit(inverse, direction, entryPrice, stopPrice, multiplier)), conversionRate, positionSize), 2);

  // ── Fees, slippage and holding costs ─────────────────────────────────────
  const entryNotional = notionalAt(inverse, positionSize, multiplier, entryPrice);
  const isPercentage = input.flatFee === undefined && feeModel === 'percentage';
  const entryFee = isPercentage ? mul(feeRate, entryNotional, notionalConversionRate) : flatFee;
  const exitFeeBaseline = isPercentage ? entryFee : flatFee;
  const exitFeeTp = isPercentage
    ? hasTakeProfit
      ? mul(feeRate, notionalAt(inverse, positionSize, multiplier, takeProfitPrice!), notionalConversionRate)
      : 0
    : flatFee;
  const exitFeeSl = isPercentage ? mul(feeRate, notionalAt(inverse, positionSize, multiplier, stopPrice), notionalConversionRate) : flatFee;

  const slippageTotal = round(mul(div(slippagePercent, 100), entryNotional, notionalConversionRate, 2), 2);
  const estimatedFees = round(add(entryFee, exitFeeBaseline), 2);

  const netProfit = hasTakeProfit
    ? round(sub(sub(sub(grossProfit, round(entryFee, 2)), round(exitFeeTp, 2)), add(slippageTotal, holdingCost)), 2)
    : 0;
  const netLoss = round(add(add(add(grossLoss, round(entryFee, 2)), round(exitFeeSl, 2)), add(slippageTotal, holdingCost)), 2);

  // ── Ratios ───────────────────────────────────────────────────────────────
  const riskRewardRatio = takeProfitDistance !== undefined && stopDistance > 0 ? round(div(takeProfitDistance, stopDistance), 4) : undefined;
  const returnOnMargin = initialMargin > 0 && hasTakeProfit ? round(mul(div(netProfit, initialMargin), 100), 2) : undefined;

  // ── Break-even price (fees + slippage + holding cost included) ───────────
  const totalCosts = add(add(add(round(entryFee, 2), estimatedFees), slippageTotal), holdingCost);
  const perUnitPriceCost = positionSize > 0 ? div(totalCosts, mul(positionSize, multiplier, conversionRate)) : 0;
  let breakEvenPrice: number;
  if (inverse) {
    const inv = div(1, entryPrice);
    const adjusted = direction === 'long' ? sub(inv, perUnitPriceCost) : add(inv, perUnitPriceCost);
    breakEvenPrice = adjusted > 0 ? round(div(1, adjusted), pricePrecision) : 0;
  } else {
    breakEvenPrice = direction === 'long' ? round(add(entryPrice, perUnitPriceCost), pricePrecision) : round(sub(entryPrice, perUnitPriceCost), pricePrecision);
  }

  // ── Liquidation estimate (isolated margin only) ──────────────────────────
  let liquidationPrice: number | undefined;
  let liquidationIsEstimate = false;
  const mmr = maintenanceMarginRate;
  const imr = initialMarginRate;
  if (spec?.liquidationModelSupported && input.marginMode === 'isolated' && mmr !== undefined && imr < 1) {
    const liq = direction === 'long' ? div(mul(entryPrice, sub(1, imr)), sub(1, mmr)) : div(mul(entryPrice, add(1, imr)), add(1, mmr));
    liquidationPrice = round(liq, pricePrecision);
    liquidationIsEstimate = true;
    issues.push(
      issue(
        'LIQUIDATION_ESTIMATE_ONLY',
        'info',
        'Liquidation price is an estimate assuming isolated margin, no funding and a constant maintenance margin rate. Your exchange may differ.'
      )
    );
    if (direction === 'long' && liquidationPrice > stopPrice) {
      issues.push(issue('LIQUIDATION_BEYOND_STOP', 'warning', 'Estimated liquidation sits above your stop-loss — you could be liquidated before the stop triggers.'));
    }
    if (direction === 'short' && liquidationPrice < stopPrice) {
      issues.push(issue('LIQUIDATION_BEYOND_STOP', 'warning', 'Estimated liquidation sits below your stop-loss — you could be liquidated before the stop triggers.'));
    }
  } else if (input.marginMode === 'isolated' && !spec?.liquidationModelSupported) {
    issues.push(
      issue('LIQUIDATION_UNSUPPORTED', 'info', 'A precise liquidation price is unavailable for this instrument without exchange-specific margin rules.')
    );
  }

  // ── Account metrics ──────────────────────────────────────────────────────
  const accountRiskPercent = accountBalance > 0 ? round(mul(div(actualRiskBudget, accountBalance), 100), 2) : 0;
  const marginUtilization = accountBalance > 0 ? round(mul(div(initialMargin, accountBalance), 100), 2) : 0;

  return {
    valid: true,
    direction,
    symbol: input.symbol,
    category: input.category,
    positionSize,
    notionalExposure,
    initialMargin,
    maintenanceMargin,
    stopDistance,
    takeProfitDistance,
    riskBudget: round(riskBudget, 2),
    monetaryRiskPerUnit: riskPerUnit,
    grossProfit,
    grossLoss,
    estimatedFees,
    holdingCost,
    netProfit,
    netLoss,
    riskRewardRatio,
    returnOnMargin,
    breakEvenPrice,
    liquidationPrice,
    liquidationIsEstimate,
    marginUtilization,
    accountRiskPercent,
    issues,
    assumptions,
  };
}

function emptyResult(input: PositionInput, issues: CalculationIssue[], assumptions: string[]): PositionResult {
  return {
    valid: false,
    direction: input.direction,
    symbol: input.symbol,
    category: input.category,
    positionSize: 0,
    notionalExposure: 0,
    initialMargin: 0,
    stopDistance: 0,
    riskBudget: 0,
    monetaryRiskPerUnit: 0,
    grossProfit: 0,
    grossLoss: 0,
    estimatedFees: 0,
    holdingCost: 0,
    netProfit: 0,
    netLoss: 0,
    breakEvenPrice: input.entryPrice,
    liquidationIsEstimate: false,
    marginUtilization: 0,
    accountRiskPercent: 0,
    issues,
    assumptions,
  };
}
