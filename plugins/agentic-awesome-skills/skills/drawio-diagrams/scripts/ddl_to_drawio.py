#!/usr/bin/env python3
"""Standard-library PostgreSQL/SQL DDL to editable draw.io ER diagram converter."""

from __future__ import annotations

import argparse
import re
import sys
from dataclasses import replace
from pathlib import Path

_HERE = str(Path(__file__).resolve().parent)
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

import validate_drawio
from notations.er import ERColumn, ERDiagram, ERTable

__all__ = ["main", "parse_ddl"]

# A quoted-identifier token: "double", `backtick`, or [bracket].
_QT = r'"[^"]+"|`[^`]+`|\[[^\]]+\]'
# Single identifier token (quoted or bare, without dots/delimiters).
_ID = rf"(?:{_QT}|[^\s(;,.)]+)"
# Potentially schema-qualified identifier (e.g. public.orders, "public"."order items").
_QNAME = rf"{_ID}(?:\.{_ID})*"
_IDENT_PART_RE = re.compile(r'"[^"]+"|`[^`]+`|\[[^\]]+\]|[^.]+')

_CREATE_RE = re.compile(
    r"^CREATE\s+(?:(?:GLOBAL|LOCAL|TEMP|TEMPORARY|UNLOGGED)\s+)*TABLE\s+"
    r"(?:IF\s+NOT\s+EXISTS\s+)?"
    rf"(?P<name>{_QNAME})",
    re.I,
)
_ALTER_HEAD_RE = re.compile(
    r"^ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:ONLY\s+)?"
    rf"(?P<src>{_QNAME})\s+"
    r"(?P<actions>[\s\S]+)$",
    re.I,
)
_ACTION_FK_RE = re.compile(
    rf"^ADD\s+(?:CONSTRAINT\s+{_ID}\s+)?"
    r"FOREIGN\s+KEY\s*\((?P<cols>[^)]*)\)\s*"
    rf"REFERENCES\s+(?P<tgt>{_QNAME})"
    rf"(?:\s*\(\s*(?P<tcol>{_ID})\s*\))?",
    re.I,
)
_ACTION_PK_RE = re.compile(
    rf"^ADD\s+(?:CONSTRAINT\s+{_ID}\s+)?"
    r"PRIMARY\s+KEY\s*\((?P<cols>[^)]*)\)",
    re.I,
)
_ACTION_UQ_RE = re.compile(
    rf"^ADD\s+(?:CONSTRAINT\s+{_ID}\s+)?"
    rf"UNIQUE\s*(?:(?:INDEX|KEY)\s*(?:(?!(?:USING|NULLS)\b){_ID}\s*)?)?"
    r"(?:USING\s+\w+\s*)?(?:NULLS\s+(?:NOT\s+)?DISTINCT\s+)?\((?P<cols>[^)]*)\)",
    re.I,
)
_REF_RE = re.compile(
    rf"REFERENCES\s+(?P<tgt>{_QNAME})"
    rf"(?:\s*\(\s*(?P<col>{_ID})\s*\))?",
    re.I,
)
_MULTI_WORD_TYPE_RE = re.compile(
    r"^(?P<type>(?:DOUBLE\s+PRECISION|"
    r"CHARACTER\s+VARYING(?:\s*\([^)]*\))?|"
    r"TIMESTAMP(?:\s*\([^)]*\))?\s+(?:WITH|WITHOUT)\s+TIME\s+ZONE|"
    r"TIME(?:\s*\([^)]*\))?\s+(?:WITH|WITHOUT)\s+TIME\s+ZONE)"
    r"(?:\s*\[\s*\])*)",
    re.I,
)
_TYPE_ATOM = rf"(?:{_QT}|[A-Za-z_][\w$]*)"
_TYPE_RE = re.compile(rf"^(?P<type>{_TYPE_ATOM}(?:\.{_TYPE_ATOM})?(?:\s*\([^)]*\))?(?:\s*\[\s*\])*)")
_NAME_RE = re.compile(rf"^(?P<name>{_ID})")
_CONSTRAINT_RE = re.compile(rf"^CONSTRAINT\s+{_ID}\s+", re.I)
_PRIMARY_CONSTRAINT_RE = re.compile(r"^PRIMARY\s+KEY\s*\(", re.I)
_UNIQUE_CONSTRAINT_RE = re.compile(
    rf"^UNIQUE\s*(?:(?:INDEX|KEY)\s*(?:(?!(?:USING|NULLS)\b){_ID}\s*)?)?"
    r"(?:USING\s+\w+\s*)?(?:NULLS\s+(?:NOT\s+)?DISTINCT\s+)?\(",
    re.I,
)
_FOREIGN_CONSTRAINT_RE = re.compile(r"^FOREIGN\s+KEY\b", re.I)
_FK_COLS_RE = re.compile(r"^FOREIGN\s+KEY\s*\(([^)]*)\)", re.I)
_INDEX_HEAD_RE = re.compile(r"^(?:INDEX|KEY)\s+", re.I)
_USING_METHOD_RE = re.compile(r"^USING\s+\w+\s*", re.I)
_CTAS_RE = re.compile(r"\bAS\s+(?:SELECT|WITH)\b", re.I)
_CTAS_TAIL_RE = re.compile(r"^AS\s+(?:SELECT|WITH)\b", re.I)

