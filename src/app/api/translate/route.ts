import { NextRequest, NextResponse } from 'next/server';
import { validateTranslationRequest } from '@/lib/validation/schema';
import { translationService } from '@/lib/api/translation-service';
import { rateLimit, getClientIp } from '@/lib/api/rate-limiter';

const OAUTH_TOKEN_COOKIE = 'code_canvas_openrouter_token';

export async function POST(req: NextRequest) {
  const { signal } = req;

  // Rate limiting based on client IP
  const clientIp = getClientIp(req);
  const rateLimitInfo = rateLimit(clientIp);

  if (!rateLimitInfo.allowed) {
    return NextResponse.json(
      {
        error: 'Rate limit exceeded',
        code: 'rate_limited',
        message: 'Too many requests. Please wait before sending more translations.',
        retryAfter: Math.ceil((rateLimitInfo.resetTime - Date.now()) / 1000),
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil((rateLimitInfo.resetTime - Date.now()) / 1000)),
        },
      }
    );
  }

  const body = await req.json();

  const validation = validateTranslationRequest(body);
  if (!validation.success) {
    return NextResponse.json(
      {
        error: 'Validation failed',
        details: validation.errors,
      },
      { status: 400 }
    );
  }

  const { apiKey, ...translationRequest } = validation.data;

  // Check for OAuth token cookie first
  const oauthToken = req.cookies.get(OAUTH_TOKEN_COOKIE)?.value;

  if (oauthToken) {
    translationService.setOpenRouterOAuthToken(oauthToken);
  } else if (apiKey) {
    translationService.setOpenRouterApiKey(apiKey);
  } else {
    return NextResponse.json(
      {
        error: 'Authentication required',
        code: 'missing_auth',
        message: 'Please provide an API key or connect with OpenRouter.',
      },
      { status: 401 }
    );
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();

      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      let cancelled = false;

      signal.addEventListener('abort', () => {
        cancelled = true;
        controller.close();
      });

      try {
        await translationService.translateStream(
          translationRequest,
          (chunk) => {
            if (cancelled) return;
            send(chunk);
          },
          signal
        );

        if (!cancelled) {
          send(JSON.stringify({ type: 'complete' }));
          controller.close();
        }
      } catch (err) {
        if (!cancelled) {
          const mappedError =
            err instanceof Error &&
            (err as Error & { status?: number; code?: string; retryAfter?: number }).status
              ? {
                  status: (err as Error & { status?: number }).status!,
                  code: (err as Error & { code?: string }).code,
                  message: err.message,
                  retryAfter: (err as Error & { retryAfter?: number }).retryAfter,
                }
              : {
                  status: 500,
                  code: 'internal_error',
                  message: err instanceof Error ? err.message : 'Stream error',
                };

          send(JSON.stringify({ type: 'error', error: mappedError }));
          controller.close();
        }
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-RateLimit-Remaining': String(rateLimitInfo.remaining),
      'X-RateLimit-Reset': String(rateLimitInfo.resetTime),
    },
  });
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to translate code.' },
    { status: 405 }
  );
}

export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to translate code.' },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to translate code.' },
    { status: 405 }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to translate code.' },
    { status: 405 }
  );
}

export async function HEAD() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to translate code.' },
    { status: 405 }
  );
}
