import { languages, localizedPath, parseRoute, translate } from './locales.js';

const key = 'aas-language';
export function currentLanguage() {
  if (typeof window === 'undefined') return 'en';
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const page = parseRoute(window.location.pathname.slice(base.length));
  if (page) return page.locale;
  try {
    const saved = sessionStorage.getItem(key);
    if (saved && Object.prototype.hasOwnProperty.call(languages, saved)) return saved;
  } catch { /* Storage is optional. */ }
  return 'en';
}

export function rememberLanguage(locale: string) {
  try { sessionStorage.setItem(key, locale); } catch { /* URL remains authoritative. */ }
}

export function t(source: string, values?: Record<string, string>) {
  return translate(currentLanguage(), source, values);
}

export function localLink(path: string) {
  return localizedPath(currentLanguage(), path);
}
