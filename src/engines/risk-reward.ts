import type { CalculationIssue, RiskRewardInput, RiskRewardResult } from '@/types/trading';
import { abs, add, div, isPositive, mul, round, sub } from './decimal';

/** Preset risk/reward ratios offered by the dedicated tool (spec section 16). */
export const RR_PRESETS = [1, 1.5, 2, 3, 4, 5] as const;

/**
 * Risk / Reward calculator with support for multiple take-profit targets and
 * partial position closes. Reward is weighted by the portion closed at each target.
 */
export function calculateRiskReward(input: RiskRewardInput): RiskRewardResult {
  const issues: CalculationIssue[] = [];
  const multiplier = input.contractMultiplier ?? 1;
  const { entryPrice, stopPrice, direction } = input;

  const riskPerUnit = round(mul(abs(sub(entryPrice, stopPrice)), multiplier), 8);

  if (!isPositive(entryPrice) || !isPositive(stopPrice)) {
    issues.push({ code: 'MISSING_SPEC', severity: 'error', message: 'Entry and stop prices must be greater than zero.' });
  }
  if (riskPerUnit === 0) {
    issues.push({ code: 'ZERO_STOP_DISTANCE', severity: 'error', message: 'Stop distance is zero — risk/reward cannot be computed.' });
  }
  if (direction === 'long' && stopPrice >= entryPrice) {
    issues.push({ code: 'STOP_DIRECTION_INVALID', severity: 'error', message: 'For a LONG position the stop-loss must be below the entry price.' });
  }
  if (direction === 'short' && stopPrice <= entryPrice) {
    issues.push({ code: 'STOP_DIRECTION_INVALID', severity: 'error', message: 'For a SHORT position the stop-loss must be above the entry price.' });
  }

  const targets = (input.targets ?? []).map((t) => {
    const rewardPerUnit = round(mul(abs(sub(t.price, entryPrice)), multiplier), 8);
    const valid =
      direction === 'long' ? isPositive(t.price) && t.price > entryPrice : isPositive(t.price) && t.price < entryPrice;
    if (!valid) {
      issues.push({
        code: 'TAKE_PROFIT_DIRECTION_INVALID',
        severity: 'error',
        message: `Target "${t.label}" is on the wrong side of the entry for a ${direction.toUpperCase()} position.`,
      });
    }
    const rewardAmount =
      input.quantity && isPositive(input.quantity)
        ? round(mul(rewardPerUnit, input.quantity), 2)
        : input.riskAmount && riskPerUnit > 0
          ? round(mul(input.riskAmount, div(rewardPerUnit, riskPerUnit)), 2)
          : undefined;
    return { label: t.label, price: t.price, closePercent: t.closePercent, rewardPerUnit, rewardAmount };
  });

  if (targets.length === 0) {
    issues.push({ code: 'MISSING_SPEC', severity: 'warning', message: 'Add at least one take-profit target.' });
  }

  const totalPct = targets.reduce((s, t) => s + t.closePercent, 0);
  if (targets.length > 0 && Math.abs(totalPct - 100) > 0.01) {
    issues.push({
      code: 'MISSING_SPEC',
      severity: 'warning',
      message: `Targets close ${round(totalPct, 2)}% of the position. Adjust the allocation to total 100%.`,
    });
  }

  const weightedRewardPerUnit = round(
    targets.reduce((s, t) => add(s, mul(t.rewardPerUnit, div(t.closePercent, 100))), 0),
    8
  );

  const primary = targets[0];
  const ratio = riskPerUnit > 0 && primary ? round(div(primary.rewardPerUnit, riskPerUnit), 4) : undefined;
  const blendedRatio = riskPerUnit > 0 && weightedRewardPerUnit > 0 ? round(div(weightedRewardPerUnit, riskPerUnit), 4) : undefined;

  const riskAmount = input.riskAmount ?? (input.quantity && isPositive(input.quantity) ? round(mul(riskPerUnit, input.quantity), 2) : undefined);
  const rewardAmount = riskAmount && blendedRatio ? round(mul(riskAmount, blendedRatio), 2) : undefined;

  const breakEvenWinRate =
    riskPerUnit > 0 && weightedRewardPerUnit > 0
      ? round(mul(div(riskPerUnit, add(riskPerUnit, weightedRewardPerUnit)), 100), 2)
      : undefined;

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    riskPerUnit,
    rewardPerUnit: primary?.rewardPerUnit ?? 0,
    ratio: blendedRatio ?? ratio,
    ratioLabel: formatRatio(blendedRatio ?? ratio),
    totalRewardPerUnit: round(targets.reduce((s, t) => add(s, t.rewardPerUnit), 0), 8),
    weightedRewardPerUnit,
    riskAmount,
    rewardAmount,
    breakEvenWinRate,
    targets,
    issues,
  };
}

/** Format a ratio number (1.5) as a conventional 1:1.5 string. */
export function formatRatio(ratio?: number): string | undefined {
  if (ratio === undefined || !Number.isFinite(ratio)) return undefined;
  return `1:${round(ratio, 2)}`;
}
