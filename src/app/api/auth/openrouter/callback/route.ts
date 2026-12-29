import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForToken } from '@/lib/api/oauth';

const COOKIE_NAME = 'code_canvas_openrouter_token';
const CODE_VERIFIER_COOKIE = 'code_canvas_code_verifier';
const STATE_COOKIE = 'code_canvas_oauth_state';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.nextUrl);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      return NextResponse.redirect(`/dashboard/translate?oauth_error=${encodeURIComponent(error)}`);
    }

    if (!code || !state) {
      return NextResponse.redirect('/dashboard/translate?oauth_error=missing_params');
    }

    const codeVerifier = req.cookies.get(CODE_VERIFIER_COOKIE)?.value;

    const tokenData = await exchangeCodeForToken(code, codeVerifier || '');

    const response = NextResponse.redirect('/dashboard/translate?oauth_connected=1');

    response.cookies.set(COOKIE_NAME, tokenData.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: tokenData.expires_in || 3600 * 24 * 7,
    });
    response.cookies.delete(CODE_VERIFIER_COOKIE);
    response.cookies.delete(STATE_COOKIE);

    return response;
  } catch (err) {
    console.error('OAuth callback error:', err);
    const message = err instanceof Error ? err.message : 'Token exchange failed';
    return NextResponse.redirect(`/dashboard/translate?oauth_error=${encodeURIComponent(message)}`);
  }
}
