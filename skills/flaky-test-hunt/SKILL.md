---
name: flaky-test-hunt
description: "Find why a test fails intermittently and prove the fix by computing how many green runs are needed. Use when a test passes when rerun or only fails in CI, before adding a retry."
category: debugging
technologies: []
risk: critical
source: self
source_type: self
date_added: "2027-01-01"
author: HediBannour
tags: [testing, flaky-tests, debugging, continuous-integration, race-condition]
---

# Flaky Test Hunt

## Overview

A flaky test tells the truth one time in twenty. Running it again repairs nothing and teaches a team to ignore red. Sometimes the defect is not in the test at all: a person can hit the same race in the product.

This skill measures the failure rate first, isolates the cause by changing one condition at a time, decides whether the product or the test is wrong, then computes how many green runs it takes before "fixed" means something. The output is a short report: rate before, experiment that isolated the cause, where the defect was, the fix, green runs done out of green runs needed.

General debugging skills look for the root cause of a bug that fails on demand. This one is for the bug that does not.

## When to Use

- "Run it again, it passes."
- A test is green on a laptop and red in continuous integration.
- Someone suggests a `retry`, a longer `sleep` or a `skip`.

Use `systematic-debugging` or `diagnosing-bugs` instead when the test fails every time. Use the condition-based waiting technique of `systematic-debugging` when the cause is already known to be a fixed delay.

## Prerequisites

- A command that runs the one suspicious test, and a command that runs the whole suite.
- A local or disposable environment. The suspicious test and the whole suite will run dozens to hundreds of times: never against production, a shared database or a paid API. Before the first loop, read what the tests of the suite write to and which services they call. If one of them reaches something shared or paid, leave it out of the loop, or stop and ask.
- No account, connector or network access is needed by the skill itself.

## How It Works

### 1. Measure the rate before touching the code

Run the test alone, then inside the suite. Start with 50 runs each. Fewer than 3 failures: double the number and count again from zero. Stop at 400 runs, or sooner at a time limit set with the person, whatever the count. Write down failures and runs.

```bash
# replace the test command; the output of every run is kept
n=50; f=0; bad=none; logs=$(mktemp -d)
for i in $(seq $n); do
  npm test -- search.test.js >"$logs/$i.log" 2>&1 || { f=$((f+1)); bad="$logs/$i.log"; }
done
echo "$f failures out of $n, output of the last one: $bad"
```

Read that output before believing the number: a command that cannot start counts as a failure too. Inside the suite, another test can fail: count only the runs where the suspicious test ran and failed, by looking for its name in the kept output. If a run can hang, put `timeout` in front of the command (`gtimeout` on macOS) with ten times its usual duration, and count those runs apart.

Choose the number of runs before the loop starts. A loop that stops right after a failure makes the rate look higher than it is, and the proof of step 5 too short.

Only one or two failures at the limit: say that the rate is not known yet, and use step 2 to find a condition that fails more often. No failure at all: do not guess a cause. Use step 2 as well, and read the logs of continuous integration.

### 2. Change one condition at a time

Note the rate after each experiment, also when it does not move. Two changes at once prove nothing.

| Experiment | If the rate moves, suspect |
|---|---|
| The test alone, then the full suite | Shared state, order of the tests |
| Random order, with its seed noted | One test depends on another |
| Slowed processor, or a single core | A wait that is too short, concurrency |
| Eight copies in parallel | A shared port, file or database row |
| Clock at 11:59 p.m., another time zone, February 29 | Time |
| Network cut | A hidden external call |
| Random seed fixed | The data of the test |

### 3. Decide where the defect is

Ask: could a person run into this sequence?

- **Yes: the product is wrong.** Two answers that come back in the wrong order, a double click before the first answer. Write a test that forces this order every time, see it fail, then fix the product.
- **No: the test is wrong.** Fix its isolation or its wait.

### 4. Fix the cause

| Cause | Fix | What only hides it |
|---|---|---|
| Wait | Wait for the state the test needs | A longer `sleep` |
| Clock | Inject the time | A wider tolerance |
| Shared state | Each test creates and names its own data | A cleanup at the end, which does not run on failure |
| Order of a list | Sort in the query, or compare without order | Comparing the first element |
| Concurrency | An explicit barrier in the test | Turning parallel runs off everywhere |

### 5. Prove it

