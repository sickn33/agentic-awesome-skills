#!/usr/bin/env python3
"""Static XML, geometry, text-fit, and secret linter for .drawio files.

Uses only the Python standard library and drawio_kit.measure_text for font
metrics. Exits with 0 when there are no ERROR findings, or no WARNING findings
when --strict-warnings is set.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from html import unescape
from pathlib import Path

_HERE = Path(__file__).resolve().parent
if str(_HERE) not in sys.path:
    sys.path.insert(0, str(_HERE))

from drawio_kit import measure_text

_RANDOM_PREFIX_RE = re.compile(r"^[A-Za-z0-9_-]{12,}-\d+$")
_RANDOM_DIAGRAM_ID_RE = re.compile(r"^[A-Za-z0-9_-]{12,}$")
_SYNTHETIC_CELL_RE = re.compile(r"^(?:n|c|e|node|edge|box|cell|rect|id|item)\d+$", re.IGNORECASE)
_PLAIN_WORD_ID_RE = re.compile(r"^[a-z][a-z0-9_-]*$")

# HTML <font size="1..7"> approximate pixel mapping used by browsers/Electron.
_FONT_SIZE_ATTR_PX = {
    "1": 10.0,
    "2": 13.0,
    "3": 16.0,
    "4": 18.0,
    "5": 24.0,
    "6": 32.0,
    "7": 48.0,
}

_SECRET_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("AWS Access Key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("GitHub PAT", re.compile(r"\bgh[pousr]_[A-Za-z0-9]{20,}\b")),
    ("GitLab PAT", re.compile(r"\bglpat-[A-Za-z0-9_-]{15,}\b")),
    ("Slack Token", re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{10,}\b")),
    ("Stripe Secret Key", re.compile(r"\b[sr]k_live_[A-Za-z0-9]{16,}\b")),
    ("OpenAI API Key", re.compile(r"\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b")),
    ("Google API Key", re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b")),
    ("JWT Token", re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b")),
    ("Private Key PEM", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("Bearer Token", re.compile(r"\bBearer\s+[A-Za-z0-9._~+/=-]{20,}\b")),
    (
        "URL Embedded Credential",
        re.compile(r"\b[a-z][a-z0-9+.-]*://[^\s/:@]+:[^\s/@]{4,}@[^\s/]+", re.IGNORECASE),
    ),
)

_INLINE_CRED_RE = re.compile(
    r"(?i)\b(?:password|passwd|api[_-]?key|client[_-]?secret|access[_-]?token|secret[_-]?key|secret)\s*[:=]\s*(['\"]?)([^\s'\"<>]{6,})\1"
)
_NON_SECRET_VALUE_RE = re.compile(
    r"(?i)^(?:"
    r"<[^>]+>|\{[^}]+\}|\$[A-Za-z0-9_{}]+|"
    r"(?:vault|kms|ssm|env|file|s3|arn|https?)://.*|"
    r"x-[a-z0-9-]+|"
    r"(?:hashed|encrypted|salted|bcrypt|argon2|scrypt|required|optional|rotated|rotation|stored|managed|"
    r"redacted|masked|hidden|placeholder|example|changeme|your[_-].*|none|null|empty|header|query|cookie|token)"
    r")$"
)


@dataclass(frozen=True)
class Issue:
    severity: str  # "ERROR" or "WARNING"
    code: str
    diagram: str
    cell_id: str | None
    message: str

    def format(self) -> str:
        loc = f"{self.diagram}/{self.cell_id}" if self.cell_id else self.diagram
        return f"[{self.severity}] {self.code} ({loc}): {self.message}"


def _try_float(raw: str | None, default: float | None = None) -> float | None:
    if raw is None or not raw.strip():
        return default
    try:
        return float(raw.strip())
    except ValueError:
        return None


def _parse_style(style: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for token in style.split(";"):
        token = token.strip()
        if not token:
            continue
        if "=" in token:
            k, v = token.split("=", 1)
            out[k.strip()] = v.strip()
        else:
            out[token] = "1"
    return out


def _is_native_random_id(cid: str) -> bool:
    """Return True if cid matches native desktop draw.io random ID conventions."""
    if _SYNTHETIC_CELL_RE.match(cid):
        return False
    if _RANDOM_PREFIX_RE.match(cid):
        prefix = cid.rsplit("-", 1)[0]
        return not _PLAIN_WORD_ID_RE.match(prefix)
    # Standalone random 16+ char draw.io ID (must look mixed/random, not a lowercase English word).
    return (
        len(cid) >= 16
        and bool(_RANDOM_DIAGRAM_ID_RE.match(cid))
        and not _PLAIN_WORD_ID_RE.match(cid)
        and bool(re.search(r"[0-9]", cid) or (re.search(r"[A-Z]", cid) and re.search(r"[a-z]", cid)))
    )


def _has_inline_credential(text: str) -> bool:
    for match in _INLINE_CRED_RE.finditer(text):
        quote = match.group(1)
        val = match.group(2).rstrip(".,;)")
        if len(val) < 6:
            continue
        if _NON_SECRET_VALUE_RE.match(val):
            continue
        # Plain unquoted lowercase prose words (e.g. "password: hashed with bcrypt") are documentation, not secrets.
        if not quote and re.fullmatch(r"[a-z]+", val):
            continue
        # Require either quotes, digits, punctuation/symbols, or mixed-case high-entropy look.
        if quote or re.search(r"[0-9_/+=-]", val) or (re.search(r"[A-Z]", val) and re.search(r"[a-z]", val)):
            return True
    return False


def _extract_text_lines(
    raw_value: str, base_fs: float, base_bold: bool, base_italic: bool
) -> list[list[tuple[str, float, bool, bool]]]:
    """Parse draw.io HTML/plain label into lines of styled runs: [(text, font_size, bold, italic), ...]."""
    if not raw_value:
        return []
    token_re = re.compile(r"(<[^>]+>)", re.IGNORECASE)
    tag_stack: list[tuple[str, float, bool, bool]] = [("root", base_fs, base_bold, base_italic)]
    lines: list[list[tuple[str, float, bool, bool]]] = []
    cur_line: list[tuple[str, float, bool, bool]] = []

    def cur_style() -> tuple[float, bool, bool]:
        _, fs, b, it = tag_stack[-1]
        return fs, b, it

    def flush_line() -> None:
        nonlocal cur_line
        # Trim leading/trailing whitespace on the assembled line while preserving styled runs.
        cleaned = [(t, fs, b, it) for t, fs, b, it in cur_line if t]
        if cleaned:
            first = cleaned[0]
            cleaned[0] = (first[0].lstrip(), first[1], first[2], first[3])
            last = cleaned[-1]
            cleaned[-1] = (last[0].rstrip(), last[1], last[2], last[3])
            cleaned = [r for r in cleaned if r[0]]
        if cleaned:
            lines.append(cleaned)
        cur_line = []

    def pop_tag(tag_name: str) -> None:
        for idx in range(len(tag_stack) - 1, 0, -1):
            if tag_stack[idx][0] == tag_name:
                del tag_stack[idx:]
                return

    for part in token_re.split(raw_value):
        if not part:
            continue
        if part.startswith("<") and part.endswith(">"):
            tag_low = part.lower().strip()
            if tag_low.startswith("<br"):
                flush_line()
                continue
            m_close = re.match(r"^</\s*([a-z0-9]+)", tag_low)
            if m_close:
                cname = m_close.group(1)
                if cname in ("div", "p"):
                    flush_line()
                pop_tag(cname)
                continue
            m_open = re.match(r"^<\s*([a-z0-9]+)", tag_low)
            if not m_open:
                continue
            oname = m_open.group(1)
            self_closing = tag_low.endswith("/>")
            if oname in ("div", "p"):
                flush_line()
            fs, bold, italic = cur_style()
            if oname in ("div", "p", "span", "font"):
                m_fs = re.search(r"font-size\s*:\s*(\d+(?:\.\d+)?)\s*px", part, re.IGNORECASE)
                if m_fs:
                    fs = float(m_fs.group(1))
                elif oname == "font":
                    m_sz = re.search(r'\bsize\s*=\s*["\']?([1-7])["\']?', part, re.IGNORECASE)
                    if m_sz:
                        fs = _FONT_SIZE_ATTR_PX[m_sz.group(1)]
                if re.search(r"font-weight\s*:\s*(?:bold|[6-9]00)", part, re.IGNORECASE):
                    bold = True
                elif re.search(r"font-weight\s*:\s*(?:normal|[1-4]00)", part, re.IGNORECASE):
                    bold = False
                if re.search(r"font-style\s*:\s*italic", part, re.IGNORECASE):
                    italic = True
                elif re.search(r"font-style\s*:\s*normal", part, re.IGNORECASE):
                    italic = False
            elif oname in ("b", "strong"):
                bold = True
            elif oname in ("i", "em"):
                italic = True
            if not self_closing and oname in ("div", "p", "span", "font", "b", "strong", "i", "em"):
                tag_stack.append((oname, fs, bold, italic))
        else:
            fs, bold, italic = cur_style()
            text = unescape(part)
            for idx, sub in enumerate(text.split("\n")):
                if idx > 0:
                    flush_line()
                if sub:
                    cur_line.append((sub, fs, bold, italic))
    flush_line()
    return lines


def _rect_intersects(
    a: tuple[float, float, float, float], b: tuple[float, float, float, float], tol: float = 1.0
) -> bool:
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    return (ax + aw - tol > bx) and (bx + bw - tol > ax) and (ay + ah - tol > by) and (by + bh - tol > ay)


def _is_background_or_zone(
    style_map: dict[str, str],
    rect: tuple[float, float, float, float],
    page_w: float | None,
    page_h: float | None,
    *,
    has_text: bool = False,
) -> bool:
    if style_map.get("container") == "1" or style_map.get("swimlane") == "1":
        return True
    if style_map.get("dashed") == "1" and not has_text:
        return True
    if style_map.get("selectable") == "0" or style_map.get("movable") == "0":
        return True
    if style_map.get("text") == "1":
        return True
    if page_w and page_h and rect[2] >= page_w * 0.95 and rect[3] >= page_h * 0.95:
        return True
    return rect[2] <= 4 or rect[3] <= 4


def validate_file(path: Path | str, *, check_no_yo: bool = False) -> list[Issue]:
    """Validate a .drawio file and return a list of Issue findings."""
    target = Path(path)
    issues: list[Issue] = []
    if not target.is_file():
        return [Issue("ERROR", "FILE_MISSING", str(target), None, "File does not exist.")]

    raw_text = target.read_text(encoding="utf-8", errors="replace")
    try:
        root = ET.fromstring(raw_text)
    except ET.ParseError as exc:
        return [Issue("ERROR", "XML_INVALID", target.name, None, f"XML parse error: {exc}")]

    if root.tag != "mxfile":
        issues.append(Issue("ERROR", "ROOT_TAG", target.name, None, f"Expected <mxfile>, got <{root.tag}>."))
        return issues

    compressed_attr = root.get("compressed")
    if compressed_attr is None:
        issues.append(
            Issue(
                "WARNING",
                "MISSING_COMPRESSED_ATTR",
                target.name,
                None,
                'mxfile should explicitly declare compressed="false".',
            )
        )
    elif compressed_attr.lower() == "true":
        issues.append(Issue("ERROR", "COMPRESSED_XML", target.name, None, 'mxfile must use compressed="false".'))

    if root.get("host") != "Electron":
        issues.append(
            Issue(
                "WARNING",
                "NON_NATIVE_HOST",
                target.name,
                None,
                f'mxfile host="{root.get("host") or ""}"; prefer host="Electron" for native compatibility.',
            )
        )

    diagrams = root.findall("diagram")
    if not diagrams:
        issues.append(Issue("ERROR", "NO_DIAGRAMS", target.name, None, "No <diagram> pages found."))
        return issues

    seen_diag_ids: set[str] = set()
    for d_idx, diagram in enumerate(diagrams, start=1):
        d_name = diagram.get("name") or f"page-{d_idx}"
        if "ё" in d_name or "Ё" in d_name:
            sev = "ERROR" if check_no_yo else "WARNING"
            issues.append(
                Issue(
                    sev,
                    "CYRILLIC_YO",
                    d_name,
                    None,
                    "Diagram tab name contains 'ё'/'Ё' (use 'е'/'Е' per typography rule).",  # noqa: RUF001
                )
            )
        d_id = diagram.get("id") or ""
        if not d_id or d_id in seen_diag_ids:
            issues.append(Issue("ERROR", "DIAGRAM_ID", d_name, None, f"Missing or duplicate diagram id '{d_id}'."))
        else:
            seen_diag_ids.add(d_id)
            if not _is_native_random_id(d_id):
                issues.append(
                    Issue(
                        "WARNING",
                        "NON_NATIVE_DIAGRAM_ID",
                        d_name,
                        None,
                        f"Diagram id '{d_id}' looks hand-coded; prefer random 20-char native draw.io IDs.",
                    )
                )

        model = diagram.find("mxGraphModel")
        if model is None:
            issues.append(
                Issue(
                    "ERROR",
                    "COMPRESSED_DIAGRAM",
                    d_name,
                    None,
                    "Missing <mxGraphModel>; diagram content appears compressed or empty.",
                )
            )
            continue

        graph_root = model.find("root")
        if graph_root is None:
            issues.append(Issue("ERROR", "MISSING_ROOT", d_name, None, "Missing <root> inside <mxGraphModel>."))
            continue

        page_enabled = model.get("page") == "1"
        raw_pw = model.get("pageWidth")
        raw_ph = model.get("pageHeight")
        page_w = _try_float(raw_pw) if page_enabled and raw_pw else None
        page_h = _try_float(raw_ph) if page_enabled and raw_ph else None
        if page_enabled and raw_pw and page_w is None:
            issues.append(Issue("ERROR", "INVALID_GEOMETRY", d_name, None, f"Invalid pageWidth '{raw_pw}'."))
        if page_enabled and raw_ph and page_h is None:
            issues.append(Issue("ERROR", "INVALID_GEOMETRY", d_name, None, f"Invalid pageHeight '{raw_ph}'."))

        seen_ids: set[str] = set()
        vertex_ids: set[str] = set()
        edges: list[tuple[str, ET.Element]] = []
        solid_nodes: list[tuple[str, str, tuple[float, float, float, float], str]] = []
        synthetic_ids = 0

        # Walk both direct mxCell and UserObject/object wrappers.
        all_items: list[tuple[str, str, ET.Element]] = []
        for elem in graph_root:
            if elem.tag == "mxCell":
                cid = elem.get("id") or ""
                all_items.append((cid, elem.get("value") or "", elem))
            elif elem.tag in ("UserObject", "object"):
                cid = elem.get("id") or ""
                inner = elem.find("mxCell")
                if inner is not None:
                    all_items.append((cid, elem.get("label") or inner.get("value") or "", inner))

        for cid, val, cell in all_items:
            if not cid:
                issues.append(Issue("ERROR", "EMPTY_ID", d_name, None, "Found cell without id attribute."))
                continue
            if cid in seen_ids:
                issues.append(Issue("ERROR", "DUPLICATE_ID", d_name, cid, f"Duplicate cell id '{cid}'."))
            seen_ids.add(cid)

            if cid not in ("0", "1") and not _is_native_random_id(cid):
                synthetic_ids += 1

            # Secret check
            plain_val = unescape(re.sub(r"<[^>]+>", " ", val))
            for secret_name, pat in _SECRET_PATTERNS:
                if pat.search(plain_val):
                    issues.append(
                        Issue("ERROR", "SECRET_DETECTED", d_name, cid, f"Possible {secret_name} in diagram label.")
                    )
            if _has_inline_credential(plain_val):
                issues.append(
                    Issue("ERROR", "SECRET_DETECTED", d_name, cid, "Possible Inline Credential in diagram label.")
                )

            # Russian 'ё' check
            if "ё" in plain_val or "Ё" in plain_val:
                sev = "ERROR" if check_no_yo else "WARNING"
                issues.append(
                    Issue(
                        sev,
                        "CYRILLIC_YO",
                        d_name,
                        cid,
                        "Contains 'ё'/'Ё' (use 'е'/'Е' per typography rule).",  # noqa: RUF001
                    )
                )

            if cell.get("vertex") == "1":
                vertex_ids.add(cid)
                raw_style = cell.get("style", "")
                style_map = _parse_style(raw_style)
                if re.search(r"(?:^|;)image=data:[^;]+;base64,", raw_style, re.IGNORECASE):
                    issues.append(
                        Issue(
                            "ERROR",
                            "BROKEN_IMAGE_DATA_URI",
                            d_name,
                            cid,
                            "Embedded image data URI contains ';base64,' which truncates at ';' in draw.io styles; use 'image=data:image/png,<base64_payload>;'.",
                        )
                    )
                img_url = style_map.get("image", "")
                if img_url and not img_url.lower().startswith("data:"):
                    issues.append(
                        Issue(
                            "WARNING",
                            "EXTERNAL_IMAGE",
                            d_name,
                            cid,
                            f"Image '{img_url}' is not an embedded data URI; embed images so .drawio stays self-contained.",
                        )
                    )

                geo = cell.find("mxGeometry")
                if geo is None:
                    continue
                if geo.get("relative") == "1":
                    # Relative child geometry (ports / edge-attached labels use 0..1 fractions, not pixels).
                    continue

                x = _try_float(geo.get("x"), 0.0)
                y = _try_float(geo.get("y"), 0.0)
                w = _try_float(geo.get("width"), 0.0)
                h = _try_float(geo.get("height"), 0.0)
                if x is None or y is None or w is None or h is None:
                    issues.append(
                        Issue(
                            "ERROR",
                            "INVALID_GEOMETRY",
                            d_name,
                            cid,
                            f"Non-numeric geometry attributes on cell '{cid}'.",
                        )
                    )
                    continue

                parent = cell.get("parent", "1")
                if (
                    page_enabled
                    and page_w is not None
                    and page_h is not None
                    and parent == "1"
                    and (x < -2 or y < -2 or x + w > page_w + 2 or y + h > page_h + 2)
                ):
                    issues.append(
                        Issue(
                            "ERROR",
                            "OUT_OF_BOUNDS",
                            d_name,
                            cid,
                            f"Vertex ({x:.0f},{y:.0f},{w:.0f}x{h:.0f}) exceeds page {page_w:.0f}x{page_h:.0f}.",
                        )
                    )

                # Track solid non-background, non-zone, non-empty-frame nodes for overlap checking.
                has_text = bool(plain_val.strip())
                is_empty_frame = (not has_text) and style_map.get("fillColor", "") in ("none", "")
                if (
                    not _is_background_or_zone(style_map, (x, y, w, h), page_w, page_h, has_text=has_text)
                    and not is_empty_frame
                ):
                    solid_nodes.append((cid, parent, (x, y, w, h), plain_val.strip()[:30]))

                # Text fit estimation on non-text-only boxes with positive dimensions.
                if has_text and w > 0 and h > 0 and style_map.get("text") != "1":
                    font_family = style_map.get("fontFamily")
                    if not font_family:
                        m_ff = re.search(r"font-family\s*:\s*([^;\"'<>]+)", val, re.I)
                        font_family = m_ff.group(1).split(",")[0].strip() if m_ff else "Arial"
                    base_fs = _try_float(style_map.get("fontSize"), 12.0) or 12.0
                    font_style_raw = style_map.get("fontStyle", "0")
                    font_style = int(font_style_raw) if font_style_raw.isdigit() else 0
                    base_bold = bool(font_style & 1)
                    base_italic = bool(font_style & 2)
                    spacing = _try_float(style_map.get("spacing"), 4.0) or 0.0
                    pad_left = spacing + (_try_float(style_map.get("spacingLeft"), 0.0) or 0.0)
                    pad_right = spacing + (_try_float(style_map.get("spacingRight"), 0.0) or 0.0)
                    cyl_pad = 10.0 if "cylinder" in style_map.get("shape", "") else 0.0
                    pad_top = spacing + (_try_float(style_map.get("spacingTop"), 0.0) or 0.0) + cyl_pad
                    pad_bottom = spacing + (_try_float(style_map.get("spacingBottom"), 0.0) or 0.0) + cyl_pad

                    text_lines = _extract_text_lines(val, base_fs, base_bold, base_italic)
                    if text_lines:
                        avail_w = w - pad_left - pad_right
                        avail_h = h - pad_top - pad_bottom
                        line_widths: list[tuple[float, float, float]] = []
                        for runs in text_lines:
                            lw = sum(measure_text(t, fs, font_family, bold=b, italic=it) for t, fs, b, it in runs)
                            max_fs = max(fs for _, fs, _, _ in runs)
                            max_word_w = 0.0
                            for t, fs, b, it in runs:
                                for tok in t.split():
                                    max_word_w = max(max_word_w, measure_text(tok, fs, font_family, bold=b, italic=it))
                            line_widths.append((lw, max_fs, max_word_w))

                        max_line_w = max(lw for lw, _, _ in line_widths)
                        max_token_w = max(mw for _, _, mw in line_widths)
                        if avail_w <= 0:
                            issues.append(
                                Issue(
                                    "WARNING",
                                    "TEXT_WIDTH_OVERFLOW",
                                    d_name,
                                    cid,
                                    f"Box padding leaves no usable width ({avail_w:.0f}px).",
                                )
                            )
                        elif style_map.get("whiteSpace") == "nowrap" and max_line_w > avail_w + 6:
                            issues.append(
                                Issue(
                                    "WARNING",
                                    "TEXT_WIDTH_OVERFLOW",
                                    d_name,
                                    cid,
                                    f"Nowrap text (~{max_line_w:.0f}px) exceeds box width ({avail_w:.0f}px).",
                                )
                            )
                        elif max_token_w > avail_w + 8:
                            issues.append(
                                Issue(
                                    "WARNING",
                                    "TEXT_WIDTH_OVERFLOW",
                                    d_name,
                                    cid,
                                    f"Unbreakable token (~{max_token_w:.0f}px) exceeds box width ({avail_w:.0f}px).",
                                )
                            )

                        est_wrapped_h = 0.0
                        for lw, max_fs, _ in line_widths:
                            wraps = max(1, int((lw - 1) // max(avail_w, 12.0)) + 1) if avail_w > 0 else 1
                            est_wrapped_h += wraps * max_fs * 1.22
                        if est_wrapped_h > avail_h + 14:
                            issues.append(
                                Issue(
                                    "WARNING",
                                    "TEXT_HEIGHT_OVERFLOW",
                                    d_name,
                                    cid,
                                    f"Estimated text height (~{est_wrapped_h:.0f}px) may clip inside box height ({avail_h:.0f}px).",
                                )
                            )

            elif cell.get("edge") == "1":
                edges.append((cid, cell))

        if synthetic_ids > 0:
            issues.append(
                Issue(
                    "WARNING",
                    "SYNTHETIC_IDS",
                    d_name,
                    None,
                    f"Found {synthetic_ids} non-native/hand-coded cell ID(s); prefer random 20-char prefixes (<rand20>-<n>).",
                )
            )

        # Validate edge endpoints
        for cid, cell in edges:
            src = cell.get("source")
            tgt = cell.get("target")
            geo = cell.find("mxGeometry")
            has_src_pt = geo is not None and any(p.get("as") == "sourcePoint" for p in geo.findall("mxPoint"))
            has_tgt_pt = geo is not None and any(p.get("as") == "targetPoint" for p in geo.findall("mxPoint"))
            if src is not None and src not in vertex_ids:
                issues.append(Issue("ERROR", "DANGLING_SOURCE", d_name, cid, f"Edge source '{src}' is not a vertex."))
            if tgt is not None and tgt not in vertex_ids:
                issues.append(Issue("ERROR", "DANGLING_TARGET", d_name, cid, f"Edge target '{tgt}' is not a vertex."))
            if src is None and not has_src_pt:
                issues.append(
                    Issue("ERROR", "UNANCHORED_EDGE", d_name, cid, "Edge has neither source nor sourcePoint.")
                )
            if tgt is None and not has_tgt_pt:
                issues.append(
                    Issue("ERROR", "UNANCHORED_EDGE", d_name, cid, "Edge has neither target nor targetPoint.")
                )

        # Pairwise overlap check on sibling solid nodes
        for i in range(len(solid_nodes)):
            id_a, parent_a, rect_a, lbl_a = solid_nodes[i]
            for j in range(i + 1, len(solid_nodes)):
                id_b, parent_b, rect_b, lbl_b = solid_nodes[j]
                if parent_a != parent_b:
                    continue
                if _rect_intersects(rect_a, rect_b, tol=1.5):
                    issues.append(
                        Issue(
                            "ERROR",
                            "NODE_OVERLAP",
                            d_name,
                            id_a,
                            f"Node '{lbl_a}' ({id_a}) overlaps '{lbl_b}' ({id_b}).",
                        )
                    )

    return issues


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate draw.io XML structure, geometry, text fit, and secrets.")
    parser.add_argument("files", nargs="+", type=Path, help="One or more .drawio files to validate.")
    parser.add_argument("--strict-warnings", action="store_true", help="Treat WARNING findings as errors.")
    parser.add_argument("--check-no-yo", action="store_true", help="Fail with ERROR if Russian 'ё'/'Ё' appears.")
    parser.add_argument("--json", action="store_true", help="Emit findings as JSON.")
    args = parser.parse_args(argv)

    all_results: dict[str, list[dict[str, str | None]]] = {}
    failed = False

    for file_path in args.files:
        issues = validate_file(file_path, check_no_yo=args.check_no_yo)
        all_results[str(file_path)] = [
            {"severity": i.severity, "code": i.code, "diagram": i.diagram, "cell_id": i.cell_id, "message": i.message}
            for i in issues
        ]
        bad = [i for i in issues if i.severity == "ERROR" or (args.strict_warnings and i.severity == "WARNING")]
        if bad:
            failed = True
        if not args.json:
            if not issues:
                print(f"OK: {file_path}")
            else:
                for issue in issues:
                    stream = sys.stderr if issue.severity == "ERROR" else sys.stdout
                    print(f"{file_path}: {issue.format()}", file=stream)

    if args.json:
        print(json.dumps(all_results, ensure_ascii=False, indent=2))

    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
