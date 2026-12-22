export type SupportedLanguage = 'javascript' | 'typescript' | 'python';

export function detectLanguage(code: string): SupportedLanguage | 'unknown' {
  const trimmed = code.trim();

  if (!trimmed) return 'unknown';

  const tsPatterns = [
    /\b(interface|type|enum)\s+\w+/,
    /:\s*(string|number|boolean|object|any|unknown|never)\b/,
    /<\w+>/,
    /as\s+(string|number|boolean|object|any)\b/,
  ];

  const pyPatterns = [
    /^\s*def\s+\w+\s*\(/m,
    /^\s*class\s+\w+/m,
    /^\s*import\s+\w+/m,
    /^\s*from\s+\w+\s+import/m,
    /print\s*\(/,
    /^\s*async\s+def/m,
    /^\s*\w+\s*=\s*[^=]/,
  ];

  const jsPatterns = [
    /\b(const|let|var)\s+\w+\s*=/,
    /console\.(log|error|warn)/,
    /=>\s*{/,
    /require\s*\(/,
    /module\.exports/,
  ];

  if (tsPatterns.some((p) => p.test(trimmed))) return 'typescript';
  if (pyPatterns.some((p) => p.test(trimmed))) return 'python';
  if (jsPatterns.some((p) => p.test(trimmed))) return 'javascript';

  return 'unknown';
}

export function getLanguageExtension(language: string): string {
  const extensions: Record<string, string> = {
    javascript: '.js',
    typescript: '.ts',
    python: '.py',
  };
  return extensions[language] || '.txt';
}
