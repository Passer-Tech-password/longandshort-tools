import { AlertTriangle, Info, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CalculationIssue } from '@/types/trading';

const styles = {
  error: { wrap: 'border-short/30 bg-short/8', icon: <XCircle className="h-4 w-4 text-short" /> },
  warning: { wrap: 'border-premium/30 bg-premium/8', icon: <AlertTriangle className="h-4 w-4 text-premium" /> },
  info: { wrap: 'border-info/30 bg-info/8', icon: <Info className="h-4 w-4 text-info" /> },
} as const;

/** Renders engine validation issues with the correct severity semantics. */
export function IssueList({ issues, className }: { issues: CalculationIssue[]; className?: string }) {
  if (!issues.length) return null;
  return (
    <ul className={cn('space-y-2', className)}>
      {issues.map((issue, i) => {
        const s = styles[issue.severity];
        return (
          <li key={`${issue.code}-${i}`} className={cn('flex gap-2 rounded-xl border p-2.5', s.wrap)} role="status">
            <span className="mt-0.5 shrink-0">{s.icon}</span>
            <span className="text-2xs leading-relaxed text-content-secondary">{issue.message}</span>
          </li>
        );
      })}
    </ul>
  );
}
