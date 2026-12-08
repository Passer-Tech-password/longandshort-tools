import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminConfigured, verifyIdToken } from '@/services/firebase/admin';
import { getPaymentProvider } from '@/services/payments';
import { applyVerifiedPayment } from '@/services/payments/apply';
import { PaymentError, PaymentNotConfiguredError } from '@/services/payments/types';
import { getPayment } from '@/services/subscription/store';
import { getSubscriptionStatus } from '@/services/subscription';
import { clientKey, pruneRateLimiter, rateLimit } from '@/services/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bodySchema = z.object({ reference: z.string().trim().min(4).max(128) });

/**
 * POST /api/payments/verify
 *
 * Called after the provider redirects the user back. The transaction is
 * re-verified against the provider before premium is activated — the frontend
 * callback alone never unlocks access.
 */
export async function POST(request: Request) {
  pruneRateLimiter();

  if (!isAdminConfigured()) {
    return NextResponse.json(
      { ok: false, configured: false, error: 'The subscription backend is not configured on this deployment.' },
      { status: 503 }
    );
  }

  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const decoded = token ? await verifyIdToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ ok: false, error: 'Sign in to verify a payment.' }, { status: 401 });
  }

  const limit = rateLimit(clientKey(request.headers, `pay-verify:${decoded.uid}`), 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, error: 'Too many verification attempts. Please wait a moment.' }, { status: 429 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'A payment reference is required.' }, { status: 400 });
  }

  const payment = await getPayment(parsed.data.reference);
  if (!payment) {
    return NextResponse.json({ ok: false, error: 'We could not find that payment reference.' }, { status: 404 });
  }
  if (payment.userId !== decoded.uid) {
    return NextResponse.json({ ok: false, error: 'You do not have access to this payment.' }, { status: 403 });
  }

  try {
    const result = await getPaymentProvider(payment.provider).verify(payment.reference);
    const applied = await applyVerifiedPayment({ ...result, reference: payment.reference });
    const status = await getSubscriptionStatus(decoded.uid);
    return NextResponse.json({ ok: true, data: { applied: applied.applied, status: status.entitlement.status, subscription: status.subscription, reason: applied.reason } });
  } catch (err) {
    if (err instanceof PaymentNotConfiguredError) {
      return NextResponse.json({ ok: false, configured: false, error: err.message }, { status: 503 });
    }
    if (err instanceof PaymentError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 502 });
    }
    return NextResponse.json({ ok: false, error: 'Could not verify the payment. Please try again.' }, { status: 500 });
  }
}
