import { dictionaries } from './i18n/locales.js';
import { currentLanguage } from './i18n/site';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/outfit/800.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import './index.css';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

function render() {
  createRoot(rootElement!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

const locale = currentLanguage();
if (locale === 'en') render();
else {
  // Keep the English entry free of language packs. A failed chunk leaves
  // the normal app usable with its original source strings.
  void import(`./i18n/${locale}.json`).then(module => {
    dictionaries[locale] = module.default;
  }).catch(() => console.warn('Language pack unavailable. Using English.')).then(render);
}
