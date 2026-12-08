import { describe, expect, it } from 'vitest';
import { calculatePosition } from '@/engines/position';
import { calculateLong } from '@/engines/long-calculator';
import { calculateShort } from '@/engines/short-calculator';

const account = { accountBalance: 10000, accountCurrency: 'USD', riskPercent: 1 };

describe('position engine · linear crypto futures (LONG)', () => {
  const result = calculateLong({
    category: 'crypto-futures-linear',
    symbol: 'BTCUSDT.PERP',
    entryPrice: 50000,
    stopPrice: 49000,
    takeProfitPrice: 52000,
    leverage: 10,
    marginMode: 'isolated',
    ...account,
  });

  it('sizes the position from the risk budget', () => {
    expect(result.valid).toBe(true);
    expect(result.riskBudget).toBe(100);
    expect(result.positionSize).toBe(0.1);
    expect(result.accountRiskPercent).toBe(1);
  });

  it('computes exposure and margin', () => {
    expect(result.notionalExposure).toBe(5000);
    expect(result.initialMargin).toBe(500);
    expect(result.marginUtilization).toBe(5);
  });

  it('computes gross and net profit/loss including fees', () => {
    expect(result.grossProfit).toBe(200);
    expect(result.grossLoss).toBe(100);
    expect(result.estimatedFees).toBe(4);
    expect(result.netProfit).toBeCloseTo(195.92, 2);
    expect(result.netLoss).toBeCloseTo(103.96, 2);
  });

  it('computes risk/reward, break-even and an estimated liquidation', () => {
    expect(result.riskRewardRatio).toBe(2);
    expect(result.returnOnMargin).toBeCloseTo(39.18, 2);
    expect(result.breakEvenPrice).toBe(50060);
    expect(result.liquidationIsEstimate).toBe(true);
    expect(result.liquidationPrice).toBeCloseTo(45180.72, 2);
  });
});

describe('position engine · linear crypto futures (SHORT)', () => {
  const result = calculateShort({
    category: 'crypto-futures-linear',
    symbol: 'BTCUSDT.PERP',
    entryPrice: 50000,
    stopPrice: 51000,
    takeProfitPrice: 48000,
    leverage: 10,
    marginMode: 'isolated',
    ...account,
  });

  it('mirrors the long calculation', () => {
    expect(result.valid).toBe(true);
    expect(result.positionSize).toBe(0.1);
    expect(result.grossProfit).toBe(200);
    expect(result.grossLoss).toBe(100);
    expect(result.breakEvenPrice).toBe(49940);
  });

  it('estimates liquidation above entry for a short', () => {
    expect(result.liquidationPrice).toBeCloseTo(54780.88, 2);
  });
});

describe('position engine · forex', () => {
  const result = calculateLong({
    category: 'forex',
    symbol: 'EURUSD',
    entryPrice: 1.1,
    stopPrice: 1.095,
    takeProfitPrice: 1.11,
    leverage: 30,
    marginMode: 'isolated',
    ...account,
  });

  it('sizes in lots using the contract multiplier', () => {
    expect(result.valid).toBe(true);
    expect(result.positionSize).toBe(0.2);
    expect(result.notionalExposure).toBe(22000);
    expect(result.grossProfit).toBe(200);
    expect(result.grossLoss).toBe(100);
    expect(result.riskRewardRatio).toBe(2);
  });

  it('reports that a precise liquidation price is unavailable', () => {
    expect(result.liquidationPrice).toBeUndefined();
    expect(result.issues.some((i) => i.code === 'LIQUIDATION_UNSUPPORTED')).toBe(true);
  });
});

describe('position engine · stocks (flat fees)', () => {
  const result = calculateLong({
    category: 'stocks',
    symbol: 'AAPL',
    entryPrice: 200,
    stopPrice: 190,
    takeProfitPrice: 220,
    leverage: 1,
    marginMode: 'isolated',
    accountBalance: 10000,
    accountCurrency: 'USD',
    riskPercent: 2,
  });

  it('sizes whole shares and applies no percentage fee', () => {
    expect(result.positionSize).toBe(20);
    expect(result.initialMargin).toBe(4000);
    expect(result.estimatedFees).toBe(0);
    expect(result.grossProfit).toBe(400);
    expect(result.grossLoss).toBe(200);
    expect(result.returnOnMargin).toBe(10);
  });
});

