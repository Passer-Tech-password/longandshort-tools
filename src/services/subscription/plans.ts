import type { SubscriptionPlan } from '@/types/subscription';
import { DEFAULT_PLANS } from '@/constants/plans';
import { getAdminFirestore, isAdminConfigured } from '@/services/firebase/admin';

/**
 * Plan catalogue resolution.
 *
 * Defaults ship with the app; an administrator can override prices, features or
 * availability from the `subscription_plans` Firestore collection. Overrides are
 * merged field-by-field so a partial document does not wipe required defaults.
 */

const PLANS_COLLECTION = 'subscription_plans';

function mergePlans(overrides: SubscriptionPlan[]): SubscriptionPlan[] {
  if (!overrides.length) return DEFAULT_PLANS;
  const byId = new Map(overrides.map((p) => [p.id, p]));
  const merged = DEFAULT_PLANS.map((base) => {
    const o = byId.get(base.id);
    return o ? { ...base, ...o } : base;
  });
  for (const o of overrides) {
    if (!DEFAULT_PLANS.some((p) => p.id === o.id)) merged.push(o);
  }
  return merged;
}

export async function getPlans(): Promise<SubscriptionPlan[]> {
  let plans = DEFAULT_PLANS;
  if (isAdminConfigured()) {
    const db = await getAdminFirestore();
    if (db) {
      try {
        const snap = await db.collection(PLANS_COLLECTION).get();
        plans = mergePlans(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SubscriptionPlan, 'id'>) })));
      } catch {
        plans = DEFAULT_PLANS;
      }
    }
  }
  return plans.slice().sort((a, b) => a.order - b.order);
}

export async function getPlanById(planId: string): Promise<SubscriptionPlan | null> {
  const plans = await getPlans();
  return plans.find((p) => p.id === planId) ?? null;
}

/** Persist an administrator's plan override (prices, features, availability). */
export async function savePlan(plan: SubscriptionPlan): Promise<boolean> {
  const db = await getAdminFirestore();
  if (!db) return false;
  await db.collection(PLANS_COLLECTION).doc(plan.id).set({ ...plan, updatedAt: Date.now() }, { merge: true });
  return true;
}
