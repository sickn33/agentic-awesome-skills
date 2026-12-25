"""Deterministic UML Sequence diagram builder with auto-widths, frames, and pagination."""

from __future__ import annotations

import math
import sys
from collections.abc import Sequence
from dataclasses import dataclass, field
from pathlib import Path

_SCRIPTS_DIR = str(Path(__file__).resolve().parents[1])
if _SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, _SCRIPTS_DIR)

from drawio_kit import DiagramBook, DiagramPage, _normalize_lines, load_presets, measure_text

_BAR_WIDTH = 12.0
_BAR_HALF = _BAR_WIDTH / 2.0
_SELF_LOOP_W = 46.0
_SELF_LOOP_H = 26.0
_ROLE_ROTATIONS: tuple[tuple[str, ...], ...] = (
    ("purple", "blue", "teal", "amber", "slate"),
    ("user", "core", "comp", "ext", "highlight"),
    ("accent", "card", "muted"),
)


@dataclass
class _Actor:
    key: str
    label: str
    role: str


@dataclass
class _MessageStep:
    src: str
    dst: str
    label: str
    reply: bool = False
    async_msg: bool = False
    kind: str | None = None
    activate_target: bool = False
    deactivate_source: bool = False


@dataclass
class _ActivateStep:
    actor: str
    active: bool


@dataclass
class _NoteStep:
    actor: str
    lines: list[str]
    side: str = "right"


@dataclass
class _FrameBlock:
    kind: str
    condition: str
    sections: list[tuple[str, list[object]]] = field(default_factory=list)


def _snap(val: float, grid: int = 10) -> int:
    return math.ceil(val / grid) * grid


def _hex_rgb(value: str) -> tuple[int, int, int] | None:
    v = str(value).strip().lstrip("#")
    if len(v) == 3:
        v = "".join(c * 2 for c in v)
    if len(v) != 6:
        return None
    try:
        return (int(v[0:2], 16), int(v[2:4], 16), int(v[4:6], 16))
    except ValueError:
        return None


def _perceived_luma(value: str) -> float | None:
    """Perceived luma in [0, 1] for light-vs-dark activation bar selection."""
    rgb = _hex_rgb(value)
    if rgb is None:
        return None
    r, g, b = rgb
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255.0


