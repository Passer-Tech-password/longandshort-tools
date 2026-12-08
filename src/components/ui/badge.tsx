import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'neutral' | 'long' | 'short' | 'premium' | 'info' | 'warning' | 'muted';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-base-raised text-content-secondary border-line',
  long: 'bg-long/12 text-long border-long/30',
  short: 'bg-short/12 text-short border-short/30',
  premium: 'bg-premium/12 text-premium border-premium/30',
  info: 'bg-info/12 text-info border-info/30',
  warning: 'bg-premium/12 text-premium border-premium/30',
  muted: 'bg-base-soft text-content-muted border-line-soft',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-2xs font-medium whitespace-nowrap',
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

/** Small coloured dot used for live/connection status. */
export function StatusDot({ status, className }: { status: 'live' | 'delayed' | 'stale' | 'unavailable' | 'offline'; className?: string }) {
  const color = {
    live: 'bg-long',
    delayed: 'bg-premium',
    stale: 'bg-premium',
    unavailable: 'bg-short',
    offline: 'bg-content-muted',
  }[status];
  const label = {
    live: 'Live',
    delayed: 'Delayed',
    stale: 'Stale data',
    unavailable: 'Unavailable',
    offline: 'Offline',
  }[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-2xs text-content-secondary', className)}>
      <span className={cn('relative flex h-2 w-2', className)}>
        <span className={cn('absolute inline-flex h-full w-full rounded-full opacity-60', status === 'live' && 'animate-ping', color)} />
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', color)} />
      </span>
      {label}
    </span>
  );
}
