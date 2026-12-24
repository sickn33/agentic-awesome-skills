#!/usr/bin/env python3
"""Static XML, geometry, text-fit, and secret linter for .drawio files.

Uses only the Python standard library and drawio_kit.measure_text for font
metrics. Exits with 0 when there are no ERROR findings, or no WARNING findings
when --strict-warnings is set.
"""

from __future__ import annotations

import argparse
import itertools
import json
import math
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


@dataclass(frozen=True)
class _RoutedEdge:
    """Reconstructed piecewise-linear polyline for one edge cell."""

    cid: str
    source: str | None
    target: str | None
    pts: tuple[tuple[float, float], ...]
    segments: tuple[tuple[tuple[float, float], tuple[float, float]], ...]
    style_map: dict[str, str]
    plain_label: str
    is_lifeline: bool
    is_divider: bool


def _rect_center(rect: tuple[float, float, float, float]) -> tuple[float, float]:
    x, y, w, h = rect
    return (x + w / 2.0, y + h / 2.0)


def _point_in_rect(pt: tuple[float, float], rect: tuple[float, float, float, float]) -> bool:
    x, y, w, h = rect
    return x <= pt[0] <= x + w and y <= pt[1] <= y + h


def _point_within_rect(pt: tuple[float, float], rect: tuple[float, float, float, float], pad: float) -> bool:
    x, y, w, h = rect
    return (x - pad) <= pt[0] <= (x + w + pad) and (y - pad) <= pt[1] <= (y + h + pad)


def _dist_point_to_segment(pt: tuple[float, float], a: tuple[float, float], b: tuple[float, float]) -> float:
    px, py = pt
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    seg_sq = dx * dx + dy * dy
    if seg_sq < 1e-12:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / seg_sq))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def _dist_segment_to_segment(
    a1: tuple[float, float], a2: tuple[float, float], b1: tuple[float, float], b2: tuple[float, float]
) -> float:
    """Exact minimum Euclidean distance between two line segments."""
    if _segments_properly_cross(a1, a2, b1, b2, eps=0.0):
        return 0.0
    return min(
        _dist_point_to_segment(a1, b1, b2),
        _dist_point_to_segment(a2, b1, b2),
        _dist_point_to_segment(b1, a1, a2),
        _dist_point_to_segment(b2, a1, a2),
    )


def _dist_rect_to_segment(
    rect: tuple[float, float, float, float], a: tuple[float, float], b: tuple[float, float]
) -> float:
    """Exact minimum Euclidean distance between an axis-aligned rectangle and segment a-b."""
    rx, ry, rw, rh = rect
    if _point_in_rect(a, rect) or _point_in_rect(b, rect):
        return 0.0
    if _segment_intersects_rect_interior(a, b, rect, margin=0.0):
        return 0.0
    tl, tr, br, bl = (rx, ry), (rx + rw, ry), (rx + rw, ry + rh), (rx, ry + rh)
    return min(
        _dist_segment_to_segment(a, b, tl, tr),
        _dist_segment_to_segment(a, b, tr, br),
        _dist_segment_to_segment(a, b, br, bl),
        _dist_segment_to_segment(a, b, bl, tl),
    )


def _segments_properly_cross(
    a1: tuple[float, float],
    a2: tuple[float, float],
    b1: tuple[float, float],
    b2: tuple[float, float],
    eps: float = 1.5,
) -> bool:
    """Return True when two segments intersect strictly in the interior of both segments."""
    ax, ay = a1
    bx, by = a2
    cx, cy = b1
    dx, dy = b2
    denom = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx)
    if abs(denom) < 1e-9:
        return False
    t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / denom
    u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / denom
    if not (0.0 < t < 1.0 and 0.0 < u < 1.0):
        return False
    px, py = ax + t * (bx - ax), ay + t * (by - ay)
    eps_sq = eps * eps
    return all((px - qx) ** 2 + (py - qy) ** 2 >= eps_sq for qx, qy in ((ax, ay), (bx, by), (cx, cy), (dx, dy)))


