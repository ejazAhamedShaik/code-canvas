import {
  buildAuthorizeUrl,
  exchangeCodeForToken,
  generateCodeChallenge,
  generateCodeVerifier,
} from '../oauth';

describe('OAuth PKCE', () => {
  describe('generateCodeVerifier', () => {
    it('generates a non-empty string', () => {
      const verifier = generateCodeVerifier();
      expect(verifier.length).toBeGreaterThan(0);
    });

    it('generates a different verifier each time', () => {
      const v1 = generateCodeVerifier();
      const v2 = generateCodeVerifier();
      expect(v1).not.toBe(v2);
    });

    it('contains only URL-safe characters', () => {
      const verifier = generateCodeVerifier();
      expect(/^[A-Za-z0-9\-_.]+$/.test(verifier)).toBe(true);
    });
  });

  describe('generateCodeChallenge', () => {
    it('generates a non-empty string', async () => {
      const verifier = generateCodeVerifier();
      const challenge = await generateCodeChallenge(verifier);
      expect(challenge.length).toBeGreaterThan(0);
    });

    it('generates a different challenge for different verifiers', async () => {
      const v1 = generateCodeVerifier();
      const v2 = generateCodeVerifier();
      const c1 = await generateCodeChallenge(v1);
      const c2 = await generateCodeChallenge(v2);
      expect(c1).not.toBe(c2);
    });
  });

  describe('buildAuthorizeUrl', () => {
    it('builds a URL with all required parameters', () => {
      const codeChallenge = 'test_challenge';
      const state = 'test_state';
      const url = buildAuthorizeUrl(codeChallenge, state);

      expect(url).toContain('openrouter.ai/auth');
      expect(url).toContain(
        `callback_url=http%3A%2F%2Flocalhost%3A3000%2Fapi%2Fauth%2Fopenrouter%2Fcallback`
      );
      expect(url).toContain(`code_challenge=${codeChallenge}`);
      expect(url).toContain('code_challenge_method=S256');
      expect(url).toContain(`state=${state}`);
    });
  });

  describe('exchangeCodeForToken', () => {
    it('exchanges code for token successfully', async () => {
      // Mock the fetch
      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({
          access_token: 'test_access_token',
          refresh_token: 'test_refresh_token',
          expires_in: 3600,
        }),
      } as any);

      const result = await exchangeCodeForToken('test_code', 'test_verifier');

      expect(result.access_token).toBe('test_access_token');
      expect(result.refresh_token).toBe('test_refresh_token');
      expect(result.expires_in).toBe(3600);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://openrouter.ai/auth/token',
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        })
      );

      global.fetch = originalFetch;
    });

    it('throws on token exchange failure', async () => {
      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        text: jest.fn().mockResolvedValue('Invalid code'),
      } as any);

      await expect(exchangeCodeForToken('bad_code', 'test_verifier')).rejects.toThrow(
        'Token exchange failed'
      );

      global.fetch = originalFetch;
    });
  });
});
