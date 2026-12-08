/**
 * Subscription expiry job.
 *
 * Marks any active subscription whose `expiresAt` has passed as `expired`, so
 * premium access degrades automatically without depending on a client request.
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore } from 'firebase-admin/firestore';

const MAX_PER_RUN = 500;

export const expireSubscriptions = onSchedule({ schedule: 'every 60 minutes', timeZone: 'UTC' }, async () => {
  const db = getFirestore();
  const now = Date.now();
  const snapshot = await db.collection('subscriptions').where('status', '==', 'active').limit(MAX_PER_RUN).get();

  const batch = db.batch();
  let expired = 0;

  for (const doc of snapshot.docs) {
    const data = doc.data() as { expiresAt?: unknown };
    if (typeof data.expiresAt === 'number' && data.expiresAt <= now) {
      batch.set(doc.ref, { status: 'expired', updatedAt: now }, { merge: true });
      expired += 1;
    }
  }

  if (expired > 0) await batch.commit();
  console.log(`expireSubscriptions: expired ${expired} of ${snapshot.size} active subscription(s).`);
});
