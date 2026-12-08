import { describe, expect, it } from 'vitest';
import { deriveEntitlement, extendExpiry, isPlanPurchasable } from '@/services/subscription/entitlement';
import {
  amountMatches,
  paystackSignature,
  shouldApplyPayment,
  verifyFlutterwaveSignature,
  verifyPaystackSignature,
} from '@/services/payments/signature';
import type { SubscriptionPlan } from '@/types/subscription';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_700_000_000_000;

describe('subscription entitlement', () => {
  it('reports no access when there is no subscription', () => {
    expect(deriveEntitlement(null, NOW)).toEqual({ status: 'none', isPremium: false, expiresAt: null });
  });

  it('grants premium while an active subscription is in the future', () => {
    const e = deriveEntitlement({ status: 'active', expiresAt: NOW + 5 * DAY }, NOW);
    expect(e.isPremium).toBe(true);
    expect(e.status).toBe('active');
  });

  it('degrades an active subscription whose expiry has passed to expired', () => {
    const e = deriveEntitlement({ status: 'active', expiresAt: NOW - 1 }, NOW);
    expect(e.isPremium).toBe(false);
    expect(e.status).toBe('expired');
  });

  it('never grants premium for a suspended or pending subscription', () => {
    expect(deriveEntitlement({ status: 'suspended', expiresAt: NOW + DAY }, NOW).isPremium).toBe(false);
    expect(deriveEntitlement({ status: 'pending', expiresAt: NOW + DAY }, NOW).isPremium).toBe(false);
  });

  it('extends from the current expiry when renewing early, never losing paid days', () => {
    const futureExpiry = NOW + 10 * DAY;
    expect(extendExpiry(futureExpiry, NOW, 30)).toBe(futureExpiry + 30 * DAY);
  });

  it('extends from now when the subscription has lapsed', () => {
    expect(extendExpiry(NOW - 10 * DAY, NOW, 30)).toBe(NOW + 30 * DAY);
    expect(extendExpiry(null, NOW, 30)).toBe(NOW + 30 * DAY);
  });

  it('only treats a priced, active plan as purchasable', () => {
    const base: SubscriptionPlan = {
      id: 'p',
      period: 'monthly',
      name: 'Plan',
      amountMinor: 1000,
      currency: 'NGN',
      durationDays: 30,
      features: [],
      active: true,
      order: 1,
    };
    expect(isPlanPurchasable(base)).toBe(true);
    expect(isPlanPurchasable({ ...base, active: false })).toBe(false);
    expect(isPlanPurchasable({ ...base, amountMinor: 0 })).toBe(false);
    expect(isPlanPurchasable(null)).toBe(false);
  });
});

describe('payment signature & amount helpers', () => {
  it('verifies a correct Paystack HMAC and rejects a tampered body', () => {
    const secret = 'sk_test_secret';
    const body = JSON.stringify({ event: 'charge.success', data: { reference: 'lst_1' } });
    const signature = paystackSignature(body, secret);
    expect(verifyPaystackSignature(body, secret, signature)).toBe(true);
    expect(verifyPaystackSignature(`${body} `, secret, signature)).toBe(false);
    expect(verifyPaystackSignature(body, secret, 'deadbeef')).toBe(false);
    expect(verifyPaystackSignature(body, secret, null)).toBe(false);
  });

  it('verifies the Flutterwave secret hash header', () => {
    expect(verifyFlutterwaveSignature('hash123', 'hash123')).toBe(true);
    expect(verifyFlutterwaveSignature('hash123', 'other')).toBe(false);
    expect(verifyFlutterwaveSignature('hash123', null)).toBe(false);
  });

  it('requires an exact integer amount match', () => {
    expect(amountMatches(500_000, 500_000)).toBe(true);
    expect(amountMatches(500_000, 499_999)).toBe(false);
    expect(amountMatches(0, 0)).toBe(false);
    expect(amountMatches(1.5, 1.5)).toBe(false);
  });

  it('does not re-apply an already successful payment (idempotency)', () => {
    expect(shouldApplyPayment(null)).toBe(true);
    expect(shouldApplyPayment('pending')).toBe(true);
    expect(shouldApplyPayment('success')).toBe(false);
  });
});