Do the proof under the condition that failed most often: it is the quickest there. Before the fix, measure that condition once more from zero, as in step 1, because the highest of several counts is partly luck.

If the fix did nothing, the failures fall at random among all the runs, before and after it. This gives the number of green runs that makes it unlikely that they all fell before:

```bash
# green runs needed in a row after the fix, from the failures and runs measured before it
python3 -c '
from math import comb
failures, runs = 3, 50
if not failures: exit("no failure seen yet: nothing to prove")
green = 1
while comb(runs, failures) / comb(runs + green, failures) >= 0.025: green += 1
print(green)'
```

| Before the fix | Green runs needed after it |
|---|---|
| 25 failures in 50 runs | 6 |
| 10 in 50 | 21 |
| 5 in 50 | 53 |
| 3 in 50 | 119 |
| 3 in 100 | 240 |
| 3 in 200 | 482 |
| 3 in 400 | 966 |

Measured with the rule of step 1, a test that nobody repaired passes this proof less than 5% of the time, whatever its real rate. The shorter formula `log(0.05) / log(1 - rate)` takes the measured rate for the real one and lets up to 14% through.

Run that many; ten times more adds little. Keep the original test for this proof, next to the new one that forces the order. Zero failures are required. One failure sends you back to step 2. Too many runs to be practical: go back to step 2 for a condition that fails more often, or write "not proven yet".

### 6. In the meantime

A flaky test that is not repaired yet leaves the merge gate with a name, a ticket and an end date. No silent `retry`, no `skip` without a date. When it covers a payment or an access right, it keeps blocking and becomes the priority.

### 7. Report

Rate before, experiment that isolated the cause, defect of the product or of the test, fix, green runs done out of green runs needed. If the proof is not finished, write "not proven yet" and the number of runs that are missing.

## Examples

Illustrative, not a measured test:

```text
User request: search.test.js fails now and then in CI. Can you add a retry?
Inputs: the repository, the command that runs this test.
Expected result: no retry. "4 failures out of 100 in the suite, 0 out of 400 alone, 25 out of 50 on a
slowed processor. Two searches are sent and the slower answer, which is the older one, overwrites the
right one: a person who types fast sees it. Product fixed, the outdated answer is ignored. New test that
returns the answers in reverse order: red before, green after. Proof on the slowed processor: 0 failures
out of 50, where 6 green runs were needed."
```

What to refuse:

```text
"I raised the timeout to 5 seconds and added retry: 3. Three runs, all green."
```

At 5% failures, three green runs happen 86% of the time without any fix, and the retry hides the next real bug.

## Limitations

- The calculation assumes independent runs. Runs that share a database or a cache are not independent, and the number is then too small.
- It also compares like with like: same machine, same load and same settings before and after the fix. If the load has dropped in between, the test fails less often without being repaired. Measure both again side by side, or write "not proven yet".
- The rate on a laptop is not the rate of continuous integration. Prove the fix where the test failed.
- Some orderings never show up under load. For critical concurrent code, use a tool that explores the possible orders.
- Zero failures never prove that a rate is zero, only that the old rate has become unlikely.
- Some tests protect nothing. Deleting one is a valid answer, to be proposed and not done silently.

## Safety and side effects

- Steps 1, 2 and 5 run the project's own tests many times, the suspicious one and the whole suite: the files, local databases and ports that any of them uses are touched each time. Check what they write to before the loop. What cannot be checked runs in a container, or not at all.
- Step 4 edits source or test files. Show the diff. Commit, push, or change a continuous integration setting only when asked.
- Changing the clock or cutting the network is done inside the test process or a container, never on the person's machine.
- Logs can hold tokens or personal data: quote only the lines that show the failure.
- The skill itself sends nothing. The tests of the project may: every run repeats the calls that they make to outside services, with the data and the keys that they use. Find these calls before the loop, then replace or cut them, unless the person agrees to them.

## Sources and related skills

Original work, adapted for this catalog by its author from [`flaky-test-hunt`](https://github.com/HediBannour/sillage-research/blob/53a2601b/en/skills/flaky-test-hunt/SKILL.md) in Sillage Research (MIT), a library maintained by the same author. The count in step 5 follows [Fisher's exact test](https://en.wikipedia.org/wiki/Fisher%27s_exact_test).

Related: `systematic-debugging`, `diagnosing-bugs`, `property-based-testing`, `e2e-testing-patterns`.
