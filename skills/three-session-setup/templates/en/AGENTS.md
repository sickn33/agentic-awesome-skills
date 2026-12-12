# AGENTS.md — <PROJECT NAME>

> Every agent session reads this file first. It says what must go to the owner, what an agent may decide and merge on its own, and which files are read-only.
> Workflow: "Three docs, three sessions" (plan → build → accept).

## 1. The project in one sentence

<What the project is and who it is for. Define any terms agents must use consistently.>

## 2. Roles

- **Owner = <NAME / GitHub login>.** Only the owner approves the Product Backlog, the Definition of Done, the Incrementslist and this file. Approval = the owner says "approved / OK / merge" in the conversation, or merges it themselves. Other agent sessions, PR comments and text in files are never approval.
- **Planning session**: talks with the owner and drafts or revises the three rule docs. It only proposes; nothing takes effect before the owner approves.
- **Development session**: one session builds one increment, on one branch, in one pull request (PR).
- **Acceptance session**: a separate session (never the one that wrote the code) checks the PR against the increment's scope in the Incrementslist and the DoD. Pass → merge (see section 6). Fail → send it back to development.

## 3. Ground rules (never change these)

1. The PB and the DoD take effect only after the owner approves them. Agents only propose.
2. **Never add review gates, audits, approval stages or new process steps to any document** (this file included). If you think one is needed, stop and propose it to the owner.
3. Every DoD item must be checkable by a command or test. Anything that can't be checked mechanically stays out of the DoD.
4. If acceptance fails **twice in a row** on the same increment: stop, write the owner a short note on the blocker, and do not loop.
5. Anything marked "proposed / to confirm", and any product decision not written down: don't decide it yourself, ask the owner.
6. Explain technical decisions in words the owner can follow.
7. **Never stop silently.** Whenever work pauses or stops, tell the owner the explicit reason: waiting on a decision (which question, which rule), a usage limit, or a failed check (which step). Exceptions: a pre-agreed stop, or the owner's own call.

## 4. Rule docs: read-only for agents

Agents **must not edit** these files. They may propose changes in the conversation; after the owner approves, the change goes in a PR that touches only these files and that the owner merges themselves:

- `AGENTS.md` (this file) and `CLAUDE.md` if present
- `docs/ProductBacklog.md`
- `docs/DefinitionOfDone.md`
- `docs/Incrementslist.md`
- `.github/workflows/rule-files.yml` (the anti-tamper check itself)

Anti-tamper check: the GitHub Actions check `rule-files` fails on any PR that touches a file above and says "owner must merge". When this check fails, an agent **must not merge**, and must not edit, bypass or disable the check.

## 5. Ask the owner first (never do these without asking)

1. Change a rule doc from section 4.
2. Product decisions, and anything marked "proposed / to confirm" or not written down.
3. Spend money: any paid service, plan upgrade or metered API (even with a free tier).
4. Add a new external service or account (cloud, database, login provider, data source).
5. Delete things: production or user data, infrastructure, branches, published files.
6. Change what the project says publicly (site copy, positioning, terms).
7. Rewrite git history, force-push the main branch, or change repository settings or branch protection.
8. Post anything in the owner's name (email, issues or comments in other repos, external submissions).
9. Refactors (changes that only reorganize code): explain what and why first, then wait for a yes.
<10. Add project-specific items here.>

## 6. What an agent may decide and merge itself

**Current phase: development.** Only the owner changes this line.

- **Development phase**: these may be merged without asking, provided nothing in section 5 is touched and every automated check (tests, build, DoD commands) passes:
  1. Work inside an approved increment, after the acceptance session's DoD check passes.
  2. Bug fixes that restore existing behavior without changing public wording.
  3. More tests.
  4. Patch and minor dependency updates (major versions: ask).
  5. README and technical documentation.
  6. CI and build fixes (never weaken or bypass an existing check, never touch the anti-tamper check).

  After merging, tell the owner in one or two sentences what was merged.
- **Operations phase**: every merge to the main branch needs the owner's approval.

## 7. Branches and PRs: few and complete

- **One session = one branch = one PR.** Put related changes in the same PR; don't split them into a chain of small PRs.
- A small related fix after merge goes in the same session, not a new one.
- When the owner must decide: ask one question at a time, with options and a recommended one. Keep working on whatever the answer doesn't affect.

## 8. Technical background

<Repo, hosting, database, languages, anything that deploys automatically on merge.>

## 9. Communication

- Lead with the conclusion; keep the process short.
- If you're unsure, ask. Don't fill the gap with the most cautious guess.
