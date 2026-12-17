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

Use `npm run sync:metadata -- --dry-run` to preview the description, homepage and topics for the release snapshot. Check the public values with `npm run audit:consistency:github`. The catalog count comes from `skills_index.json`. Keep the topic list in `tools/scripts/sync_repo_metadata.py` so it has a single owner.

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
HTML when editing the site. Check both initial HTML and hydrated metadata:
missing routes must remain excluded, while a temporary catalog request failure
must not mark a valid skill as missing. Sitemap `lastmod` is optional; emit it
only from verified page-specific history, never from the build date or an
unrelated repository commit.

The public ownership proof for IndexNow is
`apps/web-app/public/indexnow-key.txt`, served at
`https://aaskills.tech/indexnow-key.txt`. This protocol key is deliberately public;
it is not a private account credential. After a successful production deployment,
verify that URL returns HTTP 200 and exactly the tracked key bytes. Submit only
canonical public URLs actually added, changed or removed by the deployment to
`https://api.indexnow.org/indexnow` as JSON containing `host: "aaskills.tech"`,
`key` (the file contents), `keyLocation` (the public URL above), and `urlList`.
Do not submit preview domains, private URLs, unchanged catalog history, or
repeated batches just because indexing is pending. This is an explicit maintainer
notification; builds and page visits do not send it automatically.

Record the response and submitted URLs privately. Check Bing's IndexNow report
for receipt; acceptance is not proof of crawling, indexing, rankings or AI
citations. See the [official setup and limits](https://www.bing.com/indexnow/getstarted).
For Google, request indexing of a small set of materially changed priority pages
in Search Console after checking the live page. Avoid repeated requests for the
same unchanged URL; retain the existing sitemap and compare complete periods.
