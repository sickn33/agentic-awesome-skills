#!/usr/bin/env python3
"""Lightweight, low-token deterministic sensor toolkit for General Review Kernel.

Subcommands (all emit compact single-line or <=250-word outputs to minimize agent token overhead):
  - lens      : Locate & distill any third-party SKILL.md (+ sub-modules/scripts) into <=250 words.
  - scan      : Multi-format extraction (MD/TXT/TeX/CSV/XLSX/JSON/DOCX/PDF) + defect-aware diff lock.
  - claims    : Extract quantitative/numeric claim floor with exact file:line locators to prevent skipped checks.
  - math      : AST-whitelisted arithmetic check (single or ';' batch) OR Decimal-exact CSV/XLSX ledger tie-out.
  - quote     : Format-tolerant verbatim quote grounding (single or batch) with real source-file line locator.
  - reconcile : Cross-file source-of-truth check (cell or --agg sum|mean|min|max|count) vs JSON/CSV/XLSX.
"""

from __future__ import annotations

import argparse
import ast
from collections import Counter
import csv
from decimal import Decimal, InvalidOperation
import hashlib
import json
import operator
import os
from pathlib import Path
import re
import subprocess
import sys
from typing import Any
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

CACHE_DIR = Path(
    os.environ.get(
        "GENERAL_REVIEW_KERNEL_CACHE",
        os.environ.get("EPISTEMIC_AUDIT_CACHE", str(Path.home() / ".cache" / "general-review-kernel")),
    )
)

# ---------------------------------------------------------------------------
# 1. Safe AST Arithmetic Evaluator & Accounting Number Parser
# ---------------------------------------------------------------------------
_BIN_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}
_UNARY_OPS = {ast.UAdd: operator.pos, ast.USub: operator.neg}
_CMP_OPS = {
    ast.Eq: operator.eq,
    ast.NotEq: operator.ne,
    ast.Lt: operator.lt,
    ast.LtE: operator.le,
    ast.Gt: operator.gt,
    ast.GtE: operator.ge,
}
_SAFE_FUNCS = {"abs": abs, "round": round, "min": min, "max": max, "sum": sum}
_TOTAL_ROW_RE = re.compile(
    r"^(total|sub[- ]?total|grand\s+total|sum|合计|总计|小计|汇总|合\s+计|总\s+计)[:：]?$",
    flags=re.IGNORECASE,
)
_NON_SUM_COL_RE = re.compile(
    r"^(date|time|timestamp|year|month|day|id|no\.?|index|日期|时间|年份|月份|序号|编号)$",
    flags=re.IGNORECASE,
)


def _read_csv_rows(path: Path) -> list[dict[str, str]]:
    """Read CSV handling UTF-8 BOM (utf-8-sig) and Chinese Excel GB18030/GBK encodings cleanly."""
    for enc in ("utf-8-sig", "gb18030"):
        try:
            with path.open("r", encoding=enc, newline="") as f:
                return list(csv.DictReader(f))
        except UnicodeDecodeError:
            continue
    with path.open("r", encoding="utf-8", errors="replace", newline="") as f:
        return list(csv.DictReader(f))


def _eval_ast(node: ast.AST) -> Any:
    if isinstance(node, ast.Expression):
        return _eval_ast(node.body)
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in _BIN_OPS:
        left, right = _eval_ast(node.left), _eval_ast(node.right)
        if isinstance(node.op, ast.Pow) and abs(right) > 12:
            raise ValueError("exponent too large")
        return _BIN_OPS[type(node.op)](left, right)
    if isinstance(node, ast.UnaryOp) and type(node.op) in _UNARY_OPS:
        return _UNARY_OPS[type(node.op)](_eval_ast(node.operand))
    if isinstance(node, ast.Compare):
        left = _eval_ast(node.left)
        for op, comp in zip(node.ops, node.comparators):
            if type(op) not in _CMP_OPS:
                raise ValueError("unsupported op")
            right = _eval_ast(comp)
            if not _CMP_OPS[type(op)](left, right):
                return False
            left = right
        return True
    if isinstance(node, (ast.List, ast.Tuple)):
        return [_eval_ast(e) for e in node.elts]
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in _SAFE_FUNCS:
        return _SAFE_FUNCS[node.func.id](*[_eval_ast(a) for a in node.args])
    raise ValueError(f"disallowed syntax: {type(node).__name__}")


def safe_eval(expr: str) -> tuple[bool, Any]:
    try:
        return True, _eval_ast(ast.parse(expr.strip(), mode="eval"))
    except Exception as exc:  # noqa: BLE001
        return False, str(exc)


def _parse_decimal(raw: str, *, strict: bool = False) -> Decimal:
    """Parse accounting/report numbers into exact Decimal (supports (1,250.00) negatives, currency, %)."""
    s = unicodedata.normalize("NFKC", raw or "").strip()
    if not s:
        if strict:
            raise ValueError("empty")
        return Decimal("0")
    neg = False
    # Handle currency before or inside accounting parentheses: $(1,200), ($1,200), ¥(500)
    s = re.sub(r"^(?:RMB|CNY|USD|EUR|GBP|HKD)\s*", "", s, flags=re.IGNORECASE)
    s = s.replace("$", "").replace("¥", "").replace("€", "").replace("£", "").replace(",", "").strip()
    if s.startswith("(") and s.endswith(")"):
        neg = True
        s = s[1:-1].strip()
    if s.endswith("%"):
        s = s[:-1].strip()
    try:
        val = Decimal(s)
    except InvalidOperation as exc:
        raise ValueError(f"invalid number: {raw!r}") from exc
    if not val.is_finite():
        raise ValueError(f"non-finite number: {raw!r}")
    return -val if neg else val


def _parse_float(raw: str, *, strict: bool = False) -> float:
    """Parse accounting/report numbers including parentheses negatives like (1,250.00), currency, and %."""
    return float(_parse_decimal(raw, strict=strict))


def _is_total_row(row: dict[str, str]) -> bool:
    for v in row.values():
        s = (v or "").strip()
        if s and _TOTAL_ROW_RE.match(s):
            return True
    return False


def _compare_numeric(actual: float, claimed: float, tol: float | None, *, allow_rounding: bool) -> str:
    """Return 'PASS', 'ROUNDING_OK', or 'CONFLICT'."""
    diff = abs(actual - claimed)
    if diff <= 1e-4:
        return "PASS"
    if tol is not None:
        return "PASS" if diff <= max(abs(claimed), 1.0) * tol else "CONFLICT"
    if allow_rounding:
        # Only treat as rounding-tolerant if at least one side is non-integer float and within 0.5%
        both_int = abs(actual - round(actual)) < 1e-9 and abs(claimed - round(claimed)) < 1e-9
        if not both_int and diff <= max(abs(claimed), 1.0) * 0.005:
            return "ROUNDING_OK"
    return "CONFLICT"


