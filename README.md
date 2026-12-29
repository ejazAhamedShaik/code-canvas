# Code Canvas

Code Canvas is a web app where users bring an OpenRouter or NVIDIA API key, translate code between programming languages, compare models, verify output, and persist translation history.

## Features

| Feature                    | Description                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Code Translation**       | Translate between JavaScript, TypeScript, Python, and more using OpenRouter or NVIDIA models                                   |
| **Provider Adapters**      | Pluggable adapter pattern — OpenRouter and NVIDIA adapters implement a shared interface                                        |
| **API Keys**               | Users bring their own OpenRouter or NVIDIA API key via the UI; memory by default, opt-in to persist across refresh             |
| **Example Translations**   | Pre-built example translations available without an API key — try before you sign in                                           |
| **Model Comparison**       | Run two models side by side with independent translation — one failure does not stop the other                                 |
| **Monaco Editor**          | Full-featured code editor with syntax highlighting for multiple languages                                                      |
| **Translation History**    | Persist translations to IndexedDB via Dexie — survives page refresh                                                            |
| **Settings Persistence**   | Model selection, theme, font size, and auto-save preferences stored locally; API keys memory-only unless "Remember" is enabled |
| **Import/Export**          | Export translation history to JSON; import back on a clean browser                                                             |
| **Storage Error Handling** | Graceful degradation when IndexedDB quota is exceeded or access is blocked                                                     |
| **Prompt Builder**         | Language-aware system prompts with target-language idioms and strict output constraints                                        |
| **Response Parser**        | Strips markdown code fences and conversational filler from model responses                                                     |

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Editor**: Monaco Editor (`@monaco-editor/react`)
- **Database**: IndexedDB via Dexie.js
- **Testing**: Jest + React Testing Library (unit), Playwright (E2E)
- **Linting/Formatting**: ESLint + Prettier with Tailwind plugin

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── translate/      # POST — translate code between languages
│   │   ├── execute/        # POST — execute code in sandbox
│   │   └── models/         # GET — list available models
│   └── dashboard/
│       ├── translate/      # Single-model translation workspace
│       ├── compare/        # Multi-model comparison workspace
│       └── history/        # Translation history with search/filter
├── components/
│   ├── editor/             # Monaco editor, tabs, language selector, theme
│   ├── ui/                 # Reusable primitives (Button, Input, Card, Modal, etc.)
│   ├── layout/             # Header, Sidebar, Footer, ApiKeyProvider
│   ├── translation/        # Translation panels, model selector, controls, streaming
│   ├── comparison/         # Comparison grid, diff view, model cards, toolbar
│   ├── settings/           # Settings panel (API keys, model, theme, font size)
│   └── history/            # History panel, import/export
├── hooks/
│   ├── useTranslation.ts   # Translation mutation & state
│   ├── useTranslationHistory.ts  # History CRUD + export/import
│   ├── useSettings.ts      # Settings CRUD + storage error handling
│   ├── useExecution.ts     # Code execution
│   ├── useModels.ts        # Fetch available models
│   ├── useApiKey.ts        # API key management
│   └── useHistory.ts       # Translation history
├── lib/
│   ├── api/
│   │   ├── providers/
│   │   │   ├── provider.ts     # ProviderAdapter interface
│   │   │   ├── openrouter.ts   # OpenRouter adapter
│   │   │   ├── nvidia.ts       # NVIDIA adapter
│   │   │   ├── mock.ts         # Mock adapter for testing
│   │   │   └── index.ts        # Provider factory
│   │   ├── prompt-builder.ts   # Language-aware system prompts
│   │   ├── response-parser.ts  # Markdown/extra-text stripping
│   │   ├── translation-service.ts  # Translation orchestration
│   │   └── openrouter.ts   # OpenRouter API client
│   ├── db/
│   │   ├── index.ts            # Dexie schema (translations, apiKeys, settings)
│   │   ├── storage-errors.ts   # Quota/permission error classification
│   │   └── storage-errors.ts   # withStorage() fault-tolerant wrapper
│   ├── utils/            # Language detection, formatting, diff, streaming
│   └── validation/       # API key, code, Zod schemas
├── hooks/                # React hooks for data and UI state
├── types/                # TypeScript type definitions
├── styles/               # Editor overrides, animations, scrollbars
└── __tests__/            # Jest unit tests
```

## API Routes

| Endpoint         | Method | Description                                           |
| ---------------- | ------ | ----------------------------------------------------- |
| `/api/translate` | POST   | Translate code between languages via provider adapter |
| `/api/execute`   | POST   | Execute code in sandbox (Pyodide/WASM)                |
| `/api/models`    | GET    | List available models from configured provider        |

### Translate Request Body

| Field            | Type   | Required | Description                                            |
| ---------------- | ------ | -------- | ------------------------------------------------------ |
| `sourceCode`     | string | Yes      | Code to translate (max 50 KB)                          |
| `sourceLanguage` | string | Yes      | Source language (javascript, typescript, python, etc.) |
| `targetLanguage` | string | Yes      | Target language                                        |
| `model`          | string | Yes      | Model ID (e.g., `anthropic/claude-3.5-sonnet`)         |
| `temperature`    | number | No       | Sampling temperature 0-2 (default: 0.3)                |
| `maxTokens`      | number | No       | Max output tokens (default: 4000)                      |
| `apiKey`         | string | Yes      | Provider API key                                       |

### Validation Rules

- `sourceCode`: 1-50,000 characters
- `sourceLanguage` / `targetLanguage`: Must be a supported language
- `model`: Non-empty string
- `temperature`: 0-2
- `maxTokens`: Positive integer

### Error Responses

| Status      | Code                   | Meaning                                        |
| ----------- | ---------------------- | ---------------------------------------------- |
| 400         | `invalid_request`      | Validation failed — see `details` array        |
| 401         | `invalid_api_key`      | Invalid or missing API key                     |
| 403         | `forbidden`            | API key lacks permission for this model        |
| 404         | `model_not_found`      | The requested model does not exist             |
| 422         | `validation_error`     | Provider request validation failed             |
| 429         | `rate_limited`         | Rate limit exceeded — see `Retry-After` header |
| 500         | `provider_error`       | AI provider internal error                     |
| 502/503/504 | `provider_unavailable` | Provider temporarily unavailable               |
| 405         | `method_not_allowed`   | Only POST accepted                             |

Error responses include a `code` field for programmatic handling and a `message` field for display.

### OpenRouter OAuth (PKCE)

Users can connect to OpenRouter without pasting an API key by using OAuth PKCE:

1. Click **"Connect with OpenRouter"** on the translation page
2. You're redirected to OpenRouter to authorize Code Canvas
3. OpenRouter redirects back with an authorization code
4. The callback exchanges the code for an access token (stored in an httpOnly cookie)
5. The translate endpoint uses the OAuth token automatically — no API key needed

OAuth routes:

| Endpoint                         | Method | Description                                      |
| -------------------------------- | ------ | ------------------------------------------------ |
| `/api/auth/openrouter/authorize` | GET    | Initiates OAuth PKCE flow                        |
| `/api/auth/openrouter/callback`  | GET    | Handles OAuth callback, exchanges code for token |

### Rate Limiting

The translate endpoint is rate limited to **30 requests per minute per IP address**. Rate limit headers are included in SSE responses:

- `X-RateLimit-Remaining`: Requests left in the current window
- `X-RateLimit-Reset`: Unix timestamp when the window resets

When rate limited, the response includes a `Retry-After` header with seconds until the window resets, and SSE streams an `{"type":"error","error":{"code":"rate_limited",...}}` chunk.

### Streaming Responses

The `/api/translate` endpoint supports streaming via Server-Sent Events (SSE). Set `Accept: text/event-stream` to receive translation chunks as they arrive:

```
POST /api/translate
Content-Type: application/json
Accept: text/event-stream

