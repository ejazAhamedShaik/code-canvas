import {
  ProviderAdapter,
  TranslationRequest,
  TranslationResponse,
  StreamingChunk,
} from './providers/provider';
import { createProvider } from './providers';

const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class TranslationService {
  private provider: ProviderAdapter | null = null;

  setProvider(provider: ProviderAdapter): void {
    this.provider = provider;
  }

  setOpenRouterApiKey(apiKey: string): void {
    this.provider = createProvider('openrouter', apiKey);
  }

  setNVIDIAApiKey(apiKey: string): void {
    this.provider = createProvider('nvidia', apiKey);
  }

  setOpenRouterOAuthToken(token: string): void {
    this.provider = createProvider('openrouter', token);
  }

  async translate(request: TranslationRequest): Promise<TranslationResponse> {
    if (!this.provider) {
      throw new Error('No translation provider configured');
    }
    return this.provider.translate(request);
  }

  async translateStream(
    request: TranslationRequest,
    onChunk: (chunk: StreamingChunk) => void,
    signal?: AbortSignal
  ): Promise<TranslationResponse> {
    if (!this.provider) {
      throw new Error('No translation provider configured');
    }

    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        if (signal?.aborted) {
          throw new Error('Request aborted by client');
        }

        return await this.provider.translateStream(request, onChunk, signal);
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));

        if (signal?.aborted) {
          throw lastError;
        }

        if (attempt < MAX_RETRIES - 1) {
          const backoffMs = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
          onChunk({
            type: 'error',
            error: `Retry ${attempt + 1}/${MAX_RETRIES} after ${backoffMs}ms: ${lastError.message}`,
          });
          await sleep(backoffMs);
        }
      }
    }

    throw lastError ?? new Error('Translation failed after retries');
  }

  async listModels(): Promise<ReturnType<ProviderAdapter['listModels']>> {
    if (!this.provider) {
      throw new Error('No translation provider configured');
    }
    return this.provider.listModels();
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    const provider = createProvider('openrouter', apiKey);
    return provider.validateApiKey(apiKey);
  }

  async isHealthy(): Promise<boolean> {
    if (!this.provider) return false;
    return this.provider.isHealthy();
  }
}

export const translationService = new TranslationService();
