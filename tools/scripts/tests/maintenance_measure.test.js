"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { summarize, compare, summarizeJournal, loadJournalReport, fetchActionsRuns } = require("../maintenance_measure.cjs");
const { openStore } = require("../../lib/maintenance-state");

const fixture = (id, start, end, conclusion = "success", jobStart = start) => ({
  run: {
    id,
    path: "ci",
    run_attempt: 1,
    head_sha: "a".repeat(40),
    status: "completed",
    conclusion,
    created_at: `2026-10-18T10:00:${start}.000Z`,
  },
  jobs: [
    {
      status: "completed",
      started_at: `2026-10-18T10:00:${jobStart}.000Z`,
      completed_at: `2026-10-18T10:00:${end}.000Z`,
    },
  ],
});

const old = summarize([fixture(1, "00", "20"), fixture(2, "15", "40")], "editorial");
assert.equal(old.elapsedMs, 40000);
assert.equal(old.runs.reduce((n, r) => n + r.runnerMs, 0), 45000);
const next = summarize([fixture(3, "00", "10")], "editorial");
assert.equal(compare(next, old).reductionPercent, 75);
assert.throws(() => compare({ ...next, scope: "catalog" }, old), /Incomparable/);
assert.throws(() => compare(summarize([fixture(4, "00", "10", "failure")], "editorial"), old));
assert.throws(() => summarize([{ ...fixture(1, "00", "20"), jobs: [] }], "editorial"), /Incomplete/);
assert.equal(next.agentInterventions, null);

// Journal report: activity + cycle + Actions with overlap, gap and lag
const actions = summarize([
  fixture(10, "10", "30", "success", "14"), // 4s queue lag, 20s elapsed
  fixture(11, "20", "45", "success", "22"), // 2s queue lag, 25s elapsed, 10s overlap with run 10
], "editorial");
const activity = {
  events: [
    { phase: "start", kind: "review", at: "2026-10-18T10:00:00.000Z" },
    { phase: "start", kind: "dispatch", at: "2026-10-18T10:00:08.000Z" },
    { phase: "end", kind: "dispatch", at: "2026-10-18T10:00:09.000Z" },
    { phase: "end", kind: "review", at: "2026-10-18T10:00:12.000Z" },
  ],
};
const cycle = {
  scope: "source-maintenance-no-release",
  startedAt: "2026-10-18T10:00:00.000Z",
  completedAt: "2026-10-18T10:01:00.000Z",
  attempts: [
    { stage: "intake", startedAt: "2026-10-18T10:00:02.000Z", completedAt: "2026-10-18T10:00:08.000Z", success: true },
    { stage: "verify", startedAt: "2026-10-18T10:00:50.000Z", completedAt: "2026-10-18T10:00:55.000Z", success: true },
  ],
};
const journal = summarizeJournal({ activity, cycle, actions });
assert.equal(journal.complete, true);
assert.deepEqual(journal.missingSources, []);
// Activity: review=12s, dispatch=1s (inside review) => raw=13s, wall=12s, overlap=1s
assert.equal(journal.activity.rawMs, 13000);
assert.equal(journal.activity.wallClockMs, 12000);
assert.equal(journal.activity.overlapMs, 1000);
// Actions: run10 [10..30] (20s) + run11 [20..45] (25s) => sum=45s, wall=35s, overlap=10s
assert.equal(journal.actions.runsSumElapsedMs, 45000);
assert.equal(journal.actions.runsWallClockMs, 35000);
assert.equal(journal.actions.runsOverlapMs, 10000);
assert.equal(journal.lag.actionsQueueLagMs.totalMs, 6000);
assert.equal(journal.lag.actionsQueueLagMs.maxMs, 4000);
assert.equal(journal.lag.dispatchToRunLagMs, null, "Activity records have no run ID to establish causality");
assert.equal(journal.lag.cycleStartToFirstActionLagMs, 10000);
assert.equal(journal.lag.lastActionToCycleCompleteLagMs, 15000);
// Combined covered inside [00..60]: [00..45] (45s) + [50..55] (5s) = 50s => 10s unrecorded gap
assert.equal(journal.combined.observedWallClockMs, 50000);
assert.equal(journal.combined.unrecordedGapMs, 10000);
assert(journal.combined.crossSourceOverlapMs > 0);

// Negative: missing sources must never produce complete=true
const missingOnlyCycle = summarizeJournal({ cycle });
assert.equal(missingOnlyCycle.complete, false);
assert.deepEqual(missingOnlyCycle.missingSources, ["activity", "actions"]);
assert.equal(missingOnlyCycle.lag.dispatchToRunLagMs, null);

// Negative: unclosed activity start or unpaired end marks incomplete
const brokenActivity = summarizeJournal({
  activity: {
    events: [
      { phase: "start", kind: "review", at: "2026-10-18T10:00:00.000Z" },
      { phase: "end", kind: "repair", at: "2026-10-18T10:00:05.000Z" },
    ],
  },
  cycle,
  actions,
});
assert.equal(brokenActivity.complete, false);
assert.equal(brokenActivity.activity.complete, false);
assert.equal(brokenActivity.activity.incomplete.length, 1);
assert.equal(brokenActivity.activity.anomalies.length, 1);

