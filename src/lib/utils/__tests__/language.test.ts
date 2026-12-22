import { detectLanguage, getLanguageExtension } from '../language';

describe('language utilities', () => {
  describe('detectLanguage', () => {
    it('detects JavaScript', () => {
      expect(detectLanguage('const x = 1;')).toBe('javascript');
      expect(detectLanguage('let y = 2;')).toBe('javascript');
      expect(detectLanguage('console.log("hello");')).toBe('javascript');
    });

    it('detects TypeScript', () => {
      expect(detectLanguage('const x: number = 1;')).toBe('typescript');
      expect(detectLanguage('interface Foo { bar: string }')).toBe('typescript');
      expect(detectLanguage('type Baz = { qux: number }')).toBe('typescript');
    });

    it('detects Python', () => {
      expect(detectLanguage('x = 1')).toBe('python');
      expect(detectLanguage('def foo(): pass')).toBe('python');
      expect(detectLanguage('import os')).toBe('python');
      expect(detectLanguage('print("hello")')).toBe('python');
    });

    it('returns unknown for ambiguous code', () => {
      expect(detectLanguage('hello world')).toBe('unknown');
      expect(detectLanguage('')).toBe('unknown');
    });
  });

  describe('getLanguageExtension', () => {
    it('returns correct extensions', () => {
      expect(getLanguageExtension('javascript')).toBe('.js');
      expect(getLanguageExtension('typescript')).toBe('.ts');
      expect(getLanguageExtension('python')).toBe('.py');
    });

    it('returns .txt for unknown languages', () => {
      expect(getLanguageExtension('unknown')).toBe('.txt');
      expect(getLanguageExtension('rust')).toBe('.txt');
    });
  });
});
