---
name: html-form-submit-intent
description: "Preserve which HTML submit button was used when clicks, Enter, or a scripted submit choose different actions on the same form."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-05"
author: ShianMike
tags: [html, forms, accessibility, playwright]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Preserve HTML Form Submit Intent

## Overview

Keep the action and submitted payload aligned when a form offers choices such as Save draft and Publish. Verify the browser behavior before changing the framework or server handler.

## When to Use

- A secondary submit button sends the primary action or loses its name and value in `FormData`.
- Pressing Enter in a field and clicking a button take different paths.
- A toolbar or shortcut needs to submit as a particular button while applying the same browser validation rules.

## Trace the native action

1. Identify each submit button's form owner, name, value, and per-button overrides. A button can belong to a form through its `form` attribute. Give controls that only open menus or change the interface `type="button"`.
2. Inspect the form's `submit` event and read `SubmitEvent.submitter` there. A click-only handler misses other paths, and the focused element can be a text field. Keep the first form-owned submit button in DOM order consistent with the intended implicit Enter action. A disabled default button can suppress implicit submission.
3. For a script that must reproduce a particular action, call `form.requestSubmit(button)` with that form's submit button. The browser applies constraint validation and the chosen button's overrides. `form.submit()` skips constraint validation and the event. Calling `requestSubmit()` without a button can leave the event's submitter null.

## Preserve the payload

- For native submission, the browser serializes the selected button. For an intercepted submit, construct `new FormData(form, event.submitter)` inside the handler. `new FormData(form)` alone omits the submit button's contribution.
- Make the missing-submitter case explicit. If the application requires an action, decline or prompt for one when it is absent. Validate allowed actions and authorization on the server even when the browser supplied the button value.
- Capture the data before disabling controls or awaiting asynchronous work. Disabled inputs can disappear from the payload. Use `getAll()` when repeated names matter.
- If an intercepted handler replaces navigation with its own request, it must carry over any action URL, method, or encoding overrides that the application supports. FormData contains the entries and leaves transport to the caller.

## Verify the behavior

Exercise the real form in a browser. Compare the submitter, recorded data, and whether validation blocked the event for each button, Enter in a field, and scripted submission. Include an invalid value and a case without a submitter. Run [the offline multi-action form fixture](references/verify-submit-intent.md) for a small example of those checks.

## Limitations

- The fixture covers ordinary submit buttons in installed Chrome. Test the supported browser range if it includes older clients that may lack the two-argument FormData constructor.
- Image submit controls have coordinate entries. Check them separately if the form uses them.
- Use the actual app to verify framework event wrappers, native navigation, backend routing, and server validation. The fixture stops at payload construction.

## Safety and side effects

Use synthetic records and intercept the submit event or route it to an isolated test endpoint. A real form may publish, send, delete, or charge when submitted. Check the intended action and destination before testing against live data.

## Sources and related skills

- [HTML form submission methods](https://html.spec.whatwg.org/multipage/forms.html#dom-form-requestsubmit)
- [HTML implicit submission](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#implicit-submission)
- [FormData constructor](https://xhr.spec.whatwg.org/#dom-formdata)
- [Better Accessibility](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/better-accessibility/SKILL.md) covers labels, focus, and validation feedback.
- [Frontend Data Contracts](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/frontend-data-contracts/SKILL.md) covers the application and API boundary.
