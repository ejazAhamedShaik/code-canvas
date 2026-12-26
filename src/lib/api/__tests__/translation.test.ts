import { MockProviderAdapter } from '../providers/mock';
import { OpenRouterAdapter } from '../providers/openrouter';
import { NVIDIAAdapter } from '../providers/nvidia';
import { TranslationRequest } from '../providers/provider';
import { TranslationService } from '../translation-service';

describe('Translation Service', () => {
  let service: TranslationService;
  let mockProvider: MockProviderAdapter;

  beforeEach(() => {
    service = new TranslationService();
    mockProvider = new MockProviderAdapter();
    service.setProvider(mockProvider);
  });

  describe('translate', () => {
    it('translates JavaScript to Python', async () => {
      const request: TranslationRequest = {
        sourceCode: 'const add = (a, b) => a + b;',
        sourceLanguage: 'javascript',
        targetLanguage: 'python',
        model: 'mock-model-1',
      };

      const response = await service.translate(request);

      expect(response.provider).toBe('mock');
      expect(response.model).toBe('mock-model-1');
      expect(response.translatedCode).toContain('def add');
      expect(response.latencyMs).toBeGreaterThanOrEqual(0);
      expect(response.usage?.totalTokens).toBe(150);
    });

    it('translates TypeScript to JavaScript', async () => {
      mockProvider.setCustomResponse(
        'function add(a: number, b: number): number {\n  return a + b;\n}'
      );

      const request: TranslationRequest = {
        sourceCode: 'function add(a: number, b: number): number {\n  return a + b;\n}',
        sourceLanguage: 'typescript',
        targetLanguage: 'javascript',
        model: 'mock-model-2',
      };

      const response = await service.translate(request);

      expect(response.translatedCode).toContain('function add');
      expect(response.translatedCode).toContain('return a + b');
    });

    it('throws when no provider configured', async () => {
      const emptyService = new TranslationService();
      const request: TranslationRequest = {
        sourceCode: 'const x = 1;',
        sourceLanguage: 'javascript',
        targetLanguage: 'python',
        model: 'mock-model-1',
      };

      await expect(emptyService.translate(request)).rejects.toThrow(
        'No translation provider configured'
      );
    });

    it('handles provider failure', async () => {
      mockProvider.setShouldFail(true);

      const request: TranslationRequest = {
        sourceCode: 'const x = 1;',
        sourceLanguage: 'javascript',
        targetLanguage: 'python',
        model: 'mock-model-1',
      };

      await expect(service.translate(request)).rejects.toThrow('Mock provider simulated failure');
    });
  });

  describe('listModels', () => {
    it('returns available models', async () => {
      const models = await service.listModels();

      expect(models).toHaveLength(2);
      expect(models[0].provider).toBe('mock');
      expect(models[0].supportsTranslation).toBe(true);
    });
  });

  describe('validateApiKey', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      global.fetch = originalFetch;
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('validates non-empty API key', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
      } as Response);

      const isValid = await service.validateApiKey('sk-test-key');
      expect(isValid).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://openrouter.ai/api/v1/auth/key',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer sk-test-key',
          }),
        })
      );
    });

    it('rejects empty API key', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 401,
      } as Response);

      const isValid = await service.validateApiKey('');
      expect(isValid).toBe(false);
    });
  });

  describe('OpenRouterAdapter', () => {
    it('initializes with provider name', () => {
      const adapter = new OpenRouterAdapter('test-key');
      expect(adapter.providerName).toBe('openrouter');
    });

    it('throws when API key is missing', async () => {
      const adapter = new OpenRouterAdapter();
      const request: TranslationRequest = {
        sourceCode: 'const x = 1;',
        sourceLanguage: 'javascript',
        targetLanguage: 'python',
        model: 'anthropic/claude-3.5-sonnet',
      };

      await expect(adapter.translate(request)).rejects.toThrow('OpenRouter API key not configured');
    });
  });

  describe('NVIDIAAdapter', () => {
    it('initializes with provider name', () => {
      const adapter = new NVIDIAAdapter('test-key');
      expect(adapter.providerName).toBe('nvidia');
    });

    it('throws when API key is missing', async () => {
      const adapter = new NVIDIAAdapter();
      const request: TranslationRequest = {
        sourceCode: 'const x = 1;',
        sourceLanguage: 'javascript',
        targetLanguage: 'python',
        model: 'nvidia/nemotron-4-340b-retrieve',
      };

      await expect(adapter.translate(request)).rejects.toThrow('NVIDIA API key not configured');
    });

    it('validates non-empty API key', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
      } as Response);

      const adapter = new NVIDIAAdapter('test-key');
      const isValid = await adapter.validateApiKey('nvapi-test-key');
      expect(isValid).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://integrate.api.nvidia.com/v1/models',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer nvapi-test-key',
          }),
        })
      );
    });

    it('rejects invalid API key', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 401,
      } as Response);

      const adapter = new NVIDIAAdapter('test-key');
      const isValid = await adapter.validateApiKey('bad-key');
      expect(isValid).toBe(false);
    });
  });
});
