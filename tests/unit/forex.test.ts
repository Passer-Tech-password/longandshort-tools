import { describe, expect, it } from 'vitest';
import { calculateLong } from '@/engines/long-calculator';
import { calculateShort } from '@/engines/short-calculator';
import { getInstrument } from '@/engines/instruments';

/**
 * Forex pip handling.
 *
 * Pips are a display/verification concept: the engine works in price units and
 * applies the contract multiplier, so a "50 pip" stop must translate into the
 * correct money value for the account currency.
 */

/** Whole pips between two prices for a given pip size. */
const pipsBetween = (from: number, to: number, pipSize: number) => Math.round(Math.abs(to - from) / pipSize);

describe('forex instrument pip specifications', () => {
  it('uses 0.0001 as the pip size for the major USD-quoted pairs', () => {
    expect(getInstrument('EURUSD')?.pipSize).toBe(0.0001);
    expect(getInstrument('GBPUSD')?.pipSize).toBe(0.0001);
  });

  it('uses 0.01 as the pip size for JPY-quoted pairs', () => {
    expect(getInstrument('USDJPY')?.pipSize).toBe(0.01);
    expect(getInstrument('USDJPY')?.pricePrecision).toBe(3);
  });

  it('uses the correct pip size for metals', () => {
    expect(getInstrument('XAUUSD')?.pipSize).toBe(0.01);
    expect(getInstrument('XAGUSD')?.pipSize).toBe(0.001);
  });

  it('only reports a pip size for instruments that actually trade in pips', () => {
    expect(getInstrument('AAPL')?.pipSize).toBeUndefined();
    expect(getInstrument('BTCUSDT.PERP')?.pipSize).toBeUndefined();
  });
});

describe('forex calculation · EURUSD (USD-quoted)', () => {
  const result = calculateLong({
    category: 'forex',
    symbol: 'EURUSD',
    entryPrice: 1.1,
    stopPrice: 1.095,
    takeProfitPrice: 1.11,
    leverage: 30,
    marginMode: 'isolated',
    accountBalance: 10000,
    accountCurrency: 'USD',
    riskPercent: 1,
  });

  it('treats a 0.005 move as 50 pips', () => {
    expect(pipsBetween(1.1, 1.095, 0.0001)).toBe(50);
  });

  it('converts a 50 pip stop into the expected money loss for the position size', () => {
    // 0.2 standard lots × 100,000 × 0.005 = $100 = exactly the 1% risk budget.
    expect(result.positionSize).toBe(0.2);
    expect(result.riskBudget).toBe(100);
    expect(result.grossLoss).toBe(100);
    expect(result.grossProfit).toBe(200);
    expect(result.riskRewardRatio).toBe(2);
  });

  it('never publishes a precise liquidation price for an unleveraged forex model', () => {
    expect(result.liquidationPrice).toBeUndefined();
    expect(result.issues.some((i) => i.code === 'LIQUIDATION_UNSUPPORTED')).toBe(true);
  });
});

describe('forex calculation · USDJPY (JPY-quoted)', () => {
  const result = calculateLong({
    category: 'forex',
    symbol: 'USDJPY',
    entryPrice: 150,
    stopPrice: 149.5,
    takeProfitPrice: 151,
    leverage: 30,
    marginMode: 'isolated',
    accountBalance: 1_000_000,
    accountCurrency: 'JPY',
    riskPercent: 1,
  });

  it('computes pip distance against the JPY pip size', () => {
    expect(pipsBetween(150, 149.5, 0.01)).toBe(50);
  });

  it('computes P&L directly in the quote currency (JPY)', () => {
    // 0.2 lots × 100,000 × 0.5 = ¥10,000 loss; × 1.0 = ¥20,000 profit.
    expect(result.positionSize).toBe(0.2);
    expect(result.riskBudget).toBe(10_000);
    expect(result.grossLoss).toBe(10_000);
    expect(result.grossProfit).toBe(20_000);
  });
});

describe('forex calculation · SHORT', () => {
  const result = calculateShort({
    category: 'forex',
    symbol: 'GBPUSD',
    entryPrice: 1.27,
    stopPrice: 1.275,
    takeProfitPrice: 1.26,
    leverage: 30,
    marginMode: 'isolated',
    accountBalance: 10000,
    accountCurrency: 'USD',
    riskPercent: 1,
  });

  it('mirrors the long model with the stop above entry', () => {
    expect(result.valid).toBe(true);
    expect(result.positionSize).toBe(0.2);
    expect(result.grossProfit).toBe(200);
    expect(result.grossLoss).toBe(100);
    // Fees move the break-even slightly below entry for a short (entry − costs).
    expect(result.breakEvenPrice).toBeLessThan(1.27);
    expect(result.breakEvenPrice).toBeCloseTo(1.26992, 4);
  });
});
