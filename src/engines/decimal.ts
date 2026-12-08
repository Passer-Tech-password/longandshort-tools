import Decimal from 'decimal.js';

/**
 * Decimal-safe arithmetic for financial calculations.
 * Prevents ordinary IEEE-754 floating point drift (e.g. 0.1 + 0.2) from leaking
 * into monetary outputs. All engine maths goes through these helpers.
 */
Decimal.set({
  precision: 34,
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: -30,
  toExpPos: 30,
});

export { Decimal };

export type Num = Decimal.Value;

export const dec = (v: Num): Decimal => new Decimal(v);

export const add = (...v: Num[]): number => v.reduce<Decimal>((a, b) => a.plus(b), new Decimal(0)).toNumber();
export const sub = (a: Num, b: Num): number => new Decimal(a).minus(b).toNumber();
export const mul = (...v: Num[]): number =>
  v.reduce<Decimal>((a, b) => a.times(b), new Decimal(1)).toNumber();
export const div = (a: Num, b: Num): number => {
  const d = new Decimal(b);
  if (d.isZero()) return Number.NaN;
  return new Decimal(a).dividedBy(d).toNumber();
};

export const abs = (v: Num): number => new Decimal(v).abs().toNumber();
export const gt = (a: Num, b: Num): boolean => new Decimal(a).greaterThan(b);
export const gte = (a: Num, b: Num): boolean => new Decimal(a).greaterThanOrEqualTo(b);
export const lt = (a: Num, b: Num): boolean => new Decimal(a).lessThan(b);
export const lte = (a: Num, b: Num): boolean => new Decimal(a).lessThanOrEqualTo(b);
export const eq = (a: Num, b: Num): boolean => new Decimal(a).equals(b);
export const isFiniteNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export const isPositive = (v: unknown): v is number => isFiniteNum(v) && v > 0;
export const isNonNegative = (v: unknown): v is number => isFiniteNum(v) && v >= 0;

/** Round down to the nearest multiple of `step` (position sizing must never round up). */
export function floorToStep(value: Num, step: Num): number {
  const s = new Decimal(step);
  if (s.isZero()) return new Decimal(value).toNumber();
  return new Decimal(value).dividedBy(s).floor().times(s).toNumber();
}

/**
 * Decimal-preserving variant of {@link floorToStep}. Used where the value must
 * not be collapsed to a float before flooring — e.g. inverse-contract risk, whose
 * `1/entry − 1/stop` subtraction loses precision if any intermediate step rounds
 * to a JS number.
 */
export function floorToStepDec(value: Decimal, step: Num): Decimal {
  const s = new Decimal(step);
  if (s.isZero()) return value;
  return value.dividedBy(s).floor().times(s);
}

/** Round to a number of decimal places (half up). */
export function round(value: Num, dp = 2): number {
  return new Decimal(value).toDecimalPlaces(dp, Decimal.ROUND_HALF_UP).toNumber();
}

export function clamp(v: Num, min: Num, max: Num): number {
  const d = new Decimal(v);
  if (d.lessThan(min)) return new Decimal(min).toNumber();
  if (d.greaterThan(max)) return new Decimal(max).toNumber();
  return d.toNumber();
}
