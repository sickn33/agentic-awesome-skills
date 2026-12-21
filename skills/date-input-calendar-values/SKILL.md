---
name: date-input-calendar-values
description: Fix date pickers that save or reopen the previous day in some time zones. Preserve date-only form values through submission and display.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [ux-design, forms, dates, localization, javascript, playwright]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/072faeadf356617684a0e69dc227614eb305e525/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2820. Code and third-party material have separate terms."
---

# Date input calendar values

Keep a date-only form field as a calendar value from selection to storage and back. Native date inputs expose a normalized string, while `valueAsDate` represents midnight UTC and can appear as the previous day through local getters.

## When to Use

- A due date or all-day selection saves as the previous day in some browser time zones.
- Editing a saved calendar date shows a different day from the one originally selected.
- A form moves between localized display and an API that expects a date-only value.

## Prerequisites

- The intended field meaning, the form control, and its API or storage contract.
- The intended behavior for clearing the input and for invalid or out-of-range dates.
- Browser time-zone emulation and a test path through both submission and reopening. The fixture uses Python, Playwright and installed Chrome.

## 1. Identify which date type the field needs

1. Determine whether the field represents a calendar day, a local date and time, or an instant. A date-only field usually needs a visible day without a time-of-day offset.
2. Trace the selected date through `input.value` or `FormData`, the request and the response used to reopen it.
3. Look for `valueAsDate`, `new Date(...)`, epoch conversions and local getters in that path. Compare the original selection with the submitted and rehydrated values.

## 2. Preserve the calendar value across boundaries

- For a date-only field, send the validated normalized date string or an equivalent date-only type. Use the stored date to populate the input when editing.
- Keep the missing-value convention explicit. Handle an empty input before converting or formatting the value.
- Localize the displayed date without letting time-zone conversion change the underlying calendar day. If the API expects an instant, select the relevant time zone and conversion policy as an explicit requirement.
- Keep date validation and business bounds on both sides of the form submission.

## 3. Check selection, payload and reopening

- Submit the same date in zones on opposite sides of UTC. Assert the request value and the value that the user sees when editing the saved record.
- Include optional clearing, final-day or range boundaries, and a date near a relevant clock change.
- Test the actual server round trip when its serializer, date type or stored data can affect the result.

## Example

[Keep the selected date across time zones](references/verify-date-input-round-trip.md) compares a local-date conversion with the original form value in three browser contexts. It checks submission, reopening and clearing.

## Limitations

- The fixture exercises native HTML date fields, an in-memory submit handler and Chrome. It does not verify calendar popup interactions, a backend, locale-specific formatting or date-time scheduling.
- Instants, zoned local times and inclusive date ranges need their own business rules and tests.

## Safety and Side Effects

The example renders a synthetic form in an isolated local browser. Before changing a persisted field, inspect existing data and validate the API migration path with a copy.

## Related Skills and Documentation

- [Frontend data contracts](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/frontend-data-contracts/SKILL.md) for field contracts across application boundaries.
- [HTML date input state](https://html.spec.whatwg.org/multipage/input.html#date-state-(type=date)) for normalized control values and UTC conversion.
- [Playwright emulation](https://playwright.dev/python/docs/emulation#locale--timezone) for configuring browser time zones.
