import { ProviderAdapter, TranslationRequest, TranslationResponse, ModelInfo } from './provider';
import { OpenRouterAdapter } from './openrouter';

export type { ProviderAdapter, TranslationRequest, TranslationResponse, ModelInfo };
export { OpenRouterAdapter };

export function createProvider(
  type: 'openrouter',
  apiKey?: string,
  baseUrl?: string
): ProviderAdapter {
  switch (type) {
    case 'openrouter':
      return new OpenRouterAdapter(apiKey, baseUrl);
    default:
      throw new Error(`Unknown provider type: ${type}`);
  }
}
