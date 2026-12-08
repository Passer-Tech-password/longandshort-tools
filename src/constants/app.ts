export const APP_NAME = 'LONG & SHORT TOOL';
export const APP_SHORT_NAME = 'L&S Tool';
export const APP_DESCRIPTION =
  'Premium trading calculator, market analysis, AI trading intelligence and risk management platform for smartphones and tablets.';

/**
 * Supported device envelope (spec section 2).
 * Anything outside this range is treated as an unsupported desktop environment.
 */
export const DEVICE_LIMITS = {
  minWidth: 320,
  maxWidth: 1366,
} as const;

export const DEVICE_CLASS_BREAKPOINTS = [
  { id: 'small-mobile', label: 'Small mobile', min: 320, max: 374 },
  { id: 'standard-mobile', label: 'Standard mobile', min: 375, max: 430 },
  { id: 'large-mobile', label: 'Large mobile', min: 431, max: 767 },
  { id: 'tablet', label: 'Tablet', min: 768, max: 1366 },
] as const;

export const STORAGE_KEYS = {
  themeMode: 'lst.theme',
  demoMode: 'lst.demo-mode',
  watchlist: 'lst.watchlist',
  recentInstruments: 'lst.recent-instruments',
} as const;

/** Global, legally-required framing for AI output and calculators. */
export const RISK_DISCLAIMER =
  'LONG & SHORT TOOL provides informational calculations and analysis only. It is not financial advice and does not execute trades. Trading involves substantial risk of loss.';
