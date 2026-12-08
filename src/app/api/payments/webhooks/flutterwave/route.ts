import { NextResponse } from 'next/server';
import { isAdminConfigured } from '@/services/firebase/admin';
import { getPaymentProvider } from '@/services/payments';
import { applyVerifiedPayment } from '@/services/payments/apply';
import { verifyFlutterwaveSignature } from '@/services/payments/signature';
import { serverConfig } from '@/lib/server-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/webhooks/flutterwave
 *
 * Flutterwave authenticates webhooks with the configured secret hash sent in the
 * `verif-hash` header. The transaction is then re-verified with Flutterwave
 * before premium is granted.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const hash = request.headers.get('verif-hash');

  if (!verifyFlutterwaveSignature(serverConfig.webhooks.flutterwaveSecretHash, hash)) {
    return NextResponse.json({ ok: false, error: 'Invalid signature.' }, { status: 401 });
  }

  if (!isAdminConfigured()) {
    return NextResponse.json({ ok: true, applied: false, reason: 'Subscription backend is not configured.' });
  }

  let event: { event?: string; data?: { tx_ref?: string; status?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid payload.' }, { status: 400 });
  }

  const reference = event.data?.tx_ref;
  if (!reference) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const result = await getPaymentProvider('flutterwave').verify(reference);
    const applied = await applyVerifiedPayment(result);
    return NextResponse.json({ ok: true, applied: applied.applied, status: applied.status });
  } catch {
    return NextResponse.json({ ok: false, error: 'Could not verify the transaction.' }, { status: 500 });
  }
}
