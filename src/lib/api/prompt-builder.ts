export interface TranslationPromptOptions {
  sourceCode: string;
  sourceLanguage: string;
  targetLanguage: string;
  temperature?: number;
  maxTokens?: number;
  context?: string;
}

export interface BuiltPrompt {
  system: string;
  user: string;
  temperature: number;
  maxTokens: number;
}

const LANGUAGE_GUIDANCE: Record<string, string> = {
  javascript:
    'Use modern ES6+ syntax. Prefer const/let over var. Use arrow functions where appropriate.',
  typescript:
    'Use explicit type annotations. Define interfaces for object shapes. Use strict null checks.',
  python: 'Follow PEP 8. Use type hints. Prefer list comprehensions and built-in functions.',
  java: 'Use proper class structure. Follow Java naming conventions. Include necessary imports.',
  csharp:
    'Use proper namespace and class structure. Follow C# naming conventions. Use var where type is obvious.',
  go: 'Use idiomatic Go. Proper error handling. Follow Go naming conventions.',
  rust: 'Use idiomatic Rust. Proper error handling with Result/Option. Follow Rust naming conventions.',
  cpp: 'Use modern C++ (C++17 or later). Proper memory management. Include necessary headers.',
  php: 'Follow PSR standards. Use proper type declarations. Include opening PHP tag.',
  ruby: 'Follow Ruby style guide. Use idiomatic Ruby conventions.',
  swift: 'Use idiomatic Swift. Proper optionals handling. Follow Swift naming conventions.',
  kotlin: 'Use idiomatic Kotlin. Proper null safety. Follow Kotlin naming conventions.',
  sql: 'Use standard SQL. Proper table aliases. Include necessary JOIN clauses.',
  shell: 'Use POSIX-compliant shell syntax. Proper error handling. Include shebang line.',
  html: 'Use semantic HTML5. Proper accessibility attributes. Include DOCTYPE declaration.',
  css: 'Use modern CSS. Follow BEM naming conventions. Use CSS custom properties where appropriate.',
};

function getLanguageGuidance(language: string): string {
  return LANGUAGE_GUIDANCE[language.toLowerCase()] ?? `Write idiomatic ${language} code.`;
}

export function buildTranslationPrompt(options: TranslationPromptOptions): BuiltPrompt {
  const {
    sourceCode,
    sourceLanguage,
    targetLanguage,
    temperature = 0.3,
    maxTokens = 4000,
    context,
  } = options;

  const sourceGuidance = getLanguageGuidance(sourceLanguage);
  const targetGuidance = getLanguageGuidance(targetLanguage);

  const system = `You are an expert code translator. Your sole responsibility is to translate code from ${sourceLanguage} to ${targetLanguage}.

Source language (${sourceLanguage}) guidance:
${sourceGuidance}

Target language (${targetLanguage}) guidance:
${targetGuidance}

Strict requirements:
1. Preserve all functionality, logic, and edge cases exactly
2. Follow idiomatic conventions of the target language (${targetGuidance})
3. Include appropriate imports, type annotations, and language-specific boilerplate
4. Add concise comments only where translation logic is non-obvious
5. Handle language-specific differences (e.g., null vs undefined, async patterns, type systems)
6. Return ONLY the translated code - no markdown fences, no explanations, no intro/outro text
7. Do not wrap the output in \`\`\` code blocks
8. Do not add phrases like "Here is the translated code" or "Sure!"

${context ? `Additional context:\n${context}\n` : ''}`;

  const user = `Translate this ${sourceLanguage} code to ${targetLanguage}:

\`\`\`${sourceLanguage}
${sourceCode}
\`\`\``;

  return {
    system,
    user,
    temperature,
    maxTokens,
  };
}
