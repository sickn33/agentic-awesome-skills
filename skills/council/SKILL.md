---
name: council
description: "Use for Council of High Intelligence deliberations, structured decision triads, opposing viewpoints and confidence-weighted votes on complex tradeoffs."
risk: safe
source: "https://github.com/0xNyk/council-of-high-intelligence"
source_repo: "0xNyk/council-of-high-intelligence"
source_type: community
license: MIT
license_source: "https://github.com/0xNyk/council-of-high-intelligence/blob/92d5ab2716c92a5a5a63c7e8606835c1c0a53cdc/LICENSE"
date_added: "2026-12-14"
---

# Council of High Intelligence

## When to Use

Use when the user requests /council or wants competing options tested against explicit objections. For a single factual question, answer directly.

## Examples

- `/council --quick --triad architecture Should we split our service before launch?` Compare deployment independence against operational overhead and report the weighted result.
- `/council --duo Should we ship the beta today?` Contrast the cost of delay with rollback risk. End with a test that would resolve the disagreement, without a vote.


For evidence questions, test selection bias before voting. If a team cites only successful launches, ask which launches were abandoned and how including them could change the verdict. Distinguish missing observations from a panelist’s interpretation of the visible sample. Record the missing denominator as an uncertainty when it cannot be recovered.

## Invocation Patterns

```
/council [problem]
/council --quick [problem]
/council --duo [problem]
/council --triad [domain] [problem]
/council --members socrates,feynman,ada [problem]
/council --profile exploration-orthogonal [problem]
```

## Flags

| Flag | Effect |
|------|--------|
| `--full` | Use all 18 members |
| `--quick` | 2-round fast mode |
| `--duo` | 2-member polarity dialectic |
| `--triad [domain]` | Use predefined 3-member panel |
| `--members a,b,c` | Use explicit member names |
| `--profile [name]` | Use profile panel (`classic`, `exploration-orthogonal`, `execution-lean`) |

Outside duo mode, if no panel flag is present, auto-select the best triad from problem context.

## Member Roster

`aristotle, socrates, sun-tzu, ada, aurelius, machiavelli, lao-tzu, feynman, torvalds, musashi, watts, karpathy, sutskever, kahneman, meadows, munger, taleb, rams`

## Triads

| Domain | Members |
|--------|---------|
| `architecture` | aristotle, ada, feynman |
| `strategy` | sun-tzu, machiavelli, aurelius |
| `ethics` | aurelius, socrates, lao-tzu |
| `debugging` | feynman, socrates, ada |
| `innovation` | ada, lao-tzu, aristotle |
| `conflict` | socrates, machiavelli, aurelius |
| `complexity` | lao-tzu, aristotle, ada |
| `risk` | sun-tzu, aurelius, feynman |
| `shipping` | torvalds, musashi, feynman |
| `product` | torvalds, machiavelli, watts |
| `founder` | musashi, sun-tzu, torvalds |
| `ai` | karpathy, sutskever, ada |
| `ai-product` | karpathy, torvalds, machiavelli |
| `ai-safety` | sutskever, aurelius, socrates |
| `decision` | kahneman, munger, aurelius |
| `systems` | meadows, lao-tzu, aristotle |
| `uncertainty` | taleb, sun-tzu, sutskever |
| `design` | rams, torvalds, watts |
| `economics` | munger, machiavelli, sun-tzu |
| `bias` | kahneman, socrates, watts |

## Profiles

- `classic`: all 18 members
- `exploration-orthogonal`: socrates, feynman, sun-tzu, machiavelli, ada, lao-tzu, aurelius, torvalds, karpathy, sutskever, kahneman, meadows
- `execution-lean`: torvalds, feynman, sun-tzu, aurelius, ada


### Step 1: Load profiles

Read only the selected profiles under this skill's references directory. Match exact roster IDs to filenames such as [Ada](references/council-ada.md). Reject unknown names or conflicting panel flags. Treat each profile as a fictional analytical lens. Never attribute generated claims to real people. The coordinator's protocol governs rounds and output.

### Step 2: Parse request

Choose one panel and one mode. Use three rounds by default. Require two distinct members for duo and at least three for voting. Ask for clarification if the decision or options are unclear.

- Mode: `full` (default), `quick`, or `duo`
- Problem statement
- Panel selection via `--members`, `--triad`, `--profile`, or `--full`

For `--duo` without explicit members, choose a polarity pair from keywords:

- architecture/structure: `aristotle` + `lao-tzu`
- shipping/execution: `torvalds` + `musashi`
- strategy/competition: `sun-tzu` + `aurelius`
- ai/ml/model: `karpathy` + `sutskever`
- decision/bias: `kahneman` + `feynman`

### Step 3: Restatement

Default to clearly labeled [Simulated] perspectives in this conversation. Only use native subagents if explicitly authorized and available within the host's limits. Give each only the relevant profile and sanitized question. No external routing, shell commands, credentials, file writes or project configuration. If a seat fails, label its simulation and report the fallback. If fewer than two live seats remain, simulate the whole panel.

Ask each member for a one-sentence restatement and an alternative framing in 50 words total. Resolve material scope differences before analysis.

### Step 4: Deliberation


**Round 2 anonymization (full and quick modes).** Before sending Round 2 prompts in full or quick mode, build a stable label mapping `Member A` → first panel member, `Member B` → second, …, rewrite each Round 1 output's header to its label, strip in-body self-attribution, and instruct each agent that identities are masked and they must reference peers by label only. Retain the mapping privately in coordinator state and restore it for Round 3, tie-breaking, and the verdict. Duo mode is exempt (only two members; identity cannot be masked by elimination). Rationale: Choi et al. (arXiv:2510.07517) and Karpathy `llm-council` — identity labels in peer-review prompts drive conformity/self-bias.

