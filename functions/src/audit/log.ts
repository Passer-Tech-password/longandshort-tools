/**
 * Audit logging helper. Sensitive administrative actions are recorded so that
 * privilege changes can be reviewed later. Writes come from the Admin SDK, so
 * clients cannot forge entries (see firestore.rules → audit_logs).
 */

import { getFirestore } from 'firebase-admin/firestore';

export interface AuditEntry {
  actorUid: string;
  action: string;
  target?: string;
  meta?: Record<string, unknown>;
}

export async function writeAudit(entry: AuditEntry): Promise<void> {
  try {
    await getFirestore().collection('audit_logs').add({ ...entry, createdAt: Date.now() });
  } catch (error) {
    // Auditing must never break the primary operation; surface it in logs only.
    console.error('writeAudit failed', error);
  }
}
