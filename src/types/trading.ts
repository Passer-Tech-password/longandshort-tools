import type { MarginMode, MarketCategory } from './market';

export type TradeDirection = 'long' | 'short';

/** Everything a calculator needs to size and evaluate a position. */
export interface PositionInput {
  category: MarketCategory;
  symbol: string;
  direction: TradeDirection;

  entryPrice: number;
  stopPrice: number;
  takeProfitPrice?: number;

  accountBalance: number;
  accountCurrency: string;
  /** Risk per trade as a percentage of account balance, e.g. 1 = 1%. */
  riskPercent: number;

  leverage: number;
  marginMode: MarginMode;

  /**
   * Explicit quantity. When omitted the engine derives quantity from the risk
   * budget (risk-based position sizing).
   */
  quantity?: number;

  /** Units of underlying per 1 quantity unit. Defaults to instrument spec. */
  contractMultiplier?: number;
  /** Fee rate as a fraction, e.g. 0.0004. Defaults to instrument spec. */
  feeRate?: number;
  /** Flat fee per order in account currency (per side). */
  flatFee?: number;
  /** Estimated slippage as a percentage of price. */
  slippagePercent?: number;

  /**
   * Conversion rate from the instrument's *settlement* currency to the account
   * currency (applied to gross P&L and risk). Defaults to 1.
   */
  conversionRate?: number;
  /**
   * Conversion rate from the instrument's *quote/notional* currency to the
   * account currency (applied to notional, margin and fees). Defaults to
   * `conversionRate`. For crypto inverse contracts the notional is denominated
   * in the quote asset (e.g. USD) while P&L settles in the base asset (e.g.
   * BTC), so this lets the two conversions differ.
   */
  notionalConversionRate?: number;
  /** Overnight / funding cost in account currency (added to loss side). */
  holdingCost?: number;
  /** Maintenance margin rate as a fraction. Defaults to instrument spec. */
  maintenanceMarginRate?: number;
  /** Initial margin rate as a fraction. Defaults to instrument spec / 1÷leverage. */
  initialMarginRate?: number;
}

export type CalculationWarningCode =
  | 'STOP_DIRECTION_INVALID'
  | 'TAKE_PROFIT_DIRECTION_INVALID'
  | 'ZERO_STOP_DISTANCE'
  | 'MISSING_SPEC'
  | 'LIQUIDATION_ESTIMATE_ONLY'
  | 'LIQUIDATION_UNSUPPORTED'
  | 'RISK_EXCEEDS_LIMIT'
  | 'LEVERAGE_CLAMPED'
  | 'QUANTITY_BELOW_MINIMUM'
  | 'LIQUIDATION_BEYOND_STOP'
  | 'CONVERSION_ASSUMED';

export interface CalculationIssue {
  code: CalculationWarningCode;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface PositionResult {
  valid: boolean;
  direction: TradeDirection;
  symbol: string;
  category: MarketCategory;

  /** Quantity in instrument units (risk-derived or explicit). */
  positionSize: number;
  /** Notional exposure in P&L currency. */
  notionalExposure: number;
  /** Initial margin required in account currency. */
  initialMargin: number;
  /** Maintenance margin in account currency (when known). */
  maintenanceMargin?: number;

  stopDistance: number;
  takeProfitDistance?: number;

  riskBudget: number;
  monetaryRiskPerUnit: number;

  grossProfit: number;
  grossLoss: number;

  estimatedFees: number;
  holdingCost: number;
  netProfit: number;
  netLoss: number;

  riskRewardRatio?: number;
  returnOnMargin?: number;
  breakEvenPrice: number;
  /** Estimated only — labeled as such unless the exchange model is known. */
  liquidationPrice?: number;
  liquidationIsEstimate: boolean;

  /** Percentage of account balance consumed by initial margin. */
  marginUtilization: number;
  /** Percentage of account balance at risk if the stop is hit. */
  accountRiskPercent: number;

  issues: CalculationIssue[];
  assumptions: string[];
}

export interface RiskRewardTarget {
  label: string;
  price: number;
  /** Percentage of position closed at this target. */
  closePercent: number;
}

export interface RiskRewardInput {
  direction: TradeDirection;
  entryPrice: number;
  stopPrice: number;
  targets: RiskRewardTarget[];
  /** Absolute risk amount in account currency (optional). */
  riskAmount?: number;
  quantity?: number;
  contractMultiplier?: number;
  feeRate?: number;
}

export interface RiskRewardResult {
  valid: boolean;
  riskPerUnit: number;
  rewardPerUnit: number;
  ratio?: number;
  ratioLabel?: string;
  totalRewardPerUnit: number;
  weightedRewardPerUnit: number;
  riskAmount?: number;
  rewardAmount?: number;
  breakEvenWinRate?: number;
  targets: {
    label: string;
    price: number;
    closePercent: number;
    rewardPerUnit: number;
    rewardAmount?: number;
  }[];
  issues: CalculationIssue[];
}
