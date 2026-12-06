#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { openStore } = require("../lib/maintenance-state");

const VALID_SCOPES = ["editorial", "catalog", "runtime-release", "catalog-release", "full"];

function parseTimestamp(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const ms = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function mergeIntervals(intervals) {
  const valid = intervals
    .filter((interval) => Number.isFinite(interval.start) && Number.isFinite(interval.end) && interval.end >= interval.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const rawMs = valid.reduce((sum, interval) => sum + (interval.end - interval.start), 0);
  if (!valid.length) {
    return { merged: [], rawMs: 0, wallClockMs: 0, overlapMs: 0 };
  }
  const merged = [{ start: valid[0].start, end: valid[0].end }];
  for (let i = 1; i < valid.length; i += 1) {
    const current = valid[i];
    const last = merged[merged.length - 1];
    if (current.start <= last.end) {
      if (current.end > last.end) last.end = current.end;
    } else {
      merged.push({ start: current.start, end: current.end });
    }
  }
  const wallClockMs = merged.reduce((sum, interval) => sum + (interval.end - interval.start), 0);
  return { merged, rawMs, wallClockMs, overlapMs: Math.max(0, rawMs - wallClockMs) };
}

function overlapMs(left, right) {
  return left.wallClockMs + right.wallClockMs - mergeIntervals([...left.merged, ...right.merged]).wallClockMs;
}

function summarize(runs, scope) {
  if (!runs.length || !VALID_SCOPES.includes(scope)) throw new Error("An explicit comparable scope and nonempty runs are required");
  const seen = new Set(), latest = new Map();
  const observations = runs.map(({ run, jobs }) => {
    const attempt = run.run_attempt;
    if (!Number.isSafeInteger(attempt) || attempt < 1) throw new Error("Missing exact run attempt");
    const key = `${run.id}:${attempt}`;
    if (seen.has(key)) throw new Error(`Duplicate exact run attempt ${key}`);
    seen.add(key);
    if (!latest.has(run.id) || latest.get(run.id).run_attempt < attempt) latest.set(run.id, run);
    const executed = jobs.filter((job) => job.conclusion !== "skipped"
      && !(job.conclusion === "cancelled" && !job.started_at));
    if (run.status !== "completed" || jobs.some((job) => job.status !== "completed")
        || jobs.some((job) => (job.run_attempt != null && job.run_attempt !== attempt)
          || (job.run_id != null && job.run_id !== run.id) || (job.head_sha != null && job.head_sha !== run.head_sha))
        || !executed.length) throw new Error("Incomplete or mismatched run attempt cannot be measured as complete");
    // GitHub preserves the original creation time across reruns. Its per-attempt
    // start is the earliest supplied timestamp for a rerun's observed queue.
    const start = parseTimestamp(attempt === 1 ? run.created_at : run.run_started_at);
    const jobIntervals = executed.map((job) => ({
      start: parseTimestamp(job.started_at),
      end: parseTimestamp(job.completed_at),
    }));
    if (start === null || jobIntervals.some((job) => job.start === null || job.end === null || job.start < start || job.end < job.start))
      throw new Error("Invalid run attempt timing");
    const jobUnion = mergeIntervals(jobIntervals);
    const firstJob = jobUnion.merged[0].start, lastJob = jobUnion.merged.at(-1).end;
    const end = parseTimestamp(run.completed_at) ?? lastJob;
    if (end < lastJob) throw new Error("Invalid run attempt completion");
    return {
      id: run.id,
      attempt,
      workflow: run.path,
      commit: run.head_sha,
      conclusion: run.conclusion,
      createdAt: run.created_at,
      attemptStartedAt: new Date(start).toISOString(),
      queueStartSource: attempt === 1 ? "created_at" : "run_started_at",
      firstExecutedJobAt: new Date(firstJob).toISOString(),
      completedAt: new Date(end).toISOString(),
      elapsedMs: end - start,
      firstJobWaitMs: firstJob - start,
      queueInterval: { start, end: firstJob },
      computeIntervals: jobUnion.merged,
      runnerMs: jobUnion.rawMs,
      jobsWallClockMs: jobUnion.wallClockMs,
      jobsOverlapMs: jobUnion.overlapMs,
      idleAfterFirstJobMs: end - firstJob - jobUnion.wallClockMs,
    };
  });
  const startedAt = Math.min(...observations.map((run) => Date.parse(run.attemptStartedAt)));
  const completedAt = Math.max(...observations.map((run) => Date.parse(run.completedAt)));
  const queue = mergeIntervals(observations.map((run) => run.queueInterval));
  const compute = mergeIntervals(observations.flatMap((run) => run.computeIntervals));
  return {
    schemaVersion: 1,
    scope,
    measurement: "observed-github-workflow-cycle",
    startedAt: new Date(startedAt).toISOString(),
    completedAt: new Date(completedAt).toISOString(),
    elapsedMs: completedAt - startedAt,
    queueWallClockMs: queue.wallClockMs,
    computeWallClockMs: compute.wallClockMs,
    queueComputeOverlapMs: overlapMs(queue, compute),
    successful: [...latest.values()].every((run) => run.conclusion === "success"),
    runs: observations,
    agentInterventions: null,
    limitations: [
      "Starts at the first observed attempt timestamp. GitHub does not expose the requeue time before run_started_at for reruns.",
      "Runner time includes overlapping jobs; it is not wall-clock time.",
      "Different changes and queue conditions make historical comparisons observational.",
    ],
  };
}

function compare(current, baseline) {
  if (current.scope !== baseline.scope || current.measurement !== baseline.measurement || !current.successful || !baseline.successful || !(baseline.elapsedMs > 0)) throw new Error("Incomparable or unsuccessful cycle");
  return {
    baselineElapsedMs: baseline.elapsedMs,
    currentElapsedMs: current.elapsedMs,
    savedMs: baseline.elapsedMs - current.elapsedMs,
    reductionPercent: 100 * (1 - current.elapsedMs / baseline.elapsedMs),
    sampleSize: { before: 1, after: 1 },
    controlled: false,
  };
}

function extractActivitySummary(activity) {
  if (!activity) return null;
  const events = Array.isArray(activity.events) ? activity.events : [];
  const openByKind = new Map();
  const intervals = [];
  const anomalies = [];
  for (const event of events) {
    const at = parseTimestamp(event?.at);
    const kind = typeof event?.kind === "string" ? event.kind : "unknown";
    const phase = event?.phase;
    if (at === null || (phase !== "start" && phase !== "end")) {
      anomalies.push({ type: "malformed_event", kind, phase: phase ?? null, at: event?.at ?? null });
      continue;
    }
    if (phase === "start") {
      if (openByKind.has(kind)) {
        anomalies.push({ type: "overlapping_start_same_kind", kind, previousAt: new Date(openByKind.get(kind)).toISOString(), at: new Date(at).toISOString() });
      }
      openByKind.set(kind, at);
    } else {
      if (!openByKind.has(kind)) {
        anomalies.push({ type: "unpaired_end", kind, at: new Date(at).toISOString() });
        continue;
      }
      const start = openByKind.get(kind);
      openByKind.delete(kind);
      if (at < start) {
        anomalies.push({ type: "negative_duration", kind, startAt: new Date(start).toISOString(), endAt: new Date(at).toISOString() });
        continue;
      }
      intervals.push({ kind, start, end: at, durationMs: at - start });
    }
  }
  const incomplete = [...openByKind.entries()].map(([kind, start]) => ({
    type: "unclosed_start",
    kind,
    startAt: new Date(start).toISOString(),
  }));
  const byKind = Object.create(null);
  for (const interval of intervals) {
    if (!byKind[interval.kind]) byKind[interval.kind] = [];
    byKind[interval.kind].push(interval);
  }
  const kinds = Object.create(null);
  for (const [kind, list] of Object.entries(byKind)) {
    const merged = mergeIntervals(list);
    kinds[kind] = { count: list.length, rawMs: merged.rawMs, wallClockMs: merged.wallClockMs, overlapMs: merged.overlapMs };
  }
  const total = mergeIntervals(intervals);
  return {
    present: true,
    complete: incomplete.length === 0 && anomalies.length === 0 && intervals.length > 0,
    eventCount: events.length,
    intervalCount: intervals.length,
    rawMs: total.rawMs,
    wallClockMs: total.wallClockMs,
    overlapMs: total.overlapMs,
    kinds,
    incomplete,
    anomalies,
    intervals,
  };
}

function extractCycleSummary(cycle) {
  if (!cycle) return null;
  const startedMs = parseTimestamp(cycle.startedAt);
  const completedMs = parseTimestamp(cycle.completedAt);
  const missingFields = [];
  if (startedMs === null) missingFields.push("startedAt");
  if (completedMs === null) missingFields.push("completedAt");
  const attempts = Array.isArray(cycle.attempts) ? cycle.attempts : [];
  const attemptIntervals = [];
  const incompleteAttempts = [];
  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    const start = parseTimestamp(attempt?.startedAt);
    const end = parseTimestamp(attempt?.completedAt);
    if (start === null || end === null || end < start) {
      incompleteAttempts.push({ index: i, stage: attempt?.stage || "unknown", startedAt: attempt?.startedAt ?? null, completedAt: attempt?.completedAt ?? null });
      continue;
    }
    attemptIntervals.push({ stage: attempt?.stage || "unknown", start, end, durationMs: end - start, success: Boolean(attempt?.success) });
  }
  const attemptUnion = mergeIntervals(attemptIntervals);
  const elapsedMs = startedMs !== null && completedMs !== null && completedMs >= startedMs ? completedMs - startedMs : null;
  const complete = missingFields.length === 0 && elapsedMs !== null && incompleteAttempts.length === 0;
  return {
    present: true,
    complete,
    scope: cycle.scope || null,
    startedAt: startedMs !== null ? new Date(startedMs).toISOString() : null,
    completedAt: completedMs !== null ? new Date(completedMs).toISOString() : null,
    startedMs,
    completedMs,
    elapsedMs,
    attemptCount: attempts.length,
    attemptsRawMs: attemptUnion.rawMs,
    attemptsWallClockMs: attemptUnion.wallClockMs,
    attemptsOverlapMs: attemptUnion.overlapMs,
    missingFields,
    incompleteAttempts,
    intervals: attemptIntervals,
  };
}

function extractActionsSummary(actionsInput) {
  if (!actionsInput) return null;
  const runs = Array.isArray(actionsInput.runs) ? actionsInput.runs : [];
  const runIntervals = [];
  const incompleteRuns = [];
  const queueLags = [], queueIntervals = [], computeIntervals = [];
  const sumField = (field) => runs.length && runs.every(run => Number.isFinite(run[field]))
    ? runs.reduce((sum, run) => sum + run[field], 0)
    : null;

  for (const run of runs) {
    const start = parseTimestamp(run?.attemptStartedAt ?? run?.createdAt ?? run?.created_at);
    const end = parseTimestamp(run?.completedAt ?? run?.completed_at);
    if (start === null || end === null || end < start || !Number.isSafeInteger(run?.attempt) || run.attempt < 1) {
      incompleteRuns.push({ id: run?.id ?? null, attempt: run?.attempt ?? null, workflow: run?.workflow ?? run?.path ?? null });
      continue;
    }
    runIntervals.push({ id: run.id, attempt: run.attempt, workflow: run.workflow || run.path || null, start, end, conclusion: run.conclusion || null });
    if (Number.isFinite(run.firstJobWaitMs)) {
      queueLags.push({ id: run.id, attempt: run.attempt, workflow: run.workflow || run.path || null, firstJobWaitMs: run.firstJobWaitMs, firstExecutedJobAt: run.firstExecutedJobAt ?? null });
    }
    if (run.queueInterval) queueIntervals.push(run.queueInterval);
    if (Array.isArray(run.computeIntervals)) computeIntervals.push(...run.computeIntervals);
  }

  const runUnion = mergeIntervals(runIntervals);
  const successful = runs.length > 0 && incompleteRuns.length === 0 && (actionsInput.successful !== undefined ? Boolean(actionsInput.successful) : runs.every((run) => run.conclusion === "success"));
  const queueLagTotalMs = queueLags.reduce((sum, item) => sum + item.firstJobWaitMs, 0);
  const queueLagMaxMs = queueLags.length ? Math.max(...queueLags.map((item) => item.firstJobWaitMs)) : null;

  return {
    present: true,
    complete: runs.length > 0 && incompleteRuns.length === 0,
    successful,
    scope: actionsInput.scope || null,
    runCount: new Set(runs.map((run) => run.id)).size,
    attemptCount: runs.length,
    attempts: runs,
    runsSumElapsedMs: runUnion.rawMs,
    runsWallClockMs: runUnion.wallClockMs,
    runsOverlapMs: runUnion.overlapMs,
    runnerSumMs: sumField("runnerMs"),
    jobsWallClockSumMs: sumField("jobsWallClockMs"),
    jobsOverlapSumMs: sumField("jobsOverlapMs"),
    queueLagMs: {
      totalMs: queueLags.length ? queueLagTotalMs : null,
      maxMs: queueLagMaxMs,
      perRun: queueLags,
    },
    incompleteRuns,
    intervals: runIntervals,
    queueIntervals,
    computeIntervals,
    queueWallClockMs: queueIntervals.length ? mergeIntervals(queueIntervals).wallClockMs : null,
    computeWallClockMs: computeIntervals.length ? mergeIntervals(computeIntervals).wallClockMs : null,
  };
}

function summarizeJournal({ activity = null, cycle = null, actions = null } = {}) {
  const missingSources = [];
  if (!activity) missingSources.push("activity");
  if (!cycle) missingSources.push("cycle");
  if (!actions) missingSources.push("actions");

  const activitySummary = extractActivitySummary(activity);
  const cycleSummary = extractCycleSummary(cycle);
  const actionsSummary = extractActionsSummary(actions);

  const allIntervals = [
    ...(activitySummary?.intervals || []),
    ...(cycleSummary?.intervals || []),
    ...(actionsSummary?.intervals || []),
  ];
  const combined = mergeIntervals(allIntervals);

  let unrecordedGapMs = null;
  if (cycleSummary && cycleSummary.startedMs !== null && cycleSummary.completedMs !== null && cycleSummary.elapsedMs !== null) {
    const clipped = allIntervals
      .map((interval) => ({
        start: Math.max(cycleSummary.startedMs, interval.start),
        end: Math.min(cycleSummary.completedMs, interval.end),
      }))
      .filter((interval) => interval.end >= interval.start);
    const covered = mergeIntervals(clipped).wallClockMs;
    unrecordedGapMs = Math.max(0, cycleSummary.elapsedMs - covered);
  }

  // Activity entries do not carry a GitHub run ID. Timestamps alone cannot
  // establish which dispatch caused a run.
  const dispatchToRunLagMs = null;
  const actionIntervals = actionsSummary?.intervals || [];
  const firstActionStart = actionIntervals.length ? Math.min(...actionIntervals.map((run) => run.start)) : null;
  const lastActionEnd = actionIntervals.length ? Math.max(...actionIntervals.map((run) => run.end)) : null;
  const cycleStartToFirstActionLagMs = cycleSummary?.startedMs !== null && cycleSummary?.startedMs !== undefined && firstActionStart !== null
    ? firstActionStart - cycleSummary.startedMs
    : null;
  const lastActionToCycleCompleteLagMs = cycleSummary?.completedMs !== null && cycleSummary?.completedMs !== undefined && lastActionEnd !== null
    ? cycleSummary.completedMs - lastActionEnd
    : null;

  const complete = missingSources.length === 0
    && Boolean(activitySummary?.complete)
    && Boolean(cycleSummary?.complete)
    && Boolean(actionsSummary?.complete)
    && Boolean(actionsSummary?.successful);

  const phases = new Map();
  function addPhase(name, interval) {
    if (!phases.has(name)) phases.set(name, []);
    phases.get(name).push(interval);
  }
  for (const interval of activitySummary?.intervals || []) addPhase(`activity:${interval.kind}`, interval);
  for (const interval of cycleSummary?.intervals || []) addPhase(`cycle:${interval.stage}`, interval);
  for (const interval of actionsSummary?.queueIntervals || []) addPhase("actions:queue", interval);
  for (const interval of actionsSummary?.computeIntervals || []) addPhase("actions:compute", interval);
  const phaseUnions = [...phases].map(([name, intervals]) => [name, mergeIntervals(intervals)]);
  const phaseOverlaps = [];
  for (let i = 0; i < phaseUnions.length; i++) {
    const [left, a] = phaseUnions[i];
    for (const [right, b] of phaseUnions.slice(i + 1)) {
      const ms = overlapMs(a, b);
      if (ms > 0) phaseOverlaps.push({ phases: [left, right], ms });
    }
  }

  const stripInternal = (summary) => {
    if (!summary) return null;
    const { intervals, queueIntervals, computeIntervals, startedMs, completedMs, ...publicFields } = summary;
    return publicFields;
  };

  return {
    schemaVersion: 1,
    measurement: "observed-maintenance-journal-and-actions",
    complete,
    missingSources,
    activity: stripInternal(activitySummary),
    cycle: stripInternal(cycleSummary),
    actions: stripInternal(actionsSummary),
    phaseOverlaps,
    combined: {
      observedRawSumMs: combined.rawMs,
      observedWallClockMs: combined.wallClockMs,
      crossSourceOverlapMs: [activitySummary?.wallClockMs, cycleSummary?.attemptsWallClockMs, actionsSummary?.runsWallClockMs].reduce((sum, ms) => sum + (ms || 0), 0) - combined.wallClockMs,
      unrecordedGapMs,
    },
    lag: {
      actionsQueueLagMs: actionsSummary?.queueLagMs || null,
      dispatchToRunLagMs,
      cycleStartToFirstActionLagMs,
      lastActionToCycleCompleteLagMs,
    },
    limitations: [
      "Missing or unclosed sources mark complete=false; absent timings are never filled with synthetic zeros.",
      "Overlapping intervals across activity phases, cycle attempts and GitHub Actions runs are separated into raw sum vs wall-clock union.",
      "Unrecorded gaps inside a cycle reflect human pauses, agent latency or untracked external steps.",
    ],
  };
}

function loadJournalReport(root, stateDir, options = {}) {
  const store = (options.openStore || openStore)(stateDir, root);
  const activity = store.readBatch("activity");
  const cycle = store.readBatch("cycle");
  let actions = options.actions || null;
  if (!actions && Array.isArray(cycle?.attempts)) {
    const captured = cycle.attempts.filter((attempt) => attempt?.stage === "verify")
      .flatMap((attempt) => attempt?.result?.workflows || []);
    const workflows = [...new Map(captured.map((entry) => [`${entry.run?.id}:${entry.run?.run_attempt}`, entry])).values()];
    if (workflows.length) {
      const scope = options.scope || "editorial";
      try {
        actions = summarize(workflows, scope);
      } catch {
        actions = {
          scope,
          runs: workflows.map((entry) => {
            try { return summarize([entry], scope).runs[0]; }
            catch {
              const { run } = entry;
              return {
                id: run?.id ?? null,
                attempt: run?.run_attempt ?? null,
                workflow: run?.path ?? null,
                createdAt: run?.created_at ?? null,
                completedAt: null,
                conclusion: run?.conclusion ?? null,
              };
            }
          }),
          successful: false,
        };
      }
    }
  }
  return summarizeJournal({ activity, cycle, actions });
}

function fetchActionsRuns(ids, gh = (args) => JSON.parse(execFileSync("gh", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }))) {
  return ids.map((selector) => {
    const [id, attempt] = selector.split(":");
    const endpoint = `repos/sickn33/agentic-awesome-skills/actions/runs/${id}`;
    const run = gh(["api", attempt ? `${endpoint}/attempts/${attempt}` : endpoint]);
    if (String(run.id) !== id || !Number.isSafeInteger(run.run_attempt) || run.run_attempt < 1
        || (attempt && String(run.run_attempt) !== attempt)) throw new Error("Exact Actions run attempt unavailable");
    const jobs = gh(["api", "--paginate", "--slurp", `${endpoint}/attempts/${run.run_attempt}/jobs?per_page=100`]).flatMap((page) => page.jobs);
    return { run, jobs };
  });
}

