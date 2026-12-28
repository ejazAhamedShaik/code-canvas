'use client';

import React, { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { SupportedLanguage } from '@/lib/utils/language';

interface EditorPaneProps {
  label: string;
  value: string;
  language: SupportedLanguage;
  onChange: (code: string) => void;
  onLanguageChange: (language: SupportedLanguage) => void;
  className?: string;
  readOnly?: boolean;
}

export function EditorPane({
  label,
  value,
  language,
  onChange,
  onLanguageChange,
  className,
  readOnly = false,
}: EditorPaneProps) {
  const editorRef = useRef<any>(null);

  // Configure Monaco Editor to load from CDN
  useEffect(() => {
    if (typeof window !== 'undefined' && !(window as any).MonacoEnvironment) {
      (window as any).MonacoEnvironment = {
        baseUrl: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min',
        getWorker: (moduleId: string, label: string) => {
          if (
            label === 'editor' ||
            label === 'json' ||
            label === 'html' ||
            label === 'css' ||
            label === 'typescript' ||
            label === 'javascript'
          ) {
            return new Worker(
              `https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/${label}.worker.js`
            );
          }
          return new Worker(
            `https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/editor.worker.js`
          );
        },
      };
    }
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onMount = (editor: any) => {
    editorRef.current = editor;
    editor.focus();
  };

  const onChangeHandler = (value: string | undefined) => {
    if (value !== undefined) {
      onChange(value);
    }
  };

  return (
    <div className={`flex min-h-[400px] flex-col ${className ?? ''}`}>
      <div className="flex items-center justify-between border-b border-gray-300 bg-gray-200 px-3 py-2 dark:border-gray-600 dark:bg-gray-800">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{label}</span>
        <select
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
          className="cursor-pointer rounded border border-gray-400 bg-white px-2 py-1 text-sm text-gray-600 outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-200"
        >
          <option value="javascript">JavaScript</option>
          <option value="typescript">TypeScript</option>
          <option value="python">Python</option>
        </select>
      </div>
      <Editor
        height="100%"
        language={language}
        theme="vs-dark"
        value={value}
        onMount={onMount}
        onChange={onChangeHandler}
        options={{
          minimap: { enabled: true },
          fontSize: 14,
          lineNumbers: 'on',
          wordWrap: 'on',
          scrollBeyondLastLine: false,
          contextmenu: true,
          quickSuggestions: true,
          readOnly,
        }}
      />
    </div>
  );
}
