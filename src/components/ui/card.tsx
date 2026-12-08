import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('card', className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-start justify-between gap-3 p-4 pb-2', className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-sm font-semibold text-content', className)} {...props} />;
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-xs text-content-secondary', className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4 pt-2', className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-center gap-2 border-t border-line-soft p-4', className)} {...props} />;
}

/** Compact metric tile used across the dashboard and result panels. */
export function Stat({
  label,
  value,
  hint,
  tone = 'default',
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'default' | 'long' | 'short' | 'premium';
  className?: string;
}) {
  const toneClass = {
    default: 'text-content',
    long: 'text-long',
    short: 'text-short',
    premium: 'text-premium',
  }[tone];
  return (
    <div className={cn('rounded-xl border border-line-soft bg-base-soft/60 p-3', className)}>
      <p className="text-2xs uppercase tracking-wide text-content-muted">{label}</p>
      <p className={cn('mt-1 text-base font-semibold tabular-nums', toneClass)}>{value}</p>
      {hint ? <p className="mt-0.5 text-2xs text-content-secondary">{hint}</p> : null}
    </div>
  );
}
