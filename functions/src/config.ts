/**
 * Shared configuration for the Cloud Functions runtime.
 *
 * Cloud Functions read their own environment (set with
 * `firebase functions:secrets:set` or functions/.env). They must NOT depend on
 * the Next.js build-time environment.
 */

import { setGlobalOptions } from 'firebase-functions/v2';

/** Single region keeps scheduled jobs and triggers co-located with Firestore. */
export const REGION = 'us-central1';

/**
 * Applied at module load — this side effect must run before any function is
 * declared, so it lives in the config module that every function imports.
 */
setGlobalOptions({ region: REGION, maxInstances: 10 });

function env(name: string, fallback = ''): string {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

function csv(name: string): string[] {
  return env(name)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Price alerts are evaluated on this cadence. */
export const ALERT_EVALUATION_MINUTES = Number(env('ALERT_EVALUATION_MINUTES', '5'));

/** UIDs treated as Super Admin for bootstrap purposes. */
export const ADMIN_BOOTSTRAP_UIDS = csv('ADMIN_BOOTSTRAP_UIDS');

/** Market data providers. Binance is keyless; the others require a key. */
export const BINANCE_SPOT_URL = env('BINANCE_BASE_URL', 'https://api.binance.com');
export const BINANCE_FUTURES_URL = env('BINANCE_FUTURES_URL', 'https://fapi.binance.com');
export const TWELVEDATA_API_KEY = env('TWELVEDATA_API_KEY');
export const TWELVEDATA_URL = env('TWELVEDATA_URL', 'https://api.twelvedata.com');
export const FINNHUB_API_KEY = env('FINNHUB_API_KEY');
export const FINNHUB_URL = env('FINNHUB_URL', 'https://finnhub.io/api/v1');

/** Payment providers (server-side verification during reconciliation). */
export const PAYSTACK_SECRET_KEY = env('PAYSTACK_SECRET_KEY');
export const PAYSTACK_URL = env('PAYSTACK_URL', 'https://api.paystack.co');
export const FLUTTERWAVE_SECRET_KEY = env('FLUTTERWAVE_SECRET_KEY');
export const FLUTTERWAVE_URL = env('FLUTTERWAVE_URL', 'https://api.flutterwave.com/v3');
