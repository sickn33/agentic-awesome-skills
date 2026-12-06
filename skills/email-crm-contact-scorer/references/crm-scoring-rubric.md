# Deterministic Inbox-to-CRM Scoring Rubric

Reference rules implemented by `scripts/crm_scorer.py` for offline contact filtering, deduplication, tier classification, corporate enrichment batching, and controlled CSV export.

## 1. Input Filtering & Normalization

Raw records (`email`, optional `name`, optional `count` defaulting to `1`) are accepted as a JSON list or wrapper object (`contacts`, `addresses`, `items`, or `records`):

- **Email syntax validation:** Lowercases `email` and validates against `^[A-Za-z0-9._%+\-]+@([A-Za-z0-9.\-]+\.[A-Za-z]{2,})$`. Non-matching rows increment `excluded_invalid`.
- **Internal teammate exclusion (`--my-domain`):** When `--my-domain` is supplied (leading `@` stripped, case-insensitive), exact domain matches are dropped and counted under `excluded_internal`.
- **Automated sender exclusion (`is_automated`):** Drops bots before scoring (`excluded_automated`):
  - Exact local-part matches: `noreply`, `no-reply`, `donotreply`, `do-not-reply`, `mailer-daemon`, `postmaster`, `notifications`, `notification`, `notify`, `alerts`, `alert`, `updates`, `update`, `newsletter`, `news`, `digest`, `marketing`, `promo`, `promotions`, `bounce`, `bounces`, `automated`, `auto`, `robot`, `bot`, `calendar-notification`, `daemon`, `receipts`, `billing`, `invoices`, `support-noreply`, `hello-noreply`.
  - Substring matches anywhere in the lowercase address: `noreply`, `no-reply`, `donotreply`, `mailer-daemon`, `unsubscribe`, `bounce`, `notifications@`, `calendar-notification`, `amazonses`.
  - Tagged `+` subaddresses whose local part includes `unsubscribe`, `bounce`, or `reply`.
- **Duplicate merge & name normalization:** Duplicate lowercase emails sum `touch_count`, keep the first non-empty sanitized `name` (quotes/`<`/`>` stripped; inferred cleanly from local part segments if absent).

## 2. Account Classification

- **`personal_webmail` (`enrich_company_eligible: false`):** Free webmail domains (`gmail.com`, `googlemail.com`, `yahoo.com`, `ymail.com`, `outlook.com`, `hotmail.com`, `live.com`, `msn.com`, `icloud.com`, `me.com`, `mac.com`, `aol.com`, `proton.me`, `protonmail.com`, `fastmail.com`, `zoho.com`). Kept cleanly in ranked CRM output without wasting company lookup credits.
- **`corporate` (`enrich_company_eligible: true`):** All valid non-webmail corporate domains.

## 3. Relationship Tiers & Priority Scoring (0–100)

| Touch Count (`touch_count`) | Relationship Tier | Base Score | Corporate Bonus | Domain Density Bonus | Max Score |
|---|---|---:|---:|---:|---:|
| `>= 10` | `Tier 1 - Core` | `95` | `+5` | `min(5, domain_touches // 5)` | `100` |
| `4–9` | `Tier 2 - Active` | `80` | `+5` | `min(5, domain_touches // 5)` | `90` |
| `2–3` | `Tier 3 - Warm` | `60` | `+5` | `min(5, domain_touches // 5)` | `70` |
| `1` | `Tier 4 - Single Touch` | `35` | `+5` | `min(5, domain_touches // 5)` | `45` |

Contacts sort deterministically by `(-priority_score, -touch_count, email)`. `recommended_company_enrichment_batch` lists unique corporate domains in ranked order up to `--max-enrich` (default `25`).

## 4. CSV export and spreadsheet import

Use an RFC 4180 CSV writer for the UTF-8 fields email, name, domain, account_type, touch_count, relationship_tier, priority_score, and enrich_company_eligible. Preserve cell boundaries with the writer's quoting and escaping.

The pinned upstream writer prefixes cells starting with equals, plus, minus, at sign, tab, or carriage return with an apostrophe. This is a partial mitigation. Spreadsheet import can also interpret a leading line feed or full-width equivalents of formula characters, and some applications drop escape characters on save and reopen. Use a text-only import for contact text fields and verify the import with synthetic records. If the destination cannot guarantee text handling, provide JSON instead. [OWASP CSV Injection](https://owasp.org/www-community/attacks/CSV_Injection)
