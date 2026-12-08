/**
 * Pending payment reconciliation.
 *
 * Webhooks can be delayed or missed. This job re-verifies payments that have
 * been `pending` for a while directly with the provider and applies any that
 * genuinely succeeded — with the same amount check used by the webhook path.
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore } from 'firebase-admin/firestore';
import {
  FLUTTERWAVE_SECRET_KEY,
  FLUTTERWAVE_URL,
  PAYSTACK_SECRET_KEY,
  PAYSTACK_URL,
} from '../config';
import { applyVerifiedPayment } from '../subscriptions/apply';

type VerifiedStatus = 'success' | 'failed' | 'pending' | 'abandoned';

interface Verification {
  status: VerifiedStatus;
  amountMinor?: number;
  paidAt?: number;
}

async function verifyPaystack(reference: string): Promise<Verification | null> {
  if (!PAYSTACK_SECRET_KEY) return null;
  try {
    const res = await fetch(`${PAYSTACK_URL}/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { status?: string; amount?: number; paid_at?: string } };
    const data = json.data;
    if (!data) return null;
    const status: VerifiedStatus =
      data.status === 'success' ? 'success' : data.status === 'abandoned' ? 'abandoned' : data.status === 'failed' ? 'failed' : 'pending';
    return { status, amountMinor: data.amount, paidAt: data.paid_at ? Date.parse(data.paid_at) : undefined };
  } catch {
    return null;
  }
}

async function verifyFlutterwave(reference: string): Promise<Verification | null> {
  if (!FLUTTERWAVE_SECRET_KEY) return null;
  try {
    const res = await fetch(`${FLUTTERWAVE_URL}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`, {
      headers: { authorization: `Bearer ${FLUTTERWAVE_SECRET_KEY}` },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { status?: string; amount?: number; created_at?: string } };
    const data = json.data;
    if (!data) return null;
    const status: VerifiedStatus = data.status === 'successful' ? 'success' : data.status === 'failed' ? 'failed' : 'pending';
    // Flutterwave reports amounts in MAJOR units.
    return {
      status,
      amountMinor: typeof data.amount === 'number' ? Math.round(data.amount * 100) : undefined,
      paidAt: data.created_at ? Date.parse(data.created_at) : undefined,
    };
  } catch {
    return null;
  }
}

const MIN_AGE_MS = 30 * 60 * 1000;

export const reconcilePendingPayments = onSchedule({ schedule: 'every 30 minutes', timeZone: 'UTC' }, async () => {
  const db = getFirestore();
  const snapshot = await db.collection('payments').where('status', '==', 'pending').limit(200).get();
  const cutoff = Date.now() - MIN_AGE_MS;
  let applied = 0;

  for (const doc of snapshot.docs) {
    const payment = doc.data() as {
      reference?: unknown;
      userId?: unknown;
      planId?: unknown;
      provider?: unknown;
      amountMinor?: unknown;
      currency?: unknown;
      createdAt?: unknown;
    };

    const createdAt = typeof payment.createdAt === 'number' ? payment.createdAt : 0;
    // Give the real-time webhook a chance to land first.
    if (createdAt > cutoff) continue;

    const reference = typeof payment.reference === 'string' ? payment.reference : doc.id;
    const provider = typeof payment.provider === 'string' ? payment.provider : '';
    const result = provider === 'paystack' ? await verifyPaystack(reference) : provider === 'flutterwave' ? await verifyFlutterwave(reference) : null;
    if (!result || result.status !== 'success') continue;

    const expected = typeof payment.amountMinor === 'number' ? payment.amountMinor : null;
    if (expected === null || result.amountMinor === undefined || result.amountMinor !== expected) {
      await doc.ref.set({ status: 'failed', note: 'Amount mismatch during reconciliation.', updatedAt: Date.now() }, { merge: true });
      continue;
    }

    const ok = await applyVerifiedPayment({
      reference,
      userId: String(payment.userId),
      planId: String(payment.planId),
      provider,
      amountMinor: expected,
      currency: typeof payment.currency === 'string' ? payment.currency : '',
      paidAt: result.paidAt,
    });
    if (ok) applied += 1;
  }

  console.log(`reconcilePendingPayments: applied ${applied} of ${snapshot.size} pending payment(s).`);
});
