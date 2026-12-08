/**
 * Public (client-safe) runtime configuration.
 *
 * Only NEXT_PUBLIC_* variables can be read here. Secret keys (Paystack secret,
 * AI key, market data keys, Firebase service account) live exclusively in
 * server-side modules — see src/lib/server-config.ts.
 */

export const firebaseClientConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '',
};

export const isFirebaseConfigured = Boolean(
  firebaseClientConfig.apiKey && firebaseClientConfig.projectId && firebaseClientConfig.appId
);

export const paystackPublicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? '';
export const isPaystackConfigured = Boolean(paystackPublicKey);

export const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

/** Firebase App Check reCAPTCHA v3 site key (optional). */
export const recaptchaSiteKey = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_RECAPTCHA_KEY ?? '';
export const isAppCheckConfigured = Boolean(recaptchaSiteKey);

export const deviceGateDisabled = process.env.NEXT_PUBLIC_DEVICE_GATE_DISABLED === 'true';

/**
 * Demo mode runs when Firebase credentials are absent, so the interface remains
 * usable and testable. It is clearly labelled throughout the UI and NEVER
 * pretends a real backend integration succeeded.
 */
export const demoModeAvailable = !isFirebaseConfigured;

export interface IntegrationStatus {
  key: string;
  label: string;
  configured: boolean;
  scope: 'client' | 'server';
  note: string;
}

/**
 * Client-visible integration status. Server-only integrations are surfaced via
 * /api/integration-status so their secret presence never leaks to the browser.
 */
export const clientIntegrations: IntegrationStatus[] = [
  {
    key: 'firebase',
    label: 'Firebase Authentication & Firestore',
    configured: isFirebaseConfigured,
    scope: 'client',
    note: 'Set NEXT_PUBLIC_FIREBASE_* variables. Without them the app runs in clearly-labelled demo mode.',
  },
  {
    key: 'paystack',
    label: 'Paystack checkout',
    configured: isPaystackConfigured,
    scope: 'client',
    note: 'Set NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY for the checkout widget (server secret required too).',
  },
  {
    key: 'appcheck',
    label: 'Firebase App Check',
    configured: isAppCheckConfigured,
    scope: 'client',
    note: 'Set NEXT_PUBLIC_FIREBASE_APPCHECK_RECAPTCHA_KEY to enable App Check.',
  },
];
