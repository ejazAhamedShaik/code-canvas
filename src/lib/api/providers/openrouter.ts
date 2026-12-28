import {
  ProviderAdapter,
  TranslationRequest,
  TranslationResponse,
  ModelInfo,
  StreamingChunk,
} from './provider';
import { buildTranslationPrompt } from '../prompt-builder';
import { extractCodeFromResponse } from '../response-parser';
import { mapProviderError } from '../errors';

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

export class OpenRouterAdapter implements ProviderAdapter {
  readonly providerName = 'openrouter';
  private apiKey: string | null = null;
  private baseUrl: string;

  constructor(apiKey?: string, baseUrl?: string) {
    this.apiKey = apiKey ?? null;
    this.baseUrl = baseUrl ?? OPENROUTER_BASE_URL;
  }

  setApiKey(apiKey: string): void {
    this.apiKey = apiKey;
  }

  private async request<T>(endpoint: string, body: unknown, signal?: AbortSignal): Promise<T> {
    if (!this.apiKey) {
      throw new Error('OpenRouter API key not configured');
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://localhost:3000',
        'X-Title': 'Code Canvas',
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      const mappedError = mapProviderError(response.status);
      throw Object.assign(new Error(mappedError.message), {
        status: mappedError.status,
        code: mappedError.code,
        retryAfter: mappedError.retryAfter,
      });
    }

    return response.json();
  }

  async translate(request: TranslationRequest): Promise<TranslationResponse> {
    const startTime = Date.now();

    const prompt = buildTranslationPrompt({
      sourceCode: request.sourceCode,
      sourceLanguage: request.sourceLanguage,
      targetLanguage: request.targetLanguage,
      temperature: request.temperature,
      maxTokens: request.maxTokens,
    });

    const body: Record<string, unknown> = {
      model: request.model,
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      temperature: prompt.temperature,
      max_tokens: prompt.maxTokens,
      stream: false,
    };

    const data = await this.request<{
      id: string;
      choices: Array<{ message: { content: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    }>('/chat/completions', body);

    const rawResponse = data.choices?.[0]?.message?.content ?? '';
    const translatedCode = extractCodeFromResponse(rawResponse);
    const latencyMs = Date.now() - startTime;

    return {
      translatedCode,
      model: request.model,
      provider: this.providerName,
      usage: data.usage
        ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          }
        : undefined,
      latencyMs,
    };
  }

  async translateStream(
    request: TranslationRequest,
    onChunk: (chunk: StreamingChunk) => void,
    signal?: AbortSignal
  ): Promise<TranslationResponse> {
    const startTime = Date.now();

    const prompt = buildTranslationPrompt({
      sourceCode: request.sourceCode,
      sourceLanguage: request.sourceLanguage,
      targetLanguage: request.targetLanguage,
      temperature: request.temperature,
      maxTokens: request.maxTokens,
    });

    const body: Record<string, unknown> = {
      model: request.model,
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      temperature: prompt.temperature,
      max_tokens: prompt.maxTokens,
      stream: true,
    };

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://localhost:3000',
        'X-Title': 'Code Canvas',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`OpenRouter API error (${response.status}): ${errorText}`);
    }

    if (!response.body) {
      throw new Error('OpenRouter API returned no response body');
    }

    let fullContent = '';
    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    try {
      while (true) {
        if (signal?.aborted) {
          reader.cancel();
          throw new Error('Request aborted by client');
        }

        const { value, done } = await reader.read();
        if (done) break;

        const chunkText = decoder.decode(value, { stream: true });
        const lines = chunkText.split('\n');

        for (const line of lines) {
          if (signal?.aborted) {
            reader.cancel();
            throw new Error('Request aborted by client');
          }

          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const dataStr = trimmed.slice(6);
          if (dataStr === '[DONE]') {
            onChunk({ type: 'done', fullCode: fullContent });
            break;
          }

          try {
            const parsed = JSON.parse(dataStr);
            const delta = parsed.choices?.[0]?.delta?.content ?? '';
            if (delta) {
              fullContent += delta;
              onChunk({ type: 'chunk', content: delta, fullCode: fullContent });
            }
          } catch {
            // Ignore parse errors for non-JSON data lines
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    if (signal?.aborted) {
      throw new Error('Request aborted by client');
    }

    const translatedCode = extractCodeFromResponse(fullContent);
    const latencyMs = Date.now() - startTime;

    return {
      translatedCode,
      model: request.model,
      provider: this.providerName,
      latencyMs,
    };
  }

  async listModels(): Promise<ModelInfo[]> {
    if (!this.apiKey) {
      throw new Error('OpenRouter API key not configured');
    }

    const response = await fetch(`${this.baseUrl}/models`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`OpenRouter API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();

    const models: Array<{ id: string; name: string; context_length?: number }> = data.data ?? [];

    return models.map((m) => ({
      id: m.id,
      name: m.name || m.id,
      provider: this.providerName,
      contextLength: m.context_length ?? 4096,
      supportsTranslation: true,
    }));
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/auth/key`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async isHealthy(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/models`, {
        headers: {
          Authorization: `Bearer ${this.apiKey ?? ''}`,
        },
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}
