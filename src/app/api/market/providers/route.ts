import { NextResponse } from 'next/server';
import { getProviderStatuses } from '@/services/market-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/market/providers — which market data integrations are live. */
export async function GET() {
  return NextResponse.json({ ok: true, data: getProviderStatuses() });
}