{
  "sourceCode": "const add = (a, b) => a + b;",
  "sourceLanguage": "javascript",
  "targetLanguage": "python",
  "model": "anthropic/claude-3.5-sonnet",
  "apiKey": "sk-or-..."
}
```

Response stream:

```
data: {"type":"chunk","content":"def ","fullCode":"def "}
data: {"type":"chunk","content":"add","fullCode":"def add"}
data: {"type":"chunk","content":"(a, b):","fullCode":"def add(a, b):"}
data: {"type":"done","fullCode":"def add(a, b):\n    return a + b"}
data: {"type":"complete"}
```

### Cancel

Clients can cancel an in-flight stream by aborting the underlying fetch request:

```javascript
const controller = new AbortController();
const response = await fetch('/api/translate', {
  method: 'POST',
  body: JSON.stringify(request),
  signal: controller.signal,
});

// Cancel after 5 seconds
setTimeout(() => controller.abort(), 5000);
```

When cancelled, the upstream provider request is terminated immediately and the stream closes.

### Retry

Transient failures are automatically retried with exponential backoff (up to 3 attempts, starting at 1s, doubling each time). Retry events are streamed as `{"type":"error","error":"..."}` chunks before the next attempt.

## Provider Adapters

Code Canvas uses a pluggable provider pattern. Each provider implements `ProviderAdapter`:

```typescript
interface ProviderAdapter {
  readonly providerName: string;
  translate(request: TranslationRequest): Promise<TranslationResponse>;
  translateStream(
    request: TranslationRequest,
    onChunk: (chunk: StreamingChunk) => void,
    signal?: AbortSignal
  ): Promise<TranslationResponse>;
  listModels(): Promise<ModelInfo[]>;
  validateApiKey(apiKey: string): Promise<boolean>;
  isHealthy(): Promise<boolean>;
}
```

### OpenRouter

- Endpoint: `https://openrouter.ai/api/v1`
- Auth: Bearer token in `Authorization` header
- Models: Claude, GPT, Llama, Gemini, etc.

