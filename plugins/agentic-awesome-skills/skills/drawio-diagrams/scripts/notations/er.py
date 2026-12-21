"""ER / Crow's Foot diagram builder on top of drawio_kit.DiagramPage."""

from __future__ import annotations

import html
import math
import sys
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

_SCRIPTS_DIR = str(Path(__file__).resolve().parents[1])
if _SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, _SCRIPTS_DIR)

from drawio_kit import DiagramBook, DiagramPage, measure_text

__all__ = ["CARDINALITY_ARROWS", "ERColumn", "ERDiagram", "ERTable"]

CARDINALITY_ARROWS: dict[str, str] = {
    "1": "ERmandOne",
    "one": "ERmandOne",
    "ERmandOne": "ERmandOne",
    "ERone": "ERone",
    "0..1": "ERzeroToOne",
    "zero_or_one": "ERzeroToOne",
    "ERzeroToOne": "ERzeroToOne",
    "1..*": "ERoneToMany",
    "one_or_many": "ERoneToMany",
    "ERoneToMany": "ERoneToMany",
    "0..*": "ERzeroToMany",
    "zero_or_many": "ERzeroToMany",
    "ERzeroToMany": "ERzeroToMany",
    "*": "ERmany",
    "many": "ERmany",
    "ERmany": "ERmany",
}

_ER_ROLE_ORDER = ("blue", "teal", "purple", "amber", "slate", "highlight", "note", "card", "ext")
_LEGEND_KEY_ROWS: tuple[tuple[str, str], ...] = (
    ("PK", "Primary key"),
    ("FK", "Foreign key"),
    ("UQ", "Unique key"),
    ("?", "Nullable column"),
)
_LEGEND_SYMBOL_ROWS: tuple[tuple[str, str, str], ...] = (
    ("||", "one (1)", "1"),
    ("o|", "zero or one (0..1)", "0..1"),
    ("o<", "zero or many (0..*)", "0..*"),
)
_LEGEND_W = 230.0


@dataclass(frozen=True)
class ERColumn:
    name: str
    col_type: str
    pk: bool = False
    fk: str | None = None
    nullable: bool = True
    unique: bool = False


@dataclass(frozen=True)
class ERTable:
    name: str
    columns: Sequence[ERColumn]
    role: str | None = None
    schema: str = ""


def _badge(col: ERColumn) -> str:
    if col.pk and col.fk:
        return "PK/FK"
    if col.pk:
        return "PK"
    if col.fk and col.unique:
        return "FK/UQ"
    if col.fk:
        return "FK"
    if col.unique:
        return "UQ"
    return ""


def _row_text(col: ERColumn) -> str:
    badge = _badge(col)
    prefix = f"{badge}  " if badge else ""
    null_mark = "  ?" if col.nullable else ""
    return f"{prefix}{col.name}   {col.col_type}{null_mark}"


def _clamp(v: float, lo: float = 0.15, hi: float = 0.85) -> float:
    return max(lo, min(hi, v))


