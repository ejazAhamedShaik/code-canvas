import { MockProviderAdapter } from '../providers/mock';
import { TranslationService } from '../translation-service';
import { StreamingChunk, TranslationRequest } from '../providers/provider';

describe('Streaming Translation', () => {
  let service: TranslationService;
  let mockProvider: MockProviderAdapter;

  beforeEach(() => {
    service = new TranslationService();
    mockProvider = new MockProviderAdapter();
    service.setProvider(mockProvider);
  });

  it('streams chunks and completes', async () => {
    mockProvider.setStreamDelay(5);
    mockProvider.setCustomResponse('const result = a + b;');

    const request = {
      sourceCode: 'def add(a, b):\n    return a + b',
      sourceLanguage: 'python',
      targetLanguage: 'javascript',
      model: 'mock-model-1',
    };

    const receivedChunks: StreamingChunk[] = [];

    const response = await service.translateStream(request, (chunk) => {
      receivedChunks.push(chunk);
    });

    expect(response.translatedCode).toContain('const result');
    expect(receivedChunks.some((c) => c.type === 'done')).toBe(true);
    expect(receivedChunks.filter((c) => c.type === 'chunk').length).toBeGreaterThan(0);
  });

  it('cancels the stream when signal is aborted', async () => {
    mockProvider.setStreamDelay(100);
    mockProvider.setCustomResponse('const result = a + b;');

    const request = {
      sourceCode: 'def add(a, b):\n    return a + b',
      sourceLanguage: 'python',
      targetLanguage: 'javascript',
      model: 'mock-model-1',
    };

    const controller = new AbortController();
    const receivedChunks: StreamingChunk[] = [];

    const promise = service.translateStream(
      request,
      (chunk) => {
        receivedChunks.push(chunk);
      },
      controller.signal
    );

    // Cancel after a short delay
    setTimeout(() => controller.abort(), 50);

    await expect(promise).rejects.toThrow('Request aborted by client');
    expect(await mockProvider.isHealthy()).toBe(true);
  });

  it('retries on transient failure', async () => {
    let callCount = 0;

    // Override translateStream to simulate transient failure
    const originalTranslateStream = mockProvider.translateStream.bind(mockProvider);
    mockProvider.translateStream = async (
      request: TranslationRequest,
      onChunk: (chunk: StreamingChunk) => void,
      signal?: AbortSignal
    ) => {
      callCount++;
      if (callCount < 3) {
        throw new Error('Temporary failure');
      }
      return originalTranslateStream(request, onChunk, signal);
    };

    mockProvider.setStreamDelay(5);
    mockProvider.setCustomResponse('const x = 1;');

    const request = {
      sourceCode: 'x = 1',
      sourceLanguage: 'python',
      targetLanguage: 'javascript',
      model: 'mock-model-1',
    };

    const receivedChunks: StreamingChunk[] = [];

    const response = await service.translateStream(request, (chunk) => {
      receivedChunks.push(chunk);
    });

    expect(callCount).toBe(3);
    expect(response.translatedCode).toBe('const x = 1;');
    expect(receivedChunks.some((c) => c.type === 'error')).toBe(true);
    expect(receivedChunks.some((c) => c.type === 'done')).toBe(true);
  });

  it('throws when all retries exhausted', async () => {
    mockProvider.setShouldFail(true);

    const request = {
      sourceCode: 'x = 1',
      sourceLanguage: 'python',
      targetLanguage: 'javascript',
      model: 'mock-model-1',
    };

    const receivedChunks: StreamingChunk[] = [];

    await expect(
      service.translateStream(request, (chunk) => {
        receivedChunks.push(chunk);
      })
    ).rejects.toThrow('Mock provider simulated failure');

    expect(receivedChunks.filter((c) => c.type === 'error').length).toBe(2);
  });

  it('throws when no provider configured', async () => {
    const emptyService = new TranslationService();

    const request = {
      sourceCode: 'x = 1',
      sourceLanguage: 'python',
      targetLanguage: 'javascript',
      model: 'mock-model-1',
    };

    await expect(emptyService.translateStream(request, () => {})).rejects.toThrow(
      'No translation provider configured'
    );
  });

  it('passes abort signal through to provider', async () => {
    mockProvider.setStreamDelay(200);
    mockProvider.setCustomResponse('const x = 1;');

    const request = {
      sourceCode: 'x = 1',
      sourceLanguage: 'python',
      targetLanguage: 'javascript',
      model: 'mock-model-1',
    };

    const controller = new AbortController();
    const receivedChunks: StreamingChunk[] = [];

    const promise = service.translateStream(
      request,
      (chunk) => {
        receivedChunks.push(chunk);
      },
      controller.signal
    );

    setTimeout(() => controller.abort(), 30);

    await expect(promise).rejects.toThrow();
    expect(receivedChunks.length).toBeLessThan(10); // Should not complete fully
  });
});
