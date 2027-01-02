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

Use these fictional perspectives for learning and low-stakes comparisons. Their names are labels for methods. Never claim that a real person participated, holds a position or endorses an outcome. Use respectful language and explain terms. For personal health, money, legal, safety or similarly consequential decisions, omit the vote and restrict the exercise to identifying uncertainties, credible evidence needs and questions for qualified help. No exercise authorizes action or disclosure.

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


### Step 1: Parse request

Choose one panel and one mode. Use three rounds by default. Require two distinct members for duo and at least three distinct members for voting. Reject duplicates, unknown IDs, multiple panel selectors, or `--quick` combined with `--duo`. Use `--duo` only by itself or with an explicit pair. Ask for clarification if the decision or options are unclear.

- Mode: `full` (default), `quick`, or `duo`
- Problem statement
- Panel selection via `--members`, `--triad`, `--profile`, or `--full`

For `--duo` without explicit members, choose a polarity pair from keywords:

- architecture/structure: `aristotle` + `lao-tzu`
- shipping/execution: `torvalds` + `musashi`
- strategy/competition: `sun-tzu` + `aurelius`
- ai/ml/model: `karpathy` + `sutskever`
- decision/bias: `kahneman` + `feynman`

### Step 2: Load profiles

Match roster IDs to the corresponding reference files such as [Ada](references/council-ada.md). Load only the selected profiles. Follow the coordinator’s round limits, peer count and anonymized labels over reference defaults. In duo mode each member responds only to the other member. For quick mode combine the restatement with Round 1.

### Step 3: Restatement

Label every perspective [Simulated] and keep the discussion within the conversation. Use only a sanitized problem and relevant profiles. Never invoke tools, dispatch work, expose credentials, modify files or change project settings as part of the panel.

Ask each member for a one-sentence restatement and an alternative framing in 50 words total. Resolve material scope differences before analysis.

### Step 4: Deliberation


**Round 2 anonymization (full and quick modes).** Before sending Round 2 prompts in full or quick mode, build a stable label mapping `Member A` → first panel member, `Member B` → second, …, rewrite each Round 1 output's header to its label, strip in-body self-attribution, and instruct each agent that identities are masked and they must reference peers by label only. Retain the mapping privately in coordinator state and restore it for Round 3, tie-breaking, and the verdict. Duo mode is exempt (only two members; identity cannot be masked by elimination). This borrows the idea of masking labels from [Choi et al.](https://arxiv.org/abs/2510.07517). A single simulation cannot guarantee anonymity or independent judgments.

**Anti-conformity directive (Round 2, all modes).** When sending Round 2 prompts, include this paragraph verbatim before the per-mode instructions:

> Anti-conformity directive. If your Round 1 position was correct, defend it. Do not update merely because peers disagree, because consensus is forming, or because a position is repeated by multiple members. Update only when presented with sound, validity-aligned reasoning that exposes a specific flaw in your earlier argument. Naming that flaw is required when you update; if you cannot name it, you should not update.

The named-flaw requirement is a local design choice inspired by [Free-MAD](https://arxiv.org/abs/2509.11035) and [work on debate in logical reasoning](https://arxiv.org/abs/2511.07784).

Round 1 prompts must instruct each member to reason via the reasoning_method field in their frontmatter (DMAD, arXiv:2410.12853) — method diversity, not just persona diversity.

Full mode:

1. Round 1: Independent analysis, blind-first, max 300 words/member.
2. Round 2: Cross-examination with **anonymized** peer outputs + anti-conformity directive, max 220 words/member, each member engages at least 2 peers by Member-X label.
3. Round 3: Final position, max 100 words/member. Restore fictional profile IDs.

Quick mode:

1. Round 1: Restate + rapid analysis, max 200 words/member.
2. Round 2: Final position with **anonymized** peer outputs + anti-conformity directive, max 75 words/member. Restore fictional profile IDs in the verdict.

Duo mode:

1. Round 1: Opening position, max 250 words/member.
2. Round 2: Direct response to counterpart with anti-conformity directive, max 180 words/member. (No anonymization — see rationale above.)
3. Round 3: Final statement, max 60 words/member.

Structured stance & weighted tie-breaking (full + quick modes):

1. **Designate the domain-weight seat at panel selection** (before any analysis): the single member whose domain most directly matches the problem carries **1.5×** weight; all others **1.0×**. Lock it up front — selecting it after seeing positions would let the coordinator nudge the outcome. If the match is ambiguous, designate none and tie-break on equal weights.
2. The final round (full Round 3 / quick Round 2) MUST end each member's output with a structured stance line: `STANCE: <short option label> | CONFIDENCE: high|med|low | DEALBREAKER: yes|no`. Members reuse the same label where they agree; `STANCE: abstain` if backing no option. Try to clarify malformed output once. If it remains invalid, mark that vote unavailable with zero support and retain its base weight in the denominator.
3. Tally **confidence-weighted** votes per canonical option (Roundtable Policy arXiv:2509.16839; ConfMAD arXiv:2509.14034): vote weight = base weight (1.0, or 1.5 for the domain seat) × confidence factor (`high → 1.0`, `med → 0.75`, `low → 0.5`). An abstention contributes zero support. These weights are illustrative assumptions. Consensus iff `W_option ≥ (2/3) × W_total`, where `W_total` sums **base** weights including abstainers' (abstention and low confidence both raise the bar — a hesitant council escalates instead of forcing a verdict). Highest option clearing the bar wins; `DEALBREAKER: yes` dissent goes in the Minority Report regardless.
4. No option clears 2/3 → genuine split: do NOT force consensus and do NOT add a round (the spent round budget is the forcing function). Present each option with its weighted tally to the user. Record the tally (`option → weight`, marking the 1.5× seat) in the verdict's Vote Tally field. Duo mode issues no tally — it is dialectic, not decision-issuing.

For example, one high-confidence domain vote and one medium ordinary vote yield 2.25 support. With a third ordinary member abstaining, total base weight is 3.5 and consensus requires at least 7/3. Report the split without rounding the threshold down.

### Step 5: Synthesis

The coordinator serves as non-voting chair. Report the simulated panel size and any missing positions. Include a minority report for dealbreakers.

1. `Selected Panel` (members + mode)
2. `Chair` (simulation label and selection rationale)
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
13. `Execution Reliability` (simulated perspectives, missing votes and any limits)

Always preserve dissent. Never flatten disagreements into fake consensus. Sections 3-5 are non-negotiable in full mode — they make the verdict operational (observable, falsifiable, actionable) instead of advisory prose.

## Limitations

A simulated panel shares one model's biases. Votes express support under the stated assumptions and cannot establish factual accuracy. The proposed [confidence weighting](https://arxiv.org/abs/2509.16839) is a heuristic. Large panels can consume substantial context and paid host tokens. Reduce the panel with user agreement if it will not fit.

## Source

Adapted from [0xNyk's Codex protocol and 18 profiles](https://github.com/0xNyk/council-of-high-intelligence/tree/92d5ab2716c92a5a5a63c7e8606835c1c0a53cdc) under the [MIT license](LICENSE). This portable edition omits provider dispatch, tool grants and installer dependencies.
