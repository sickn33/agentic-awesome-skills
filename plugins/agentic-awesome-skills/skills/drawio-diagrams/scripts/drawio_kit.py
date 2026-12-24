#!/usr/bin/env python3
"""Standard-library builder for editable, desktop-compatible draw.io XML diagrams.

Key guarantees:
- Native Electron XML with host="Electron", compressed="false", random
  20-character diagram IDs, and cell ID prefixes (<rand20>-<n>).
- Four-layer z-order: background and zones, legend frames, edges, nodes, then
  labels and zone titles.
- TTF text metrics via Pillow when available, falling back to built-in Cyrillic
  and Montserrat fallback widths when Pillow or the exact TTF is not installed.
- Reusable build CLI supporting --build-only, --export-only, --pages,
  --embed-diagram, --no-embed-diagram, and --check-no-yo so manual edits in
  Draw.io Desktop are not overwritten on re-export.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib
import json
import math
import os
import secrets
import sys
import xml.etree.ElementTree as ET
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass
from html import escape as html_escape
from pathlib import Path

_ID_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"

# Calibrated relative widths for sans-serif fonts (fraction of font_size).
_NARROW_CHARS = set("iIl1!|.,:;'` ")
_MEDIUM_NARROW = set("fjrt()-/\\[]")
_WIDE_LATIN = set("mwMW@%&")
_WIDE_CYRILLIC_LOWER = set("шщжюмыф")
_WIDE_CYRILLIC_UPPER = set("ШЩЖЮМЫФД")

# Exact TTF candidates per family (no cross-family substitution here so fallback scaling is explicit).
_EXACT_FONT_CANDIDATES: dict[tuple[str, bool, bool], tuple[str, ...]] = {
    ("arial", False, False): ("Arial.ttf", "arial.ttf", "LiberationSans-Regular.ttf", "DejaVuSans.ttf"),
    ("arial", True, False): ("Arial Bold.ttf", "arialbd.ttf", "LiberationSans-Bold.ttf", "DejaVuSans-Bold.ttf"),
    ("arial", False, True): ("Arial Italic.ttf", "ariali.ttf", "LiberationSans-Italic.ttf", "DejaVuSans-Oblique.ttf"),
    ("arial", True, True): (
        "Arial Bold Italic.ttf",
        "arialbi.ttf",
        "LiberationSans-BoldItalic.ttf",
        "DejaVuSans-BoldOblique.ttf",
    ),
    ("montserrat", False, False): ("Montserrat-Regular.ttf", "Montserrat-Medium.ttf"),
    ("montserrat", True, False): ("Montserrat-Bold.ttf", "Montserrat-SemiBold.ttf"),
    ("montserrat", False, True): ("Montserrat-Italic.ttf",),
    ("montserrat", True, True): ("Montserrat-BoldItalic.ttf", "Montserrat-SemiBoldItalic.ttf"),
}

_FALLBACK_WIDTH_SCALE: dict[str, float] = {
    "montserrat": 1.08,
}

_OPEN_ARROWS = frozenset(
    {
        "none",
        "open",
        "openThin",
        "ERone",
        "ERmandOne",
        "ERmany",
        "ERoneToMany",
        "ERzeroToOne",
        "ERzeroToMany",
    }
)

# Sentinel: distinguishes "bg not passed" from an explicit bg=None in edge_label().
_UNSET = object()

_FONT_CACHE: dict[tuple[str, int, bool, bool], tuple[object, float] | None] = {}
_LINUX_FONT_INDEX: dict[str, Path] | None = None

PRESETS: dict[str, dict] = {
    "pastel-technical": {
        "font": "Arial",
        "background": "#FFFFFF",
        "title_color": "#12213A",
        "subtitle_color": "#56657B",
        "eyebrow_color": "#64748B",
        "grid": True,
        "grid_size": 10,
        "legend_stroke": "#7C8EA3",
        "roles": {
            "blue": {"fill": "#EFF6FF", "stroke": "#4F83DB", "accent": "#1D4ED8", "font": "#12213A"},
            "teal": {"fill": "#ECFDF5", "stroke": "#2E937C", "accent": "#0F766E", "font": "#12213A"},
            "purple": {"fill": "#F5F3FF", "stroke": "#8A6EE0", "accent": "#6D28D9", "font": "#12213A"},
            "amber": {"fill": "#FFFBEB", "stroke": "#B97A12", "accent": "#854D0E", "font": "#12213A"},
            "slate": {"fill": "#F1F5F9", "stroke": "#7C8EA3", "accent": "#334155", "font": "#12213A"},
            "zone": {
                "fill": "#F8FAFC",
                "stroke": "#7C8EA3",
                "accent": "#334155",
                "font": "#334155",
                "dashed": True,
            },
        },
        "edges": {
            "flow": {"stroke": "#64748B", "font": "#475569"},
            "blue": {"stroke": "#2563EB", "font": "#1D4ED8"},
            "teal": {"stroke": "#0F766E", "font": "#0F766E"},
            "purple": {"stroke": "#7C3AED", "font": "#6D28D9"},
            "amber": {"stroke": "#B45309", "font": "#854D0E"},
            "dash": {"stroke": "#64748B", "font": "#475569", "dashed": True},
        },
    },
    "editorial-light": {
        "font": "Arial",
        "background": "#F8F4EC",
        "title_color": "#241D2E",
        "subtitle_color": "#6C6076",
        "eyebrow_color": "#A84B42",
        "text_color": "#241D2E",
        "muted_color": "#5B5066",
        "edge_label_bg": "#F8F4EC",
        "legend_fill": "#FFFFFF",
        "legend_stroke": "#8C7D68",
        "legend_title_color": "#241D2E",
        "legend_text_color": "#3A3147",
        "legend_footnote_color": "#6C6076",
        "grid": True,
        "grid_size": 10,
        "explicit_bg_rect": True,
        "adaptive_colors": "none",
        "roles": {
            "blue": {"fill": "#EDF2F7", "stroke": "#4D729E", "accent": "#2C4D75", "font": "#241D2E"},
            "teal": {"fill": "#E8F3EE", "stroke": "#338075", "accent": "#1B5A51", "font": "#241D2E"},
            "purple": {"fill": "#F8ECE9", "stroke": "#B5584F", "accent": "#8F3B33", "font": "#241D2E"},
            "amber": {"fill": "#F8EFE0", "stroke": "#A66E1E", "accent": "#7D4E0F", "font": "#241D2E"},
            "slate": {"fill": "#FFFFFF", "stroke": "#8C7D68", "accent": "#3A3147", "font": "#241D2E"},
            "zone": {
                "fill": "#F2ECE0",
                "stroke": "#8C7D68",
                "accent": "#5B5066",
                "font": "#5B5066",
                "dashed": True,
            },
        },
        "edges": {
            "flow": {"stroke": "#6C6076", "font": "#3A3147"},
            "blue": {"stroke": "#4D729E", "font": "#2C4D75"},
            "teal": {"stroke": "#338075", "font": "#1B5A51"},
            "purple": {"stroke": "#B5584F", "font": "#8F3B33"},
            "amber": {"stroke": "#A66E1E", "font": "#7D4E0F"},
            "dash": {"stroke": "#6C6076", "font": "#5B5066", "dashed": True},
        },
    },
    "editorial-dark": {
        "font": "Arial",
        "background": "#141122",
        "title_color": "#F6F1E6",
        "subtitle_color": "#ACA3CE",
        "eyebrow_color": "#E27996",
        "text_color": "#F6F1E6",
        "muted_color": "#C5BDE2",
        "edge_label_bg": "#141122",
        "legend_fill": "#201B36",
        "legend_stroke": "#6E63A6",
        "legend_title_color": "#F6F1E6",
        "legend_text_color": "#E8E2D8",
        "legend_footnote_color": "#ACA3CE",
        "grid": True,
        "grid_size": 10,
        "explicit_bg_rect": True,
        "adaptive_colors": "none",
        "roles": {
            "blue": {"fill": "#1C243D", "stroke": "#6B8FC7", "accent": "#9EC0F2", "font": "#F6F1E6"},
            "teal": {"fill": "#172B35", "stroke": "#3FA8A0", "accent": "#7CE3DA", "font": "#F6F1E6"},
            "purple": {"fill": "#2D1E36", "stroke": "#C86A86", "accent": "#F09AB2", "font": "#F6F1E6"},
            "amber": {"fill": "#2E2524", "stroke": "#C9A14A", "accent": "#F5D684", "font": "#F6F1E6"},
            "slate": {"fill": "#201B36", "stroke": "#7569AD", "accent": "#D6CEEE", "font": "#F6F1E6"},
            "zone": {
                "fill": "#1B1633",
                "stroke": "#6E63A6",
                "accent": "#ACA3CE",
                "font": "#C5BDE2",
                "dashed": True,
            },
        },
        "edges": {
            "flow": {"stroke": "#ACA3CE", "font": "#E8E2D8"},
            "blue": {"stroke": "#7EA6E0", "font": "#9EC0F2"},
            "teal": {"stroke": "#56D4CA", "font": "#7CE3DA"},
            "purple": {"stroke": "#E27996", "font": "#F09AB2"},
            "amber": {"stroke": "#EBC25E", "font": "#F5D684"},
            "dash": {"stroke": "#ACA3CE", "font": "#C5BDE2", "dashed": True},
        },
    },
    "architecture-classic": {
        "font": "Arial",
        "background": "#FFFFFF",
        "title_color": "#1F4E78",
        "subtitle_color": "#4F6272",
        "eyebrow_color": "#4F6272",
        "grid": False,
        "grid_size": 10,
        "legend_stroke": "#7C8EA3",
        "roles": {
            "user": {"fill": "#91B601", "stroke": "#5F7A00", "font": "#1A1A1A", "font_size": 13},
            "core": {"fill": "#1F4E78", "stroke": "#16395A", "font": "#FFFFFF", "font_size": 14, "bold": True},
            "comp": {"fill": "#2F5F8C", "stroke": "#1F4E78", "font": "#FFFFFF", "font_size": 13},
            "db": {
                "fill": "#2F5F8C",
                "stroke": "#1F4E78",
                "font": "#FFFFFF",
                "font_size": 13,
                "shape": "cylinder",
            },
            "ext": {"fill": "#F2F2F2", "stroke": "#767676", "font": "#262626", "font_size": 13},
            "highlight": {"fill": "#D9E7F3", "stroke": "#1F4E78", "font": "#1F4E78", "font_size": 13},
            "note": {
                "fill": "#FFFFFF",
                "stroke": "#1F4E78",
                "font": "#1F4E78",
                "font_size": 12,
                "align": "left",
            },
            "zone": {
                "fill": "#F7F9FB",
                "stroke": "#567594",
                "font": "#1F4E78",
                "font_size": 14,
                "dashed": True,
            },
            "zone-green": {
                "fill": "#F6FAEC",
                "stroke": "#5F7A00",
                "font": "#4D6100",
                "font_size": 14,
                "dashed": True,
            },
            "zone-grey": {
                "fill": "#FAFAFA",
                "stroke": "#767676",
                "font": "#404040",
                "font_size": 14,
                "dashed": True,
            },
        },
        "edges": {
            "flow": {"stroke": "#4F6272", "font": "#404040"},
            "dash": {"stroke": "#4F6272", "font": "#404040", "dashed": True},
            "accent": {"stroke": "#5F7A00", "font": "#4D6100"},
        },
    },
    "slide-clean": {
        "font": "Montserrat",
        "background": "#FFFFFF",
        "title_color": "#111111",
        "subtitle_color": "#444444",
        "eyebrow_color": "#64748B",
        "grid": True,
        "grid_size": 4,
        "legend_stroke": "#767676",
        "roles": {
            "accent": {"fill": "#EEF8E2", "stroke": "#4F8A12", "font": "#111111", "font_size": 24},
            "card": {"fill": "#FFFFFF", "stroke": "#767676", "font": "#111111", "font_size": 24},
            "muted": {"fill": "#FAFAFA", "stroke": "#767676", "font": "#111111", "font_size": 24},
            "plain": {"fill": "none", "stroke": "none", "font": "#111111", "font_size": 24},
            "zone": {
                "fill": "#FAFAFA",
                "stroke": "#767676",
                "font": "#444444",
                "font_size": 20,
                "dashed": True,
            },
        },
        "edges": {
            "flow": {"stroke": "#444444", "font": "#444444"},
            "accent": {"stroke": "#4F8A12", "font": "#111111"},
            "dash": {"stroke": "#4F8A12", "font": "#444444", "dashed": True},
        },
    },
}


def random_id(length: int = 20) -> str:
    """Return a URL-safe random ID matching desktop draw.io's native format."""
    return "".join(secrets.choice(_ID_ALPHABET) for _ in range(length))


