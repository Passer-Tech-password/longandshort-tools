/**
 * Subscription application logic for background jobs.
 *
 * Mirrors the server-side rule enforced by the Next.js payment routes: access
 * is only extended from a payment that was verified with the provider, and the
 * extension is idempotent (a replay cannot extend access twice).
 */

import { getFirestore } from 'firebase-admin/firestore';

const DAY_MS = 86_400_000;

export interface SubscriptionSource {
  status?: string;
  expiresAt?: number;
  startedAt?: number;
}

/** Extra paid days stack onto an unexpired subscription; a lapsed one restarts. */
export function extendExpiry(currentExpiresAt: number | null | undefined, now: number, durationDays: number): number {
  const base = currentExpiresAt && currentExpiresAt > now ? currentExpiresAt : now;
  return base + durationDays * DAY_MS;
}

export interface VerifiedPaymentInput {
  reference: string;
  userId: string;
  planId: string;
  provider: string;
  amountMinor: number;
  currency: string;
  paidAt?: number;
}

/**
 * Applies a verified payment: marks the payment successful and extends the
 * user's subscription. Returns false when the plan no longer exists.
 */
export async function applyVerifiedPayment(input: VerifiedPaymentInput): Promise<boolean> {
  const db = getFirestore();
  const planSnap = await db.collection('subscription_plans').doc(input.planId).get();
  const plan = planSnap.data() as { durationDays?: number; period?: string } | undefined;
  if (!plan || typeof plan.durationDays !== 'number' || plan.durationDays <= 0) return false;

  const paymentRef = db.collection('payments').doc(input.reference);
  const subscriptionRef = db.collection('subscriptions').doc(input.userId);
  const now = Date.now();

  await db.runTransaction(async (tx) => {
    const paymentSnap = await tx.get(paymentRef);
    const alreadyApplied = paymentSnap.exists && (paymentSnap.data() as { status?: string }).status === 'success';

    tx.set(
      paymentRef,
      {
        reference: input.reference,
        userId: input.userId,
        planId: input.planId,
        provider: input.provider,
        amountMinor: input.amountMinor,
        currency: input.currency,
        status: 'success',
        verified: true,
        verifiedAt: now,
        paidAt: input.paidAt ?? now,
      },
      { merge: true }
    );

    if (alreadyApplied) return;

    const subscriptionSnap = await tx.get(subscriptionRef);
    const existing = subscriptionSnap.exists ? (subscriptionSnap.data() as SubscriptionSource) : null;
    tx.set(
      subscriptionRef,
      {
        userId: input.userId,
        planId: input.planId,
        period: plan.period ?? 'monthly',
        status: 'active',
        startedAt: existing?.startedAt ?? now,
        expiresAt: extendExpiry(existing?.expiresAt ?? null, now, plan.durationDays as number),
        updatedAt: now,
      },
      { merge: true }
    );
  });

  return true;
}
