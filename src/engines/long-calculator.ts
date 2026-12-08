import type { PositionInput, PositionResult } from '@/types/trading';
import { calculatePosition, type EngineOptions } from './position';

export type LongInput = Omit<PositionInput, 'direction'>;

/**
 * LONG position calculator.
 * Forces `direction: 'long'` and enforces the conventional rules:
 * stop-loss below entry, take-profit above entry.
 */
export function calculateLong(input: LongInput, options?: EngineOptions): PositionResult {
  return calculatePosition({ ...input, direction: 'long' }, options);
}
