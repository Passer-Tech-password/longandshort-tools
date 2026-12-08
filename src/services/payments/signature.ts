import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Pure webhook-signature and amount helpers.
 *
 * Kept free of network/Firebase dependencies so they can be unit tested and
 * reused by both the verify route and the webhook handlers.
 */

/** HMAC-SHA512 hex digest Paystack uses for the `x-paystack-signature` header. */
export function paystackSignature(rawBody: string, secret: string): string {
  return createHmac('sha512', secret).update(rawBody).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

/** Verify a Paystack webhook signature in constant time. */
export function verifyPaystackSignature(rawBody: string, secret: string, signature: string | null): boolean {
  if (!secret || !signature) return false;
  return safeEqual(paystackSignature(rawBody, secret), signature);
}

/** Flutterwave sends its configured secret hash in the `verif-hash` header. */
export function verifyFlutterwaveSignature(secretHash: string, headerValue: string | null): boolean {
  if (!secretHash || !headerValue) return false;
  return safeEqual(secretHash, headerValue);
}

/** Whether a verified amount matches what we asked to be charged. */
export function amountMatches(expectedMinor: number, actualMinor: number): boolean {
  return Number.isInteger(expectedMinor) && expectedMinor > 0 && expectedMinor === actualMinor;
}

/**
 * Idempotency guard: a payment that is already recorded as successful must not
 * be re-applied when a duplicate webhook arrives.
 */
export function shouldApplyPayment(existingStatus: string | null | undefined): boolean {
  return existingStatus !== 'success';
}
