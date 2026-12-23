/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useRef, useState } from 'react';
import { db, type TranslationRecord } from '@/lib/db';

export function useTranslationHistory(limit = 50) {
  const [history, setHistory] = useState<TranslationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const isMounted = useRef(true);

  const loadHistory = useCallback(async () => {
    if (!isMounted.current) return;
    try {
      setIsLoading(true);
      await db.open();
      const records = await db.translations.orderBy('timestamp').reverse().limit(limit).toArray();
      if (isMounted.current) {
        setHistory(records);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err : new Error('Failed to load history'));
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
      }
    }
  }, [limit]);

  useEffect(() => {
    isMounted.current = true;
    loadHistory();
    return () => {
      isMounted.current = false;
    };
  }, [loadHistory]);

  const addTranslation = useCallback(
    async (record: Omit<TranslationRecord, 'id'>) => {
      const id = await db.translations.add(record as TranslationRecord);
      const newRecord = { ...record, id } as TranslationRecord;
      setHistory((prev) => [newRecord, ...prev.slice(0, limit - 1)]);
      return id;
    },
    [limit]
  );

  const deleteTranslation = useCallback(async (id: number) => {
    await db.translations.delete(id);
    setHistory((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const clearHistory = useCallback(async () => {
    await db.translations.clear();
    setHistory([]);
  }, []);

  const refresh = useCallback(() => {
    loadHistory();
  }, [loadHistory]);

  return {
    history,
    isLoading,
    error,
    addTranslation,
    deleteTranslation,
    clearHistory,
    refresh,
  };
}