_SQL_TYPE_WORDS = frozenset(
    {
        "bigint",
        "bigserial",
        "bit",
        "bool",
        "boolean",
        "bytea",
        "char",
        "character",
        "date",
        "decimal",
        "double",
        "float",
        "int",
        "int2",
        "int4",
        "int8",
        "integer",
        "json",
        "jsonb",
        "money",
        "numeric",
        "real",
        "serial",
        "serial2",
        "serial4",
        "serial8",
        "smallint",
        "smallserial",
        "text",
        "time",
        "timestamp",
        "timestamptz",
        "uuid",
        "varbinary",
        "varchar",
        "xml",
    }
)

_TABLE_CONSTRAINT_SKIP_RE = re.compile(
    r"^(?:"
    r"CHECK\s*\("
    r"|EXCLUDE\s+(?:USING\b|\()"
    r"|LIKE\s+(?!(?:" + "|".join(sorted(_SQL_TYPE_WORDS)) + r")\b)\S"
    r"|INHERITS\s*\("
    r"|(?:FULLTEXT|SPATIAL)\s+(?:KEY|INDEX)\b"
    r")",
    re.I,
)

_IDENT_CHARS = frozenset("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_$")
_DOLLAR_TAG_RE = re.compile(r"\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$")


def _unquote(part: str) -> str:
    if len(part) >= 2 and part[0] == part[-1] and part[0] in '"`':
        return part[1:-1]
    if len(part) >= 2 and part[0] == "[" and part[-1] == "]":
        return part[1:-1]
    return part


def _ident_parts(raw: str) -> list[str]:
    return [_unquote(p) for p in _IDENT_PART_RE.findall(raw.strip())]


def _ident(raw: str) -> str:
    parts = _ident_parts(raw)
    return ".".join(parts) if parts else _unquote(raw.strip())


def _col_ident(raw: str) -> str:
    """Extract a column identifier from a key/index list item, stripping MySQL prefix lengths like name(191)."""
    s = raw.strip()
    m = _NAME_RE.match(s)
    return _ident(m.group("name")) if m else _ident(s)


def _is_mysql_index_defn(defn: str) -> bool:
    """True when a KEY/INDEX item inside CREATE TABLE is a MySQL index rather than a column named key/index."""
    m = _INDEX_HEAD_RE.match(defn)
    if not m:
        return False
    rest = defn[m.end() :].lstrip()
    if not rest:
        return False
    mu0 = _USING_METHOD_RE.match(rest)
    if mu0:
        rest = rest[mu0.end() :].lstrip()
    if rest.startswith("("):
        return _paren_body(rest) is not None
    mt = _NAME_RE.match(rest)
    if not mt:
        return False
    tok = _unquote(mt.group("name")).lower()
    if tok in _SQL_TYPE_WORDS:
        return False
    after = rest[mt.end() :].lstrip()
    mu = _USING_METHOD_RE.match(after)
    if mu:
        after = after[mu.end() :].lstrip()
    if not after.startswith("("):
        return False
    body = _paren_body(after)
    if body is None:
        return False
    # Parameterized SQL types like `key bpchar(3)` or `key interval(6)` put numeric length args in (...).
    return not re.match(r"^\s*\d", body)


