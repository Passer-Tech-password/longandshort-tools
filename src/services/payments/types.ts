/**
 * Payment provider contract.
 *
 * All providers are server-side only: the secret key never reaches the browser,
 * and every transaction is verified against the provider before premium is
 * activated. A frontend redirect callback alone NEVER unlocks premium.
 */

export type PaymentProviderId = 'paystack' | 'flutterwave';

export interface InitializePaymentInput {
  /** Unique reference we generate and store before contacting the provider. */
  reference: string;
  /** Amount in the provider's minor unit (e.g. kobo). */
  amountMinor: number;
  currency: string;
  email: string;
  callbackUrl: string;
  planId: string;
  userId: string;
  metadata?: Record<string, unknown>;
}

export interface InitializePaymentResult {
  provider: PaymentProviderId;
  reference: string;
  authorizationUrl: string;
  accessCode?: string;
}

export type VerifiedPaymentStatus = 'success' | 'failed' | 'pending' | 'abandoned';

export interface VerifyPaymentResult {
  provider: PaymentProviderId;
  reference: string;
  status: VerifiedPaymentStatus;
  amountMinor: number;
  currency: string;
  paidAt?: number;
  raw: unknown;
}

export interface PaymentProvider {
  readonly id: PaymentProviderId;
  readonly label: string;
  isConfigured(): boolean;
  unavailableReason(): string;
  initialize(input: InitializePaymentInput): Promise<InitializePaymentResult>;
  verify(reference: string): Promise<VerifyPaymentResult>;
}

export class PaymentNotConfiguredError extends Error {
  code = 'PAYMENT_NOT_CONFIGURED';
  constructor(message: string) {
    super(message);
    this.name = 'PaymentNotConfiguredError';
  }
}

export class PaymentError extends Error {
  code = 'PAYMENT_ERROR';
  constructor(message: string) {
    super(message);
    this.name = 'PaymentError';
  }
}
