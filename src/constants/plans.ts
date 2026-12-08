import type { SubscriptionPlan } from '@/types/subscription';

/**
 * Default subscription plans. Prices are stored in MINOR units (kobo for NGN)
 * as integers to avoid floating point drift, and are fully configurable from the
 * admin dashboard (Firestore `subscription_plans` overrides these defaults).
 *
 * These are placeholder prices — set your real pricing before going live.
 */
export const DEFAULT_PLANS: SubscriptionPlan[] = [
  {
    id: 'premium-monthly',
    period: 'monthly',
    name: 'Monthly Premium',
    amountMinor: 500_000, // ₦5,000.00
    currency: 'NGN',
    durationDays: 30,
    order: 1,
    active: true,
    features: [
      'Unlimited LONG & SHORT calculators',
      'Position sizing & risk/reward tools',
      'Live market data & charts',
      'AI market analysis (daily limit)',
      'Trading journal & analytics',
      'Price alerts & notifications',
    ],
  },
  {
    id: 'premium-quarterly',
    period: 'quarterly',
    name: 'Quarterly Premium',
    amountMinor: 1_350_000, // ₦13,500.00
    currency: 'NGN',
    durationDays: 90,
    order: 2,
    active: true,
    features: [
      'Everything in Monthly Premium',
      'Save 10% versus monthly',
      'Higher AI analysis limits',
      'Priority support',
    ],
  },
  {
    id: 'premium-annual',
    period: 'annual',
    name: 'Annual Premium',
    amountMinor: 4_800_000, // ₦48,000.00
    currency: 'NGN',
    durationDays: 365,
    order: 3,
    active: true,
    features: [
      'Everything in Quarterly Premium',
      'Save 20% versus monthly',
      'Highest AI analysis limits',
      'Early access to new tools',
    ],
  },
];

export function formatPlanPrice(plan: SubscriptionPlan): string {
  const value = plan.amountMinor / 100;
  try {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: plan.currency, maximumFractionDigits: 0 }).format(value);
  } catch {
    return `${plan.currency} ${value.toLocaleString('en-US')}`;
  }
}

export function periodLabel(period: SubscriptionPlan['period']): string {
  return { monthly: 'per month', quarterly: 'per quarter', annual: 'per year' }[period];
}
