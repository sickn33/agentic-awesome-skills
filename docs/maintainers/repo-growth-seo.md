# Repo Growth SEO Playbook

This document keeps the repository's GitHub-facing discovery copy aligned with the SEO-focused user docs.

## What readers should find

Lead with **Agentic Awesome Skills**, the library of reusable `SKILL.md` instructions for AI coding agents. Explain how readers can try one skill, install a pack or compare skills with AAS Core. Use the former name **Antigravity Awesome Skills** once in the project history so returning users can identify the repository.

| Reader goal | Main destination | Next step |
| --- | --- | --- |
| Find reusable AI skills | [Homepage](https://aaskills.tech/) | Browse the [catalog](https://aaskills.tech/core/) or inspect an individual skill |
| Use AAS Core in Codex or ChatGPT | [Hosted plugin](https://aaskills.tech/plugins/aas-core/) | Review access limits and [open the official listing](https://chatgpt.com/plugins/plugin_asdk_app_6ae34d602f74819183e75f3190913fd3) |
| Set up the full local catalog | [Core guide](https://aaskills.tech/docs/aas-core/) | Follow the Codex or Claude Code setup and preview a plan |
| Install a pack for a specific task | [Packs](https://aaskills.tech/plugins/) | Compare the included skills and follow the installation guide |

Make the hosted plugin page reachable through ordinary HTML links from the pack directory, Codex guide and Core overview. Give the plugin page a descriptive title mentioning Codex and ChatGPT and a direct installation link. Verify the links in the initial HTML and after hydration. Keep each page's existing canonical URL. Explain that some hosted entries are available for discovery only and that the agent chooses the skills.

## GitHub About settings

Use `npm run sync:metadata -- --dry-run` to preview the description, homepage and topics for the release snapshot. Check the public values with `npm run audit:consistency:github` from the released checkout. The [local release finalizer](release-finalization.md#catalog-and-search-visibility) refreshes the count from the latest stable tag's `skills_index.json` after public verification. The shared copy and topic list live in `tools/config/github-about.json`. Only a separate, explicitly authorized settings change should replace the homepage, topics or custom description.

The homepage field should point to `https://aaskills.tech/`. GitHub remains the canonical source for files, licenses and releases.

For the social preview, lead with the library name and a concrete task. Keep text legible at thumbnail size and use the current skill count only if it can be refreshed with the release.

## Release notes checklist

When publishing a release:

- include a title that names the main user-facing use case, not only the internal codename;
- mention newly supported tools, new bundles, and onboarding improvements early;
- link back to the most relevant docs in `docs/users/`;
- keep the first paragraph useful to someone who found the release page from Google.

Suggested opening structure:

1. one-sentence release summary with tool/use-case language;
2. top changes that matter to new and returning users;
3. links to install, bundles, workflows, and relevant comparison pages if needed.

Suggested release template:

```md
## [VERSION] - YYYY-MM-DD - "User-facing title"

> Describe the new skills or workflows a reader can use in this release.

Start here:

- AAS Core guide: `docs/users/aas-core.md`
- Direct skill distribution: [GitHub skill installation](../users/getting-started.md#install-one-skill-from-github)
- Choose your tool: `README.md#choose-your-tool`
- Specialized plugins: `README.md#recommended-specialized-plugins`
- Bundles: `docs/users/bundles.md`
- Workflows: `docs/users/workflows.md`

## What's new

- New skills with clear use-case language
- New bundles, workflows, or onboarding docs
- New tool support or compatibility improvements

## Improvements

- Reliability and installer updates
- Quality, validation, or metadata updates
- Security or maintenance work that affects users

## Who should care

- Claude Code users
- Cursor users
- Codex users
- Gemini CLI users

## Credits

- Contributors and merged PRs
```

## Discussions checklist

Suggested pinned discussion topics:

- `Start here — find and install your first skill`
- `Compare the hosted AAS Core plugin and local setup`
- `Choose a skill, pack or workflow for your project`

Discussion posts should:

- link to the tool-specific docs in `docs/users/`;
- answer one search intent cleanly;
- end with a single clear next step such as install, star, or compare.

## Content maintenance rules

- Keep README, GitHub About description, and tool-specific user docs semantically aligned.
- Avoid cannibalization by giving each user doc a distinct primary intent.
- Prefer honest comparisons over absolute claims.
- Do not use SEM or paid language in discovery docs unless strategy changes later.

## Technical discovery checks and measurement

Keep an indexable page useful in its initial HTML. Plugins must expose every
editorial pack and its real catalog links; Workbench must describe the review
workflow and its in-memory, non-applying boundaries before JavaScript loads.
Skill snippets use the skill's description without prepended dates or generic
installation copy. The 160-character editorial budget is a readability choice,
not a Google indexing requirement.

`npm run app:build` checks generated discovery content, every skill's initial
instructions, the directory, FAQ/content consistency and pack links. Run
`npm run check:live-seo` after deployment: it also samples route families and
requires actual HTTP 404 responses with `noindex` for missing routes. Passing
these checks establishes technical evidence, not rankings or AI citations.

For a visibility review, export dated daily data from Google Search Console and
Bing Webmaster Tools. Record the exact property and filters. Google’s
`sc-domain:aaskills.tech` includes other protocols and subdomains. Keep it
separate from the URL-prefix property `https://aaskills.tech/` and the old
GitHub Pages site. Record the
last complete date in each export and compare equal complete periods, normally
28 days. Keep site-wide and page-level results separate, and distinguish Google
Web, available AI reports, Bing Web/Chat and AI citations. A citation is not a
visit. Preserve raw exports outside the repository; do not interpret an absent
date as zero, an invalid chart date as a valid measurement, or a stale indexing
report as proof of post-deployment recovery. Use `traffic:normalize` for existing
snapshot formats rather than inventing another metric pipeline. Record access
failures and unavailable field performance data as unknown.

Inspect `/plugins/aas-core/` in each engine separately. Check the live HTTP
status, canonical, sitemap entry and referring pages before requesting a crawl.
A successful sitemap read does not guarantee that any individual URL was indexed.
Measure search clicks, visits to the plugin listing, installations and distinct
plugin users separately. Worker requests can include several calls for a single task.

Google's [AI features guidance](https://developers.google.com/search/docs/appearance/ai-features)
keeps ordinary SEO fundamentals relevant and requires no special AI markup.
Its [documentation updates](https://developers.google.com/search/updates) state
that `llms.txt` does not affect Google Search visibility and that FAQ rich results
were retired in May 2026. Useful visible questions and answers can remain;
`FAQPage`, `SearchAction`, or crawler allow directives are not evidence of ranking
or citation gains. Never infer a penalty or causation from a release followed by
short-term traffic movement.

## Notify search engines after verified changes

Preserve established URLs, canonical targets, crawlable links and useful initial
HTML. Check both initial HTML and hydrated metadata. Missing routes must remain
excluded. A temporary catalog request failure must not mark a valid skill as
missing.

The sitemap uses [page-specific update dates](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
from guide history. For skill pages it dates an introduction only while its
`SKILL.md` is unchanged. Later edits can touch hidden frontmatter alone, and
the partial Git checkout lacks historical file contents. Ambiguous dates and
dates from shallow history are omitted. A verified shallow Vercel release can
reuse the exact sealed sitemap if every route still matches. Build time and
`date_added` are never used as substitutes.

Each web build generates `indexnow-manifest.json` after prerendering. It
fingerprints the title, description, main text, heading levels and links on each
page. It ignores the app shell, generated repository refs, embedded styles and
scripts, and related-topic navigation. The manifest also records digests of the
sitemap and [public ownership key](https://aaskills.tech/indexnow-key.txt).

The canonical domain runs on Vercel. Only the Vercel production build for this
repository's main branch takes a read-only snapshot of the previous public
manifest. It stores public URL fingerprints and the new deployment commit in
`indexnow-previous.json`. On the first deployment it checks the existing
sitemap against the public catalog count and samples up to 64 editorial pages.
An unknown prior fingerprint never triggers a bulk resubmission.

The published-tag Pages workflow runs after the release. On first deployment
it verifies the Vercel commit, all canonical routes, page fingerprints and
ownership key against the tested release artifact. Each sitemap is checked
against its own digest because optional dates can differ on shallow checkouts.
Only then does it [notify IndexNow](https://www.indexnow.org/documentation)
about added, changed or removed URLs. Builds, previews, main-branch CI and
visits never submit anything. Notification errors do not block publication.
Only verification reads are retried.

For an authorized site-only Vercel patch, use a fresh private path outside
the checkout. Before promotion, capture the live site. During bootstrap you
can append a JSON file of selected canonical skill paths as the final argument
to `capture`. It accepts at most 128 sampled pages in total.

```sh
node apps/web-app/scripts/indexnow.js capture "$PRIVATE_DIR/before.json"
```

After testing the candidate and verifying its promotion to aaskills.tech,
run the following once from the same tested build.

```sh
node apps/web-app/scripts/indexnow.js notify-live-site apps/web-app/dist "$PRIVATE_DIR/before.json"
```

Keep the local URL receipt and response codes. The helper creates the receipt
exclusively before the first POST. A repeat with the same path will stop.
Check Bing Webmaster Tools after any uncertain response before considering a
manual retry. HTTP 200 confirms receipt and 202 indicates acceptance pending
verification. Neither establishes crawling, ranking or AI citations.

For Google, request indexing of a small set of materially changed priority pages
in Search Console after checking the live page. Avoid repeated requests for the
same unchanged URL; retain the existing sitemap and compare complete periods.
