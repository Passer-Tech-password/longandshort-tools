import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin, setUserRole } from '@/services/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  uid: z.string().trim().min(1).max(128),
  role: z.enum(['user', 'support', 'admin', 'super_admin']),
});

/** POST /api/admin/roles — assign a role to a user (administrators only). */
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
    return NextResponse.json({ ok: false, error: 'Provide a valid user and role.' }, { status: 400 });
  }

  // Only a Super Admin may grant the Super Admin role.
  if (parsed.data.role === 'super_admin' && guard.role !== 'super_admin') {
    return NextResponse.json({ ok: false, error: 'Only a Super Admin can grant that role.' }, { status: 403 });
  }

  const saved = await setUserRole(parsed.data.uid, parsed.data.role);
  if (!saved) {
    return NextResponse.json({ ok: false, error: 'Could not update the role.' }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
