'use client';

import { useState } from 'react';
import { useTranslationHistory } from '@/hooks/useTranslationHistory';

export function HistoryImportExport() {
  const { history, downloadExport, handleFileImport, clearHistory, storageError } =
    useTranslationHistory(0);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    message: string;
    count?: number;
  } | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');

  const handleExport = async () => {
    if (storageError) {
      setImportResult({
        success: false,
        message: 'Cannot export: ' + storageError.message,
      });
      return;
    }
    await downloadExport();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (storageError) {
      setImportResult({
        success: false,
        message: 'Cannot import: ' + storageError.message,
      });
      e.target.value = '';
      return;
    }

    setIsImporting(true);
    setImportResult(null);

    try {
      const count = await handleFileImport(file, {
        merge: importMode === 'merge',
        overwriteIds: false,
      });
      setImportResult({
        success: true,
        message: `Successfully imported ${count} translation${count !== 1 ? 's' : ''}`,
        count,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Import failed';
      setImportResult({ success: false, message });
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };

  const handleClear = async () => {
    if (confirm('Clear all history? This cannot be undone.')) {
      await clearHistory();
      setImportResult({ success: true, message: 'History cleared' });
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow dark:border-gray-700 dark:bg-gray-800">
      <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Import / Export</h3>

      <div className="space-y-4">
        {storageError && (
          <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 dark:border-yellow-800 dark:bg-yellow-900/20">
            <h4 className="mb-2 font-medium text-yellow-800 dark:text-yellow-200">
              Storage Unavailable
            </h4>
            <p className="text-sm text-yellow-700 dark:text-yellow-300">
              {storageError.message}. Import/export is disabled.
            </p>
          </div>
        )}

        <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-700/50">
          <h4 className="mb-2 font-medium">Export History</h4>
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">
            Download all {history.length} translation{history.length !== 1 ? 's' : ''} as a JSON
            file.
          </p>
          <button
            onClick={handleExport}
            disabled={history.length === 0 || isImporting || !!storageError}
            className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Download JSON
          </button>
        </div>

        <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-700/50">
          <h4 className="mb-2 font-medium">Import History</h4>
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">
            Select a previously exported JSON file to restore your translation history.
          </p>

          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="importMode"
                value="merge"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Merge (keep existing, add new)
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="importMode"
                value="replace"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Replace (clear existing first)
              </span>
            </label>
          </div>

          <input
            type="file"
            accept=".json"
            onChange={handleFileChange}
            disabled={isImporting || !!storageError}
            className="mt-2 w-full rounded border border-gray-300 bg-white px-3 py-2 text-gray-900 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />

          {isImporting && (
            <div className="text-sm text-blue-600 dark:text-blue-400">Importing...</div>
          )}
        </div>

        {!storageError && importResult && (
          <div
            className={`rounded p-3 text-sm ${
              importResult.success
                ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300'
                : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'
            }`}
          >
            {importResult.message}
          </div>
        )}

        {!storageError && (
          <div className="border-t border-gray-200 pt-4 dark:border-gray-700">
            <button
              onClick={handleClear}
              disabled={history.length === 0 || isImporting}
              className="w-full rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Clear All History
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
