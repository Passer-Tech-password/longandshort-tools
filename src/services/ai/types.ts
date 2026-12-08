/**
 * AI provider contract.
 *
 * Mirrors the market-data provider pattern: a provider that is not configured
 * reports itself as unavailable. We never fabricate an analysis — when the
 * provider is missing or the market data is insufficient, the UI says so.
 */
export interface AiProvider {
  /** Stable provider id, e.g. "openai". */
  readonly id: string;
  /** Model identifier used for requests. */
  readonly model: string;
  isConfigured(): boolean;
  unavailableReason(): string;
  /** Send a system + user prompt and return the raw model text. */
  complete(system: string, user: string): Promise<string>;
}

/** Thrown when no AI provider is configured. Surfaced honestly in the UI. */
export class AiUnavailableError extends Error {
  code = 'AI_UNAVAILABLE';
  constructor(message: string) {
    super(message);
    this.name = 'AiUnavailableError';
  }
}

/** Thrown when a configured provider fails or returns an unusable response. */
export class AiAnalysisError extends Error {
  code = 'AI_ANALYSIS_FAILED';
  constructor(message: string) {
    super(message);
    this.name = 'AiAnalysisError';
  }
}

export interface AiStatus {
  configured: boolean;
  provider: string;
  model: string;
  reason: string;
}
