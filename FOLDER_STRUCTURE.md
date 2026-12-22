# Code Canvas - Folder Structure

```
src/
├── app/
│   ├── api/
│   │   ├── translate/      # POST /api/translate - Code translation endpoint
│   │   ├── execute/        # POST /api/execute - Code execution endpoint
│   │   └── models/         # GET /api/models - Available models from OpenRouter/NVIDIA
│   ├── dashboard/          # Protected dashboard routes (requires API key)
│   │   ├── translate/      # Single model translation page
│   │   ├── compare/        # Multi-model comparison page
│   │   └── history/        # Translation history page
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Landing page
│   └── globals.css         # Global styles
│
├── components/
│   ├── editor/             # Monaco editor components
│   │   ├── CodeEditor.tsx          # Main editor wrapper
│   │   ├── EditorTabs.tsx          # Tabbed editor for multiple files
│   │   ├── LanguageSelector.tsx    # Language picker (JS/TS/Python)
│   │   └── ThemeToggle.tsx         # Editor theme switcher
│   ├── ui/                 # Reusable UI primitives
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Select.tsx
│   │   ├── Card.tsx
│   │   ├── Modal.tsx
│   │   ├── Toast.tsx
│   │   ├── Spinner.tsx
│   │   └── Tooltip.tsx
│   ├── layout/             # Layout components
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   ├── Footer.tsx
│   │   └── ApiKeyProvider.tsx      # API key context provider
│   ├── translation/        # Translation-specific components
│   │   ├── TranslationPanel.tsx    # Input/Output panels
│   │   ├── ModelSelector.tsx       # Model picker dropdown
│   │   ├── TranslationControls.tsx # Translate/Clear/Copy buttons
│   │   └── StreamingOutput.tsx     # Streaming response display
│   └── comparison/         # Model comparison components
│       ├── ComparisonGrid.tsx      # Side-by-side model outputs
│       ├── DiffView.tsx            # Diff visualization
│       ├── ModelCard.tsx           # Individual model result card
│       └── ComparisonToolbar.tsx   # Run all/Export/Share controls
│
├── hooks/
│   ├── useTranslation.ts   # Translation mutation & state
│   ├── useExecution.ts     # Code execution hook
│   ├── useModels.ts        # Fetch available models
│   ├── useApiKey.ts        # API key management
│   ├── useHistory.ts       # Translation history
│   ├── useDebounce.ts      # Debounce utility
│   └── useLocalStorage.ts  # LocalStorage sync
│
├── lib/
│   ├── api/
│   │   ├── openrouter.ts   # OpenRouter API client
│   │   ├── nvidia.ts       # NVIDIA API client
│   │   └── execution.ts    # Code execution service (Pyodide/WASM)
│   ├── utils/
│   │   ├── language.ts     # Language detection/helpers
│   │   ├── formatting.ts   # Code formatting (Prettier/Black)
│   │   ├── diff.ts         # Diff computation
│   │   └── streaming.ts    # Stream parsing utilities
│   └── validation/
│       ├── apiKey.ts       # API key validation
│       ├── code.ts         # Code validation/sanitization
│       └── schema.ts       # Zod schemas for API
│
├── types/
│   ├── api.ts              # API request/response types
│   ├── models.ts           # Model metadata types
│   ├── translation.ts      # Translation job types
│   ├── execution.ts        # Code execution types
│   └── ui.ts               # Component prop types
│
└── styles/
    ├── editor.css          # Monaco editor overrides
    ├── animations.css      # Keyframe animations
    └── scrollbar.css       # Custom scrollbar styles
```

## Route Structure

| Route                  | Description                                    |
| ---------------------- | ---------------------------------------------- |
| `/`                    | Landing page - API key entry, feature overview |
| `/dashboard/translate` | Single-model translation workspace             |
| `/dashboard/compare`   | Multi-model comparison workspace               |
| `/dashboard/history`   | Past translations with search/filter           |

## API Endpoints

| Endpoint         | Method | Description                            |
| ---------------- | ------ | -------------------------------------- |
| `/api/translate` | POST   | Translate code between languages       |
| `/api/execute`   | POST   | Execute code in sandbox (Pyodite/WASM) |
| `/api/models`    | GET    | List available models from providers   |

## Key Features by Folder

- **editor/**: Monaco setup, language config, theme handling
- **translation/**: Single model workflow - input, model select, output
- **comparison/**: Multi-model parallel execution, diff view, ranking
- **lib/api/**: Provider-specific clients with unified interface
- **lib/execution**: Client-side Python (Pyodite) + Node.js (WASM) runners
- **hooks/**: React Query for server state, local state for UI
