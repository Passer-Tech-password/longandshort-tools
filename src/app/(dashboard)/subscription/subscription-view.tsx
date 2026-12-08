'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Crown, ShieldCheck } from 'lucide-react';
import { Card, Stat } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, RiskNotice } from '@/components/ui/alert';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { useAuth } from '@/components/providers/auth-provider';
import { useSubscription } from '@/hooks/use-subscription';
import { formatPlanPrice, periodLabel } from '@/constants/plans';
import { formatDateTime } from '@/engines/format';
import type { SubscriptionStatus } from '@/types/subscription';
import { cn } from '@/lib/utils';

const STATUS_TONE: Record<SubscriptionStatus, BadgeTone> = {
  active: 'long',
  expired: 'warning',
  none: 'muted',
  pending: 'info',
  suspended: 'short',
};

interface Notice {
  tone: 'success' | 'info' | 'danger';
  text: string;
}

export function SubscriptionView() {
  const { getIdToken } = useAuth();
  const { data, loading, error, refresh, isPremium } = useSubscription();

  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const handledReference = useRef(false);

  const verify = useCallback(
    async (reference: string) => {
      setVerifying(true);
      setNotice(null);
      try {
        const token = await getIdToken();
        const res = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ reference }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          data?: { applied: boolean; status?: SubscriptionStatus; reason?: string };
          error?: string;
        };
        if (json.ok && json.data?.applied) {
          setNotice({ tone: 'success', text: 'Payment confirmed — premium access is now active.' });
        } else if (json.ok) {
          setNotice({ tone: 'info', text: json.data?.reason ?? `Payment status: ${json.data?.status ?? 'unknown'}.` });
        } else {
          setNotice({ tone: 'danger', text: json.error ?? 'Could not verify the payment.' });
        }
        await refresh();
      } catch {
        setNotice({ tone: 'danger', text: 'Network error while verifying the payment.' });
      } finally {
        setVerifying(false);
      }
    },
    [getIdToken, refresh]
  );

  useEffect(() => {
    if (handledReference.current) return;
    const params = new URLSearchParams(window.location.search);
    const reference = params.get('reference');
    if (!reference) return;
    handledReference.current = true;

    const url = new URL(window.location.href);
    url.searchParams.delete('reference');
    window.history.replaceState({}, '', url.pathname + url.search);
    void verify(reference);
  }, [verify]);

  const subscribe = useCallback(
    async (planId: string) => {
      setBusyPlan(planId);
      setNotice(null);
      try {
        const token = await getIdToken();
        const res = await fetch('/api/payments/initialize', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ planId }),
        });
        const json = (await res.json()) as { ok: boolean; data?: { authorizationUrl: string }; error?: string };
        if (!json.ok || !json.data?.authorizationUrl) {
          setNotice({ tone: 'danger', text: json.error ?? 'Could not start checkout.' });
          return;
        }
        window.location.href = json.data.authorizationUrl;
      } catch {
        setNotice({ tone: 'danger', text: 'Network error while starting checkout.' });
      } finally {
        setBusyPlan(null);
      }
    },
    [getIdToken]
  );

  if (loading && !data) {
    return (
      <Card className="p-4">
        <LoadingState lines={4} />
      </Card>
    );
  }

  if (error && !data) {
    return <ErrorState title="Subscription unavailable" description={error} onRetry={() => void refresh()} />;
  }

  if (!data) return null;

  const plans = data.plans.filter((p) => p.active).sort((a, b) => a.order - b.order);
  const hasProvider = data.providers.some((p) => p.configured);
  const checkoutReady = data.configured && hasProvider;
  const status = data.entitlement.status;

  return (
    <div className="space-y-4">
      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-premium" />
            <h2 className="text-sm font-semibold">Your subscription</h2>
          </div>
          <Badge tone={STATUS_TONE[status]}>{status}</Badge>
        </div>

        {isPremium ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Stat label="Plan" value={data.subscription?.planId ?? '—'} tone="premium" />
            <Stat
              label="Renews / expires"
              value={data.entitlement.expiresAt ? formatDateTime(data.entitlement.expiresAt) : '—'}
            />
          </div>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-content-secondary">
            You do not have an active premium subscription. Choose a plan below to unlock unlimited calculators, live
            charts, grounded AI analysis and alerts.
          </p>
        )}
      </Card>

      {!data.configured ? (
        <Alert tone="warning" title="Subscriptions are not enabled on this deployment">
          The subscription backend (Firebase admin service account) is not configured, so plans cannot be purchased or
          verified here. Configure <code className="font-mono">FIREBASE_SERVICE_ACCOUNT_JSON</code> to enable billing.
        </Alert>
      ) : !hasProvider ? (
        <Alert tone="warning" title="No payment provider is configured">
          Add <code className="font-mono">PAYSTACK_SECRET_KEY</code> or <code className="font-mono">FLUTTERWAVE_SECRET_KEY</code>{' '}
          to accept payments. Checkout is disabled until then.
        </Alert>
      ) : null}

      {verifying ? (
        <Card className="p-4">
          <p className="mb-2 text-xs font-medium text-content-secondary">Verifying your payment…</p>
          <LoadingState lines={3} />
        </Card>
      ) : null}

      <div className="space-y-3">
        {plans.map((plan) => (
          <Card key={plan.id} className={cn('p-4', plan.period === 'annual' && 'border-premium/40')}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">{plan.name}</h3>
                  {plan.period === 'annual' ? <Badge tone="premium">Best value</Badge> : null}
                </div>
                <p className="mt-1 text-2xs text-content-muted">{periodLabel(plan.period)}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold tabular-nums">{formatPlanPrice(plan)}</p>
                <p className="text-2xs text-content-muted">{plan.durationDays} days</p>
              </div>
            </div>

            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs text-content-secondary">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-long" />
                  {f}
                </li>
              ))}
            </ul>

            <Button
              fullWidth
              className="mt-4"
              variant={plan.period === 'annual' ? 'premium' : 'primary'}
              loading={busyPlan === plan.id}
              disabled={!checkoutReady || verifying}
              onClick={() => void subscribe(plan.id)}
            >
              {isPremium && data.subscription?.planId === plan.id ? 'Extend this plan' : `Choose ${plan.name}`}
            </Button>
          </Card>
        ))}
      </div>

      {data.subscription ? (
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-long" />
            <h3 className="text-sm font-semibold">Billing history</h3>
          </div>
          <p className="mt-1 text-2xs text-content-secondary">
            Successful payments are recorded server-side. Reference <span className="font-mono">{data.subscription.planId || '—'}</span>{' '}
            — see your account for full receipts.
          </p>
        </Card>
      ) : null}

      <RiskNotice>
        Subscriptions grant access to informational tools only. They are not an investment product and do not guarantee
        trading profits. See the refund policy and risk disclosure for details.
      </RiskNotice>
    </div>
  );
}
