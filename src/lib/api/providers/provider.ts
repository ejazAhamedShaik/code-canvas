export interface TranslationRequest {
  sourceCode: string;
  sourceLanguage: string;
  targetLanguage: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
}

export interface TranslationResponse {
  translatedCode: string;
  model: string;
  provider: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  latencyMs: number;
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
  supportsTranslation: boolean;
}

export interface ProviderAdapter {
  readonly providerName: string;
  translate(request: TranslationRequest): Promise<TranslationResponse>;
  listModels(): Promise<ModelInfo[]>;
  validateApiKey(apiKey: string): Promise<boolean>;
  isHealthy(): Promise<boolean>;
}