def _dollar_quote_end(text: str, start: int) -> int | None:
    """If a dollar-quote delimiter ($$ or $tag$) starts at text[start], return index just past its close."""
    m = _DOLLAR_TAG_RE.match(text, start)
    if not m:
        return None
    delim = m.group(0)
    close = text.find(delim, m.end())
    if close < 0:
        return None
    return close + len(delim)


def _is_e_string(text: str, i: int) -> bool:
    """True when text[i:] starts an E'...' / e'...' escape string literal."""
    return (
        text[i] in ("E", "e")
        and i + 1 < len(text)
        and text[i + 1] == "'"
        and (i == 0 or text[i - 1] not in _IDENT_CHARS)
    )


def _sq_end(text: str, start: int, *, escape_backslash: bool) -> int:
    """End index (exclusive) of a '...' literal whose body begins at start."""
    i, n = start, len(text)
    while i < n:
        c = text[i]
        if escape_backslash and c == "\\":
            i += 2
            continue
        if c == "'":
            if i + 1 < n and text[i + 1] == "'":
                i += 2
                continue
            return i + 1
        i += 1
    return n


def _dq_end(text: str, start: int, delim: str) -> int:
    """End index (exclusive) of a quoted-identifier run whose body begins at start."""
    i, n = start, len(text)
    while i < n:
        c = text[i]
        if c == delim:
            if i + 1 < n and text[i + 1] == delim:
                i += 2
                continue
            return i + 1
        i += 1
    return n


def _copy_literal(sql: str, i: int, out: list[str], *, escape_backslash: bool, delim: str = "'") -> int:
    """Append a quoted literal/identifier body (starting at i) to out verbatim; return index after its close."""
    n = len(sql)
    while i < n:
        c = sql[i]
        out.append(c)
        if escape_backslash and c == "\\":
            if i + 1 < n:
                out.append(sql[i + 1])
                i += 2
                continue
            i += 1
            continue
        if c == delim:
            if i + 1 < n and sql[i + 1] == delim:
                out.append(delim)
                i += 2
                continue
            i += 1
            break
        i += 1
    return i


def _strip_comments(sql: str) -> str:
    out: list[str] = []
    i, n = 0, len(sql)
    line_start = True
    while i < n:
        ch = sql[i]
        if ch == "$" and (i == 0 or sql[i - 1] not in _IDENT_CHARS):
            end = _dollar_quote_end(sql, i)
            if end is not None:
                chunk = sql[i:end]
                out.append(chunk)
                line_start = "\n" in chunk and chunk.rsplit("\n", 1)[1].strip() == ""
                i = end
                continue
            out.append(ch)
            line_start = False
            i += 1
            continue
        if _is_e_string(sql, i):
            out.append("E'")
            i = _copy_literal(sql, i + 2, out, escape_backslash=True)
            line_start = False
            continue
        if ch == "'":
            out.append("'")
            i = _copy_literal(sql, i + 1, out, escape_backslash=False)
            line_start = False
            continue
        if ch in ('"', "`"):
            out.append(ch)
            i = _copy_literal(sql, i + 1, out, escape_backslash=False, delim=ch)
            line_start = False
            continue
        if ch == "-" and i + 1 < n and sql[i + 1] == "-":
            while i < n and sql[i] != "\n":
                i += 1
            continue
        if ch == "#" and line_start and sql[i + 1 : i + 2] not in (">", "-"):
            while i < n and sql[i] != "\n":
                i += 1
            continue
        if ch == "/" and i + 1 < n and sql[i + 1] == "*":
            depth = 0
            while i < n:
                if sql[i] == "/" and i + 1 < n and sql[i + 1] == "*":
                    depth += 1
                    i += 2
                elif sql[i] == "*" and i + 1 < n and sql[i + 1] == "/":
                    depth -= 1
                    i += 2
                    if depth == 0:
                        break
                else:
                    i += 1
            out.append(" ")
            continue
        out.append(ch)
        if ch == "\n":
            line_start = True
        elif ch not in (" ", "\t", "\r"):
            line_start = False
        i += 1
    return "".join(out)