def deterministic_id(seed: str, length: int = 20) -> str:
    """Return a stable native draw.io-style ID derived from seed (always mixed A-Z, a-z, 0-9)."""
    if length < 3:
        raise ValueError("deterministic_id requires length >= 3")
    pools = ("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz", "0123456789")
    fixed = [
        pool[int.from_bytes(hashlib.sha256(f"{seed}:fix:{i}".encode()).digest()[:4], "big") % len(pool)]
        for i, pool in enumerate(pools)
    ]
    raw = bytearray()
    counter = 0
    while len(raw) < length - len(pools):
        raw.extend(hashlib.sha256(f"{seed}:{counter}".encode()).digest())
        counter += 1
    chars = fixed + [_ID_ALPHABET[b % len(_ID_ALPHABET)] for b in raw[: length - len(pools)]]
    order = sorted(range(length), key=lambda i: hashlib.sha256(f"{seed}:shuffle:{i}".encode()).digest())
    return "".join(chars[i] for i in order)


def _deep_merge(base: dict, override: dict) -> dict:
    """Recursively merge override into base without clobbering sibling keys."""
    for key, val in override.items():
        if key in base and isinstance(base[key], dict) and isinstance(val, dict):
            _deep_merge(base[key], val)
        else:
            base[key] = val
    return base


def load_presets(
    override_path: Path | None = None,
    *,
    include_user_config: bool = True,
) -> dict[str, dict]:
    """Load built-in presets merged with optional local user/project overrides."""
    merged = json.loads(json.dumps(PRESETS))
    candidates: list[Path] = []
    ignore_env = os.environ.get("DRAWIO_IGNORE_USER_PRESETS", "").strip().lower() in {"1", "true", "yes"}
    if include_user_config and not ignore_env:
        default_local = Path.home() / ".config/drawio-diagrams/presets.json"
        if default_local.is_file():
            candidates.append(default_local)
    if override_path is not None:
        candidates.append(Path(override_path))
    for path in candidates:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            raise ValueError(f"Presets file must contain a JSON object: {path}")
        for name, cfg in data.items():
            if name in merged and isinstance(cfg, dict):
                _deep_merge(merged[name], cfg)
            else:
                merged[name] = cfg
    return merged


def _font_search_dirs() -> tuple[Path, ...]:
    dirs: list[Path] = [
        Path("/System/Library/Fonts/Supplemental"),
        Path("/System/Library/Fonts"),
        Path("/Library/Fonts"),
        Path.home() / "Library/Fonts",
        Path("/usr/share/fonts/truetype/liberation"),
        Path("/usr/share/fonts/truetype/dejavu"),
        Path("/usr/share/fonts/truetype/msttcorefonts"),
        Path("/usr/share/fonts"),
        Path.home() / ".local/share/fonts",
    ]
    windir = os.environ.get("WINDIR")
    if windir:
        dirs.append(Path(windir) / "Fonts")
    elif sys.platform == "win32":
        dirs.append(Path(r"C:\Windows\Fonts"))
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        dirs.append(Path(local_app_data) / "Microsoft/Windows/Fonts")
    return tuple(dirs)


def _lookup_ttf_in_dirs(names: Sequence[str]) -> Path | None:
    global _LINUX_FONT_INDEX
    search_dirs = _font_search_dirs()
    for name in names:
        for base in search_dirs:
            candidate = base / name
            if candidate.is_file():
                return candidate
    # Recursive scan for nested Linux font trees (/usr/share/fonts/**, ~/.local/share/fonts/**).
    if _LINUX_FONT_INDEX is None:
        index: dict[str, Path] = {}
        for root in (Path("/usr/share/fonts"), Path.home() / ".local/share/fonts"):
            if root.is_dir():
                for ttf in root.rglob("*.ttf"):
                    index.setdefault(ttf.name.lower(), ttf)
        _LINUX_FONT_INDEX = index
    for name in names:
        hit = _LINUX_FONT_INDEX.get(name.lower())
        if hit is not None and hit.is_file():
            return hit
    return None


