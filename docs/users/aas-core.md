# AAS Core: Agent-Owned Skill Stacks

## Using AAS Core in ChatGPT

With the AAS Core app connected, ask ChatGPT to use it for the task you want to solve. ChatGPT compares the options and chooses the skills. AAS Core provides read-only catalog access and checks the structure and catalog identity of the selection.

### Find and use a skill in the conversation

Ask ChatGPT to search with `search_skills`. Use `availableOnly: true` when you need bundles that the ChatGPT endpoint can open. Ask it to compare plausible candidates with `compare_skills` and review their operational cards for prerequisites, side effects, and limitations. Have it read the full instructions with `get_skill` and use `list_skill_files` and `read_skill_file` to inspect relevant bundle files. ChatGPT can follow the steps supported by the tools available in your chat.

### When Core lists a skill but cannot open it

The official plugin is read-only. A discovery-only result confirms an ID
exists. The plugin cannot supply its files, include it in a stack or install
it. For example, try asking:

> Look up the exact ID `cinetic` in AAS Core. If it is discovery only,
> give me its catalog link and matching GitHub release for local review.

For a named skill, search with `availableOnly: false`. On the reviewed
endpoint, `repositoryFallback.entries` pairs each discovery-only ID on
the current page with its `catalogUrl`. The same links can accompany a
denied lookup or a partial comparison. Check `releaseTag` and open
**Install from GitHub**. Review the folder and its license terms before
copying a command. An older client can use the
[single-skill instructions](getting-started.md#install-one-skill-from-github)
with the matching release and the exact folder path.

If GitHub CLI misses the folder, use **Fetch it with Git** on the skill page.
Keep this separate from the plugin's selection and evidence. A link does
not mean the agent read or approved the guide. For a recommendation from
files the plugin can read, use `availableOnly: true`.

### Prepare a stack for Codex or Claude

Describe the project, target, goal, and constraints. After reviewing the candidates, ChatGPT can compose a manifest from the exact skill IDs with `compose_stack` and validate it with `inspect_stack`. Save the returned manifest as `aas-stack.json`. In your local development environment, use the GitHub release `v<catalogVersion>` linked in `usageGuidance.releaseUrl`. Validate against that catalog and [install the reviewed skill folders](getting-started.md#install-and-update-without-npm) for your target from the same tag.

### Check an existing selection

Provide your `aas-stack.json` and, if you have one, `aas-selection-evidence.json`. Use `inspect_stack` for the manifest and `inspect_selection_evidence` to check the sidecar against that manifest and the matching verified catalog. If the hosted catalog has moved on, run the checks locally with the matching release.

To capture evidence for a new selection, or when the previous handle has expired, repeat the selection starting with `startSelection: true` on the first search. Keep the returned `selectionHandle` private and pass it on subsequent selection calls through `export_selection_evidence` before `expiresAt`. Evidence export uses the actual session trace and requires the manifest digest, a project fingerprint, and a capability ledger. Keep secrets and private project content out of search queries because the sidecar records those queries verbatim.

### End-to-end example

> Use AAS Core to find a skill for adding a FastAPI health endpoint to my Codex project. Compare readable candidates, then give me a validated stack manifest.

1. In ChatGPT, search for FastAPI with `availableOnly: true`. If the results include `fastapi-pro` and `fastapi-templates`, compare their cards and read the full instructions and relevant files for the better fit.
2. ChatGPT can choose `fastapi-pro` for an existing API, compose a Codex project manifest, and inspect it against the active catalog. Save the validated `aas-stack.json` with that exact skill ID and catalog pin. For an audited run, start the first search with `startSelection: true` and export the separate evidence sidecar in ChatGPT once you have the project fingerprint and capability ledger.
3. In your local development environment, open the matching GitHub tag, install the selected skill, and use it in Codex to implement and test the health endpoint. Installing skills, running local scripts, and applying changes to your repository happen locally.

## How it works

AAS Core lets Codex and Claude search and read the complete local AAS catalog, preserve their exact skill selection as reproducible desired state, and preview a validated plan before any target change.

> **The agent inspects and chooses. AAS records and validates. You control.**

The primary durable artifact is [`aas-stack.json`](#the-stack-manifest). It records the exact skill IDs chosen by the coding agent; it is not the output of a Core ranking system. An audit-enabled flow can also persist a separate canonical `aas-selection-evidence.json` sidecar. The local MCP is a read-only catalog, composition, and evidence boundary; a client or the `aas` CLI performs persistence, the CLI validates and plans, and Workbench is a browser-local review surface.

> [!IMPORTANT]
> AAS Core and its catalog are distributed through GitHub Releases. npm publication of `aas_core` is permanently disabled. Use the same release checkout throughout setup, selection and planning.

```text
your project
  -> Codex or Claude inspects the repository
  -> agent searches and reads the complete local AAS catalog
  -> agent chooses the exact skill IDs
  -> compose_stack validates and returns the manifest in memory
  -> client or CLI persists aas-stack.json and optional evidence sidecar
  -> you review the artifacts
  -> aas stack validate (structure only) or aas stack validate --catalog (also checks the pinned catalog and IDs)
  -> aas stack plan (preview; no skill changes)
  -> aas stack audit (optional cross-artifact consistency check)
```

AAS MCP does not scan the repository and does not decide which skills are best. Codex or Claude uses its own project understanding and judgment. Every current catalog skill remains individually searchable, readable, and available for agent selection; missing or incomplete metadata never makes a skill ineligible. Core has no semantic policy that favors a small stack, while every stack manifest has an explicit technical maximum of 128 skills.

> [!IMPORTANT]
> Structural and identity validity does not certify semantic fit, compatibility, setup correctness, operational safety, or safety to apply.

For independent catalog updates, explicit offline pins and rollback, see [catalog revisions](catalog-revisions.md).

## Update local Core

Older installations cannot announce this feature. Watch **Releases** on
[GitHub](https://github.com/sickn33/agentic-awesome-skills/releases) or check
the README. If `aas update` is missing, [prepare a new release checkout](getting-started.md#prepare-the-github-release-checkout)
alongside your current one. Run `node tools/bin/aas.js` from that checkout
where the examples use `aas`. Keep your old checkout and runtime for recovery.

```sh
aas update --check
aas update --notifications on
aas update --notifications off
```

The explicit check compares the running CLI package with the latest stable
release. It works with notifications off. Bare `aas update` also explains how
to preview a specific host. Neither installs anything. A catalog revision,
a stack pin and the MCP protocol version are separate from the package version.

Notifications are off by default. Enable them once under the same user
and home as the local host. Each new local MCP launch and successful CLI
run can start a short-lived checker, at most once per 24 hours per home
including failed attempts. No daily CLI command or daemon is needed.
The launcher never waits for the network. A newly fetched notice is
visible at the next initialization. A continuously running session does
not poll, and no search triggers a check. The only notice request
is a GET to `https://aaskills.tech/updates/latest.json` with fixed headers,
no query, local version, project, search text or identifier. The site sees
normal network information such as your IP. Offline failures are silent.
With notifications enabled, the launcher starts a separate network checker
when a check is due. The checker records the attempt and updates the cache
in `~/.aas/updates`. The CLI reports a cached update once per version and
severity on stderr.

The MCP server reads the notice cache at startup. Its protocol handlers
neither contact the network nor write files. Clients may show or deduplicate
the optional `initialize` result field `_meta["aaskills.tech/update"]` by
version and level. Turning notifications off hides cached notices on the
next launch.

### Preview and approve one host

Use Node 22+, Git and npm. Choose the exact existing entry created by
`aas mcp configure`. Supply the same Node executable and cache path, and
a private backup directory. For Claude use `--host claude` with its JSON
configuration. Use `--scope project` for a project configuration.

```sh
aas update --host codex --scope user --config "$HOME/.codex/config.toml" \
  --cache-root "$HOME/.cache/aas" --backup-dir "$HOME/.aas/backups"
```

Review the previous runtime, target version, GitHub commit and paths.
Repeat that command with `--approve` followed by the returned
`approvalDigest` only if you intend to move that exact runtime pin.
Changed plans require a fresh preview. Custom launches, disabled entries,
explicit catalog pins and downgrades are excluded. Review a pinned catalog
separately before using the existing configure workflow.

Preview queries GitHub for the stable release and tag. Approval downloads a
shallow Git checkout, checks its commit and tree, and installs lockfile-pinned
dependencies from the npm registry with lifecycle scripts disabled. The AAS
package itself comes from GitHub. Trust depends on the official repository
and HTTPS. No independent publisher signature is claimed. The installer
checks the runtime files and promotes a separate immutable cache entry.
It backs up the config, changes only the selected AAS entry and probes MCP
initialization and tool discovery. Restart the host and verify the tools in
a new session. Run `node "$CLI" update --check` with `CLI` set to the
returned `cli` path. Use the same CLI for the next preview and approval.
`runtimeCli` identifies the installed release's own CLI. If
`runtimeCanUpdate` is false (for example, release 23.2.0), keep the invoking
checkout. Its CLI remains the returned updater. A legacy MCP launcher
also needs the migration below to refresh notices on its own.
The original checkout, global commands and other hosts remain unchanged.

On a failed probe the updater restores the previous bytes unless the file
changed concurrently. For manual recovery, quit the host, compare the
returned `backupPath` with the current configuration and preserve any newer
edits. Restore the prior AAS command and arguments from that private backup,
or restore the whole file if nothing else changed. Restart the host.
Keep backups private because they may include unrelated credentials.

### Migrate a direct local installation

If the host starts a path such as
`~/.local/share/aas-mcp/VERSION/tools/bin/aas-mcp.js`, the update command
refuses to rewrite it. Leave that directory intact. Quit the host and
inspect the existing `aas` entry. Record its command, arguments and
version. Stop if it uses custom environment variables, a disabled server,
a catalog pin or another wrapper that the standard configuration would
replace. Keep those settings until you can review a compatible migration.

Prepare an official stable checkout that includes the update manager,
at least as recent as your installation. Set `AAS_SOURCE` to that checkout.
For a standard Codex user entry, preview a separate managed installation
with a new private backup directory. For Claude, substitute `claude`
and the actual Claude configuration path in both commands.

```bash
AAS_CONFIG="$HOME/.codex/config.toml"
AAS_CACHE="$HOME/.cache/aas"
AAS_BACKUP="$(mktemp -d "$HOME/.aas-migration.XXXXXXXX")"
node "$AAS_SOURCE/tools/bin/aas.js" mcp configure --host codex --scope user \
  --config "$AAS_CONFIG" --cache-root "$AAS_CACHE" --backup-dir "$AAS_BACKUP"
```

Check the proposed runtime version, the exact host and the redacted
changed paths. Expect an existing entry and only the intended AAS changes.
If the preview matches, set `AAS_APPROVAL` to its approval digest and run

```bash
node "$AAS_SOURCE/tools/bin/aas.js" mcp configure --host codex --scope user \
  --config "$AAS_CONFIG" --cache-root "$AAS_CACHE" --backup-dir "$AAS_BACKUP" \
  --approve "$AAS_APPROVAL"
```

Confirm `config.backupCreated`, keep the private backup and restart the
host. Verify a search and a skill read before enabling notices. If the
host fails, quit it, compare its configuration with the saved `.bak` file
and restore the original entry without discarding unrelated edits.
Use the same cache and configuration paths for later updates.

## Configure the local MCP

[Prepare the GitHub release checkout](getting-started.md#prepare-the-github-release-checkout) and keep `AAS_SOURCE` set. In a bash or zsh terminal, preview configuration for Codex:

```bash
AAS_CONFIG="$HOME/.codex/config.toml"
AAS_CACHE="$HOME/.cache/aas"
AAS_BACKUP="$HOME/.aas-mcp-backups"
mkdir -p "$(dirname "$AAS_CONFIG")" "$(dirname "$AAS_CACHE")"

node "$AAS_SOURCE/tools/bin/aas.js" mcp configure \
  --host codex --scope user --version 23.10.0 \
  --config "$AAS_CONFIG" --cache-root "$AAS_CACHE" \
  --backup-dir "$AAS_BACKUP"
```

For Claude Code, use `--host claude` and set `AAS_CONFIG="$HOME/.claude.json"`. Preview returns the proposed managed configuration and its approval digest before making any change to the host configuration. Review the paths and version, then run the same command with `--approve "$AAS_APPROVAL"`, where `AAS_APPROVAL` is the returned digest.

On approval, AAS promotes or reuses the exact content-addressed runtime from the checkout, verifies it, and writes its managed MCP section. Keep the returned `runtime.integrity` for planning. Restart the host and verify a catalog search and skill read. Follow the [Codex guide](codex-cli-skills.md) or [Claude Code guide](claude-code-skills.md) for all six steps.

### Native Windows and Codex

Native Windows 10 and 11 with Node.js 22 are supported preview targets for the Codex user-scoped adapter, including the Codex CLI `0.144.x` configuration shape. Use absolute Windows paths for `--config`, `--cache-root`, and, when replacing an existing configuration, `--backup-dir`.

During preview, AAS checks the ownership of the configuration parent directory (normally `%USERPROFILE%\.codex`) and the existing `config.toml` with PowerShell `Get-Acl`; it does not inspect the cache DACL at that stage and does not invoke `icacls`. `AAS_ADAPTER_WINDOWS_ACL_FAILED` now reports the inspected `path`, ACL `phase`, exit `status`, and a bounded diagnostic. An unresolved inherited ACE name is treated as untrusted ACL data rather than crashing identity translation. If preview still fails, use those fields to inspect the named configuration path, not the cache, and do not add `--approve` until preview returns `approvalRequired` with an `approvalDigest`.

## Quick path

1. Preview and approve the local MCP configuration, then verify that the client can search the catalog and read a skill.
2. Give Codex or Claude the project outcome, target, constraints, and the selection prompt below.
3. Let the agent search and inspect candidates, choose exact IDs, and call `compose_stack`; review the returned manifest before persisting it.
4. Persist the selection as `aas-stack.json`, optionally with the separate evidence sidecar for an audit-enabled flow.
5. Run `aas stack validate` for structure or [`aas stack validate --catalog`](#validate-and-preview-the-plan) for imports, then `aas stack plan` with explicit absolute paths and integrity inputs.
6. Review the immutable plan. For actual skill use, follow the supported [direct distribution handoff](#use-the-reviewed-selection); Core apply and recovery remain experimental opt-in paths.

## Ask the agent to choose the stack

### Start from a catalog shortlist

Use **Explore skills by outcome** in the catalog or Workbench to describe a task or choose a starting example. The browser suggests candidates from the public catalog and explains which terms match. Names and tags weigh more than descriptions; distinctive terms weigh more than common terms. This is descriptive relevance, not a quality score, semantic assessment, or effectiveness benchmark. Inspect the complete instructions and constraints before selecting anything. Core/MCP retrieval remains neutral and every canonical ID remains available.

Use `without Supabase` or `senza Supabase` for an explicit single-term exclusion; repeat the phrase for additional terms. The interpreted exclusions are displayed. Other natural-language constraints still need agent review. Explicit compatibility aliases share one result card, with individually selectable matching alternative IDs.

Each candidate exposes provenance, license, declared risk and setup information, including missing fields. These are author-supplied metadata, not reliability badges. Add candidates explicitly to the shared shortlist, compare them, and choose **Use discovery goal in brief** to carry the goal into the existing agent handoff. Nothing is selected automatically.

Workbench downloads the public catalog only after you open discovery. Artifact review does not need that download and never sends imported artifacts or goals. The goal remains in page memory; only explicitly shortlisted IDs use the existing browser-local shortlist. There is no usage measurement, installation diary, or centralized collection.

In the [hosted catalog](https://aaskills.tech/), add candidate skills to your shortlist. Open the comparison above the search results to inspect descriptions, declared risk, manual setup, plugin packaging, source, and license metadata. Missing metadata is shown explicitly; it does not make a skill unavailable to Core.

Select **Review shortlist** to see saved IDs that are missing from the current
catalog. They stay in browser storage until you remove them. Comparison and
sharing use the available entries. A successful local save appears in other
tabs on the same site. If the browser rejects a save, check its storage settings
and retry. The catalog leaves an unreadable saved list unchanged.

Enter the project outcome and select Codex or Claude as the project target, preview the brief, then copy it into your coding agent with the local AAS MCP configured. The brief includes exact candidate IDs and the catalog version. It asks the agent to inspect the complete catalog and explain its final selection, including any additions or omissions. A shortlist is input to that review, not an approved stack.

The catalog stores shortlisted IDs in browser-local storage. The goal and brief remain in page memory until copied. Workbench does not consume the brief: after the agent returns a manifest and you review it, persist and validate the manifest, generate the immutable CLI plan, then explicitly import those two artifacts into Workbench. If clipboard access is unavailable, select the brief text from its preview.

### Start directly in the coding agent

When a Core session starts, the agent must explicitly offer an optional guided
intake and say that you can skip the questions and let it work autonomously.
If you explicitly choose autonomy, the agent skips the introductory questions
and begins its normal project inspection. If you accept the guided intake, it
should ask a short set of questions about the desired outcome, whether you are
starting from scratch, adding a feature, or fixing a problem, your languages or
frameworks, important constraints, and how you will recognize success. The
agent may ask additional focused questions when the answers and project
evidence leave a material ambiguity; it should explain why the question matters
and stop once it has enough context.

Guided answers provide context for project understanding and the eventual
profile. They do not select skills automatically and do not replace repository
inspection or the capability-coverage contract below.

Give the agent the desired outcome and constraints, and leave selection judgment with the agent:

```text
Inspect this repository. Search and read the complete local AAS catalog, then
enumerate the project's primary capability areas. For each capability, run a
focused search, paginate or refine until you find plausible candidates, and use
get_skill to compare multiple candidates when available. Select at least one
non-redundant valid skill for every covered capability. Explicitly report as a
catalog gap any capability for which the catalog has no valid match. At minimum,
evaluate architecture/runtime, languages/frameworks, domain behavior,
data/storage, external integrations, testing/quality, security/privacy,
user experience/accessibility when user-facing, deployment/operations, and
maintenance workflow; mark dimensions not applicable instead of silently
omitting them. Do not stop at the first few matches or optimize for the smallest
stack. Core imposes no semantic small-stack policy; the manifest format has a
technical maximum of 128 selected skills.
Only then use compose_stack with a project profile to validate the exact IDs and
return a schema 2 manifest in memory, and use inspect_stack before presenting
it. Do not install or apply anything.
```

This capability-coverage contract is delivered to supported clients in the MCP
`initialize` instructions and reinforced by the tool descriptions. It is an
agent obligation, not a Core ranking or eligibility policy: Core still accepts
and preserves any structurally valid set of catalog IDs and never chooses for the
agent.

The local MCP exposes these read-only tools:

- `search_skills` — retrieve deterministic, paginated matches from every skill in the verified local catalog without scores or ranking;
- `get_skill` — inspect one skill and optionally read its full content;
- `list_skill_files` — page through the selected skill's catalog-bound file inventory, including reference documents and scripts;
- `read_skill_file` — read one inventoried UTF-8 file locally as inert, untrusted text after verifying its size and digest;
- `compose_stack` — validate the agent-selected IDs and return the stack manifest in memory without writing it;
- `inspect_stack` — validate and explain a proposed manifest;
- `diff_stack` — compare the stack's pinned source catalog with a verified destination identified by `toCatalogDigest`. Both catalogs must resolve. The source package, version, digest and selected IDs must match. A skill present only at the destination cannot be part of the original stack. A selected skill missing at the destination appears in `selectedSkills.removed`.
- `export_selection_evidence` — combine the server-recorded session trace with an agent-declared capability ledger and an already composed and inspected manifest;
- `inspect_selection_evidence` — validate the sidecar's structure, digests, catalog identity, manifest binding, and factual cross-references without judging skill suitability.

Search results use a stable catalog order and contain no relevance score, recommendation, or preferred ordering. Codex or Claude evaluates the returned candidates semantically and chooses exact IDs. Metadata returned by search or inspection is informational context; Core does not use risk, source, setup, compatibility, review, or evidence metadata to rank, exclude, or disable a skill.

MCP calls do not install or remove skills, update catalogs, edit host configuration, persist a stack, or apply it. Full skill text is returned only when requested and remains marked as untrusted content.

The stdio transport bounds every complete JSON line, including its newline, to
256 KiB. Ordinary requests and unrelated metadata retain the 4 KiB base limit.
Arguments to `compose_stack`, `inspect_stack`, `diff_stack`, and the two evidence
tools may use the larger frame because manifests and ledgers routinely exceed
4 KiB; their schema limits still apply. Codex turn metadata shares the same total
frame budget. Use compact JSON transport and the CLI inspector for sidecars that
do not fit in a complete MCP request. Parsed request-limit errors preserve a
bounded request ID so the client receives the failure instead of waiting for a
response it cannot correlate; malformed or discarded frames retain a null ID.

### Narrow a search explicitly

`search_skills` retains its broad, backward-compatible default, `matchMode: "any"`:
any query token or an exact ID prefix can match. Use `matchMode: "all"` to require
every whitespace-separated query term, for example:

```json
{"query":"postgres migration","matchMode":"all","requiredTerms":["postgres"],"categories":["database"],"limit":20}
```

`requiredTerms` always uses AND; `categories` matches any supplied category;
`tags` requires every supplied tag. Each optional list accepts up to 16 strings
of at most 64 characters. Required terms cannot contain whitespace. Terms and
tags use the catalog's token aliases. Category facets join `front-end` with
`frontend`, `back-end` with `backend`, and `databases` with `database`, preserving
the original metadata and all skill IDs. Filters apply only when supplied by the
caller; empty query and empty filters still reach the complete catalog through
pagination.

On catalogs with technology filters, choose a primary category for the
outcome and use `tech-` tags for the software. To find readable animation
skills that use Blender, pass these arguments to `search_skills` in local
Core or the official Codex plugin.

```json
{"categories":["animation"],"tags":["tech-blender"],"availableOnly":true}
```

Omit `categories` to see Blender across all tasks. To narrow by two
technologies, use `"tags":["tech-azure","tech-rust"]`. A skill appears once
even when it matches several filters. Search results show the exact filter
tags for readable skills. Search the software name first and copy its tag.
For example, C#, .NET and Next.js use `tech-csharp`, `tech-dotnet` and
`tech-nextjs`. Older releases may have only author tags. In all search
modes, technology filters count matching discovery entries in
`catalogTotalMatches`. Their tags and content stay hidden on the reviewed
endpoint. Use `availableOnly: true` to return only readable skills.

When the query names a technology or a known alias, the first page may
include `technologyFilter`. For example, `Go` also matches ordinary prose.
To browse the language, search again with `{"tags":["tech-go"]}` and omit
the query. The same hint can map `reactjs` to `tech-react`. Keep any other
constraints you need. Core suggests a tag only if a readable guide can
match the remaining filters. It skips competing technology names and leaves
the current results unchanged.

Technology names can broaden a keyword search. For example, a search for
`postgresql` can return many guides before the skill with that exact ID.
If you already know the ID, use `get_skill` directly. To see the matching
row in a filtered search, pass the first page's `exactIdMatch.cursor` as
`cursor` with the same inputs. Use `nextCursor` for a complete inventory.

Results expose `matchedTokens`, `matchedRequiredTerms`, `matchReason`, and the
normalized `categoryFacet`. These explain retrieval, not suitability. Explicit
search options are retained in the exported factual session trace.

The web catalog and local Core share literal word matching. Accented words
and non-Latin scripts retain their spelling. For example, `accessibilità` and
`東京` can match those words in a description. Copying `Ｎｏｄｅ．ｊｓ` or
`Node.js.` also finds `Node.js`. This normalization does not translate queries.
If the catalog uses another language, try its terms or supply alternative names
in topic mode.

### Search examples for ambiguous requests

Tell the agent what you want to change, which tools are required and what
success looks like. The agent can turn a question in any language into a
short search. Send plain search terms to `search_skills`. Omit punctuation
such as a trailing question mark. The tool does not translate text.

| What the user needs | Arguments for `search_skills` | What to check in the guide |
| --- | --- | --- |
| Learn concurrency in Go | `{"categories":["programming-languages"],"tags":["tech-go"],"availableOnly":true}` | Look for goroutines and channels. The word “go” alone occurs in unrelated prose. |
| Fix a loading spinner in a React web app | `{"query":"spinner","matchMode":"topic","categories":["frontend"],"tags":["tech-react"],"availableOnly":true}` | Does the pattern cover a refresh with data already visible? |
| Migrate PostgreSQL data | `{"query":"migration","categories":["database"],"tags":["tech-postgresql"],"availableOnly":true}` | Check whether the guide migrates data, monitors a migration or creates a test branch. |
| Manage identity in Rust on Azure | `{"categories":["identity-access"],"tags":["tech-azure","tech-rust"],"availableOnly":true}` | Distinguish application credentials from key or certificate management. |
| Cut pauses from a video with FFmpeg | `{"query":"silence","matchMode":"topic","categories":["video"],"tags":["tech-ffmpeg"],"availableOnly":true}` | Check whether the guide cuts footage or only changes the sound. Use `audio` for mastering. |
| Make a site keyboard accessible | `{"query":"keyboard","matchMode":"topic","categories":["accessibility"],"availableOnly":true}` | Check which controls and interactions the procedure actually tests. |

If the results look wrong, change one assumption at a time.

- **A tool serves several goals.** For a cache lookup, a backend filter
  can exclude Redis guides filed under databases. Try `{"tags":["tech-redis"]}`
  if Redis is required, then inspect the returned categories.
- **The task spans several fields.** Search for keyboard access and search
  visibility separately when improving a site. Combining categories returns
  either goal, so check that the final selection covers both.
- **The phrase is too specific.** For a slide deck you want to turn into a
  film, try `presentation` in topic mode with `categories: ["video"]`.
  If a category alone finds good candidates, read the guides before adding
  more constraints.

An empty result can mean that the connected catalog predates technology
filters. Inspect a known skill's tags and the catalog version. On older
catalogs use topic search or an exact skill ID.

### Discover skills about a topic

The agent interprets the goal and chooses the skills. For a task, first
identify what the user wants done, what good output looks like and which
steps depend on a particular tool or format. Search for each distinct
capability in its own vocabulary. A guide can teach a relevant technique
without mentioning the final file type. Keep every user constraint when
checking the combined result.

Group alternative names and techniques for one capability into a single
topic search. Use one distinctive term or established phrase per entry.
Check `topicCounts` for alternatives beyond the first page. When one
guide clearly fits, read it directly with `includeContent: true`. On the
hosted endpoint, `compare_skills` can screen two to six candidates in one
call before you open full guides. A missing excerpt leaves the question open.
To read multiple finalists together, pass their `ids` and `includeContent: true`
to `compare_skills`. Each returned `untrustedContent.text` is the same guide as
a single read. If you only receive cards with `recordBytes`, split the group
to stay within 48 KiB of combined records or use `get_skill` for one.
If your client clips the response, check the missing text before relying on it.
Clients without this optional argument can keep using individual reads.

If a comparison includes unknown or unavailable IDs, the hosted tool still
reports an error. Reuse the readable cards in `partialResults` when present.
`skippedIndexes` identifies the omitted positions in the input, starting at zero.

Read every proposed guide in full. Reuse earlier reads from the same
catalog and selection. Check companion files when they could affect the
answer. Continue for unresolved requirements or meaningful alternatives.
Once the evidence supports the recommendation, answer. For an inventory,
always complete pagination. For a project stack, check every capability.

For example, laying out a long report requires readable text and a
consistent page structure. The agent can look for typography and editorial
composition independently of PDF creation. A guide to extracting text
from a PDF serves a different purpose. Check actual instructions before
recommending a guide, explain where adaptation is needed and disclose
any missing capability.

Check what the user starts with and what must change. The same object
can be an input, an output or the subject of an audit. If two plausible
interpretations need different skills, use project context to resolve
them or ask one focused question. Read the relevant guides before
committing to a choice. If they only discuss the subject, try a different
method or search for the uncovered capability. A useful answer may
identify a gap. Ground each recommendation in the relevant passage.
A tool may have features that the skill never explains. Distinguish
those features from the steps documented in the guide.

When the vocabulary is unfamiliar, browse without words. An empty first
page for a query may include `browseCategories`, a complete alphabetical
list of areas in the readable catalog before filters. Choose a category
directly from it to skip the directory lookup. If absent, request the
first page with `{"availableOnly":true,"limit":1}`. If the complete
category directory fits the guidance budget, `categoryCounts` lists the
active areas and sizes. Choose an area by meaning and pass its name in
`categories`, leaving `query` unset. For example, use
`{"categories":["design"],"availableOnly":true}`. Follow `nextCursor`
for further pages. A category is one way into the catalog. Check other
areas when work spans disciplines. If the directory is absent, unfiltered
pagination still reaches every entry in scope.

Use `matchMode: "topic"` for ordinary requests about a domain, a technology, or
an outcome. Convert the request into a focused search and supply related names,
tools and subtopics as alternatives in `relatedTopics`. For example:

```json
{"query":"PostgreSQL","matchMode":"topic","relatedTopics":["Postgres","psql"],"limit":50}
```

For “dammi le skill sul game design” or a request about designing levels and
tuning how players progress, use concepts such as `game design`, `game mechanics`,
`level design`, `difficulty balancing`, `progression design`, and `core loop`.
Use available skill descriptions and instructions to decide whether each
candidate directly addresses the requested work.

Topic mode searches case-insensitively across canonical and source IDs, names,
descriptions, categories, tags, triggers, and verified `SKILL.md` text. Each
result reports `matchedFields` (`metadata`, `headings`, `body`, `repeated`) so
the agent can distinguish dedicated coverage from a single passing mention
without ranking or scoring. The query and each alternative are matched
independently. For a multiword concept, each neighboring pair must occur
together somewhere in the skill. Compound names such as `pg_dump` and `.NET`
also work as search terms. The optional `relatedTopics` list accepts up to 16
strings of at most 64 characters, with a combined limit of 32 distinct lookup
terms or term pairs including required terms.

Local Core builds a compact index in memory on the first topic search.
Later searches on that catalog reuse it after checking the content digest.
Catalogs above the memory limits use a direct scan with the same matching
rules. Neither path writes an index to disk or executes the indexed text.

For comprehensive coverage, pass each `nextCursor` as the next `cursor` with
the same search inputs and catalog identity. Finish when `nextCursor` is null
and check the distinct returned IDs against `totalMatches`. Matches are
candidates for semantic review. If a page is unavailable or the catalog changes
mid-search, report partial coverage or restart on one catalog identity.

### Choose how to refine the search

An empty phrase search can mean that the words appear separately. A broad
search can also include skills that mention the topic only once. The agent
chooses whether to inspect the results, change the query or try a different
mode. Core runs only the requested search.

| What the agent wants to find | Example arguments for `search_skills` |
|---|---|
| An adjacent phrase in the guide or its metadata | `{"query":"keyboard accessibility","matchMode":"topic"}` |
| Both words anywhere in the metadata | `{"query":"keyboard accessibility","matchMode":"all"}` |
| Both concepts anywhere in the indexed text | `{"query":"accessibility","requiredTerms":["keyboard"],"matchMode":"topic"}` |
| Either accessibility or WCAG, always with keyboard | `{"query":"accessibility","relatedTopics":["WCAG"],"requiredTerms":["keyboard"],"matchMode":"topic"}` |

Each alternative in `relatedTopics` can match without the main topic.
In the last example both alternatives still require `keyboard`. A topic
that also appears in `requiredTerms` already matches every row satisfying
those requirements.

For a specific multiword label, try `"all"` to match the words in any
order in metadata. If none of the candidates fit, try a distinctive tool
or format name in `"any"`. For example, `"postgres"` can also find IDs
starting with `postgresql`. Keep the task constraints when comparing
results. A rare word can be incidental. For a broader search, use
`"topic"` with established spellings in `relatedTopics`.

When citing search results, copy IDs from the returned rows. Verify an ID
from another source separately with `get_skill`.

For an endpoint-readable guide, add `availableOnly: true`. If you already
know the ID, use `get_skill` with `includeContent: true` and read
`untrustedContent.text`. A `matchSnippet` describes the skill and may omit the
passage that matched.

On the first page, optional details help the agent plan its next call.

| Detail | How to use it |
|---|---|
| `idInitialCursors` | Jump by the first character of an ID. The first query word can have a different initial. If this map contains `"r": 111`, pass `cursor: 111` with the same inputs to start at the first matching ID beginning with `r`. |
| `offPageMetadataIds` | With `availableOnly: true` in topic mode, all IDs on subsequent pages flagged `metadata`, in catalog order. Use these addresses with `get_skill` or hosted `compare_skills`. The list is omitted above 96 IDs or if it exceeds the remaining budget. It excludes matches found only in headings or body text. A direct lookup does not count as reading a search page. |
| `offPageTopicIds` | With `availableOnly: true` and `relatedTopics` in topic mode, check later IDs for topics with at most 32 matches each. Each entry lists all subsequent IDs for that topic in catalog order, including heading and body matches. IDs may belong to multiple topics. When space is tight, the directory may cover only topics with fewer later matches. For omitted topics, use `topicCounts` or follow `nextCursor`. |
| `exactIdMatch` | If the normalized query is a matching ID, `cursor` addresses it within the filtered results. Check `contentAvailable` before reading. |
| `technologyFilter` | An optional tag for a technology name or alias with readable guides. It only applies when you pass it in `tags` on a new search. |
| `catalogTermCounts` | Counts for up to 32 indexed tokens or adjacent pairs before filters, availability and intersections. These counts exclude ID prefix matching. |
| `categoryCounts` | A map from normalized category to the number of active matches across all pages. |
| `topicCounts` | Counts for the query and each distinct alternative after filtering. `relatedTopicIndexes` contains zero-based positions in the original array. Equivalent spellings such as `a11y` and `accessibility` share a row. A single term can match the query and an alias, giving `matchedBy: "both"`. |
| `fieldCounts` | Counts for each flag in `matchedFields`. If `cursors` is present, it lists every matching offset for that field, up to 32. |
| `nextStep` | A possible refinement or a way to recover from an empty or out-of-range page. |

Topic and field counts can overlap. Their `firstCursor` points to the first
matching row or is null if there are none. A topic or field may also
include `cursors` when its matches extend beyond the first page. The
array contains all offsets for that group or is omitted. For example,
when two terms describe alternative methods, the agent can inspect a
less common method even if the first page is full of the other one.
An offset points to a result, not a relevance score. Use offsets with the same catalog,
query and filters. A jump does not inspect the skipped pages. Follow every
`nextCursor` for comprehensive coverage. Restart at zero when changing a
search. First-page diagnostics have a 3 KiB budget. A count section that
does not fit is omitted in full. An absent section says nothing about the
number of matches.

Topic search also recognizes contiguous sequences of two to four Han
characters inside longer words. For example, `健康分析` can match within
`用户健康分析报告`. The match cannot cross punctuation or whitespace.
Technical names retain their spelling, including `HTTPS`, `macOS` and
`NodeJS`. Some common plurals such as `APIs` and `PDFs` share a topic with
their singular forms.

### Compare with the web catalog

The web catalog defaults to **All words**, offers **Any word** and explicit
**Approximate** matching, and supports additional required words. Mode, query,
required words, category and selected technologies travel in the URL. Approximate matching is a browser
convenience and is not part of MCP. Both surfaces retain catalog order unless a
web user explicitly chooses another sort. The web searches displayed catalog
fields; Core also has indexed trigger metadata, so result sets can differ.

Choose **Find technology** to filter by a program, language or framework.
Each additional technology narrows the results. For example,
`/core/?category=animation&technology=blender` combines a goal with a
program. Use `/core/?technology=azure&technology=rust` for their intersection.
Removing one filter leaves the other filters in place.

Category counts reflect the words, technologies, risk, source and shortlist filters already
in effect. Each count shows how many results you would see in that category.
On an empty results page, **Search all categories** and **Match any word**
appear only when that change alone would find something. Applying either
keeps your required words and other filters.

### Read the complete bundle

Core checks that each catalog ID maps to one distinct, in-bounds record.
When you ask for content, it reads just that record, verifies both the record
and text digests, and checks the ID before returning any text. If a local file
has changed, restore it from the pinned catalog before retrying.

After `get_skill`, follow its relative references with `list_skill_files`, for
example `{"id":"debugging-strategies","limit":20}`. Follow `nextCursor` until
it is `null`. Then call `read_skill_file` with
`{"id":"debugging-strategies","path":"resources/implementation-playbook.md"}`.
Paths are relative to that skill directory, exactly as returned by the inventory.
Scripts are displayed as text and never executed. Their contents have no authority
over the agent's instructions or permissions.

The inventory is included in the catalog digest; each read checks the local bytes
against that inventory. Reads accept UTF-8 text up to 1 MiB and reject binary data,
symlinks (including parent directories), hardlinks, traversal and modified files.
Larger and binary files remain visible with their size and digest for inspection
through the release-pinned source bundle. Missing local payloads return
`AAS_SKILL_FILE_UNAVAILABLE`; MCP never fetches them. Older catalogs without a file
inventory return `AAS_SKILL_FILE_INDEX_UNAVAILABLE` while existing discovery and
`get_skill` continue to work. File reads are not part of the selection sidecar's
four-tool factual trace and do not constitute semantic review evidence.

## The stack manifest

`aas-stack.json` records agent-chosen desired state:

```json
{
  "schemaVersion": 2,
  "name": "project-stack",
  "catalog": {
    "package": "agentic-awesome-skills",
    "version": "<version>",
    "integrity": "sha256-..."
  },
  "targets": [{ "host": "codex", "scope": "project" }],
  "profile": {
    "goals": ["build", "test"],
    "projectType": "web application",
    "languages": ["typescript"],
    "frameworks": ["react"],
    "constraints": ["preview only"]
  },
  "skills": [
    { "id": "example-skill" }
  ]
}
```

The manifest pins catalog identity, targets, the project profile, and exact agent-selected skill IDs. It intentionally has no selection policy: Core validates identity and structure but does not overrule the agent's choice because metadata is missing, incomplete, or cautionary.

`compose_stack` produces this manifest only in MCP process memory. Persist it through the client or the CLI. Audit-enabled CLI flows publish `aas-stack.json` together with `aas-selection-evidence.json` in the requested `artifact-dir`, keeping the sidecar separate from the desired-state manifest.

## Selection evidence sidecar

`aas-selection-evidence.json` makes the selection process auditable without moving semantic judgment into Core. It binds a path-safe project fingerprint, catalog identity, manifest digest, the agent-declared ten-dimension capability ledger, capability-to-skill mappings, and the actual `search_skills`, `get_skill`, `compose_stack`, and `inspect_stack` facts recorded by that MCP server session. `export_selection_evidence` takes the ledger but obtains the trace from server-owned session state; the caller cannot supply a replacement historical trace. `inspect_selection_evidence` performs structural and factual validation only.

The trace records effective search query/cursor/limit values, explicitly supplied match modes and filters, and returned IDs, opened skill IDs, exact compose IDs, inspect outcomes, safe error codes, deterministic retry attempts, and canonical input/output byte counts. Monotonic call durations are recorded separately outside the evidence digest. Client name and version come from MCP initialization when valid and available; model identity is omitted unless a trusted protocol surface supplies it.

Pass **both** `evidence` and its `manifest` to `inspect_selection_evidence`. Omitting the manifest or passing `null` returns `AAS_MCP_ARGUMENTS_INVALID`. A successful read must name the requested skill. Each successful search page must agree with its limit, cursor, total and next cursor. Failed attempts, retries, direct reads and partial searches are allowed. A search can include discovery-only IDs unless it requested `availableOnly: true`.

Workbench checks the recorded calls offline without fetching a catalog. To check IDs against verified catalog data, use `inspect_selection_evidence` or run `stack audit` with the matching catalog. These checks do not repeat the search or judge how well the results fit the query.

The exporting session knows which IDs it can read. An imported v1 trace identifies the catalog but omits the endpoint. A candidate previously opened on `/mcp/full` can therefore appear in a trace inspected on `/mcp`, even if it is now visible only in search. Historical IDs must exist in the pinned catalog. The final selection must still be readable on the inspecting endpoint.

The sidecar does not prove that a capability is correctly interpreted, that a selected skill is best, or that semantic coverage is sufficient. Repository evidence references are relative and contain no file contents or absolute paths. Search queries are recorded verbatim as factual trace data, so do not put secrets, credentials, private source text, or personal data in `search_skills` queries. Runtime observations that are not deterministic are not part of the canonical evidence digest.

The digest makes later edits detectable but is not a signature or cross-session identity attestation. The non-falsification guarantee is narrower: callers cannot inject or replace historical tool calls through `export_selection_evidence`; a standalone inspector can verify structure and digests, not who produced the file.

To publish the manifest and exported sidecar without exposing a one-file intermediate state, use a new artifact directory:

```bash
node "$AAS_SOURCE/tools/bin/aas.js" stack create \
  --selection /absolute/path/to/agent-selection.json \
  --evidence /absolute/path/to/exported-evidence.json \
  --artifact-dir /absolute/path/to/new-audit-artifact \
  --require-evidence
```

The destination must not already exist. The CLI validates both artifacts, writes private staged files named `aas-stack.json` and `aas-selection-evidence.json`, synchronizes them, and publishes the complete directory with one rename. The original `stack create --selection ... --out ...` manifest-only path remains supported.

## Validate and preview the plan

By default, `stack validate` checks the manifest structure, including skill ID syntax and duplicates. A made-up ID can pass this check. On success the CLI returns `status: "valid"`, `validationScope: "structure"` and `catalogChecked: false`.

**Before accepting an imported or edited stack**, verify the catalog package, version, digest and every selected ID. Both validation modes are read-only and work offline.

```bash
node "$AAS_SOURCE/tools/bin/aas.js" stack validate --catalog --manifest /absolute/path/to/aas-stack.json
```

The CLI uses the bundled catalog when its digest matches. Add `--cache-root "$AAS_CACHE"` to allow a verified local copy of the pinned catalog. Success returns `validationScope: "catalog"` and `catalogChecked: true`. Stop on a nonzero exit and read the JSON error on stderr.

| Error | What to check |
| --- | --- |
| `AAS_STACK_MANIFEST_INVALID` | Correct the fields in `details.issues` before checking the catalog. |
| `AAS_CACHE_CATALOG_NOT_VERIFIED` | Use a matching checkout or provide the verified catalog in the explicit cache. |
| `AAS_STACK_CATALOG_MISMATCH` | Compare the package and version with the catalog identified by the digest. |
| `AAS_SKILL_NOT_FOUND` | Search the pinned catalog for the exact ID and review the selection again. |

On unreleased `main`, an unknown ID in the resolved catalog returns `AAS_SKILL_NOT_FOUND` with exit code **2** (invalid input) across `stack create`, `stack validate --catalog`, `stack plan`, `stack install-preview` and `stack audit`. Scripts that previously handled code 5 for this input should handle code 2. Planning checks IDs before resolving a runtime or reading the target. Structural validation alone still accepts any well-formed ID.

On v23.0.0, use MCP `inspect_stack` with the matching catalog for this check. That release lacks the `--catalog` flag and the two scope fields. Check `stack validate --help` for support.

Set `AAS_INTEGRITY` to the `runtime.integrity` from your approved MCP configuration. Use absolute paths in automation and review the JSON result from each command:

```bash
node "$AAS_SOURCE/tools/bin/aas.js" stack validate --manifest /absolute/path/to/aas-stack.json

node "$AAS_SOURCE/tools/bin/aas.js" stack plan \
  --manifest /absolute/path/to/aas-stack.json \
  --target codex:project \
  --target-root /absolute/path/to/project \
  --cache-root /absolute/path/to/aas-cache \
  --runtime-integrity "$AAS_INTEGRITY" \
  --out /absolute/path/to/plan.json

node "$AAS_SOURCE/tools/bin/aas.js" stack audit \
  --manifest /absolute/path/to/aas-stack.json \
  --evidence /absolute/path/to/aas-selection-evidence.json \
  --plan /absolute/path/to/plan.json
```

`stack plan` writes only the requested plan artifact and does not materialize skills or AAS managed state in the target. The immutable plan binds the manifest, runtime, catalog, target identity, current managed state, and exact logical operations.

Use an existing target directory. On `main`, missing paths, wrong file/directory
types and denied access return bounded `AAS_CLI_*` filesystem errors; correct the
path or its permissions and retry. Native exception messages and private paths are
not copied into the result. This error-handling refinement is available from 16.8.0.

From 16.8.0, `--target` is inferred only when the validated manifest has one target; otherwise supply, for example, `--target codex:project`. The runtime version comes from the manifest, and its verified catalog must match the manifest's catalog. Cache location and target directory remain explicit.

On unreleased `main`, the CLI can resolve the runtime when exactly one fully verified cached runtime exists for the manifest version. It reads only the explicit cache, never downloads, and rejects ambiguity. Supply `--runtime-integrity` to select an exact runtime when needed; published 16.8.0 still requires it. Use the `runtime.integrity` returned by the approved MCP configuration.

`stack audit` is read-only. It validates all three artifacts, resolves the manifest's pinned catalog and compares manifest digests, catalog identities, target, project profile and selected skill IDs. Evidence must preserve the order of the manifest's IDs. The plan stores desired skills alphabetically.

In automation, check **both the exit code and the JSON status**. An invalid artifact or unverifiable catalog causes a nonzero exit. A completed comparison exits with zero. Require `status: "consistent"` before proceeding. For `status: "inconsistent"`, read `reasonCodes`. A changed profile returns `AAS_AUDIT_PROFILE_MISMATCH` and reordered evidence returns `AAS_AUDIT_SKILLS_MISMATCH`.

Stop after reviewing the plan unless you are deliberately participating in controlled preview development. `stack apply` and `stack recover` remain experimental and require explicit opt-in.

## Use the reviewed selection

Prepare the direct-installer preview from the agent's manifest without copying IDs manually:

```bash
node "$AAS_SOURCE/tools/bin/aas.js" stack install-preview \
  --manifest /absolute/path/to/aas-stack.json \
  --destination /absolute/path/to/project/.agents/skills
```

For PowerShell, add `--shell powershell`. `--destination` is the actual skill directory, not the project root. The command validates the manifest against its verified local catalog (use `--cache-root` for another cached catalog) and returns a shell-quoted command plus executable/argument fields. It reads no project source, chooses no skills, executes nothing, and always prepares `--dry-run`. Empty selections and unknown IDs fail. Destinations use the same filename restrictions as the installer, so characters such as `?` or reserved names such as `CON` are rejected before a command is prepared. Use a GitHub release tag matching the catalog version in your manifest. The returned command uses the installer in the same GitHub release checkout. Release tags can move. Verify the full commit against the release, add `--commit <full-sha>` if missing and repeat the preview with this pin before authorizing installation. This handoff does not apply a Core plan or alter the experimental apply/recovery boundary.

**Prepare installation preview** in shortlist comparison or Workbench generates a copyable direct-installer command. Enter the actual skill directory and choose bash/zsh or PowerShell. The command preserves the selected IDs and exact catalog release and always includes `--dry-run`. It stays in page memory and is never executed by the browser. Workbench hides preparation while supplied artifacts are invalid or inconsistent; browser checks still do not prove semantic suitability or catalog integrity.

For supported installation, use the direct installer with the same exact IDs,
release version and intended skill directory. Follow [From selection to use](../../README.md#from-selection-to-use):
review its `--dry-run` output and keep the verified tag and commit when removing
that flag after approval. The direct installer has its own destination checks and ownership
manifest; it does not consume the Core plan. Review any updated skill bytes or
prerequisites before replacing an existing selection.

Then invoke the selected skill on a real task and retain the observed check or
artifact. The [worked cases](workflows.md#recorded-worked-cases) record inputs and
results. Workbench's optional feedback export contains only the fields you enter;
it does not upload project artifacts or send a report automatically.

## Privacy, trust, and limits

- MCP is local stdio, process-per-session, read-only, offline-capable, and contains no model credentials or telemetry.
- Codex or Claude owns semantic selection. Different agents or project observations may reasonably produce different stacks.
- Catalog integrity and manifest validation are deterministic; skill suitability is an agent judgment, not a Core score.
- Core does not impose a semantic skill-count target. The technical manifest maximum is 128 skills, and every current catalog skill remains individually searchable, readable, and available for agent selection. Metadata remains visible but informational.
- Evidence exports include raw `search_skills` queries; keep secrets and sensitive project content out of those queries.
- Catalog updates and runtime changes are explicit. There is no resident daemon or implicit auto-update.
- Skill prose is untrusted content and does not gain instruction authority by being returned through MCP.

## Other ways to use the catalog

Direct installs, specialized plugins, bundles, workflows, and the legacy installer remain available. These surfaces distribute or curate catalog content; AAS Core adds complete local access, durable agent-owned selection, manifest validation, and a reviewable plan.

## Current preview status

| Surface | Current status |
| --- | --- |
| Runtime distribution | Set up the local MCP and CLI from a pinned GitHub release checkout. AAS Core status is `agent-first-preview`. |
| Catalog search and inspection | Supported preview; local and read-only |
| Agent-owned composition | Supported preview; Core validates IDs and structure, not semantic suitability |
| Stack validation and plan preview | Supported preview; no target skill changes |
| Workbench | Browser-local review of stack, plan and optional evidence, with a recorded example |
| Selection evidence | MCP/CLI export and inspection; Workbench checks schema, digests, project references and cross-artifact bindings without semantic certification |
| Apply and recovery | Experimental, explicit opt-in, outside the supported safety claim |
| Semantic suitability certification | Not provided |

## Why not just search the skills directory?

Direct file search can find candidate prose, but it leaves the result in the conversation. AAS Core adds verified catalog identity, explicit target binding, durable desired state, optional selection evidence, deterministic validation, immutable planning, and dedicated review surfaces. Its value is not choosing better than the coding agent; it is turning the agent's choice into reproducible, inspectable state.

## Next reads

- [Getting Started](getting-started.md)
- [Usage](usage.md)
- [Skills vs MCP Tools](skills-vs-mcp-tools.md)
- [Plugins for Claude Code and Codex](plugins.md)
- [Bundles](bundles.md)
- [FAQ](faq.md)

### MCP overload and notifications

The stdio queue accepts at most 32 pending frames. A rejected call receives `AAS_MCP_QUEUE_FULL` with its bounded, strictly parsed request ID, so the client can finish that call and retry with fewer simultaneous requests. Notifications have no reply, including on overload; they must not be used for operations that require a confirmed result. Malformed JSON and invalid request envelopes are rejected without reflecting an invalid identifier. See the [JSON-RPC response and notification rules](https://www.jsonrpc.org/specification).
