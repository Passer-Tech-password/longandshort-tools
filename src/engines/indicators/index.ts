/**
 * Technical indicators (spec section 19).
 *
 * All functions operate on real, ordered series and return `null` for any index
 * where the indicator is not yet defined (insufficient data / missing candles).
 * They never invent values and never "fill forward" gaps silently.
 */

export type Series = (number | null)[];

export function sma(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function ema(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (period <= 0 || values.length < period) return out;
  const k = 2 / (period + 1);
  let prev = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** Wilder's RSI. */
export function rsi(closes: number[], period = 14): Series {
  const out: Series = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const g = diff > 0 ? diff : 0;
    const l = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export interface MacdResult {
  macd: Series;
  signal: Series;
  histogram: Series;
}

export function macd(closes: number[], fast = 12, slow = 26, signalPeriod = 9): MacdResult {
  const emaFast = ema(closes, fast);
  const emaSlow = ema(closes, slow);
  const macdLine: number[] = [];
  const macdIdx: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (emaFast[i] !== null && emaSlow[i] !== null) {
      macdLine.push((emaFast[i] as number) - (emaSlow[i] as number));
      macdIdx.push(i);
    }
  }
  const signalCompact = ema(macdLine, signalPeriod);
  const macdOut: Series = new Array(closes.length).fill(null);
  const signalOut: Series = new Array(closes.length).fill(null);
  const histOut: Series = new Array(closes.length).fill(null);
  macdIdx.forEach((origIdx, j) => {
    macdOut[origIdx] = macdLine[j];
    if (signalCompact[j] !== null) {
      signalOut[origIdx] = signalCompact[j];
      histOut[origIdx] = macdLine[j] - (signalCompact[j] as number);
    }
  });
  return { macd: macdOut, signal: signalOut, histogram: histOut };
}

export interface BollingerResult {
  upper: Series;
  middle: Series;
  lower: Series;
}

export function bollingerBands(closes: number[], period = 20, mult = 2): BollingerResult {
  const middle = sma(closes, period);
  const upper: Series = new Array(closes.length).fill(null);
  const lower: Series = new Array(closes.length).fill(null);
  for (let i = period - 1; i < closes.length; i++) {
    const window = closes.slice(i - period + 1, i + 1);
    const mean = middle[i] as number;
    const variance = window.reduce((a, b) => a + (b - mean) ** 2, 0) / period;
    const sd = Math.sqrt(variance);
    upper[i] = mean + mult * sd;
    lower[i] = mean - mult * sd;
  }
  return { upper, middle, lower };
}

/** Average True Range (Wilder smoothing). */
export function atr(highs: number[], lows: number[], closes: number[], period = 14): Series {
  const out: Series = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  const tr: number[] = [highs[0] - lows[0]];
  for (let i = 1; i < closes.length; i++) {
    tr.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1])));
  }
  let prev = tr.slice(1, period + 1).reduce((a, b) => a + b, 0) / period;
  out[period] = prev;
  for (let i = period + 1; i < closes.length; i++) {
    prev = (prev * (period - 1) + tr[i]) / period;
    out[i] = prev;
  }
  return out;
}

export type CrossDirection = 'bullish' | 'bearish' | 'none';

/** Detect the most recent crossover between two series. */
export function crossover(fast: Series, slow: Series): CrossDirection {
  for (let i = fast.length - 1; i > 0; i--) {
    const f0 = fast[i - 1];
    const s0 = slow[i - 1];
    const f1 = fast[i];
    const s1 = slow[i];
    if (f0 === null || s0 === null || f1 === null || s1 === null) continue;
    if (f0 <= s0 && f1 > s1) return 'bullish';
    if (f0 >= s0 && f1 < s1) return 'bearish';
  }
  return 'none';
}

export interface Level {
  price: number;
  touches: number;
}

/** Simple swing-based support/resistance detection using recent pivots. */
export function supportResistance(highs: number[], lows: number[], lookback = 5): { support: Level[]; resistance: Level[] } {
  const pivotsHigh: number[] = [];
  const pivotsLow: number[] = [];
  const n = highs.length;
  for (let i = lookback; i < n - lookback; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - lookback; j <= i + lookback; j++) {
      if (j === i) continue;
      if (highs[j] >= highs[i]) isHigh = false;
      if (lows[j] <= lows[i]) isLow = false;
    }
    if (isHigh) pivotsHigh.push(highs[i]);
    if (isLow) pivotsLow.push(lows[i]);
  }
  return { support: cluster(pivotsLow), resistance: cluster(pivotsHigh) };
}

function cluster(prices: number[], tolerancePct = 0.5): Level[] {
  const sorted = [...prices].sort((a, b) => a - b);
  const levels: Level[] = [];
  for (const p of sorted) {
    const last = levels[levels.length - 1];
    if (last && Math.abs(p - last.price) / last.price * 100 <= tolerancePct) {
      last.price = (last.price * last.touches + p) / (last.touches + 1);
      last.touches += 1;
    } else {
      levels.push({ price: p, touches: 1 });
    }
  }
  return levels;
}

export type TrendDirection = 'up' | 'down' | 'sideways';

export interface TrendResult {
  direction: TrendDirection;
  /** Normalised slope of the EMA over the window (percentage). */
  strengthPercent: number;
}

export function trend(closes: number[], period = 20): TrendResult {
  const line = ema(closes, period);
  const valid = line.filter((v): v is number => v !== null);
  if (valid.length < 2) return { direction: 'sideways', strengthPercent: 0 };
  const first = valid[Math.max(0, valid.length - 10)];
  const last = valid[valid.length - 1];
  const strengthPercent = first !== 0 ? ((last - first) / first) * 100 : 0;
  const direction: TrendDirection = strengthPercent > 0.3 ? 'up' : strengthPercent < -0.3 ? 'down' : 'sideways';
  return { direction, strengthPercent };
}

/** Last defined value of a series, or null. */
export function lastValue(series: Series): number | null {
  for (let i = series.length - 1; i >= 0; i--) if (series[i] !== null) return series[i] as number;
  return null;
}

/** Compute the standard indicator bundle used by the AI context builder. */
export function computeIndicatorBundle(highs: number[], lows: number[], closes: number[], volumes: number[]) {
  const ema20 = lastValue(ema(closes, 20));
  const ema50 = lastValue(ema(closes, 50));
  const ema200 = lastValue(ema(closes, 200));
  const sma20 = lastValue(sma(closes, 20));
  const rsi14 = lastValue(rsi(closes, 14));
  const macdRes = macd(closes);
  const bb = bollingerBands(closes, 20, 2);
  const atr14 = lastValue(atr(highs, lows, closes, 14));
  const macdLast = lastValue(macdRes.macd);
  const signalLast = lastValue(macdRes.signal);
  const histLast = lastValue(macdRes.histogram);
  const avgVolume = volumes.length ? volumes.reduce((a, b) => a + b, 0) / volumes.length : null;
  const lastVolume = volumes.length ? volumes[volumes.length - 1] : null;

  return {
    ema20,
    ema50,
    ema200,
    sma20,
    rsi14,
    macd: macdLast,
    macdSignal: signalLast,
    macdHistogram: histLast,
    bbUpper: lastValue(bb.upper),
    bbMiddle: lastValue(bb.middle),
    bbLower: lastValue(bb.lower),
    atr14,
    avgVolume,
    lastVolume,
    volumeRatio: avgVolume && lastVolume ? lastVolume / avgVolume : null,
    emaCross: crossover(ema(closes, 20), ema(closes, 50)),
    trend: trend(closes, 20),
  };
}