# ---------------------------------------------------------------------------
# 2. Multi-Format Text & Table Extraction (with Source-File Line Map)
# ---------------------------------------------------------------------------
def _strip_tex_comment(line: str) -> str:
    """Strip unescaped LaTeX % comments while preserving \\%."""
    return re.sub(r"(?<!\\)((?:\\\\)*)%.*$", r"\1", line)


def _expand_tex_sourcemap(path: Path, seen: set[Path] | None = None) -> list[tuple[str, int, str]]:
    seen = seen or set()
    resolved = path.resolve()
    if resolved in seen or not resolved.exists():
        return []
    seen.add(resolved)
    out: list[tuple[str, int, str]] = []
    raw_lines = resolved.read_text(encoding="utf-8", errors="ignore").splitlines()
    inc_re = re.compile(r"\\(?:input|include)\{([^}]+)\}")
    for ln_no, raw_ln in enumerate(raw_lines, start=1):
        clean_ln = _strip_tex_comment(raw_ln)
        m = inc_re.search(clean_ln)
        if m:
            before = clean_ln[: m.start()].rstrip()
            after = clean_ln[m.end() :].lstrip()
            if before:
                out.append((resolved.name, ln_no, before))
            rel = m.group(1).strip()
            cand = resolved.parent / (rel if rel.endswith(".tex") else f"{rel}.tex")
            if cand.exists():
                out.extend(_expand_tex_sourcemap(cand, seen))
            else:
                out.append((resolved.name, ln_no, clean_ln))
            if after:
                out.append((resolved.name, ln_no, after))
        else:
            # Keep blank lines only if the original line was blank (preserves paragraph breaks without turning comment-only lines into phantom breaks)
            if clean_ln.strip() or not raw_ln.strip():
                out.append((resolved.name, ln_no, clean_ln))
    return out


def _extract_docx(path: Path) -> str:
    """Pure-stdlib .docx extractor preserving both paragraphs and Markdown-style table rows."""
    parts: list[str] = []
    with zipfile.ZipFile(path) as zf:
        xml_bytes = zf.read("word/document.xml")
    root = ET.fromstring(xml_bytes)
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    body = root.find("w:body", ns)
    if body is None:
        return ""
    for child in body:
        if child.tag.endswith("}p"):
            txt = "".join(t.text or "" for t in child.findall(".//w:t", ns)).strip()
            if txt:
                parts.append(txt)
        elif child.tag.endswith("}tbl"):
            tbl_lines: list[str] = []
            for tr in child.findall("w:tr", ns):
                cells: list[str] = []
                for tc in tr.findall("w:tc", ns):
                    c_txt = " ".join(
                        "".join(t.text or "" for t in p.findall(".//w:t", ns)).strip()
                        for p in tc.findall(".//w:p", ns)
                    ).strip()
                    cells.append(c_txt)
                if any(cells):
                    tbl_lines.append("| " + " | ".join(cells) + " |")
            if tbl_lines:
                parts.append("\n".join(tbl_lines))
    return "\n\n".join(parts)


def _col_letters_to_idx(ref: str) -> int:
    letters = "".join(ch for ch in ref if ch.isalpha()).upper()
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return max(idx - 1, 0)


def _detect_header_row(raw_rows: list[list[str]]) -> int:
    """Detect real table header row, skipping 1-cell banner/title rows at the top of financial sheets."""
    limit = min(len(raw_rows), 10)
    for idx in range(limit):
        row = raw_rows[idx]
        non_empty = [c.strip() for c in row if c.strip()]
        if len(non_empty) < 2:
            continue
        num_cnt = 0
        for c in non_empty:
            try:
                _parse_float(c, strict=True)
                num_cnt += 1
            except ValueError:
                pass
        # Header row should have mostly non-numeric text labels
        if num_cnt < len(non_empty) / 2:
            return idx
    return 0


def _read_xlsx_sheets(path: Path) -> tuple[dict[str, list[dict[str, str]]], int]:
    """Pure-stdlib multi-sheet .xlsx reader returning ({sheet_name: [row_dict, ...]}, uncached_formula_count)."""
    sheets_out: dict[str, list[dict[str, str]]] = {}
    uncached_formulas = 0
    with zipfile.ZipFile(path) as zf:
        names = set(zf.namelist())
        shared: list[str] = []
        if "xl/sharedStrings.xml" in names:
            sroot = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in sroot.iter():
                if si.tag.endswith("}si"):
                    shared.append("".join(t.text or "" for t in si.iter() if t.tag.endswith("}t")))

        sheet_entries: list[tuple[str, str]] = []
        if "xl/workbook.xml" in names:
            wroot = ET.fromstring(zf.read("xl/workbook.xml"))
            rels: dict[str, str] = {}
            if "xl/_rels/workbook.xml.rels" in names:
                rroot = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
                for rel in rroot.iter():
                    if rel.tag.endswith("}Relationship"):
                        rels[rel.attrib.get("Id", "")] = rel.attrib.get("Target", "")
            for idx, sh in enumerate((e for e in wroot.iter() if e.tag.endswith("}sheet")), start=1):
                sname = sh.attrib.get("name", f"Sheet{idx}")
                rid = next((v for k, v in sh.attrib.items() if k.endswith("}id") or k == "r:id"), "")
                target = rels.get(rid, f"worksheets/sheet{idx}.xml").lstrip("/")
                if not target.startswith("xl/"):
                    target = f"xl/{target}"
                if target in names:
                    sheet_entries.append((sname, target))
        if not sheet_entries:
            for idx, fn in enumerate(
                sorted(n for n in names if n.startswith("xl/worksheets/sheet") and n.endswith(".xml")), start=1
            ):
                sheet_entries.append((f"Sheet{idx}", fn))

        for sname, target in sheet_entries:
            root = ET.fromstring(zf.read(target))
            raw_rows: list[list[str]] = []
            for row_el in root.iter():
                if not row_el.tag.endswith("}row"):
                    continue
                row_vals: dict[int, str] = {}
                for cell in row_el:
                    if not cell.tag.endswith("}c"):
                        continue
                    cidx = _col_letters_to_idx(cell.attrib.get("r", "A1"))
                    ctype = cell.attrib.get("t", "")
                    val = ""
                    f_el = next((ch for ch in cell if ch.tag.endswith("}f")), None)
                    if ctype == "inlineStr":
                        val = "".join(t.text or "" for t in cell.iter() if t.tag.endswith("}t"))
                    else:
                        v_el = next((ch for ch in cell if ch.tag.endswith("}v")), None)
                        if v_el is not None and v_el.text is not None:
                            val = (
                                shared[int(v_el.text)]
                                if (ctype == "s" and int(v_el.text) < len(shared))
                                else v_el.text
                            )
                        elif f_el is not None:
                            uncached_formulas += 1
                    row_vals[cidx] = val.strip()
                if row_vals:
                    width = max(row_vals.keys()) + 1
                    raw_rows.append([row_vals.get(i, "") for i in range(width)])
            hdr_idx = _detect_header_row(raw_rows)
            if len(raw_rows) >= hdr_idx + 2:
                headers = [h or f"col_{i+1}" for i, h in enumerate(raw_rows[hdr_idx])]
                dict_rows = [
                    {headers[i]: (r[i] if i < len(r) else "") for i in range(len(headers))}
                    for r in raw_rows[hdr_idx + 1 :]
                    if any(c.strip() for c in r)
                ]
                sheets_out[sname] = dict_rows
            else:
                sheets_out[sname] = []
    return sheets_out, uncached_formulas


