'use client';

import React from 'react';
import { SupportedLanguage } from '@/lib/utils/language';
import { EditorPane } from './EditorPane';

interface TranslationEditorProps {
  sourceCode: string;
  targetCode: string;
  sourceLanguage: SupportedLanguage;
  targetLanguage: SupportedLanguage;
  onSourceChange: (code: string) => void;
  onTargetChange: (code: string) => void;
  onSourceLanguageChange: (language: SupportedLanguage) => void;
  onTargetLanguageChange: (language: SupportedLanguage) => void;
  readOnly?: boolean;
}

export function TranslationEditor({
  sourceCode,
  targetCode,
  sourceLanguage,
  targetLanguage,
  onSourceChange,
  onTargetChange,
  onSourceLanguageChange,
  onTargetLanguageChange,
  readOnly = false,
}: TranslationEditorProps) {
  return (
    <div className="flex h-full flex-col gap-0 lg:flex-row">
      <EditorPane
        label="Source Code"
        value={sourceCode}
        language={sourceLanguage}
        onChange={onSourceChange}
        onLanguageChange={onSourceLanguageChange}
        className="flex-1 border-r border-gray-300 dark:border-gray-600"
        readOnly={readOnly}
      />
      <EditorPane
        label="Translated Code"
        value={targetCode}
        language={targetLanguage}
        onChange={onTargetChange}
        onLanguageChange={onTargetLanguageChange}
        className="flex-1 border-l border-gray-300 dark:border-gray-600"
        readOnly={readOnly}
      />
    </div>
  );
}
