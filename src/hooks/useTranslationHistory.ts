/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useRef, useState } from 'react';
import { db, type TranslationRecord } from '@/lib/db';

export interface ExportData {
  version: number;
  exportedAt: number;
  translations: TranslationRecord[];
}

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

  const exportHistory = useCallback(async (): Promise<ExportData> => {
    await db.open();
    const allRecords = await db.translations.toArray();
    const exportData: ExportData = {
      version: 1,
      exportedAt: Date.now(),
      translations: allRecords,
    };
    return exportData;
  }, []);

  const importHistory = useCallback(
    async (data: ExportData, options?: { merge?: boolean; overwriteIds?: boolean }) => {
      const { merge = true, overwriteIds = false } = options || {};

      if (!data.translations || !Array.isArray(data.translations)) {
        throw new Error('Invalid import data: missing translations array');
      }

      if (data.version !== 1) {
        throw new Error(`Unsupported export version: ${data.version}`);
      }

      await db.open();

      if (!merge) {
        await db.translations.clear();
        setHistory([]);
      }

      const recordsToImport = data.translations.map((record) =>
        overwriteIds
          ? record
          : Object.fromEntries(Object.entries(record).filter(([k]) => k !== 'id'))
      );

      await db.translations.bulkPut(recordsToImport as TranslationRecord[]);

      const updatedRecords = await db.translations
        .orderBy('timestamp')
        .reverse()
        .limit(limit)
        .toArray();
      setHistory(updatedRecords);

      return recordsToImport.length;
    },
    [limit]
  );

  const downloadExport = useCallback(async () => {
    const data = await exportHistory();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code-canvas-history-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [exportHistory]);

  const handleFileImport = useCallback(
    async (file: File, options?: { merge?: boolean; overwriteIds?: boolean }) => {
      const text = await file.text();
      const data = JSON.parse(text) as ExportData;
      return importHistory(data, options);
    },
    [importHistory]
  );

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
    exportHistory,
    importHistory,
    downloadExport,
    handleFileImport,
    refresh,
  };
}
