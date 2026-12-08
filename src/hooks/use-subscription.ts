'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import type { Subscription, SubscriptionPlan, SubscriptionStatus } from '@/types/subscription';
import type { PaymentProviderId } from '@/services/payments/types';

export interface SubscriptionStatusPayload {
  configured: boolean;
  subscription: Subscription | null;
  entitlement: { status: SubscriptionStatus; isPremium: boolean; expiresAt: number | null };
  plans: SubscriptionPlan[];
  providers: { id: PaymentProviderId; label: string; configured: boolean; reason: string }[];
}

/**
 * Reads the server-authoritative subscription status. Premium is whatever the
 * backend reports — never inferred on the client.
 */
export function useSubscription() {
  const { getIdToken, user } = useAuth();
  const [data, setData] = useState<SubscriptionStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/subscription/status', {
        headers: token ? { authorization: `Bearer ${token}` } : undefined,
        cache: 'no-store',
      });
      const json = (await res.json()) as { ok: boolean; data?: SubscriptionStatusPayload; error?: string };
      if (!json.ok || !json.data) {
        setError(json.error ?? 'Could not load your subscription.');
        setData(null);
        return;
      }
      setData(json.data);
    } catch {
      setError('Network error while loading your subscription.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void refresh();
  }, [refresh, user?.uid]);

  return { data, loading, error, refresh, isPremium: data?.entitlement.isPremium ?? false };
}