def _segment_intersects_rect_interior(
    p1: tuple[float, float],
    p2: tuple[float, float],
    rect: tuple[float, float, float, float],
    margin: float = 2.0,
) -> bool:
    """Liang-Barsky clipping of segment p1-p2 against rect shrunk by margin."""
    rx, ry, rw, rh = rect
    if rw <= 2 * margin + 2 or rh <= 2 * margin + 2:
        return False
    x_lo, y_lo = rx + margin, ry + margin
    x_hi, y_hi = rx + rw - margin, ry + rh - margin
    px, py = p1
    dx, dy = p2[0] - px, p2[1] - py
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, px - x_lo), (dx, x_hi - px), (-dy, py - y_lo), (dy, y_hi - py)):
        if abs(p) < 1e-12:
            if q < 0:
                return False
            continue
        t = q / p
        if p < 0:
            t0 = max(t0, t)
        else:
            t1 = min(t1, t)
        if t0 > t1:
            return False
    return t0 < t1


def _anchor_on_rect(
    rect: tuple[float, float, float, float],
    fx: float | None,
    fy: float | None,
    ref: tuple[float, float],
) -> tuple[float, float]:
    """Return anchor point on rect using exit/entry fractions, or side midpoint facing ref."""
    x, y, w, h = rect
    cx, cy = x + w / 2.0, y + h / 2.0
    if fx is not None and fy is not None:
        return (x + fx * w, y + fy * h)
    rx, ry = ref
    dx, dy = rx - cx, ry - cy
    if abs(dx) >= abs(dy):
        return (x + w, cy) if dx >= 0 else (x, cy)
    return (cx, y) if dy < 0 else (cx, y + h)


def _named_geo_point(geo: ET.Element, name: str) -> tuple[float, float] | None:
    for point in geo.findall("mxPoint"):
        if point.get("as") == name:
            px = _try_float(point.get("x"))
            py = _try_float(point.get("y"))
            if px is not None and py is not None:
                return (px, py)
    return None


def _reconstruct_polyline(
    source: str | None,
    target: str | None,
    geo: ET.Element | None,
    style_map: dict[str, str],
    vertex_rects: dict[str, tuple[float, float, float, float]],
) -> tuple[tuple[float, float], ...] | None:
    """Reconstruct piecewise-linear polyline for one edge, or None if unresolvable."""
    if geo is None:
        return None

    intermediate: list[tuple[float, float]] = []
    for arr in geo.findall("Array"):
        if arr.get("as") == "points":
            for mp in arr.findall("mxPoint"):
                mx = _try_float(mp.get("x"))
                my = _try_float(mp.get("y"))
                if mx is not None and my is not None:
                    intermediate.append((mx, my))

    if source is not None and source in vertex_rects:
        rect = vertex_rects[source]
        ex = _try_float(style_map.get("exitX"))
        ey = _try_float(style_map.get("exitY"))
        ref = (
            intermediate[0]
            if intermediate
            else (_rect_center(vertex_rects[target]) if target in vertex_rects else None)
        )
        if ref is None:
            ref = _named_geo_point(geo, "sourcePoint") or _rect_center(rect)
        start = _anchor_on_rect(rect, ex, ey, ref)
    else:
        start = _named_geo_point(geo, "sourcePoint")
    if start is None:
        return None

    if target is not None and target in vertex_rects:
        rect = vertex_rects[target]
        ix = _try_float(style_map.get("entryX"))
        iy = _try_float(style_map.get("entryY"))
        ref = intermediate[-1] if intermediate else start
        end = _anchor_on_rect(rect, ix, iy, ref)
    else:
        end = _named_geo_point(geo, "targetPoint")
    if end is None:
        return None

    pts = [start, *intermediate, end]
    if len(pts) == 2:
        dx = pts[1][0] - pts[0][0]
        dy = pts[1][1] - pts[0][1]
        if style_map.get("edgeStyle") == "orthogonalEdgeStyle" and abs(dx) > 1.0 and abs(dy) > 1.0:
            ex = _try_float(style_map.get("exitX"))
            ey = _try_float(style_map.get("exitY"))
            ix = _try_float(style_map.get("entryX"))
            iy = _try_float(style_map.get("entryY"))
            x0, y0 = pts[0]
            x1, y1 = pts[1]
            exit_h = ex in (0.0, 1.0)
            exit_v = ey in (0.0, 1.0)
            entry_h = ix in (0.0, 1.0)
            entry_v = iy in (0.0, 1.0)
            if exit_h and entry_v and not exit_v and not entry_h:
                pts = [pts[0], (x1, y0), pts[1]]
            elif exit_v and entry_h and not exit_h and not entry_v:
                pts = [pts[0], (x0, y1), pts[1]]
            elif exit_h:
                mid = (x0 + x1) / 2.0
                pts = [pts[0], (mid, y0), (mid, y1), pts[1]]
            elif exit_v:
                mid = (y0 + y1) / 2.0
                pts = [pts[0], (x0, mid), (x1, mid), pts[1]]
            elif abs(dx) >= abs(dy):
                mid = (x0 + x1) / 2.0
                pts = [pts[0], (mid, y0), (mid, y1), pts[1]]
            else:
                mid = (y0 + y1) / 2.0
                pts = [pts[0], (x0, mid), (x1, mid), pts[1]]
    return tuple(pts)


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


