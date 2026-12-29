# Website languages

The English routes remain the defaults. The five additional language packs cover
the home page, AAS Core overview, catalog, packs and guide index. The URL controls
the selected language. A tab remembers it when visiting a shared English page.
The picker preserves query parameters and fragments. No IP or user-agent redirects
are involved.

## Release behavior

The normal web prerender uses local JSON files to emit five routes per language,
including a small initial HTML summary, self-canonical URL, alternate links,
localized social metadata and a WebPage schema. The sitemap uses the same route
list. No inference runs in build or CI. The catalog count is interpolated at
render time. Each skill still has one canonical page, and the original files,
plugin identifiers, command lines and copyable prompts remain unchanged.

Each English sentence is its own key. An edit that has no matching translation
falls back to the source rather than displaying a stale translation. The browser
loads only its selected dictionary. The language files do not get regenerated
on every version bump. New interface concepts need new wording to become part
of the curated dictionary. Keep placeholders and product identifiers intact.

## Runtime translation

LocalProse takes public catalog descriptions, pack descriptions, plain guide
paragraphs and selected catalog help text. The browser Translator API translates
eligible English prose on the device when a model is available. If the browser
requires a download, the user can activate it. Support varies across devices
and language pairs. There is no remote translation provider or billing fallback.

The in-memory cache is bounded by 500 distinct input strings per translator.
A new description is a new key. Rejected translations, missing language support,
some command-like text, and restrictive statements retain their source text.
These checks are heuristic. The original remains accessible through the page
control. Machine translations never enter search metadata or source files.
The translations do not cover every page, every example or every Markdown block.

## Local checks

Run `npm run test -- --run src/i18n` from the web app. Run `npm run app:build`
from the repository root to verify the generated pages. In preview, open
`/pt-br/core/?q=react`, inspect a skill, return to the results and change the
language. Check that the search survives, the HTML language and canonical URL
match the route, and the plugin ID and setup commands match the English page.