def _scan_split(text: str, sep: str) -> list[str]:
    """Split on sep at parenthesis depth 0 while respecting quotes and dollar-quoted strings."""
    out: list[str] = []
    depth, start = 0, 0
    i, n = 0, len(text)
    while i < n:
        ch = text[i]
        if ch == "$" and (i == 0 or text[i - 1] not in _IDENT_CHARS):
            end = _dollar_quote_end(text, i)
            if end is not None:
                i = end
                continue
        elif _is_e_string(text, i):
            i = _sq_end(text, i + 2, escape_backslash=True)
            continue
        elif ch == "'":
            i = _sq_end(text, i + 1, escape_backslash=False)
            continue
        elif ch in ('"', "`"):
            i = _dq_end(text, i + 1, ch)
            continue
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        elif ch == sep and depth == 0:
            out.append(text[start:i])
            start = i + 1
        i += 1
    out.append(text[start:])
    return [p.strip() for p in out if p.strip()]


def _paren_span(text: str) -> tuple[int, int] | None:
    depth, start = 0, -1
    i, n = 0, len(text)
    while i < n:
        ch = text[i]
        if ch == "$" and (i == 0 or text[i - 1] not in _IDENT_CHARS):
            end = _dollar_quote_end(text, i)
            if end is not None:
                i = end
                continue
        elif _is_e_string(text, i):
            i = _sq_end(text, i + 2, escape_backslash=True)
            continue
        elif ch == "'":
            i = _sq_end(text, i + 1, escape_backslash=False)
            continue
        elif ch in ('"', "`"):
            i = _dq_end(text, i + 1, ch)
            continue
        if ch == "(":
            depth += 1
            if depth == 1:
                start = i
        elif ch == ")":
            depth -= 1
            if depth == 0:
                return start, i
        i += 1
    return None


def _paren_body(text: str) -> str | None:
    span = _paren_span(text)
    return text[span[0] + 1 : span[1]] if span is not None else None


def _mask_string_literals(text: str) -> str:
    """Blank out '...', E'...', $$...$$ and $tag$...$tag$ literals, preserving length and boundaries."""
    out = list(text)
    i, n = 0, len(text)
    while i < n:
        ch = text[i]
        if ch == "$" and (i == 0 or text[i - 1] not in _IDENT_CHARS):
            end = _dollar_quote_end(text, i)
            if end is not None:
                for j in range(i, end):
                    out[j] = " "
                i = end
                continue
            i += 1
            continue
        if _is_e_string(text, i):
            esc = True
            open_end = i + 2
        elif ch == "'":
            esc = False
            open_end = i + 1
        else:
            i += 1
            continue
        for k in range(i, open_end):
            out[k] = " "
        i = open_end
        while i < n:
            c = text[i]
            out[i] = " "
            if esc and c == "\\":
                if i + 1 < n:
                    out[i + 1] = " "
                    i += 2
                else:
                    i += 1
                continue
            if c == "'":
                if i + 1 < n and text[i + 1] == "'":
                    out[i + 1] = " "
                    i += 2
                    continue
                i += 1
                break
            i += 1
    return "".join(out)


def _strip_paren_clauses(text: str) -> str:
    """Remove parenthesized expressions (quote-aware) so keywords inside them cannot leak."""
    out: list[str] = []
    depth = 0
    quote = ""
    i, n = 0, len(text)
    while i < n:
        ch = text[i]
        if quote:
            if ch == quote:
                if i + 1 < n and text[i + 1] == quote:
                    i += 2
                    continue
                quote = ""
            i += 1
            continue
        if ch in ("'", '"', "`"):
            quote = ch
            i += 1
            continue
        if ch == "(":
            depth += 1
        elif ch == ")" and depth > 0:
            depth -= 1
        elif depth == 0:
            out.append(ch)
        i += 1
    return "".join(out)


def _strip_literals_and_parens(text: str) -> str:
    """Blank string literals, then strip parenthesized clauses; safe for keyword scanning."""
    return _strip_paren_clauses(_mask_string_literals(text))


def _parse_column(defn: str) -> ERColumn | None:
    m = _NAME_RE.match(defn)
    if not m:
        return None
    name = _ident(m.group("name"))
    rest = defn[m.end() :].strip()
    mt = _MULTI_WORD_TYPE_RE.match(rest) or _TYPE_RE.match(rest)
    col_type = re.sub(r"\s+", " ", _ident(mt.group("type"))) if mt else "unknown"
    if mt:
        rest = rest[mt.end() :]
    masked = _mask_string_literals(rest)
    fk: str | None = None
    mr = _REF_RE.search(masked)
    if mr:
        fk = _ident(mr.group("tgt"))
    flat_upper = _strip_literals_and_parens(rest).upper()
    is_pk = bool(re.search(r"\bPRIMARY\s+KEY\b", flat_upper))
    is_not_null = bool(re.search(r"\bNOT\s+NULL\b", flat_upper))
    is_unique = bool(re.search(r"\bUNIQUE\b", flat_upper))
    return ERColumn(
        name=name,
        col_type=col_type,
        pk=is_pk,
        fk=fk,
        nullable=(not is_not_null) and (not is_pk),
        unique=is_unique,
    )