def _extract_xlsx_text(path: Path) -> str:
    sheets, _ = _read_xlsx_sheets(path)
    chunks: list[str] = []
    for sname, rows in sheets.items():
        lines = [f"[Sheet: {sname}]"]
        if rows:
            headers = list(rows[0].keys())
            lines.append(",".join(headers))
            for r in rows:
                lines.append(",".join(str(r.get(h, "")) for h in headers))
        chunks.append("\n".join(lines))
    return "\n\n".join(chunks)


def _extract_pdf(path: Path) -> str:
    for mod_name in ("pypdf", "fitz"):
        try:
            if mod_name == "pypdf":
                import pypdf  # type: ignore

                reader = pypdf.PdfReader(str(path))
                return "\n\n".join((p.extract_text() or "") for p in reader.pages)
            import fitz  # type: ignore

            doc = fitz.open(str(path))
            return "\n\n".join(p.get_text("text") for p in doc)
        except ImportError:
            continue
    try:
        res = subprocess.run(["pdftotext", str(path), "-"], capture_output=True, text=True, check=True)
        return res.stdout
    except Exception:  # noqa: BLE001
        print("[PDF_DEP_MISSING] Optional PDF backend required: install 'pypdf' (pip install pypdf), 'pymupdf', or system 'pdftotext'.")
        raise SystemExit(1)


def extract_document_lines(path: Path) -> list[tuple[str, int, str]]:
    """Return list of (source_filename, 1-based line_no, line_text) across supported formats."""
    ext = path.suffix.lower()
    if ext == ".tex":
        return _expand_tex_sourcemap(path)
    if ext == ".docx":
        text = _extract_docx(path)
    elif ext == ".xlsx":
        text = _extract_xlsx_text(path)
    elif ext == ".pdf":
        text = _extract_pdf(path)
    elif ext == ".csv":
        for enc in ("utf-8-sig", "gb18030"):
            try:
                text = path.read_text(encoding=enc)
                break
            except UnicodeDecodeError:
                continue
        else:
            text = path.read_text(encoding="utf-8", errors="replace")
    else:
        text = path.read_text(encoding="utf-8", errors="ignore")
    return [(path.name, idx, ln) for idx, ln in enumerate(text.splitlines(), start=1)]


def split_blocks(
    sourcemap: list[tuple[str, int, str]], *, line_granularity: bool = False
) -> list[tuple[str, int, int, str]]:
    """Split sourcemap lines into logical blocks with (source_file, start_line, end_line, block_text)."""
    if line_granularity:
        return [(fname, ln_no, ln_no, line) for fname, ln_no, line in sourcemap if line.strip()]
    blocks: list[tuple[str, int, int, str]] = []
    buf: list[str] = []
    cur_file = ""
    start = 1
    end = 1
    for fname, ln_no, line in sourcemap:
        if line.strip() == "":
            if buf:
                blocks.append((cur_file, start, end, "\n".join(buf)))
                buf = []
        else:
            if not buf:
                cur_file = fname
                start = ln_no
            end = ln_no
            buf.append(line)
    if buf:
        blocks.append((cur_file, start, end, "\n".join(buf)))
    return blocks


def normalize_for_quote(text: str) -> str:
    """Format-tolerant normalization preserving every word and digit while stripping LaTeX/Markdown wrappers & wraps."""
    s = unicodedata.normalize("NFKC", text)
    s = re.sub(r"[\u00ad\u200b-\u200f\ufeff]", "", s)
    s = re.sub(
        r"\\(?:textbf|textit|emph|texttt|underline|text|mathrm|mathbf|mathit|textsc)\{([^}]*)\}",
        r"\1",
        s,
    )
    s = s.replace("~", " ").replace("---", "-").replace("--", "-").replace("—", "-").replace("–", "-")
    s = s.replace("\u201c", '"').replace("\u201d", '"').replace("\u2018", "'").replace("\u2019", "'")
    s = s.replace("\\%", "%").replace("\\$", "$").replace("$", "")
    s = s.replace("**", "").replace("__", "").replace("`", "")
    s = re.sub(r"\s+", "", s).lower()
    return s


def _normalize_sourcemap_lines(sourcemap: list[tuple[str, int, str]]) -> list[str]:
    """Normalize each line and join PDF/typeset end-of-line hyphenation splits (e.g. 'consis-\\ntency')."""
    norm_lines = [normalize_for_quote(ln) for _, _, ln in sourcemap]
    for i in range(len(norm_lines) - 1):
        cur = norm_lines[i]
        if len(cur) >= 2 and cur.endswith("-") and cur[-2].isascii() and cur[-2].isalpha():
            # Find next non-empty normalized line
            j = i + 1
            while j < len(norm_lines) and not norm_lines[j]:
                j += 1
            if j < len(norm_lines) and norm_lines[j][0].isascii() and norm_lines[j][0].isalpha():
                norm_lines[i] = cur[:-1]
    return norm_lines


# ---------------------------------------------------------------------------
# 3. Subcommand: lens (Zero-Fat Third-Party SKILL.md Adapter)
# ---------------------------------------------------------------------------
LENS_KEYWORDS = re.compile(
    r"(rule|check|audit|review|mistake|red flag|verif|rubric|criteria|checklist|guideline|"
    r"principle|anti-pattern|pitfall|standard|compliance|constraint|security|scope|never|must|"
    r"核查|审查|红线|清单|标准|规范|错误|原则|校验|勾稽|风险|禁止|必须)",
    flags=re.IGNORECASE,
)