// Negative: incomplete cycle (no completedAt) marks incomplete and unrecordedGapMs=null
const openCycle = summarizeJournal({
  activity,
  cycle: { startedAt: "2026-10-18T10:00:00.000Z", attempts: [] },
  actions,
});
assert.equal(openCycle.complete, false);
assert.equal(openCycle.cycle.complete, false);
assert.equal(openCycle.combined.unrecordedGapMs, null);

// Negative: failed Actions run cannot be complete
const failedActions = summarize([fixture(12, "10", "20", "failure")], "editorial");
const failedJournal = summarizeJournal({ activity, cycle, actions: failedActions });
assert.equal(failedJournal.complete, false);
assert.equal(failedJournal.actions.successful, false);

// Integration: loadJournalReport reads private state dir including verify workflows
const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "aas-measure-journal-"));
fs.chmodSync(dir, 0o700);
try {
  const store = openStore(dir, process.cwd());
  store.writeBatch("activity", activity);
  store.writeBatch("cycle", {
    ...cycle,
    attempts: [
      ...cycle.attempts,
      {
        stage: "verify",
        startedAt: "2026-10-18T10:00:55.000Z",
        completedAt: "2026-10-18T10:00:59.000Z",
        success: true,
        result: { workflows: [fixture(20, "10", "30", "success", "12")] },
      },
    ],
  });
  const loaded = loadJournalReport(process.cwd(), dir);
  assert.equal(loaded.complete, true);
  assert.equal(loaded.actions.runCount, 1);
  assert.equal(loaded.lag.actionsQueueLagMs.maxMs, 2000);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log("Whole-cycle and journal+Actions timing distinguishes overlap, gaps, lag, missing sources and failures");

const zeroJob = {...actions.runs[0], jobsWallClockMs: 0};
delete zeroJob.runnerMs;
const partial = summarizeJournal({actions:{runs:[zeroJob]}});
assert.equal(partial.actions.jobsWallClockSumMs, 0);
assert.equal(partial.actions.runnerSumMs, null);

const first = fixture(31, "02", "20", "failure", "06");
first.jobs.unshift({ status: "completed", conclusion: "skipped", started_at: first.run.created_at, completed_at: null });
const second = fixture(31, "02", "39", "success", "31");
second.run.run_attempt = 2;
second.run.run_started_at = "2026-10-18T10:00:25.000Z";
second.jobs.push({ status: "completed", started_at: "2026-10-18T10:00:33.000Z", completed_at: "2026-10-18T10:00:36.000Z" });
const overlapping = fixture(32, "28", "42", "success", "34");
const exact = summarize([first, second, overlapping], "editorial");
assert.equal(exact.successful, true, "latest supplied attempts determine cycle success");
assert.deepEqual(exact.runs.map((run) => run.firstJobWaitMs), [4000, 6000, 6000]);
assert.equal(exact.queueComputeOverlapMs, 3000);
assert.equal(exact.runs[1].runnerMs, 11000);
assert.equal(exact.runs[1].jobsWallClockMs, 8000);
assert.equal(exact.runs[1].jobsOverlapMs, 3000);
assert.equal(exact.runs[1].firstExecutedJobAt, second.jobs[0].started_at);
assert.equal(exact.runs[1].queueStartSource, "run_started_at");
const phases = summarizeJournal({ activity, cycle, actions: exact });
assert.equal(phases.actions.runCount, 2);
assert.equal(phases.actions.attemptCount, 3);
assert.equal(phases.actions.queueWallClockMs, 13000);
assert.equal(phases.actions.computeWallClockMs, 25000);
assert(phases.phaseOverlaps.some(({ phases: names, ms }) => names.join("/") === "actions:queue/actions:compute" && ms === 3000));
assert.throws(() => summarize([second, second], "editorial"), /Duplicate exact run attempt/);
assert.throws(() => summarize([{ ...second, jobs: [{ ...second.jobs[0], run_attempt: 1 }] }], "editorial"), /mismatched/);
assert.throws(() => summarize([{ ...first, jobs: [first.jobs[0]] }], "editorial"), /Incomplete/);
assert.throws(() => summarize([{ ...second, run: { ...second.run, run_started_at: null } }], "editorial"), /Invalid run attempt timing/);
assert.equal(summarizeJournal({ actions: { runs: [{ ...exact.runs[0], attempt: null }] } }).actions.complete, false);
const apiCalls = [];
const fetched = fetchActionsRuns(["31:2"], (args) => {
  apiCalls.push(args.at(-1));
  return args.includes("--paginate") ? [{ jobs: second.jobs }] : second.run;
});
assert.deepEqual(fetched, [second]);
assert(apiCalls[0].endsWith("/runs/31/attempts/2"));
assert(apiCalls[1].endsWith("/runs/31/attempts/2/jobs?per_page=100"));
assert.throws(() => fetchActionsRuns(["31:2"], () => first.run), /attempt unavailable/);
