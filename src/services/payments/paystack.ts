import {
  PaymentError,
  PaymentNotConfiguredError,
  type InitializePaymentInput,
  type InitializePaymentResult,
  type PaymentProvider,
  type VerifiedPaymentStatus,
  type VerifyPaymentResult,
} from './types';

const BASE_URL = 'https://api.paystack.co';
const TIMEOUT_MS = 20_000;

async function call(
  path: string,
  secret: string,
  init: { method: string; body?: string }
): Promise<{ ok: boolean; status: number; json: { status?: boolean; data?: unknown; message?: string } | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: init.method,
      headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
      body: init.body,
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => null)) as { status?: boolean; data?: unknown } | null;
    return { ok: res.ok, status: res.status, json };
  } catch {
    throw new PaymentError('Could not reach Paystack. Please try again.');
  } finally {
    clearTimeout(timer);
  }
}

function mapStatus(raw: unknown): VerifiedPaymentStatus {
  switch (raw) {
    case 'success':
      return 'success';
    case 'failed':
      return 'failed';
    case 'abandoned':
      return 'abandoned';
    default:
      return 'pending';
  }
}

export class PaystackProvider implements PaymentProvider {
  readonly id = 'paystack' as const;
  readonly label = 'Paystack';
  private readonly secretKey: string;
  readonly publicKey: string;

  constructor(secretKey: string, publicKey: string) {
    this.secretKey = secretKey;
    this.publicKey = publicKey;
  }

  isConfigured(): boolean {
    return Boolean(this.secretKey);
  }

  unavailableReason(): string {
    return 'Paystack is not configured. Set PAYSTACK_SECRET_KEY (and NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY) to accept payments.';
  }

  async initialize(input: InitializePaymentInput): Promise<InitializePaymentResult> {
    if (!this.isConfigured()) throw new PaymentNotConfiguredError(this.unavailableReason());

    const { ok, json } = await call('/transaction/initialize', this.secretKey, {
      method: 'POST',
      body: JSON.stringify({
        email: input.email,
        amount: input.amountMinor,
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: { ...input.metadata, planId: input.planId, userId: input.userId },
      }),
    });

    const data = json?.data as { authorization_url?: string; access_code?: string; reference?: string } | undefined;
    if (!ok || !json?.status || !data?.authorization_url) {
      throw new PaymentError(json?.message ?? 'Could not start the Paystack transaction.');
    }

    return {
      provider: this.id,
      reference: data.reference ?? input.reference,
      authorizationUrl: data.authorization_url,
      accessCode: data.access_code,
    };
  }

  async verify(reference: string): Promise<VerifyPaymentResult> {
    if (!this.isConfigured()) throw new PaymentNotConfiguredError(this.unavailableReason());

    const { ok, json } = await call(`/transaction/verify/${encodeURIComponent(reference)}`, this.secretKey, {
      method: 'GET',
    });

    const data = json?.data as
      | { status?: string; amount?: number; currency?: string; reference?: string; paid_at?: string }
      | undefined;
    if (!ok || !json?.status || !data) {
      throw new PaymentError(json?.message ?? 'Could not verify the Paystack transaction.');
    }

    return {
      provider: this.id,
      reference: data.reference ?? reference,
      status: mapStatus(data.status),
      amountMinor: Number(data.amount ?? 0),
      currency: String(data.currency ?? ''),
      paidAt: data.paid_at ? Date.parse(data.paid_at) : undefined,
      raw: data,
    };
  }
}
