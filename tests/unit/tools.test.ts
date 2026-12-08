import { describe, expect, it } from 'vitest';
import { calculatePositionSizing } from '@/engines/position-sizing';
import { calculateLeverage } from '@/engines/leverage';
import { calculateRiskReward } from '@/engines/risk-reward';
import { getInstrument } from '@/engines/instruments';

describe('position sizing module', () => {
  it('derives quantity, margin and exposure from a risk budget (forex)', () => {
    const r = calculatePositionSizing({
      accountBalance: 10000,
      accountCurrency: 'USD',
      riskPercent: 1,
      entryPrice: 1.1,
      stopPrice: 1.095,
      direction: 'long',
      category: 'forex',
      symbol: 'EURUSD',
      leverage: 30,
    });
    expect(r.valid).toBe(true);
    expect(r.riskBudget).toBe(100);
    expect(r.maxAcceptableLoss).toBe(100);
    expect(r.positionSize).toBe(0.2);
    expect(r.notionalExposure).toBe(22000);
    expect(r.requiredMargin).toBeCloseTo(733.33, 2);
    expect(r.accountExposedPercent).toBeCloseTo(7.33, 2);
  });

  it('flags when fees push the stop loss above the risk budget', () => {
    const r = calculatePositionSizing({
      accountBalance: 200,
      accountCurrency: 'USD',
      riskPercent: 1,
      entryPrice: 50000,
      stopPrice: 49000,
      direction: 'long',
      category: 'crypto-futures-linear',
      symbol: 'BTCUSDT.PERP',
      leverage: 10,
    });
    expect(r.riskBudget).toBe(2);
    // Tiny risk budget → fees dominate, warning expected.
    expect(r.issues.some((i) => i.code === 'QUANTITY_BELOW_MINIMUM' || i.code === 'RISK_EXCEEDS_LIMIT')).toBe(true);
  });
});

describe('leverage & margin module', () => {
  it('computes margin, maintenance margin and an estimated liquidation', () => {
    const r = calculateLeverage({
      entryPrice: 50000,
      quantity: 0.1,
      leverage: 10,
      marginMode: 'isolated',
      accountBalance: 10000,
      // A supported liquidation model (with a maintenance margin rate) is required
      // before the engine will publish an estimate.
      spec: getInstrument('BTCUSDT.PERP'),
    });
    expect(r.notionalExposure).toBe(5000);
    expect(r.initialMargin).toBe(500);
    expect(r.marginUtilization).toBe(5);
    expect(r.effectiveLeverage).toBe(10);
    expect(r.liquidationIsEstimate).toBe(true);
    expect(r.liquidationPrice).toBeCloseTo(45180.72, 2);
  });

  it('does not publish a precise liquidation when the model is unknown', () => {
    const r = calculateLeverage({
      entryPrice: 1.1,
      quantity: 0.2,
      leverage: 30,
      marginMode: 'isolated',
      accountBalance: 10000,
      contractMultiplier: 100000,
      spec: {
        symbol: 'EURUSD',
        name: 'Euro / US Dollar',
        category: 'forex',
        quoteCurrency: 'USD',
        baseCurrency: 'EUR',
        contractMultiplier: 100000,
        minQuantity: 0.01,
        quantityStep: 0.01,
        quantityPrecision: 2,
        pricePrecision: 5,
        defaultLeverage: 30,
        maxLeverage: 500,
        takerFeeRate: 0.00002,
        feeModel: 'percentage',
        liquidationModelSupported: false,
      },
    });
    expect(r.liquidationPrice).toBeUndefined();
    expect(r.liquidationSupported).toBe(false);
  });
});

describe('risk / reward module', () => {
  it('computes a blended ratio across multiple targets', () => {
    const r = calculateRiskReward({
      direction: 'long',
      entryPrice: 100,
      stopPrice: 95,
      riskAmount: 500,
      targets: [
        { label: 'TP1', price: 110, closePercent: 50 },
        { label: 'TP2', price: 120, closePercent: 50 },
      ],
    });
    expect(r.valid).toBe(true);
    expect(r.riskPerUnit).toBe(5);
    expect(r.weightedRewardPerUnit).toBe(15);
    expect(r.ratio).toBe(3);
    expect(r.ratioLabel).toBe('1:3');
    expect(r.rewardAmount).toBe(1500);
    expect(r.breakEvenWinRate).toBe(25);
  });

  it('rejects a target on the wrong side of a short', () => {
    const r = calculateRiskReward({
      direction: 'short',
      entryPrice: 100,
      stopPrice: 105,
      targets: [{ label: 'TP1', price: 110, closePercent: 100 }],
    });
    expect(r.valid).toBe(false);
    expect(r.issues.some((i) => i.code === 'TAKE_PROFIT_DIRECTION_INVALID')).toBe(true);
  });
});
