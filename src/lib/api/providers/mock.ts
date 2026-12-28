import {
  ProviderAdapter,
  TranslationRequest,
  TranslationResponse,
  ModelInfo,
  StreamingChunk,
} from './provider';

export class MockProviderAdapter implements ProviderAdapter {
  readonly providerName = 'mock';
  private shouldFail = false;
  private customResponse: string | null = null;
  private streamDelay = 50;

  setShouldFail(fail: boolean): void {
    this.shouldFail = fail;
  }

  setCustomResponse(response: string): void {
    this.customResponse = response;
  }

  setStreamDelay(ms: number): void {
    this.streamDelay = ms;
  }

  async translate(request: TranslationRequest): Promise<TranslationResponse> {
    if (this.shouldFail) {
      throw new Error('Mock provider simulated failure');
    }

    const startTime = Date.now();
    const code = this.customResponse ?? this.generateMockTranslation(request);

    return {
      translatedCode: code,
      model: request.model,
      provider: this.providerName,
      usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
      latencyMs: Date.now() - startTime,
    };
  }

  async translateStream(
    request: TranslationRequest,
    onChunk: (chunk: StreamingChunk) => void,
    signal?: AbortSignal
  ): Promise<TranslationResponse> {
    if (this.shouldFail) {
      throw new Error('Mock provider simulated failure');
    }

    const startTime = Date.now();
    const fullCode = this.customResponse ?? this.generateMockTranslation(request);

    // Stream the response in chunks
    const chunkSize = 10;
    let offset = 0;

    while (offset < fullCode.length) {
      if (signal?.aborted) {
        throw new Error('Request aborted by client');
      }

      const chunk = fullCode.slice(offset, offset + chunkSize);
      offset += chunkSize;

      onChunk({ type: 'chunk', content: chunk, fullCode: fullCode.slice(0, offset) });

      if (this.streamDelay > 0) {
        await new Promise((resolve) => setTimeout(resolve, this.streamDelay));
      }
    }

    onChunk({ type: 'done', fullCode });

    const latencyMs = Date.now() - startTime;

    return {
      translatedCode: fullCode,
      model: request.model,
      provider: this.providerName,
      usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
      latencyMs,
    };
  }

  async listModels(): Promise<ModelInfo[]> {
    return [
      {
        id: 'mock-model-1',
        name: 'Mock Model 1',
        provider: 'mock',
        contextLength: 4096,
        supportsTranslation: true,
      },
      {
        id: 'mock-model-2',
        name: 'Mock Model 2',
        provider: 'mock',
        contextLength: 8192,
        supportsTranslation: true,
      },
    ];
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    return apiKey.length > 0;
  }

  async isHealthy(): Promise<boolean> {
    return !this.shouldFail;
  }

  private generateMockTranslation(request: TranslationRequest): string {
    const translations: Record<string, Record<string, string>> = {
      javascript: {
        python: `def add(a: int, b: int) -> int:\n    return a + b`,
        typescript: `function add(a: number, b: number): number {\n  return a + b;\n}`,
      },
      typescript: {
        javascript: `function add(a: number, b: number) {\n  return a + b;\n}`,
        python: `def add(a: int, b: int) -> int:\n    return a + b`,
      },
      python: {
        javascript: `function add(a, b) {\n  return a + b;\n}`,
        typescript: `function add(a: number, b: number): number {\n  return a + b;\n}`,
      },
    };

    return (
      translations[request.sourceLanguage]?.[request.targetLanguage] ??
      `// Translated from ${request.sourceLanguage} to ${request.targetLanguage}\n${request.sourceCode}`
    );
  }
}
