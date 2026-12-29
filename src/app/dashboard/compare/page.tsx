'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TranslationEditor } from '@/components/editor/TranslationEditor';
import { useSettings } from '@/hooks/useSettings';
import { SupportedLanguage } from '@/lib/utils/language';

interface ComparisonModel {
  id: string;
  name: string;
}

const DEFAULT_MODELS: ComparisonModel[] = [
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini' },
  { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku' },
  { id: 'meta-llama/llama-3.1-405b', name: 'Llama 3.1 405B' },
  { id: 'google/gemini-pro-1.5', name: 'Gemini Pro 1.5' },
  { id: 'nvidia/nemotron-3-ultra', name: 'Nemotron 3 Ultra' },
];

interface ComparisonState {
  sourceCode: string;
  sourceLanguage: SupportedLanguage;
  targetLanguage: SupportedLanguage;
  modelA: string;
  modelB: string;
  resultA: string | null;
  resultB: string | null;
  errorA: string | null;
  errorB: string | null;
  isTranslatingA: boolean;
  isTranslatingB: boolean;
  streamCharsA: number;
  streamCharsB: number;
}

export default function ComparePage() {
  const { isReady, getSetting, setSetting, clearSetting } = useSettings();

  const [sourceCode, setSourceCode] = useState(
    'function add(a, b) {\n  return a + b;\n}\n\nconsole.log(add(2, 3));'
  );
  const [sourceLanguage, setSourceLanguage] = useState<SupportedLanguage>('javascript');
  const [targetLanguage, setTargetLanguage] = useState<SupportedLanguage>('python');
  const [apiKey, setApiKey] = useState('');
  const [rememberApiKey, setRememberApiKey] = useState(false);

  // Comparison state
  const [modelA, setModelA] = useState<string>('openai/gpt-4o-mini');
  const [modelB, setModelB] = useState<string>('anthropic/claude-3-haiku');
  const [resultA, setResultA] = useState<string>('');
  const [resultB, setResultB] = useState<string>('');
  const [errorA, setErrorA] = useState<string | null>(null);
  const [errorB, setErrorB] = useState<string | null>(null);
  const [isTranslatingA, setIsTranslatingA] = useState(false);
  const [isTranslatingB, setIsTranslatingB] = useState(false);
  const [streamCharsA, setStreamCharsA] = useState(0);
  const [streamCharsB, setStreamCharsB] = useState(0);
  const [copyConfirmedA, setCopyConfirmedA] = useState(false);
  const [copyConfirmedB, setCopyConfirmedB] = useState(false);
  const controllerRefA = useRef<AbortController | null>(null);
  const controllerRefB = useRef<AbortController | null>(null);

  // Load remembered API key
  const { isReady: settingsReady } = useSettings();

  useEffect(() => {
    if (settingsReady) {
      const rememberedKey = getSetting<string>('openrouterApiKey', '');
      const remember = getSetting<boolean>('rememberApiKey', false);
      if (remember && rememberedKey) {
        setApiKey(rememberedKey);
      }
      setRememberApiKey(remember);
    }
  }, [settingsReady, getSetting]);

  const handleSourceChange = (code: string) => {
    setSourceCode(code);
  };

  const handleSourceLanguageChange = (language: SupportedLanguage) => {
    setSourceLanguage(language);
  };

  const handleTargetLanguageChange = (language: SupportedLanguage) => {
    setTargetLanguage(language);
  };

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setApiKey(e.target.value);
  };

  const handleToggleRemember = (checked: boolean) => {
    setRememberApiKey(checked);
    if (checked && apiKey) {
      setSetting('rememberApiKey', true);
      setSetting('openrouterApiKey', apiKey);
    } else if (!checked) {
      setSetting('rememberApiKey', false);
    }
  };

  const handleDeleteKey = () => {
    setApiKey('');
    setRememberApiKey(false);
    clearSetting('openrouterApiKey');
  };

  const handleConnectOpenRouter = () => {
    window.location.href = '/api/auth/openrouter/authorize';
  };

  const copyToClipboard = async (text: string) => {
    if (text) {
      await navigator.clipboard.writeText(text);
    }
  };

  const handleDownload = (text: string) => {
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `comparison-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const hasAuth = Boolean(apiKey);

  const handleTranslateA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey || !sourceCode.trim()) {
      setErrorA('Please enter an API key and code');
      return;
    }

    setIsTranslatingA(true);
    setErrorA(null);
    setResultA('');
    setStreamCharsA(0);

    controllerRefA.current = new AbortController();

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          sourceCode,
          sourceLanguage,
          targetLanguage,
          model: modelA,
          apiKey,
        }),
        signal: controllerRefA.current.signal,
      });

      if (!response.ok || !response.body) {
        const errorText = await response.text().catch(() => 'Unknown error');
        setErrorA(`Translation failed: ${errorText}`);
        setIsTranslatingA(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const dataStr = trimmed.slice(6);
          if (dataStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.type === 'chunk' && parsed.content) {
              setResultA((prev) => prev + parsed.content);
              setStreamCharsA((prev) => prev + parsed.content.length);
            } else if (parsed.type === 'error') {
              setErrorA(parsed.error?.message || 'Stream error');
              setIsTranslatingA(false);
              return;
            } else if (parsed.type === 'complete') {
              setIsTranslatingA(false);
              return;
            }
          } catch {
            // Ignore parse errors
          }
        }
      }

      if (streamCharsA > 0) {
        // Result already accumulated via streaming
      }
    } catch (err) {
      if (controllerRefA.current?.signal.aborted) {
        setErrorA('Translation cancelled');
      } else {
        setErrorA(err instanceof Error ? err.message : 'Translation failed');
      }
    } finally {
      setIsTranslatingA(false);
    }
  };

  const handleTranslateB = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey || !sourceCode.trim()) {
      setErrorB('Please enter an API key and code');
      return;
    }

    setIsTranslatingB(true);
    setErrorB(null);
    setResultB('');
    setStreamCharsB(0);

    controllerRefB.current = new AbortController();

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          sourceCode,
          sourceLanguage,
          targetLanguage,
          model: modelB,
          apiKey,
        }),
        signal: controllerRefB.current.signal,
      });

      if (!response.ok || !response.body) {
        const errorText = await response.text().catch(() => 'Unknown error');
        setErrorB(`Translation failed: ${errorText}`);
        setIsTranslatingB(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const dataStr = trimmed.slice(6);
          if (dataStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.type === 'chunk' && parsed.content) {
              setResultB((prev) => prev + parsed.content);
              setStreamCharsB((prev) => prev + parsed.content.length);
            } else if (parsed.type === 'error') {
              setErrorB(parsed.error?.message || 'Stream error');
              setIsTranslatingB(false);
              return;
            } else if (parsed.type === 'complete') {
              setIsTranslatingB(false);
              return;
            }
          } catch {
            // Ignore parse errors
          }
        }
      }

      if (streamCharsB > 0) {
        // Result already accumulated via streaming
      }
    } catch (err) {
      if (controllerRefB.current?.signal.aborted) {
        setErrorB('Translation cancelled');
      } else {
        setErrorB(err instanceof Error ? err.message : 'Translation failed');
      }
    } finally {
      setIsTranslatingB(false);
    }
  };

  const handleCancelA = () => {
    if (controllerRefA.current) {
      controllerRefA.current.abort();
    }
    setIsTranslatingA(false);
    setErrorA(null);
  };

  const handleCancelB = () => {
    if (controllerRefB.current) {
      controllerRefB.current.abort();
    }
    setIsTranslatingB(false);
    setErrorB(null);
  };

  const translateBoth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey || !sourceCode.trim()) {
      setErrorA('Please enter an API key and code');
      setErrorB('Please enter an API key and code');
      return;
    }

    setIsTranslatingA(true);
    setIsTranslatingB(true);
    setErrorA(null);
    setErrorB(null);
    setResultA('');
    setResultB('');
    setStreamCharsA(0);
    setStreamCharsB(0);

    controllerRefA.current = new AbortController();
    controllerRefB.current = new AbortController();

    const promises = [
      (async () => {
        try {
          const response = await fetch('/api/translate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'text/event-stream',
            },
            body: JSON.stringify({
              sourceCode,
              sourceLanguage,
              targetLanguage,
              model: modelA,
              apiKey,
            }),
            signal: controllerRefA.current!.signal,
          });

          if (!response.ok || !response.body) {
            const errorText = await response.text().catch(() => 'Unknown error');
            setErrorA(`Translation failed: ${errorText}`);
            setIsTranslatingA(false);
            return;
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith('data: ')) continue;

              const dataStr = trimmed.slice(6);
              if (dataStr === '[DONE]') continue;

              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.type === 'chunk' && parsed.content) {
                  setResultA((prev) => prev + parsed.content);
                  setStreamCharsA((prev) => prev + parsed.content.length);
                } else if (parsed.type === 'error') {
                  setErrorA(parsed.error?.message || 'Stream error');
                  setIsTranslatingA(false);
                  return;
                } else if (parsed.type === 'complete') {
                  setIsTranslatingA(false);
                  return;
                }
              } catch {
                // Ignore parse errors
              }
            }
          }

          if (streamCharsA > 0) {
            // Result already accumulated
          }
        } catch (err) {
          if (controllerRefA.current?.signal.aborted) {
            setErrorA('Translation cancelled');
          } else {
            setErrorA(err instanceof Error ? err.message : 'Translation failed');
          }
        } finally {
          setIsTranslatingA(false);
        }
      })(),

      (async () => {
        try {
          const response = await fetch('/api/translate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'text/event-stream',
            },
            body: JSON.stringify({
              sourceCode,
              sourceLanguage,
              targetLanguage,
              model: modelB,
              apiKey,
            }),
            signal: controllerRefB.current!.signal,
          });

          if (!response.ok || !response.body) {
            const errorText = await response.text().catch(() => 'Unknown error');
            setErrorB(`Translation failed: ${errorText}`);
            setIsTranslatingB(false);
            return;
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith('data: ')) continue;

              const dataStr = trimmed.slice(6);
              if (dataStr === '[DONE]') continue;

              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.type === 'chunk' && parsed.content) {
                  setResultB((prev) => prev + parsed.content);
                  setStreamCharsB((prev) => prev + parsed.content.length);
                } else if (parsed.type === 'error') {
                  setErrorB(parsed.error?.message || 'Stream error');
                  setIsTranslatingB(false);
                  return;
                } else if (parsed.type === 'complete') {
                  setIsTranslatingB(false);
                  return;
                }
              } catch {
                // Ignore parse errors
              }
            }
          }

          if (streamCharsB > 0) {
            // Result already accumulated
          }
        } catch (err) {
          if (controllerRefB.current?.signal.aborted) {
            setErrorB('Translation cancelled');
          } else {
            setErrorB(err instanceof Error ? err.message : 'Translation failed');
          }
        } finally {
          setIsTranslatingB(false);
        }
      })(),
    ];

    await Promise.all(promises);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-6 dark:bg-gray-900">
      <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Model Comparison</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Translate the same code with two models side by side and compare results
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={sourceLanguage}
            onChange={(e) => setSourceLanguage(e.target.value as SupportedLanguage)}
            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
          >
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="python">Python</option>
          </select>
          <span className="text-sm font-medium text-gray-400 dark:text-gray-500">→</span>
          <select
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value as SupportedLanguage)}
            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
          >
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="python">Python</option>
          </select>
          <div className="flex items-center gap-2">
            <input
              type="password"
              placeholder="API Key"
              value={apiKey}
              onChange={handleApiKeyChange}
              className="w-64 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
            />
            {apiKey && (
              <button
                onClick={handleDeleteKey}
                className="px-2 py-1 text-xs text-red-600 hover:text-red-700 dark:text-red-400 hover:dark:text-red-300"
                title="Delete key"
              >
                🗑️
              </button>
            )}
            <label className="flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={rememberApiKey}
                onChange={(e) => handleToggleRemember(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs text-gray-600 dark:text-gray-400">Remember</span>
            </label>
          </div>
          <button
            onClick={handleConnectOpenRouter}
            className="rounded-lg border border-gray-300 bg-gray-600 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 focus:ring-2 focus:ring-gray-400 dark:border-gray-500 dark:bg-gray-600 dark:text-gray-100 dark:hover:bg-gray-500"
          >
            Connect with OpenRouter
          </button>
        </div>
      </header>

      <div className="relative min-h-[600px] flex-1">
        <div className="flex h-full flex-col gap-4 lg:flex-row">
          {/* Model A Panel */}
          <div className="flex flex-1 flex-col">
            <div className="mb-2 flex items-center gap-2">
              <select
                value={modelA}
                onChange={(e) => setModelA(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                {DEFAULT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleTranslateA}
                disabled={isTranslatingA || !apiKey || !sourceCode.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isTranslatingA ? 'Translating...' : 'Translate A'}
              </button>
              {isTranslatingA && (
                <button
                  onClick={handleCancelA}
                  className="px-3 py-1 text-sm text-red-400 underline hover:text-red-300"
                >
                  Cancel
                </button>
              )}
            </div>
            <div className="min-h-[500px] flex-1 rounded-lg border border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-800">
              {errorA && <div className="p-4 text-sm text-red-600 dark:text-red-400">{errorA}</div>}
              {!errorA && resultA && (
                <div className="overflow-auto p-4 text-sm text-gray-900 dark:text-white">
                  {resultA}
                </div>
              )}
              {!errorA && !resultA && isTranslatingA && (
                <div className="p-4 text-center text-gray-500 dark:text-gray-400">Streaming...</div>
              )}
              {!errorA && !resultA && !isTranslatingA && (
                <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                  Click Translate A to start
                </div>
              )}
            </div>
            {streamCharsA > 0 && isTranslatingA && (
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1 w-32 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <div
                    className="h-full bg-blue-500 transition-all duration-100"
                    style={{ width: `${Math.min(streamCharsA / 2000, 1) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {streamCharsA} chars
                </span>
              </div>
            )}
          </div>

          {/* Model B Panel */}
          <div className="flex flex-1 flex-col">
            <div className="mb-2 flex items-center gap-2">
              <select
                value={modelB}
                onChange={(e) => setModelB(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                {DEFAULT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleTranslateB}
                disabled={isTranslatingB || !apiKey || !sourceCode.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isTranslatingB ? 'Translating...' : 'Translate B'}
              </button>
              {isTranslatingB && (
                <button
                  onClick={handleCancelB}
                  className="px-3 py-1 text-sm text-red-400 underline hover:text-red-300"
                >
                  Cancel
                </button>
              )}
            </div>
            <div className="min-h-[500px] flex-1 rounded-lg border border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-800">
              {errorB && <div className="p-4 text-sm text-red-600 dark:text-red-400">{errorB}</div>}
              {!errorB && resultB && (
                <div className="overflow-auto p-4 text-sm text-gray-900 dark:text-white">
                  {resultB}
                </div>
              )}
              {!errorB && !resultB && isTranslatingB && (
                <div className="p-4 text-center text-gray-500 dark:text-gray-400">Streaming...</div>
              )}
              {!errorB && !resultB && !isTranslatingB && (
                <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                  Click Translate B to start
                </div>
              )}
            </div>
            {streamCharsB > 0 && isTranslatingB && (
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1 w-32 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <div
                    className="h-full bg-blue-500 transition-all duration-100"
                    style={{ width: `${Math.min(streamCharsB / 2000, 1) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {streamCharsB} chars
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {resultA ||
        (resultB && (
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            {resultA && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(resultA)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 outline-none hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-500"
                >
                  📋 Copy A
                </button>
                <button
                  onClick={() => handleDownload(resultA)}
                  className="rounded-lg border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 dark:hover:bg-blue-500"
                >
                  ⬇ Download A
                </button>
              </div>
            )}
            {resultB && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(resultB)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 outline-none hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-500"
                >
                  📋 Copy B
                </button>
                <button
                  onClick={() => handleDownload(resultB)}
                  className="rounded-lg border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 dark:hover:bg-blue-500"
                >
                  ⬇ Download B
                </button>
              </div>
            )}
          </div>
        ))}
    </div>
  );
}
