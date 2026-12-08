import { serverConfig } from '@/lib/server-config';
import { PaystackProvider } from './paystack';
import { FlutterwaveProvider } from './flutterwave';
import type { PaymentProvider, PaymentProviderId } from './types';

/**
 * Payment provider registry (server-only).
 *
 * Providers are additive and optional; a provider without a secret key reports
 * itself unavailable and the initialize route responds with an honest 503
 * rather than a broken checkout.
 */

const providers: Record<PaymentProviderId, PaymentProvider> = {
  paystack: new PaystackProvider(serverConfig.paystack.secretKey, serverConfig.paystack.publicKey),
  flutterwave: new FlutterwaveProvider(
    serverConfig.flutterwave.secretKey,
    serverConfig.flutterwave.publicKey,
    serverConfig.flutterwave.secretHash
  ),
};

export function getPaymentProvider(id: PaymentProviderId): PaymentProvider {
  return providers[id];
}

export function getConfiguredProviderIds(): PaymentProviderId[] {
  return (Object.keys(providers) as PaymentProviderId[]).filter((id) => providers[id].isConfigured());
}

/** Resolve the provider to charge with, honouring an explicit preference. */
export function resolvePaymentProvider(preferred?: PaymentProviderId | null): PaymentProvider | null {
  if (preferred) return providers[preferred].isConfigured() ? providers[preferred] : null;
  const configured = getConfiguredProviderIds();
  return configured.length ? providers[configured[0]] : null;
}

export interface PaymentProviderStatus {
  id: PaymentProviderId;
  label: string;
  configured: boolean;
  reason: string;
}

export function getPaymentProviderStatuses(): PaymentProviderStatus[] {
  return (Object.keys(providers) as PaymentProviderId[]).map((id) => {
    const provider = providers[id];
    return {
      id,
      label: provider.label,
      configured: provider.isConfigured(),
      reason: provider.isConfigured() ? 'Ready to accept payments.' : provider.unavailableReason(),
    };
  });
}

/** Unique, opaque transaction reference stored before contacting the provider. */
export function createPaymentReference(prefix = 'lst'): string {
  const random =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

export * from './types';
