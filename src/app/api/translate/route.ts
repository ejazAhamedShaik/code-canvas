import { NextRequest, NextResponse } from 'next/server';
import { validateTranslationRequest } from '@/lib/validation/schema';
import { translationService } from '@/lib/api/translation-service';

export async function POST(req: NextRequest) {
  const { signal } = req;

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

  translationService.setOpenRouterApiKey(apiKey);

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
          const errorMessage = err instanceof Error ? err.message : 'Stream error';
          send(JSON.stringify({ type: 'error', error: errorMessage }));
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
