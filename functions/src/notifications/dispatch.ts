/**
 * Push notification dispatcher.
 *
 * Fires whenever a notification document is created under a user. It respects
 * the user's per-category notification preferences and their stored FCM tokens,
 * then prunes tokens that the messaging service reports as no longer valid.
 */

import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

/** Maps a notification category to its matching user preference key. */
const PREFERENCE_BY_CATEGORY: Record<string, string> = {
  price: 'priceAlerts',
  ai: 'aiAnalysis',
  subscription: 'subscription',
  payment: 'payment',
  security: 'security',
  announcement: 'announcements',
};

export const sendNotificationPush = onDocumentCreated(
  'users/{userId}/notifications/{notificationId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const userId = event.params.userId;
    const notification = snap.data() as {
      category?: string;
      title?: string;
      body?: string;
      link?: string;
    };

    const db = getFirestore();
    const userSnap = await db.collection('users').doc(userId).get();
    const user = (userSnap.data() ?? {}) as {
      fcmTokens?: unknown;
      settings?: { notifications?: Record<string, boolean> };
    };

    // Respect preferences — a user may disable a category entirely.
    const preferenceKey = notification.category ? PREFERENCE_BY_CATEGORY[notification.category] : undefined;
    const preferences = user.settings?.notifications;
    if (preferenceKey && preferences && preferences[preferenceKey] === false) return;

    const tokens = Array.isArray(user.fcmTokens) ? user.fcmTokens.filter((t): t is string => typeof t === 'string') : [];
    if (tokens.length === 0) return;

    const response = await getMessaging().sendEachForMulticast({
      tokens,
      notification: { title: notification.title ?? 'LONG & SHORT TOOL', body: notification.body ?? '' },
      data: { link: notification.link ?? '' },
    });

    const invalid = response.responses
      .map((result, index) => (result.success ? null : tokens[index]))
      .filter((token): token is string => Boolean(token));

    if (invalid.length > 0) {
      const remaining = tokens.filter((token) => !invalid.includes(token));
      await db.collection('users').doc(userId).set({ fcmTokens: remaining }, { merge: true });
      console.log(`sendNotificationPush: pruned ${invalid.length} stale token(s) for ${userId}.`);
    }
  }
);
