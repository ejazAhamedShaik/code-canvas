import { parseTranslationResponse, extractCodeFromResponse } from '../response-parser';

describe('parseTranslationResponse', () => {
  it('returns clean code when no markdown or extra text', () => {
    const input = 'def add(a, b):\n    return a + b';
    const result = parseTranslationResponse(input);

    expect(result.code).toBe('def add(a, b):\n    return a + b');
    expect(result.hadMarkdown).toBe(false);
    expect(result.hadExtraText).toBe(false);
    expect(result.cleanedLength).toBe(result.originalLength);
  });

  it('strips markdown code fences', () => {
    const input = '```python\ndef add(a, b):\n    return a + b\n```';
    const result = parseTranslationResponse(input);

    expect(result.code).toBe('def add(a, b):\n    return a + b');
    expect(result.hadMarkdown).toBe(true);
    expect(result.code).not.toContain('```');
  });

  it('strips markdown fences with language hint', () => {
    const input =
      '```typescript\nfunction add(a: number, b: number): number {\n  return a + b;\n}\n```';
    const result = parseTranslationResponse(input);

    expect(result.code).toBe('function add(a: number, b: number): number {\n  return a + b;\n}');
    expect(result.hadMarkdown).toBe(true);
  });

  it('strips leading conversational text', () => {
    const input = 'Here is the translated code:\n\ndef add(a, b):\n    return a + b\n';
    const result = parseTranslationResponse(input);

    expect(result.code).toBe('def add(a, b):\n    return a + b');
    expect(result.hadExtraText).toBe(true);
  });

  it('strips trailing conversational text', () => {
    const input = 'def add(a, b):\n    return a + b\n\nHope that helps!';
    const result = parseTranslationResponse(input);

    expect(result.code).toBe('def add(a, b):\n    return a + b');
    expect(result.hadExtraText).toBe(true);
  });

  it('strips both markdown and extra text', () => {
    const input = `Sure! Here is the translated Python code:

\`\`\`python
def add(a, b):
    return a + b
\`\`\`

Hope that helps!`;
    const result = parseTranslationResponse(input);

    expect(result.code).toBe('def add(a, b):\n    return a + b');
    expect(result.hadMarkdown).toBe(true);
    expect(result.hadExtraText).toBe(true);
  });

  it('strips various leading phrases', () => {
    const phrases = [
      'Sure, here is the code:',
      'Certainly, the translation is:',
      'Of course, here you go:',
      'Absolutely, here is the result:',
    ];

    for (const phrase of phrases) {
      const input = `${phrase}\n\ndef foo():\n    pass\n`;
      const result = parseTranslationResponse(input);
      expect(result.code).toBe('def foo():\n    pass');
      expect(result.hadExtraText).toBe(true);
    }
  });

  it('handles empty input', () => {
    const result = parseTranslationResponse('');

    expect(result.code).toBe('');
    expect(result.hadMarkdown).toBe(false);
    expect(result.hadExtraText).toBe(false);
    expect(result.originalLength).toBe(0);
    expect(result.cleanedLength).toBe(0);
  });

  it('handles whitespace-only input', () => {
    const result = parseTranslationResponse('   \n\n  ');

    expect(result.code).toBe('');
    expect(result.cleanedLength).toBe(0);
  });

  it('preserves code indentation and structure', () => {
    const input =
      '```python\nclass Calculator:\n    def add(self, a, b):\n        return a + b\n\n    def multiply(self, a, b):\n        return a * b\n```';
    const result = parseTranslationResponse(input);

    expect(result.code).toContain('class Calculator:');
    expect(result.code).toContain('    def add(self, a, b):');
    expect(result.code).toContain('        return a + b');
    expect(result.code).toContain('    def multiply(self, a, b):');
    expect(result.code).toContain('        return a * b');
  });

  it('calculates correct lengths', () => {
    const input = '```python\nx = 1\n```';
    const result = parseTranslationResponse(input);

    expect(result.originalLength).toBe(input.length);
    expect(result.cleanedLength).toBe('x = 1'.length);
    expect(result.cleanedLength).toBeLessThan(result.originalLength);
  });
});

describe('extractCodeFromResponse', () => {
  it('returns only the code portion', () => {
    const input = 'Here is the code:\n```python\nx = 42\n```\nHope that helps!';
    const code = extractCodeFromResponse(input);

    expect(code).toBe('x = 42');
  });

  it('returns empty string for empty input', () => {
    expect(extractCodeFromResponse('')).toBe('');
  });
});
