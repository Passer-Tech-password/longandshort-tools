import { describe, expect, it } from 'vitest';
import { atr, bollingerBands, computeIndicatorBundle, crossover, ema, lastValue, macd, rsi, sma } from '@/engines/indicators';

describe('indicators', () => {
  it('computes a simple moving average with leading nulls', () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });

  it('computes an exponential moving average', () => {
    const e = ema([1, 2, 3, 4, 5], 3);
    expect(e[0]).toBeNull();
    expect(e[2]).toBe(2);
    expect(e[3]).toBeCloseTo(3, 5);
    expect(e[4]).toBeCloseTo(4, 5);
  });

  it('returns 100 for a strictly rising RSI series', () => {
    const series = Array.from({ length: 30 }, (_, i) => 100 + i);
    const r = rsi(series, 14);
    expect(lastValue(r)).toBeCloseTo(100, 5);
  });

  it('returns 0-ish for a strictly falling RSI series', () => {
    const series = Array.from({ length: 30 }, (_, i) => 100 - i);
    const r = rsi(series, 14);
    expect(lastValue(r)).toBeCloseTo(0, 5);
  });

  it('collapses Bollinger bands on a flat series', () => {
    const series = Array.from({ length: 30 }, () => 50);
    const bb = bollingerBands(series, 20, 2);
    expect(lastValue(bb.upper)).toBe(50);
    expect(lastValue(bb.middle)).toBe(50);
    expect(lastValue(bb.lower)).toBe(50);
  });

  it('computes MACD without inventing values', () => {
    const series = Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i / 4) * 5);
    const m = macd(series);
    expect(m.macd.length).toBe(series.length);
    expect(lastValue(m.macd)).not.toBeNull();
  });

  it('detects a bullish crossover', () => {
    const fast = [1, 2, 3, 4, 5];
    const slow = [3, 3, 3, 3, 3];
    expect(crossover(fast, slow)).toBe('bullish');
  });

  it('computes ATR on a constant range', () => {
    const highs = Array.from({ length: 20 }, () => 110);
    const lows = Array.from({ length: 20 }, () => 100);
    const closes = Array.from({ length: 20 }, () => 105);
    const a = atr(highs, lows, closes, 14);
    expect(lastValue(a)).toBeCloseTo(10, 5);
  });

  it('produces a full indicator bundle from a real series', () => {
    const n = 250;
    const closes = Array.from({ length: n }, (_, i) => 100 + i * 0.1 + Math.sin(i / 5));
    const highs = closes.map((c) => c + 1);
    const lows = closes.map((c) => c - 1);
    const volumes = Array.from({ length: n }, () => 1000);
    const bundle = computeIndicatorBundle(highs, lows, closes, volumes);
    expect(bundle.ema20).not.toBeNull();
    expect(bundle.ema200).not.toBeNull();
    expect(bundle.atr14).not.toBeNull();
    expect(bundle.trend.direction).toBe('up');
  });

  it('handles insufficient data gracefully', () => {
    const bundle = computeIndicatorBundle([1], [1], [1], [1]);
    expect(bundle.ema200).toBeNull();
    expect(bundle.rsi14).toBeNull();
  });
});
