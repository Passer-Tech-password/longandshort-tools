import type { SubscriptionPlan, SubscriptionStatus } from '@/types/subscription';

/**
 * Pure entitlement logic.
 *
 * The server is the only authority on whether a user is premium: these helpers
 * are deterministic and unit-tested, and are reused by the status route, the
 * verify route and the Cloud Function that mirrors webhooks.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** The minimal subscription record needed to derive access. */
export interface EntitlementSource {
  status: SubscriptionStatus;
  expiresAt: number | null;
}

export interface Entitlement {
  status: SubscriptionStatus;
  isPremium: boolean;
  expiresAt: number | null;
}

/**
 * Resolve the effective status and premium flag from a stored subscription.
 * An `active` subscription whose expiry has passed degrades to `expired` rather
 * than silently granting access on stale data.
 */
export function deriveEntitlement(sub: EntitlementSource | null, now = Date.now()): Entitlement {
  if (!sub) return { status: 'none', isPremium: false, expiresAt: null };

  if (sub.status === 'suspended') {
    return { status: 'suspended', isPremium: false, expiresAt: sub.expiresAt };
  }

  const expiresAt = sub.expiresAt;
  if (sub.status === 'active' && expiresAt !== null && expiresAt > now) {
    return { status: 'active', isPremium: true, expiresAt };
  }

  return { status: sub.status === 'none' ? 'none' : 'expired', isPremium: false, expiresAt };
}

/**
 * Extend access from the later of "now" and the current expiry, so a renewal
 * never removes days the user has already paid for.
 */
export function extendExpiry(currentExpiresAt: number | null | undefined, now: number, durationDays: number): number {
  const base = currentExpiresAt && currentExpiresAt > now ? currentExpiresAt : now;
  return base + durationDays * DAY_MS;
}

/** A plan can be purchased only when it exists, is active and costs something. */
export function isPlanPurchasable(plan: SubscriptionPlan | null | undefined): plan is SubscriptionPlan {
  return Boolean(plan && plan.active && plan.amountMinor > 0 && plan.durationDays > 0);
}
