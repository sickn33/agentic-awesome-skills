# The data map: `joinguard.yaml`

Keep the draft private. Before committing or sharing, sanitize connection details, secrets, schema, definitions and sampled values, then obtain explicit authorization for the sanitized map and its audience.

```yaml
version: 1
database: postgresql://analyst@db.example.org/shop   # use a protected driver credential store
dialect: postgres            # sqlite | duckdb | postgres (set by jg map)

tables:
  orders:
    description: One row per checkout.
    primary_key: [id]
    always_filter: orders.deleted_at IS NULL    # optional: every query on this table needs it
    columns:
      id: {type: INTEGER}
      status: {type: TEXT, values: [cancelled, paid, pending, refunded], description: only paid counts as a sale}
      total_cents: {type: INTEGER}

relationships:
  - many: order_items.order_id   # the side with many rows per key
    one: orders.id
    source: foreign_key          # foreign_key | inferred | human
  - many: users.id
    one: profiles.user_id
    kind: one_to_one             # optional, default many_to_one

glossary:
  revenue:
    definition: Sales from paid orders by real customers, before refunds, in dollars.
    measure: orders.total_cents          # the column this metric adds up
    sql: SUM(orders.total_cents) / 100.0 # how to compute it
    requires:                            # filters it always needs
      - orders.status = 'paid'
      - customers.is_test = 0
    synonyms: [sales, gross revenue]
    notes: Refunds live in refunds; see net revenue.
```

## Fields

**tables.<name>.description**: what one row is. The single most useful line for an agent.

**tables.<name>.always_filter**: a condition (or list of conditions) every query touching the table must include, such as soft deletes. `jg check` warns when it is missing.

**columns.<name>.values**: optional label values used by `jg check`. Default to `--no-values`. Sampling can capture sensitive data despite column-name heuristics and requires explicit approval for collection and storage.

**relationships**: how tables join. `many` is the column on the side with many rows per key. This is what lets `jg check` spot double counting: adding up a table's numbers after joining a table on its many side counts each value more than once. Joins marked `inferred` were guessed from column names like `user_id`; confirm them.

**glossary**: business words. If a query aggregates a term's `measure` column, or you pass `--metric <term>`, `jg check` requires every `requires` filter. The filter must appear in the query as written (column names may use any alias; string values are case-sensitive). A different condition on the same column is reported as `different-filter`.

## Matching rules

- Table and column names are matched case-insensitively.
- A required filter `customers.is_test = 0` is satisfied by `c.is_test = 0` where `c` is an alias of `customers`, and by `0 = c.is_test`.
- The checker may skip `COUNT(DISTINCT ...)`, `MIN`, `MAX` and joins to CTEs or subqueries. CTEs and subqueries can still produce fan-out. Verify one row per intended join key before aggregating.
