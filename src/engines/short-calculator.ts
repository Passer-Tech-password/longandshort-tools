import type { PositionInput, PositionResult } from '@/types/trading';
import { calculatePosition, type EngineOptions } from './position';

export type ShortInput = Omit<PositionInput, 'direction'>;

/**
 * SHORT position calculator.
 * Forces `direction: 'short'` and enforces the conventional rules:
 * stop-loss above entry, take-profit below entry.
 */
export function calculateShort(input: ShortInput, options?: EngineOptions): PositionResult {
  return calculatePosition({ ...input, direction: 'short' }, options);
}
