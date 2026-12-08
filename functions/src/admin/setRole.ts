/**
 * Callable function to change a user's role.
 *
 * This is an alternative to the Next.js `/api/admin/roles` route and enforces
 * the same rules: the caller must be an administrator, and only a Super Admin
 * may grant the Super Admin role. Every change is written to the audit log.
 */

import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import { ADMIN_BOOTSTRAP_UIDS } from '../config';
import { writeAudit } from '../audit/log';

const ROLES = ['user', 'support', 'admin', 'super_admin'] as const;
type Role = (typeof ROLES)[number];

const ADMIN_ROLES: Role[] = ['admin', 'super_admin'];

async function roleFor(uid: string): Promise<Role> {
  if (ADMIN_BOOTSTRAP_UIDS.includes(uid)) return 'super_admin';
  const snap = await getFirestore().collection('users').doc(uid).get();
  const role = snap.exists ? (snap.data()?.role as Role | undefined) : undefined;
  return role && ROLES.includes(role) ? role : 'user';
}

export const setUserRole = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in required.');

  const callerRole = await roleFor(request.auth.uid);
  if (!ADMIN_ROLES.includes(callerRole)) {
    throw new HttpsError('permission-denied', 'Administrator access required.');
  }

  const data = request.data as { uid?: unknown; role?: unknown } | undefined;
  const uid = typeof data?.uid === 'string' ? data.uid : '';
  const role = typeof data?.role === 'string' ? (data.role as Role) : null;
  if (!uid || !role || !ROLES.includes(role)) {
    throw new HttpsError('invalid-argument', 'Provide a valid user and role.');
  }
  if (role === 'super_admin' && callerRole !== 'super_admin') {
    throw new HttpsError('permission-denied', 'Only a Super Admin can grant that role.');
  }

  await getFirestore().collection('users').doc(uid).set({ role, updatedAt: Date.now() }, { merge: true });
  await writeAudit({ actorUid: request.auth.uid, action: 'role.set', target: uid, meta: { role } });

  return { ok: true };
});