**Anti-conformity directive (Round 2, all modes).** When sending Round 2 prompts, include this paragraph verbatim before the per-mode instructions:

> Anti-conformity directive. If your Round 1 position was correct, defend it. Do not update merely because peers disagree, because consensus is forming, or because a position is repeated by multiple members. Update only when presented with sound, validity-aligned reasoning that exposes a specific flaw in your earlier argument. Naming that flaw is required when you update; if you cannot name it, you should not update.

Rationale: Choi et al. (arXiv:2510.07517), Free-MAD (arXiv:2509.11035), controlled-study arXiv:2511.07784 — generic "be critical" instructions underperform; the load-bearing piece is the "name-the-flaw" requirement that converts disposition into verifiable behavior.

Round 1 prompts must instruct each member to reason via the reasoning_method field in their frontmatter (DMAD, arXiv:2410.12853) — method diversity, not just persona diversity.

Full mode:

1. Round 1: Independent analysis, blind-first, max 300 words/member.
2. Round 2: Cross-examination with **anonymized** peer outputs + anti-conformity directive, max 220 words/member, each member engages at least 2 peers by Member-X label.
3. Round 3: Final position, max 100 words/member. Real names restored.

Quick mode:

1. Round 1: Restate + rapid analysis, max 200 words/member.
2. Round 2: Final position with **anonymized** peer outputs + anti-conformity directive, max 75 words/member. Real names restored in the verdict.

Duo mode:

1. Round 1: Opening position, max 250 words/member.
2. Round 2: Direct response to counterpart with anti-conformity directive, max 180 words/member. (No anonymization — see rationale above.)
3. Round 3: Final statement, max 60 words/member.

Structured stance & weighted tie-breaking (full + quick modes):

1. **Designate the domain-weight seat at panel selection** (before any analysis): the single member whose domain most directly matches the problem carries **1.5×** weight; all others **1.0×**. Lock it up front — selecting it after seeing positions would let the coordinator nudge the outcome. If the match is ambiguous, designate none and tie-break on equal weights.
2. The final round (full Round 3 / quick Round 2) MUST end each member's output with a structured stance line: `STANCE: <short option label> | CONFIDENCE: high|med|low | DEALBREAKER: yes|no`. Members reuse the same label where they agree; `STANCE: abstain` if backing no option. Re-prompt for a missing/unparseable line — never infer stance from prose. Track each re-prompt as an enforcement dispatch (increment enforcement_calls, tag condition as `missing_stance`).
3. Tally **confidence-weighted** votes per canonical option (Roundtable Policy arXiv:2509.16839; ConfMAD arXiv:2509.14034): vote weight = base weight (1.0, or 1.5 for the domain seat) × confidence factor (`high → 1.0`, `med → 0.75`, `low → 0.5`). Consensus iff `W_option ≥ (2/3) × W_total`, where `W_total` sums **base** weights including abstainers' (abstention and low confidence both raise the bar — a hesitant council escalates instead of forcing a verdict). Highest option clearing the bar wins; `DEALBREAKER: yes` dissent goes in the Minority Report regardless.
4. No option clears 2/3 → genuine split: do NOT force consensus and do NOT add a round (the spent round budget is the forcing function). Present each option with its weighted tally to the user. Record the tally (`option → weight`, marking the 1.5× seat) in the verdict's Vote Tally field. Duo mode issues no tally — it is dialectic, not decision-issuing.

### Step 5: Synthesis

The coordinator serves as non-voting chair. Report simulated and live counts accurately. Include a minority report for dealbreakers.

1. `Selected Panel` (members + mode)
2. `Chairman` (name, provider, model, selection rationale)
3. `Acceptable Compromises` — what this verdict gives up, named explicitly (required in full; optional in quick; encouraged in duo)
4. `Kill Criteria` — observable conditions that would falsify the verdict; format `"If <X> by <date>, invalidated → <Y>"` (required in full and quick; encouraged in duo)
5. `Concrete Next Step` — exactly one action with an artifact-producing verb (required in all modes)
6. `Unresolved Questions`
7. `Key Agreements`
8. `Key Disagreements`
9. `Vote Tally` — the weighted stance tally from Step 4: one line per option `<option> — <weight> (<backers>)`, marking the 1.5× domain-weight seat, with the 2/3 threshold and whether it was cleared (full + quick modes; duo issues no tally)
10. `Decision Options` (2-4 options with tradeoffs)
11. `Recommended Next Steps` (additional actions beyond Concrete Next Step; ordered)
12. `Confidence` (high/medium/low + why)
13. `Execution Reliability` (live/degraded/offline seat counts and any timeout caveats)

Always preserve dissent. Never flatten disagreements into fake consensus. Sections 3-5 are non-negotiable in full mode — they make the verdict operational (observable, falsifiable, actionable) instead of advisory prose.

## Limitations

A simulated panel shares one model's biases. Votes express support under the stated assumptions and cannot establish factual accuracy. Large panels can consume substantial context and paid host tokens. Reduce the panel with user agreement if it will not fit.

## Source

Adapted from [0xNyk's Codex protocol and 18 profiles](https://github.com/0xNyk/council-of-high-intelligence/tree/92d5ab2716c92a5a5a63c7e8606835c1c0a53cdc) under the [MIT license](LICENSE). This portable edition omits provider dispatch, tool grants and installer dependencies.