def _match_col_name(cols: list[ERColumn], target: str) -> str | None:
    for c in cols:
        if c.name == target:
            return c.name
    ci = [c.name for c in cols if c.name.lower() == target.lower()]
    return ci[0] if len(ci) == 1 else None


def _parse_table(name_raw: str, body: str, warnings: list[str]) -> ERTable:
    parts = _ident_parts(name_raw)
    if len(parts) >= 2:
        schema, name = ".".join(parts[:-1]), parts[-1]
    else:
        schema, name = "", (parts[0] if parts else _ident(name_raw))
    cols: list[ERColumn] = []
    fks: list[tuple[str, str]] = []
    for defn in _scan_split(body, ","):
        if _TABLE_CONSTRAINT_SKIP_RE.match(defn):
            continue
        head = defn.split(None, 1)[0].upper()
        if head == "CONSTRAINT":
            m = _CONSTRAINT_RE.match(defn)
            if not m:
                warnings.append(f"unparsable constraint in {name}: {defn[:60]!r}")
                continue
            defn = defn[m.end() :].strip()
            if not defn or _TABLE_CONSTRAINT_SKIP_RE.match(defn):
                continue
            head = defn.split(None, 1)[0].upper()
        if head == "PRIMARY" and _PRIMARY_CONSTRAINT_RE.match(defn):
            mm = _paren_body(defn)
            for pname in (c for c in (_col_ident(x) for x in _scan_split(mm or "", ",")) if c):
                matched = _match_col_name(cols, pname)
                if matched is not None:
                    cols = [replace(col, pk=True, nullable=False) if col.name == matched else col for col in cols]
            continue
        if head == "UNIQUE" and _UNIQUE_CONSTRAINT_RE.match(defn):
            mm = _paren_body(defn)
            uq_cols = [c for c in (_col_ident(x) for x in _scan_split(mm or "", ",")) if c]
            if len(uq_cols) == 1:
                matched = _match_col_name(cols, uq_cols[0])
                if matched is not None:
                    cols = [replace(col, unique=True) if col.name == matched else col for col in cols]
            continue
        if head == "FOREIGN" and _FOREIGN_CONSTRAINT_RE.match(defn):
            mf = _FK_COLS_RE.match(defn)
            mr = _REF_RE.search(_mask_string_literals(defn))
            if mf and mr:
                fk_cols = [c for c in (_col_ident(x) for x in _scan_split(mf.group(1), ",")) if c]
                if len(fk_cols) == 1:
                    fks.append((fk_cols[0], _ident(mr.group("tgt"))))
                elif fk_cols:
                    warnings.append(f"table {name}: composite FOREIGN KEY ({', '.join(fk_cols)}) ignored")
                else:
                    warnings.append(f"unparsable FK constraint in {name}: {defn[:60]!r}")
            else:
                warnings.append(f"unparsable FK constraint in {name}: {defn[:60]!r}")
            continue
        if head in ("KEY", "INDEX") and _is_mysql_index_defn(defn):
            continue
        col = _parse_column(defn)
        if col is None:
            warnings.append(f"unparsable column in {name}: {defn[:60]!r}")
            continue
        cols.append(col)

    for col_name, tgt_full in fks:
        matched = _match_col_name(cols, col_name)
        if matched is not None:
            cols = [replace(c, fk=tgt_full) if c.name == matched else c for c in cols]
        else:
            warnings.append(f"table-level FK column {col_name!r} not found in {name}")
    return ERTable(name=name, columns=cols, schema=schema)


