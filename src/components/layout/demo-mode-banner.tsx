'use client';

import { AlertTriangle } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';

/**
 * Persistent banner shown whenever the app is running without a backend.
 * Demo mode must never be mistaken for a live, verified integration.
 */
export function DemoModeBanner({ className }: { className?: string }) {
  const { mode } = useAuth();
  if (mode !== 'demo') return null;
  return (
    <div className={className}>
      <div className="flex items-start gap-2 rounded-xl border border-premium/30 bg-premium/8 px-3 py-2 text-2xs text-content-secondary">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-premium" />
        <span>
          <strong className="text-premium">Demo mode.</strong> Firebase credentials are not configured. Accounts,
          journal entries and subscriptions are stored locally in this browser and are not real. See{' '}
          <code className="font-mono">.env.example</code> to connect a backend.
        </span>
      </div>
    </div>
  );
}
