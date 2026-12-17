# The data map: `joinguard.yaml`

`jg map` drafts it from your database. You and your agent keep it true. Commit it next to your code so every teammate's agent uses the same definitions.

```yaml
version: 1
database: postgresql://analyst:${PGPASSWORD}@db.internal/shop   # ${VAR} is read from the environment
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

**columns.<name>.values**: the known values of a label column. `jg map` samples them for short text columns with few distinct values, and never for columns whose names suggest personal data (name, email, phone, address and similar). `jg check` warns when a query compares the column to a value not on the list. Use `--no-values` to skip sampling.

**relationships**: how tables join. `many` is the column on the side with many rows per key. This is what lets `jg check` spot double counting: adding up a table's numbers after joining a table on its many side counts each value more than once. Joins marked `inferred` were guessed from column names like `user_id`; confirm them.

**glossary**: business words. If a query aggregates a term's `measure` column, or you pass `--metric <term>`, `jg check` requires every `requires` filter. The filter must appear in the query as written (column names may use any alias; string values are case-sensitive). A different condition on the same column is reported as `different-filter`.

## Matching rules

- Table and column names are matched case-insensitively.
- A required filter `customers.is_test = 0` is satisfied by `c.is_test = 0` where `c` is an alias of `customers`, and by `0 = c.is_test`.
- `COUNT(DISTINCT ...)`, `MIN` and `MAX` are never flagged as fan-out. Neither are joins to subqueries or CTEs, which joinguard treats as already aggregated.
