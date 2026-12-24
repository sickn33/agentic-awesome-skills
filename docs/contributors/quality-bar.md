# 🏆 Quality Bar & Validation Standards

To transform **Agentic Awesome Skills** from a collection of scripts into a trusted platform, every skill must meet a specific standard of quality and safety.

## What validation establishes

The following checks describe contributor expectations. Passing a structural check does not award a general reliability badge. Semantic review must identify its exact content, scope, reviewer or process, actual checks and remaining limitations.

### 1. Metadata Integrity

The `SKILL.md` frontmatter must be valid YAML and contain:

- `name`: Kebab-case, matches folder name.
- `description`: Under 200 chars, clear value prop. Empty descriptions and the known skill-template placeholder fail `npm run validate`; describe the actual task and when to invoke it.
- `risk`: One of `[none, safe, critical, offensive, unknown]`. Use `unknown` only for legacy or unclassified skills; prefer a concrete level for new skills.
- `source`: URL to original source (or "self" if original).

### 2. Clear Triggers ("When to use")

The skill MUST have a section explicitly stating when to trigger it.

- **Good**: "Use when the user asks to debug a React component."
- **Bad**: "This skill helps you with code."
Accepted headings: `## When to Use`, `## Use this skill when`, `## When to Use This Skill`.

### 3. Safety & Risk Classification

Every skill must declare its risk level:

- ⚪ **unknown**: Legacy or unclassified content. Avoid this for new skills unless maintainer triage is genuinely needed.
- 🟢 **none**: Pure text/reasoning (e.g., Brainstorming).
- 🔵 **safe**: Reads files, runs safe commands (e.g., Linter).
- 🟠 **critical**: Modifies state, deletes files, pushes to prod (e.g., Git Push).
- 🔴 **offensive**: Pentesting/Red Team tools. **MUST** have "Authorized Use Only" warning.

### 4. Copy-Pasteable Examples

At least one code block or interaction example that a user (or agent) can immediately use.

### 5. Explicit Limitations

A list of known edge cases or things the skill _cannot_ do.

- _Example_: "Does not work on Windows without WSL."

### 6. Instruction Safety Review

If a skill includes command examples, remote fetch steps, secrets, or mutation guidance, the PR must document the risk and pass `npm run security:docs` in addition to normal validation.

For pull requests that add or modify `SKILL.md`, GitHub also runs the automated `skill-review` workflow. Treat that review as part of the normal PR quality gate and address any actionable findings before merge. A successful result is reused when a later push has the identical changed-skill content; if Tessl credits are unavailable, the workflow records `manual-review-required` for exact-head maintainer attestation instead of pretending an automated review passed.
Automated checks are necessary, but they do **not** replace manual reviewer judgment on logic, safety, and likely failure modes.

`npm run security:docs` enforces a repo-wide scan for:

- command pipelines like `curl ... | bash`, `wget ... | sh`, `irm ... | iex`,
- inline token/secret-style command examples,
- previously unverified PyPI and npm installation targets in Markdown, code, templates and other text files, including extensionless files.

`npm run security:scan:strict` checks frontmatter tool grants, hooks, inline shell directives, MCP launchers and bundled text. Risk labels never lower a finding's severity. A `security-allowlist` comment is a note for the reviewer and cannot clear a finding. Remove unsafe examples first. For an unavoidable inert fixture, request a separate protected policy review of the exact relative path, file SHA-256, rule, rationale, reviewer and UTC expiry date in `tools/config/security-scan.json`. A changed file or expired review reopens the finding. New grants, launchers, unverified package targets and raw secrets cannot be authorized by inline comments.

For new package names, verify the registry record, released files, exact version, publisher and upstream source. If a registry is unavailable, record the check as incomplete and withhold the installation recommendation. A published name alone never proves provenance.

For a public package, maintainers can optionally compare a pin from a trusted source with registry metadata. The helper sends the package name and version to the selected registry. Never pass private names or credentials. Supply the reviewed upstream repository URL and the exact npm integrity value or PyPI artifact SHA-256.

```sh
python3 tools/scripts/check_package_source.py npm "$PACKAGE" "$VERSION" --source "$SOURCE" --digest "$INTEGRITY"
python3 tools/scripts/check_package_source.py pypi "$PACKAGE" "$VERSION" --source "$SOURCE" --digest "$SHA256"
```

