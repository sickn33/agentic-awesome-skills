'use strict';
const {schedule} = require('./maintenance_schedule.cjs');
const sourceVerified = 'Source verification only. If a release was requested, continue through individual Core reviews, the verified tag, public GitHub release and finalization. Otherwise do not publish.';

// A bounded driver, not a second merge authority. Every action goes through
// maintenance_cycle/merge_batch, which revalidates live protection and identity.
async function drive(options, dependencies) {
  const deadline = Date.now() + options.seconds * 1000;
  const attempted = new Set(), aligned = new Set(), steps = [];
  let initialContract;
  const sleep = dependencies.sleep || (ms => new Promise(resolve => setTimeout(resolve, ms)));
  for (let index = 0; index < options.maxSteps && Date.now() < deadline; index++) {
    const {state, pulls, contract} = await dependencies.snapshot();
    initialContract ??= contract;
    if (contract !== initialContract) return {status:'attention-required', reason:'The protected evaluator changed; restart from the adopted current-base instructions.', steps};
    const last = state.attempts?.at(-1);
    if (last?.failureCode === 'WRITE_UNCERTAIN' || last?.results?.some(r => r.failureCode === 'WRITE_UNCERTAIN')) {
      return {status:'blocked', reason:'Inspect the uncertain write through explicit fresh intake before resuming.', steps};
    }
    const plan = schedule(state, pulls);
    for (const item of plan.pending) {
      // A newly supplied actual review may resolve the earlier missing-review
      // outcome; it cannot waive drafts, conflicts, policy or failed checks.
      const latest = [...(state.attempts || [])].reverse().flatMap(a => a.results || []).find(r => (r.prNumber || r.pr) === item.pr);
      if (item.action === 'repair' && latest?.failureCode === 'REVIEW_REQUIRED'
          && (options.reviewedHeads || []).includes(item.head)
          && !pulls.find(p => p.number === item.pr)?.draft
          && pulls.find(p => p.number === item.pr)?.mergeable_state !== 'dirty') item.action = 'intake';
    }
    const available = plan.pending.filter(item => {
      if (item.action === 'defer' || item.action === 'repair' || item.waitingOnDependencies.length) return false;
      if (item.action === 'align' && (!options.allowAlign || aligned.has(item.pr))) return false;
      return !attempted.has(`${item.pr}:${item.head}:${item.action}`);
    });
    if (!plan.pending.length) {
      const result = await dependencies.execute('verify');
      steps.push({action:'verify', result});
      if (result.success) return {status:'complete', scope:'source', nextAction:sourceVerified, steps};
      if (result.failureCode !== 'CI_WAIT_TIMEOUT') return {status:'blocked', steps};
      await sleep(Math.min(30_000, Math.max(0, deadline - Date.now())));
      continue;
    }
    let item, approvalCandidate, waiting = false;
    for (const candidate of available) {
      // Pending selected checks must not cause speculative batch alignment.
      // Failed PRs still allow independent repairs/intake and the next merge train.
      if (candidate.action === 'align' && waiting) continue;
      if (candidate.action === 'merge' && dependencies.checks) {
        const checks = await dependencies.checks(candidate);
        if (checks.some(c => c.state === 'failed')) {
          attempted.add(`${candidate.pr}:${candidate.head}:merge`);
          steps.push({pr:candidate.pr,head:candidate.head,action:'checks',result:{success:false,failureCode:'CI_FAILED',checks}});
          continue;
        }
        if (checks.some(c => c.state !== 'success')) {
          // A fork's first checks cannot exist until the sole merge authority
          // approves its workflows. This read-only hint only schedules that gate;
          // it grants no approval, review, workflow or merge authority itself.
          if (!approvalCandidate && !attempted.has(`${candidate.pr}:${candidate.head}:approval`) && dependencies.approvalPending
              && await dependencies.approvalPending(candidate)) approvalCandidate = candidate;
          waiting = true;
          continue;
        }
      }
      item = candidate; break;
    }
    // Ready merges take precedence. Start pending fork CI before unrelated
    // intake so it can run while the coordinator advances other work.
    if (approvalCandidate && (!item || item.action === 'intake')) item = approvalCandidate;
    if (!item && waiting) {
      await sleep(Math.min(30_000, Math.max(0, deadline - Date.now())));
      continue;
    }
    if (!item) return {status:'attention-required', pending:plan.pending, steps,
      nextAction:'Inspect the pending actions. Complete eligible reviews and repairs, then resume from this journal with fresh evidence.'};
    const action = item === approvalCandidate ? 'approval' : item.action;
    attempted.add(`${item.pr}:${item.head}:${action}`);
    if (action === 'align') aligned.add(item.pr);
    // The observed full SHA is always passed to the one-shot alignment endpoint.
    const result = await dependencies.execute(action, item, pulls.find(p => p.number === item.pr));
    steps.push({pr:item.pr, head:item.head, action, result});
    const failures = [result, ...(result.results || [])].filter(r => r.success === false || r.status === 'blocked');
    if (failures.some(r => ['WRITE_UNCERTAIN','STATE_LOCKED','AUTH_REQUIRED','RATE_LIMITED','INVALID_RESPONSE','NETWORK_UNAVAILABLE'].includes(r.failureCode))) {
      return {status:'blocked', steps};
    }
    if (action === 'approval' && failures.length) attempted.add(`${item.pr}:${item.head}:merge`);
    // No repeat of a failed merge, alignment or unchanged intake in this run.
    // Other PRs remain available; a fresh invocation always re-reads live state.
  }
  return {status:'budget-exhausted', steps,
    nextAction:'This invocation reached its limit. Inspect the last action, reconcile uncertain writes and refresh the current state before continuing the same cycle.'};
}
module.exports = {drive, sourceVerified};
