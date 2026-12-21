# ER / Crow's Foot notation (`scripts/notations/er.py`, `scripts/ddl_to_drawio.py`)

Use `ERDiagram` for relational database schemas with PK/FK/UQ column badges and
native draw.io Crow's Foot cardinality markers (`ERmandOne`, `ERzeroToOne`,
`ERoneToMany`, `ERzeroToMany`, `ERmany`, `ERone`), or generate a schema
directly from SQL DDL using `scripts/ddl_to_drawio.py`.

## Import

```python
from drawio_kit import ERColumn, ERDiagram, ERTable, DiagramBook, run_build_cli
# Or directly: from notations.er import ERColumn, ERDiagram, ERTable
```

## Cardinality shorthands

| Shorthand | Native draw.io arrow | Meaning |
| --- | --- | --- |
| `"1"` or `"one"` | `ERmandOne` | Mandatory one |
| `"ERone"` | `ERone` | One (plain bar) |
| `"0..1"` or `"zero_or_one"` | `ERzeroToOne` | Zero or one |
| `"1..*"` or `"one_or_many"` | `ERoneToMany` | One or many |
| `"0..*"` or `"zero_or_many"` | `ERzeroToMany` | Zero or many |
| `"*"` or `"many"` | `ERmany` | Many |

## Generating from SQL / PostgreSQL DDL

`scripts/ddl_to_drawio.py` parses `CREATE TABLE`, inline `PRIMARY KEY`,
`NOT NULL`, `UNIQUE`, inline `REFERENCES`, table-level `PRIMARY KEY (...)` /
`FOREIGN KEY (...) REFERENCES ...`, and `ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY`
using Python standard library modules only:

```bash
python3 "<SKILL_DIR>/scripts/ddl_to_drawio.py" schema.sql \
  -o schema.drawio --preset editorial-dark --title "Commerce schema" --cols 3 --id-seed commerce-er
```

## Validation

Run with `--notation er` to verify that every non-legend relationship edge uses
Crow's Foot cardinality arrows (`ER_MISSING_CARDINALITY`) alongside standard
geometry, overlap, and routing checks:

```bash
python3 "<SKILL_DIR>/scripts/validate_drawio.py" --strict-warnings --notation er path/to/schema.drawio
```

## Python builder example

```python
from pathlib import Path
from drawio_kit import ERColumn, ERDiagram, ERTable, run_build_cli


def build(presets_file: Path | None):
    tables = [
        ERTable(
            "customers",
            [
                ERColumn("id", "uuid", pk=True, nullable=False),
                ERColumn("email", "text", nullable=False, unique=True),
                ERColumn("created_at", "timestamptz", nullable=False),
            ],
            role="purple",
        ),
        ERTable(
            "orders",
            [
                ERColumn("id", "uuid", pk=True, nullable=False),
                ERColumn("customer_id", "uuid", fk="customers.id", nullable=False),
                ERColumn("total_cents", "bigint", nullable=False),
                ERColumn("status", "text", nullable=False),
            ],
            role="blue",
        ),
    ]
    relations = [("orders", "customers", "0..*", "1", "customer_id")]
    return ERDiagram.build_from_tables(
        "Commerce schema",
        tables,
        relations,
        preset="editorial-dark",
        cols=2,
        id_seed="commerce-er",
        presets_override=presets_file,
    )


if __name__ == "__main__":
    raise SystemExit(run_build_cli(Path(__file__).with_suffix(".drawio"), build, notation="er"))
```