class SequenceDiagram:
    """Linear deterministic UML Sequence builder with automatic spacing and multi-page splits."""

    def __init__(
        self,
        title: str,
        *,
        preset: str = "pastel-technical",
        subtitle: str = "",
        max_page_height: int = 860,
        actor_min_w: int = 130,
        actor_h: int = 52,
        actor_gap: int = 70,
        step_y: int = 56,
        margin_x: int = 44,
        margin_y: int = 24,
        id_seed: str | None = None,
        presets_override: Path | None = None,
        include_user_config: bool = True,
    ) -> None:
        all_presets = load_presets(presets_override, include_user_config=include_user_config)
        if preset not in all_presets:
            raise KeyError(f"Unknown preset '{preset}'. Available: {', '.join(sorted(all_presets))}")
        self.title = title
        self.subtitle = subtitle
        self.preset_name = preset
        self.preset = all_presets[preset]
        self.font = self.preset.get("font", "Arial")
        self.max_page_height = max_page_height
        self.actor_min_w = actor_min_w
        self.actor_h = actor_h
        self.actor_gap = actor_gap
        self.step_y = step_y
        self.margin_x = margin_x
        self.margin_y = margin_y
        self.id_seed = id_seed
        self.presets_override = presets_override
        self.include_user_config = include_user_config

        self._actors: list[_Actor] = []
        self._actor_index: dict[str, int] = {}
        self._items: list[object] = []
        self._frame_stack: list[_FrameBlock] = []

    def _current_target(self) -> list[object]:
        if self._frame_stack:
            return self._frame_stack[-1].sections[-1][1]
        return self._items

    def _pick_actor_role(self, index: int) -> str:
        roles = self.preset.get("roles") or {}
        for rotation in _ROLE_ROTATIONS:
            avail = [r for r in rotation if r in roles]
            if avail:
                return avail[index % len(avail)]
        return next(iter(roles), "blue")

    def _check_actor(self, key: str) -> None:
        if key not in self._actor_index:
            raise KeyError(f"Unknown sequence actor '{key}'. Declared: {list(self._actor_index)}")

    def actor(self, key: str, label: str, *, role: str | None = None) -> str:
        """Register an actor column in left-to-right order."""
        if not key or not key.strip():
            raise ValueError("Actor key must be non-empty.")
        if key in self._actor_index:
            raise ValueError(f"Duplicate sequence actor key '{key}'.")
        eff_role = role or self._pick_actor_role(len(self._actors))
        self._actor_index[key] = len(self._actors)
        self._actors.append(_Actor(key=key, label=label, role=eff_role))
        return key

    def message(
        self,
        src: str,
        dst: str,
        label: str,
        *,
        reply: bool = False,
        async_msg: bool = False,
        kind: str | None = None,
        activate_target: bool = False,
        deactivate_source: bool = False,
    ) -> None:
        """Append a synchronous, asynchronous, reply, or self-call message."""
        self._check_actor(src)
        self._check_actor(dst)
        if not label or not label.strip():
            raise ValueError("Sequence message requires a non-empty label.")
        self._current_target().append(
            _MessageStep(
                src=src,
                dst=dst,
                label=label.strip(),
                reply=reply,
                async_msg=async_msg,
                kind=kind,
                activate_target=activate_target,
                deactivate_source=deactivate_source,
            )
        )

    def activate(self, actor_key: str) -> None:
        """Start an activation bar on an actor's lifeline."""
        self._check_actor(actor_key)
        self._current_target().append(_ActivateStep(actor=actor_key, active=True))

    def deactivate(self, actor_key: str) -> None:
        """End an activation bar on an actor's lifeline."""
        self._check_actor(actor_key)
        self._current_target().append(_ActivateStep(actor=actor_key, active=False))

    def note(self, actor_key: str, text: str | Sequence[str], *, side: str = "right") -> None:
        """Attach a side note next to an actor's lifeline."""
        self._check_actor(actor_key)
        if side not in ("right", "left"):
            raise ValueError(f"note side must be 'right' or 'left', got {side!r}")
        lines = _normalize_lines(text)
        if not lines:
            raise ValueError("Sequence note requires non-empty text.")
        self._current_target().append(_NoteStep(actor=actor_key, lines=lines, side=side))

    def begin_frame(self, kind: str, condition: str = "") -> None:
        """Start a combined fragment frame (alt, opt, loop, par, break, critical)."""
        if not kind or not kind.strip():
            raise ValueError("Frame kind must be non-empty.")
        frame = _FrameBlock(kind=kind.strip(), condition=condition.strip(), sections=[(condition.strip(), [])])
        self._current_target().append(frame)
        self._frame_stack.append(frame)

    def else_section(self, condition: str = "") -> None:
        """Add an else branch inside the currently open combined fragment frame."""
        if not self._frame_stack:
            raise ValueError("else_section() called with no open frame.")
        self._frame_stack[-1].sections.append((condition.strip(), []))

    def end_frame(self) -> None:
        """Close the innermost combined fragment frame."""
        if not self._frame_stack:
            raise ValueError("end_frame() called with no open frame.")
        self._frame_stack.pop()

    def _walk_items(self, items: Sequence[object]) -> list[object]:
        flat: list[object] = []
        for item in items:
            if isinstance(item, _FrameBlock):
                for _cond, body in item.sections:
                    flat.extend(self._walk_items(body))
            else:
                flat.append(item)
        return flat

    def _note_size(self, step: _NoteStep) -> tuple[float, float]:
        max_w = max(measure_text(line, 11, self.font) for line in step.lines)
        # +10px extra right width so wrapped text never touches the dog-ear folded corner.
        w = float(_snap(max(110.0, max_w + 36.0), 10))
        h = float(_snap(max(34.0, len(step.lines) * 15.0 + 16.0), 10))
        return w, h

    def _measure_item_height(self, item: object) -> float:
        if isinstance(item, _ActivateStep):
            return 0.0
        if isinstance(item, _MessageStep):
            lines = _normalize_lines(item.label)
            extra = (len(lines) - 1) * 16.0
            if item.src == item.dst:
                return max(float(self.step_y), _SELF_LOOP_H + 34.0) + extra
            return float(self.step_y) + extra
        if isinstance(item, _NoteStep):
            _nw, nh = self._note_size(item)
            return nh + 20.0
        if isinstance(item, _FrameBlock):
            total = 48.0  # top badge header space with clearance before first message label
            for idx, (_cond, body) in enumerate(item.sections):
                if idx > 0:
                    total += 40.0  # else divider + condition header + clearance
                for child in body:
                    total += self._measure_item_height(child)
            return total + 14.0
        return 0.0

    def _edge_dash_stroke(self) -> str:
        """Resolve the dash edge stroke from edges.dash.stroke with a solid fallback."""
        edges_cfg = self.preset.get("edges") or {}
        dash_cfg = edges_cfg.get("dash") if isinstance(edges_cfg.get("dash"), dict) else {}
        raw = str(dash_cfg.get("stroke") or "").strip()
        if not raw or raw.upper() == "#CBD5E1":
            return "#64748B"
        return raw

    def _bg_luminance(self) -> float | None:
        """Relative luminance of the page background (None when not resolvable)."""
        for key in ("background", "bg_color", "page_background", "canvas"):
            val = self.preset.get(key)
            if isinstance(val, str) and val.strip():
                lum = _perceived_luma(val)
                if lum is not None:
                    return lum
        return None

    def _bar_colors(self) -> tuple[str, str]:
        """High-contrast activation bar (fill, stroke) tuned to the page background."""
        lum = self._bg_luminance()
        if lum is not None and lum > 0.5:
            return "#E2E8F0", "#64748B"
        slate_cfg = (self.preset.get("roles") or {}).get("slate")
        slate_fill = str(slate_cfg.get("fill") or "#2B2544") if isinstance(slate_cfg, dict) else "#2B2544"
        edges_cfg = self.preset.get("edges") or {}
        dash_cfg = edges_cfg.get("dash") if isinstance(edges_cfg.get("dash"), dict) else {}
        dash_stroke = str(dash_cfg.get("stroke") or "").strip()
        if not dash_stroke or dash_stroke.upper() == "#CBD5E1":
            dash_stroke = "#ACA3CE"
        return slate_fill, dash_stroke

    def _compute_horizontal_layout(self) -> tuple[list[float], list[float], float]:
        """Compute actor box widths, lifeline center X coordinates, and total page width."""
        n = len(self._actors)
        actor_ws: list[float] = []
        for act in self._actors:
            lines = _normalize_lines(act.label)
            max_lw = max((measure_text(line, 13, self.font, bold=True) for line in lines), default=0.0)
            actor_ws.append(float(_snap(max(float(self.actor_min_w), max_lw + 32.0), 10)))

        # Center-to-center spacing between adjacent actors i and i+1.
        gaps = [float(_snap((actor_ws[i] + actor_ws[i + 1]) / 2.0 + self.actor_gap, 10)) for i in range(max(0, n - 1))]

        left_pad = float(self.margin_x)
        right_extra = 0.0
        all_flat = self._walk_items(self._items)
        for item in all_flat:
            if isinstance(item, _MessageStep):
                lines = _normalize_lines(item.label)
                lbl_w = max((measure_text(line, 12, self.font) for line in lines), default=0.0) + 56.0
                i, j = self._actor_index[item.src], self._actor_index[item.dst]
                if i == j:
                    needed_right = _SELF_LOOP_W + lbl_w + 16.0
                    if i < n - 1:
                        gaps[i] = max(gaps[i], float(_snap(needed_right + actor_ws[i + 1] / 2.0, 10)))
                    else:
                        right_extra = max(right_extra, needed_right - actor_ws[i] / 2.0)
                else:
                    lo, hi = min(i, j), max(i, j)
                    cur_span = sum(gaps[lo:hi])
                    if lbl_w > cur_span:
                        add_each = math.ceil((lbl_w - cur_span) / (hi - lo) / 10.0) * 10.0
                        for k in range(lo, hi):
                            gaps[k] += add_each
            elif isinstance(item, _NoteStep):
                nw, _nh = self._note_size(item)
                idx = self._actor_index[item.actor]
                if item.side == "right":
                    needed = _BAR_HALF + 16.0 + (nw + 10.0) + 18.0
                    if idx < n - 1:
                        gaps[idx] = max(gaps[idx], float(_snap(needed + _BAR_HALF + 14.0, 10)))
                    else:
                        right_extra = max(right_extra, needed - actor_ws[idx] / 2.0)
                else:
                    needed = _BAR_HALF + 16.0 + (nw + 10.0) + 18.0
                    if idx > 0:
                        gaps[idx - 1] = max(gaps[idx - 1], float(_snap(needed + _BAR_HALF + 14.0, 10)))
                    else:
                        left_pad = max(left_pad, float(_snap(needed - actor_ws[0] / 2.0 + self.margin_x, 10)))

        if gaps and max(gaps) <= min(gaps) * 1.45:
            gaps = [max(gaps)] * len(gaps)

        cx: list[float] = []
        cur_x = left_pad + actor_ws[0] / 2.0
        cx.append(cur_x)
        for g in gaps:
            cur_x += g
            cx.append(cur_x)

        total_w = float(_snap(cx[-1] + actor_ws[-1] / 2.0 + right_extra + self.margin_x, 10))
        return actor_ws, cx, total_w

    def _split_pages(self, usable_h: float) -> list[list[object]]:
        if not self._items:
            return [[]]
        pages: list[list[object]] = []
        cur_page: list[object] = []
        cur_h = 0.0
        for item in self._items:
            ih = self._measure_item_height(item)
            if cur_page and cur_h + ih > usable_h:
                pages.append(cur_page)
                cur_page = [item]
                cur_h = ih
            else:
                cur_page.append(item)
                cur_h += ih
        if cur_page:
            pages.append(cur_page)
        return pages

    def build_pages(self) -> list[DiagramPage]:
        """Build one or more DiagramPage instances with strict 4-layer z-order."""
        if self._frame_stack:
            raise ValueError(f"Unclosed sequence frame(s): {[f.kind for f in self._frame_stack]}")
        if not self._actors:
            raise ValueError("SequenceDiagram requires at least one actor.")

        header_h = 84.0 if self.subtitle else 56.0
        actor_top = self.margin_y + header_h + 10.0
        first_step_y = actor_top + self.actor_h + 38.0
        bottom_margin = 36.0
        usable_h = max(180.0, float(self.max_page_height) - first_step_y - bottom_margin)

        actor_ws, cx, total_w = self._compute_horizontal_layout()
        chunks = self._split_pages(usable_h)
        total_pages = len(chunks)

        # Carry active lifeline bars smoothly across page breaks.
        active_set: set[str] = set()
        pages: list[DiagramPage] = []

        for page_idx, chunk in enumerate(chunks, start=1):
            first_extra = 0.0
            for it in chunk:
                if isinstance(it, _ActivateStep):
                    continue
                if isinstance(it, _MessageStep):
                    first_extra = max(0, len(_normalize_lines(it.label)) - 1) * 16.0
                break
            page_first_y = first_step_y + first_extra
            content_h = sum(self._measure_item_height(it) for it in chunk)
            page_h = float(_snap(page_first_y + max(content_h, 60.0) + bottom_margin, 10))
            page_title = self.title if total_pages == 1 else f"{self.title} ({page_idx}/{total_pages})"
            seed = f"{self.id_seed}:p{page_idx}" if self.id_seed else None

            page = DiagramPage(
                page_title,
                preset=self.preset_name,
                width=total_w,
                height=page_h,
                id_seed=seed,
                presets_override=self.presets_override,
                include_user_config=self.include_user_config,
            )
            page.header(page_title, self.subtitle, x=self.margin_x, y=self.margin_y, w=total_w - 2 * self.margin_x)

            lifeline_top = actor_top + self.actor_h
            lifeline_bottom = page_h - bottom_margin + 8.0

            # Actor headers (nodes layer) and vertical dashed lifelines (edges layer).
            for idx, act in enumerate(self._actors):
                ax = cx[idx] - actor_ws[idx] / 2.0
                page.box(
                    ax,
                    actor_top,
                    actor_ws[idx],
                    self.actor_h,
                    act.label,
                    role=act.role,
                    font_size=13,
                    bold=True,
                    radius=8,
                    padding=8,
                )
                page.edge(
                    points=[(cx[idx], lifeline_top), (cx[idx], lifeline_bottom)],
                    kind="dash",
                    start="none",
                    end="none",
                    dashed=True,
                    stroke_width=1.4,
                )

            bar_starts: dict[str, float] = {k: lifeline_top + 10.0 for k in active_set}
            bar_intervals: list[tuple[str, float, float]] = []
            end_y = self._render_items(
                page, chunk, page_first_y, lifeline_top, cx, actor_ws, active_set, bar_starts, bar_intervals, depth=0
            )

            # Close any activation bars still open at the bottom of this page.
            for act_key in list(active_set):
                y0 = bar_starts.get(act_key, lifeline_top + 10.0)
                bar_intervals.append((act_key, y0, max(y0 + 20.0, min(lifeline_bottom - 8.0, end_y))))

            # Render activation bars on nodes layer so vertical dashed lifelines stay cleanly
            # behind each bar (validate_drawio skips empty narrow activation bars in EDGE_THROUGH_NODE).
            # High-contrast bars: light background -> slate-on-light; dark background -> deep fill.
            bar_fill, bar_stroke = self._bar_colors()
            for act_key, y0, y1 in bar_intervals:
                idx = self._actor_index[act_key]
                bh = max(16.0, y1 - y0)
                page._append_vertex(
                    "",
                    cx[idx] - _BAR_HALF,
                    y0,
                    _BAR_WIDTH,
                    bh,
                    f"rounded=0;fillColor={bar_fill};strokeColor={bar_stroke};strokeWidth=1.2;shadow=0;",
                    layer="nodes",
                    record_rect=False,
                )

            pages.append(page)

        return pages

    def _render_items(
        self,
        page: DiagramPage,
        items: Sequence[object],
        start_y: float,
        lifeline_top: float,
        cx: Sequence[float],
        actor_ws: Sequence[float],
        active_set: set[str],
        bar_starts: dict[str, float],
        bar_intervals: list[tuple[str, float, float]],
        *,
        depth: int = 0,
    ) -> float:
        cur_y = start_y
        for item in items:
            if isinstance(item, _ActivateStep):
                if item.active and item.actor not in active_set:
                    active_set.add(item.actor)
                    bar_starts[item.actor] = max(lifeline_top + 8.0, cur_y - 12.0)
                elif not item.active and item.actor in active_set:
                    active_set.discard(item.actor)
                    y0 = bar_starts.pop(item.actor, lifeline_top + 8.0)
                    bar_intervals.append((item.actor, y0, max(y0 + 18.0, cur_y - 6.0)))
            elif isinstance(item, _MessageStep):
                self._render_message(page, item, cur_y, cx, active_set, bar_starts, bar_intervals)
                cur_y += self._measure_item_height(item)
            elif isinstance(item, _NoteStep):
                self._render_note(page, item, cur_y, cx)
                cur_y += self._measure_item_height(item)
            elif isinstance(item, _FrameBlock):
                cur_y = self._render_frame(
                    page, item, cur_y, lifeline_top, cx, actor_ws, active_set, bar_starts, bar_intervals, depth
                )
        return cur_y

    def _render_message(
        self,
        page: DiagramPage,
        step: _MessageStep,
        y: float,
        cx: Sequence[float],
        active_set: set[str],
        bar_starts: dict[str, float],
        bar_intervals: list[tuple[str, float, float]],
    ) -> None:
        i = self._actor_index[step.src]
        j = self._actor_index[step.dst]
        if step.activate_target and step.dst not in active_set:
            active_set.add(step.dst)
            bar_starts[step.dst] = y - 6.0

        src_active = step.src in active_set
        dst_active = step.dst in active_set
        end_arrow = "open" if (step.reply or step.async_msg) else "block"
        eff_kind = step.kind or ("dash" if step.reply else "flow")
        eff_dashed: bool | None = True if step.reply else None

        if i == j:
            x0 = cx[i] + (_BAR_HALF if src_active else 0.0)
            pts = [
                (x0, y),
                (x0 + _SELF_LOOP_W, y),
                (x0 + _SELF_LOOP_W, y + _SELF_LOOP_H),
                (x0, y + _SELF_LOOP_H),
            ]
            page.edge(
                points=pts,
                kind=eff_kind,
                start="none",
                end=end_arrow,
                dashed=eff_dashed,
                stroke_width=1.8,
            )
            page.edge_label(
                step.label,
                x0 + _SELF_LOOP_W + 8.0,
                y + _SELF_LOOP_H / 2.0,
                side="center",
                x=x0 + _SELF_LOOP_W + 8.0,
                italic=step.reply,
            )
        else:
            direction = 1.0 if j > i else -1.0
            x1 = cx[i] + (direction * _BAR_HALF if src_active else 0.0)
            x2 = cx[j] - (direction * _BAR_HALF if dst_active else 0.0)
            page.edge(
                points=[(x1, y), (x2, y)],
                kind=eff_kind,
                start="none",
                end=end_arrow,
                dashed=eff_dashed,
                stroke_width=1.8,
            )
            page.edge_label(
                step.label,
                (x1 + x2) / 2.0,
                y,
                side="above",
                italic=step.reply,
                pad_y=3,
                pad_x=7,
            )

        if step.deactivate_source and step.src in active_set:
            active_set.discard(step.src)
            y0 = bar_starts.pop(step.src, y - 16.0)
            y_end = (y + _SELF_LOOP_H + 6.0) if i == j else (y + 6.0)
            bar_intervals.append((step.src, y0, y_end))

    def _render_note(self, page: DiagramPage, step: _NoteStep, y: float, cx: Sequence[float]) -> None:
        idx = self._actor_index[step.actor]
        nw, nh = self._note_size(step)
        nx = (cx[idx] + _BAR_HALF + 12.0) if step.side == "right" else (cx[idx] - _BAR_HALF - 12.0 - (nw + 10.0))
        ny = y - 10.0
        roles = self.preset.get("roles") or {}
        note_role = next((r for r in ("note", "amber", "slate", "muted", "card") if r in roles), None)
        # Classic UML dog-ear note shape; +10px right width keeps text off the folded corner.
        page.box(
            nx,
            ny,
            nw + 10.0,
            nh,
            step.lines,
            role=note_role or "note",
            font_size=11,
            align="left",
            padding=8,
            radius=6,
            stroke_width=1.2,
            extra="shape=note;size=12;whiteSpace=wrap;backgroundOutline=1;",
        )

    def _render_frame(
        self,
        page: DiagramPage,
        frame: _FrameBlock,
        start_y: float,
        lifeline_top: float,
        cx: Sequence[float],
        actor_ws: Sequence[float],
        active_set: set[str],
        bar_starts: dict[str, float],
        bar_intervals: list[tuple[str, float, float]],
        depth: int,
    ) -> float:
        inset = depth * 12.0
        fx0 = max(16.0, cx[0] - actor_ws[0] / 2.0 - 12.0 + inset)
        fx1 = min((page.width or 1000.0) - 16.0, cx[-1] + actor_ws[-1] / 2.0 + 12.0 - inset)
        fw = fx1 - fx0
        frame_top = start_y - 16.0

        # High-contrast frame/divider stroke: resolve from edges.dash.stroke, never faint #CBD5E1.
        frame_stroke = self._edge_dash_stroke()
        zone_cfg = (self.preset.get("roles") or {}).get("zone", {})
        badge_fill = self.preset.get("legend_fill", zone_cfg.get("fill", "#F8FAFC"))
        badge_color = zone_cfg.get("font", self.preset.get("text_color", "#1E293B"))

        # UML 2.5 alt/par activation lifecycle: mutually exclusive branches must each own a
        # clean activation segment instead of leaking one branch's bar into the next.
        lifecycle = frame.kind.lower() in ("alt", "par") and len(frame.sections) >= 2
        entry_active = set(active_set) if lifecycle else set()
        section_ends: list[set[str]] = []

        cur_y = start_y + 38.0
        dividers: list[tuple[float, str]] = []
        for s_idx, (cond, body) in enumerate(frame.sections):
            if s_idx > 0:
                div_y = cur_y - 16.0
                dividers.append((div_y, cond))
                if lifecycle:
                    # Close any bars currently open at the divider...
                    for a in sorted(active_set):
                        y0 = bar_starts.pop(a, div_y - 40.0)
                        bar_intervals.append((a, y0, max(y0 + 16.0, div_y - 6.0)))
                    # ...then restore entry-active actors that actually participate in this branch
                    # (via a message) so a silent/timed-out actor never gets an orphan floating bar.
                    branch_actors = {
                        a for it in self._walk_items(body) if isinstance(it, _MessageStep) for a in (it.src, it.dst)
                    }
                    active_set.clear()
                    for a in entry_active:
                        if a in branch_actors:
                            active_set.add(a)
                            bar_starts[a] = div_y + 18.0
                cur_y += 40.0
            cur_y = self._render_items(
                page, body, cur_y, lifeline_top, cx, actor_ws, active_set, bar_starts, bar_intervals, depth=depth + 1
            )
            if lifecycle:
                section_ends.append(set(active_set))

        frame_bottom = cur_y - 8.0
        fh = max(48.0, frame_bottom - frame_top)

        if lifecycle and section_ends:
            # Close any bars left open only in the final branch at frame_bottom - 6;
            # an actor remains active after the frame only if every branch kept it active.
            post_active = set(section_ends[0])
            for s_end in section_ends[1:]:
                post_active &= s_end
            for a in sorted(active_set - post_active):
                y0 = bar_starts.pop(a, frame_bottom - 40.0)
                bar_intervals.append((a, y0, max(y0 + 16.0, frame_bottom - 6.0)))
            active_set.clear()
            active_set.update(post_active)
            for a in sorted(post_active):
                bar_starts[a] = frame_bottom

        # Dashed combined-fragment frame on bg layer (container=1 so never triggers overlap).
        page._append_vertex(
            "",
            fx0,
            frame_top,
            fw,
            fh,
            f"rounded=1;arcSize=6;absoluteArcSize=1;container=1;dashed=1;dashPattern=5 4;"
            f"fillColor=none;strokeColor={frame_stroke};strokeWidth=1.3;shadow=0;",
            layer="bg",
            record_rect=False,
        )

        # Top-left fragment kind + guard badge on labels layer.
        header_txt = f"{frame.kind}  {frame.condition}".strip()
        badge_w = min(fw - 16.0, max(76.0, measure_text(header_txt, 11, self.font, bold=True) + 22.0))
        page.text(
            fx0 + 8.0,
            frame_top + 4.0,
            badge_w,
            20.0,
            header_txt,
            font_size=11,
            color=badge_color,
            bold=True,
            align="left",
            bg=badge_fill,
            layer="labels",
            extra=f"strokeColor={frame_stroke};strokeWidth=1;rounded=1;arcSize=4;spacingLeft=6;",
        )

        # Horizontal dashed else dividers (recognized as is_divider by validate_drawio.py)
        # with clean framed guard badges that never punch a hole in the lifelines.
        for div_y, cond in dividers:
            page.edge(
                points=[(fx0 + 2.0, div_y), (fx1 - 2.0, div_y)],
                kind="dash",
                start="none",
                end="none",
                dashed=True,
                stroke_width=1.2,
                stroke=frame_stroke,
            )
            else_txt = f"[{cond.strip('[]')}]" if cond else "[else]"
            ew = min(fw - 20.0, max(64.0, measure_text(else_txt, 11, self.font) + 18.0))
            page.text(
                fx0 + 8.0,
                div_y + 4.0,
                ew,
                18.0,
                else_txt,
                font_size=11,
                color=badge_color,
                align="left",
                bg=badge_fill,
                layer="labels",
                extra=f"strokeColor={frame_stroke};strokeWidth=1;rounded=1;arcSize=4;spacingLeft=6;",
            )

        return frame_bottom + 24.0

    def build_book(self) -> DiagramBook:
        """Build a DiagramBook containing all generated sequence diagram pages."""
        book = DiagramBook()
        for page in self.build_pages():
            book.add_page(page)
        return book
