import type { PaymentStatus } from '@/types/subscription';
import type { VerifiedPaymentStatus, VerifyPaymentResult } from './types';
import { amountMatches, shouldApplyPayment } from './signature';
import { getPlanById } from '@/services/subscription/plans';
import { activateFromVerifiedPayment, getPayment, updatePaymentRecord } from '@/services/subscription/store';

/**
 * Apply a provider-verified result to the stored payment and subscription.
 *
 * Shared by the client-facing verify route and both webhook handlers so the
 * amount check, idempotency guard and premium activation live in one place.
 */

const STATUS_MAP: Record<VerifiedPaymentStatus, PaymentStatus> = {
  success: 'success',
  failed: 'failed',
  pending: 'pending',
  abandoned: 'abandoned',
};

export interface ApplyResult {
  /** Whether premium access was (or already had been) granted. */
  applied: boolean;
  status: VerifiedPaymentStatus;
  reason?: string;
}

export async function applyVerifiedPayment(result: VerifyPaymentResult): Promise<ApplyResult> {
  const payment = await getPayment(result.reference);
  if (!payment) {
    return { applied: false, status: result.status, reason: 'No matching payment record for this reference.' };
  }

  if (!amountMatches(payment.amountMinor, result.amountMinor)) {
    await updatePaymentRecord(result.reference, { status: 'failed', verified: false });
    return { applied: false, status: 'failed', reason: 'Verified amount did not match the amount requested.' };
  }

  if (result.status !== 'success') {
    await updatePaymentRecord(result.reference, { status: STATUS_MAP[result.status], verified: false });
    return { applied: false, status: result.status };
  }

  // A duplicate webhook or a second verify call must not extend access again.
  if (!shouldApplyPayment(payment.status)) {
    return { applied: true, status: 'success', reason: 'This payment was already applied.' };
  }

  const plan = await getPlanById(payment.planId);
  if (!plan) {
    await updatePaymentRecord(result.reference, { status: 'failed', verified: false });
    return { applied: false, status: 'failed', reason: 'The plan for this payment no longer exists.' };
  }

  await activateFromVerifiedPayment({
    userId: payment.userId,
    plan,
    reference: result.reference,
    provider: payment.provider,
    amountMinor: payment.amountMinor,
    currency: payment.currency,
    paidAt: result.paidAt,
  });

  return { applied: true, status: 'success' };
}