function parseRunSelectors(value) {
  const ids = value.split(",");
  if (ids.some((id) => !/^[1-9]\d*(?::[1-9]\d*)?$/.test(id)) || new Set(ids).size !== ids.length) {
    throw new Error("Invalid run IDs; use ID or ID:ATTEMPT");
  }
  return ids;
}

function main(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!["--runs", "--scope", "--output", "--baseline", "--state-dir"].includes(argv[i]) || !argv[i + 1]) {
      throw new Error("Expected --runs IDS --scope SCOPE --output FILE [--baseline FILE] or --state-dir DIR [--runs IDS --scope SCOPE] [--output FILE]");
    }
    options[argv[i].slice(2)] = argv[i + 1];
  }
  if (options["state-dir"]) {
    let actions = null;
    if (options.runs) {
      if (!options.scope) throw new Error("Scope is required when --runs is supplied");
      const ids = parseRunSelectors(options.runs);
      actions = summarize(fetchActionsRuns(ids), options.scope);
    }
    const report = loadJournalReport(process.cwd(), options["state-dir"], { actions, scope: options.scope });
    if (options.output) fs.writeFileSync(options.output, JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  if (!options.runs || !options.output || !options.scope) throw new Error("Runs, scope and output required");
  const ids = parseRunSelectors(options.runs);
  const data = fetchActionsRuns(ids);
  const report = summarize(data, options.scope);
  if (options.baseline) report.comparison = compare(report, JSON.parse(fs.readFileSync(options.baseline)));
  fs.writeFileSync(options.output, JSON.stringify({ ...report, raw: data }, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { summarize, compare, summarizeJournal, loadJournalReport, mergeIntervals, fetchActionsRuns };
