import Dexie, { type Table } from 'dexie';

export interface TranslationRecord {
  id?: number;
  sourceCode: string;
  targetCode: string;
  sourceLanguage: string;
  targetLanguage: string;
  model: string;
  timestamp: number;
}

export interface ApiKeyRecord {
  id?: number;
  provider: 'openrouter' | 'nvidia';
  key: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

class CodeCanvasDB extends Dexie {
  translations!: Table<TranslationRecord>;
  apiKeys!: Table<ApiKeyRecord>;

  constructor() {
    super('CodeCanvasDB');
    this.version(1).stores({
      translations: '++id, sourceLanguage, targetLanguage, model, timestamp',
      apiKeys: '++id, provider, name, createdAt',
    });
  }
}

let dbInstance: CodeCanvasDB | null = null;

export function getDB(): CodeCanvasDB {
  if (!dbInstance) {
    dbInstance = new CodeCanvasDB();
  }
  return dbInstance;
}

export const db = getDB();