def locate_skill_file(target: str) -> Path | None:
    p = Path(target).expanduser()
    if p.is_file():
        return p
    if p.is_dir() and (p / "SKILL.md").is_file():
        return p / "SKILL.md"

    search_roots: list[Path] = []
    # Walk up from CWD to find workspace-level skill directories across major agent harnesses
    cur = Path.cwd().resolve()
    ws_rel_dirs = (
        Path(".agents") / "skills",
        Path(".claude") / "skills",
        Path(".cursor") / "skills",
        Path(".github") / "skills",
    )
    for anc in (cur, *cur.parents):
        found_in_anc = False
        for rel in ws_rel_dirs:
            cand_root = anc / rel
            if cand_root.is_dir():
                search_roots.append(cand_root)
                found_in_anc = True
        if found_in_anc:
            break
    search_roots.extend(
        [
            Path.home() / ".agents" / "skills",
            Path.home() / ".claude" / "skills",
            Path.home() / ".codex" / "skills",
            Path.home() / ".cursor" / "skills",
            Path.home() / ".gemini" / "antigravity" / "builtin" / "skills",
        ]
    )
    for root in search_roots:
        cand = root / target / "SKILL.md"
        if cand.is_file():
            return cand
    return None


def _filter_code_blocks(body: str) -> str:
    """Drop bulky code examples (>8 lines), keep short checklists/command blocks stripped of fences."""

    def _repl(m: re.Match[str]) -> str:
        inner = m.group(1).strip()
        lines = [ln for ln in inner.splitlines() if ln.strip()]
        if len(lines) <= 8 and (LENS_KEYWORDS.search(inner) or any(ln.startswith(("-", "*", "python", "bash")) for ln in lines)):
            return "\n".join(lines)
        return ""

    return re.sub(r"```[^\n]*\n(.*?)```", _repl, body, flags=re.DOTALL)


def _score_section(sec: str, topic_re: re.Pattern[str] | None) -> tuple[int, str]:
    lines = sec.splitlines()
    header = lines[0] if lines else ""
    score = 3 * len(LENS_KEYWORDS.findall(header)) + 2 * len(LENS_KEYWORDS.findall(sec))
    score += sum(1 for ln in lines if ln.lstrip().startswith(("-", "*", "1.", "2.", "3.")))
    if topic_re:
        score += 10 * len(topic_re.findall(header)) + 4 * len(topic_re.findall(sec))
    return score, sec


def cmd_lens(args: argparse.Namespace) -> None:
    skill_path = locate_skill_file(args.skill)
    if not skill_path:
        print(f"[LENS_NOT_FOUND] Could not locate SKILL.md for '{args.skill}'")
        raise SystemExit(1)

    raw = skill_path.read_text(encoding="utf-8", errors="ignore")
    name = skill_path.parent.name
    desc = ""
    fm_match = re.match(r"^---\s*\n(.*?)\n---\s*\n", raw, flags=re.DOTALL)
    body = raw[fm_match.end() :] if fm_match else raw
    if fm_match:
        fm = fm_match.group(1)
        m_n = re.search(r"^name:\s*(.+)$", fm, flags=re.MULTILINE)
        m_d = re.search(r"^description:\s*(.+)$", fm, flags=re.MULTILINE)
        if m_n:
            name = m_n.group(1).strip().strip("\"'")
        if m_d:
            desc = m_d.group(1).strip().strip("\"'")

    skill_dir = skill_path.parent
    topic_re = re.compile(re.escape(args.topic), flags=re.IGNORECASE) if args.topic else None

    # Discover progressive-disclosure sub-module markdown files & executable scripts
    sub_md_dirs = ("references", "modules", "rules", "checklists", "domains")
    sub_mds: list[Path] = []
    for dname in sub_md_dirs:
        dpath = skill_dir / dname
        if dpath.is_dir():
            sub_mds.extend(sorted(f for f in dpath.rglob("*.md") if f.is_file()))

    script_exts = {".py", ".sh", ".mjs", ".js"}
    attached: list[str] = []
    for cand_dir in (skill_dir, skill_dir / "scripts"):
        if cand_dir.is_dir():
            for f in sorted(cand_dir.iterdir()):
                if f.is_file() and f.suffix.lower() in script_exts and not f.name.startswith("test_"):
                    attached.append(f.relative_to(skill_dir).as_posix())

    # Collect candidate sections from SKILL.md (+ matching sub-modules when --topic is specified)
    bodies = [body]
    if topic_re and sub_mds:
        for sm in sub_mds:
            sm_txt = sm.read_text(encoding="utf-8", errors="ignore")
            if topic_re.search(sm.name) or topic_re.search(sm_txt):
                bodies.append(f"## [{sm.relative_to(skill_dir).as_posix()}]\n{sm_txt}")

    scored: list[tuple[int, int, str]] = []
    order = 0
    for b in bodies:
        clean_b = _filter_code_blocks(b)
        for sec in re.split(r"(?m)^(?=#{1,3}\s+)", clean_b):
            sec_clean = sec.strip()
            if not sec_clean:
                continue
            sc, s_txt = _score_section(sec_clean, topic_re)
            scored.append((sc, -order, s_txt))
            order += 1

    # Rank sections by rule density (tie-break by original order) so high-signal checklists aren't truncated
    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    chosen = [s for _, _, s in scored]

    words_budget = args.max_words
    out_lines = [f"[LENS_LOADED] {name} ({skill_path})"]
    if desc:
        out_lines.append(f"Scope: {desc[:180]}")
    if attached:
        out_lines.append(f"Attached Scripts ({skill_dir}): [{', '.join(attached[:8])}]")
    if sub_mds:
        rel_mds = [m.relative_to(skill_dir).as_posix() for m in sub_mds[:8]]
        out_lines.append(f"Sub-Modules ({skill_dir}): [{', '.join(rel_mds)}]")

    used_words = 0
    for sec in chosen:
        for ln in sec.splitlines():
            ln = ln.strip()
            if not ln or ln.startswith("<!--"):
                continue
            tok_est = len(ln.split()) + len(re.findall(r"[\u4e00-\u9fff]", ln)) // 2
            if used_words + tok_est > words_budget:
                break
            out_lines.append(ln)
            used_words += tok_est
        if used_words >= words_budget:
            break

    print("\n".join(out_lines))


# ---------------------------------------------------------------------------
# 4. Subcommand: scan (Multi-format + Defect-Aware Content-Hash Diff Lock)
# ---------------------------------------------------------------------------
def _cache_key(path: Path) -> Path:
    h = hashlib.sha256(str(path.resolve()).encode("utf-8")).hexdigest()[:16]
    return CACHE_DIR / f"{h}.json"


def _rows_numeric_summary(rows: list[dict[str, str]], *, include_total_rows: bool = False) -> str:
    if not rows:
        return "rows=0"
    total_skipped = 0
    data_rows: list[dict[str, str]] = []
    for r in rows:
        if not include_total_rows and _is_total_row(r):
            total_skipped += 1
        else:
            data_rows.append(r)

    col_sums: list[str] = []
    for col in rows[0].keys():
        if not col or _NON_SUM_COL_RE.match(col.strip()):
            continue
        vals: list[float] = []
        for r in data_rows:
            raw_v = (r.get(col) or "").strip()
            if not raw_v:
                continue
            try:
                vals.append(_parse_float(raw_v, strict=True))
            except ValueError:
                vals = []
                break
        if vals:
            col_sums.append(f"{col}={round(sum(vals), 4)}")
    skip_note = f" excluded_total_rows={total_skipped}" if total_skipped else ""
    return f"rows={len(data_rows)}{skip_note} sums=[{', '.join(col_sums)}]"


