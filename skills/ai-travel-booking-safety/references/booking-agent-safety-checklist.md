# AI travel booking safety checklist

Security and reliability controls required for autonomous or semi-autonomous AI travel booking agents.

## 1. Severity classification

| Severity   | Criteria                                                                                                                                                                                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `critical` | Agent can charge a card or issue a non-refundable booking without server-enforced HITL approval; raw PAN/CVV or passport numbers pass through LLM context/logs; silent booking on upward price drift; indirect prompt injection can invoke mutating tools. |
| `high`     | Missing deterministic idempotency key or blind retry on `create_booking` timeout (double-booking risk); HITL approval not cryptographically bound to payload/total; untrusted provider terms/scraping violations on live booking rails.                    |
| `medium`   | Missing confirmation TTL; incomplete checkout summary (e.g. omits non-refundable clause or local taxes due at property); coarse logging without correlation IDs.                                                                                           |

## 2. Five mandatory control layers

### Control 1 — Pre-commit price-drift & availability revalidation

- Never pass an LLM-quoted price directly into payment capture.
- Immediately before booking commit, the backend executes a live `reprice` / `availability_check`.
- Deterministic check: `live.currency === approved.currency && Decimal(live.total) <= Decimal(approved.total) && live.cancellation_policy_hash === approved.cancellation_policy_hash`.
- On any upward drift or stricter penalty term: abort commit, invalidate the prior approval token, and return a structured `PRICE_OR_TERMS_CHANGED` error requiring fresh human confirmation.

### Control 2 — Deterministic idempotency & timeout reconciliation

- Generate `booking_intent_id` once per user checkout attempt; derive `idempotency_key = sha256(user_id + booking_intent_id + action)` in the orchestrator (never generated randomly by the LLM on each retry!).
- Persist intent state (`draft` → `awaiting_hitl` → `committing` → `reconciling` → `confirmed | failed`) before calling the supplier.
- On network timeout or `5xx`: transition to `reconciling` and query the supplier (`GET /orders?external_ref=...`) before allowing any retry.

### Control 3 — Server-enforced HITL confirmation gate

- **Never rely on prompt-only confirmation.** The mutating tool `commit_booking` must reject calls unless supplied a valid, single-use, short-TTL `approval_token` minted by the application's UI/out-of-band confirmation endpoint after the human clicked "Confirm & Pay".
- Bind the token to `payload_hash = sha256(canonical_json({ offer_id, total_amount, currency, traveller_profile_ids, dates, cancellation_summary }))`.
- If the LLM alters dates, guests, room type or offer ID after user approval, `payload_hash` mismatches and the backend hard-rejects the commit.

### Control 4 — Passport, payment card & PII vault redaction

- **Never** ask the user to type credit card PAN/CVV or passport numbers into chat, and **never** return raw passport/PAN fields from read tools into the LLM context window.
- Store sensitive traveller documents and payment instruments in a PCI/PII vault; expose only non-sensitive opaque IDs (`traveller_id: "trv_9a1"`, `payment_token: "pm_tok_44c"`, `card_display: "Visa •••• 4242"`) to the LLM.
- Scrub PII/PAN patterns in middleware before emitting traces, metrics or LLM-eval logs.

### Control 5 — Indirect prompt-injection defense & provider AI-terms compliance

- Wrap untrusted supplier text (hotel descriptions, room policies, review snippets, fare notes) as inert data fields, sanitize/truncate free text passed to the model, and enforce least-privilege tool scoping (read-only phase cannot even see mutating tool schemas until user enters checkout).
- **Provider AI-terms compliance**:
  - Verify official API/MCP terms allow AI agent orchestration, caching/display, and automated booking.
  - Never bypass anti-bot protections, CAPTCHAs or "no automated booking / scraping" clauses via headless browsers.
  - Preserve mandatory supplier price disclosures, tax breakdowns, cancellation terms and brand attribution required by the supplier's distribution agreement.
