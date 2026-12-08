import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

const toneStyles: Record<AlertTone, { wrap: string; icon: ReactNode }> = {
  info: { wrap: 'border-info/30 bg-info/8 text-content', icon: <Info className="h-4 w-4 text-info" /> },
  success: { wrap: 'border-long/30 bg-long/8 text-content', icon: <CheckCircle2 className="h-4 w-4 text-long" /> },
  warning: { wrap: 'border-premium/30 bg-premium/8 text-content', icon: <AlertTriangle className="h-4 w-4 text-premium" /> },
  danger: { wrap: 'border-short/30 bg-short/8 text-content', icon: <XCircle className="h-4 w-4 text-short" /> },
};

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  className?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function Alert({ tone = 'info', title, children, className, icon, action }: AlertProps) {
  const t = toneStyles[tone];
  return (
    <div className={cn('flex gap-3 rounded-xl border p-3 text-sm', t.wrap, className)} role="status">
      <div className="mt-0.5 shrink-0">{icon ?? t.icon}</div>
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className={cn('text-xs text-content-secondary', title && 'mt-0.5')}>{children}</div> : null}
      </div>
      {action}
    </div>
  );
}

/** Prominent, non-dismissible risk notice used on AI output and calculators. */
export function RiskNotice({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex gap-3 rounded-xl border border-premium/30 bg-premium/8 p-3', className)}>
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-premium" />
      <p className="text-2xs leading-relaxed text-content-secondary">
        {children ??
          'Informational only — not financial advice. Trading involves substantial risk of loss. Past performance does not guarantee future results.'}
      </p>
    </div>
  );
}