def parse_ddl(
    sql_text: str,
    *,
    warnings: list[str] | None = None,
) -> tuple[list[ERTable], list[tuple[str, str, str, str, str]]]:
    """Parse CREATE TABLE and ALTER TABLE FOREIGN KEY statements into ER tables and relations."""
    warn_list = warnings if warnings is not None else []
    tables: list[ERTable] = []
    by_full: dict[str, int] = {}
    by_full_ci: dict[str, int] = {}
    by_bare: dict[str, list[int]] = {}
    by_bare_ci: dict[str, list[int]] = {}
    alter_fks: list[tuple[str, str, str]] = []
    alter_pks: list[tuple[str, list[str]]] = []
    alter_uqs: list[tuple[str, list[str]]] = []

    for stmt in _scan_split(_strip_comments(sql_text), ";"):
        mc = _CREATE_RE.match(stmt)
        if mc:
            masked_stmt = _mask_string_literals(stmt)
            m_as = _CTAS_RE.search(masked_stmt)
            if m_as is not None:
                first_paren = masked_stmt.find("(")
                if first_paren < 0 or m_as.start() < first_paren:
                    continue
            span = _paren_span(stmt)
            if span is None:
                warn_list.append(f"unbalanced parentheses in CREATE TABLE {mc.group('name')!r}")
                continue
            tail_masked = _mask_string_literals(stmt[span[1] + 1 :]).strip()
            if _CTAS_TAIL_RE.match(tail_masked):
                continue
            body = stmt[span[0] + 1 : span[1]]
            t = _parse_table(mc.group("name"), body, warn_list)
            full_key = f"{t.schema}.{t.name}" if t.schema else t.name
            if full_key in by_full:
                warn_list.append(f"duplicate table {full_key!r}: keeping the first definition")
                continue
            idx = len(tables)
            by_full[full_key] = idx
            by_full_ci.setdefault(full_key.lower(), idx)
            by_bare.setdefault(t.name, []).append(idx)
            by_bare_ci.setdefault(t.name.lower(), []).append(idx)
            tables.append(t)
            continue
        ma = _ALTER_HEAD_RE.match(stmt)
        if ma:
            src = _ident(ma.group("src"))
            for action in _scan_split(ma.group("actions"), ","):
                mfk = _ACTION_FK_RE.match(action)
                if mfk:
                    fk_cols = [c for c in (_ident(x) for x in _scan_split(mfk.group("cols"), ",")) if c]
                    if len(fk_cols) == 1:
                        alter_fks.append((src, fk_cols[0], _ident(mfk.group("tgt"))))
                    elif fk_cols:
                        warn_list.append(f"ALTER TABLE {src}: composite FOREIGN KEY ({', '.join(fk_cols)}) ignored")
                    else:
                        warn_list.append(f"unparsable FOREIGN KEY in ALTER TABLE {src}: {action[:60]!r}")
                    continue
                mpk = _ACTION_PK_RE.match(action)
                if mpk:
                    pk_cols = [c for c in (_ident(x) for x in _scan_split(mpk.group("cols"), ",")) if c]
                    alter_pks.append((src, pk_cols))
                    continue
                muq = _ACTION_UQ_RE.match(action)
                if muq:
                    uq_cols = [c for c in (_ident(x) for x in _scan_split(muq.group("cols"), ",")) if c]
                    alter_uqs.append((src, uq_cols))
            continue

    def _lookup_idx(full: str, *, default_schema: str = "") -> int | None:
        if full in by_full:
            return by_full[full]
        low = full.lower()
        if low in by_full_ci:
            return by_full_ci[low]
        if "." not in full and default_schema:
            qualified = f"{default_schema}.{full}"
            if qualified in by_full:
                return by_full[qualified]
            if qualified.lower() in by_full_ci:
                return by_full_ci[qualified.lower()]
        bare = full.rpartition(".")[2] if "." in full else full
        matches = by_bare.get(bare, [])
        if len(matches) == 1:
            return matches[0]
        ci_matches = by_bare_ci.get(bare.lower(), [])
        if len(ci_matches) == 1:
            return ci_matches[0]
        return None

    def _tkey(tbl: ERTable) -> str:
        return f"{tbl.schema}.{tbl.name}" if tbl.schema else tbl.name

    for src_raw, pk_cols in alter_pks:
        s_idx = _lookup_idx(src_raw)
        if s_idx is None:
            warn_list.append(f"ALTER TABLE PK source {src_raw!r} unknown: skipped")
            continue
        src = tables[s_idx]
        pk_set = {m for p in pk_cols if (m := _match_col_name(src.columns, p)) is not None}
        tables[s_idx] = replace(
            src,
            columns=[replace(c, pk=True, nullable=False) if c.name in pk_set else c for c in src.columns],
        )

    for src_raw, uq_cols in alter_uqs:
        s_idx = _lookup_idx(src_raw)
        if s_idx is None:
            warn_list.append(f"ALTER TABLE UNIQUE source {src_raw!r} unknown: skipped")
            continue
        if len(uq_cols) != 1:
            continue
        src = tables[s_idx]
        matched = _match_col_name(src.columns, uq_cols[0])
        if matched is not None:
            tables[s_idx] = replace(
                src,
                columns=[replace(c, unique=True) if c.name == matched else c for c in src.columns],
            )

    # Apply ALTER TABLE foreign keys back onto ERTable columns so FK badges render.
    for src_raw, col_name, tgt_full in alter_fks:
        s_idx = _lookup_idx(src_raw)
        if s_idx is None:
            warn_list.append(f"ALTER TABLE source {src_raw!r} unknown: skipped")
            continue
        src = tables[s_idx]
        matched = _match_col_name(src.columns, col_name)
        if matched is None:
            warn_list.append(f"ALTER TABLE {src_raw}.{col_name}: column not found: skipped")
            continue
        updated_cols = [replace(c, fk=tgt_full) if (c.name == matched and not c.fk) else c for c in src.columns]
        tables[s_idx] = replace(src, columns=updated_cols)

    relations: list[tuple[str, str, str, str, str]] = []
    for t in tables:
        pk_count = sum(1 for c in t.columns if c.pk)
        src_key = _tkey(t)
        for col in t.columns:
            if not col.fk:
                continue
            t_idx = _lookup_idx(col.fk, default_schema=t.schema)
            if t_idx is None:
                warn_list.append(f"FK {src_key}.{col.name} -> unknown table {col.fk!r}: skipped")
                continue
            tgt = tables[t_idx]
            sole_pk = col.pk and pk_count == 1
            start = "0..1" if (col.unique or sole_pk) else "0..*"
            end = "1" if not col.nullable else "0..1"
            relations.append((src_key, _tkey(tgt), start, end, col.name))

    return tables, relations


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Generate an editable draw.io ER diagram from SQL/PostgreSQL DDL.")
    parser.add_argument("sql_file", type=Path, help="Path to the .sql DDL file.")
    parser.add_argument("-o", "--output", type=Path, default=None, help="Output .drawio path.")
    parser.add_argument("--preset", default="pastel-technical", help="Built-in or custom preset name.")
    parser.add_argument("--title", default=None, help="Diagram title (default derived from filename).")
    parser.add_argument("--cols", type=int, default=3, help="Number of grid columns (default: 3).")
    parser.add_argument("--id-seed", default=None, help="Optional seed for deterministic native IDs.")
    parser.add_argument(
        "--preserve-ids",
        action=argparse.BooleanOptionalAction,
        default=False,
        help="Reuse IDs from existing output file.",
    )
    parser.add_argument("--strict-warnings", action="store_true", help="Treat parser and validator warnings as errors.")
    args = parser.parse_args(argv)

    try:
        sql_text = args.sql_file.read_text(encoding="utf-8")
    except OSError as exc:
        print(f"Error: cannot read {args.sql_file}: {exc}", file=sys.stderr)
        return 2

    parse_warnings: list[str] = []
    tables, relations = parse_ddl(sql_text, warnings=parse_warnings)
    for w in parse_warnings:
        print(f"Warning: {w}", file=sys.stderr)
    if not tables:
        print("Error: no CREATE TABLE statements found.", file=sys.stderr)
        return 2

    out = args.output if args.output is not None else args.sql_file.with_suffix(".drawio")
    title = args.title or args.sql_file.stem.replace("_", " ").replace("-", " ").strip().title()
    try:
        book = ERDiagram.build_from_tables(
            title,
            tables,
            relations,
            preset=args.preset,
            cols=args.cols,
            id_seed=args.id_seed,
        )
    except (KeyError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2
    if args.preserve_ids and out.is_file():
        book.preserve_ids_from(out)
    book.write(out)
    print(f"Built: {out} ({len(tables)} tables, {len(relations)} relations)")

    issues = validate_drawio.validate_file(out, notation="er")
    for issue in issues:
        print(issue.format(), file=sys.stderr if issue.severity == "ERROR" else sys.stdout)
    bad = [i for i in issues if i.severity == "ERROR" or (args.strict_warnings and i.severity == "WARNING")]
    if bad or (args.strict_warnings and parse_warnings):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
