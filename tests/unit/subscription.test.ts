import { describe, expect, it } from 'vitest';
import { deriveEntitlement, extendExpiry } from '@/services/subscription/entitlement';
import { amountMatches, shouldApplyPayment } from '@/services/payments/signature';
import { applyVerifiedPayment } from '@/services/payments/apply';
import { isAdminConfigured } from '@/services/firebase/admin';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_700_000_000_000;

/**
 * Subscription lifecycle & payment application.
 *
 * The server is the sole authority on premium access. These tests pin the
 * boundary behaviour of expiry and the idempotency guard that prevents a
 * duplicate webhook (or a repeated verify call) from extending access twice.
 */

describe('subscription expiry boundaries', () => {
  it('grants access while the expiry is strictly in the future', () => {
    expect(deriveEntitlement({ status: 'active', expiresAt: NOW + 1 }, NOW).isPremium).toBe(true);
  });

  it('treats an expiry that is exactly "now" as expired (no clock-race grace)', () => {
    const e = deriveEntitlement({ status: 'active', expiresAt: NOW }, NOW);
    expect(e.isPremium).toBe(false);
    expect(e.status).toBe('expired');
  });

  it('degrades on the very first millisecond past expiry', () => {
    expect(deriveEntitlement({ status: 'active', expiresAt: NOW - 1 }, NOW).isPremium).toBe(false);
  });

  it('never revives a subscription that was already marked expired', () => {
    expect(deriveEntitlement({ status: 'expired', expiresAt: NOW + 30 * DAY }, NOW).isPremium).toBe(false);
  });

  it('keeps the stored expiry when degrading so the UI can show the real date', () => {
    const e = deriveEntitlement({ status: 'active', expiresAt: NOW - 5 * DAY }, NOW);
    expect(e.expiresAt).toBe(NOW - 5 * DAY);
  });

  it('returns no access and no expiry for a missing subscription', () => {
    expect(deriveEntitlement(null, NOW)).toEqual({ status: 'none', isPremium: false, expiresAt: null });
  });
});

describe('renewal stacking', () => {
  it('never loses already-paid days when renewing before expiry', () => {
    const alreadyPaid = NOW + 7 * DAY;
    expect(extendExpiry(alreadyPaid, NOW, 30)).toBe(alreadyPaid + 30 * DAY);
  });

  it('restarts from now when the subscription has lapsed', () => {
    expect(extendExpiry(NOW - 3 * DAY, NOW, 30)).toBe(NOW + 30 * DAY);
  });

  it('restarts from now for a first-time subscriber (no previous expiry)', () => {
    expect(extendExpiry(null, NOW, 30)).toBe(NOW + 30 * DAY);
    expect(extendExpiry(undefined, NOW, 30)).toBe(NOW + 30 * DAY);
  });

  it('is a no-op for a zero-duration plan', () => {
    expect(extendExpiry(NOW + 10 * DAY, NOW, 0)).toBe(NOW + 10 * DAY);
  });
});

describe('payment verification guards', () => {
  it('requires an exact, positive integer amount in minor units', () => {
    expect(amountMatches(500_000, 500_000)).toBe(true);
    expect(amountMatches(500_000, 500_001)).toBe(false);
    expect(amountMatches(500_000, 0)).toBe(false);
    expect(amountMatches(0, 0)).toBe(false);
    expect(amountMatches(-100, -100)).toBe(false);
    expect(amountMatches(2500.5, 2500.5)).toBe(false);
  });

  it('treats only an already-successful payment as applied (duplicate webhook protection)', () => {
    expect(shouldApplyPayment('success')).toBe(false);
    expect(shouldApplyPayment(null)).toBe(true);
    expect(shouldApplyPayment(undefined)).toBe(true);
    expect(shouldApplyPayment('initialized')).toBe(true);
    expect(shouldApplyPayment('pending')).toBe(true);
    expect(shouldApplyPayment('failed')).toBe(true);
    expect(shouldApplyPayment('abandoned')).toBe(true);
  });
});

describe('payment application · server-authoritative activation', () => {
  // If a real Firebase project is configured, this deployment is not the
  // credential-free demo path and this specific assertion is not applicable.
  const backendConfigured = isAdminConfigured();

  it.skipIf(backendConfigured)(
    'refuses to activate premium when the reference has no server-side payment record',
    async () => {
      const result = await applyVerifiedPayment({
        provider: 'paystack',
        reference: 'lst_reference_never_created',
        status: 'success',
        amountMinor: 500_000,
        currency: 'NGN',
        paidAt: NOW,
        raw: { fabricated: true },
      });

      // A frontend callback carrying a "success" payload must never unlock access.
      expect(result.applied).toBe(false);
      expect(result.reason).toMatch(/no matching payment record/i);
    }
  );
});
