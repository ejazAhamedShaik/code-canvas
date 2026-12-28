/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react';
import { db, type SettingsRecord, type SettingKey } from '@/lib/db';
import { type StorageError, withStorage } from '@/lib/db/storage-errors';

const DEFAULT_SETTINGS: Record<SettingKey, unknown> = {
  openrouterApiKey: '',
  nvidiaApiKey: '',
  selectedModel: 'anthropic/claude-3.5-sonnet',
  theme: 'system',
  editorTheme: 'vs-dark',
  fontSize: 14,
  autoSave: true,
  recentLanguages: ['javascript', 'typescript', 'python'],
  rememberApiKey: false,
};

export function useSettings() {
  const [settings, setSettings] = useState<Record<SettingKey, unknown>>(DEFAULT_SETTINGS);
  const [isReady, setIsReady] = useState(false);
  const [storageError, setStorageError] = useState<StorageError | null>(null);

  const loadSettings = useCallback(async () => {
    const records = await withStorage(
      async () => {
        await db.open();
        return db.settings.toArray();
      },
      (err) => {
        setStorageError(err);
        setIsReady(true);
      }
    );

    if (records) {
      const loaded: Record<string, unknown> = { ...DEFAULT_SETTINGS };
      for (const record of records) {
        loaded[record.id] = record.value;
      }
      setSettings(loaded as Record<SettingKey, unknown>);
    }
    setIsReady(true);
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const getSetting = useCallback(
    <T>(key: SettingKey, defaultValue?: T): T => {
      const value = settings[key];
      return (value as T) ?? defaultValue ?? (DEFAULT_SETTINGS[key] as T);
    },
    [settings]
  );

  const setSetting = useCallback(async <T>(key: SettingKey, value: T) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    await withStorage(
      async () => {
        const record: SettingsRecord = {
          id: key,
          value,
          updatedAt: Date.now(),
        };
        await db.settings.put(record);
      },
      (err) => {
        setStorageError(err);
      }
    );
  }, []);

  const setSettingsBatch = useCallback(
    async (newSettings: Partial<Record<SettingKey, unknown>>) => {
      setSettings((prev) => ({ ...prev, ...newSettings }));
      const now = Date.now();
      await withStorage(
        async () => {
          const records: SettingsRecord[] = Object.entries(newSettings).map(([key, value]) => ({
            id: key as SettingKey,
            value,
            updatedAt: now,
          }));
          await db.settings.bulkPut(records);
        },
        (err) => {
          setStorageError(err);
        }
      );
    },
    []
  );

  const clearSetting = useCallback(async (key: SettingKey) => {
    setSettings((prev) => ({ ...prev, [key]: DEFAULT_SETTINGS[key] }));
    await withStorage(
      async () => {
        await db.settings.delete(key as string);
      },
      (err) => {
        setStorageError(err);
      }
    );
  }, []);

  const clearSettings = useCallback(async () => {
    setSettings(DEFAULT_SETTINGS);
    await withStorage(
      async () => {
        await db.settings.clear();
      },
      (err) => {
        setStorageError(err);
      }
    );
  }, []);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  return {
    isReady,
    settings,
    storageError,
    getSetting,
    setSetting,
    setSettingsBatch,
    clearSetting,
    clearSettings,
    clearStorageError,
  };
}