def _csv_numeric_summary(path: Path) -> str:
    return "csv_" + _rows_numeric_summary(_read_csv_rows(path))


def _xlsx_numeric_summary(path: Path) -> str:
    sheets, uncached = _read_xlsx_sheets(path)
    parts = [f"{sn}({_rows_numeric_summary(rows)})" for sn, rows in sheets.items()]
    warn = f" | WARN:uncached_formulas={uncached}" if uncached else ""
    return f"xlsx_sheets=[{'; '.join(parts)}]{warn}"


def _parse_defect_block_indices(spec: str, blocks: list[tuple[str, int, int, str]]) -> set[int]:
    """Parse '--open-defects' supporting block indices ('2,5') or line ranges ('L10-L15')."""
    out: set[int] = set()
    if not spec.strip():
        return out
    for tok in spec.split(","):
        tok = tok.strip().lstrip("#")
        if not tok:
            continue
        if tok.upper().startswith("L"):
            m = re.match(r"^L(\d+)(?:-L?(\d+))?$", tok, flags=re.IGNORECASE)
            if m:
                lo = int(m.group(1))
                hi = int(m.group(2) or lo)
                for idx, (_, s_ln, e_ln, _) in enumerate(blocks):
                    if not (e_ln < lo or s_ln > hi):
                        out.add(idx)
        elif tok.isdigit():
            b_idx = int(tok) - 1
            if 0 <= b_idx < len(blocks):
                out.add(b_idx)
    return out


