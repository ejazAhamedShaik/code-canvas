import { ProviderAdapter, TranslationRequest, TranslationResponse, ModelInfo } from './provider';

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

  private async request<T>(endpoint: string, body: unknown): Promise<T> {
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
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`OpenRouter API error (${response.status}): ${errorText}`);
    }

    return response.json();
  }

  async translate(request: TranslationRequest): Promise<TranslationResponse> {
    const startTime = Date.now();

    const systemPrompt = `You are an expert code translator. Translate the following code from ${request.sourceLanguage} to ${request.targetLanguage}. 

Requirements:
1. Preserve all functionality and logic exactly
2. Follow idiomatic conventions of the target language
3. Include appropriate imports and type annotations
4. Add comments explaining non-obvious translations
5. Return ONLY the translated code, no markdown fences, no explanations

Source code:
\`\`\`${request.sourceLanguage}
${request.sourceCode}
\`\`\``;

    const body: Record<string, unknown> = {
      model: request.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: 'Translate this code.' },
      ],
      temperature: request.temperature ?? 0.3,
      max_tokens: request.maxTokens ?? 4000,
    };

    const data = await this.request<{
      id: string;
      choices: Array<{ message: { content: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    }>('/chat/completions', body);

    const translatedCode = data.choices?.[0]?.message?.content ?? '';
    const latencyMs = Date.now() - startTime;

    return {
      translatedCode: this.cleanCodeBlock(translatedCode),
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

  private cleanCodeBlock(code: string): string {
    return code
      .replace(/^```[\w-]*\n/, '')
      .replace(/```$/, '')
      .trim();
  }
}
