/**
 * Cloud Functions entrypoint for LONG & SHORT TOOL.
 *
 * These functions cover background and privileged work that must not run in the
 * browser or on the request path:
 *   • evaluatePriceAlerts       — scheduled live-price alert evaluation
 *   • sendNotificationPush      — delivers push notifications on document create
 *   • expireSubscriptions       — scheduled premium access expiry
 *   • reconcilePendingPayments  — re-verifies payments when webhooks are missed
 *   • setUserRole               — callable, admin-guarded role changes
 *
 * Payment webhooks and AI/market-data requests are handled by the Next.js route
 * handlers on Vercel (they need the request/response lifecycle and streaming).
 */

import './config';

export { evaluatePriceAlerts } from './alerts/evaluate';
export { sendNotificationPush } from './notifications/dispatch';
export { expireSubscriptions } from './subscriptions/expire';
export { reconcilePendingPayments } from './payments/reconcile';
export { setUserRole } from './admin/setRole';