def cmd_scan(args: argparse.Namespace) -> None:
    path = Path(args.file).expanduser()
    if not path.is_file():
        print(f"[SCAN_ERR] File not found: {path}")
        raise SystemExit(1)

    cache_file = _cache_key(path)
    if args.reset:
        if cache_file.exists():
            cache_file.unlink()
        print(f"[SNAPSHOT_RESET] Cleared re-audit lock for {path.name}")
        return

    ext = path.suffix.lower()
    sourcemap = extract_document_lines(path)
    blocks = split_blocks(sourcemap, line_granularity=(ext in {".csv", ".xlsx"}))
    block_hashes = [hashlib.sha256(b[3].encode("utf-8")).hexdigest()[:12] for b in blocks]
    total_chars = sum(len(ln) + 1 for _, _, ln in sourcemap)

    if ext == ".csv":
        extra = f" | {_csv_numeric_summary(path)}"
    elif ext == ".xlsx":
        extra = f" | {_xlsx_numeric_summary(path)}"
    else:
        extra = ""

    prev_hashes: list[str] | None = None
    prev_open: set[str] = set()
    if cache_file.exists():
        try:
            snap = json.loads(cache_file.read_text(encoding="utf-8"))
            prev_hashes = snap.get("block_hashes")
            prev_open = set(snap.get("open_defect_hashes", []))
        except Exception:  # noqa: BLE001
            prev_hashes = None

    if prev_hashes is None:
        status = f"[FIRST_SCAN] blocks={len(blocks)} chars={total_chars}{extra}"
    else:
        prev_clean_set = set(prev_hashes) - prev_open
        changed = []
        open_still = []
        for i, h in enumerate(block_hashes):
            tag = f"#{i+1}({blocks[i][0]}:L{blocks[i][1]}-{blocks[i][2]})" if ext == ".tex" else f"#{i+1}(L{blocks[i][1]}-{blocks[i][2]})"
            if h in prev_open:
                open_still.append(tag)
            elif h not in prev_clean_set:
                changed.append(tag)

        # Detect deletions & reordering using Counter rather than lossy set
        prev_cnt = Counter(prev_hashes)
        curr_cnt = Counter(block_hashes)
        deleted_cnt = sum((prev_cnt - curr_cnt).values())
        reordered = (not changed and not open_still and deleted_cnt == 0 and block_hashes != prev_hashes)
        locked_cnt = len(block_hashes) - len(changed) - len(open_still)

        if not changed and not open_still and deleted_cnt == 0 and not reordered:
            status = f"[RE_AUDIT_UNCHANGED] all {locked_cnt} blocks locked (0 changes){extra}"
        else:
            parts = []
            if changed:
                parts.append(f"changed=[{','.join(changed[:12])}]")
            if open_still:
                parts.append(f"open_defects=[{','.join(open_still[:12])}]")
            if deleted_cnt:
                parts.append(f"deleted_blocks={deleted_cnt}")
            if reordered:
                parts.append("reordered=True")
            parts.append(f"locked_clean={locked_cnt}/{len(blocks)}")
            status = f"[RE_AUDIT_DIFF] {' '.join(parts)}{extra}"

    if args.lock:
        defect_idxs = _parse_defect_block_indices(args.open_defects, blocks)
        open_defect_hashes = [block_hashes[i] for i in sorted(defect_idxs)]
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        cache_file.write_text(
            json.dumps(
                {
                    "file": str(path.resolve()),
                    "block_hashes": block_hashes,
                    "open_defect_hashes": open_defect_hashes,
                },
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )
        lock_note = f"SNAPSHOT_LOCKED(open_defects={len(open_defect_hashes)})" if open_defect_hashes else "SNAPSHOT_LOCKED"
        status += f" | {lock_note}"

    print(status)


# ---------------------------------------------------------------------------
# 5. Subcommand: math (AST Arithmetic + CSV/XLSX Ledger Tie-Out)
# ---------------------------------------------------------------------------
def _load_tabular_rows(csv_path_str: str, xlsx_path_str: str, sheet_name: str) -> tuple[list[dict[str, str]], int]:
    if xlsx_path_str:
        xlsx_path = Path(xlsx_path_str).expanduser()
        sheets, uncached = _read_xlsx_sheets(xlsx_path)
        if not sheets:
            print(f"[MATH_ERR] No sheets found in {xlsx_path}")
            raise SystemExit(1)
        target_sheet = sheet_name or next(iter(sheets.keys()))
        if target_sheet not in sheets:
            print(f"[MATH_ERR] Sheet '{target_sheet}' not found (available: {list(sheets.keys())})")
            raise SystemExit(1)
        return sheets[target_sheet], uncached
    csv_path = Path(csv_path_str).expanduser()
    return _read_csv_rows(csv_path), 0


def cmd_math(args: argparse.Namespace) -> None:
    tol = args.tol
    if args.csv or args.xlsx:
        raw_rows, uncached = _load_tabular_rows(args.csv, args.xlsx, args.sheet)
        skipped_totals = 0
        rows: list[dict[str, str]] = []
        for r in raw_rows:
            if not args.include_total_rows and _is_total_row(r):
                skipped_totals += 1
            else:
                rows.append(r)

        notes: list[str] = []
        if skipped_totals:
            notes.append(f"excluded_total_rows={skipped_totals}")
        if uncached:
            notes.append(f"WARN:uncached_formulas={uncached}")
        suffix = f" | {' '.join(notes)}" if notes else ""

        if args.balance_cols:
            c1, c2 = [c.strip() for c in args.balance_cols.split(",", 1)]
            d1 = sum((_parse_decimal(r.get(c1, "")) for r in rows), Decimal("0"))
            d2 = sum((_parse_decimal(r.get(c2, "")) for r in rows), Decimal("0"))
            diff = round(float(d1 - d2), 4)
            verdict = _compare_numeric(float(d1), float(d2), tol, allow_rounding=False)
            tag = "TIE_OUT_PASS" if verdict == "PASS" else "TIE_OUT_CONFLICT"
            print(f"[{tag}] sum({c1})={round(float(d1),4)} vs sum({c2})={round(float(d2),4)} (diff={diff:+}){suffix}")
            return
        if args.sum_col and args.expected is not None:
            d_sum = sum((_parse_decimal(r.get(args.sum_col, "")) for r in rows), Decimal("0"))
            d_exp = Decimal(str(args.expected))
            diff = round(float(d_sum - d_exp), 4)
            verdict = _compare_numeric(float(d_sum), float(d_exp), tol, allow_rounding=False)
            tag = "TIE_OUT_PASS" if verdict == "PASS" else "TIE_OUT_CONFLICT"
            print(f"[{tag}] sum({args.sum_col})={round(float(d_sum),4)} vs expected={args.expected} (diff={diff:+}){suffix}")
            return
        print("[MATH_ERR] With --csv/--xlsx, provide either --balance-cols c1,c2 or --sum-col col --expected val")
        raise SystemExit(1)

    if not args.expr:
        print("[MATH_ERR] Provide an arithmetic expression or --csv/--xlsx")
        raise SystemExit(1)

    exprs = [e.strip() for e in args.expr.split(";") if e.strip()]
    if not exprs:
        print("[MATH_ERR] Provide a non-empty arithmetic expression")
        raise SystemExit(1)

    had_err = False
    for raw in exprs:
        if "==" in raw:
            lhs, rhs = raw.split("==", 1)
            ok_l, vl = safe_eval(lhs)
            ok_r, vr = safe_eval(rhs)
            if ok_l and ok_r and isinstance(vl, (int, float)) and isinstance(vr, (int, float)):
                diff = round(float(vl) - float(vr), 4)
                verdict = _compare_numeric(float(vl), float(vr), tol, allow_rounding=True)
                tag = f"MATH_{verdict}"
                extra = " (within 0.5% rounding tol; verify precision)" if verdict == "ROUNDING_OK" else ""
                print(f"[{tag}] actual={round(float(vl),4)} vs claimed={round(float(vr),4)} (diff={diff:+}){extra}")
                continue
        ok, val = safe_eval(raw)
        if not ok:
            print(f"[MATH_ERR] {val}")
            had_err = True
            continue
        if isinstance(val, bool):
            print(f"[{'MATH_PASS' if val else 'MATH_CONFLICT'}] {raw} -> {val}")
        else:
            print(f"[MATH_VAL] {raw} = {round(float(val), 4)}")
    if had_err:
        raise SystemExit(1)


# ---------------------------------------------------------------------------
# 6. Subcommand: quote (Format-Tolerant Verbatim Grounding with Real Source File)
# ---------------------------------------------------------------------------
def _locate_span(
    sourcemap: list[tuple[str, int, str]],
    norm_lines: list[str],
    pos: int,
    length: int,
    fallback_name: str,
) -> str:
    end_pos = pos + length - 1
    acc = 0
    start_file, start_ln = fallback_name, 1
    end_file, end_ln = fallback_name, len(sourcemap)
    for (fname, orig_ln, _), nln in zip(sourcemap, norm_lines):
        nxt = acc + len(nln)
        if acc <= pos < nxt:
            start_file, start_ln = fname, orig_ln
        if acc <= end_pos < nxt:
            end_file, end_ln = fname, orig_ln
            break
        acc = nxt
    return f"{start_file}:L{start_ln}-L{end_ln}" if start_file == end_file else f"{start_file}:L{start_ln}..{end_file}:L{end_ln}"


def cmd_quote(args: argparse.Namespace) -> None:
    path = Path(args.file).expanduser()
    if not path.is_file():
        print(f"[QUOTE_ERR] File not found: {path}")
        raise SystemExit(1)

    sourcemap = extract_document_lines(path)
    norm_lines = _normalize_sourcemap_lines(sourcemap)
    concat = "".join(norm_lines)

    queries: list[str] = args.text if isinstance(args.text, list) else [args.text]
    multi = len(queries) > 1
    any_missing = False

    for idx, q_text in enumerate(queries, start=1):
        prefix = f"#{idx} " if multi else ""
        norm_quote = normalize_for_quote(q_text)
        if not norm_quote:
            print(f"{prefix}[QUOTE_NOT_FOUND] empty quote")
            any_missing = True
            continue

        positions: list[int] = []
        cursor = 0
        step = max(len(norm_quote), 1)
        while True:
            p = concat.find(norm_quote, cursor)
            if p == -1:
                break
            positions.append(p)
            cursor = p + step

        if not positions:
            print(f"{prefix}[QUOTE_NOT_FOUND] quote does not exist verbatim in document")
            any_missing = True
            continue

        locs = [_locate_span(sourcemap, norm_lines, p, len(norm_quote), path.name) for p in positions]
        if args.all:
            shown = ", ".join(locs[:12])
            more = f", +{len(locs) - 12} more" if len(locs) > 12 else ""
            print(f"{prefix}[QUOTE_OK] matches={len(locs)} [{shown}{more}]")
        elif len(locs) == 1:
            print(f"{prefix}[QUOTE_OK] {locs[0]}")
        else:
            print(f"{prefix}[QUOTE_OK] {locs[0]} (+{len(locs) - 1} more matches; pass --all to list)")

    if any_missing:
        raise SystemExit(1)


# ---------------------------------------------------------------------------
# 7. Subcommand: reconcile (Cross-File Source-of-Truth Verification)
# ---------------------------------------------------------------------------
def _flatten_json(obj: Any, prefix: str = "") -> dict[str, Any]:
    flat: dict[str, Any] = {}
    if isinstance(obj, dict):
        for k, v in obj.items():
            key = f"{prefix}.{k}" if prefix else str(k)
            if isinstance(v, (dict, list)):
                flat.update(_flatten_json(v, key))
            else:
                flat[key] = v
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            key = f"{prefix}[{i}]"
            if isinstance(v, (dict, list)):
                flat.update(_flatten_json(v, key))
            else:
                flat[key] = v
    return flat


def cmd_reconcile(args: argparse.Namespace) -> None:
    src = Path(args.source).expanduser()
    if not src.is_file():
        print(f"[RECONCILE_ERR] Source file not found: {src}")
        raise SystemExit(1)

    ext = src.suffix.lower()
    raw_val: Any = None
    matched_key = args.query

    if ext == ".json":
        data = json.loads(src.read_text(encoding="utf-8", errors="ignore"))
        flat = _flatten_json(data)
        if args.query in flat:
            raw_val = flat[args.query]
        else:
            # Suffix match (e.g., query 'f1_score' matches 'metrics.test.f1_score')
            cands = [k for k in flat if k.endswith(f".{args.query}") or k == args.query]
            if len(cands) == 1:
                matched_key = cands[0]
                raw_val = flat[matched_key]
            elif len(cands) > 1:
                print(f"[RECONCILE_AMBIGUOUS] Multiple keys match '{args.query}': {cands[:6]}")
                raise SystemExit(1)
            else:
                similar = [k for k in flat if args.query.lower() in k.lower()][:6]
                print(f"[RECONCILE_KEY_NOT_FOUND] '{args.query}' not in {src.name} (similar: {similar})")
                raise SystemExit(1)
    elif ext in {".csv", ".xlsx"}:
        raw_rows, uncached = _load_tabular_rows(str(src) if ext == ".csv" else "", str(src) if ext == ".xlsx" else "", args.sheet)
        if not raw_rows:
            print(f"[RECONCILE_ERR] No data rows found in {src.name}")
            raise SystemExit(1)

        agg = (args.agg or "").strip().lower()
        rows = (
            raw_rows
            if (args.include_total_rows or not agg)
            else [r for r in raw_rows if not _is_total_row(r)]
        )
        if not rows:
            print(f"[RECONCILE_ERR] No data rows remain in {src.name}")
            raise SystemExit(1)

        headers = list(rows[0].keys())
        conds: list[tuple[str, str]] = []
        if args.where:
            for part in args.where.split(","):
                part = part.strip()
                if not part:
                    continue
                if "=" not in part:
                    print(f"[RECONCILE_ERR] Invalid --where clause '{part}' (expected 'col=value')")
                    raise SystemExit(1)
                k, v = [x.strip() for x in part.split("=", 1)]
                conds.append((k, v))
            for w_col, _ in conds:
                if w_col not in headers:
                    print(f"[RECONCILE_KEY_NOT_FOUND] Filter column '{w_col}' not in {src.name} (columns: {headers[:10]})")
                    raise SystemExit(1)
        elif not agg:
            print("[RECONCILE_ERR] For CSV/XLSX reconcile, provide --where 'col=value' or --agg sum|mean|min|max|count")
            raise SystemExit(1)

        hits = [r for r in rows if all((r.get(wc) or "").strip() == wv for wc, wv in conds)] if conds else rows
        if not hits:
            print(f"[RECONCILE_KEY_NOT_FOUND] No row where {args.where} in {src.name}")
            raise SystemExit(1)

        if agg:
            if agg == "count" and args.query in {"*", "rows"}:
                raw_val = len(hits)
                scope = f"{args.where} -> " if args.where else ""
                matched_key = f"{scope}count(*)"
            else:
                if args.query not in headers:
                    print(f"[RECONCILE_KEY_NOT_FOUND] Target column '{args.query}' not in {src.name} (columns: {headers[:10]})")
                    raise SystemExit(1)
                if agg == "count":
                    raw_val = sum(1 for r in hits if (r.get(args.query) or "").strip() != "")
                else:
                    dec_vals: list[Decimal] = []
                    for r in hits:
                        cell = (r.get(args.query) or "").strip()
                        if not cell:
                            continue
                        try:
                            dec_vals.append(_parse_decimal(cell, strict=True))
                        except ValueError:
                            print(f"[RECONCILE_ERR] Non-numeric value '{cell}' in column '{args.query}' for --agg {agg}")
                            raise SystemExit(1)
                    if not dec_vals:
                        warn = " (sheet has uncached formulas)" if uncached else ""
                        print(f"[RECONCILE_EMPTY] Column '{args.query}' has no numeric values{warn}; cannot verify claim")
                        raise SystemExit(1)
                    if agg == "sum":
                        raw_val = float(sum(dec_vals, Decimal("0")))
                    elif agg == "mean":
                        raw_val = float(sum(dec_vals, Decimal("0")) / Decimal(len(dec_vals)))
                    elif agg == "min":
                        raw_val = float(min(dec_vals))
                    elif agg == "max":
                        raw_val = float(max(dec_vals))
                scope = f"{args.where} -> " if args.where else ""
                matched_key = f"{scope}{agg}({args.query}, n={len(hits)})"
        else:
            if args.query not in headers:
                print(f"[RECONCILE_KEY_NOT_FOUND] Target column '{args.query}' not in {src.name} (columns: {headers[:10]})")
                raise SystemExit(1)
            if len(hits) > 1:
                print(
                    f"[RECONCILE_AMBIGUOUS] {len(hits)} rows match '{args.where}' in {src.name}; "
                    "narrow with comma-separated --where 'col1=val1,col2=val2' or use --agg"
                )
                raise SystemExit(1)
            raw_val = hits[0].get(args.query)
            matched_key = f"{args.where} -> {args.query}"
            if raw_val is None or str(raw_val).strip() == "":
                warn = " (sheet has uncached formulas)" if uncached else ""
                print(f"[RECONCILE_EMPTY] {src.name}({matched_key}) is empty{warn}; cannot verify claim")
                raise SystemExit(1)
    else:
        print(f"[RECONCILE_ERR] Unsupported source format: {ext} (use .json, .csv, or .xlsx)")
        raise SystemExit(1)

    try:
        actual = float(raw_val) if isinstance(raw_val, (int, float)) else _parse_float(str(raw_val), strict=True)
        claimed = _parse_float(args.claimed, strict=True)
    except ValueError:
        ok = str(raw_val).strip().lower() == args.claimed.strip().lower()
        tag = "RECONCILE_PASS" if ok else "RECONCILE_CONFLICT"
        print(f"[{tag}] {src.name}({matched_key})='{raw_val}' vs claimed='{args.claimed}'")
        return

    diff = round(actual - claimed, 4)
    verdict = _compare_numeric(actual, claimed, args.tol, allow_rounding=True)
    tag = f"RECONCILE_{verdict}"
    print(f"[{tag}] {src.name}({matched_key})={round(actual,4)} vs claimed={round(claimed,4)} (diff={diff:+})")


# ---------------------------------------------------------------------------
# 8. Subcommand: claims (Quantitative Claim Floor to Prevent Skipped Checks)
# ---------------------------------------------------------------------------
_CLAIM_NUM_RE = re.compile(
    r"(?:"
    r"\d[\d,]*(?:\.\d+)?\s*(?:%|‰|×|万|亿|元|美元|万元|亿元)"
    r"|\d[\d,]*(?:\.\d+)?\s*(?:x|k|m|b|gb|mb|tb|ms|s|hrs?|days?|years?)\b"
    r"|(?:[$¥€£]|RMB|CNY|USD|EUR)\s*\d[\d,]*(?:\.\d+)?"
    r"|\b(?:total|sum|average|mean|median|ratio|rate|f1|accuracy|recall|precision|fpr|p\s*[<=>]|n\s*=)\b[^.\n]{0,40}\d"
    r"|(?:合计|总计|平均|占比|增长|下降|提高|降低|共计|预算|支出|结余)[^。\n]{0,30}\d"
    r"|\d[\d,]*(?:\.\d+)?\s*(?:\+|-|\*|/|==|=|±|->|→)\s*\d"
    r")",
    flags=re.IGNORECASE,
)
_HEADING_ONLY_RE = re.compile(r"^\s*(?:#{1,6}\s+\d+[\.\)]|\d+[\.\)]\s+[A-Z][\w\s]{0,40}$)")


def cmd_claims(args: argparse.Namespace) -> None:
    path = Path(args.file).expanduser()
    if not path.is_file():
        print(f"[CLAIMS_ERR] File not found: {path}")
        raise SystemExit(1)

    sourcemap = extract_document_lines(path)
    hits: list[tuple[str, int, str]] = []
    for fname, ln_no, line in sourcemap:
        stripped = line.strip()
        if not stripped or _HEADING_ONLY_RE.match(stripped):
            continue
        if _CLAIM_NUM_RE.search(stripped):
            snippet = re.sub(r"\s+", " ", stripped)
            if len(snippet) > 140:
                snippet = snippet[:137] + "..."
            hits.append((fname, ln_no, snippet))

    if not hits:
        print(f"[CLAIMS_FLOOR] file={path.name} total=0 (no quantitative claims detected)")
        return

    shown = hits[: args.max]
    print(f"[CLAIMS_FLOOR] file={path.name} total={len(hits)} shown={len(shown)}")
    for idx, (fname, ln_no, snippet) in enumerate(shown, start=1):
        print(f"[CLAIM #{idx} {fname}:L{ln_no}] {snippet}")


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description="Low-token deterministic sensor tool for General Review Kernel.")
    parser.add_argument("--version", action="version", version="general-review-kernel 1.1.0")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_lens = sub.add_parser("lens", help="Locate and distill a third-party SKILL.md into <=250 words.")
    p_lens.add_argument("skill", help="Skill name (e.g. latex-paper-en) or path to SKILL.md")
    p_lens.add_argument("--topic", default="", help="Optional topic keyword to drill into progressive sub-modules")
    p_lens.add_argument("--max-words", type=int, default=250)
    p_lens.set_defaults(func=cmd_lens)

    p_scan = sub.add_parser("scan", help="Parse file (MD/TeX/CSV/XLSX/DOCX/PDF) and diff content-hash blocks.")
    p_scan.add_argument("file", help="Document path")
    p_scan.add_argument("--lock", action="store_true", help="Save passing block hashes to persistent cache")
    p_scan.add_argument(
        "--open-defects",
        default="",
        help="Comma-separated block numbers (e.g. '2,5') or line ranges ('L10-L15') with unresolved defects to keep unlocked",
    )
    p_scan.add_argument("--reset", action="store_true", help="Clear existing re-audit snapshot lock for this file")
    p_scan.set_defaults(func=cmd_scan)

    p_claims = sub.add_parser("claims", help="Extract quantitative/numeric claim floor with file:line locators.")
    p_claims.add_argument("file", help="Document path")
    p_claims.add_argument("--max", type=int, default=40, help="Maximum claims to print (default: 40)")
    p_claims.set_defaults(func=cmd_claims)

    p_math = sub.add_parser("math", help="Verify arithmetic expression or Decimal-exact CSV/XLSX ledger tie-out.")
    p_math.add_argument("expr", nargs="?", default="", help="Expression or ';'-separated batch, e.g. '42+35+28 == 100'")
    p_math.add_argument("--csv", default="", help="Optional CSV ledger file path")
    p_math.add_argument("--xlsx", default="", help="Optional Excel (.xlsx) ledger file path")
    p_math.add_argument("--sheet", default="", help="Target sheet name for --xlsx (defaults to first sheet)")
    p_math.add_argument("--sum-col", default="", help="Column to sum")
    p_math.add_argument("--expected", type=float, default=None, help="Expected column total")
    p_math.add_argument("--balance-cols", default="", help="Two columns that must balance, e.g. 'debit,credit'")
    p_math.add_argument("--include-total-rows", action="store_true", help="Include detected Total/subtotal rows in sums")
    p_math.add_argument("--tol", type=float, default=None, help="Optional relative tolerance override (default: exact 1e-4)")
    p_math.set_defaults(func=cmd_math)

    p_quote = sub.add_parser("quote", help="Verify verbatim quote(s) exist in document (PDF/TeX wrap-tolerant).")
    p_quote.add_argument("file", help="Document path")
    p_quote.add_argument("text", nargs="+", help="One or more quoted spans to verify")
    p_quote.add_argument("--all", action="store_true", help="List all matching locations instead of only the first")
    p_quote.set_defaults(func=cmd_quote)

    p_rec = sub.add_parser("reconcile", help="Compare a prose claim against a raw JSON/CSV/XLSX source-of-truth file.")
    p_rec.add_argument("source", help="Raw source file (.json, .csv, or .xlsx)")
    p_rec.add_argument("query", help="JSON dot-path/key or CSV/XLSX target column (use '*' with --agg count)")
    p_rec.add_argument("claimed", help="Claimed value from prose report")
    p_rec.add_argument(
        "--where",
        default="",
        help="Row filter for CSV/XLSX, e.g. 'model=Qwen2.5-7B' or 'dataset=MMLU,model=Qwen2.5-7B'",
    )
    p_rec.add_argument(
        "--agg",
        choices=["sum", "mean", "min", "max", "count"],
        default="",
        help="Optional CSV/XLSX column aggregation before comparing against claimed value",
    )
    p_rec.add_argument("--include-total-rows", action="store_true", help="Include detected Total/subtotal rows when using --agg")
    p_rec.add_argument("--sheet", default="", help="Sheet name for .xlsx source")
    p_rec.add_argument("--tol", type=float, default=None, help="Optional relative tolerance override")
    p_rec.set_defaults(func=cmd_reconcile)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
