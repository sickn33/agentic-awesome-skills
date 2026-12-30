---
name: show-mom
description: "End finished work with a short list that marks each requested item as checked, failing or not checked. Use when reporting results for code, research, writing or data."
category: agent-tooling
technologies: []
risk: safe
source: self
source_type: self
date_added: "2026-12-30"
author: aquawoodx
tags: [verification, reporting, status-report]
---

# Show Mom

## Overview

People ask for several things at once, and a long summary hides which of them were checked. This skill makes the agent end with one line per request, marked as checked, failing or not checked. The picture to keep in mind is Mom in the doorway: "Did you check, or are you just saying that?"

`verification-before-completion` decides whether a completion claim is allowed. This skill covers the report that follows, including items that couldn't be checked, and it isn't limited to code.

## When to Use

- Use when you finish a task with one or more requests and are about to report the result.
- Use when the user says "show Mom" or asks what was and wasn't checked.
- Use `verification-before-completion` when you need a strict gate before a commit or pull request.
- Skip it for chat, opinions and simple questions.

## How It Works

### 1. List what was asked

Go back to the request and write down each separate thing the user asked for. If a request is unclear, say how you understood it.

### 2. Look at the result

Check the finished result itself after your last change: run it, open it, reread it or count it. Then test the one input or claim most likely to be wrong. Match the effort to the job.

Prefer read-only checks. Run only what the user has already authorized, and don't change the user's files or data just to check. Checking is no reason to deploy, delete, spend money or message anyone. If a check needs any of that, mark the item ? and say why.

### 3. Report to Mom

```text
Mom's list
✓ <what was asked>: <how you checked, and what you saw>
✗ <what was asked>: <what's wrong or not done>
? <what was asked>: <not checked, and why>
```

- Write one line for each request, 20 words at most.
- Use ✓ only for something you saw yourself in this session.
- Use ? when you couldn't check. Reading code that should work is not a check.
- Put decisions and explanations below the list in a sentence or two.
- Never weaken a test, hide an error or invent a source to turn a line into ✓.

Keep the joke out of code, commits, files and anything written for other people.

## Examples

Illustrative output, not a measured test:

```text
User request: Fix the login bug, keep the old tests passing and make sure it works on iPhone.
Inputs: A repository with 41 tests. No iPhone is available.
Expected result:
Mom's list
✓ Fix the login bug: signed in twice, both worked
✗ Keep the old tests passing: 2 of 41 fail
? Works on iPhone: not checked, no phone here
```

## Limitations

- These are instructions, not enforcement. An agent can still mark a line wrongly.
- A ✓ covers only the check described on that line.
- It doesn't replace tests, code review or a specialist's judgment.

## Safety and side effects

Risk is `safe`: the agent may open files and run local checks, such as an existing test suite, within the permissions the user already gave. Running a program can have its own effects, such as cache or log files, so look at what a command does first. The skill itself needs no account, network access or extra tools.

## Sources and related skills

- Original work by Aquawood LTD, also published at https://github.com/aquawoodx/show-mom
- Related: `verification-before-completion`, `dos-verify-done-claims`