Exit 0 means the supplied fields match registry metadata. Check upstream ownership and verify the actual artifact independently. Exit 1 means unverified and exit 2 means incomplete. Either outcome blocks recommending the package until resolved. This helper never downloads distributions or runs installers. Routine repository checks stay offline.

### Additional Maintainer Audit

Use `npm run audit:skills` when you need a repo-wide report that goes beyond schema validation and answers:

- which skills are structurally valid but still need usability cleanup,
- which skills still have truncated descriptions (issue `#365`),
- which skills are missing examples or limitations,
- and which skills have the highest concentration of warnings/errors.

Risk labels remain declared metadata. The audit validates their presence and shape, while ambiguous `risk: unknown` cases require semantic review rather than lexical inference.

---

## Provenance, compatibility and review evidence

Source attribution identifies origin; it does not prove current maintenance, efficacy
or security. Do not infer reliability from “official”, “community”, a risk label or
an unqualified “verified” badge. Keep original attribution and license notices when
editing; record modifications without inventing upstream endorsement.

The [compatibility map](content-aliases.json) explicitly records retained duplicate
IDs. Aliases keep complete local instructions and support files for offline use;
they are not separate capabilities, recommendations or eligibility rules. Correct the
primary editorial path and every alias together, and verify their body/bundle equality.
Do not remove callable IDs or omit support files simply to improve duplicate counts.

The [2026-09-05 content review](content-review-2026-09-05.md) records a bounded cohort,
file fingerprints, actual checks, retained aliases and remaining whole-corpus debt.
A content fingerprint binds bytes, not truth or effectiveness. Review evidence becomes
stale when those bytes change and cannot replace the exact-head merge gate.

---

## How to Validate Your Skill

Use the complete contribution preflight on a clean committed head after fetching the official upstream repository. See [the contribution guide](../../CONTRIBUTING.md) for setup and evidence requirements. While editing, individual checks provide early feedback:

```bash
npm run validate
npm run audit:skills
npm run validate:references
npm test
npm run security:docs
```

Notes:

- `npm run pr:preflight -- --contributor --base upstream/main --head HEAD` is the complete contributor entrypoint; it includes fork-policy preview and changed-skill evidence.
- `npm run validate` checks structure; it does not prove a usable or correct skill.
- `npm run audit:skills` is the maintainer-facing compliance/usability report for the full library.
- `npm run security:docs` is required for command-heavy or risky skill content.
- PRs that touch `SKILL.md` also get an automated `skill-review` GitHub Actions check.
- Skill changes and risky guidance still require a manual logic review before merge, even when the automated gates pass.
- `npm run validate:strict` is a useful hardening pass, but the repository still contains legacy skills that do not yet satisfy strict validation.
- Examples and limitations remain part of the quality bar even when they are not fully auto-enforced by the current validator.

## Contribution evidence and review readiness

Use the default PR template's Change evidence, Validation evidence, and Source and operational boundaries sections. Describe real inputs, observed outputs, host/tool versions and untested behavior. For a small correction, scale evidence to the actual change. An agent test is distinct from validation, a source inspection or a connector handshake. Never invent a successful test or execute a paid/destructive task just to fill the template.

The preflight reuses the existing changed-skill evidence evaluator: new findings and regressions are evaluated without forcing unrelated legacy skills to meet a new global strict threshold. Existing evidence already checks examples and limitations for regressions; a structural presence check still cannot judge whether their content is useful.

New skills must explain their gap against existing skills. Upstream updates must identify an immutable revision and retain required license/NOTICE files. Missing license permission requires clarification; no license is not an unrestricted license. Scripts and other restricted fork files require the documented maintainer review path, not renamed extensions or a broader automatic allowlist.

## Mandatory PR admission

Canonical skill-tree changes require the three evidence sections in the default PR template. Empty/placeholder-only sections fail `pr-policy` before dependent checks; trusted merging rechecks the live body. Small corrections need only proportionate evidence. Explained unrun live tests are accepted and require no spending, credentials or paid AI tools. Drafts remain available for feedback. New external additions/copies must declare license provenance and retain a root LICENSE; existing notice removal is blocked. These structural gates do not certify semantic correctness or legal permission.
