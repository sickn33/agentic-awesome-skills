---
name: html-dialog-confirmation-result
description: "Fix reusable HTML dialogs that apply stale confirmation after a value-less close. Verify the current result, pending action, and focus across repeated opens."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [html, accessibility, dialogs, browser-testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Verify Confirmation Results in Reusable HTML Dialogs

## Overview

Keep a native dialog's result tied to the request that opened it. A dismissal can leave the previous `returnValue` on a reused element.

## When to Use

- A dialog applies an earlier confirmation after a later dismissal, especially a scripted close without a value.
- One dialog is reused for more than one row or record, and the wrong record can be handled.
- Keyboard access or focus recovery changed while adding a confirmation dialog.

## Bind the result to one opening

1. Inspect the real close paths. A button in a `method="dialog"` form can set `returnValue`. A scripted `close()` or `requestClose()` without a value can leave the previous result in place. Check Escape separately in the supported browser. A `close` event alone does not identify which action occurred.
2. Reset `dialog.returnValue` to an empty or non-confirming value before each `showModal()`. Use distinct button values for confirm and dismiss. Keep the pending record independent of the dialog's string result.
3. Publish or apply only when a current pending record and an explicit confirmation value agree. Clear the pending record when handling `close`. Avoid replacing it by reopening while the previous close handler is still pending.

## Verify dismissal and keyboard behavior

- Give the dialog and its buttons usable names. Choose an initial focus point appropriate to the action and check that focus returns to the opener, or to a relevant replacement if the opener no longer exists.
- Let cancellation dismiss a normal confirmation. Handle `cancel` only when the workflow has a real reason to intercept it. `requestClose()` can dispatch a cancel event before closing, while `close()` closes directly.
- Test two consecutive opens in the browser, with a confirmation on the first and a dismissal on the next. Assert the exact recorded actions as well as the dialog's closed state.

## Examples

Run [the reusable confirmation fixture](references/verify-dialog-results.md) to check repeated opens, Escape, an explicit Cancel button, a scripted close request, and focus recovery.

## Limitations

- The fixture uses installed Chrome with ordinary native dialogs and one record pending at a time. Check `requestClose()` availability on other supported browsers.
- Nested layers, dismissal while a server call is in flight, and removal of an opener are separate scenarios. The fixture records an in-memory action and never sends a request.

## Safety and side effects

Use synthetic records and replace the real apply call in the test. A false confirmation can mutate real data, so verify the dismissal sequence before relying on the dialog for writes.

## Sources and related skills

- [WHATWG HTML dialog element and close algorithms](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element)
- [Better Accessibility](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/better-accessibility/SKILL.md) covers focus, inert backgrounds, and dialog semantics.
- [App Lifecycle](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/app-lifecycle/SKILL.md) covers broader interaction choices, including dismissal with in-flight requests.
