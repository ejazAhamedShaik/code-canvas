'use client';

import { useSettings } from '@/hooks/useSettings';

export function SettingsPanel() {
  const { isReady, getSetting, setSetting, clearSetting, storageError } = useSettings();

  const openrouterKey = getSetting<string>('openrouterApiKey', '');
  const nvidiaKey = getSetting<string>('nvidiaApiKey', '');
  const selectedModel = getSetting<string>('selectedModel', 'anthropic/claude-3.5-sonnet');
  const theme = getSetting<string>('theme', 'system');
  const editorTheme = getSetting<string>('editorTheme', 'vs-dark');
  const fontSize = getSetting<number>('fontSize', 14);
  const autoSave = getSetting<boolean>('autoSave', true);
  const rememberApiKey = getSetting<boolean>('rememberApiKey', false);

  if (!isReady) {
    return <div className="p-4">Loading settings...</div>;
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
              {storageError.message}. Settings changes won&apos;t be persisted.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl rounded-lg bg-white p-6 shadow dark:bg-gray-800">
      <h2 className="mb-6 text-xl font-semibold text-gray-900 dark:text-white">Settings</h2>

      <div className="space-y-6">
        <section className="border-t pt-6">
          <h3 className="mb-4 text-lg font-medium">API Keys</h3>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">OpenRouter API Key</label>
              <input
                type="password"
                value={openrouterKey}
                onChange={(e) => setSetting('openrouterApiKey', e.target.value)}
                placeholder="sk-or-..."
                className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
              <p className="mt-1 text-xs text-gray-500">Get your key at openrouter.ai</p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={rememberApiKey}
                  onChange={(e) => setSetting('rememberApiKey', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label className="cursor-pointer text-sm text-gray-700 dark:text-gray-300">
                  Remember this key (saved across refresh)
                </label>
              </div>
              {openrouterKey && (
                <button
                  onClick={() => {
                    setSetting('openrouterApiKey', '');
                  }}
                  className="px-2 py-1 text-xs text-red-600 hover:text-red-700 dark:text-red-400 hover:dark:text-red-300"
                >
                  Delete
                </button>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">NVIDIA API Key</label>
              <input
                type="password"
                value={nvidiaKey}
                onChange={(e) => setSetting('nvidiaApiKey', e.target.value)}
                placeholder="nvapi-..."
                className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
              <p className="mt-1 text-xs text-gray-500">Get your key at build.nvidia.com</p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={rememberApiKey}
                  onChange={(e) => setSetting('rememberApiKey', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label className="cursor-pointer text-sm text-gray-700 dark:text-gray-300">
                  Remember this key (saved across refresh)
                </label>
              </div>
              {nvidiaKey && (
                <button
                  onClick={() => {
                    setSetting('nvidiaApiKey', '');
                  }}
                  className="px-2 py-1 text-xs text-red-600 hover:text-red-700 dark:text-red-400 hover:dark:text-red-300"
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="border-t pt-6">
          <h3 className="mb-4 text-lg font-medium">Model & Appearance</h3>
          <div className="grid grid-cols-1 gap-4 space-y-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Default Model</label>
              <select
                value={selectedModel}
                onChange={(e) => setSetting('selectedModel', e.target.value)}
                className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                <option value="anthropic/claude-3-haiku">Claude 3 Haiku</option>
                <option value="openai/gpt-4o">GPT-4o</option>
                <option value="openai/gpt-4o-mini">GPT-4o Mini</option>
                <option value="meta-llama/llama-3.1-405b">Llama 3.1 405B</option>
                <option value="meta-llama/llama-3.1-70b">Llama 3.1 70B</option>
                <option value="google/gemini-pro-1.5">Gemini Pro 1.5</option>
                <option value="nvidia/nemotron-3-ultra">Nemotron 3 Ultra</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Theme</label>
              <select
                value={theme}
                onChange={(e) => setSetting('theme', e.target.value)}
                className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Editor Theme</label>
              <select
                value={editorTheme}
                onChange={(e) => setSetting('editorTheme', e.target.value)}
                className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="vs-dark">Dark (vs-dark)</option>
                <option value="vs-light">Light (vs-light)</option>
                <option value="hc-black">High Contrast Dark</option>
                <option value="hc-light">High Contrast Light</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Font Size</label>
              <input
                type="number"
                value={fontSize}
                onChange={(e) => setSetting('fontSize', Number(e.target.value))}
                min={10}
                max={24}
                className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
        </section>

        <section className="border-t pt-6">
          <h3 className="mb-4 text-lg font-medium">Preferences</h3>
          <div className="space-y-3">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={autoSave}
                onChange={(e) => setSetting('autoSave', e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-gray-700 dark:text-gray-300">Auto-save translations</span>
            </label>
          </div>
        </section>

        <section className="border-t pt-6">
          <h3 className="mb-4 text-lg font-medium">Data Management</h3>
          <div className="flex gap-3">
            <button
              onClick={() => {
                if (confirm('Clear all settings? This cannot be undone.')) {
                  setSetting('openrouterApiKey', '');
                  setSetting('nvidiaApiKey', '');
                  setSetting('selectedModel', 'anthropic/claude-3.5-sonnet');
                  setSetting('theme', 'system');
                  setSetting('editorTheme', 'vs-dark');
                  setSetting('fontSize', 14);
                  setSetting('autoSave', true);
                  setSetting('rememberApiKey', false);
                }
              }}
              className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            >
              Reset to Defaults
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
