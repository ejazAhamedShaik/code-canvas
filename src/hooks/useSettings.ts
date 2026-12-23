/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react';
import { db, type SettingsRecord, type SettingKey } from '@/lib/db';

const DEFAULT_SETTINGS: Record<SettingKey, unknown> = {
  openrouterApiKey: '',
  nvidiaApiKey: '',
  selectedModel: 'anthropic/claude-3.5-sonnet',
  theme: 'system',
  editorTheme: 'vs-dark',
  fontSize: 14,
  autoSave: true,
  recentLanguages: ['javascript', 'typescript', 'python'],
};

export function useSettings() {
  const [settings, setSettings] = useState<Record<SettingKey, unknown>>(DEFAULT_SETTINGS);
  const [isReady, setIsReady] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      await db.open();
      const records = await db.settings.toArray();
      const loaded: Record<string, unknown> = { ...DEFAULT_SETTINGS };
      for (const record of records) {
        loaded[record.id] = record.value;
      }
      setSettings(loaded as Record<SettingKey, unknown>);
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setIsReady(true);
    }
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
    const record: SettingsRecord = {
      id: key,
      value,
      updatedAt: Date.now(),
    };
    await db.settings.put(record);
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const setSettingsBatch = useCallback(
    async (newSettings: Partial<Record<SettingKey, unknown>>) => {
      const now = Date.now();
      const records: SettingsRecord[] = Object.entries(newSettings).map(([key, value]) => ({
        id: key as SettingKey,
        value,
        updatedAt: now,
      }));
      await db.settings.bulkPut(records);
      setSettings((prev) => ({ ...prev, ...newSettings }));
    },
    []
  );

  const clearSettings = useCallback(async () => {
    await db.settings.clear();
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return {
    isReady,
    settings,
    getSetting,
    setSetting,
    setSettingsBatch,
    clearSettings,
  };
}
