# Email Deliverability Gate — Scoring Rubric and Rules

Evaluate each draft text object (`to`, `subject`, `body`, `mode`: `"cold" | "reply"`, optional `verification_status`) deterministically from `100` points before human draft staging.

## Verdict Tiers

| Verdict | Threshold | Handling |
|---|---|---|
| `SEND_READY` | `0` blockers, `< 3` warnings, `score >= 80` | Ready for separate human approval and draft staging |
| `REVISE` | `0` blockers, `score < 80` or `>= 3` warnings | Edit wording, subject, length, links, or CTA and re-check |
| `HOLD` | Any blocker present | Blocked — resolve all blockers before staging |

## Hard Blockers (`HOLD`)

| Rule | Penalty | Trigger Condition |
|---|---|---|
| `missing_recipient` | `-40` | Recipient email address missing or lacks `@` |
| `invalid_email` | `-50` | Cold outreach with `verification_status` in `invalid`, `undeliverable`, `disposable`, `bounced` |
| `unfilled_placeholder` | `-35` | Unreplaced `{{variable}}`, `[FIRST_NAME]`, `[COMPANY]`, `<NAME>`, `<TODO...>`, etc. |
| `empty_subject` | `-25` | Blank subject line |
| `deceptive_prefix` | `-25` | Cold outreach subject starting with `Re:` or `Fwd:` |
| `empty_body` | `-40` | Blank email body |

## Warnings

| Rule | Penalty | Trigger Condition |
|---|---|---|
| `unverified_or_catch_all` | `-10` | Cold outreach with `risky`, `catch_all`, `unknown`, or `unverified` recipient status |
| `long_subject` | `-8` | Subject length exceeds `65` characters |
| `wordy_cold_subject` | `-6` | Cold outreach subject exceeds `7` words (target `2–6`) |
| `all_caps_subject` | `-12` | `>= 6` alphabetic characters with `> 70%` uppercase |
| `spam_punctuation` | `-10` | Subject contains repeated `!!` or `$$` |
| `cold_email_too_long` | `-15` | Cold draft exceeds `150` words (`-6` if `121–150`; `-5` if `< 30`) |
| `spam_trigger_words` | `-8` each (max `-24`) | High-spam phrases (`guaranteed`, `act now`, `100% free`, `risk-free`, `click here`, etc.) |
| `generic_ai_phrasing` | `-6` each (max `-18`) | Generic clichés (`I hope this email finds you well`, `just circling back`, `game-changer`, etc.) |
| `too_many_links` | `-12` | Cold email includes `> 1` URL |
| `missing_cta_question` | `-8` | Cold email lacks a single low-friction closing `?` question |
| `missing_opt_out` | `-8` | Cold email lacks plain-language opt-out phrasing |
| `binding_commitment` | `-10` | Language such as `we guarantee`, `legally binding`, `confirmed discount of`, or liability acceptance |
