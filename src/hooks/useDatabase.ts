import { useCallback, useState } from 'react';
import { db, type TranslationRecord, type ApiKeyRecord } from '@/lib/db';

export function useDatabase() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const initialize = useCallback(async () => {
    try {
      await db.open();
      setIsReady(true);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to open database'));
    }
  }, []);

  const addTranslation = useCallback(async (record: Omit<TranslationRecord, 'id'>) => {
    return db.translations.add(record as TranslationRecord);
  }, []);

  const getTranslations = useCallback(async (limit = 50) => {
    return db.translations.orderBy('timestamp').reverse().limit(limit).toArray();
  }, []);

  const clearTranslations = useCallback(async () => {
    return db.translations.clear();
  }, []);

  const addApiKey = useCallback(async (record: Omit<ApiKeyRecord, 'id'>) => {
    return db.apiKeys.add(record as ApiKeyRecord);
  }, []);

  const getApiKeys = useCallback(async () => {
    return db.apiKeys.toArray();
  }, []);

  const deleteApiKey = useCallback(async (id: number) => {
    return db.apiKeys.delete(id);
  }, []);

  return {
    isReady,
    error,
    initialize,
    addTranslation,
    getTranslations,
    clearTranslations,
    addApiKey,
    getApiKeys,
    deleteApiKey,
  };
}
