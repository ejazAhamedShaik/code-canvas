export interface ParseResult {
  code: string;
  hadMarkdown: boolean;
  hadExtraText: boolean;
  originalLength: number;
  cleanedLength: number;
}

const CODE_FENCE_OPEN_REGEX = /^```[\w-]*\n/m;
const CODE_FENCE_CLOSE_REGEX = /```\s*$/m;
const LEADING_TEXT_REGEX =
  /^(?:Here is|Here's|Sure|Certainly|Absolutely|Of course|The translated code is|Translated code:)[\s\S]*?\n+/im;
const TRAILING_TEXT_REGEX = /\n+(?:Hope that helps|Let me know|Feel free to ask|If you need).*$/im;

export function parseTranslationResponse(rawResponse: string): ParseResult {
  const originalLength = rawResponse.length;
  let cleaned = rawResponse;

  let hadMarkdown = false;
  let hadExtraText = false;

  // Strip opening markdown fence (multiline: matches ``` at start of any line)
  if (CODE_FENCE_OPEN_REGEX.test(cleaned)) {
    hadMarkdown = true;
    cleaned = cleaned.replace(CODE_FENCE_OPEN_REGEX, '');
  }

  // Strip closing markdown fence
  if (CODE_FENCE_CLOSE_REGEX.test(cleaned.trimEnd())) {
    hadMarkdown = true;
    cleaned = cleaned.replace(CODE_FENCE_CLOSE_REGEX, '');
  }

  // Strip leading conversational text
  if (LEADING_TEXT_REGEX.test(cleaned)) {
    hadExtraText = true;
    cleaned = cleaned.replace(LEADING_TEXT_REGEX, '');
  }

  // Strip trailing conversational text
  if (TRAILING_TEXT_REGEX.test(cleaned)) {
    hadExtraText = true;
    cleaned = cleaned.replace(TRAILING_TEXT_REGEX, '');
  }

  // Trim leading/trailing whitespace
  cleaned = cleaned.trim();

  return {
    code: cleaned,
    hadMarkdown,
    hadExtraText,
    originalLength,
    cleanedLength: cleaned.length,
  };
}

export function extractCodeFromResponse(rawResponse: string): string {
  return parseTranslationResponse(rawResponse).code;
}
