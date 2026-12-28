import { NextRequest, NextResponse } from 'next/server';
import { validateTranslationRequest } from '@/lib/validation/schema';
import { translationService } from '@/lib/api/translation-service';

export async function POST(req: NextRequest) {
  try {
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

    const response = await translationService.translate(translationRequest);

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message.includes('API key not configured')) {
        return NextResponse.json(
          { error: 'Authentication failed', details: [err.message] },
          { status: 401 }
        );
      }
      if (err.message.includes('No translation provider configured')) {
        return NextResponse.json(
          { error: 'Configuration error', details: [err.message] },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { error: 'Translation failed', details: [err.message] },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: 'Translation failed', details: ['An unknown error occurred'] },
      { status: 500 }
    );
  }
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
