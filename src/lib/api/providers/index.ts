import { ProviderAdapter, TranslationRequest, TranslationResponse, ModelInfo } from './provider';
import { OpenRouterAdapter } from './openrouter';
import { NVIDIAAdapter } from './nvidia';

export type { ProviderAdapter, TranslationRequest, TranslationResponse, ModelInfo };
export { OpenRouterAdapter, NVIDIAAdapter };

export function createProvider(
  type: 'openrouter' | 'nvidia',
  apiKey?: string,
  baseUrl?: string
): ProviderAdapter {
  switch (type) {
    case 'openrouter':
      return new OpenRouterAdapter(apiKey, baseUrl);
    case 'nvidia':
      return new NVIDIAAdapter(apiKey, baseUrl);
    default:
      throw new Error(`Unknown provider type: ${type}`);
  }
}