describe('position engine · futures contract multiplier', () => {
  const result = calculateLong({
    category: 'futures',
    symbol: 'ES',
    entryPrice: 5000,
    stopPrice: 4990,
    takeProfitPrice: 5020,
    leverage: 20,
    marginMode: 'isolated',
    accountBalance: 100000,
    accountCurrency: 'USD',
    riskPercent: 1,
  });

  it('applies the $50 multiplier', () => {
    expect(result.positionSize).toBe(2);
    expect(result.notionalExposure).toBe(500000);
    expect(result.grossProfit).toBe(2000);
    expect(result.grossLoss).toBe(1000);
  });
});

describe('position engine · inverse crypto contract', () => {
  const result = calculateLong({
    category: 'crypto-futures-inverse',
    symbol: 'BTCUSD.INVERSE',
    entryPrice: 50000,
    stopPrice: 49000,
    takeProfitPrice: 52000,
    leverage: 10,
    marginMode: 'isolated',
    accountBalance: 10000,
    accountCurrency: 'USD',
    riskPercent: 1,
    conversionRate: 50000, // BTC → USD
    notionalConversionRate: 1, // USD notional
  });

  it('uses the inverse P&L model', () => {
    expect(result.valid).toBe(true);
    expect(result.positionSize).toBe(4900);
    expect(result.notionalExposure).toBe(4900);
    expect(result.grossProfit).toBeCloseTo(188.46, 2);
    expect(result.grossLoss).toBeCloseTo(100, 2);
    expect(result.liquidationPrice).toBeCloseTo(45226.1, 1);
  });
});

describe('position engine · validation', () => {
  it('rejects a long with a stop above entry', () => {
    const r = calculateLong({
      category: 'crypto-futures-linear',
      symbol: 'BTCUSDT.PERP',
      entryPrice: 50000,
      stopPrice: 51000,
      leverage: 10,
      marginMode: 'isolated',
      ...account,
    });
    expect(r.valid).toBe(false);
    expect(r.issues.some((i) => i.code === 'STOP_DIRECTION_INVALID' && i.severity === 'error')).toBe(true);
  });

  it('rejects a short with a take-profit above entry', () => {
    const r = calculateShort({
      category: 'crypto-futures-linear',
      symbol: 'BTCUSDT.PERP',
      entryPrice: 50000,
      stopPrice: 51000,
      takeProfitPrice: 52000,
      leverage: 10,
      marginMode: 'isolated',
      ...account,
    });
    expect(r.valid).toBe(false);
    expect(r.issues.some((i) => i.code === 'TAKE_PROFIT_DIRECTION_INVALID')).toBe(true);
  });

  it('rejects a zero stop distance', () => {
    const r = calculateLong({
      category: 'crypto-futures-linear',
      symbol: 'BTCUSDT.PERP',
      entryPrice: 50000,
      stopPrice: 50000,
      leverage: 10,
      marginMode: 'isolated',
      ...account,
    });
    expect(r.valid).toBe(false);
    expect(r.issues.some((i) => i.code === 'ZERO_STOP_DISTANCE')).toBe(true);
  });

  it('warns when the contract specification is missing', () => {
    const r = calculatePosition({
      category: 'crypto-spot',
      symbol: 'UNKNOWN.SYMBOL',
      direction: 'long',
      entryPrice: 100,
      stopPrice: 95,
      takeProfitPrice: 110,
      leverage: 1,
      marginMode: 'isolated',
      ...account,
    });
    expect(r.issues.some((i) => i.code === 'MISSING_SPEC')).toBe(true);
  });

  it('never produces floating point drift on simple arithmetic', () => {
    const r = calculateLong({
      category: 'crypto-futures-linear',
      symbol: 'BTCUSDT.PERP',
      entryPrice: 0.1,
      stopPrice: 0.09,
      takeProfitPrice: 0.2,
      leverage: 1,
      marginMode: 'isolated',
      accountBalance: 1000,
      accountCurrency: 'USD',
      riskPercent: 1,
      quantity: 10,
    });
    // 10 × (0.1 → 0.2) = 1.0 exactly, not 1.0000000000000002
    expect(r.grossProfit).toBe(1);
  });
});
