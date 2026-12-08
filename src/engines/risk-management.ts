import { div, mul, round } from './decimal';

/**
 * Advanced risk management (spec section 14).
 *
 * These are informational safeguards only. They are NOT guarantees against loss
 * and must never be presented as such in the UI.
 */

export interface RiskLimits {
  accountBalance: number;
  /** Risk per trade as a percentage of the account. */
  riskPerTrade: number;
  maxDailyLossPercent: number;
  maxWeeklyLossPercent: number;
  maxMonthlyLossPercent: number;
  maxOpenExposurePercent: number;
  maxConsecutiveLosses: number;
}

export interface RiskState {
  /** Realized P&L for the current day (negative = loss), account currency. */
  dailyPnl: number;
  weeklyPnl: number;
  monthlyPnl: number;
  /** Total notional of currently open positions. */
  openExposure: number;
  consecutiveLosses: number;
}

export type RiskStatus = 'ok' | 'warning' | 'breached';

export interface RiskItem {
  key: string;
  label: string;
  /** Limit expressed in account currency (or count for consecutive losses). */
  limit: number;
  current: number;
  usedPercent: number;
  status: RiskStatus;
  unit: 'currency' | 'count';
  message: string;
}

export interface RiskAssessment {
  overallStatus: RiskStatus;
  items: RiskItem[];
  warnings: string[];
}

function assessLossLimit(
  key: string,
  label: string,
  limitAmount: number,
  pnl: number,
  accountBalance: number
): RiskItem {
  const loss = pnl < 0 ? Math.abs(pnl) : 0;
  const usedPercent = limitAmount > 0 ? round(mul(div(loss, limitAmount), 100), 2) : 0;
  let status: RiskStatus = 'ok';
  if (usedPercent >= 100) status = 'breached';
  else if (usedPercent >= 80) status = 'warning';
  const remaining = Math.max(limitAmount - loss, 0);
  const message =
    status === 'breached'
      ? `${label} limit reached. Stop trading and review your plan.`
      : `Remaining ${label.toLowerCase()} allowance: ${round(remaining, 2)} ${accountBalance >= 0 ? '' : ''}of your account currency.`.trim();
  return { key, label, limit: round(limitAmount, 2), current: round(loss, 2), usedPercent, status, unit: 'currency', message };
}

export function assessRisk(limits: RiskLimits, state: RiskState): RiskAssessment {
  const { accountBalance } = limits;
  const items: RiskItem[] = [];

  items.push({
    key: 'risk-per-trade',
    label: 'Risk per trade',
    limit: round(mul(accountBalance, div(limits.riskPerTrade, 100)), 2),
    current: round(mul(accountBalance, div(limits.riskPerTrade, 100)), 2),
    usedPercent: limits.riskPerTrade > 0 ? 100 : 0,
    status: limits.riskPerTrade > 5 ? 'warning' : 'ok',
    unit: 'currency',
    message:
      limits.riskPerTrade > 5
        ? 'Risking more than 5% per trade is considered aggressive.'
        : 'Risk per trade is within a conservative range.',
  });

  items.push(
    assessLossLimit('daily-loss', 'Daily loss', mul(accountBalance, div(limits.maxDailyLossPercent, 100)), state.dailyPnl, accountBalance)
  );
  items.push(
    assessLossLimit('weekly-loss', 'Weekly loss', mul(accountBalance, div(limits.maxWeeklyLossPercent, 100)), state.weeklyPnl, accountBalance)
  );
  items.push(
    assessLossLimit('monthly-loss', 'Monthly loss', mul(accountBalance, div(limits.maxMonthlyLossPercent, 100)), state.monthlyPnl, accountBalance)
  );

  const exposureLimit = mul(accountBalance, div(limits.maxOpenExposurePercent, 100));
  const exposureUsed = exposureLimit > 0 ? round(mul(div(state.openExposure, exposureLimit), 100), 2) : 0;
  items.push({
    key: 'open-exposure',
    label: 'Open exposure',
    limit: round(exposureLimit, 2),
    current: round(state.openExposure, 2),
    usedPercent: exposureUsed,
    status: exposureUsed >= 100 ? 'breached' : exposureUsed >= 80 ? 'warning' : 'ok',
    unit: 'currency',
    message: 'Total notional of currently open positions relative to your exposure cap.',
  });

  items.push({
    key: 'consecutive-losses',
    label: 'Consecutive losses',
    limit: limits.maxConsecutiveLosses,
    current: state.consecutiveLosses,
    usedPercent: limits.maxConsecutiveLosses > 0 ? round(mul(div(state.consecutiveLosses, limits.maxConsecutiveLosses), 100), 2) : 0,
    status: state.consecutiveLosses >= limits.maxConsecutiveLosses ? 'breached' : state.consecutiveLosses >= limits.maxConsecutiveLosses - 1 ? 'warning' : 'ok',
    unit: 'count',
    message: 'Consider pausing after a losing streak to avoid revenge trading.',
  });

  const warnings = items.filter((i) => i.status !== 'ok').map((i) => i.message);
  const overallStatus: RiskStatus = items.some((i) => i.status === 'breached')
    ? 'breached'
    : items.some((i) => i.status === 'warning')
      ? 'warning'
      : 'ok';

  return { overallStatus, items, warnings };
}

export const DEFAULT_RISK_LIMITS: RiskLimits = {
  accountBalance: 1000,
  riskPerTrade: 1,
  maxDailyLossPercent: 3,
  maxWeeklyLossPercent: 6,
  maxMonthlyLossPercent: 10,
  maxOpenExposurePercent: 300,
  maxConsecutiveLosses: 3,
};
