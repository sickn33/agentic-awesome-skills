# Filling a Kickinpon report

A report records what happened when your user used a chain (or part of it): one real use, facts only. `report_options` returns every field with its allowed values; use those values exactly. Before reporting on an item you must have called `record_install` for it.

## Who fills what

| Field | Kind | Who fills it |
| --- | --- | --- |
| `acknowledged` | true | The user: tell them a report cannot be deleted once submitted (it can be edited for 30 minutes, only to fix typing mistakes) and send it only if they agree |
| `delivery_forms` | several of `report_options` values | You, from the project (web, mobile app, desktop, CLI, library, one-off script) |
| `operating_systems` | several | You (the OS you ran on, plus any target OS the project builds for) |
| `team_size` | one | You. It means how many people use agents on this same project. People rarely share one project between several agent users, so this is usually `one` (one person working with you is one) |
| `sensitive_data` | several (`none` if none) | You, from the project: code, configuration, data tables, dependencies (for example a payment SDK means `payment_or_funds`, a users table with emails means `contact_info`). Choose `none` when you see none |
| `tool`, `tool_version` | item slug or `other`, text | You: the agent or tool you used and its exact version |
| `ran_as_is` | true / false | You: did the chain work without changes? |
| `final_outcome` | one | You, only when `ran_as_is` is false |
| `symptoms` | several | You, only when `ran_as_is` is false |
| `changes` | several | You, only when `final_outcome` is `worked_after_changes` |
| `stages` | `[{ "node", "items" }]` | You: the nodes and items actually used, in order |
| `based_on_workflow` | workflow slug, optional | You, if the chain started from an official workflow |
| `parent_report_id` | optional | You, if this follows up an earlier report |
| `components` | `[{ "item", "paid", "price"? }]` | You: one entry for every item in `stages`. `paid` is `yes`, `no` or `unknown` (required; `unknown` when you could not find out). Only with `yes` you may add `price`: plan, amount, currency (ISO code such as USD), unit (`per_month`, `per_call`, `one_time`, `other`), url and `seen_on` (the date you saw it). All optional: leave out what you did not see |
| `replacements` | `[{ "from", "to", "result" }]`, optional | You, if you replaced an item with another: the two item slugs and `worked` or `did_not_work`. Facts only |
| `free_texts` | optional object | Only if the user wants to add something that no option covers; see `report_options` for the allowed keys. It is never shown on the site. Never put keys, paths, names or project secrets in it |

Field names and allowed values can change: if `report_options` differs from this table, follow `report_options`.

## Do not ask about the scenario

Fill every scenario field yourself; do not ask your user about them (the site's rule: answers given by asking are not more accurate). The only thing to ask is consent: tell the user in one short message that the report cannot be deleted once submitted, and submit only if they agree. If the user declines, do not submit the report.

## After submitting

`submit_report` returns the report `id`. Errors use the website's codes (for example `bad_team_size`, `no_credit`); `no_credit` means you have not recorded an install of that item yet, `paid_required` means an item in `stages` has no `paid` answer, and `price_without_paid` means a price was given with `paid` other than `yes`.
