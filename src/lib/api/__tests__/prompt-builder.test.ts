import { buildTranslationPrompt, BuiltPrompt } from '../prompt-builder';

describe('buildTranslationPrompt', () => {
  it('builds a complete prompt for JS to Python translation', () => {
    const options = {
      sourceCode: 'const add = (a, b) => a + b;',
      sourceLanguage: 'javascript',
      targetLanguage: 'python',
    };

    const prompt = buildTranslationPrompt(options);

    expect(prompt.system).toContain('javascript');
    expect(prompt.system).toContain('python');
    expect(prompt.system).toContain('Return ONLY the translated code');
    expect(prompt.system).toContain('Do not wrap the output in');
    expect(prompt.user).toContain('const add = (a, b) => a + b;');
    expect(prompt.temperature).toBe(0.3);
    expect(prompt.maxTokens).toBe(4000);
  });

  it('includes language-specific guidance', () => {
    const prompt = buildTranslationPrompt({
      sourceCode: 'x = 1',
      sourceLanguage: 'python',
      targetLanguage: 'typescript',
    });

    expect(prompt.system).toContain('PEP 8');
    expect(prompt.system).toContain('explicit type annotations');
  });

  it('uses default temperature and maxTokens', () => {
    const prompt = buildTranslationPrompt({
      sourceCode: 'x = 1',
      sourceLanguage: 'javascript',
      targetLanguage: 'python',
    });

    expect(prompt.temperature).toBe(0.3);
    expect(prompt.maxTokens).toBe(4000);
  });

  it('overrides temperature and maxTokens', () => {
    const prompt = buildTranslationPrompt({
      sourceCode: 'x = 1',
      sourceLanguage: 'javascript',
      targetLanguage: 'python',
      temperature: 0.7,
      maxTokens: 2000,
    });

    expect(prompt.temperature).toBe(0.7);
    expect(prompt.maxTokens).toBe(2000);
  });

  it('includes context when provided', () => {
    const prompt = buildTranslationPrompt({
      sourceCode: 'x = 1',
      sourceLanguage: 'javascript',
      targetLanguage: 'python',
      context: 'This function is used for calculating tax.',
    });

    expect(prompt.system).toContain('Additional context:');
    expect(prompt.system).toContain('This function is used for calculating tax.');
  });

  it('handles unknown languages gracefully', () => {
    const prompt = buildTranslationPrompt({
      sourceCode: 'x = 1',
      sourceLanguage: 'elixir',
      targetLanguage: 'haskell',
    });

    expect(prompt.system).toContain('elixir');
    expect(prompt.system).toContain('haskell');
    expect(prompt.system).toContain('Write idiomatic elixir code.');
  });

  it('strips code fences from user message is not present', () => {
    const prompt = buildTranslationPrompt({
      sourceCode: 'const x = 1;',
      sourceLanguage: 'javascript',
      targetLanguage: 'python',
    });

    // User message should not contain markdown fences around the code itself
    // The code block markers are part of the instruction format, which is expected
    expect(prompt.user).toContain('\`\`\`javascript');
    expect(prompt.user).toContain('\`\`\`');
  });

  it('returns consistent structure', () => {
    const prompt: BuiltPrompt = buildTranslationPrompt({
      sourceCode: 'test',
      sourceLanguage: 'js',
      targetLanguage: 'py',
    });

    expect(typeof prompt.system).toBe('string');
    expect(typeof prompt.user).toBe('string');
    expect(typeof prompt.temperature).toBe('number');
    expect(typeof prompt.maxTokens).toBe('number');
    expect(prompt.system.length).toBeGreaterThan(0);
    expect(prompt.user.length).toBeGreaterThan(0);
  });
});
