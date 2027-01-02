> Catalog review modification (2026-10-23): bounded async work and truthful write reporting; original attribution/license retained.

# Triage Example Workflow

This is a complete triage workflow that supports two modes:

- **Recommendation mode** — runs the full investigation and tells you what it would do, without writing anything to your environment. Use this while tuning your triage prompt.
- **Action mode** — runs the full workflow and applies actions (comments, status updates) for real.

Run in recommendation mode first. Once the classifications and recommendations match how your team would respond manually, consider action mode only with explicit per-operation approval. A mode name alone does not authorize changes.

---

## What this workflow does

1. Asks whether to run in recommendation or action mode
2. Fetches in-scope alerts from the last 3 hours up to an agreed cap
3. Scores every alert by incident likelihood and potential impact (in parallel)
4. Runs approved troubleshooting within budget and classifies only corroborated results
5. In **action mode**: applies only the approved comments and status changes
   In **recommendation mode**: outputs what it would comment and what status it would set — no writes

---

## Procedure

### Step 1: Choose mode

Ask: "Run in **recommendation mode** (no writes — I'll show you what actions would be taken) or **action mode** (comments and status updates applied for real)?"

Also ask: "Run all stages **straight through**, or **step by step** — pausing after each stage to show results before continuing?"

Wait for both answers before proceeding. In step-by-step mode, after each stage completes, summarise what it produced, proactively suggest alternatives or adjustments based on what you observed, and wait for confirmation before moving to the next.

### Step 2: Fetch alerts

Use synthetic fixtures by default. For authorized live access, call `get_alerts` for the agreed scope and window. Follow pagination within the cap and report incomplete results.

If a successful and complete query of the three-hour window returns no alerts, report: "No alerts in the last 3 hours." and stop.

### Step 3: Score each alert

Call `alert_assessment` in parallel for every alert from step 2, in batches capped by the authorized concurrency or 10, whichever is lower. Each result includes `incident_likelihood`, `alert_impact` (HIGH/MEDIUM/LOW each), `alert_description` (plain-language description of what happened in the incident), and `triage_summary` (the key reasoning behind the incident likelihood and potential impact scores). Use `alert_description` and `triage_summary` to inform the triage comment in step 5 for alerts that don't go through troubleshooting.

### Step 4: Troubleshoot and classify high-signal alerts

After confirming the scope and cost, for each alert whose overall priority is HIGH or MEDIUM (at least one of `incident_likelihood` and `alert_impact` is HIGH, or both are MEDIUM), call `run_troubleshooting_agent` (default `async_mode=True`). Use a bounded, approved concurrency for eligible alerts — each call returns immediately with one of: `success` (previous results available immediately), `queued` (accepted, not started yet), or `running` (in progress).

Skip the rest (MEDIUM with LOW, or both LOW) — troubleshooting is expensive and not warranted for low-signal alerts.

For each job that returned `queued` or `running`, poll with `get_troubleshooting_agent_results(incident_id=...)` — start at ~30 seconds, then increase to 60s intervals. Classify each alert as its result arrives (`success`), before moving on. At the agreed deadline stop polling. Keep failed, missing, expired or uncorroborated results explicitly unresolved. Never assume a timeout cancelled a job.

**Classifications:**

| Classification                | When to use                                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Intentional change**        | Planned migrations, feature releases, or bug fixes                                                                    |
| **Natural data variation**    | Seasonal patterns or expected volatility                                                                              |
| **Possible data incident**    | Anything that requires further investigation                                                                          |
| **Resolved incident**         | A real incident that has already been resolved                                                                        |
| **Verified ongoing incident** | A clear incident that has not resolved, where troubleshooting identified the root cause (e.g. query change or infrastructure failure) |
| **Other**                     | Does not fit the above                                                                                                |

Alerts that did not go through troubleshooting are left unclassified.

### Step 5: Comments and status updates

**Action mode:**

Re-read state before changes. Skip stale or conflicting items, preserve human comments and deduplicate by run and alert. Verify each result before continuing. On uncertain writes reconcile state before any retry. Only for approved targets and redacted text, use `create_or_update_alert_comment`.
- **Untroubleshot alerts**: one sentence describing the anomaly and the incident likelihood/potential impact scores. Do not explain why it wasn't troubleshot. No recommendations.
- **Troubleshot alerts**: 2–4 sentences covering classification, reasoning from the troubleshooting output, any action taken, and a recommendation.

For authorized and verified status changes only, use `update_alert`. Skip no-change rows.

| Classification              | Status               |
| --------------------------- | -------------------- |
| Natural data variation      | `NO_ACTION_NEEDED`   |
| Intentional change          | `EXPECTED`           |
| Resolved incident           | `FIXED`              |
| Verified ongoing incident   | `ACKNOWLEDGED`       |
| Possible data incident      | *(no change)*        |
| Other                       | *(no change)*        |

Natural variation does not authorize detector feedback. Keep `mark_event_as_normal` off unless explicitly approved for that alert after reviewing every affected anomaly and the impact on future detection.

Do not update status for untroubleshot alerts.

**Recommendation mode:**

Do not call any write tools. Instead, for each alert output:
- The comment you would post
- The status you would set (or "no change")
- Whether you would call `mark_event_as_normal`

---

## Output

After completing all steps, produce a summary table:

| Alert ID | Type | Incident Likelihood | Potential Impact | Classification | Action Taken |
|----------|------|---------------------|------------------|----------------|--------------|

Include every alert from step 2. Report unresolved jobs and incomplete coverage separately. For untroubleshot alerts, leave Classification blank and set Action Taken to "Comment only" only after a successful authorized write; in recommendation mode use "No write — recommendation".

---

## Adapting this example

Common adjustments:

- **Change the time window** in step 2 (e.g. last 1 hour for a continuous loop, last 24 hours for a daily run)
- **Adjust the troubleshooting filter** in step 4
- **Add Slack or ticket creation** in step 5 for confirmed incidents
- **Customise `alert_assessment` scoring** via `user_instructions` to tune emphasis for your environment (see `triage-stages.md`)
- **Run step-by-step when tuning** with synthetic inputs. Avoid duplicate live jobs.
