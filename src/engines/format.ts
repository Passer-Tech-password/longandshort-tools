import { round } from './decimal';

/** Presentation helpers shared by every calculator panel. */

export function formatNumber(value: number | undefined | null, dp = 2): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(value);
}

export function formatCurrency(value: number | undefined | null, currency = 'USD', dp = 2): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return '—';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    }).format(value);
  } catch {
    return `${formatNumber(value, dp)} ${currency}`;
  }
}

export function formatPercent(value: number | undefined | null, dp = 2): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, dp)}%`;
}

export function formatPrice(value: number | undefined | null, precision = 2): string {
  return formatNumber(value, precision);
}

export function formatQuantity(value: number | undefined | null, precision = 4): string {
  return formatNumber(value, precision);
}

/** Format a R:R multiple such as 1.5 → "1:1.5". */
export function formatRatio(ratio: number | undefined | null): string {
  if (ratio === undefined || ratio === null || !Number.isFinite(ratio)) return '—';
  return `1:${formatNumber(round(ratio, 2), 2).replace(/\.00$/, '')}`;
}

/** Signed currency with an explicit +/- sign, used for P&L fields. */
export function formatSignedCurrency(value: number | undefined | null, currency = 'USD', dp = 2): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${formatCurrency(Math.abs(value), currency, dp)}`;
}

export function formatCompact(value: number | undefined | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function formatDateTime(ts: number | undefined | null, timeZone?: string): string {
  if (!ts) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(ts));
}

export function formatRelativeTime(ts: number | undefined | null): string {
  if (!ts) return '—';
  const diff = Date.now() - ts;
  const sec = Math.round(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}
