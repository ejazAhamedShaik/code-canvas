import { ProviderAdapter, TranslationRequest, TranslationResponse } from './providers/provider';
import { createProvider } from './providers';

export class TranslationService {
  private provider: ProviderAdapter | null = null;

  setProvider(provider: ProviderAdapter): void {
    this.provider = provider;
  }

  setOpenRouterApiKey(apiKey: string): void {
    this.provider = createProvider('openrouter', apiKey);
  }

  async translate(request: TranslationRequest): Promise<TranslationResponse> {
    if (!this.provider) {
      throw new Error('No translation provider configured');
    }
    return this.provider.translate(request);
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
