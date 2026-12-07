# AAS Core topic search relevance evaluation

This evaluation measures candidate discovery on broad requests. The same source judgments apply to standalone technology names, ordinary requests and indirect descriptions of the topic. The agent still decides which retrieved skills to present or use.

## Source inventory

The reference is official `origin/main` at `d6eb471a23e40cb1ce3a2e32101e006f21783e0f`. The catalog has 3,346 indexed IDs and digest `sha256-087190d8a1677e36b319dedfa711932b5a12360fb9f2b7a66a1554173bd34cbe`.

1. Run `node tools/scripts/search-relevance/screen.cjs` on that base. It scans the paths and text of 3,355 tracked canonical `SKILL.md` files, including nested skills. At this revision it screens in 252 PostgreSQL, 131 Terraform, 88 Playwright and 64 game-design source candidates. These counts include overlapping topics and ordinary word collisions. The script reads source files without importing the catalog, search index, tokenizer or result lists.
2. Read the screened canonical files and follow locally linked worked guidance where it resolves a scope question. For game design, also review the full game-development family and nearby engine skills. Use the supported capability and actual guidance as evidence. [Judgments](judgments.tsv) gives each accepted ID, an evidence path with a text anchor, and the reason it qualifies. It also documents exclusions that are easy to confuse with positives.
3. Include a technology-specific workflow, compatibility entrypoint dedicated to the topic, or explicitly supported multi-technology operation. A worked configuration, integration, or diagnostic can qualify in a generalist or tool-specific skill. A bare referral, illustrative technology name, runtime prerequisite, vendor name, or workflow declared outside scope is insufficient. For example, `neon-functions` teaches Postgres pooling, while `neon-ai-gateway` uses Neon as the gateway host. `using-neon` is a dedicated legacy Postgres entrypoint, unlike the general `database` router. Terraform has concrete cloud configurations, while Vault's HCL alone does not establish Terraform coverage. Playwright has worked test fixtures across several domains, while a recorder's internal Playwright dependency does not establish Playwright guidance.
4. For game design, include guidance on rules, controls, movement, playable levels, difficulty, progression, scoring and playtesting. Include useful platform-specific design where it teaches a player-facing decision or a worked mechanic. `game-design` covers the core loop, balancing and progression. `2d-games` covers tilemaps and movement, `unity-ai-game-creator` covers difficulty curves and scene interaction, and `godot-gdscript-patterns` provides a worked player state machine. Rendering level-of-detail, volume balance, deployment, engine migration, multiplayer network architecture and system-design interviews are examples of adjacent or misleading matches.

First-pass positives were selected from source. Returned IDs for the short controls were subsequently checked against source to adjudicate apparent false positives using the same criteria. Large natural-language result sets still contain unjudged IDs. Positive coverage is bounded by the screening vocabulary, the game-family pass and selectively followed references. A skill whose relevant content uses different terms or is buried in a bundle can escape review. This is a fixed, single-reviewer inventory, not a proof of universal completeness or reviewer agreement.

## Run

Install the repository's normal root dependencies with `npm ci --ignore-scripts`. Run from the repository root.

```sh
node tools/scripts/search-relevance/evaluate.cjs
node tools/scripts/search-relevance/evaluate.cjs \
  --candidate-root /path/to/candidate-checkout \
  --require-complete-recall
node tools/scripts/search-relevance/evaluate.cjs \
  --endpoint https://aas-core.aas-core-remote.workers.dev/mcp \
  --expected-digest sha256-087190d8a1677e36b319dedfa711932b5a12360fb9f2b7a66a1554173bd34cbe
```

The local target calls the normal MCP `tools/call` dispatcher with its bundled catalog. The hosted target calls the public HTTPS MCP endpoint. Use repeatable `--case` arguments to select rows and `--limit` to exercise different page sizes. The evaluator follows `nextCursor` to termination and checks a stable catalog digest and total, matching cursor and page counts, and unique IDs. It reports rejected inputs, exact misses, adjudicated false positives and unjudged results. `--require-complete-recall` makes a missing fixture ID fail the run. The report's `fixturePrecision` is the included fraction of all candidates. Treat it as a lower bound with respect to the fixed inclusions, since unjudged results have unknown relevance.

An implementation that changes the agent-facing search strategy can replay its own recorded queries with `--plan`. Supply JSON keyed by case ID, each containing an ordered array of entries with `input` and an optional `tool`, defaulting to `search_skills`. The evaluator supplies cursors and unions only the returned IDs within each case. The tool must expose the same paginated response contract. Keep the candidate's catalog digest identical for an apples-to-apples retrieval comparison. A changing corpus needs a fresh inventory.

For an agent evaluation, give the agent only the natural request and the normal public search interface. Keep the judgment file and prior result lists out of its context. Ask it to infer the topic and subtopics, search translated terms and alternative concepts when warranted, inspect the candidate guidance and keep useful subtopics that the original wording may not name. Record all tool calls, query reformulations and IDs the agent actually presents. Score candidate recall from the paginated results and answer recall and precision from the presented IDs. Include held-out topics and paraphrases to test transfer. The fixed plan below is an exploratory manual decomposition created during the audit, with no evidence of an independent or blinded agent run.

```sh
node tools/scripts/search-relevance/evaluate.cjs \
  --plan tools/scripts/search-relevance/example-concept-plan.json \
  --case postgres --case game-design-it --case game-design-indirect
```

## Baseline

The [December 7 snapshot](baseline.json) records the exact missing and adjudicated false-positive IDs. The hosted and local MCP returned the same IDs in the same order in every case. The local rerun at page size 7 also returned the same IDs.

| Search | Found / expected | Returned | Pages | Confirmed false positives | Unjudged |
| --- | ---: | ---: | ---: | ---: | ---: |
| `postgres` | 16 / 77 | 17 | 1 | 1 | 0 |
| `PostgreSQL` | 14 / 77 | 14 | 1 | 0 | 0 |
| `Terraform` | 12 / 49 | 14 | 1 | 2 | 0 |
| `Playwright` | 20 / 30 | 26 | 1 | 6 | 0 |
| `game design` | 9 / 9 | 339 | 7 | 7 | 323 |
| `game design`, all terms | 2 / 9 | 3 | 1 | 1 | 0 |
| `dammi le skill sul game design` | 9 / 9 | 504 | 11 | 7 | 488 |
| `come progetto livelli e progressione per un gioco` | 0 / 9 | 91 | 2 | 0 | 91 |

Exact-name searches miss much of the reviewed body-level guidance, including `database-optimizer`, `azure-keyvault` and `browser-automation`. Literal game-design words reach every expected skill with substantial review overhead. Requiring both words misses relevant mechanics and level-design material. The indirect request has zero expected results.

The exploratory local concept plan raises `postgres` from 16 to 40 of 77 judged IDs and the indirect game-design case from 0 to 2 of 9. It finds all nine for the literal Italian request in 24 distinct candidates across seven queries. This measures a recorded set of searches with the baseline runtime. It does not measure final agent selections or establish complete recall.
