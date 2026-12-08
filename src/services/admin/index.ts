import type { UserRole } from '@/types/user';
import { getAdminAuth, getAdminFirestore, isAdminConfigured, verifyIdToken } from '@/services/firebase/admin';
import { serverConfig } from '@/lib/server-config';

/**
 * Server-side administration and role resolution.
 *
 * Roles live in `users/{uid}.role` and are enforced here on the server; the
 * configured bootstrap UIDs are always treated as Super Admin so the first
 * administrator can be established without a chicken-and-egg problem.
 */

const ADMIN_ROLES: UserRole[] = ['admin', 'super_admin'];

export function isAdminBackendConfigured(): boolean {
  return isAdminConfigured();
}

export function isBootstrapUid(uid: string): boolean {
  return serverConfig.admin.bootstrapUids.includes(uid);
}

export async function getRoleForUid(uid: string): Promise<UserRole> {
  if (isBootstrapUid(uid)) return 'super_admin';
  const db = await getAdminFirestore();
  if (!db) return 'user';
  try {
    const snap = await db.collection('users').doc(uid).get();
    const role = snap.exists ? (snap.data()?.role as UserRole | undefined) : undefined;
    return role ?? 'user';
  } catch (error) {
    console.error('[admin] Failed to read role for uid; defaulting to "user".', { uid, error });
    return 'user';
  }
}

export async function isAdminUid(uid: string): Promise<boolean> {
  return ADMIN_ROLES.includes(await getRoleForUid(uid));
}

export async function setUserRole(uid: string, role: UserRole): Promise<boolean> {
  const db = await getAdminFirestore();
  if (!db) return false;
  await db.collection('users').doc(uid).set({ role, updatedAt: Date.now() }, { merge: true });
  return true;
}

export interface AdminUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  disabled: boolean;
  role: UserRole;
}

export async function listUsers(limit = 100): Promise<AdminUserSummary[]> {
  const auth = await getAdminAuth();
  if (!auth) return [];
  const result = await auth.listUsers(limit);
  return Promise.all(
    result.users.map(async (u) => ({
      uid: u.uid,
      email: u.email ?? null,
      displayName: u.displayName ?? null,
      disabled: u.disabled,
      role: await getRoleForUid(u.uid),
    }))
  );
}

export type AdminGuard =
  | { ok: true; uid: string; role: UserRole }
  | { ok: false; status: number; error: string; configured: boolean };

/** Resolve and authorise an administrator from the request's Bearer token. */
export async function requireAdmin(request: Request): Promise<AdminGuard> {
  if (!isAdminConfigured()) {
    return { ok: false, status: 503, error: 'Administration is not configured on this deployment.', configured: false };
  }
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const decoded = token ? await verifyIdToken(token) : null;
  if (!decoded) return { ok: false, status: 401, error: 'Sign in required.', configured: true };

  const role = await getRoleForUid(decoded.uid);
  if (!ADMIN_ROLES.includes(role)) {
    return { ok: false, status: 403, error: 'Administrator access required.', configured: true };
  }
  return { ok: true, uid: decoded.uid, role };
}