### NVIDIA

- Endpoint: `https://integrate.api.nvidia.com/v1`
- Auth: Bearer token in `Authorization` header
- Models: Nemotron, Llama, etc.

### Usage

```typescript
import { createProvider } from '@/lib/api/providers';

const provider = createProvider('openrouter', apiKey);
const response = await provider.translate({
  sourceCode: 'const add = (a, b) => a + b;',
  sourceLanguage: 'javascript',
  targetLanguage: 'python',
  model: 'anthropic/claude-3.5-sonnet',
});
```

## Prompt Builder

Language-aware system prompts that include target-language idioms:

```typescript
import { buildTranslationPrompt } from '@/lib/api/prompt-builder';

const prompt = buildTranslationPrompt({
  sourceCode: 'const add = (a, b) => a + b;',
  sourceLanguage: 'javascript',
  targetLanguage: 'python',
  temperature: 0.3,
  maxTokens: 4000,
});
```

## Response Parser

Strips markdown code fences and conversational filler from model responses:

```typescript
import { extractCodeFromResponse } from '@/lib/api/response-parser';

const code = extractCodeFromResponse(rawModelResponse);
```

## Storage

IndexedDB (via Dexie) stores:

- **translations** — source/target code, languages, model, timestamp
- **apiKeys** — provider, key, name, timestamps
- **settings** — key-value pairs (API keys, model, theme, font size, auto-save)

Data persists across page refreshes. Export to JSON for backup or migration to another browser.

## Testing

| Command                   | Description                                        |
| ------------------------- | -------------------------------------------------- |
| `npm test`                | Run Jest unit tests                                |
| `npm run test:watch`      | Watch mode                                         |
| `npm run test:coverage`   | Coverage report                                    |
| `npm run test:e2e`        | Playwright E2E (Chromium, Firefox, WebKit, Mobile) |
| `npm run test:e2e:headed` | Headed browser mode                                |
| `npm run test:e2e:ui`     | Interactive UI mode                                |

## GitHub Actions

| Workflow             | Triggers                                                   |
| -------------------- | ---------------------------------------------------------- |
| `ci.yml`             | Push/PR to main — lint, typecheck, unit tests, build, E2E  |
| `deploy-preview.yml` | PR opened/sync — Vercel preview deployment                 |
| `release.yml`        | Tag push (v*) — GitHub Release + Vercel prod + npm publish |
| `dependabot.yml`     | Weekly — automated dependency updates                      |

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run lint
npm run lint

# Fix lint issues
npm run lint:fix

# Check formatting
npm run format:check

# Format code
npm run format

# Run unit tests
npm test

# Run E2E tests
npm run test:e2e

# Build for production
npm run build

# Start production server
npm start
```

## Environment Variables

| Variable             | Description                          | Required |
| -------------------- | ------------------------------------ | -------- |
| `OPENROUTER_API_KEY` | OpenRouter API key (or enter via UI) | No       |
| `NVIDIA_API_KEY`     | NVIDIA API key (or enter via UI)     | No       |
| `VERCEL_TOKEN`       | Vercel deployment token (CI only)    | CI       |
| `VERCEL_ORG_ID`      | Vercel organization ID (CI only)     | CI       |
| `VERCEL_PROJECT_ID`  | Vercel project ID (CI only)          | CI       |
| `NPM_TOKEN`          | npm publish token (release only)     | Release  |

## License

MIT
