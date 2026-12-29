import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';
import { languages, localizedPath, parseRoute } from './locales.js';
import { currentLanguage, rememberLanguage, t } from './site';

export function LanguagePicker() {
  const { pathname, search, hash } = useLocation();
  const locale = currentLanguage();
  const route = parseRoute(pathname)?.route;
  useLayoutEffect(() => {
    document.documentElement.lang = route ? locale : 'en';
    if (route) rememberLanguage(locale);
  }, [route, locale]);

  return <label className="language-picker" lang={locale}>
    <span aria-hidden="true">{locale.split('-')[0].toUpperCase()} ▾</span>
    <select aria-label={t('Language')} value={locale} onChange={event => {
      const language = event.target.value;
      rememberLanguage(language);
      const target = route ? localizedPath(language, route) : pathname;
      window.location.assign(import.meta.env.BASE_URL + target.slice(1) + search + hash);
    }}>
      {Object.entries(languages).map(([code, name]) =>
        <option key={code} value={code} lang={code}>{name}</option>)}
    </select>
  </label>;
}
