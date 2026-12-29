'use client';

import { useState } from 'react';
import { useTranslationHistory } from '@/hooks/useTranslationHistory';

export default function HistoryPage() {
  const { history, isLoading, error, deleteTranslation, clearHistory, refresh } =
    useTranslationHistory(100);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-2">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          <span className="text-gray-600 dark:text-gray-400">Loading history...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-2 text-red-600 dark:text-red-400">
          <svg className="h-8 w-8" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M18 10a8 8 0 11-6 0 3 3 0 01-6 0 12 12 0 016 0z"
              clip-rule="evenodd"
            />
          </svg>
          <span className="text-sm font-medium">{error.message}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-6 dark:bg-gray-900">
      <header className="mb-6 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Translation History</h1>
          <p className="text-gray-600 dark:text-gray-400">Your past code translations</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Refresh
          </button>
        </div>
      </header>

      {history.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center text-gray-500 dark:text-gray-400">
          <svg className="mb-4 h-16 w-16 opacity-50" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M18 10a8 8 0 11-6 0 3 3 0 01-6 0 12 12 0 016 0z"
              clip-rule="evenodd"
            />
            <path d="M9 11a3 3 0 100-6 3 3 0 000 6z" />
          </svg>
          <p className="text-lg font-medium">No translations yet</p>
          <p className="text-sm">Start translating to see your history here</p>
        </div>
      ) : (
        <div className="rounded-lg bg-white shadow dark:bg-gray-800">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                <th className="px-6 py-4 text-sm font-semibold">Source</th>
                <th className="px-6 py-4 text-sm font-semibold">Target</th>
                <th className="px-6 py-4 text-sm font-semibold">Model</th>
                <th className="px-6 py-4 text-sm font-semibold">Date</th>
                <th className="px-6 py-4 text-right text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {history.map((record) => (
                <tr
                  key={record.id}
                  className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50"
                >
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {record.sourceCode.slice(0, 60)}
                      {record.sourceCode.length > 60 ? '...' : ''}
                    </div>
                    <span className="inline-block rounded px-2 py-0.5 text-xs text-gray-500 dark:text-gray-400">
                      {record.sourceLanguage}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {record.targetCode.slice(0, 60)}
                      {record.targetCode.length > 60 ? '...' : ''}
                    </div>
                    <span className="inline-block rounded px-2 py-0.5 text-xs text-gray-500 dark:text-gray-400">
                      {record.targetLanguage}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-900 dark:text-white">{record.model}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {new Date(record.timestamp).toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {deleteConfirm === record.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => deleteTranslation(record.id!)}
                          className="rounded bg-red-600 px-3 py-1 text-xs text-white hover:bg-red-700"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="px-3 py-1 text-xs text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(record.id!)}
                        className="px-3 py-1 text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-6 flex justify-end">
          <button
            onClick={() => {
              if (confirm('Clear all translation history? This cannot be undone.')) {
                clearHistory();
              }
            }}
            className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-red-700 hover:bg-red-200 dark:border-red-500 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-800 dark:hover:text-red-200"
          >
            Clear All History
          </button>
        </div>
      )}
    </div>
  );
}
