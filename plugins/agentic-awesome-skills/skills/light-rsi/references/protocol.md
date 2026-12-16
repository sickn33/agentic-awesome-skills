# Light RSI project protocol

This protocol belongs to one project. It keeps the acceptance checks and review
brief stable while allowing implementation to change. The current user's
instructions and the host project's rules take precedence.

## Files owned by the project

When the user asks to set up the loop, copy the skill resources into the named
project:

| Skill resource | Project file |
| --- | --- |
| `assets/goal.md` | `.light-rsi/goal.md` |
| `references/protocol.md` | `.light-rsi/protocol.md` |
| `references/prompts/evaluator.md` | `.light-rsi/prompts/evaluator.md` |
| `references/prompts/web-research.md` | `.light-rsi/prompts/web-research.md` |
| `references/prompts/document-reviewer.md` | `.light-rsi/prompts/document-reviewer.md` |
| `assets/positive-memory.md` | `.light-rsi/memory/positive.md` |
| `assets/negative-memory.md` | `.light-rsi/memory/negative.md` |
| `LICENSE` | `.light-rsi/LICENSE` |

Do not overwrite an existing destination. Compare the existing file with its
source, preserve reviewed local changes and report the conflict before merging.
The setup does not create an updater, lock or manifest.

When the user authorizes a project-instruction pointer, append this block once
to the project's existing agent instruction file, preserving all other text:

```text
<!-- light-rsi:start -->
When the user asks to use Light RSI in this project, read `.light-rsi/protocol.md`.
The current user and project instructions still take precedence.
<!-- light-rsi:end -->
```

Create the instruction file only if the project's convention identifies one and
the user authorized that change. Do not put protocol rules at every entry point.

Store plans, run logs, test output and review evidence in the project's existing
locations. Do not turn `.light-rsi/` into a store for project data.

## Maintain the goal

`goal.md` holds one objective and observable done criteria. A criterion names
the input, action and expected result. “Works correctly” and “reviewed” are not
observable without a test or artifact.

The objective and done criteria change only when the user changes them. The
main agent may update the status and date at closeout. A blocked goal names the
missing capability or decision. Evidence stays in the project's run records so
the goal remains short.

## Run one round

1. **Open.** Read the goal, this protocol and both memory files. State the
   target, constraints and checks for this round. Stop and repair the goal if a
   done criterion cannot be checked.
2. **Implement.** Inspect the relevant code and existing behavior. Make the
   smallest change that addresses the goal. Record the commands, inputs,
   artifacts and observed results needed to reproduce the checks. Do not call
   the work verified because a build or a summary exists.
3. **Evaluate independently.** Start a fresh session or clean-context agent and
   give it the evaluator prompt, goal, constraints, artifact paths, approved
   commands and necessary fixtures. Give it no implementer summary, proposed
   diagnosis or expected verdict. If the host cannot create a fresh context,
   report the independent check as not run.
4. **Check findings.** The main agent opens each cited artifact and verifies
   each finding. Fix supported defects and add the check that would have
   exposed the failure. Dismiss a finding only with evidence. After any change
   to reviewed artifacts, run a fresh evaluation of the resulting state.
5. **Close or continue.** Stop only when every done criterion has observed
   evidence, no material unknown remains and the evaluator reports no blocker
   or higher-value action. Otherwise state the next gap and return to step 2.

The evaluator may run project tests and read authorized project files. Its
commands stay within the user's authorization and the declared test fixtures.
A successful command proves only what it exercised. List an unrun check as
`not verified`.

The implementer and evaluator are roles, not certificate names. A new prompt
inside the same running conversation does not remove what that conversation
already read. Use the host's fresh-session or isolated-agent mechanism.

## Optional evidence reviews

Use the web-research prompt when a decision depends on external or current
evidence. Separate the source's claim from what applies to this project.

Use the document-review prompt for a high-impact factual document whose error
would change a decision. Give it the document, source evidence and versions, not
the main agent's conclusion. Classify each claim as `supported`, `contradicted`,
`unsupported`, `stale` or `unknown`. Absence of evidence is not contradiction.

Both reviewers return findings and do not edit project files. The main agent
checks each cited source before using the finding.

## Keep loop memory

An entry records how this project runs the loop, not what the project knows.
Use a candidate entry after one observed result. Promote it to verified after a
matching task confirms it or the user confirms the rule. Retire an entry when
evidence conflicts or its assumptions stop applying.

Each entry records its ID and date, status, rule, scope, evidence, limits,
compatibility (`exact`, `partial`, `none` or `unknown`) and retry condition. A
rule with partial or unknown compatibility is an adaptation candidate, not a
fact about the new task.

## Report progress

When the user asks for status during an active round, use current run records:

```text
Round/tests: completed and active rounds; passed, failed and not run checks.
Findings by round: observed result and status; label hypotheses as unverified.
Best current result: metric, denominator, scope and source; write “not measured” if absent.
Next gate: required action and the condition that passes it.
```

Do not estimate missing counts or present a diagnostic sample as a full run.
Answer, then resume the task unless the user redirects it.
