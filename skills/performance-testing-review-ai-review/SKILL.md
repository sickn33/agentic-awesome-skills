---
name: performance-testing-review-ai-review
description: "Review performance-sensitive code changes with reproducible baselines, workload metrics, static analysis and evidence-backed findings."
risk: critical
source: community
date_added: "2026-02-27"
---

# Review a performance-sensitive change

## When to Use

Check whether a change affects latency, throughput, memory use, I/O or work per operation. Review an existing measurement or identify what evidence is missing. Treat AI and analyzer suggestions as hypotheses to verify against the source.

## Prerequisites

Establish the exact base and candidate revisions, affected operation, expected output and relevant workload. Ask which budget matters, how it was chosen and which environments are authorized. When only source or supplied results are available, stay within that evidence.

This guide includes no benchmark runner, AI integration or posting tool. The legacy `ai_review.py` helper is unavailable. Use existing approved reports or project tools. Never invent missing helpers or depend on a particular model.

## Trace the cost before drawing conclusions

1. Follow one operation from its caller through the changed path. Identify the input size, fan-out, cache behavior, allocations, retries and synchronization that determine work. Check whether a loop actually reaches the database or reads a prefetched result.
2. Describe the expected scaling change and one observation that would disprove it. Count operations when the source permits. Keep cost estimates separate from timing claims.
3. Check semantic equivalence, including ordering, freshness, permissions, error handling and missing results. A faster path that drops records or suppresses failures changes the task.
4. Identify costs shifted elsewhere. Batching may increase peak memory, an index may slow writes, and caching may move work to startup or invalidation.

## Evaluate measurements

| Control | What to compare |
| --- | --- |
| Workload | Same operation, data distribution, request count, concurrency, arrival model and success criteria |
| Environment | Hardware, resource limits, runtime, build mode, dependency versions and background activity |
| State | Separate cold startup, warmup and steady state. Reset fixtures and cache state consistently. |
| Sampling | Trial count, run order, durations, units, raw sample counts and treatment of failed or timed-out work |
| Outcomes | Correctness, completed work, error rate and the relevant latency distribution or resource limit |

If execution is explicitly in scope, inspect the harness and configuration first. Use an isolated environment, synthetic data and bounded resources. Agree on a stop condition and cleanup. Alternate comparable runs where practical, preserve individual results and record noise. A workload change, missing baseline or inconsistent result calls for a qualified conclusion.

Report absolute differences in the original units. For a nonzero baseline, the relative change is `(candidate - baseline) / baseline × 100`. State whether an increase is desirable. Do not average percentiles as if that produced a combined percentile. Include failed work in the interpretation and avoid claims about tails unsupported by the sample.

## Example

> Review this lookup change for a request with duplicate and missing IDs. Distinguish fewer reads from faster responses.

Suppose a local adapter returns a record or `undefined` for one key. Its batch method accepts unique keys and returns a map of found records. Under one immutable read snapshot, compare these illustrative implementations.

```javascript
function original(ids, store) {
  return ids.map(id => store.get(id));
}

function candidate(ids, store) {
  if (ids.length === 0) return [];
  const found = store.getMany([...new Set(ids)]);
  return ids.map(id => found.get(id));
}
```

Given IDs `["b", "a", "b", "x"]` and records A and B only, both paths must yield `[B, A, B, undefined]`. The candidate makes one batch call for three keys instead of four individual calls. Returning map values directly would lose positions and duplicates. For an empty request both versions must make zero calls.

Inspect how the batch adapter actually reads, whether per-record permissions and failures agree, and what happens above its batch limit. One method call can still hide several round trips. If repeated reads track access or must reflect concurrent changes, deduplication may alter the contract. Report any mismatch before inferring a speedup.

## Example of a misleading median

> Check whether the lower median latency in these results justifies a claim that the whole operation is faster. Account for failed requests.

A synthetic report shows 1,000 requests on each revision. The baseline completed 1,000 with a median of 80 ms. The candidate completed 900 with a median of 60 ms among successes and timed out 100 times.

The median among successes fell by 20 ms, or 25%. The timeout rate rose from 0% to 10%. Calling the operation 25% faster would hide the missing work. Check whether the candidate discards slow requests earlier and compare both revisions under the same deadline. Flag the completion regression before recommending adoption.

## Outputs

Cite the affected code, expected cost mechanism, baseline and candidate, workload, observed differences, variance and evidence gaps. Identify the smallest discriminating check and what outcome would change the recommendation. Include tradeoffs and a recovery option for a confirmed regression.

## Safety and side effects

Run no live load tests or external profiling as a side effect of review. Keep credentials, traces and private code out of external tools. Paid services, uploads, environment changes and posting comments need separate authorization. Produce a local draft unless asked to publish.

## Limitations

Source inspection alone cannot establish production impact. Results from a single workload may miss other failure modes. If the harness or input data cannot be compared, explain the gap instead of presenting a speedup.
