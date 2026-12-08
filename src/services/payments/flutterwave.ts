import {
  PaymentError,
  PaymentNotConfiguredError,
  type InitializePaymentInput,
  type InitializePaymentResult,
  type PaymentProvider,
  type VerifiedPaymentStatus,
  type VerifyPaymentResult,
} from './types';

const BASE_URL = 'https://api.flutterwave.com/v3';
const TIMEOUT_MS = 20_000;

async function call(
  path: string,
  secret: string,
  init: { method: string; body?: string }
): Promise<{ ok: boolean; json: { status?: string; data?: unknown; message?: string } | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: init.method,
      headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
      body: init.body,
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => null)) as { status?: string; data?: unknown } | null;
    return { ok: res.ok, json };
  } catch {
    throw new PaymentError('Could not reach Flutterwave. Please try again.');
  } finally {
    clearTimeout(timer);
  }
}

function mapStatus(raw: unknown): VerifiedPaymentStatus {
  switch (raw) {
    case 'successful':
      return 'success';
    case 'failed':
      return 'failed';
    case 'cancelled':
      return 'abandoned';
    default:
      return 'pending';
  }
}

/** Flutterwave takes amounts in MAJOR units, so convert from minor (kobo/cents). */
export class FlutterwaveProvider implements PaymentProvider {
  readonly id = 'flutterwave' as const;
  readonly label = 'Flutterwave';
  private readonly secretKey: string;
  readonly publicKey: string;
  readonly secretHash: string;

  constructor(secretKey: string, publicKey: string, secretHash: string) {
    this.secretKey = secretKey;
    this.publicKey = publicKey;
    this.secretHash = secretHash;
  }

  isConfigured(): boolean {
    return Boolean(this.secretKey);
  }

  unavailableReason(): string {
    return 'Flutterwave is not configured. Set FLUTTERWAVE_SECRET_KEY (and FLUTTERWAVE_PUBLIC_KEY) to accept payments.';
  }

  async initialize(input: InitializePaymentInput): Promise<InitializePaymentResult> {
    if (!this.isConfigured()) throw new PaymentNotConfiguredError(this.unavailableReason());

    const { ok, json } = await call('/payments', this.secretKey, {
      method: 'POST',
      body: JSON.stringify({
        tx_ref: input.reference,
        amount: input.amountMinor / 100,
        currency: input.currency,
        redirect_url: input.callbackUrl,
        customer: { email: input.email },
        meta: { ...input.metadata, planId: input.planId, userId: input.userId },
      }),
    });

    const data = json?.data as { link?: string } | undefined;
    if (!ok || json?.status !== 'success' || !data?.link) {
      throw new PaymentError(json?.message ?? 'Could not start the Flutterwave transaction.');
    }

    return { provider: this.id, reference: input.reference, authorizationUrl: data.link };
  }

  async verify(reference: string): Promise<VerifyPaymentResult> {
    if (!this.isConfigured()) throw new PaymentNotConfiguredError(this.unavailableReason());

    const { ok, json } = await call(
      `/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
      this.secretKey,
      { method: 'GET' }
    );

    const data = json?.data as
      | { status?: string; amount?: number; currency?: string; tx_ref?: string; created_at?: string; id?: number }
      | undefined;
    if (!ok || json?.status !== 'success' || !data) {
      throw new PaymentError(json?.message ?? 'Could not verify the Flutterwave transaction.');
    }

    return {
      provider: this.id,
      reference: data.tx_ref ?? reference,
      status: mapStatus(data.status),
      amountMinor: Math.round(Number(data.amount ?? 0) * 100),
      currency: String(data.currency ?? ''),
      paidAt: data.created_at ? Date.parse(data.created_at) : undefined,
      raw: data,
    };
  }
}
