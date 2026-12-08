export type SubscriptionPeriod = 'monthly' | 'quarterly' | 'annual';

export type SubscriptionStatus =
  | 'none'
  | 'active'
  | 'expired'
  | 'suspended'
  | 'pending';

export interface SubscriptionPlan {
  id: string;
  period: SubscriptionPeriod;
  name: string;
  /** Minor units of `currency` (e.g. kobo). Kept integer to avoid float drift. */
  amountMinor: number;
  currency: string;
  /** Duration in days. */
  durationDays: number;
  features: string[];
  /** Whether this plan is purchasable right now (admin controlled). */
  active: boolean;
  /** Display order. */
  order: number;
}

export interface Subscription {
  id: string;
  userId: string;
  planId: string;
  period: SubscriptionPeriod;
  status: SubscriptionStatus;
  startedAt: number | null;
  expiresAt: number | null;
  /** Server-authoritative entitlement check result. */
  isPremium: boolean;
  autoRenew: boolean;
  suspendedReason?: string;
}

export type PaymentStatus =
  | 'initialized'
  | 'pending'
  | 'success'
  | 'failed'
  | 'abandoned'
  | 'refunded'
  | 'reversed';

export interface Payment {
  id: string;
  reference: string;
  userId: string;
  planId: string;
  provider: 'paystack' | 'flutterwave';
  amountMinor: number;
  currency: string;
  status: PaymentStatus;
  /** Whether the backend independently verified this transaction. */
  verified: boolean;
  verifiedAt: number | null;
  createdAt: number;
  refundStatus?: 'none' | 'requested' | 'approved' | 'declined';
}