def _hex_to_rgb(color: str) -> tuple[float, float, float] | None:
    s = color.strip().lstrip("#")
    if len(s) == 3 and re.fullmatch(r"[0-9a-fA-F]{3}", s):
        s = "".join(ch * 2 for ch in s)
    if len(s) != 6 or not re.fullmatch(r"[0-9a-fA-F]{6}", s):
        return None
    return (int(s[0:2], 16) / 255.0, int(s[2:4], 16) / 255.0, int(s[4:6], 16) / 255.0)


def _rel_luminance(rgb: tuple[float, float, float]) -> float:
    def _lin(c: float) -> float:
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (_lin(v) for v in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def _contrast_ratio(c1: str, c2: str) -> float | None:
    rgb1, rgb2 = _hex_to_rgb(c1), _hex_to_rgb(c2)
    if rgb1 is None or rgb2 is None:
        return None
    l1, l2 = _rel_luminance(rgb1), _rel_luminance(rgb2)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def validate_file(
    path: Path | str,
    *,
    check_no_yo: bool = False,
    notation: str | None = None,
    routing_checks: bool = True,
    check_z_order: bool | None = None,
    check_contrast: bool = False,
) -> list[Issue]:
    """Validate a .drawio file and return a list of Issue findings."""
    eff_z_order = routing_checks if check_z_order is None else check_z_order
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
        page_bg = model.get("background") or "#FFFFFF"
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
        edges: list[tuple[str, str, ET.Element]] = []
        solid_nodes: list[tuple[str, str, tuple[float, float, float, float], str]] = []
        all_vertex_rects: dict[str, tuple[float, float, float, float]] = {}
        container_cells: list[tuple[str, tuple[float, float, float, float], bool]] = []
        container_fills: list[tuple[str, tuple[float, float, float, float], bool, str]] = []
        label_cells: list[tuple[str, tuple[float, float, float, float], str]] = []
        z_cells: list[tuple[str, str]] = []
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
                if parent == "1":
                    all_vertex_rects[cid] = (x, y, w, h)
                if style_map.get("text") == "1" and plain_val.strip():
                    # Exclude large page headers, framed fragment badges, and zone titles from edge-label matching.
                    lbl_fs = _try_float(style_map.get("fontSize"), 12.0) or 12.0
                    has_border = style_map.get("strokeColor", "none") not in ("none", "")
                    if lbl_fs < 18.0 and not has_border:
                        label_cells.append((cid, (x, y, w, h), plain_val.strip()))
                if style_map.get("container") == "1":
                    container_cells.append((cid, (x, y, w, h), style_map.get("dashed") == "1"))
                    c_fill = style_map.get("fillColor", "")
                    if c_fill not in ("", "none"):
                        container_fills.append((cid, (x, y, w, h), style_map.get("dashed") == "1", c_fill))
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
                is_narrow_bar = (not has_text) and style_map.get("rounded") == "0" and w <= 16.0 and h >= 16.0
                is_activation_bar = notation == "sequence" and is_narrow_bar
                is_bg = _is_background_or_zone(style_map, (x, y, w, h), page_w, page_h, has_text=has_text)
                if not is_bg and not is_empty_frame and not is_activation_bar:
                    solid_nodes.append((cid, parent, (x, y, w, h), plain_val.strip()[:30]))
                if parent == "1" and cid not in ("0", "1") and style_map.get("text") != "1":
                    z_cells.append((cid, "bg" if (is_bg or is_empty_frame) else "node"))

                # Check dark-card fallback fontColor (HTML spans hide missing/black fontColor in style).
                v_fill = style_map.get("fillColor", "")
                if has_text and v_fill not in ("", "none") and style_map.get("text") != "1":
                    rgb_fill = _hex_to_rgb(v_fill)
                    if rgb_fill is not None and _rel_luminance(rgb_fill) < 0.20:
                        raw_fc = style_map.get("fontColor", "#000000")
                        fc_cr = _contrast_ratio(raw_fc, v_fill)
                        if fc_cr is not None and fc_cr < 3.0:
                            issues.append(
                                Issue(
                                    "WARNING",
                                    "DARK_FALLBACK_FONT_COLOR",
                                    d_name,
                                    cid,
                                    f"Dark vertex fillColor={v_fill} has low-contrast style fontColor={raw_fc} "
                                    f"({fc_cr:.2f}:1); set an explicit light fontColor in style.",
                                )
                            )

                if check_contrast:
                    v_stroke = style_map.get("strokeColor", "")
                    if v_stroke not in ("", "none") and (not is_bg or style_map.get("container") == "1"):
                        # Check WCAG 1.4.11 against the enclosing zone fill (if any), else page background.
                        adj_bg = page_bg
                        if style_map.get("container") != "1":
                            cx_v, cy_v = x + w / 2.0, y + h / 2.0
                            best_a: float | None = None
                            for _ccid, crect, _cdashed, cfill in container_fills:
                                if crect[0] <= cx_v <= crect[0] + crect[2] and crect[1] <= cy_v <= crect[1] + crect[3]:
                                    area = crect[2] * crect[3]
                                    if best_a is None or area < best_a:
                                        best_a = area
                                        adj_bg = cfill
                        stroke_cr = _contrast_ratio(v_stroke, adj_bg)
                        if stroke_cr is not None and stroke_cr < 3.0:
                            issues.append(
                                Issue(
                                    "WARNING",
                                    "LOW_NONTEXT_CONTRAST",
                                    d_name,
                                    cid,
                                    f"Vertex strokeColor={v_stroke} vs background={adj_bg} is {stroke_cr:.2f}:1 (< 3.0:1 WCAG 1.4.11).",
                                )
                            )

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
                edges.append((cid, val, cell))
                if cell.get("parent", "1") == "1":
                    z_cells.append((cid, "edge"))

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
        for cid, _val, cell in edges:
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

        # Geometric routing linter (edge crossings, edge-through-node, z-order)
        routed_edges: list[_RoutedEdge] = []
        for cid, val, cell in edges:
            style_map = _parse_style(cell.get("style", ""))
            plain_label = unescape(re.sub(r"<[^>]+>", " ", val)).strip()
            if check_contrast:
                e_stroke = style_map.get("strokeColor", "")
                if e_stroke not in ("", "none"):
                    ecr = _contrast_ratio(e_stroke, page_bg)
                    if ecr is not None and ecr < 3.0:
                        issues.append(
                            Issue(
                                "WARNING",
                                "LOW_NONTEXT_CONTRAST",
                                d_name,
                                cid,
                                f"Edge strokeColor={e_stroke} vs background={page_bg} is {ecr:.2f}:1 (< 3.0:1 WCAG 1.4.11).",
                            )
                        )

            pts = _reconstruct_polyline(
                cell.get("source"), cell.get("target"), cell.find("mxGeometry"), style_map, all_vertex_rects
            )
            if pts is None or len(pts) < 2:
                continue
            segs = tuple(itertools.pairwise(pts))
            arrowless_dashed = (
                style_map.get("dashed") == "1"
                and style_map.get("startArrow", "none") == "none"
                and style_map.get("endArrow", "none") == "none"
            )
            is_lifeline = (
                arrowless_dashed
                and cell.get("source") is None
                and cell.get("target") is None
                and all(abs(b[0] - a[0]) <= 1.0 for a, b in segs)
            )
            is_divider = (
                arrowless_dashed
                and cell.get("source") is None
                and cell.get("target") is None
                and all(abs(b[1] - a[1]) <= 1.0 for a, b in segs)
            )
            routed_edges.append(
                _RoutedEdge(
                    cid=cid,
                    source=cell.get("source"),
                    target=cell.get("target"),
                    pts=pts,
                    segments=segs,
                    style_map=style_map,
                    plain_label=plain_label,
                    is_lifeline=is_lifeline,
                    is_divider=is_divider,
                )
            )

        solid_frame_rects = [
            rect for _cid, rect, dashed in container_cells if not dashed and rect[2] >= 60.0 and rect[3] >= 40.0
        ]
        legend_edge_ids: set[str] = set()
        legend_rects: list[tuple[float, float, float, float]] = []
        for e in routed_edges:
            if e.source is not None or e.target is not None or len(e.pts) != 2:
                continue
            p0, p1 = e.pts[0], e.pts[-1]
            mid = ((p0[0] + p1[0]) / 2.0, (p0[1] + p1[1]) / 2.0)
            span = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
            # Legend sample arrows are short horizontal free-point arrows inside a solid legend frame.
            if abs(p1[1] - p0[1]) < 1.0 and span <= 70.0:
                matched_rects = [r for r in solid_frame_rects if _point_in_rect(mid, r)]
                if matched_rects:
                    legend_edge_ids.add(e.cid)
                    for r in matched_rects:
                        if r not in legend_rects:
                            legend_rects.append(r)

        # Also filter out legend text, zone titles, and sequence fragment headers from edge-label candidates.
        edge_label_cells = [
            (l_cid, l_rect, l_txt)
            for l_cid, l_rect, l_txt in label_cells
            if not any(_point_in_rect(_rect_center(l_rect), r) for r in legend_rects)
            and not any(
                abs(l_rect[1] - (c_rect[1] + 6.0)) <= 6.0 and _point_in_rect(_rect_center(l_rect), c_rect)
                for _c_cid, c_rect, c_dashed in container_cells
                if c_dashed
            )
            and not (notation == "sequence" and l_txt.lower().startswith(("alt ", "opt ", "loop ", "par ", "else ")))
        ]

        lifeline_xs = [e.pts[0][0] for e in routed_edges if e.is_lifeline]
        activation_bar_ids: set[str] = set()
        if lifeline_xs:
            for nid, _nparent, nrect, nlbl in solid_nodes:
                if not nlbl and nrect[2] <= 16.0 and nrect[3] >= 16.0:
                    cx = nrect[0] + nrect[2] / 2.0
                    if any(abs(cx - lx) <= 2.0 for lx in lifeline_xs):
                        activation_bar_ids.add(nid)

        routing_edges = [
            e
            for e in routed_edges
            if not e.is_lifeline and not e.is_divider and e.cid not in legend_edge_ids and len(e.pts) >= 2
        ]

        if routing_checks:
            # Flag standalone edge labels that overlap the vertical or horizontal border of a dashed zone.
            dashed_zones = [(ccid, crect) for ccid, crect, cdashed in container_cells if cdashed]
            for l_cid, l_rect, l_txt in edge_label_cells:
                lx0, ly0, lw, lh = l_rect
                lx1, ly1 = lx0 + lw, ly0 + lh
                for z_cid, (zx, zy, zw, zh) in dashed_zones:
                    zx1, zy1 = zx + zw, zy + zh
                    hits_v = (ly0 < zy1 and ly1 > zy) and ((lx0 < zx < lx1) or (lx0 < zx1 < lx1))
                    hits_h = (lx0 < zx1 and lx1 > zx) and ((ly0 < zy < ly1) or (ly0 < zy1 < ly1))
                    if hits_v or hits_h:
                        issues.append(
                            Issue(
                                "WARNING",
                                "LABEL_ON_ZONE_BORDER",
                                d_name,
                                l_cid,
                                f"Label '{l_txt[:28]}' overlaps border of zone '{z_cid}'.",
                            )
                        )
                        break

            for i in range(len(routing_edges)):
                for j in range(i + 1, len(routing_edges)):
                    e_i, e_j = routing_edges[i], routing_edges[j]
                    if (
                        e_i.source is not None
                        and e_i.target is not None
                        and e_i.source == e_j.source
                        and e_i.target == e_j.target
                    ):
                        continue
                    if any(
                        _segments_properly_cross(a1, a2, b1, b2) for a1, a2 in e_i.segments for b1, b2 in e_j.segments
                    ):
                        issues.append(
                            Issue(
                                "WARNING",
                                "EDGE_CROSSING",
                                d_name,
                                e_i.cid,
                                f"Edge '{e_i.cid}' ({e_i.plain_label[:24] or 'unlabeled'}) crosses "
                                f"edge '{e_j.cid}' ({e_j.plain_label[:24] or 'unlabeled'}).",
                            )
                        )

            for e in routing_edges:
                p_first, p_last = e.pts[0], e.pts[-1]
                for nid, nparent, nrect, nlbl in solid_nodes:
                    if nparent != "1" or nid == e.source or nid == e.target or nid in activation_bar_ids:
                        continue
                    # Only treat a node as an implicit endpoint when that edge end is unattached (source/target is None).
                    if (e.source is None and _point_within_rect(p_first, nrect, 3.0)) or (
                        e.target is None and _point_within_rect(p_last, nrect, 3.0)
                    ):
                        continue
                    if any(_segment_intersects_rect_interior(a, b, nrect, margin=2.0) for a, b in e.segments):
                        issues.append(
                            Issue(
                                "WARNING",
                                "EDGE_THROUGH_NODE",
                                d_name,
                                e.cid,
                                f"Edge '{e.cid}' passes through node '{nlbl}' ({nid}).",
                            )
                        )

        if eff_z_order:
            seen_node = seen_edge = False
            last_node_id = ""
            for z_cid, kind in z_cells:
                if kind == "bg" and (seen_edge or seen_node):
                    issues.append(
                        Issue(
                            "WARNING",
                            "Z_ORDER_VIOLATION",
                            d_name,
                            z_cid,
                            f"Background/zone frame '{z_cid}' is drawn after edges or nodes.",
                        )
                    )
                elif kind == "edge" and seen_node:
                    issues.append(
                        Issue(
                            "WARNING",
                            "Z_ORDER_VIOLATION",
                            d_name,
                            z_cid,
                            f"Edge '{z_cid}' is drawn after node '{last_node_id}'.",
                        )
                    )
                if kind == "node":
                    seen_node = True
                    last_node_id = z_cid
                elif kind == "edge":
                    seen_edge = True

        # Notation-specific checks
        if notation == "c4":
            claimed_c4: set[str] = set()
            for e in routing_edges:
                if e.plain_label:
                    continue
                best: tuple[float, str] | None = None
                for l_cid, l_rect, _l_text in edge_label_cells:
                    if l_cid in claimed_c4:
                        continue
                    dist = min(_dist_rect_to_segment(l_rect, a, b) for a, b in e.segments)
                    if dist <= 40.0 and (best is None or dist < best[0]):
                        best = (dist, l_cid)
                if best is not None:
                    claimed_c4.add(best[1])
                else:
                    issues.append(
                        Issue(
                            "WARNING",
                            "C4_UNLABELED_RELATIONSHIP",
                            d_name,
                            e.cid,
                            f"Relationship edge '{e.cid}' has no inline or nearby label.",
                        )
                    )

        if notation == "sequence":
            claimed_seq: set[str] = set()
            prev_y: float | None = None
            for e in routing_edges:
                if not e.plain_label:
                    best = None
                    for l_cid, l_rect, _l_text in edge_label_cells:
                        if l_cid in claimed_seq:
                            continue
                        dist = min(_dist_rect_to_segment(l_rect, a, b) for a, b in e.segments)
                        if dist <= 32.0 and (best is None or dist < best[0]):
                            best = (dist, l_cid)
                    if best is not None:
                        claimed_seq.add(best[1])
                    else:
                        issues.append(
                            Issue(
                                "WARNING",
                                "SEQ_UNLABELED_MESSAGE",
                                d_name,
                                e.cid,
                                f"Sequence message edge '{e.cid}' has no inline or nearby label.",
                            )
                        )
                cur_y = min(e.pts[0][1], e.pts[-1][1])
                if prev_y is not None and cur_y < prev_y - 2.0:
                    issues.append(
                        Issue(
                            "WARNING",
                            "SEQ_NON_MONOTONIC_Y",
                            d_name,
                            e.cid,
                            f"Sequence message '{e.cid}' moves upward (y={cur_y:.0f} < {prev_y:.0f}).",
                        )
                    )
                prev_y = cur_y

        if notation == "er":
            for e in routing_edges:
                start_arrow = e.style_map.get("startArrow", "none")
                end_arrow = e.style_map.get("endArrow", "none")
                if not start_arrow.startswith("ER") and not end_arrow.startswith("ER"):
                    issues.append(
                        Issue(
                            "WARNING",
                            "ER_MISSING_CARDINALITY",
                            d_name,
                            e.cid,
                            f"ER edge '{e.cid}' has no ER cardinality arrow (ERone/ERmany).",
                        )
                    )

    return issues


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate draw.io XML structure, geometry, text fit, and secrets.")
    parser.add_argument("files", nargs="+", type=Path, help="One or more .drawio files to validate.")
    parser.add_argument("--strict-warnings", action="store_true", help="Treat WARNING findings as errors.")
    parser.add_argument("--check-no-yo", action="store_true", help="Fail with ERROR if Russian 'ё'/'Ё' appears.")
    parser.add_argument(
        "--notation",
        choices=("c4", "sequence", "er"),
        default=None,
        help="Enable notation-specific checks (c4, sequence, or er).",
    )
    parser.add_argument(
        "--no-routing-checks",
        action="store_true",
        help="Skip geometric routing warnings (EDGE_CROSSING, EDGE_THROUGH_NODE, Z_ORDER_VIOLATION).",
    )
    parser.add_argument(
        "--check-contrast",
        action="store_true",
        help="Warn on non-text strokes below WCAG 1.4.11 (3.0:1) against page background.",
    )
    parser.add_argument("--json", action="store_true", help="Emit findings as JSON.")
    args = parser.parse_args(argv)

    all_results: dict[str, list[dict[str, str | None]]] = {}
    failed = False

    for file_path in args.files:
        issues = validate_file(
            file_path,
            check_no_yo=args.check_no_yo,
            notation=args.notation,
            routing_checks=not args.no_routing_checks,
            check_contrast=args.check_contrast,
        )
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
