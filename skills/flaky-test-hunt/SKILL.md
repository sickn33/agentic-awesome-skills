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
- A local or disposable environment. The test will run dozens to hundreds of times: never against production, a shared database or a paid API. If the test reaches one of them, stop and ask.
- No account, connector or network access is needed by the skill itself.

## How It Works

### 1. Measure the rate before touching the code

Run the test alone, then inside the suite. Start with 50 runs each. Fewer than 3 failures: double the number and count again from zero. Write down failures and runs, and keep the output of one failing run.

```bash
# replace the test command; counts the failures of 50 runs
n=50; f=0; for i in $(seq $n); do npm test -- search.test.js >/dev/null 2>&1 || f=$((f+1)); done; echo "$f failures out of $n"
```

Choose the number of runs before the loop starts. A loop that stops right after a failure makes the rate look higher than it is, and the proof of step 5 too short.

Still no failure after 400 runs: do not guess a cause. Raise the pressure (step 2) and read the logs of continuous integration.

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

If the fix did nothing, `n` runs would all be green by luck with probability `(1 - rate)^n`. Ask for less than 5%:

```bash
# green runs needed in a row after the fix, from the failures and runs of step 1
python3 -c "import math; failures, runs = 3, 60; print(math.ceil(math.log(0.05) / math.log(1 - failures / runs)))"
```

| Rate before the fix | Green runs needed |
|---|---|
| 50% | 5 |
| 20% | 14 |
| 10% | 29 |
| 5% | 59 |
| 2% | 149 |
| 1% | 299 |

Run that many, under the condition that failed most often: a higher rate needs fewer runs, so the proof is also the quickest there. Ten times more adds little. Keep the original test for this proof, next to the new one that forces the order. Zero failures are required. One failure sends you back to step 2.

Three failures are little evidence: with 3 out of 60, the real rate can be as low as 1.7% (95% Wilson interval), which would take 174 runs. Say so when the test protects something that matters.

### 6. In the meantime

A flaky test that is not repaired yet leaves the merge gate with a name, a ticket and an end date. No silent `retry`, no `skip` without a date. When it covers a payment or an access right, it keeps blocking and becomes the priority.

### 7. Report

Rate before, experiment that isolated the cause, defect of the product or of the test, fix, green runs done out of green runs needed. If the proof is not finished, write "not proven yet" and the number of runs that are missing.

## Examples

Illustrative, not a measured test:

```text
User request: search.test.js fails now and then in CI. Can you add a retry?
Inputs: the repository, the command that runs this test.
Expected result: no retry. "4 failures out of 80 in the suite, 0 out of 200 alone, 31 out of 80 on a
slowed processor. Two searches are sent and the slower answer, which is the older one, overwrites the
right one: a person who types fast sees it. Product fixed, the outdated answer is ignored. New test that
returns the answers in reverse order: red before, green after. Proof on the slowed processor: 0 failures
out of 80, where 7 green runs were needed."
```

What to refuse:

```text
"I raised the timeout to 5 seconds and added retry: 3. Three runs, all green."
```

At 5% failures, three green runs happen 86% of the time without any fix, and the retry hides the next real bug.

## Limitations

- The calculation assumes independent runs. Runs that share a database or a cache are not independent, and the number is then too small.
- The rate on a laptop is not the rate of continuous integration. Prove the fix where the test failed.
- Some orderings never show up under load. For critical concurrent code, use a tool that explores the possible orders.
- Zero failures never prove that a rate is zero, only that the old rate has become unlikely.
- Some tests protect nothing. Deleting one is a valid answer, to be proposed and not done silently.

## Safety and side effects

- Steps 1, 2 and 5 run the project's own tests many times: files, local databases and ports used by these tests are touched each time. Check what the test writes to before looping it.
- Step 4 edits source or test files. Show the diff. Commit, push, or change a continuous integration setting only when asked.
- Changing the clock or cutting the network is done inside the test process or a container, never on the person's machine.
- Logs can hold tokens or personal data: quote only the lines that show the failure.
- Nothing is sent to a third party.

## Sources and related skills

Original work, adapted for this catalog by its author from the `flaky-test-hunt` skill of [Sillage Research](https://github.com/HediBannour/sillage-research) (MIT), a library maintained by the same author. The interval in step 5 is the [Wilson score interval](https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval#Wilson_score_interval).

Related: `systematic-debugging`, `diagnosing-bugs`, `property-based-testing`, `e2e-testing-patterns`.
