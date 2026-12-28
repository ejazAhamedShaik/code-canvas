export interface MappedError {
  status: number;
  code: string;
  message: string;
  retryAfter?: number;
}

export function mapProviderError(
  status: number,
  message?: string,
  retryAfter?: number
): MappedError {
  switch (status) {
    case 400:
      return {
        status: 400,
        code: 'invalid_request',
        message: message || 'Invalid request to the AI provider.',
      };
    case 401:
      return {
        status: 401,
        code: 'invalid_api_key',
        message:
          message ||
          'Invalid API key. Please check your OpenRouter or NVIDIA API key and try again.',
      };
    case 403:
      return {
        status: 403,
        code: 'forbidden',
        message:
          message || 'Access forbidden. Your API key may not have permission to use this model.',
      };
    case 404:
      return {
        status: 404,
        code: 'model_not_found',
        message: message || 'The requested model was not found.',
      };
    case 422:
      return {
        status: 422,
        code: 'validation_error',
        message: message || 'Request validation failed.',
      };
    case 429:
      return {
        status: 429,
        code: 'rate_limited',
        message: message || 'Rate limit exceeded. Please wait before sending more requests.',
        retryAfter,
      };
    case 500:
      return {
        status: 500,
        code: 'provider_error',
        message: message || 'The AI provider encountered an internal error.',
      };
    case 502:
    case 503:
    case 504:
      return {
        status,
        code: 'provider_unavailable',
        message: message || 'The AI provider is temporarily unavailable.',
      };
    default:
      return {
        status,
        code: 'unknown_error',
        message: message || `Unexpected error from the AI provider (status ${status}).`,
      };
  }
}

export function mapProviderErrorFromResponse(response: Response): {
  mappedError: MappedError;
  body?: unknown;
} {
  const mappedError = mapProviderError(
    response.status,
    undefined,
    response.headers.get('retry-after')
      ? parseInt(response.headers.get('retry-after')!, 10)
      : undefined
  );

  return { mappedError };
}
