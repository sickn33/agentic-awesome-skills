# Skill Creator Workflow

Modified for the AAS catalog: corrected bundled workflow, validation and packaging safeguards (2026-10-23).

## 1. Establish scope

Use the user's request and repository instructions to determine the skill name, purpose, activation examples, target host and output directory. Ask only for missing decisions that affect the result. Skill creation, global installation and publication are separate actions; honor the requested boundary. Do not infer host support from the existence of a configuration directory.

## 2. Create a draft

Set `SKILL_DIR` to the absolute path of this reviewed skill. Read the repository's current contribution template first. If a generic scaffold is useful, invoke the bundled `scripts/init_skill.py` with Python 3.10+ from the intended workspace:

```bash
python3 "${SKILL_DIR:?set an absolute skill directory}/scripts/init_skill.py" my-skill --path skills
```

The skill ID must be lowercase hyphenated words, at most 64 characters. The output directory must be within the current workspace and must not already exist. The helper creates SKILL.md, one placeholder Python script, a reference and an asset placeholder. This is a draft, not a finished or validated skill.

Write YAML with a YAML serializer or carefully quoted static values; do not interpolate arbitrary user descriptions into shell `sed` programs. Add examples, prerequisites, dependencies, risk, provenance and limitations appropriate to the repository. Retain licenses and explain local changes to imported material. Remove template TODOs and unneeded placeholder files. Do not invent unavailable templates, scripts or successful outputs.

## 3. Review every bundled file

Keep concise activation/workflow instructions in SKILL.md and supporting details in references. Read every script before deciding whether to execute it. Inspect input validation, path handling, credentials, remote destinations, side effects, output overwrites, failure behavior and resource bounds. Distinguish deterministic checks from heuristic judgments. Do not run code merely to satisfy a template.

See [output-patterns.md](output-patterns.md) and [workflows.md](workflows.md) for authoring patterns. Other skills can be considered only when installed, relevant and authorized; no automatic dependency or delegation is implied.

## 4. Validate and exercise representative behavior

```bash
python3 "${SKILL_DIR:?set an absolute skill directory}/scripts/quick_validate.py" skills/my-skill
```

The generic quick validator requires PyYAML. Its allowed fields are deliberately small and may differ from a host or repository schema. Run the current repository's required validators separately. A frontmatter pass says nothing about semantic quality or runtime safety. Test representative user requests in the actual target host when available; state any unavailable checks honestly. Do not invent fixed word-count standards or portray style preferences as universal host requirements.

### Check activation and results

Adapted 2026-12-31 from [Eric Andrade’s evaluation workflow](https://github.com/ericgandrade/agentic-sdlc/blob/b48825e86810fd64eebe100023fd35cc194e1468/skills/skill-creator/SKILL.md). The upstream evaluation runners and review server are outside this bundle. The following checks can be performed manually.

1. Choose realistic requests and state the expected artifact and observable success criteria before testing. Include a nearby request that should leave the skill inactive. For example, a CSV conversion skill should handle “Convert this CSV to JSON and preserve empty fields” and leave “Explain why the CSV export failed” to troubleshooting.
2. Check whether the host actually selected the skill. Record evidence from the host when available. A model saying it used a skill is insufficient to confirm activation.
3. For an authorized comparison, use identical prompts, sanitized fixtures and host settings in separate clean workspaces. Compare a new skill with an unaided run, or a revision with a preserved copy of its predecessor. Keep results outside the distributable skill directory. Do not start other agents, external services or paid runs without authorization.
4. Record each expected result, pass or failure and supporting evidence. For the CSV example, compare the row count, keys and empty values. Keep subjective feedback separate from mechanical checks. Report timing or token use only when measured.
5. Revise the instructions or description for the observed failure. Repeat the same cases and try a fresh example before drawing conclusions. Keep the earlier results and report any untested cases.

## 5. Package if requested

```bash
python3 "${SKILL_DIR:?set an absolute skill directory}/scripts/package_skill.py" skills/my-skill dist
```

Choose a new output archive outside the skill directory. Packaging does not run bundled scripts. The archive is a ZIP using the `.skill` suffix; target-host installation support must be verified separately. Inspect archive contents and remove secrets before sharing. Exclusions are convenience safeguards, not a complete secret scan.

## 6. Install or hand off within scope

For local/global installation, consult the selected host's current documented discovery paths rather than assuming `.codex/skills`, `.copilot/skills` or another path works everywhere. Inspect the destination and preserve existing work; do not force-overwrite a directory or symlink. Verify discovery with the actual host. If only a draft was requested, deliver its location and validation limits without installing, committing, publishing or contacting anyone.