def _find_ttf(font_family: str, bold: bool, italic: bool) -> tuple[Path, float] | None:
    """Return (ttf_path, width_scale_factor). Applies compensation when falling back to Arial."""
    fam = font_family.strip().lower()
    exact_names = _EXACT_FONT_CANDIDATES.get((fam, bold, italic))
    if exact_names:
        hit = _lookup_ttf_in_dirs(exact_names)
        if hit is not None:
            return hit, 1.0
    # Fallback to Arial/Liberation with family-specific width scale factor so wider fonts aren't underestimated.
    fallback_hit = _lookup_ttf_in_dirs(_EXACT_FONT_CANDIDATES[("arial", bold, italic)])
    if fallback_hit is not None:
        scale = _FALLBACK_WIDTH_SCALE.get(fam, 1.0)
        return fallback_hit, scale
    return None


def _load_pil_font(font_family: str, font_size: int, bold: bool, italic: bool) -> tuple[object, float] | None:
    px_size = max(1, font_size)
    cache_key = (font_family.strip().lower(), px_size, bold, italic)
    if cache_key in _FONT_CACHE:
        return _FONT_CACHE[cache_key]
    loaded: tuple[object, float] | None = None
    try:
        from PIL import ImageFont  # type: ignore

        found = _find_ttf(font_family, bold, italic)
        if found is not None:
            ttf, width_scale = found
            loaded = (ImageFont.truetype(str(ttf), px_size), width_scale)
    except (ImportError, OSError, ValueError):
        loaded = None
    _FONT_CACHE[cache_key] = loaded
    return loaded


def _heuristic_width(text: str, font_size: float, font_family: str, bold: bool, italic: bool) -> float:
    total = 0.0
    for ch in text:
        code = ord(ch)
        if ch in _NARROW_CHARS:
            w = 0.31
        elif ch in _MEDIUM_NARROW:
            w = 0.42
        elif ch in _WIDE_LATIN:
            w = 0.88
        elif ch in _WIDE_CYRILLIC_LOWER:
            w = 0.82
        elif ch in _WIDE_CYRILLIC_UPPER:
            w = 0.94
        elif 0x0400 <= code <= 0x04FF:
            w = 0.74 if ch.isupper() else 0.61
        elif ch.isupper():
            w = 0.69
        else:
            w = 0.56
        total += w
    scale = 1.0
    if bold:
        scale *= 1.08
    if italic:
        scale *= 1.02
    if "montserrat" in font_family.strip().lower():
        scale *= 1.08
    return total * max(font_size, 1.0) * scale


def measure_text(
    text: str,
    font_size: float = 14,
    font_family: str = "Arial",
    bold: bool = False,
    italic: bool = False,
) -> float:
    """Measure rendered single-line width in px (Pillow TTF when available, stdlib fallback otherwise)."""
    if not text or font_size <= 0:
        return 0.0
    loaded = _load_pil_font(font_family, max(1, round(font_size)), bold, italic)
    if loaded is not None:
        pil_font, width_scale = loaded
        return float(pil_font.getlength(text)) * width_scale
    return _heuristic_width(text, font_size, font_family, bold, italic)


def using_pillow_metrics(font_family: str = "Arial") -> bool:
    """Return True if Pillow TTF metrics are active for the given font family."""
    return _load_pil_font(font_family, 14, False, False) is not None


@dataclass(frozen=True)
class Rect:
    x: float
    y: float
    w: float
    h: float

    @property
    def left(self) -> float:
        return self.x

    @property
    def right(self) -> float:
        return self.x + self.w

    @property
    def top(self) -> float:
        return self.y

    @property
    def bottom(self) -> float:
        return self.y + self.h

    @property
    def cx(self) -> float:
        return self.x + self.w / 2.0

    @property
    def cy(self) -> float:
        return self.y + self.h / 2.0


def _fmt_num(val: float) -> str:
    return str(round(val)) if abs(val - round(val)) < 1e-6 else f"{val:.2f}".rstrip("0").rstrip(".")


def _normalize_lines(value: str | Sequence[str]) -> list[str]:
    if isinstance(value, str):
        return value.split("\n") if value else []
    lines: list[str] = []
    for item in value:
        lines.extend(str(item).split("\n"))
    return lines


def _greedy_wrap(line: str, avail_w: float, font_size: float, font_family: str, bold: bool, italic: bool) -> list[str]:
    words = line.split()
    if not words:
        return [""]
    out: list[str] = []
    cur = words[0]
    for word in words[1:]:
        candidate = f"{cur} {word}"
        if measure_text(candidate, font_size, font_family, bold=bold, italic=italic) <= avail_w:
            cur = candidate
        else:
            out.append(cur)
            cur = word
    out.append(cur)
    return out


def auto_size_box(
    text: str | Sequence[str],
    *,
    font_size: float = 13,
    font_family: str = "Arial",
    bold: bool = False,
    italic: bool = False,
    padding_x: float = 14,
    padding_y: float = 10,
    line_height: float = 1.25,
    min_w: float = 100,
    min_h: float = 44,
    max_w: float | None = None,
    grid: int = 10,
) -> tuple[int, int]:
    """Return grid-snapped (w, h) that fits text, optionally word-wrapped to max_w."""
    lines = _normalize_lines(text)
    if max_w is not None and lines and max_w > 2 * padding_x:
        avail = max_w - 2 * padding_x
        lines = [
            wrapped for line in lines for wrapped in _greedy_wrap(line, avail, font_size, font_family, bold, italic)
        ]
    content_w = (
        max(measure_text(line, font_size, font_family, bold=bold, italic=italic) for line in lines) if lines else 0.0
    )
    content_h = len(lines) * font_size * line_height
    w = max(min_w, content_w + 2 * padding_x)
    h = max(min_h, content_h + 2 * padding_y)
    if grid > 1:
        w = math.ceil(w / grid) * grid
        h = math.ceil(h / grid) * grid
        return int(w), int(h)
    return math.ceil(w), math.ceil(h)


