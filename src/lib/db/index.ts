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

export interface SettingsRecord {
  id: string;
  value: unknown;
  updatedAt: number;
}

export type SettingKey =
  | 'openrouterApiKey'
  | 'nvidiaApiKey'
  | 'selectedModel'
  | 'theme'
  | 'editorTheme'
  | 'fontSize'
  | 'autoSave'
  | 'recentLanguages'
  | 'rememberApiKey';

class CodeCanvasDB extends Dexie {
  translations!: Table<TranslationRecord>;
  apiKeys!: Table<ApiKeyRecord>;
  settings!: Table<SettingsRecord>;

  constructor() {
    super('CodeCanvasDB');
    this.version(2).stores({
      translations: '++id, sourceLanguage, targetLanguage, model, timestamp',
      apiKeys: '++id, provider, name, createdAt',
      settings: 'id, updatedAt',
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
