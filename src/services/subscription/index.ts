import type { Subscription } from '@/types/subscription';
import { deriveEntitlement, type Entitlement } from './entitlement';
import { getSubscription, subscriptionBackendConfigured } from './store';

/**
 * Subscription service facade. Combines the stored record with a fresh,
 * server-authoritative entitlement computation.
 */

export * from './entitlement';
export * from './plans';
export * from './store';

export interface SubscriptionStatusResult {
  /** Whether a subscription backend (Firestore admin) is configured. */
  configured: boolean;
  subscription: Subscription | null;
  entitlement: Entitlement;
}

export async function getSubscriptionStatus(userId: string): Promise<SubscriptionStatusResult> {
  const subscription = await getSubscription(userId);
  return {
    configured: subscriptionBackendConfigured(),
    subscription,
    entitlement: deriveEntitlement(subscription, Date.now()),
  };
}
