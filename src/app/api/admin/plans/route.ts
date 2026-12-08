import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/services/admin';
import { getPlans, savePlan } from '@/services/subscription/plans';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().trim().min(3).max(6),
  durationDays: z.number().int().positive(),
  active: z.boolean(),
  order: z.number().int(),
  features: z.array(z.string().trim().min(1).max(120)).max(30),
  period: z.enum(['monthly', 'quarterly', 'annual']),
});

/** GET /api/admin/plans — the effective plan catalogue. */
export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return NextResponse.json({ ok: false, configured: guard.configured, error: guard.error }, { status: guard.status });
  }
  return NextResponse.json({ ok: true, data: { plans: await getPlans() } });
}

/** POST /api/admin/plans — create or update a plan override. */
export async function POST(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return NextResponse.json({ ok: false, configured: guard.configured, error: guard.error }, { status: guard.status });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid plan details.' }, { status: 400 });
  }

  const saved = await savePlan(parsed.data);
  if (!saved) {
    return NextResponse.json({ ok: false, error: 'Could not save the plan.' }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
