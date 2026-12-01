# Verify SQLAlchemy 2.x Async Loading and Alembic Batch Migrations

This self-contained `pytest` file exercises two common SQLAlchemy + Alembic failure modes on temporary local SQLite databases:

1. Accessing an unloaded relationship on `AsyncSession` raises `MissingGreenlet` (wrapped in `StatementError` on SQLAlchemy 2.1+), while `selectinload(...)` loads the relationship eagerly without implicit I/O.
2. Alembic `upgrade("head")` and `downgrade("0001")` with `render_as_batch=True` and deterministic constraint names add and cleanly roll back a column and unique constraint on SQLite.

## Run the test

Save this file as `test_sqlalchemy_alembic.py` in a scratch directory and run `pytest -v test_sqlalchemy_alembic.py`. Requires Python 3.11+, `sqlalchemy[asyncio]` (2.0/2.1+ with `greenlet`), `aiosqlite`, `alembic`, and `pytest`.

```python
import asyncio
from pathlib import Path
import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import ForeignKey, MetaData, String, create_engine, inspect, select
from sqlalchemy.exc import MissingGreenlet, StatementError
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, selectinload

NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class Customer(Base):
    __tablename__ = "customers"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(120), unique=True)
    orders: Mapped[list["Order"]] = relationship(back_populates="customer")


class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id"))
    total_cents: Mapped[int]
    customer: Mapped[Customer] = relationship(back_populates="orders")


def test_async_lazy_load_fails_and_selectinload_succeeds(tmp_path: Path):
    async def scenario():
        db_url = f"sqlite+aiosqlite:///{(tmp_path / 'async.db').as_posix()}"
        engine = create_async_engine(db_url)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        session_factory = async_sessionmaker(engine, expire_on_commit=False)
        async with session_factory() as session:
            c = Customer(email="ada@example.com", orders=[Order(total_cents=2500)])
            session.add(c)
            await session.commit()

        # Without eager loading, accessing relationship in AsyncSession fails with MissingGreenlet
        # (wrapped in StatementError on SQLAlchemy 2.1+)
        async with session_factory() as session:
            loaded = await session.scalar(
                select(Customer).where(Customer.email == "ada@example.com")
            )
            with pytest.raises((MissingGreenlet, StatementError)) as exc_info:
                _ = loaded.orders
            err = exc_info.value
            assert isinstance(err, MissingGreenlet) or isinstance(err.orig, MissingGreenlet)

        # With selectinload, relationship is eagerly fetched safely
        async with session_factory() as session:
            loaded = await session.scalar(
                select(Customer)
                .options(selectinload(Customer.orders))
                .where(Customer.email == "ada@example.com")
            )
            assert [o.total_cents for o in loaded.orders] == [2500]

        await engine.dispose()

    asyncio.run(scenario())


def test_alembic_batch_upgrade_and_downgrade_with_naming_convention(tmp_path: Path):
    script_dir = tmp_path / "migrations"
    versions_dir = script_dir / "versions"
    versions_dir.mkdir(parents=True)

    (script_dir / "env.py").write_text(
        """
from alembic import context
from sqlalchemy import engine_from_config, pool

config = context.config
connectable = engine_from_config(
    config.get_section(config.config_ini_section, {}),
    prefix="sqlalchemy.",
    poolclass=pool.NullPool,
)
with connectable.connect() as connection:
    context.configure(connection=connection, target_metadata=None, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()
""",
        encoding="utf-8",
    )

    (versions_dir / "0001_customers.py").write_text(
        """
from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None

def upgrade():
    op.create_table(
        "customers",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(120), nullable=False),
        sa.UniqueConstraint("email", name="uq_customers_email"),
    )

def downgrade():
    op.drop_table("customers")
""",
        encoding="utf-8",
    )

    (versions_dir / "0002_add_handle.py").write_text(
        """
from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"

def upgrade():
    with op.batch_alter_table("customers") as batch_op:
        batch_op.add_column(sa.Column("handle", sa.String(64), nullable=True))
        batch_op.create_unique_constraint("uq_customers_handle", ["handle"])

def downgrade():
    with op.batch_alter_table("customers") as batch_op:
        batch_op.drop_constraint("uq_customers_handle", type_="unique")
        batch_op.drop_column("handle")
""",
        encoding="utf-8",
    )

    db_file = tmp_path / "alembic.db"
    cfg = Config()
    cfg.set_main_option("script_location", str(script_dir))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_file.as_posix()}")

    command.upgrade(cfg, "head")
    engine = create_engine(f"sqlite:///{db_file.as_posix()}")
    insp = inspect(engine)
    uq_names = {u["name"] for u in insp.get_unique_constraints("customers")}
    assert {"uq_customers_email", "uq_customers_handle"} <= uq_names
    engine.dispose()

    command.downgrade(cfg, "0001")
    engine = create_engine(f"sqlite:///{db_file.as_posix()}")
    cols = {c["name"] for c in inspect(engine).get_columns("customers")}
    assert "handle" not in cols
    engine.dispose()
```

Expect both tests to pass. When targeting PostgreSQL or MySQL in production, also test migrations against that engine's lock and index-creation behavior in staging.
