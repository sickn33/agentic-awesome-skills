export const languages = {
  en: 'English', 'pt-BR': 'Português (Brasil)', de: 'Deutsch',
  id: 'Bahasa Indonesia', es: 'Español', 'zh-CN': '简体中文',
};
export const dictionaries = Object.create(null);
export const routes = ['/', '/core/', '/plugins/', '/docs/', '/aas-core/'];
export const locales = Object.keys(languages).filter(code => code !== 'en');

export function translate(locale, source, values = {}) {
  const dictionary = dictionaries[locale];
  const text = dictionary && Object.hasOwn(dictionary, source) ? dictionary[source] : source;
  return text.replace(/\{(\w+)\}/g, (original, name) => Object.hasOwn(values, name) ? values[name] : original);
}

export function parseRoute(pathname) {
  if (pathname.startsWith('/skill/')) return null;
  const path = pathname.endsWith('/') ? pathname : pathname + '/';
  const locale = locales.find(code => path.startsWith('/' + code.toLowerCase() + '/'));
  const route = locale ? path.slice(locale.length + 1) : path;
  return routes.includes(route) ? { locale: locale || 'en', route } : null;
}

export function localizedPath(locale, path) {
  const route = path.split(/[?#]/, 1)[0];
  return locales.includes(locale) && parseRoute(route)?.locale === 'en'
    ? '/' + locale.toLowerCase() + path : path;
}

export function alternates(route) {
  return [...Object.keys(languages), 'x-default'].map(lang => [lang, localizedPath(lang, route)]);
}

const copy = {
  '/aas-core/': ['AAS Core', 'Your agent finds and chooses skills. Core checks the selection and returns a stack for you to review.', 'Check the selection', 'Core validates structure and references. Your agent judges which skills fit. The local MCP does not install skills or run their scripts.'],
  '/': ['AI agent skills', 'Explore {count} reusable AI agent skills for Claude Code, Codex, Cursor and other coding agents.', 'What is AAS?', 'A skill is a file of instructions, with examples and resources. Your agent reads it to carry out a task.'],
  '/core/': ['Skill catalog', 'Find the skills for your next project.', 'Explore {count} reusable playbooks.', 'Read the instructions and requirements before choosing.'],
  '/plugins/': ['Skill packs', 'Install related skills as one pack.', 'Choose your work', 'Browse packs and their included skills.'],
  '/docs/': ['AAS Guides', 'Setup, usage and reference.', 'New to AAS?', 'Install AAS and try your first task.'],
};

export function pageCopy(locale, route, total) {
  const count = total.toLocaleString(locale) + (route === '/' ? '+' : '');
  const [heading, description, subheading, detail] = copy[route].map(key => translate(locale, key, { count }));
  const title = heading + ' | Agentic Awesome Skills · ' + languages[locale];
  return { heading, title, description, subheading, detail };
}

export function schema(locale, title, description, url) {
  return { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, inLanguage: locale, url, mainEntityOfPage: url };
}
