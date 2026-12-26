'use client';

import { useTranslationHistory } from '@/hooks/useTranslationHistory';
import { format } from 'date-fns';

export function HistoryPanel() {
  const {
    history,
    isLoading,
    error,
    storageError,
    deleteTranslation,
    clearHistory,
    clearStorageError,
  } = useTranslationHistory(100);

  if (isLoading) {
    return <div className="p-4">Loading history...</div>;
  }

  if (storageError) {
    return (
      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-900/20">
        <div className="flex items-start gap-3">
          <svg
            className="mt-0.5 h-5 w-5 text-yellow-600 dark:text-yellow-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3Z"
            />
          </svg>
          <div>
            <h3 className="font-semibold text-yellow-800 dark:text-yellow-200">
              Storage Limit Reached
            </h3>
            <p className="mt-1 text-sm text-yellow-700 dark:text-yellow-300">
              {storageError.message}. Translation will still work, but history won&apos;t be saved.
            </p>
            <button
              onClick={clearStorageError}
              className="mt-2 text-xs text-yellow-600 underline hover:text-yellow-800 dark:text-yellow-400 dark:hover:text-yellow-200"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="p-4 text-red-500">Error: {error.message}</div>;
  }

  return (
    <div className="max-w-3xl rounded-lg bg-white shadow dark:bg-gray-800">
      <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Translation History ({history.length})
        </h2>
        {history.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Clear all history? This cannot be undone.')) {
                clearHistory();
              }
            }}
            className="px-3 py-1 text-sm text-red-600 hover:text-red-700 dark:text-red-400"
          >
            Clear All
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
          No translations yet. Start translating to see history here.
        </div>
      ) : (
        <div className="max-h-[500px] divide-y divide-gray-200 overflow-y-auto dark:divide-gray-700">
          {history.map((record) => (
            <div
              key={record.id}
              className="flex flex-col gap-2 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                    {record.sourceLanguage}
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-700 dark:bg-green-900/30 dark:text-green-300">
                    {record.targetLanguage}
                  </span>
                  <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                    {record.model}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs whitespace-nowrap text-gray-500 dark:text-gray-400">
                    {format(new Date(record.timestamp), 'MMM d, yyyy HH:mm:ss')}
                  </span>
                  <button
                    onClick={() => deleteTranslation(record.id!)}
                    className="p-1 text-gray-400 transition-colors hover:text-red-500"
                    title="Delete"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">Source</p>
                  <pre className="max-h-32 overflow-x-auto overflow-y-auto rounded bg-gray-100 p-2 text-sm dark:bg-gray-900">
                    <code>{record.sourceCode}</code>
                  </pre>
                </div>
                <div>
                  <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">Target</p>
                  <pre className="max-h-32 overflow-x-auto overflow-y-auto rounded bg-gray-100 p-2 text-sm dark:bg-gray-900">
                    <code>{record.targetCode}</code>
                  </pre>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