class ERDiagram:
    """ER / Crow's Foot builder over a single drawio_kit DiagramPage."""

    def __init__(
        self,
        name_or_page: str | DiagramPage,
        preset: str = "pastel-technical",
        *,
        width: float | None = 1120,
        height: float | None = 760,
        id_seed: str | None = None,
        **page_kwargs,
    ) -> None:
        if isinstance(name_or_page, DiagramPage):
            self.page = name_or_page
        else:
            self.page = DiagramPage(
                name_or_page,
                preset=preset,
                width=width,
                height=height,
                id_seed=id_seed,
                **page_kwargs,
            )
        self.tables: dict[str, str] = {}

    def size_table(self, table: ERTable) -> tuple[int, int]:
        """Compute grid-snapped (w, h) for a table entity matching the HTML column layout."""
        font = self.page.font or "Arial"
        head = f"{table.schema}.{table.name}" if table.schema else table.name
        widest = measure_text(head, font_size=14, font_family=font, bold=True)
        badge_w = max(
            (
                measure_text(_badge(col), font_size=12, font_family=font, bold=True)
                for col in table.columns
                if _badge(col)
            ),
            default=0.0,
        )
        name_w = max((measure_text(col.name, font_size=12, font_family=font) for col in table.columns), default=0.0)
        type_w = max(
            (
                measure_text(f"{col.col_type}{' ?' if col.nullable else ''}", font_size=12, font_family=font)
                for col in table.columns
            ),
            default=0.0,
        )
        # 3 aligned columns: badge (pad-right 10) + name (pad-right 10) + right-aligned type.
        content_w = 8.0 + badge_w + 10.0 + name_w + 12.0 + type_w + 8.0
        w = max(210, math.ceil(max(content_w, widest + 16.0) / 10) * 10)
        # Header band (~30px incl. accent border) + one 20px row per column + padding.
        h = max(60, math.ceil((30 + len(table.columns) * 20 + 16) / 10) * 10)
        return int(w), int(h)

    def table(
        self,
        x: float,
        y: float,
        table: ERTable,
        *,
        w: int | None = None,
        h: int | None = None,
        role: str | None = None,
    ) -> str:
        """Render an ER table entity box and register it by table.name."""
        preset = self.page.preset
        roles = preset.get("roles") or {}
        eff_role = role or table.role or next((r for r in _ER_ROLE_ORDER if r in roles), "blue")
        entry = roles.get(eff_role) or {}
        fill = str(entry.get("fill") or "#EAF1FB")
        stroke = str(entry.get("stroke") or "#3B6FD4")
        accent = str(entry.get("accent") or stroke)
        font = self.page.font or str(preset.get("font") or "Arial")
        font_color = str(entry.get("font") or preset.get("text_color") or "#12213A")
        muted = str(preset.get("muted_color") or preset.get("subtitle_color") or "#5C6B82")

        sw, sh = self.size_table(table)
        eff_w = int(w) if w is not None else sw
        eff_h = int(h) if h is not None else sh
        self.page._assert_bounds(f"table:{table.name}", x, y, eff_w, eff_h)

        esc = html.escape
        head = f"{table.schema}.{table.name}" if table.schema else table.name
        parts = [
            f'<div style="border-bottom:2px solid {accent};padding-bottom:5px;'
            f'margin-bottom:5px;font-weight:bold;font-size:14px;color:{accent};">{esc(head)}</div>'
        ]

        # Clean borderless 3-column HTML table so types stay in one aligned column
        # (no staircase) and badges get a fixed min-width via padding-right.
        row_html: list[str] = []
        for col in table.columns:
            badge = _badge(col)
            badge_cell = (
                f'<td style="padding:1px 10px 1px 0;white-space:nowrap;vertical-align:top;">'
                f'<font color="{accent}"><b>{esc(badge)}</b></font></td>'
                if badge
                else '<td style="padding:1px 10px 1px 0;"></td>'
            )
            name_cell = (
                f'<td style="padding:1px 10px 1px 0;white-space:nowrap;color:{font_color};">{esc(col.name)}</td>'
            )
            type_suffix = " ?" if col.nullable else ""
            type_cell = (
                f'<td style="padding:1px 0;text-align:right;white-space:nowrap;">'
                f'<font color="{muted}">{esc(col.col_type)}{type_suffix}</font></td>'
            )
            row_html.append(f"<tr>{badge_cell}{name_cell}{type_cell}</tr>")
        parts.append(
            '<table style="width:100%;border-collapse:collapse;font-size:12px;">' + "".join(row_html) + "</table>"
        )

        style = (
            "rounded=1;arcSize=8;absoluteArcSize=1;html=1;whiteSpace=wrap;overflow=hidden;"
            f"fontFamily={font};fontSize=12;fontColor={font_color};fillColor={fill};"
            f"strokeColor={stroke};strokeWidth=1.5;align=left;verticalAlign=top;"
            "spacing=8;shadow=0;"
        )
        cid = self.page._append_vertex("".join(parts), x, y, eff_w, eff_h, style, layer="nodes")
        full_key = f"{table.schema}.{table.name}" if table.schema else table.name
        self.tables[full_key] = cid
        if table.name not in self.tables:
            self.tables[table.name] = cid
        return cid

    def relation(
        self,
        source_table: str,
        target_table: str,
        *,
        start: str = "0..*",
        end: str = "1",
        label: str = "",
        points: Sequence[tuple[float, float]] = (),
        exit_port: tuple[float, float] | None = None,
        entry_port: tuple[float, float] | None = None,
        kind: str = "flow",
        dashed: bool = False,
        identifying: bool = False,
        label_padding: tuple[int, int] = (2, 5),
    ) -> str:
        """Add an orthogonal Crow's Foot relationship edge between two tables.

        ``identifying=True`` forces a solid (identifying-relationship) line; the
        default ``dashed=False`` keeps backward compatibility for plain relations.
        ``label_padding=(2, 5)`` keeps labels like "customer_id" clear of the
        ERzeroToMany crow-foot rings.
        """
        src = self._resolve(source_table)
        tgt = self._resolve(target_table)
        eff_dashed = False if identifying else dashed
        return self.page.edge(
            src,
            tgt,
            label=label,
            points=points,
            kind=kind,
            start=self._arrow(start),
            end=self._arrow(end),
            dashed=eff_dashed,
            exit_port=exit_port,
            entry_port=entry_port,
            label_padding=label_padding,
            extra="startSize=10;endSize=10;",
        )

    def legend(self, x: float, y: float, w: float = _LEGEND_W, *, title: str = "ER Legend") -> str:
        """Draw a neat legend box: PK/FK/UQ/"?" keys plus Crow's Foot symbol meanings."""
        preset = self.page.preset
        roles = preset.get("roles") or {}
        zone_cfg = roles.get("zone") if isinstance(roles.get("zone"), dict) else {}
        blue_cfg = roles.get("blue") if isinstance(roles.get("blue"), dict) else {}
        frame_fill = str(preset.get("legend_fill") or zone_cfg.get("fill") or "#F8FAFC")
        frame_stroke = str(preset.get("legend_stroke") or zone_cfg.get("stroke") or "#64748B")
        text_color = str(preset.get("text_color") or "#12213A")
        muted = str(preset.get("muted_color") or "#5C6B82")
        accent = str(blue_cfg.get("accent") or blue_cfg.get("stroke") or "#3B6FD4")

        key_row_h = 18.0
        sym_row_h = 20.0
        frame_h = (
            12.0 + 20.0 + 6.0 + len(_LEGEND_KEY_ROWS) * key_row_h + 8.0 + len(_LEGEND_SYMBOL_ROWS) * sym_row_h + 12.0
        )

        frame_cid = self.page._append_vertex(
            "",
            x,
            y,
            w,
            frame_h,
            f"rounded=1;arcSize=8;absoluteArcSize=1;container=1;html=1;fillColor={frame_fill};"
            f"strokeColor={frame_stroke};strokeWidth=1.2;shadow=0;",
            layer="bg_frame",
            record_rect=False,
        )

        self.page.text(
            x + 12.0,
            y + 8.0,
            w - 24.0,
            18.0,
            title,
            font_size=12,
            color=text_color,
            bold=True,
            align="left",
            layer="labels",
        )

        ry = y + 38.0
        for badge, desc in _LEGEND_KEY_ROWS:
            self.page.text(
                x + 12.0,
                ry,
                44.0,
                key_row_h,
                badge,
                font_size=11,
                color=accent,
                bold=True,
                align="left",
                layer="labels",
            )
            self.page.text(
                x + 58.0,
                ry,
                w - 70.0,
                key_row_h,
                desc,
                font_size=11,
                color=muted,
                align="left",
                layer="labels",
            )
            ry += key_row_h

        ry += 8.0
        for glyph, desc, cardinality in _LEGEND_SYMBOL_ROWS:
            line_y = ry + 8.0
            self.page.edge(
                points=[(x + 12.0, line_y), (x + 44.0, line_y)],
                start="none",
                end=self._arrow(cardinality),
                extra="startSize=10;endSize=10;",
                label_padding=(2, 5),
            )
            self.page.text(
                x + 58.0,
                ry,
                w - 70.0,
                sym_row_h,
                f"{glyph} = {desc}",
                font_size=11,
                color=muted,
                align="left",
                layer="labels",
            )
            ry += sym_row_h

        return frame_cid

    def _resolve(self, name_or_id: str) -> str:
        if name_or_id in self.tables:
            return self.tables[name_or_id]
        if name_or_id in self.page.rects:
            return name_or_id
        raise KeyError(f"Unknown ER table or cell ID: {name_or_id!r}")

    @staticmethod
    def _arrow(cardinality: str) -> str:
        try:
            return CARDINALITY_ARROWS[cardinality]
        except KeyError:
            raise ValueError(f"Unknown ER cardinality: {cardinality!r}") from None

    @classmethod
    def build_from_tables(
        cls,
        title: str,
        tables: Sequence[ERTable],
        relations: Sequence[tuple[str, str, str, str, str]],
        *,
        preset: str = "pastel-technical",
        subtitle: str = "",
        cols: int = 3,
        gap_x: int = 140,
        gap_y: int = 90,
        id_seed: str | None = None,
        presets_override: Path | None = None,
        include_user_config: bool = True,
        include_legend: bool = False,
    ) -> DiagramBook:
        """Lay out ER tables on a grid and route Crow's Foot relations through clean corridors."""
        if not tables:
            raise ValueError("build_from_tables() requires at least one table.")
        cols = max(1, min(int(cols), len(tables)))
        kw = {"presets_override": presets_override, "include_user_config": include_user_config}
        probe = cls("er-sizing", preset=preset, id_seed=id_seed, **kw)
        sizes = [probe.size_table(t) for t in tables]
        rows = math.ceil(len(tables) / cols)
        col_w = [0] * cols
        row_h = [0] * rows
        tkeys = [f"{t.schema}.{t.name}" if t.schema else t.name for t in tables]
        bare_counts: dict[str, int] = defaultdict(int)
        for t in tables:
            bare_counts[t.name] += 1
        key_lookup: dict[str, str] = {}
        for t, tk in zip(tables, tkeys, strict=True):
            key_lookup[tk] = tk
            if bare_counts[t.name] == 1:
                key_lookup[t.name] = tk

        grid: dict[str, tuple[int, int]] = {}
        for i, tk in enumerate(tkeys):
            r, c = divmod(i, cols)
            grid[tk] = (r, c)
            col_w[c] = max(col_w[c], sizes[i][0])
            row_h[r] = max(row_h[r], sizes[i][1])

        margin_x = max(70, gap_x // 2 + 34)
        bottom_margin = max(76, gap_y // 2 + 40)
        top_y = 96 if subtitle else 82

        xs: list[float] = []
        acc = float(margin_x)
        for c in range(cols):
            xs.append(acc)
            acc += col_w[c] + gap_x

        ys: list[float] = []
        acc = float(top_y)
        for r in range(rows):
            ys.append(acc)
            acc += row_h[r] + gap_y

        norm_rels = [(key_lookup.get(s, s), key_lookup.get(t, t), sc, ec, lbl) for s, t, sc, ec, lbl in relations]
        n_outer_right = sum(
            1
            for s, t, *_ in norm_rels
            if s in grid and t in grid and s != t and grid[s][1] != grid[t][1] and abs(grid[s][0] - grid[t][0]) >= 2
        )
        right_margin = max(margin_x, 36 + n_outer_right * 14 + 24)
        width = float(math.ceil((xs[-1] + col_w[-1] + right_margin) / 10) * 10)
        height = float(math.ceil((ys[-1] + row_h[-1] + bottom_margin) / 10) * 10)

        # Legend placement: prefer an empty bottom grid slot; add a compact row below
        # the grid when the grid is full.
        legend_xy: tuple[float, float] | None = None
        legend_h = 12.0 + 20.0 + 6.0 + len(_LEGEND_KEY_ROWS) * 18.0 + 8.0 + len(_LEGEND_SYMBOL_ROWS) * 20.0 + 12.0
        legend_w = _LEGEND_W
        if include_legend:
            if len(tables) < rows * cols:
                slot = len(tables)
                lr, lc = divmod(slot, cols)
                legend_w = max(_LEGEND_W, float(col_w[lc]))
                lx = min(xs[lc], max(float(margin_x), width - legend_w - 20.0))
                legend_xy = (lx, ys[lr])
                height = max(height, float(math.ceil((legend_xy[1] + legend_h + 30.0) / 10) * 10))
            else:
                legend_xy = (float(xs[0]), ys[-1] + row_h[-1] + 28.0)
                height = float(math.ceil((legend_xy[1] + legend_h + 30.0) / 10) * 10)

        d = cls(title, preset=preset, width=width, height=height, id_seed=id_seed, **kw)
        d.page.header(title, subtitle=subtitle, x=margin_x, y=18, w=width - margin_x - right_margin)

        roles = d.page.preset.get("roles") or {}
        palette_roles = [r for r in ("blue", "teal", "purple", "amber", "slate") if r in roles]
        if not palette_roles:
            palette_roles = [r for r in _ER_ROLE_ORDER if r in roles] or ["blue"]

        boxes: dict[str, tuple[float, float, float, float]] = {}
        for i, (t, tk) in enumerate(zip(tables, tkeys, strict=True)):
            r, c = divmod(i, cols)
            auto_role = t.role or palette_roles[i % len(palette_roles)]
            d.table(xs[c], ys[r], t, w=sizes[i][0], h=sizes[i][1], role=auto_role)
            boxes[tk] = (xs[c], ys[r], float(sizes[i][0]), float(sizes[i][1]))

        cls._route(
            d,
            grid,
            boxes,
            norm_rels,
            rows=rows,
            cols=cols,
            xs=xs,
            ys=ys,
            row_h=row_h,
            col_w=col_w,
            gap_x=gap_x,
            gap_y=gap_y,
        )

        if legend_xy is not None:
            d.legend(legend_xy[0], legend_xy[1], _LEGEND_W)

        book = DiagramBook()
        book.add_page(d.page)
        return book

    @classmethod
    def _route(
        cls,
        d: ERDiagram,
        grid: dict[str, tuple[int, int]],
        boxes: dict[str, tuple[float, float, float, float]],
        relations: Sequence[tuple[str, str, str, str, str]],
        *,
        rows: int,
        cols: int,
        xs: list[float],
        ys: list[float],
        row_h: list[int],
        col_w: list[int],
        gap_x: int,
        gap_y: int,
    ) -> None:
        pair_n: dict[tuple[str, str], int] = defaultdict(int)
        lane_n: dict[tuple[str, float], int] = defaultdict(int)
        plan: list[tuple[str, tuple[str, str, str, str, str], object]] = []

        adj_v_crossings: set[tuple[int, int]] = set()
        adj_v_sides: set[tuple[str, str]] = set()
        for rel in relations:
            src, tgt = rel[0], rel[1]
            if src not in grid or tgt not in grid or src == tgt:
                continue
            r1, c1 = grid[src]
            r2, c2 = grid[tgt]
            if c1 == c2 and abs(r1 - r2) == 1:
                adj_v_crossings.add((min(r1, r2), c1))
                top_tbl, bot_tbl = (src, tgt) if r1 < r2 else (tgt, src)
                adj_v_sides.add((top_tbl, "bottom"))
                adj_v_sides.add((bot_tbl, "top"))

        outer_idx = 0
        outer_right_idx = 0
        self_idx: dict[str, int] = defaultdict(int)
        for rel in relations:
            src, tgt = rel[0], rel[1]
            if src not in grid or tgt not in grid:
                raise KeyError(f"Unknown ER table in relation {src!r} -> {tgt!r}. Declared: {sorted(grid)}")
            if src == tgt:
                plan.append(("self-loop", rel, self_idx[src]))
                self_idx[src] += 1
                continue
            r1, c1 = grid[src]
            r2, c2 = grid[tgt]
            pkey = (min(src, tgt), max(src, tgt))
            if r1 == r2 and abs(c1 - c2) == 1:
                plan.append(("adj-h", rel, pkey))
                pair_n[pkey] += 1
            elif c1 == c2 and abs(r1 - r2) == 1:
                plan.append(("adj-v", rel, pkey))
                pair_n[pkey] += 1
            elif c1 == c2:
                plan.append(("col-gap", rel, c1))
                lane_n[("v", float(c1))] += 1
            elif abs(r1 - r2) >= 2:
                # Multi-row span across intermediate rows: route via right perimeter corridor so
                # the vertical segment never passes through intermediate-row table boxes, and
                # reserve distinct horizontal lanes in both top and bottom inter-row gutters.
                r_top, c_top = (r1, c1) if r1 < r2 else (r2, c2)
                r_bot, c_bot = (r2, c2) if r1 < r2 else (r1, c1)
                base_top = ys[r_top + 1] - gap_y / 2.0
                base_bot = ys[r_bot] - gap_y / 2.0
                lkey_top = ("h", round(base_top, 1))
                lkey_bot = ("h", round(base_bot, 1))
                lane_n[lkey_top] += 1
                lane_n[lkey_bot] += 1
                plan.append(("outer-right", rel, (c_bot, -c_top, base_top, lkey_top, base_bot, lkey_bot)))
                outer_right_idx += 1
            else:
                if r1 == r2:
                    if r1 < rows - 1:
                        gutter_row = r1
                        base = ys[r1 + 1] - gap_y / 2.0
                    elif rows == 1:
                        gutter_row = 0
                        base = ys[0] + row_h[0] + gap_y / 2.0
                    else:
                        gutter_row = r1 - 1
                        base = ys[r1] - gap_y / 2.0
                else:
                    gutter_row = min(r1, r2)
                    base = ys[gutter_row + 1] - gap_y / 2.0

                c_lo, c_hi = min(c1, c2), max(c1, c2)
                blocked_interior = any((gutter_row, cm) in adj_v_crossings for cm in range(c_lo + 1, c_hi))
                explicit_outer = (
                    (r1 == rows - 1 and c2 == cols - 1)
                    or (r2 == rows - 1 and c1 == cols - 1)
                    or (r1 == rows - 1 and c2 == 0)
                    or (r2 == rows - 1 and c1 == 0)
                )
                if blocked_interior and explicit_outer:
                    plan.append(("outer-bottom", rel, outer_idx))
                    outer_idx += 1
                    continue
                lkey = ("h", round(base, 1))
                plan.append(("lane", rel, (base, lkey)))
                lane_n[lkey] += 1

        seen_pair: dict[tuple[str, str], int] = defaultdict(int)
        seen_lane: dict[tuple[str, float], int] = defaultdict(int)

        # Order outer-right U-channels concentrically (leftmost bottom table innermost, rightmost outermost)
        # so multi-row edges into a shared hub never cross on the right perimeter or horizontal gutters.
        or_entries = [item for item in plan if item[0] == "outer-right"]
        or_entries.sort(key=lambda item: (item[2][0], item[2][1]))  # type: ignore[index]
        or_rank: dict[int, int] = {id(item): idx for idx, item in enumerate(or_entries)}
        or_top_list: dict[tuple[str, float], list[int]] = defaultdict(list)
        or_bot_list: dict[tuple[str, float], list[int]] = defaultdict(list)
        or_port_n: dict[tuple[str, str], int] = defaultdict(int)
        or_top_port_pos: dict[int, int] = {}
        or_bot_port_pos: dict[int, int] = {}
        for item in or_entries:
            s_t, t_t = item[1][0], item[1][1]
            _, _, _, lk_top, _, lk_bot = item[2]  # type: ignore[misc]
            or_top_list[lk_top].append(id(item))
            or_bot_list[lk_bot].append(id(item))
            r1_t, _ = grid[s_t]
            r2_t, _ = grid[t_t]
            top_t, bot_t = (s_t, t_t) if r1_t < r2_t else (t_t, s_t)
            or_top_port_pos[id(item)] = or_port_n[(top_t, "bottom")]
            or_port_n[(top_t, "bottom")] += 1
            or_bot_port_pos[id(item)] = or_port_n[(bot_t, "top")]
            or_port_n[(bot_t, "top")] += 1
        or_top_pos = {lk: {iid: idx for idx, iid in enumerate(lst)} for lk, lst in or_top_list.items()}
        or_bot_pos = {lk: {iid: idx for idx, iid in enumerate(lst)} for lk, lst in or_bot_list.items()}

        for item in plan:
            kind, rel, meta = item
            src, tgt, s_card, e_card, lbl = rel
            src_id, tgt_id = d.tables[src], d.tables[tgt]
            start, end = d._arrow(s_card), d._arrow(e_card)
            extra = "startSize=10;endSize=10;"
            label_padding = (2, 5)

            if kind == "self-loop":
                assert isinstance(meta, int)
                sr = d.page.rect(src_id)
                loop_x = sr.right + 26.0 + meta * 16.0
                y1 = sr.top + sr.h * 0.35
                y2 = sr.top + sr.h * 0.72
                d.page.edge(
                    src_id,
                    src_id,
                    label=lbl,
                    points=[(loop_x, y1), (loop_x, y2)],
                    start=start,
                    end=end,
                    dashed=False,
                    exit_port=(1.0, 0.35),
                    entry_port=(1.0, 0.72),
                    label_padding=label_padding,
                    extra=extra,
                )
            elif kind == "adj-h":
                assert isinstance(meta, tuple)
                pkey = meta
                _, c1 = grid[src]
                _, c2 = grid[tgt]
                off = (seen_pair[pkey] - (pair_n[pkey] - 1) / 2.0) * 0.10
                seen_pair[pkey] += 1
                fy = _clamp(0.5 + off)
                ex, en = ((1.0, fy), (0.0, fy)) if c2 > c1 else ((0.0, fy), (1.0, fy))
                d.page.edge(
                    src_id,
                    tgt_id,
                    label=lbl,
                    start=start,
                    end=end,
                    dashed=False,
                    exit_port=ex,
                    entry_port=en,
                    label_padding=label_padding,
                    extra=extra,
                )
            elif kind == "adj-v":
                assert isinstance(meta, tuple)
                pkey = meta
                r1, _ = grid[src]
                r2, _ = grid[tgt]
                off = (seen_pair[pkey] - (pair_n[pkey] - 1) / 2.0) * 0.10
                seen_pair[pkey] += 1
                fx = _clamp(0.5 + off)
                ex, en = ((fx, 1.0), (fx, 0.0)) if r2 > r1 else ((fx, 0.0), (fx, 1.0))
                d.page.edge(
                    src_id,
                    tgt_id,
                    label=lbl,
                    start=start,
                    end=end,
                    dashed=False,
                    exit_port=ex,
                    entry_port=en,
                    label_padding=label_padding,
                    extra=extra,
                )
            elif kind == "col-gap":
                assert isinstance(meta, int)
                c = meta
                lkey = ("v", float(c))
                base_x = xs[c + 1] - gap_x / 2.0 if c + 1 < cols else xs[-1] + col_w[-1] + gap_x / 2.0
                off_idx = seen_lane[lkey] - (lane_n[lkey] - 1) / 2.0
                seen_lane[lkey] += 1
                lane_x = base_x + off_idx * 14.0
                fy = _clamp(0.5 + off_idx * 0.08)
                d.page.corridor_route(
                    src_id,
                    tgt_id,
                    corridor_x=lane_x,
                    exit_port=(1.0, fy),
                    entry_port=(1.0, fy),
                    label=lbl,
                    start=start,
                    end=end,
                    dashed=False,
                    label_padding=label_padding,
                    extra=extra,
                )
            elif kind == "outer-right":
                assert isinstance(meta, tuple)
                _, _, base_top, lkey_top, base_bot, lkey_bot = meta
                or_idx = or_rank[id(item)]
                sr = d.page.rect(src_id)
                tr = d.page.rect(tgt_id)
                r1, _ = grid[src]
                r2, _ = grid[tgt]
                src_is_top = r1 < r2
                top_tbl, bot_tbl = (src, tgt) if src_is_top else (tgt, src)
                # Concentric U-channel: top-gutter outer-right lanes take top slots (outermost closest to top row);
                # bottom-gutter outer-right lanes take bottom slots (outermost closest to bottom row).
                n_top = lane_n[lkey_top]
                n_bot = lane_n[lkey_bot]
                step_top = min(14.0, max(8.0, (gap_y - 24.0) / max(1, n_top)))
                step_bot = min(14.0, max(8.0, (gap_y - 24.0) / max(1, n_bot)))
                k_top = len(or_top_list[lkey_top])
                k_bot = len(or_bot_list[lkey_bot])
                top_slot = (k_top - 1 - or_top_pos[lkey_top][id(item)]) - (n_top - 1) / 2.0
                bot_slot = (n_bot - k_bot + or_bot_pos[lkey_bot][id(item)]) - (n_bot - 1) / 2.0
                gutter_top = base_top + top_slot * step_top
                gutter_bot = base_bot + bot_slot * step_bot
                right_x = xs[-1] + col_w[-1] + 24.0 + or_idx * 14.0

                top_cnt = or_port_n[(top_tbl, "bottom")]
                bot_cnt = or_port_n[(bot_tbl, "top")]
                top_pos = or_top_port_pos[id(item)]
                bot_pos = or_bot_port_pos[id(item)]
                fx_top = _clamp(0.65 + (top_pos - (top_cnt - 1) / 2.0) * 0.14)
                fx_bot = _clamp(0.65 + (bot_pos - (bot_cnt - 1) / 2.0) * 0.14)

                if src_is_top:
                    ex, en = (fx_top, 1.0), (fx_bot, 0.0)
                    sx = sr.left + ex[0] * sr.w
                    tx = tr.left + en[0] * tr.w
                    pts = [(sx, gutter_top), (right_x, gutter_top), (right_x, gutter_bot), (tx, gutter_bot)]
                else:
                    ex, en = (fx_bot, 0.0), (fx_top, 1.0)
                    sx = sr.left + ex[0] * sr.w
                    tx = tr.left + en[0] * tr.w
                    pts = [(sx, gutter_bot), (right_x, gutter_bot), (right_x, gutter_top), (tx, gutter_top)]
                d.page.edge(
                    src_id,
                    tgt_id,
                    label=lbl,
                    points=pts,
                    start=start,
                    end=end,
                    dashed=False,
                    exit_port=ex,
                    entry_port=en,
                    label_padding=label_padding,
                    extra=extra,
                )
            elif kind == "outer-bottom":
                assert isinstance(meta, int)
                sr = d.page.rect(src_id)
                tr = d.page.rect(tgt_id)
                r1, c1 = grid[src]
                r2, c2 = grid[tgt]
                bot_y = ys[-1] + row_h[-1] + 24.0 + meta * 14.0
                right_x = xs[-1] + col_w[-1] + 24.0 + meta * 14.0
                left_x = max(14.0, xs[0] - 24.0 - meta * 14.0)
                if r1 == rows - 1 and c2 == cols - 1:
                    pts = [(sr.cx, bot_y), (right_x, bot_y), (right_x, tr.cy)]
                    ex, en = (0.5, 1.0), (1.0, 0.5)
                elif r2 == rows - 1 and c1 == cols - 1:
                    pts = [(right_x, sr.cy), (right_x, bot_y), (tr.cx, bot_y)]
                    ex, en = (1.0, 0.5), (0.5, 1.0)
                elif r1 == rows - 1 and c2 == 0:
                    pts = [(sr.cx, bot_y), (left_x, bot_y), (left_x, tr.cy)]
                    ex, en = (0.5, 1.0), (0.0, 0.5)
                else:
                    pts = [(left_x, sr.cy), (left_x, bot_y), (tr.cx, bot_y)]
                    ex, en = (0.0, 0.5), (0.5, 1.0)
                d.page.edge(
                    src_id,
                    tgt_id,
                    label=lbl,
                    points=pts,
                    start=start,
                    end=end,
                    dashed=False,
                    exit_port=ex,
                    entry_port=en,
                    label_padding=label_padding,
                    extra=extra,
                )
            else:
                assert isinstance(meta, tuple)
                base, lkey = meta
                n_here = lane_n[lkey]
                step_here = min(14.0, max(8.0, (gap_y - 24.0) / max(1, n_here)))
                slot_idx = len(or_top_list.get(lkey, ())) + seen_lane[lkey]
                off_idx = slot_idx - (n_here - 1) / 2.0
                seen_lane[lkey] += 1
                lane_y = base + off_idx * step_here
                src_side = "bottom" if lane_y >= ys[grid[src][0]] + boxes[src][3] else "top"
                tgt_side = "bottom" if lane_y >= ys[grid[tgt][0]] + boxes[tgt][3] else "top"
                _, c1 = grid[src]
                _, c2 = grid[tgt]
                fx_src = (
                    0.25
                    if ((src, src_side) in adj_v_sides and c2 < c1)
                    else (0.75 if ((src, src_side) in adj_v_sides and c2 > c1) else _clamp(0.5 + off_idx * 0.10))
                )
                fx_tgt = (
                    0.25
                    if ((tgt, tgt_side) in adj_v_sides and c1 < c2)
                    else (0.75 if ((tgt, tgt_side) in adj_v_sides and c1 > c2) else _clamp(0.5 + off_idx * 0.10))
                )
                ex = (fx_src, 1.0 if src_side == "bottom" else 0.0)
                en = (fx_tgt, 1.0 if tgt_side == "bottom" else 0.0)
                d.page.corridor_route(
                    src_id,
                    tgt_id,
                    corridor_y=lane_y,
                    exit_port=ex,
                    entry_port=en,
                    label=lbl,
                    start=start,
                    end=end,
                    dashed=False,
                    label_padding=label_padding,
                    extra=extra,
                )
