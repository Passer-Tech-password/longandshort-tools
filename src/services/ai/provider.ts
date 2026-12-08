import { serverConfig } from '@/lib/server-config';
import { AiUnavailableError, type AiProvider } from './types';

/**
 * Configurable, OpenAI-compatible chat completions provider.
 *
 * Works with OpenAI and any provider exposing the same `/chat/completions`
 * shape (OpenRouter, Groq, DeepSeek, Mistral, …). Configure via
 * AI_PROVIDER / AI_API_KEY / AI_MODEL / AI_BASE_URL.
 */

const DEFAULT_BASE_URLS: Record<string, string> = {
  openai: 'https://api.openai.com/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  groq: 'https://api.groq.com/openai/v1',
  deepseek: 'https://api.deepseek.com/v1',
  mistral: 'https://api.mistral.ai/v1',
};

class OpenAiCompatibleProvider implements AiProvider {
  readonly id: string;
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor() {
    this.id = serverConfig.ai.provider;
    this.apiKey = serverConfig.ai.apiKey;
    this.model = serverConfig.ai.model || 'gpt-4o-mini';
    this.baseUrl = (
      serverConfig.ai.baseUrl ||
      DEFAULT_BASE_URLS[this.id] ||
      DEFAULT_BASE_URLS.openai
    ).replace(/\/+$/, '');
    this.timeoutMs = serverConfig.ai.requestTimeoutMs;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  unavailableReason(): string {
    return 'No AI provider key is configured. Set AI_PROVIDER, AI_API_KEY and AI_MODEL to enable analysis.';
  }

  async complete(system: string, user: string): Promise<string> {
    if (!this.isConfigured()) throw new AiUnavailableError(this.unavailableReason());

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new AiUnavailableError(
          `The AI provider responded with status ${res.status}. ${text.slice(0, 200)}`.trim()
        );
      }

      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = json.choices?.[0]?.message?.content;
      if (!content) throw new AiUnavailableError('The AI provider returned an empty response.');
      return content;
    } catch (err) {
      if (err instanceof AiUnavailableError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new AiUnavailableError('The AI provider timed out. Please try again.');
      }
      throw new AiUnavailableError('Could not reach the AI provider.');
    } finally {
      clearTimeout(timer);
    }
  }
}

let cached: AiProvider | null = null;

export function createAiProvider(): AiProvider {
  if (!cached) cached = new OpenAiCompatibleProvider();
  return cached;
}
