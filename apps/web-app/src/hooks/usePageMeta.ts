import { useEffect } from 'react';
import type { SeoMeta } from '../types';
import { getCanonicalUrl, setPageMeta } from '../utils/seo';
import { alternates, pageCopy, parseRoute, schema } from '../i18n/locales.js';

export function usePageMeta(meta: SeoMeta): void {
  const pathname = window.location.pathname.slice(import.meta.env.BASE_URL.replace(/\/$/, '').length);
  useEffect(() => {
    const page = parseRoute(pathname);
    const { locale, route } = page || {};
    if (locale && locale !== 'en' && route) {
      const { title, description } = pageCopy(locale, route, typeof __CATALOG_COUNT__ === 'number' ? __CATALOG_COUNT__ : 0);
      setPageMeta({ title, description, canonicalPath: pathname,
        jsonLd: (url: string) => schema(locale, title, description, url) });
    } else {
      setPageMeta(meta);
    }
  }, [meta, pathname]);
  useEffect(() => {
    const route = parseRoute(pathname)?.route;
    const base = window.location.origin + import.meta.env.BASE_URL;
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(node => node.remove());
    if (route) for (const [lang, path] of alternates(route)) {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = lang;
      link.href = getCanonicalUrl(path, base);
      document.head.append(link);
    }
  }, [pathname]);
}
