/**
 * Server-only configuration. Importing this module in a client component would
 * leak secrets — keep it restricted to route handlers, server actions and
 * Cloud Functions.
 */

export const serverConfig = {
  paystack: {
    secretKey: process.env.PAYSTACK_SECRET_KEY ?? '',
    publicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? '',
  },
  flutterwave: {
    secretKey: process.env.FLUTTERWAVE_SECRET_KEY ?? '',
    publicKey: process.env.FLUTTERWAVE_PUBLIC_KEY ?? '',
    secretHash: process.env.FLUTTERWAVE_SECRET_HASH ?? '',
  },
  ai: {
    provider: process.env.AI_PROVIDER ?? 'openai',
    apiKey: process.env.AI_API_KEY ?? '',
    baseUrl: process.env.AI_BASE_URL ?? '',
    model: process.env.AI_MODEL ?? '',
    requestTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS ?? 30000),
    maxRequestsPerDay: Number(process.env.AI_MAX_REQUESTS_PER_DAY ?? 50),
  },
  marketData: {
    binanceBaseUrl: process.env.BINANCE_BASE_URL ?? 'https://api.binance.com',
    coinGeckoApiKey: process.env.COINGECKO_API_KEY ?? '',
    twelveDataApiKey: process.env.TWELVEDATA_API_KEY ?? '',
    finnhubApiKey: process.env.FINNHUB_API_KEY ?? '',
    defaultCryptoProvider: process.env.MARKET_DATA_CRYPTO_PROVIDER ?? 'binance',
    defaultEquityProvider: process.env.MARKET_DATA_EQUITY_PROVIDER ?? 'finnhub',
    defaultForexProvider: process.env.MARKET_DATA_FOREX_PROVIDER ?? 'twelvedata',
  },
  webhooks: {
    paystackSecret: process.env.PAYSTACK_WEBHOOK_SECRET ?? process.env.PAYSTACK_SECRET_KEY ?? '',
    flutterwaveSecretHash: process.env.FLUTTERWAVE_SECRET_HASH ?? '',
  },
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  admin: {
    /** UIDs allowed to bootstrap the first Super Admin. */
    bootstrapUids: (process.env.ADMIN_BOOTSTRAP_UIDS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  },
  monitoring: {
    sentryDsn: process.env.SENTRY_DSN ?? '',
  },
} as const;

export const serverIntegrationStatus = [
  { key: 'paystack', label: 'Paystack secret', configured: Boolean(serverConfig.paystack.secretKey) },
  { key: 'flutterwave', label: 'Flutterwave secret', configured: Boolean(serverConfig.flutterwave.secretKey) },
  { key: 'ai', label: 'AI provider key', configured: Boolean(serverConfig.ai.apiKey) },
  { key: 'twelvedata', label: 'Twelve Data key (forex)', configured: Boolean(serverConfig.marketData.twelveDataApiKey) },
  { key: 'finnhub', label: 'Finnhub key (equities)', configured: Boolean(serverConfig.marketData.finnhubApiKey) },
  { key: 'coingecko', label: 'CoinGecko key (optional)', configured: Boolean(serverConfig.marketData.coinGeckoApiKey) },
] as const;
