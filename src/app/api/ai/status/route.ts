import { NextResponse } from 'next/server';
import { getAiStatus } from '@/services/ai';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/ai/status — whether an AI provider is configured on this deployment. */
export async function GET() {
  return NextResponse.json({ ok: true, data: getAiStatus() });
}
