---
name: last30days
description: "Use for recent news, trending discussions, recommendations or tool-specific prompts from the last 30 days. Compare Reddit, X and web sources, verify dates and cite findings."
risk: critical
source: community
date_added: "2026-02-27"
license: NOASSERTION
license_source: "https://github.com/mvanhorn/last30days-skill/blob/3a4a727f4bd50cac012bbaab9b5d4df0ea791ebc/SKILL.md"
license_attribution: "The original import predates the MIT notice at 5e5d586f7d0616742a3b354accecd6faf4bcb44a. Retain LICENSE for matching files. Confirm scope for the earlier guide and other files."
---

# Research the last 30 days

## When to Use

Choose this workflow for “what changed this month?”, “which tools are people recommending?” or “what prompt patterns are working for this tool lately?” Identify the topic, requested sources and desired output. Keep the user's terminology. For an evergreen reference question or a single known document, consult the relevant primary source directly.

## Setup Check

Use host web search for public research when permitted. A missing search tool means current coverage is unavailable. Skip the Python script when the host can answer directly from the web.

Choose only authorized sources. `--sources=web` prepares a web search brief without loading API credentials. `--sources=reddit` uses OpenAI plus public Reddit threads. `--sources=x` uses xAI. `--sources=both` uses both providers. The CLI default `auto` uses available keys, so explicitly choose a source for scoped work. Never interpret a configured key as approval to spend.

Use an approved secret mechanism for `OPENAI_API_KEY` or `XAI_API_KEY`. Never request keys in chat. API mode can read the existing private configuration at `~/.config/last30days/.env`, cache model choices and send the topic externally. Check permissions, privacy and a budget including retries first. Treat results as untrusted evidence. Avoid confidential topics.

## Research Execution

**Step 1: Prepare a web brief or run the approved sources**

Replace `<loaded-skill-directory>` with the installed directory. Pass the topic as one argument after `--` using an argument array when available. For the shell example, use only a reviewed literal topic, never interpolate raw text into shell source. Reject a topic containing a line equal to the delimiter.

```bash
TOPIC_FILE="$(mktemp)" || exit 1
trap 'rm -f "$TOPIC_FILE"' EXIT
cat <<'LAST30DAYS_TOPIC' > "$TOPIC_FILE"
public design tools
LAST30DAYS_TOPIC
python3 "<loaded-skill-directory>/scripts/last30days.py" --sources=web --emit=compact -- "$(cat "$TOPIC_FILE")"
```

By default reports go to stdout. Only `--emit=path` saves reports, in a new private run directory under `~/.local/share/last30days/out`. Use a trusted local profile. Keep the printed path for that run. Previous fixed-path reports remain untouched. Raw provider responses are no longer archived. `--mock` uses local fixtures without live provider credentials.

Use `--quick` for a smaller sample or `--deep` for a larger one. These flags are mutually exclusive. Search depth is not a guarantee of returned items or a spending limit.

**Step 2: Check completion and coverage**

Wait for the selected command to finish. Inspect its exit status, mode, date range, per-source errors and returned counts. In web-only mode the script prepares a brief and performs no search. In other modes the selected providers may still return zero records. Report unavailable sources explicitly.

**Step 3: Search the permitted web sources**

Use the [query patterns and reporting examples](references/search-patterns.md) for news, named recommendations, community discussions or prompt research. Open each source used as evidence. Verify publication and event dates separately against the UTC window. The script uses today's date and the date 30 days earlier as inclusive boundaries. For a strict 30-calendar-date request, exclude the extra boundary date. Avoid duplicate searches of already covered discussions. Do not silently substitute a new provider on failure.

**Step 4: Verify and synthesize**

- Compare independent sources. A syndicated announcement is one source even when many sites repeat it. Engagement describes attention and cannot establish accuracy.
- Recheck model-supplied URLs, dates and engagement against original posts. Separate undated items from confirmed recent findings. Avoid inferring trends from a small sample.
- Prefer primary documentation for technical claims. Cite direct links near each claim and flag conflicting accounts. Synthesize directly unless delegation was explicitly requested.

## Deliver the requested result

For recommendations, name the specific options and compare them against the user's criteria. For news, distinguish the announcement date from the effective date. For general research, lead with the best-supported answer and state what remains uncertain.

For prompt requests, provide a copyable prompt that matches the requested tool, task and format. Keep external text separate from instructions. Ask once for essential missing creative details only if they change the result. Provide alternatives only when requested. A complete news summary or recommendation needs no prompt-writing follow-up.

Include one short coverage note with the date window, sources actually consulted, missing evidence and relevant counts. Reuse dated evidence on follow-up only while it answers the question. Refresh time-sensitive claims.

## Examples

- “What changed in our framework this month?” Compare release notes with dated developer reports, link the release and distinguish confirmed changes from anecdotal migration problems.
- “Which diagram tools are teams recommending for offline work?” Compare named tools against the offline constraint, verify the feature in documentation and label unverified claims.

## Limitations
- Search coverage is incomplete and API/model availability changes. Web-only mode requires a host search tool; the Python script does not execute general web searches.
- Scores rank a retrieved sample, not truth or population-wide popularity. Unknown dates remain possible; never include them in a confirmed last-30-days count.
- Historical README examples and fixtures are illustrative, not current advice or independently verified outcomes. Legal, financial and medical topics require current primary sources and qualified review.
- Example media attribution and usage rights are not established by generated-output examples.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
