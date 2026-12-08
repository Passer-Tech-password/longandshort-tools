import { NextResponse } from 'next/server';
import { getRoleForUid, isAdminBackendConfigured, isAdminUid } from '@/services/admin';
import { verifyIdToken } from '@/services/firebase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/me — whether the signed-in user may access the admin area. */
export async function GET(request: Request) {
  if (!isAdminBackendConfigured()) {
    return NextResponse.json({ ok: true, data: { configured: false, isAdmin: false, role: 'user' } });
  }

  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const decoded = token ? await verifyIdToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ ok: false, error: 'Sign in required.' }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    data: { configured: true, isAdmin: await isAdminUid(decoded.uid), role: await getRoleForUid(decoded.uid) },
  });
}