class DiagramPage:
    """Single draw.io page with strict 4-layer z-order and native random IDs."""

    def __init__(
        self,
        name: str,
        preset: str = "pastel-technical",
        *,
        width: float | None = 800,
        height: float | None = 900,
        page: bool = True,
        grid: bool | None = None,
        grid_size: int | None = None,
        background: str | None = None,
        explicit_bg_rect: bool | None = None,
        presets_override: Path | None = None,
        include_user_config: bool = True,
        check_bounds: bool = True,
        check_text_fit: bool = True,
        id_seed: str | None = None,
    ) -> None:
        all_presets = load_presets(presets_override, include_user_config=include_user_config)
        if preset not in all_presets:
            raise KeyError(f"Unknown preset '{preset}'. Available: {', '.join(sorted(all_presets))}")
        self.preset_name = preset
        self.preset = all_presets[preset]
        self.name = name
        if id_seed:
            self.diagram_id = deterministic_id(f"{id_seed}:diagram:{name}")
            self.prefix = deterministic_id(f"{id_seed}:prefix:{name}")
        else:
            self.diagram_id = random_id(20)
            self.prefix = random_id(20)
        self.font = self.preset.get("font", "Arial")
        self.background = background or self.preset.get("background", "#FFFFFF")
        self.page = page
        self.width = width
        self.height = height
        self.grid = self.preset.get("grid", True) if grid is None else grid
        self.grid_size = self.preset.get("grid_size", 10) if grid_size is None else grid_size
        self.check_bounds = check_bounds and page and width is not None and height is not None
        self.check_text_fit = check_text_fit

        self._seq = 0
        self._bg_cells: list[ET.Element] = []
        self._bg_frame_cells: list[ET.Element] = []
        self._edge_cells: list[ET.Element] = []
        self._node_cells: list[ET.Element] = []
        self._label_cells: list[ET.Element] = []
        self.rects: dict[str, Rect] = {}
        self._zone_fills: list[tuple[Rect, str]] = []

        if explicit_bg_rect is None:
            raw = self.preset.get("explicit_bg_rect", False)
            explicit_bg_rect = raw if isinstance(raw, bool) else False
        if explicit_bg_rect and width is not None and height is not None:
            self._append_vertex(
                "",
                0,
                0,
                width,
                height,
                f"rounded=0;fillColor={self.background};strokeColor=none;movable=0;resizable=0;"
                f"selectable=0;connectable=0;pointerEvents=0;deletable=0;editable=0;",
                layer="bg",
                record_rect=False,
            )

        preset_bg = self.preset.get("background", "#FFFFFF")
        preset_lbl_bg = self.preset.get("edge_label_bg")
        if background is not None and (preset_lbl_bg is None or preset_lbl_bg == preset_bg):
            self.edge_label_bg = self.background
        elif preset_lbl_bg is not None:
            self.edge_label_bg = preset_lbl_bg
        else:
            self.edge_label_bg = self.background

    def _next_id(self) -> str:
        self._seq += 1
        return f"{self.prefix}-{self._seq}"

    def _rekey_ids(self, new_diagram_id: str, new_prefix: str) -> None:
        """Swap diagram_id and cell prefix in place across all cells and stored rects."""
        old_prefix = self.prefix
        self.diagram_id = new_diagram_id
        self.prefix = new_prefix
        old_tag, new_tag = f"{old_prefix}-", f"{new_prefix}-"

        def _swap(value: str) -> str:
            return new_tag + value[len(old_tag) :] if value.startswith(old_tag) else value

        for bucket in (
            self._bg_cells,
            self._bg_frame_cells,
            self._edge_cells,
            self._node_cells,
            self._label_cells,
        ):
            for cell in bucket:
                cid = cell.get("id")
                if cid is not None:
                    cell.set("id", _swap(cid))
                for attr in ("source", "target", "parent"):
                    ref = cell.get(attr)
                    if ref is not None:
                        cell.set(attr, _swap(ref))
        self.rects = {_swap(key): rect for key, rect in self.rects.items()}

    def _role_cfg(self, role: str, *, required: bool = True) -> dict:
        roles = self.preset.get("roles") or {}
        if role in roles:
            return roles[role]
        if required:
            raise KeyError(
                f"Unknown role '{role}' in preset '{self.preset_name}'. Available: {', '.join(sorted(roles))}"
            )
        return {}

    def _assert_bounds(self, label: str, x: float, y: float, w: float, h: float) -> None:
        if not self.check_bounds:
            return
        assert self.width is not None and self.height is not None
        if x < -0.5 or y < -0.5 or x + w > self.width + 0.5 or y + h > self.height + 0.5:
            raise ValueError(
                f"Out of canvas bounds in '{self.name}' for '{label}': "
                f"rect=({x}, {y}, {w}, {h}), canvas=({self.width}, {self.height})"
            )

    def _assert_fit(
        self,
        lines: Sequence[str],
        w: float,
        h: float,
        font_size: float,
        bold: bool,
        italic: bool,
        padding_x: float,
        padding_y: float,
        line_height: float = 1.25,
        context: str = "",
        width_slack: float = 2.0,
    ) -> None:
        if not self.check_text_fit or not lines:
            return
        avail_w = w - 2 * padding_x
        avail_h = h - 2 * padding_y
        max_w = max(measure_text(line, font_size, self.font, bold=bold, italic=italic) for line in lines)
        need_h = len(lines) * font_size * line_height
        if max_w > avail_w + width_slack:
            raise ValueError(
                f"Text width overflow in '{self.name}' ({context}): "
                f"max_line={max_w:.1f}px > avail={avail_w:.1f}px for {lines!r}"
            )
        if need_h > avail_h + 6:
            raise ValueError(
                f"Text height overflow in '{self.name}' ({context}): "
                f"need_h={need_h:.1f}px > avail={avail_h:.1f}px for {lines!r}"
            )

    def _append_vertex(
        self,
        value: str,
        x: float,
        y: float,
        w: float,
        h: float,
        style: str,
        *,
        layer: str = "nodes",
        record_rect: bool = True,
    ) -> str:
        cid = self._next_id()
        cell = ET.Element(
            "mxCell",
            {"id": cid, "value": value, "style": style, "vertex": "1", "parent": "1"},
        )
        ET.SubElement(
            cell,
            "mxGeometry",
            {"x": _fmt_num(x), "y": _fmt_num(y), "width": _fmt_num(w), "height": _fmt_num(h), "as": "geometry"},
        )
        target_list = {
            "bg": self._bg_cells,
            "bg_frame": self._bg_frame_cells,
            "edges": self._edge_cells,
            "nodes": self._node_cells,
            "labels": self._label_cells,
        }[layer]
        target_list.append(cell)
        if record_rect:
            self.rects[cid] = Rect(x, y, w, h)
        return cid

    def rect(self, cid: str) -> Rect:
        """Return stored geometry Rect for a previously added vertex ID."""
        return self.rects[cid]

    def header(
        self,
        title: str,
        subtitle: str = "",
        eyebrow: str = "",
        *,
        x: float = 30,
        y: float = 16,
        w: float | None = None,
    ) -> None:
        """Add a clean top header block (eyebrow optional, title, optional factual subtitle)."""
        width = w if w is not None else ((self.width - 2 * x) if self.width else 740)
        title_color = self.preset.get("title_color", "#12213A")
        subtitle_color = self.preset.get("subtitle_color", "#56657B")
        eyebrow_color = self.preset.get("eyebrow_color", "#64748B")
        cur_y = y
        if eyebrow:
            self.text(x, cur_y, width, 18, eyebrow, font_size=12, color=eyebrow_color, bold=True, align="left")
            cur_y += 22
        self.text(x, cur_y, width, 38, title, font_size=26, color=title_color, bold=True, align="left")
        cur_y += 40
        if subtitle:
            self.text(x, cur_y, width, 26, subtitle, font_size=15, color=subtitle_color, align="left")

    def card(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        title: str | Sequence[str],
        body: str | Sequence[str],
        *,
        role: str = "blue",
        title_size: int = 19,
        body_size: int = 15,
        padding: int = 16,
        radius: int = 12,
        stroke_width: float = 1.4,
        extra: str = "",
    ) -> str:
        """Add a pastel-technical two-tier card (accent heading + body lines)."""
        cfg = self._role_cfg(role, required=True)
        fill = cfg["fill"]
        stroke = cfg["stroke"]
        default_text_color = self.preset.get("text_color", "#12213A")
        accent = cfg.get("accent", cfg.get("font", default_text_color))
        font_color = cfg.get("font", default_text_color)
        title_lines = _normalize_lines(title)
        body_lines = _normalize_lines(body)
        title_label = " ".join(title_lines) or role

        self._assert_bounds(title_label, x, y, w, h)
        if self.check_text_fit:
            avail_w = w - 2 * padding
            if title_lines:
                t_w = max(measure_text(line, title_size, self.font, bold=True) for line in title_lines)
                if t_w > avail_w + 2:
                    raise ValueError(
                        f"Card title overflow in '{self.name}': '{title_label}' ({t_w:.1f}px > {avail_w:.1f}px)"
                    )
            if body_lines:
                b_w = max(measure_text(line, body_size, self.font) for line in body_lines)
                if b_w > avail_w + 2:
                    raise ValueError(
                        f"Card body overflow in '{self.name}' ({title_label}): "
                        f"{b_w:.1f}px > {avail_w:.1f}px for {body_lines!r}"
                    )
            need_h = len(title_lines) * title_size * 1.25 + (8 if title_lines and body_lines else 0)
            need_h += len(body_lines) * body_size * 1.28
            if need_h > (h - 2 * padding) + 8:
                raise ValueError(
                    f"Card height overflow in '{self.name}' ({title_label}): "
                    f"need {need_h:.1f}px > avail {h - 2 * padding:.1f}px"
                )

        title_html = "<br>".join(html_escape(line) for line in title_lines)
        body_html = "<br>".join(html_escape(line) for line in body_lines)
        value = (
            f'<div style="font-family:{self.font};color:{font_color};font-size:{body_size}px;line-height:1.25;">'
            f'<div style="font-size:{title_size}px;font-weight:bold;color:{accent};margin-bottom:6px;">'
            f"{title_html}</div>{body_html}</div>"
        )
        style = (
            f"rounded=1;arcSize={radius};absoluteArcSize=1;html=1;whiteSpace=wrap;overflow=hidden;"
            f"fontFamily={self.font};fontColor={font_color};fillColor={fill};strokeColor={stroke};"
            f"strokeWidth={_fmt_num(stroke_width)};align=left;verticalAlign=middle;spacing={padding};shadow=0;{extra}"
        )
        return self._append_vertex(value, x, y, w, h, style, layer="nodes")

    def box(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        text: str | Sequence[str],
        *,
        role: str = "core",
        shape: str | None = None,
        font_size: int | None = None,
        bold: bool | None = None,
        align: str | None = None,
        padding: int = 8,
        radius: int = 8,
        stroke_width: float = 1.6,
        fill: str | None = None,
        stroke: str | None = None,
        color: str | None = None,
        line_height: float = 1.22,
        extra: str = "",
    ) -> str:
        """Add a standard diagram node (rounded box, cylinder3 database, or bus bar)."""
        cfg = self._role_cfg(role, required=False)
        lines = _normalize_lines(text)
        eff_shape = shape or cfg.get("shape", "rect")
        eff_fs = font_size if font_size is not None else int(cfg.get("font_size", 13))
        eff_bold = bold if bold is not None else bool(cfg.get("bold", False))
        eff_align = align or cfg.get("align", "center")
        if cfg:
            fallback_fill, fallback_stroke, fallback_font = "#FFFFFF", "#475569", "#111111"
        else:
            fallback_fill = self.preset.get("legend_fill", "#FFFFFF")
            fallback_stroke = self.preset.get("legend_stroke", "#475569")
            fallback_font = self.preset.get("text_color", "#111111")
        eff_fill = fill if fill is not None else cfg.get("fill", fallback_fill)
        eff_stroke = stroke if stroke is not None else cfg.get("stroke", fallback_stroke)
        eff_color = color if color is not None else cfg.get("font", fallback_font)

        self._assert_bounds(" ".join(lines)[:40] or role, x, y, w, h)
        pad_y = padding + (12 if eff_shape == "cylinder" else 0)
        self._assert_fit(
            lines,
            w,
            h,
            eff_fs,
            bold=eff_bold,
            italic=False,
            padding_x=padding,
            padding_y=pad_y,
            line_height=line_height,
            context=f"box:{role}",
        )

        if lines:
            value = (
                f'<div style="line-height:{line_height};">'
                + "<br>".join(html_escape(line) for line in lines)
                + "</div>"
            )
        else:
            value = ""

        if eff_shape == "cylinder":
            shape_style = "shape=cylinder3;boundedLbl=1;size=9;"
        else:
            rounded = 1 if radius > 0 else 0
            shape_style = f"rounded={rounded};arcSize={radius};absoluteArcSize=1;"

        style = (
            f"{shape_style}html=1;whiteSpace=wrap;overflow=hidden;fontFamily={self.font};"
            f"fontSize={eff_fs};fontStyle={int(eff_bold)};fontColor={eff_color};"
            f"fillColor={eff_fill};strokeColor={eff_stroke};strokeWidth={_fmt_num(stroke_width)};"
            f"align={eff_align};verticalAlign=middle;spacing={padding};shadow=0;{extra}"
        )
        return self._append_vertex(value, x, y, w, h, style, layer="nodes")

    def bus(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        label: str | Sequence[str],
        *,
        role: str = "comp",
        **kwargs,
    ) -> str:
        """Add an elongated broker / message bus bar."""
        return self.box(x, y, w, h, label, role=role, shape="rect", **kwargs)

    def zone(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        title: str,
        *,
        role: str = "zone",
        font_size: int | None = None,
        radius: int = 8,
        dashed: bool | None = None,
    ) -> str:
        """Add a grouping zone on the background layer with its title painted last on top."""
        cfg = self._role_cfg(role, required=True)
        fill = cfg["fill"]
        stroke = cfg["stroke"]
        font_color = cfg.get("font", "#1F4E78")
        eff_fs = font_size if font_size is not None else int(cfg.get("font_size", 14))
        eff_dashed = cfg.get("dashed", True) if dashed is None else dashed
        self._assert_bounds(f"zone:{title}", x, y, w, h)

        dash_part = "dashed=1;dashPattern=4 4;" if eff_dashed else ""
        style = (
            f"rounded=1;arcSize={radius};absoluteArcSize=1;html=1;whiteSpace=wrap;container=1;"
            f"fillColor={fill};strokeColor={stroke};strokeWidth=1.4;{dash_part}"
            f"shadow=0;"
        )
        zid = self._append_vertex("", x, y, w, h, style, layer="bg")
        if fill not in ("none", ""):
            self._zone_fills.append((Rect(x, y, w, h), fill))

        if title:
            title_w = measure_text(title, eff_fs, self.font, bold=True)
            max_title_w = max(20.0, w - 16)
            if self.check_text_fit and title_w > max_title_w + 2:
                raise ValueError(
                    f"Zone title overflow in '{self.name}': '{title}' ({title_w:.1f}px > {max_title_w:.1f}px)"
                )
            tw = min(max_title_w, title_w + 20)
            tx = x + (w - tw) / 2.0
            self.text(
                tx,
                y + 6,
                tw,
                eff_fs + 8,
                title,
                font_size=eff_fs,
                color=font_color,
                bold=True,
                italic=False,
                align="center",
                bg=fill,
                layer="labels",
            )
        return zid

    def text(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        text: str | Sequence[str],
        *,
        font_size: int = 13,
        color: str | None = None,
        bold: bool = False,
        italic: bool = False,
        align: str = "left",
        bg: str | None = None,
        layer: str = "labels",
        check_bounds: bool = True,
        extra: str = "",
    ) -> str:
        """Add a borderless text label or annotation."""
        eff_color = color if color is not None else self.preset.get("text_color", "#334155")
        lines = _normalize_lines(text)
        if check_bounds:
            self._assert_bounds(" ".join(lines)[:40] or "text", x, y, w, h)
        value = "<br>".join(html_escape(line) for line in lines)
        font_style = (1 if bold else 0) + (2 if italic else 0)
        fill_part = f"fillColor={bg};" if bg else "fillColor=none;"
        stroke_part = "" if "strokeColor=" in extra else "strokeColor=none;"
        style = (
            f"text;html=1;whiteSpace=wrap;fontFamily={self.font};fontSize={font_size};"
            f"fontColor={eff_color};fontStyle={font_style};align={align};verticalAlign=middle;"
            f"spacing=0;{fill_part}{stroke_part}shadow=0;{extra}"
        )
        return self._append_vertex(value, x, y, w, h, style, layer=layer, record_rect=False)

    def _bg_at(self, x: float, y: float) -> str:
        """Return the fill color of the innermost tinted zone containing (x, y), else edge_label_bg."""
        best_area: float | None = None
        best_fill: str | None = None
        for zrect, zfill in self._zone_fills:
            if zrect.left <= x <= zrect.right and zrect.top <= y <= zrect.bottom:
                area = zrect.w * zrect.h
                if best_area is None or area < best_area:
                    best_area = area
                    best_fill = zfill
        return best_fill if best_fill is not None else self.edge_label_bg

    def edge_label(
        self,
        lines: str | Sequence[str],
        cx: float,
        y_line: float,
        *,
        side: str = "above",
        color: str | None = None,
        font_size: int = 12,
        italic: bool = True,
        bold: bool = False,
        bg: str | object | None = _UNSET,
        x: float | None = None,
        pad_y: int = 4,
        pad_x: int = 9,
    ) -> str:
        """Place a clean opaque-backed label beside a straight edge segment."""
        norm = _normalize_lines(lines)
        if not norm:
            raise ValueError("edge_label requires non-empty text.")
        eff_color = color if color is not None else self.preset.get("muted_color", "#404040")
        eff_pad_y = max(0, int(pad_y))
        eff_pad_x = max(0, int(pad_x))
        lh = round(font_size * 1.28)
        h = len(norm) * lh + 2 * eff_pad_y
        w = max(measure_text(line, font_size, self.font, bold=bold, italic=italic) for line in norm) + 2 * eff_pad_x
        if side == "above":
            y = y_line - h - 4
        elif side == "below":
            y = y_line + 4
        else:
            y = y_line - h / 2.0
        lx = (cx - w / 2.0) if x is None else x
        if bg is _UNSET:
            eff_bg: str | None = self._bg_at(lx + w / 2.0, y + h / 2.0)
        else:
            if bg is not None and not isinstance(bg, str):
                raise TypeError(f"edge_label bg must be str or None, got {type(bg).__name__}")
            eff_bg = bg
        return self.text(
            lx,
            y,
            w,
            h,
            norm,
            font_size=font_size,
            color=eff_color,
            bold=bold,
            italic=italic,
            align="center" if x is None else "left",
            bg=eff_bg,
            layer="labels",
        )

    def edge(
        self,
        source: str | None = None,
        target: str | None = None,
        *,
        label: str | Sequence[str] = "",
        points: Sequence[tuple[float, float]] = (),
        kind: str = "flow",
        start: str = "none",
        end: str = "block",
        dashed: bool | None = None,
        exit_port: tuple[float, float] | None = None,
        entry_port: tuple[float, float] | None = None,
        stroke_width: float = 2.0,
        font_size: int = 12,
        italic: bool = False,
        stroke: str | None = None,
        font_color: str | None = None,
        label_bg: str | None = None,
        label_padding: tuple[int, int] | None = (5, 8),
        arc_size: int = 12,
        extra: str = "",
    ) -> str:
        """Add an orthogonal rounded edge on the edges layer."""
        if source is not None and not source:
            raise ValueError("Edge source must be None or a non-empty cell ID.")
        if target is not None and not target:
            raise ValueError("Edge target must be None or a non-empty cell ID.")

        edges_cfg = self.preset.get("edges") or {}
        cfg = edges_cfg.get(kind, edges_cfg.get("flow", {}))
        eff_stroke = stroke or cfg.get("stroke", "#4F6272")
        eff_font = font_color or cfg.get("font", "#404040")
        eff_dashed = cfg.get("dashed", False) if dashed is None else dashed
        if label_bg is not None:
            eff_label_bg = "none" if label_bg == "" else label_bg
        elif self._zone_fills:
            sample_pt: tuple[float, float] | None = None
            if points:
                p_mid = points[len(points) // 2]
                if len(points) >= 2:
                    p_prev = points[len(points) // 2 - 1]
                    sample_pt = ((p_prev[0] + p_mid[0]) / 2.0, (p_prev[1] + p_mid[1]) / 2.0)
                else:
                    sample_pt = p_mid
            elif source in self.rects and target in self.rects:
                sr, tr = self.rects[source], self.rects[target]
                sx = sr.left + exit_port[0] * sr.w if exit_port is not None else sr.cx
                sy = sr.top + exit_port[1] * sr.h if exit_port is not None else sr.cy
                tx = tr.left + entry_port[0] * tr.w if entry_port is not None else tr.cx
                ty = tr.top + entry_port[1] * tr.h if entry_port is not None else tr.cy
                sample_pt = ((sx + tx) / 2.0, (sy + ty) / 2.0)
            eff_label_bg = self._bg_at(*sample_pt) if sample_pt is not None else self.edge_label_bg
        else:
            eff_label_bg = self.edge_label_bg

        parts = [
            "edgeStyle=orthogonalEdgeStyle",
            "rounded=1",
            f"arcSize={arc_size}",
            "orthogonalLoop=1",
            "jettySize=auto",
            "html=1",
            f"fontFamily={self.font}",
            f"fontSize={font_size}",
            f"fontStyle={2 if italic else 0}",
            f"strokeColor={eff_stroke}",
            f"fontColor={eff_font}",
            f"strokeWidth={_fmt_num(stroke_width)}",
            f"endArrow={end}",
            f"endFill={0 if end in _OPEN_ARROWS else 1}",
            f"startArrow={start}",
            f"startFill={0 if start in _OPEN_ARROWS else 1}",
        ]
        if "endSize=" not in extra:
            parts.append("endSize=8")
        if "startSize=" not in extra:
            parts.append("startSize=8")
        parts.append(f"labelBackgroundColor={eff_label_bg}")
        if eff_dashed:
            parts.extend(["dashed=1", "dashPattern=6 4"])
        if exit_port is not None:
            parts.extend([f"exitX={exit_port[0]}", f"exitY={exit_port[1]}", "exitDx=0", "exitDy=0", "exitPerimeter=0"])
        if entry_port is not None:
            parts.extend(
                [f"entryX={entry_port[0]}", f"entryY={entry_port[1]}", "entryDx=0", "entryDy=0", "entryPerimeter=0"]
            )
        style = ";".join(parts) + ";" + extra

        norm_label = _normalize_lines(label) if label else []
        inner_label = "<br>".join(html_escape(line) for line in norm_label)
        if inner_label and label_padding is not None:
            if len(label_padding) != 2:
                raise ValueError(f"label_padding must be a (pad_y, pad_x) pair, got {label_padding!r}")
            py, px = max(0, int(label_padding[0])), max(0, int(label_padding[1]))
            value = f'<div style="padding:{py}px {px}px;">{inner_label}</div>' if (py > 0 or px > 0) else inner_label
        else:
            value = inner_label

        cid = self._next_id()
        attrs = {"id": cid, "value": value, "style": style, "edge": "1", "parent": "1"}
        if source is not None:
            attrs["source"] = source
        if target is not None:
            attrs["target"] = target
        cell = ET.Element("mxCell", attrs)
        geo = ET.SubElement(cell, "mxGeometry", {"relative": "1", "as": "geometry"})

        mids = list(points)
        if source is None:
            if not mids:
                raise ValueError("Edge without source requires points[0] as sourcePoint")
            p0 = mids.pop(0)
            ET.SubElement(geo, "mxPoint", {"x": _fmt_num(p0[0]), "y": _fmt_num(p0[1]), "as": "sourcePoint"})
        if target is None:
            if not mids:
                raise ValueError("Edge without target requires points[-1] as targetPoint")
            pn = mids.pop()
            ET.SubElement(geo, "mxPoint", {"x": _fmt_num(pn[0]), "y": _fmt_num(pn[1]), "as": "targetPoint"})
        if mids:
            arr = ET.SubElement(geo, "Array", {"as": "points"})
            for px, py in mids:
                ET.SubElement(arr, "mxPoint", {"x": _fmt_num(px), "y": _fmt_num(py)})

        self._edge_cells.append(cell)
        return cid

    def corridor_route(
        self,
        source: str,
        target: str,
        *,
        corridor_x: float | None = None,
        corridor_y: float | None = None,
        exit_port: tuple[float, float] | None = None,
        entry_port: tuple[float, float] | None = None,
        **edge_kwargs,
    ) -> str:
        """Route source -> target orthogonally through one explicit vertical or horizontal corridor."""
        if (corridor_x is None) == (corridor_y is None):
            raise ValueError("corridor_route requires exactly one of corridor_x or corridor_y")
        sr = self.rect(source)
        tr = self.rect(target)
        if corridor_y is not None:
            cy = float(corridor_y)
            if exit_port is None:
                exit_port = (0.5, 1.0) if cy >= sr.cy else (0.5, 0.0)
            if entry_port is None:
                entry_port = (0.5, 0.0) if cy <= tr.cy else (0.5, 1.0)
            sx = sr.left + exit_port[0] * sr.w
            tx = tr.left + entry_port[0] * tr.w
            points = ((sx, cy), (tx, cy))
        else:
            assert corridor_x is not None
            cx = float(corridor_x)
            if exit_port is None:
                exit_port = (1.0, 0.5) if cx >= sr.cx else (0.0, 0.5)
            if entry_port is None:
                entry_port = (0.0, 0.5) if cx <= tr.cx else (1.0, 0.5)
            sy = sr.top + exit_port[1] * sr.h
            ty = tr.top + entry_port[1] * tr.h
            points = ((cx, sy), (cx, ty))
        return self.edge(source, target, exit_port=exit_port, entry_port=entry_port, points=points, **edge_kwargs)

    def fan_out(
        self,
        source: str,
        targets: Sequence[str],
        *,
        direction: str = "right",
        corridor_offset: float = 28.0,
        lane_gap: float = 14.0,
        kind: str = "flow",
        labels: Sequence[str] | None = None,
        **edge_kwargs,
    ) -> list[str]:
        """Fan orthogonal edges from one source to multiple targets without branch crossings."""
        if direction not in ("right", "left", "down", "up"):
            raise ValueError(f"fan_out direction must be right/left/down/up, got {direction!r}")
        if not targets:
            return []
        if labels is not None and len(labels) != len(targets):
            raise ValueError(f"fan_out labels length {len(labels)} != targets length {len(targets)}")
        sr = self.rect(source)
        target_rects = {tid: self.rect(tid) for tid in targets}
        axis = "cy" if direction in ("right", "left") else "cx"
        order = sorted(range(len(targets)), key=lambda i: (getattr(target_rects[targets[i]], axis), i))
        n = len(order)
        ports = [0.5] if n == 1 else [0.2 + 0.6 * k / (n - 1) for k in range(n)]
        port_by_index = {order[k]: ports[k] for k in range(n)}
        port_coord = [
            (sr.top + port_by_index[i] * sr.h)
            if direction in ("right", "left")
            else (sr.left + port_by_index[i] * sr.w)
            for i in range(n)
        ]
        tgt_coord = [getattr(target_rects[targets[i]], axis) for i in range(n)]
        succ: list[list[int]] = [[] for _ in range(n)]
        indeg = [0] * n
        for owner in range(n):
            lo, hi = min(port_coord[owner], tgt_coord[owner]), max(port_coord[owner], tgt_coord[owner])
            for other in range(n):
                if other == owner:
                    continue
                if lo < port_coord[other] < hi:
                    succ[other].append(owner)
                    indeg[owner] += 1
                if lo < tgt_coord[other] < hi:
                    succ[owner].append(other)
                    indeg[other] += 1
        ready = [i for i in range(n) if indeg[i] == 0]
        topo: list[int] = []
        while ready:
            ready.sort()
            node = ready.pop(0)
            topo.append(node)
            for nxt in succ[node]:
                indeg[nxt] -= 1
                if indeg[nxt] == 0:
                    ready.append(nxt)
        if len(topo) == n:
            lane_rank = {targets[i]: rank for rank, i in enumerate(topo)}
        else:
            lane_rank = {
                tid: rank
                for rank, tid in enumerate(
                    sorted(
                        targets,
                        key=lambda tid: (-abs(getattr(target_rects[tid], axis) - getattr(sr, axis)), tid),
                    )
                )
            }
        edge_ids: list[str] = []
        for idx, tid in enumerate(targets):
            tr = target_rects[tid]
            port = port_by_index[idx]
            lane = lane_rank[tid]
            if direction == "right":
                exit_port = (1.0, port)
                entry_port = (0.0, 0.5)
                y = sr.top + port * sr.h
                lane_x = sr.right + corridor_offset + lane * lane_gap
                points = ((lane_x, y), (lane_x, tr.cy))
            elif direction == "left":
                exit_port = (0.0, port)
                entry_port = (1.0, 0.5)
                y = sr.top + port * sr.h
                lane_x = sr.left - corridor_offset - lane * lane_gap
                points = ((lane_x, y), (lane_x, tr.cy))
            elif direction == "down":
                exit_port = (port, 1.0)
                entry_port = (0.5, 0.0)
                x = sr.left + port * sr.w
                lane_y = sr.bottom + corridor_offset + lane * lane_gap
                points = ((x, lane_y), (tr.cx, lane_y))
            else:
                exit_port = (port, 0.0)
                entry_port = (0.5, 1.0)
                x = sr.left + port * sr.w
                lane_y = sr.top - corridor_offset - lane * lane_gap
                points = ((x, lane_y), (tr.cx, lane_y))
            label = labels[idx] if labels is not None else ""
            edge_ids.append(
                self.edge(
                    source,
                    tid,
                    label=label,
                    kind=kind,
                    exit_port=exit_port,
                    entry_port=entry_port,
                    points=points,
                    **edge_kwargs,
                )
            )
        return edge_ids

    def legend(
        self,
        x: float,
        y: float,
        w: float,
        items: Sequence[tuple[str, str]],
        *,
        title: str = "Legend",
        footnote: str | Sequence[str] | None = None,
    ) -> str:
        """Add a compact legend box for edge types (items = list of (edge_kind, label))."""
        foot_lines = _normalize_lines(footnote) if footnote else []
        h = 34 + len(items) * 24 + (len(foot_lines) * 16 + 10 if foot_lines else 6)
        self._assert_bounds(f"legend:{title}", x, y, w, h)
        if self.check_text_fit:
            item_avail = w - 86
            for _kind, desc in items:
                dw = measure_text(desc, 12, self.font)
                if dw > item_avail + 2:
                    raise ValueError(
                        f"Legend item overflow in '{self.name}': '{desc}' ({dw:.1f}px > {item_avail:.1f}px)"
                    )
            foot_avail = w - 24
            for line in foot_lines:
                fw = measure_text(line, 11, self.font)
                if fw > foot_avail + 2:
                    raise ValueError(
                        f"Legend footnote overflow in '{self.name}': '{line}' ({fw:.1f}px > {foot_avail:.1f}px)"
                    )
        # Placed on bg_frame (above zones, below edges) with container=1 so zones never cover it
        # and legend sample edges render cleanly on top of the legend box.
        legend_fill = self.preset.get("legend_fill", "#FFFFFF")
        legend_stroke = self.preset.get("legend_stroke", "#7C8EA3")
        legend_title_color = self.preset.get("legend_title_color", "#1E293B")
        legend_text_color = self.preset.get("legend_text_color", "#334155")
        legend_footnote_color = self.preset.get("legend_footnote_color", "#64748B")
        frame = self._append_vertex(
            "",
            x,
            y,
            w,
            h,
            "rounded=1;arcSize=8;absoluteArcSize=1;container=1;"
            f"fillColor={legend_fill};strokeColor={legend_stroke};strokeWidth=1.2;shadow=0;",
            layer="bg_frame",
        )
        self.text(x + 12, y + 8, w - 24, 18, title, font_size=12, color=legend_title_color, bold=True, align="left")
        cur_y = y + 36
        for kind, desc in items:
            self.edge(points=[(x + 14, cur_y), (x + 64, cur_y)], kind=kind, stroke_width=2.0)
            self.text(x + 74, cur_y - 9, w - 86, 18, desc, font_size=12, color=legend_text_color, align="left")
            cur_y += 24
        if foot_lines:
            self.text(
                x + 12,
                cur_y - 2,
                w - 24,
                len(foot_lines) * 16,
                foot_lines,
                font_size=11,
                color=legend_footnote_color,
                align="left",
            )
        return frame

    def to_element(self) -> ET.Element:
        """Build <diagram> XML element in strict 4-layer z-order with integrity checks."""
        diagram = ET.Element("diagram", {"id": self.diagram_id, "name": self.name})
        model_attrs = {
            "grid": "1" if self.grid else "0",
            "gridSize": str(self.grid_size),
            "guides": "1",
            "tooltips": "1",
            "connect": "1",
            "arrows": "1",
            "fold": "1",
            "page": "1" if self.page else "0",
            "pageScale": "1",
            "math": "0",
            "shadow": "0",
            "background": self.background,
        }
        if isinstance(self.preset.get("adaptive_colors"), str) and self.preset["adaptive_colors"].strip():
            model_attrs["adaptiveColors"] = self.preset["adaptive_colors"].strip()
        if self.width is not None:
            model_attrs["dx"] = _fmt_num(self.width)
            model_attrs["pageWidth"] = _fmt_num(self.width)
        if self.height is not None:
            model_attrs["dy"] = _fmt_num(self.height)
            model_attrs["pageHeight"] = _fmt_num(self.height)

        model = ET.SubElement(diagram, "mxGraphModel", model_attrs)
        root = ET.SubElement(model, "root")
        ET.SubElement(root, "mxCell", {"id": "0"})
        ET.SubElement(root, "mxCell", {"id": "1", "parent": "0"})

        ordered = [
            *self._bg_cells,
            *self._bg_frame_cells,
            *self._edge_cells,
            *self._node_cells,
            *self._label_cells,
        ]
        seen_ids = {"0", "1"}
        vertex_ids: set[str] = set()
        for cell in ordered:
            cid = cell.get("id")
            if not cid or cid in seen_ids:
                raise ValueError(f"Duplicate or empty cell id '{cid}' in diagram '{self.name}'")
            seen_ids.add(cid)
            if cell.get("vertex") == "1":
                vertex_ids.add(cid)
        for cell in self._edge_cells:
            for endpoint in ("source", "target"):
                ref = cell.get(endpoint)
                if ref is not None and ref not in vertex_ids:
                    raise ValueError(f"Edge '{cell.get('id')}' references unknown {endpoint} '{ref}'")
        root.extend(ordered)
        return diagram


class DiagramBook:
    """Multi-page <mxfile host="Electron" compressed="false"> document."""

    def __init__(self) -> None:
        self.pages: list[DiagramPage] = []

    def add_page(self, page: DiagramPage) -> DiagramPage:
        self.pages.append(page)
        return page

    def to_element(self) -> ET.Element:
        mxfile = ET.Element("mxfile", {"host": "Electron", "compressed": "false"})
        seen_diag_ids: set[str] = set()
        for page in self.pages:
            if page.diagram_id in seen_diag_ids:
                raise ValueError(f"Duplicate diagram id '{page.diagram_id}'")
            seen_diag_ids.add(page.diagram_id)
            mxfile.append(page.to_element())
        return mxfile

    def to_xml_bytes(self) -> bytes:
        root = self.to_element()
        ET.indent(root, space="  ")
        return ET.tostring(root, encoding="utf-8", xml_declaration=True) + b"\n"

    def write(self, path: Path | str) -> Path:
        target = Path(path)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(self.to_xml_bytes())
        return target

    def preserve_ids_from(self, existing_path: Path | str) -> None:
        """Reuse diagram IDs and cell prefixes from an existing .drawio file to keep git diffs minimal."""
        path = Path(existing_path)
        if not path.is_file():
            return
        try:
            root = ET.parse(path).getroot()
        except (ET.ParseError, OSError, UnicodeDecodeError):
            return
        if root.tag != "mxfile":
            return

        def _looks_native(val: str) -> bool:
            return (
                len(val) >= 16
                and all(ch in _ID_ALPHABET for ch in val)
                and (
                    any(ch.isdigit() for ch in val)
                    or (any(ch.isupper() for ch in val) and any(ch.islower() for ch in val))
                )
            )

        entries: list[tuple[str, str, str]] = []
        for diagram in root.findall("diagram"):
            prefix = ""
            for cell in diagram.iter("mxCell"):
                cid = cell.get("id") or ""
                if cid in {"0", "1"} or "-" not in cid:
                    continue
                head, _, tail = cid.rpartition("-")
                if head and tail.isdigit() and _looks_native(head):
                    prefix = head
                    break
            raw_did = diagram.get("id", "")
            did = raw_did if _looks_native(raw_did) else ""
            entries.append((diagram.get("name", ""), did, prefix))

        used_dids: set[str] = set()
        used_prefixes: set[str] = set()
        taken: set[int] = set()
        matched_pages: set[int] = set()

        # Pass 1: unique page-name matches take precedence so reordered pages keep their own IDs.
        for p_idx, page in enumerate(self.pages):
            same_name = [i for i, (name, _did, _pref) in enumerate(entries) if name == page.name and i not in taken]
            if len(same_name) != 1:
                continue
            idx = same_name[0]
            _name, did, pref = entries[idx]
            taken.add(idx)
            matched_pages.add(p_idx)
            if did and pref and did not in used_dids and pref not in used_prefixes:
                used_dids.add(did)
                used_prefixes.add(pref)
                page._rekey_ids(did, pref)

        # Pass 2: positional fallback for renamed or unmatched pages.
        for p_idx, page in enumerate(self.pages):
            if p_idx in matched_pages:
                continue
            idx = next((i for i in range(len(entries)) if i not in taken), None)
            if idx is None:
                continue
            _name, did, pref = entries[idx]
            taken.add(idx)
            if did and pref and did not in used_dids and pref not in used_prefixes:
                used_dids.add(did)
                used_prefixes.add(pref)
                page._rekey_ids(did, pref)


def run_build_cli(
    drawio_path: Path | str,
    build_fn: Callable[[Path | None], DiagramBook],
    *,
    out_dir: Path | str | None = None,
    formats: Iterable[str] = ("png", "svg"),
    scale: float = 2.0,
    border: int = 15,
    theme: str = "light",
    embed_diagram: bool = False,
    check_no_yo: bool = False,
    strict_warnings: bool = False,
    preserve_ids: bool = False,
    notation: str | None = None,
    routing_checks: bool = True,
    argv: Sequence[str] | None = None,
) -> int:
    """Standard CLI runner for project diagram builders with --build-only / --export-only."""
    parser = argparse.ArgumentParser(description="Build, validate, and export editable draw.io diagrams.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--build-only", action="store_true", help="Generate XML only; skip draw.io export.")
    mode.add_argument(
        "--export-only",
        action="store_true",
        help="Re-export existing .drawio without overwriting manual edits.",
    )
    parser.add_argument("--skip-validate", action="store_true", help="Skip validate_drawio.py pre-export check.")
    parser.add_argument(
        "--check-no-yo",
        action=argparse.BooleanOptionalAction,
        default=check_no_yo,
        help="Fail validation if Russian 'ё'/'Ё' appears.",
    )
    parser.add_argument(
        "--strict-warnings",
        action=argparse.BooleanOptionalAction,
        default=strict_warnings,
        help="Treat validation warnings as errors.",
    )
    parser.add_argument(
        "--preserve-ids",
        action=argparse.BooleanOptionalAction,
        default=preserve_ids,
        help="Reuse diagram IDs and cell prefixes from the existing .drawio file on rebuild.",
    )
    parser.add_argument(
        "--notation",
        default=notation,
        choices=("c4", "sequence", "er"),
        help="Optional notation check passed to validate_drawio (c4, sequence, er).",
    )
    parser.add_argument(
        "--routing-checks",
        action=argparse.BooleanOptionalAction,
        default=routing_checks,
        help="Run geometric routing checks (edge crossings, edge-through-node, z-order).",
    )
    parser.add_argument(
        "--formats", default=",".join(formats), help="Comma-separated export formats (png,svg,pdf,xml)."
    )
    parser.add_argument("--scale", type=float, default=scale, help="PNG export scale factor (default: 2).")
    parser.add_argument("--border", type=int, default=border, help="Export border in px.")
    parser.add_argument("--theme", default=theme, choices=("light", "dark"), help="Export theme (default: light).")
    parser.add_argument(
        "--embed-diagram",
        action=argparse.BooleanOptionalAction,
        default=embed_diagram,
        help="Embed draw.io XML in exported PNG, SVG, or PDF.",
    )
    parser.add_argument("--presets-file", type=Path, default=None, help="Optional local JSON presets override.")
    parser.add_argument(
        "--pages",
        default="",
        help="Optional comma-separated 1-based page indices or page names to export.",
    )
    parser.add_argument("--out-dir", type=Path, default=Path(out_dir) if out_dir else Path(drawio_path).parent)
    args = parser.parse_args(list(argv) if argv is not None else None)

    target = Path(drawio_path)
    if not args.export_only:
        book = build_fn(args.presets_file)
        if args.preserve_ids and target.is_file():
            book.preserve_ids_from(target)
        book.write(target)
        print(f"Built: {target}", flush=True)
    elif not target.is_file():
        print(f"Error: --export-only requires existing file: {target}", file=sys.stderr)
        return 1

    scripts_dir = Path(__file__).resolve().parent
    if str(scripts_dir) not in sys.path:
        sys.path.insert(0, str(scripts_dir))

    if not args.skip_validate:
        import validate_drawio

        issues = validate_drawio.validate_file(
            target,
            check_no_yo=args.check_no_yo,
            notation=args.notation,
            routing_checks=args.routing_checks,
            check_z_order=args.routing_checks and not args.export_only,
        )
        bad = [i for i in issues if i.severity == "ERROR" or (args.strict_warnings and i.severity == "WARNING")]
        for issue in issues:
            print(issue.format(), file=sys.stderr if issue.severity == "ERROR" else sys.stdout)
        if bad:
            print(f"Validation failed with {len(bad)} blocking issue(s).", file=sys.stderr)
            return 1

    if not args.build_only:
        import drawio_export

        fmt_list = [f.strip().lower() for f in args.formats.split(",") if f.strip()]
        selected_indices: list[int] | None = None
        if args.pages.strip():
            available = drawio_export.list_pages(target)
            by_name: dict[str, list[int]] = {}
            for idx, _did, name in available:
                by_name.setdefault(name.lower(), []).append(idx)
            selected_indices = []
            seen_idx: set[int] = set()
            for raw_tok in (t.strip() for t in args.pages.split(",") if t.strip()):
                if raw_tok.isdigit():
                    idx = int(raw_tok)
                    if idx < 1 or idx > len(available):
                        print(f"Error: page index {idx} out of range 1..{len(available)}", file=sys.stderr)
                        return 1
                    if idx not in seen_idx:
                        selected_indices.append(idx)
                        seen_idx.add(idx)
                elif raw_tok.lower() in by_name:
                    for idx in by_name[raw_tok.lower()]:
                        if idx not in seen_idx:
                            selected_indices.append(idx)
                            seen_idx.add(idx)
                else:
                    print(f"Error: unknown page '{raw_tok}'", file=sys.stderr)
                    return 1

        try:
            exported = drawio_export.export_drawio(
                target,
                out_dir=args.out_dir,
                formats=fmt_list,
                all_pages=selected_indices is None,
                page_indices=selected_indices,
                scale=args.scale,
                border=args.border,
                theme=args.theme,
                embed_diagram=args.embed_diagram,
            )
        except Exception as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1
        for out_file in exported:
            print(f"Exported: {out_file}", flush=True)

    return 0


_LAZY_NOTATION_EXPORTS: dict[str, tuple[str, str]] = {
    "C4Diagram": ("notations.c4", "C4Diagram"),
    "SequenceDiagram": ("notations.sequence", "SequenceDiagram"),
    "ERColumn": ("notations.er", "ERColumn"),
    "ERTable": ("notations.er", "ERTable"),
    "ERDiagram": ("notations.er", "ERDiagram"),
}


def __getattr__(name: str) -> object:
    """Lazily re-export optional notation builders from scripts/notations/."""
    entry = _LAZY_NOTATION_EXPORTS.get(name)
    if entry is not None:
        scripts_dir = str(Path(__file__).resolve().parent)
        if scripts_dir not in sys.path:
            sys.path.insert(0, scripts_dir)
        module_name, attr = entry
        return getattr(importlib.import_module(module_name), attr)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
