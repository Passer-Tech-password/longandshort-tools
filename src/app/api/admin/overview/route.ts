import { NextResponse } from 'next/server';
import { requireAdmin } from '@/services/admin';
import { serverIntegrationStatus } from '@/lib/server-config';
import { getPlans } from '@/services/subscription/plans';
import { getPaymentProviderStatuses } from '@/services/payments';
import { getProviderStatuses } from '@/services/market-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/overview — integration status, plan catalogue and providers. */
export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return NextResponse.json({ ok: false, configured: guard.configured, error: guard.error }, { status: guard.status });
  }

  const plans = await getPlans();
  return NextResponse.json({
    ok: true,
    data: {
      role: guard.role,
      integrations: serverIntegrationStatus,
      plans,
      paymentProviders: getPaymentProviderStatuses(),
      marketProviders: getProviderStatuses(),
    },
  });
}
