import { NextResponse } from 'next/server';
import { isAdminConfigured, verifyIdToken } from '@/services/firebase/admin';
import { getSubscriptionStatus } from '@/services/subscription';
import { getPlans } from '@/services/subscription/plans';
import { getPaymentProviderStatuses } from '@/services/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/subscription/status
 *
 * Server-authoritative entitlement plus the plan catalogue and payment provider
 * availability, so the billing UI never has to guess whether premium is active
 * or whether checkout is even possible.
 */
export async function GET(request: Request) {
  let uid = 'anonymous';
  if (isAdminConfigured()) {
    const header = request.headers.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const decoded = token ? await verifyIdToken(token) : null;
    if (!decoded) {
      return NextResponse.json({ ok: false, error: 'Sign in to view your subscription.' }, { status: 401 });
    }
    uid = decoded.uid;
  }

  const [status, plans] = await Promise.all([getSubscriptionStatus(uid), getPlans()]);

  return NextResponse.json({
    ok: true,
    data: {
      ...status,
      plans,
      providers: getPaymentProviderStatuses(),
    },
  });
}
