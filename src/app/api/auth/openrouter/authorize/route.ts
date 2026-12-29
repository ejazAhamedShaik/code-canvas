import { NextResponse } from 'next/server';
import { buildAuthorizeUrl, generateCodeChallenge, generateCodeVerifier } from '@/lib/api/oauth';

const STATE_COOKIE = 'code_canvas_oauth_state';
const CODE_VERIFIER_COOKIE = 'code_canvas_code_verifier';

export async function GET() {
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  const state = generateCodeVerifier();

  const response = NextResponse.redirect(buildAuthorizeUrl(codeChallenge, state));

  response.cookies.set(CODE_VERIFIER_COOKIE, codeVerifier, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 10 * 60,
  });

  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 10 * 60,
  });

  return response;
}
