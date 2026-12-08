import type {
  Payment,
  PaymentStatus,
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
} from '@/types/subscription';
import type { PaymentProviderId } from '@/services/payments/types';
import { getAdminFirestore, isAdminConfigured } from '@/services/firebase/admin';
import { deriveEntitlement, extendExpiry } from './entitlement';

/**
 * Firestore-backed subscription & payment store (server-only).
 *
 * Every helper returns honest, empty results when the admin service account is
 * absent — nothing is fabricated and premium is never granted without a
 * server-verified payment.
 */

const SUBSCRIPTIONS = 'subscriptions';
const PAYMENTS = 'payments';

export function subscriptionBackendConfigured(): boolean {
  return isAdminConfigured();
}

interface RawSubscription {
  planId?: string;
  period?: Subscription['period'];
  status?: SubscriptionStatus;
  startedAt?: number | null;
  expiresAt?: number | null;
  autoRenew?: boolean;
  suspendedReason?: string;
}

function toSubscription(userId: string, data: RawSubscription): Subscription {
  const status = data.status ?? 'none';
  const expiresAt = typeof data.expiresAt === 'number' ? data.expiresAt : null;
  const entitlement = deriveEntitlement({ status, expiresAt });
  return {
    id: userId,
    userId,
    planId: data.planId ?? '',
    period: data.period ?? 'monthly',
    status: entitlement.status,
    startedAt: typeof data.startedAt === 'number' ? data.startedAt : null,
    expiresAt: entitlement.expiresAt,
    isPremium: entitlement.isPremium,
    autoRenew: Boolean(data.autoRenew),
    suspendedReason: data.suspendedReason,
  };
}

export async function getSubscription(userId: string): Promise<Subscription | null> {
  const db = await getAdminFirestore();
  if (!db) return null;
  const snap = await db.collection(SUBSCRIPTIONS).doc(userId).get();
  if (!snap.exists) return null;
  return toSubscription(userId, snap.data() as RawSubscription);
}

interface RawPayment {
  reference?: string;
  userId?: string;
  planId?: string;
  provider?: PaymentProviderId;
  amountMinor?: number;
  currency?: string;
  status?: PaymentStatus;
  verified?: boolean;
  verifiedAt?: number | null;
  createdAt?: number;
}

function toPayment(data: RawPayment): Payment | null {
  if (!data.reference || !data.userId || !data.provider) return null;
  return {
    id: data.reference,
    reference: data.reference,
    userId: data.userId,
    planId: data.planId ?? '',
    provider: data.provider,
    amountMinor: Number(data.amountMinor ?? 0),
    currency: data.currency ?? '',
    status: data.status ?? 'initialized',
    verified: Boolean(data.verified),
    verifiedAt: typeof data.verifiedAt === 'number' ? data.verifiedAt : null,
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
  };
}

export async function getPayment(reference: string): Promise<Payment | null> {
  const db = await getAdminFirestore();
  if (!db) return null;
  const snap = await db.collection(PAYMENTS).doc(reference).get();
  if (!snap.exists) return null;
  return toPayment(snap.data() as RawPayment);
}

export interface CreatePaymentInput {
  reference: string;
  userId: string;
  planId: string;
  provider: PaymentProviderId;
  amountMinor: number;
  currency: string;
}

/** Persist an initialised payment before any provider call is made. */
export async function createPaymentRecord(input: CreatePaymentInput): Promise<boolean> {
  const db = await getAdminFirestore();
  if (!db) return false;
  await db.collection(PAYMENTS).doc(input.reference).set(
    {
      reference: input.reference,
      userId: input.userId,
      planId: input.planId,
      provider: input.provider,
      amountMinor: input.amountMinor,
      currency: input.currency,
      status: 'initialized' satisfies PaymentStatus,
      verified: false,
      verifiedAt: null,
      createdAt: Date.now(),
    },
    { merge: true }
  );
  return true;
}

export async function updatePaymentRecord(
  reference: string,
  patch: { status?: PaymentStatus; verified?: boolean; verifiedAt?: number | null }
): Promise<void> {
  const db = await getAdminFirestore();
  if (!db) return;
  await db.collection(PAYMENTS).doc(reference).set(patch, { merge: true });
}

export interface ActivatePaymentInput {
  userId: string;
  plan: SubscriptionPlan;
  reference: string;
  provider: PaymentProviderId;
  amountMinor: number;
  currency: string;
  paidAt?: number;
}

/**
 * Apply a server-verified successful payment.
 *
 * Runs in a transaction so a duplicate webhook or a double verify cannot extend
 * access twice: the payment record is the idempotency key. It returns the
 * resulting subscription (or null when no backend is configured).
 */
export async function activateFromVerifiedPayment(input: ActivatePaymentInput): Promise<Subscription | null> {
  const db = await getAdminFirestore();
  if (!db) return null;

  const now = Date.now();
  const subRef = db.collection(SUBSCRIPTIONS).doc(input.userId);
  const payRef = db.collection(PAYMENTS).doc(input.reference);

  await db.runTransaction(async (tx) => {
    const paySnap = await tx.get(payRef);
    const alreadyApplied = paySnap.exists && (paySnap.data() as RawPayment).status === 'success';

    tx.set(
      payRef,
      {
        reference: input.reference,
        userId: input.userId,
        planId: input.plan.id,
        provider: input.provider,
        amountMinor: input.amountMinor,
        currency: input.currency,
        status: 'success' satisfies PaymentStatus,
        verified: true,
        verifiedAt: now,
        paidAt: input.paidAt ?? now,
      },
      { merge: true }
    );

    if (!alreadyApplied) {
      const subSnap = await tx.get(subRef);
      const existing = subSnap.exists ? (subSnap.data() as RawSubscription) : null;
      const currentExpiry = typeof existing?.expiresAt === 'number' ? existing.expiresAt : null;
      const startedAt = existing?.startedAt ?? now;
      const expiresAt = extendExpiry(currentExpiry, now, input.plan.durationDays);
      tx.set(
        subRef,
        {
          userId: input.userId,
          planId: input.plan.id,
          period: input.plan.period,
          status: 'active' satisfies SubscriptionStatus,
          startedAt,
          expiresAt,
          autoRenew: existing?.autoRenew ?? false,
          updatedAt: now,
        },
        { merge: true }
      );
    }
  });

  return getSubscription(input.userId);
}
