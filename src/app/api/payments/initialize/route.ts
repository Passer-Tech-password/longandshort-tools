import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminConfigured, verifyIdToken } from '@/services/firebase/admin';
import { createPaymentReference, getPaymentProviderStatuses, resolvePaymentProvider } from '@/services/payments';
import { PaymentError, PaymentNotConfiguredError } from '@/services/payments/types';
import { createPaymentRecord } from '@/services/subscription/store';
import { getPlanById } from '@/services/subscription/plans';
import { isPlanPurchasable } from '@/services/subscription/entitlement';
import { serverConfig } from '@/lib/server-config';
import { clientKey, pruneRateLimiter, rateLimit } from '@/services/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  planId: z.string().trim().min(1).max(64),
  provider: z.enum(['paystack', 'flutterwave']).optional(),
});

/**
 * POST /api/payments/initialize
 *
 * Creates a pending payment record and asks the provider for a checkout URL.
 * Requires an authenticated user and a configured payment provider; premium is
 * never granted here.
 */
export async function POST(request: Request) {
  pruneRateLimiter();

  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error:
          'Payments are not available on this deployment: the subscription backend (Firebase admin) is not configured.',
      },
      { status: 503 }
    );
  }

  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const decoded = token ? await verifyIdToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ ok: false, error: 'Sign in to start a subscription.' }, { status: 401 });
  }

  const limit = rateLimit(clientKey(request.headers, `pay-init:${decoded.uid}`), 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, error: 'Too many attempts. Please wait a moment.' }, { status: 429 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Choose a valid plan.' }, { status: 400 });
  }

  const plan = await getPlanById(parsed.data.planId);
  if (!isPlanPurchasable(plan)) {
    return NextResponse.json({ ok: false, error: 'That plan is not available.' }, { status: 400 });
  }

  const provider = resolvePaymentProvider(parsed.data.provider);
  if (!provider) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error: 'No payment provider is configured.',
        providers: getPaymentProviderStatuses(),
      },
      { status: 503 }
    );
  }

  const email = decoded.email ?? '';
  if (!email) {
    return NextResponse.json(
      { ok: false, error: 'Your account has no email address on file, which the payment provider requires.' },
      { status: 400 }
    );
  }

  const reference = createPaymentReference();
  const created = await createPaymentRecord({
    reference,
    userId: decoded.uid,
    planId: plan.id,
    provider: provider.id,
    amountMinor: plan.amountMinor,
    currency: plan.currency,
  });
  if (!created) {
    return NextResponse.json({ ok: false, error: 'Could not start the payment. Please try again.' }, { status: 503 });
  }

  const callbackUrl = `${serverConfig.appUrl}/subscription?reference=${encodeURIComponent(reference)}`;

  try {
    const result = await provider.initialize({
      reference,
      amountMinor: plan.amountMinor,
      currency: plan.currency,
      email,
      callbackUrl,
      planId: plan.id,
      userId: decoded.uid,
    });
    return NextResponse.json({ ok: true, data: result });
  } catch (err) {
    if (err instanceof PaymentNotConfiguredError) {
      return NextResponse.json({ ok: false, configured: false, error: err.message }, { status: 503 });
    }
    if (err instanceof PaymentError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 502 });
    }
    return NextResponse.json({ ok: false, error: 'Could not start the payment. Please try again.' }, { status: 500 });
  }
}
