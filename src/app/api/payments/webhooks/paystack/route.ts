import { NextResponse } from 'next/server';
import { isAdminConfigured } from '@/services/firebase/admin';
import { getPaymentProvider } from '@/services/payments';
import { applyVerifiedPayment } from '@/services/payments/apply';
import { verifyPaystackSignature } from '@/services/payments/signature';
import { serverConfig } from '@/lib/server-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/webhooks/paystack
 *
 * Verifies the HMAC signature, then independently re-verifies the transaction
 * with Paystack before granting premium. Returns 500 on transient provider
 * failures so Paystack retries; always idempotent via the payment record.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get('x-paystack-signature');

  if (!verifyPaystackSignature(raw, serverConfig.webhooks.paystackSecret, signature)) {
    return NextResponse.json({ ok: false, error: 'Invalid signature.' }, { status: 401 });
  }

  if (!isAdminConfigured()) {
    return NextResponse.json({ ok: true, applied: false, reason: 'Subscription backend is not configured.' });
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid payload.' }, { status: 400 });
  }

  const reference = event.data?.reference;
  if (!reference) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const result = await getPaymentProvider('paystack').verify(reference);
    const applied = await applyVerifiedPayment(result);
    return NextResponse.json({ ok: true, applied: applied.applied, status: applied.status });
  } catch {
    return NextResponse.json({ ok: false, error: 'Could not verify the transaction.' }, { status: 500 });
  }
}
