import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { parseRoute } from './locales.js';
import { currentLanguage, t } from './site';
import { deviceAPI, translationMemory, type Engine, type LanguagePair } from './onDevice';

type Memory = ReturnType<typeof translationMemory>;
const Translation = createContext<Memory | null>(null);

export function ProseProvider({ children }: { children: ReactNode }) {
  const locale = currentLanguage();
  const { pathname } = useLocation();
  const route = parseRoute(pathname)?.route || pathname;
  if (locale === 'en' || !deviceAPI() || !/^\/(core\/|plugins\/|skill\/[^/]+\/?|docs\/[^/]+\/?)$/.test(route)) return <>{children}</>;
  return <DeviceTranslation key={locale} locale={locale}>{children}</DeviceTranslation>;
}

function DeviceTranslation({ children, locale }: { children: ReactNode; locale: string }) {
  const [available, setAvailable] = useState(false);
  const [original, setOriginal] = useState(false);
  const [memory, setMemory] = useState<Memory | null>(null);
  const [pair] = useState<LanguagePair>({ sourceLanguage: 'en', targetLanguage: locale });
  const session = useRef<{ engine?: Engine; disposed?: boolean }>({});
  const enable = useCallback(async () => {
    setAvailable(false);
    try {
      const engine = await deviceAPI()!.create(pair);
      if (session.current.disposed) return engine.destroy();
      session.current.engine = engine;
      setMemory(() => translationMemory(engine));
    } catch { setAvailable(true); }
  }, [pair]);
  useEffect(() => {
    let active = true;
    const current = session.current;
    current.disposed = false;
    async function check() {
      try {
        const state = await deviceAPI()?.availability(pair);
        if (!active) return;
        if (state === 'available') await enable();
        else if (state === 'downloadable' || state === 'downloading') setAvailable(true);
      } catch { /* No model. Leave all source text intact. */ }
    }
    void check();
    return () => {
      active = false;
      current.disposed = true;
      current.engine?.destroy();
    };
  }, [pair, enable]);
  return <Translation.Provider value={original ? null : memory}>
    {(available || memory) && <div className="prose-controls" lang={locale}>
      {memory ? <>
        {!original && <span>{t('Machine translation. Original text available.')}</span>}
        <button type="button" onClick={() => setOriginal(!original)}>{t(original ? 'Show translation' : 'Show original')}</button>
      </> : <button type="button" onClick={enable}>{t('Translate descriptions on this device')}</button>}
    </div>}
    {children}
  </Translation.Provider>;
}

export function LocalProse({ text }: { text: string }) {
  const translate = useContext(Translation);
  const [result, setResult] = useState<{ source: string; value: string }>();
  useEffect(() => {
    if (!translate) return;
    let active = true;
    void translate(text).then(value => {
      if (active && value !== text) setResult({ source: text, value });
    });
    return () => { active = false; };
  }, [translate, text]);
  return translate && result?.source === text
    ? <span lang={currentLanguage()} title={text}>{result.value}</span> : <>{text}</>;
}
