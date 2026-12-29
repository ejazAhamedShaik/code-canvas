const OPENROUTER_AUTH_URL = 'https://openrouter.ai/auth';
const OPENROUTER_TOKEN_URL = 'https://openrouter.ai/auth/token';
const OPENROUTER_CALLBACK_URL = 'http://localhost:3000/api/auth/openrouter/callback';

export function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function generateCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function buildAuthorizeUrl(codeChallenge: string, state: string): string {
  const params = new URLSearchParams({
    callback_url: OPENROUTER_CALLBACK_URL,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state,
  });
  return `${OPENROUTER_AUTH_URL}?${params.toString()}`;
}

export async function exchangeCodeForToken(
  code: string,
  codeVerifier: string
): Promise<{ access_token: string; refresh_token?: string; expires_in?: number }> {
  const body = new URLSearchParams({
    code,
    code_verifier: codeVerifier,
    callback_url: OPENROUTER_CALLBACK_URL,
  });

  const response = await fetch(OPENROUTER_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Token exchange failed: ${errorText}`);
  }

  return response.json();
}

export { OPENROUTER_CALLBACK_URL, OPENROUTER_AUTH_URL, OPENROUTER_TOKEN_URL };
