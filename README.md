# LONG & SHORT TOOL

A premium, mobile/tablet-only trading platform: a decimal-safe calculation engine, live
market analysis, AI-grounded trading intelligence and risk management — built with
Next.js (App Router), TypeScript and Firebase.

> **This is not financial advice.** LONG & SHORT TOOL provides informational calculations
> and analysis only. It does not execute trades. Trading involves substantial risk of loss.

---

## Table of contents

1. [What it does](#what-it-does)
2. [Core principles](#core-principles)
3. [Tech stack](#tech-stack)
4. [Prerequisites](#prerequisites)
5. [Getting started](#getting-started)
6. [Device policy](#device-policy)
7. [Demo mode](#demo-mode)
8. [Project structure](#project-structure)
9. [Firebase setup](#firebase-setup)
10. [Market data providers](#market-data-providers)
11. [AI analysis provider](#ai-analysis-provider)
12. [Payments](#payments)
13. [Cloud Functions](#cloud-functions)
14. [Testing](#testing)
15. [Deploying to Vercel](#deploying-to-vercel)
16. [API reference](#api-reference)
17. [Production launch checklist](#production-launch-checklist)

---

## What it does

- **Calculators** — LONG & SHORT position calculators, position sizing, leverage/margin,
  risk-reward and risk-management tools. One centralised engine, per-instrument adapters.
- **Markets** — live quotes, candlestick charts (TradingView Lightweight Charts), technical
  indicators and a watchlist.
- **AI analysis** — provider-agnostic, grounded in real market data. Returns
  `INSUFFICIENT_DATA` rather than inventing prices.
- **Journal** — trade log with per-trade notes and outcomes.
- **Alerts & notifications** — price alerts evaluated by a scheduled Cloud Function and
  delivered as in-app notifications plus web push (FCM).
- **Subscriptions** — Paystack (Flutterwave optional) with **server-side** verification.
- **Admin console** — integration status, plan catalogue, user roles and audit log.

## Core principles

These are enforced throughout the codebase, not aspirational:

- **Never fabricate prices.** Live data comes from a market data provider or a request
  fails. Stale data is labelled `stale`, never shown as live.
- **One calculation engine.** Formulas are never duplicated in the UI. Instrument
  adapters (linear / inverse / pip-based) change the P&L model, not the UI.
- **Payments are server-authoritative.** A frontend redirect callback never unlocks
  premium. Every payment is re-verified against the provider before activation, and the
  payment record is the idempotency key.
- **Least-privilege security rules.** Firestore rules enforce per-user ownership;
  subscriptions, payments, plans, notifications and audit logs are backend-only.
- **No secrets in the browser.** Only `NEXT_PUBLIC_*` values reach the client.
- **Honest integrations.** Anything lacking credentials reports itself as not configured.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router), React 18, TypeScript (strict) |
| Styling | Tailwind CSS, design tokens in `tailwind.config.ts` |
| Icons | lucide-react |
| Forms | React Hook Form + Zod (`@hookform/resolvers`) |
| Charts | TradingView Lightweight Charts |
| Math | decimal.js (decimal-safe financial arithmetic) |
| Backend | Firebase Auth / Firestore / Cloud Functions / FCM / App Check / Storage |
| Payments | Paystack (primary), Flutterwave (optional) |
| Hosting | Vercel (app) + Firebase (data & functions) |
| Tests | Vitest |

## Prerequisites

- **Node.js 20+** and npm
- A Firebase project (for auth, data, storage and functions)
- A Paystack account (and optionally Flutterwave)
- API keys for the market data and AI providers you intend to use
- The Firebase CLI (`npm i -g firebase-tools`) for rules/functions deployment

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Install and build the Cloud Functions (separate package)
npm --prefix functions install
npm --prefix functions run build

# 3. Create your environment file
#    Copy .env.example to .env.local and fill in real values.
copy .env.example .env.local      # Windows
# cp .env.example .env.local      # macOS/Linux

# 4. Run the app
npm run dev
```

Open <http://localhost:3000>. With no Firebase credentials the app runs in **demo mode**
(see below).

> **Windows path note.** If the project lives in a path containing `&` (e.g.
> `long&short-tool`), tools that resolve `node_modules/.bin` (such as `npx`) can fail.
> Invoke binaries through Node directly instead:
>
> ```powershell
> node "node_modules/typescript/bin/tsc" --noEmit -p tsconfig.json
> node "node_modules/vitest/vitest.mjs" run
> ```

## Device policy

The app is **exclusively for smartphones and tablets** (`DEVICE_LIMITS.minWidth = 320`,
`maxWidth = 1366` in [app.ts](file:///c:/projects/long&short-tool/src/constants/app.ts)).
Desktop viewports are blocked by an unsupported-device screen rendered by
[device-gate.tsx](file:///c:/projects/long&short-tool/src/components/layout/device-gate.tsx).

For local desktop development set `NEXT_PUBLIC_DEVICE_GATE_DISABLED=true` in `.env.local`.
**Never enable this in production.**

## Demo mode

When the Firebase client config is absent, the app is fully explorable: accounts, journal
entries, alerts and subscriptions are stored **locally in the browser only**. A persistent
banner states this is not real data. Nothing is ever presented as a live integration.
Set the `NEXT_PUBLIC_FIREBASE_*` values to leave demo mode.

## Project structure

```
src/
  app/
    (public)/       marketing, legal, pricing pages
    (auth)/         login, register, forgot-password
    (dashboard)/    home, tools, markets, journal, profile, admin …
    api/            route handlers (market data, ai, payments, admin)
  components/       ui primitives, layout, calculators, markets, pwa
  constants/        app config, navigation, plans
  engines/          centralised calculation engine + instrument specs
  hooks/            use-auth, use-market-data, use-subscription, use-user-data …
  lib/              client & server config
  services/         auth, market-data, ai, payments, subscription, admin, user-data
     firebase/      client + admin SDK access
  types/            shared domain types
functions/
  src/              Cloud Functions (alerts, notifications, payments, admin)
  ├── alerts/       scheduled price-alert evaluation
  ├── notifications/ FCM push dispatch
  ├── payments/     pending-payment reconciliation
  ├── subscriptions/ expiry + verified-payment application
  ├── market-data/  server-side price lookups
  └── admin/        callable role management
tests/unit/         Vitest suites
public/             sw.js, offline.html, icons, branding
firestore.rules     Firestore security rules
storage.rules       Storage security rules
```

## Firebase setup

### 1. Web app config (public)

Firebase console → **Project settings → General → Your apps → Web app → SDK setup**.
Copy the values into `.env.local`:

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

### 2. Admin SDK (secret, server-only)

Provide **either** the full service-account JSON in one variable **or** the three
individual fields (preferred on hosts that mangle multi-line values):

```
FIREBASE_ADMIN_PROJECT_ID=
FIREBASE_ADMIN_CLIENT_EMAIL=
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n…\n-----END PRIVATE KEY-----\n"
```

Keep the `\n` escapes intact. Without these, the `/api/admin/*` routes, payment
verification and the subscription store report themselves as not configured.

### 3. Authentication

Enable **Email/Password** in Firebase console → **Authentication → Sign-in method**.
Add your production domain under **Authentication → Settings → Authorized domains**.

### 4. Security rules & indexes

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

Rules and indexes live in [firestore.rules](file:///c:/projects/long&short-tool/firestore.rules),
[firestore.indexes.json](file:///c:/projects/long&short-tool/firestore.indexes.json) and
[storage.rules](file:///c:/projects/long&short-tool/storage.rules). They are least-privilege:
users own their own documents; `subscriptions`, `payments`, `subscription_plans`,
`notifications` (create) and `audit_logs` are backend-only.

### 5. Cloud Messaging (web push)

Firebase console → **Project settings → Cloud Messaging → Web configuration** → generate a
key pair. Add the public key as `NEXT_PUBLIC_FIREBASE_VAPID_KEY`.

### 6. App Check (recommended)

Register the web app with reCAPTCHA v3 under **App Check** and set
`NEXT_PUBLIC_FIREBASE_APPCHECK_RECAPTCHA_KEY`.

### 7. Administrators

Set `ADMIN_BOOTSTRAP_UIDS` to the comma-separated Firebase UIDs that should become
**Super Admin** on first use, then manage roles from the in-app admin console
(**Profile → Administration**). After bootstrapping, remove or narrow the list.

## Market data providers

| Asset class | Provider | Key |
| --- | --- | --- |
| Crypto | Binance public REST | none (keyless) |
| Forex, commodities | Twelve Data | `TWELVEDATA_API_KEY` |
| Equities, index proxies | Finnhub | `FINNHUB_API_KEY` |
| Crypto enrichment (optional) | CoinGecko | `COINGECKO_API_KEY` |

Default per-class routing is configurable:

```
MARKET_DATA_CRYPTO_PROVIDER=binance
MARKET_DATA_EQUITY_PROVIDER=finnhub
MARKET_DATA_FOREX_PROVIDER=twelvedata
```

If a provider for a requested symbol is not configured, the API returns an honest
unavailable status — it never returns a fabricated price.

## AI analysis provider

Any OpenAI-compatible provider works (OpenAI, Azure OpenAI, OpenRouter, Groq, …):

```
AI_PROVIDER=openai
AI_API_KEY=
AI_BASE_URL=          # optional, for compatible providers
AI_MODEL=             # optional explicit model id
AI_REQUEST_TIMEOUT_MS=30000
AI_MAX_REQUESTS_PER_DAY=50
```

Analysis is grounded in real candles and quotes fetched at request time. When there is not
enough data the response is `INSUFFICIENT_DATA`, never an invented price target.

## Payments

Premium is granted **only** after server-side verification. The flow:

1. `POST /api/payments/initialize` creates a payment record (status `initialized`) and
   returns the provider's authorization URL.
2. The user pays on the provider's hosted page.
3. The provider redirects back (or fires a webhook) — the client calls
   `POST /api/payments/verify`.
4. The server re-verifies the transaction with the provider, checks the amount matches,
   and only then activates the subscription inside a transaction (idempotent by reference).

### Paystack

Dashboard → **Settings → API Keys & Webhooks**.

```
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=
PAYSTACK_SECRET_KEY=
PAYSTACK_WEBHOOK_SECRET=      # defaults to PAYSTACK_SECRET_KEY when omitted
```

Webhook URL: `https://YOUR_DOMAIN/api/payments/webhooks/paystack`
(verified via the `x-paystack-signature` HMAC-SHA512 header.)

### Flutterwave (optional)

```
FLUTTERWAVE_PUBLIC_KEY=
FLUTTERWAVE_SECRET_KEY=
FLUTTERWAVE_SECRET_HASH=      # the secret hash you configure in the dashboard
```

Webhook URL: `https://YOUR_DOMAIN/api/payments/webhooks/flutterwave`
(verified via the `verif-hash` header.)

Both webhook handlers apply the shared amount check and idempotency guard, so a duplicate
delivery can never extend access twice.

## Cloud Functions

The functions are a separate package under `functions/`.

```bash
npm --prefix functions install
npm --prefix functions run build          # tsc → functions/lib

firebase deploy --only functions          # deploy all
firebase functions:log                     # tail logs
```

Functions use `setGlobalOptions({ region: 'us-central1', maxInstances: 10 })` on a Node 20
runtime (see [firebase.json](file:///c:/projects/long&short-tool/firebase.json)). Deployed:

| Function | Trigger | Purpose |
| --- | --- | --- |
| `evaluatePriceAlerts` | schedule (every 5 min, configurable) | evaluates active price alerts, writes notifications |
| `sendNotificationPush` | document created | delivers FCM push per user preferences |
| `expireSubscriptions` | schedule (hourly) | marks lapsed active subscriptions `expired` |
| `reconcilePendingPayments` | schedule (every 30 min) | re-verifies stale pending payments |
| `setUserRole` | callable | admin-guarded role change + audit log |

Function secrets (e.g. `PAYSTACK_SECRET_KEY`, `TWELVEDATA_API_KEY`) can be provided via
`functions/.env` or Firebase secret Manager:

```bash
firebase functions:secrets:set PAYSTACK_SECRET_KEY
```

### Emulators

```bash
firebase emulators:start
```

Auth (9099), Firestore (8080), Storage (9199), Functions (5001) and the Emulator UI are
configured in `firebase.json`.

## Testing

```bash
npm run typecheck   # tsc --noEmit
npm run test        # vitest run — unit suites (no emulator needed)
npm run test:rules  # Firestore security-rules tests (needs the emulator)
```

On Windows paths containing `&`, use the direct Node invocations from the note above.

**Unit suites** (`tests/unit/`) cover the calculation engine (linear / inverse / forex
pips), indicators, payment signatures and idempotency, subscription expiry boundaries and
admin authorisation.

**Security-rules suite** (`tests/rules/`) uses `@firebase/rules-unit-testing` against the
Firestore emulator to prove per-user ownership, backend-only collections and admin gating.
It requires:
- **Java 11+** on your `PATH` (the Firestore emulator is a JVM process), and
- the Firebase CLI.

`npm run test:rules` starts the emulator, loads [firestore.rules](file:///c:/projects/long&short-tool/firestore.rules),
runs `tests/rules/**` and shuts the emulator down. Run it in CI (with a JDK installed) so
the rules are exercised on every change. If Java is missing you will see
`Could not spawn \`java -version\``.

## Deploying to Vercel

1. Push the repository to Git and import it in Vercel.
2. Framework preset: **Next.js** (build `next build`, output handled automatically).
3. Add **all** environment variables from `.env.example` under
   **Project → Settings → Environment Variables** (Production and Preview).
   Only `NEXT_PUBLIC_*` values are exposed to the browser; the rest stay server-side.
4. Deploy. Then:
   - Add the Vercel domain to Firebase **Authentication → Authorized domains**.
   - Point your Paystack/Flutterwave webhooks at the deployed domain.
   - Set `NEXT_PUBLIC_APP_URL` to the production URL (used for payment callbacks).
5. Deploy Firebase rules, indexes, storage and functions separately
   (`firebase deploy`).

## API reference

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/market/quotes` | live quotes for requested symbols |
| GET | `/api/market/candles` | OHLC candles for a symbol/timeframe |
| GET | `/api/market/providers` | which market data providers are configured |
| GET | `/api/ai/status` | AI provider configuration status |
| POST | `/api/ai/analyze` | grounded AI analysis for a symbol |
| POST | `/api/payments/initialize` | create a payment + authorization URL |
| POST | `/api/payments/verify` | server-side verification & activation |
| POST | `/api/payments/webhooks/paystack` | Paystack webhook |
| POST | `/api/payments/webhooks/flutterwave` | Flutterwave webhook |
| GET | `/api/subscription/status` | current user's entitlement |
| GET | `/api/admin/me` | caller's admin role |
| GET | `/api/admin/overview` | integration + plan overview |
| GET | `/api/admin/plans` | list the plan catalogue |
| POST | `/api/admin/plans` | update a plan |
| GET | `/api/admin/users` | list users with roles |
| POST | `/api/admin/roles` | change a user's role |
| POST | `/api/contact` | contact form |

All `/api/admin/*` routes require a Firebase ID token whose owner holds an `admin` or
`super_admin` role.

## Production launch checklist

- [ ] **Environment** — every variable in `.env.example` set in the hosting environment;
      no real secret committed to the repository.
- [ ] **Firebase** — client config, Admin SDK credentials and Authentication
      (Email/Password + production domain) configured.
- [ ] **Rules & indexes** — `firestore.rules`, `firestore.indexes.json` and `storage.rules`
      deployed; verified in the console.
- [ ] **Cloud Functions** — built and deployed; schedules confirmed; secrets set.
- [ ] **Push** — `NEXT_PUBLIC_FIREBASE_VAPID_KEY` set; a test notification delivered.
- [ ] **App Check** — registered and enforced for Firestore/Storage.
- [ ] **Market data** — crypto (keyless), forex and equity provider keys present and able
      to serve live quotes; unavailable providers correctly reported.
- [ ] **AI** — provider key set; a live analysis returns data-grounded output and
      `INSUFFICIENT_DATA` when data is thin.
- [ ] **Payments** — Paystack (and/or Flutterwave) live keys set; webhooks reachable and
      signature-verified; a **test purchase** grants premium only after server verification.
- [ ] **Admin** — first Super Admin bootstrapped; roles reviewed; bootstrap list trimmed.
- [ ] **Branding & PWA** — manifest, icons, theme color correct; `sw.js` served; install
      prompt and offline screen behave; service worker caches **static assets only**.
- [ ] **Device policy** — desktop blocked in production
      (`NEXT_PUBLIC_DEVICE_GATE_DISABLED` **not** set / `false`).
- [ ] **Legal & compliance** — terms, privacy, refund policy and risk disclosure reviewed;
      the risk disclaimer is visible on every calculator and AI result.
- [ ] **Quality gates** — `npm run typecheck` and `npm run test` pass; manual pass over
      loading / empty / error / success states on every screen.
- [ ] **Monitoring** — `SENTRY_DSN` (or equivalent) configured; alerts wired to on-call.

---

© LONG & SHORT TOOL. Informational tooling only — not financial advice.
