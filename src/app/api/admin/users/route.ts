import { NextResponse } from 'next/server';
import { listUsers, requireAdmin } from '@/services/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/users — user list with resolved roles (administrators only). */
export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return NextResponse.json({ ok: false, configured: guard.configured, error: guard.error }, { status: guard.status });
  }

  try {
    return NextResponse.json({ ok: true, data: { users: await listUsers() } });
  } catch {
    return NextResponse.json({ ok: false, error: 'Could not load users.' }, { status: 500 });
  }
}
