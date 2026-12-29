// Only pass public prose here. Never pass user input, raw Markdown, code or prompts.
export interface Engine {
  translate(source: string): Promise<string>;
  destroy(): void;
}
export interface TranslatorAPI {
  availability(pair: LanguagePair): Promise<string>;
  create(pair: LanguagePair): Promise<Engine>;
}
export type LanguagePair = { sourceLanguage: 'en'; targetLanguage: string };

export function deviceAPI() {
  return (globalThis as typeof globalThis & { Translator?: TranslatorAPI }).Translator;
}

export function eligible(text: string) {
  return text.length >= 15 && text.length <= 1200
    && /\b(?:the|to|and|your|for|with|when|from|using|you|this|that|into|use|can)\b/i.test(text)
    && !/[<>`{}\\]|https?:|\b(?:sudo|npx|npm|curl|pip|brew|git clone|must|never|not|cannot|only|except|unless|without|avoid|require[sd]?|private|secrets?|credentials?|install|delete)\b|n't\b|--\w/i.test(text);
}

function terms(text: string) {
  return (text.match(/\b(?:Claude Code|Claude|Codex|Cursor|Antigravity|Gemini|GitHub|OpenAI|Python|React|Docker|[A-Z]{2,}[a-z]*|\w+[./_-]\w[\w./-]*|\d+(?:\.\d+)*)\b/g) || []).sort().join('|');
}

export function faithfulTerms(source: string, value: string) {
  return Boolean(value.trim()) && !/[<>`{}\p{Cc}\u202a-\u202e]/u.test(value)
    && !/https?:|--\w/i.test(value) && value.length < source.length * 4 && terms(source) === terms(value);
}

// One short-lived memory per model and language. Identical prose shares an
// in-flight translation. Edited prose can never hit a previous entry by ID.
export function translationMemory(engine: Engine) {
  const cache = new Map<string, Promise<string>>();
  return (source: string) => {
    if (!eligible(source)) return Promise.resolve(source);
    const cached = cache.get(source);
    if (cached) return cached;
    const pending = Promise.resolve().then(() => engine.translate(source))
      .then(result => faithfulTerms(source, result) ? result : source)
      .catch(() => { cache.delete(source); return source; });
    if (cache.size >= 500) cache.delete(cache.keys().next().value!);
    cache.set(source, pending);
    return pending;
  };
}
