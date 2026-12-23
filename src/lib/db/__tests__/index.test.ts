import { db, type TranslationRecord } from '../index';

describe('Database schema and types', () => {
  test('TranslationRecord type is valid', () => {
    const record: TranslationRecord = {
      id: 1,
      sourceCode: 'const x = 1;',
      targetCode: 'x = 1',
      sourceLanguage: 'javascript',
      targetLanguage: 'python',
      model: 'gpt-4',
      timestamp: Date.now(),
    };

    expect(record.sourceCode).toBe('const x = 1;');
    expect(record.sourceLanguage).toBe('javascript');
    expect(record.targetLanguage).toBe('python');
  });

  test('database instance exists', () => {
    expect(db).toBeDefined();
    expect(typeof db.open).toBe('function');
    expect(typeof db.translations).toBe('object');
    expect(typeof db.apiKeys).toBe('object');
  });

  test('database has correct table names', () => {
    expect(db.translations.name).toBe('translations');
    expect(db.apiKeys.name).toBe('apiKeys');
  });
});
