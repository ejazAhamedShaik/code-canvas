import { z } from 'zod';

export const SUPPORTED_LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'java',
  'csharp',
  'go',
  'rust',
  'cpp',
  'php',
  'ruby',
  'swift',
  'kotlin',
  'sql',
  'shell',
  'html',
  'css',
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const MAX_CODE_SIZE = 50 * 1024; // 50 KB

export const TranslationRequestSchema = z.object({
  sourceCode: z
    .string()
    .min(1, 'Source code is required')
    .max(MAX_CODE_SIZE, `Source code exceeds ${MAX_CODE_SIZE / 1024} KB size limit`),
  sourceLanguage: z
    .string()
    .refine((val) => SUPPORTED_LANGUAGES.includes(val as SupportedLanguage), {
      message: `Unsupported source language. Supported: ${SUPPORTED_LANGUAGES.join(', ')}`,
    }),
  targetLanguage: z
    .string()
    .refine((val) => SUPPORTED_LANGUAGES.includes(val as SupportedLanguage), {
      message: `Unsupported target language. Supported: ${SUPPORTED_LANGUAGES.join(', ')}`,
    }),
  model: z.string().min(1, 'Model is required'),
  temperature: z.number().min(0).max(2).optional().default(0.3),
  maxTokens: z.number().int().positive().optional().default(4000),
  apiKey: z.string().min(1, 'API key is required').optional(),
});

export type TranslationRequestInput = z.infer<typeof TranslationRequestSchema>;

export function validateTranslationRequest(
  body: unknown
): { success: true; data: TranslationRequestInput } | { success: false; errors: string[] } {
  const result = TranslationRequestSchema.safeParse(body);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors: string[] = [];
  for (const issue of result.error.issues) {
    errors.push(`${issue.path.join('.')}: ${issue.message}`);
  }
  return { success: false, errors };
}
