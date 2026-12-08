import type { MarketCategory } from '@/types/market';
import type { EngineOptions } from './position';
import { calculatePosition } from './position';
import { getInstrument } from './instruments';

/**
 * Independent position sizing module (spec section 13).
 * Answers one question: "how much can I buy/sell given a fixed risk budget?"
 */

export interface PositionSizingInput {
  accountBalance: number;
  accountCurrency: string;
  riskPercent: number;
  entryPrice: number;
  stopPrice: number;
  direction: 'long' | 'short';
  category: MarketCategory;
  symbol: string;
  leverage?: number;
  conversionRate?: number;
  slippagePercent?: number;
  quantity?: number;
}

export interface PositionSizingResult {
  valid: boolean;
  riskBudget: number;
  maxAcceptableLoss: number;
  positionSize: number;
  notionalExposure: number;
  requiredMargin: number;
  estimatedFees: number;
  accountExposedPercent: number;
  stopDistance: number;
  issues: ReturnType<typeof calculatePosition>['issues'];
  assumptions: string[];
}

export const RISK_PRESETS = [0.25, 0.5, 1, 1.5, 2] as const;

export function calculatePositionSizing(
  input: PositionSizingInput,
  options: EngineOptions = {}
): PositionSizingResult {
  const result = calculatePosition(
    {
      category: input.category,
      symbol: input.symbol,
      direction: input.direction,
      entryPrice: input.entryPrice,
      stopPrice: input.stopPrice,
      accountBalance: input.accountBalance,
      accountCurrency: input.accountCurrency,
      riskPercent: input.riskPercent,
      leverage: input.leverage ?? getInstrument(input.symbol)?.defaultLeverage ?? 1,
      marginMode: 'isolated',
      quantity: input.quantity,
      conversionRate: input.conversionRate,
      slippagePercent: input.slippagePercent,
    },
    options
  );

  const issues = [...result.issues];
  const maxAcceptableLoss = result.riskBudget;

  if (result.valid && result.netLoss > maxAcceptableLoss && result.positionSize > 0) {
    issues.push({
      code: 'RISK_EXCEEDS_LIMIT',
      severity: 'warning',
      message:
        'Fees and slippage push the total loss at the stop slightly above the risk budget. Consider reducing size.',
    });
  }

  return {
    valid: result.valid,
    riskBudget: result.riskBudget,
    maxAcceptableLoss,
    positionSize: result.positionSize,
    notionalExposure: result.notionalExposure,
    requiredMargin: result.initialMargin,
    estimatedFees: result.estimatedFees,
    accountExposedPercent: result.marginUtilization,
    stopDistance: result.stopDistance,
    issues,
    assumptions: result.assumptions,
  };
}
