'use client';

import React, { useEffect, useRef, useState } from 'react';
import { TranslationEditor } from '@/components/editor/TranslationEditor';
import { useSettings } from '@/hooks/useSettings';
import { SupportedLanguage } from '@/lib/utils/language';

export default function TranslatePage() {
  const [sourceCode, setSourceCode] = useState(
    'function add(a, b) {\n  return a + b;\n}\n\nconsole.log(add(2, 3));'
  );
  const [targetCode, setTargetCode] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState<SupportedLanguage>('javascript');
  const [targetLanguage, setTargetLanguage] = useState<SupportedLanguage>('python');
  const [apiKey, setApiKey] = useState('');
  const [rememberApiKey, setRememberApiKey] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [streamingError, setStreamingError] = useState<string | null>(null);
  const [streamedCode, setStreamedCode] = useState('');
  const [oauthConnected, setOauthConnected] = useState(false);
  const [copyConfirmed, setCopyConfirmed] = useState(false);
  const [downloadConfirmed, setDownloadConfirmed] = useState(false);
  const [streamChars, setStreamChars] = useState(0);
  const controllerRef = useRef<AbortController | null>(null);

  const { isReady, getSetting, setSetting, clearSetting } = useSettings();

  // Load remembered API key from settings on mount
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (isReady) {
      const rememberedKey = getSetting<string>('openrouterApiKey', '');
      const remember = getSetting<boolean>('rememberApiKey', false);
      if (remember && rememberedKey) {
        setApiKey(rememberedKey);
      }
      setRememberApiKey(remember);
    }
  }, [isReady, getSetting]);

  // Handle OAuth redirect params
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('oauth_connected') === '1') {
        setOauthConnected(true);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      const oauthError = params.get('oauth_error');
      if (oauthError) {
        setStreamingError(`OAuth error: ${oauthError}`);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  // Clear copy/download confirmation after 2 seconds
  useEffect(() => {
    if (copyConfirmed || downloadConfirmed) {
      const timer = setTimeout(() => {
        setCopyConfirmed(false);
        setDownloadConfirmed(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [copyConfirmed, downloadConfirmed]);

  const handleSourceChange = (code: string) => {
    setSourceCode(code);
    setStreamedCode('');
    setStreamingError(null);
  };

  const handleTargetChange = (code: string) => {
    setTargetCode(code);
  };

  const handleSourceLanguageChange = (language: SupportedLanguage) => {
    setSourceLanguage(language);
    setStreamedCode('');
    setStreamingError(null);
  };

  const handleTargetLanguageChange = (language: SupportedLanguage) => {
    setTargetLanguage(language);
    setStreamedCode('');
    setStreamingError(null);
  };

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setApiKey(e.target.value);
    setStreamingError(null);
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
    setStreamingError(null);
  };

  const handleConnectOpenRouter = () => {
    window.location.href = '/api/auth/openrouter/authorize';
  };

  const copyToClipboard = async () => {
    const text = streamedCode || targetCode;
    if (text) {
      await navigator.clipboard.writeText(text);
      setCopyConfirmed(true);
    }
  };

  const handleDownload = () => {
    const text = streamedCode || targetCode;
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadConfirmed(true);
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey && !oauthConnected) {
      setStreamingError('Please enter an API key or connect with OpenRouter');
      return;
    }
    if (!sourceCode.trim()) {
      setStreamingError('Please enter code to translate');
      return;
    }

    setIsTranslating(true);
    setStreamingError(null);
    setStreamedCode('');
    setStreamChars(0);
    setCopyConfirmed(false);
    setDownloadConfirmed(false);

    controllerRef.current = new AbortController();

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
          model: 'openai/gpt-4o-mini',
          apiKey: oauthConnected ? '' : apiKey,
        }),
        signal: controllerRef.current.signal,
      });

      if (!response.ok || !response.body) {
        const errorText = await response.text().catch(() => 'Unknown error');
        setStreamingError(`Translation failed: ${errorText}`);
        setIsTranslating(false);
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
              setStreamedCode((prev) => prev + parsed.content);
              setStreamChars(streamedCode.length + parsed.content.length);
            } else if (parsed.type === 'error') {
              setStreamingError(parsed.error?.message || 'Stream error');
              setIsTranslating(false);
              return;
            } else if (parsed.type === 'complete') {
              setTargetCode(streamedCode);
              setIsTranslating(false);
              return;
            }
          } catch {
            // Ignore parse errors
          }
        }
      }

      if (streamedCode) {
        setTargetCode(streamedCode);
      }
    } catch (err) {
      if (controllerRef.current?.signal.aborted) {
        setStreamingError('Translation cancelled');
      } else {
        setStreamingError(err instanceof Error ? err.message : 'Translation failed');
      }
    } finally {
      setIsTranslating(false);
    }
  };

  const handleCancel = () => {
    if (controllerRef.current) {
      controllerRef.current.abort();
    }
    setIsTranslating(false);
    setStreamingError(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-6 dark:bg-gray-900">
      <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Code Translation</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Translate code between JavaScript, TypeScript, and Python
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
          <form onSubmit={handleTranslate} className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isTranslating || (!apiKey && !oauthConnected) || !sourceCode.trim()}
              className="rounded-lg border border-transparent bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-blue-500"
            >
              {isTranslating ? 'Translating...' : 'Translate'}
            </button>
          </form>
        </div>
      </header>

      {oauthConnected && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-500 dark:bg-green-900/20">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 text-green-600 dark:text-green-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M5 13l4 4L19 7"
              />
            </svg>
            <div>
              <h3 className="font-semibold text-green-800 dark:text-green-200">
                Connected to OpenRouter
              </h3>
              <p className="mt-1 text-sm text-green-700 dark:text-green-300">
                OAuth token is active. No API key needed for translation.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="relative flex-1">
        <TranslationEditor
          sourceCode={sourceCode}
          targetCode={streamedCode || targetCode}
          sourceLanguage={sourceLanguage}
          targetLanguage={targetLanguage}
          onSourceChange={handleSourceChange}
          onTargetChange={handleTargetChange}
          onSourceLanguageChange={handleSourceLanguageChange}
          onTargetLanguageChange={handleTargetLanguageChange}
          readOnly={isTranslating}
        />

        {isTranslating && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
              <span className="font-medium text-white">Translating...</span>
              {streamChars > 0 && (
                <div className="flex flex-col items-center gap-1">
                  <div className="h-1 w-32 overflow-hidden rounded-full bg-gray-700">
                    <div
                      className="h-full bg-blue-500 transition-all duration-100"
                      style={{ width: `${Math.min(streamChars / 2000, 1) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-400">{streamChars} characters</span>
                </div>
              )}
              <button
                onClick={handleCancel}
                className="px-3 py-1 text-sm text-red-400 underline hover:text-red-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {streamingError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-500 dark:bg-red-900/20">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 text-red-600 dark:text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3Z"
              />
            </svg>
            <div>
              <h3 className="font-semibold text-red-800 dark:text-red-200">Translation Error</h3>
              <p className="mt-1 text-sm text-red-700 dark:text-red-300">{streamingError}</p>
            </div>
          </div>
        </div>
      )}

      {streamedCode && !isTranslating && (
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            onClick={copyToClipboard}
            disabled={!streamedCode}
            className={`rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-500 ${copyConfirmed ? 'border-green-300 bg-green-100 text-green-700' : 'text-gray-700'}`}
          >
            {copyConfirmed ? '✅ Copied!' : '📋 Copy Translation'}
          </button>
          <button
            onClick={handleDownload}
            disabled={!streamedCode}
            className={`rounded-lg border border-transparent px-4 py-2 text-sm font-medium text-white focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 ${downloadConfirmed ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'}`}
          >
            {downloadConfirmed ? '✅ Downloaded!' : '⬇ Download'}
          </button>
          <button
            onClick={() => {
              setTargetCode(streamedCode);
              setStreamedCode('');
            }}
            className="rounded-lg border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 dark:hover:bg-blue-500"
          >
            Keep Translation
          </button>
        </div>
      )}
    </div>
  );
}
