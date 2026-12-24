"""C4 model (Context, Container, Component) builder on top of drawio_kit.DiagramPage."""

from __future__ import annotations

import html
import sys
from collections.abc import Sequence
from pathlib import Path

_SCRIPTS_DIR = str(Path(__file__).resolve().parents[1])
if _SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, _SCRIPTS_DIR)

from drawio_kit import DiagramPage, Rect, _normalize_lines

_ROLE_ORDER: dict[str, tuple[str, ...]] = {
    "person": ("purple", "user", "accent", "blue"),
    "system": ("blue", "core", "accent", "card"),
    "external": ("slate", "ext", "muted", "card"),
    "container": ("blue", "comp", "card"),
    "database": ("teal", "db", "card", "blue"),
    "queue": ("amber", "comp", "card"),
    "component": ("teal", "comp", "card", "blue"),
    "boundary": ("zone",),
}


class C4Diagram:
    """Thin semantic builder over DiagramPage for C4 Context, Container, and Component views."""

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

    def _pick_role(self, kind: str) -> str:
        roles = self.page.preset.get("roles") or {}
        for candidate in _ROLE_ORDER.get(kind, ()):
            if candidate in roles:
                return candidate
        return next(iter(roles), "blue")

    def _use_card(self, role: str) -> bool:
        cfg = (self.page.preset.get("roles") or {}).get(role)
        return isinstance(cfg, dict) and "accent" in cfg

    def _render_element(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        name: str,
        tag: str,
        description: str | Sequence[str],
        *,
        role: str,
        shape: str = "rect",
    ) -> str:
        body_lines: list[str] = [tag] if tag else []
        if description:
            body_lines.extend(_normalize_lines(description))

        if shape == "rect" and self._use_card(role):
            return self.page.card(
                x,
                y,
                w,
                h,
                name,
                body_lines,
                role=role,
                title_size=15,
                body_size=12,
                padding=12,
                radius=10,
            )

        if shape == "cylinder" and self._use_card(role):
            return self._render_cylinder_card(x, y, w, h, name, body_lines, role=role)

        all_lines = [name, *body_lines]
        font_size = 11 if shape == "cylinder" else 12
        return self.page.box(
            x,
            y,
            w,
            h,
            all_lines,
            role=role,
            shape=shape,
            font_size=font_size,
            padding=8,
        )

    def _render_cylinder_card(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        name: str,
        body_lines: Sequence[str],
        *,
        role: str,
    ) -> str:
        """Render a database/queue cylinder with card typography (bold accent title + 12px body)."""
        roles = self.page.preset.get("roles") or {}
        preset = self.page.preset
        cfg = roles.get(role) if isinstance(roles.get(role), dict) else {}
        fill = str(cfg.get("fill") or "#EAF1FB")
        stroke = str(cfg.get("stroke") or "#3B6FD4")
        accent = str(cfg.get("accent") or stroke)
        body_color = str(cfg.get("font") or preset.get("text_color") or "#12213A")
        font = str(preset.get("font") or self.page.font or "Arial")

        # Extra top padding for the cylinder lid (cylinder3 size=12 eats vertical space).
        needed_h = 26.0 + 18.0 + len(body_lines) * 16.0 + 8.0 + 14.0
        cyl_h = max(float(h), needed_h)

        self.page._assert_bounds(f"c4-cylinder:{name}", x, y, w, cyl_h)
        self.page._assert_fit(
            [name], w, cyl_h, 15, bold=True, italic=False, padding_x=12, padding_y=26, context=f"c4-cylinder:{name}"
        )
        if body_lines:
            self.page._assert_fit(
                body_lines,
                w,
                max(24.0, cyl_h - 32.0),
                12,
                bold=False,
                italic=False,
                padding_x=12,
                padding_y=12,
                context=f"c4-cylinder:{name}",
            )

        esc = html.escape
        parts: list[str] = [
            f'<div style="font-size:15px;font-weight:bold;color:{accent};line-height:1.2;">{esc(name)}</div>'
        ]
        for line in body_lines:
            parts.append(f'<div style="font-size:12px;color:{body_color};line-height:1.35;">{esc(line)}</div>')

        style = (
            "shape=cylinder3;boundedLbl=1;size=12;html=1;whiteSpace=wrap;overflow=hidden;"
            f"fontFamily={font};fillColor={fill};strokeColor={stroke};strokeWidth=1.4;"
            f"fontColor={body_color};align=left;verticalAlign=top;"
            "spacingTop=26;spacingLeft=12;spacingRight=12;spacingBottom=8;shadow=0;"
        )
        return self.page._append_vertex("".join(parts), x, y, w, cyl_h, style, layer="nodes")

    def rect(self, cid: str) -> Rect:
        return self.page.rect(cid)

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
        self.page.header(title, subtitle, eyebrow, x=x, y=y, w=w)

    def text(self, *args, **kwargs) -> str:
        return self.page.text(*args, **kwargs)

    def edge_label(self, *args, **kwargs) -> str:
        return self.page.edge_label(*args, **kwargs)

    def corridor_route(self, *args, **kwargs) -> str:
        return self.page.corridor_route(*args, **kwargs)

    def fan_out(self, *args, **kwargs) -> list[str]:
        return self.page.fan_out(*args, **kwargs)

    def to_element(self):
        return self.page.to_element()

    def person(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        name: str,
        description: str | Sequence[str] = "",
        *,
        external: bool = False,
        role: str | None = None,
    ) -> str:
        """Add a C4 Person or External Person element."""
        tag = "[External Person]" if external else "[Person]"
        kind = "external" if external else "person"
        return self._render_element(x, y, w, h, name, tag, description, role=role or self._pick_role(kind))

    def system(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        name: str,
        description: str | Sequence[str] = "",
        *,
        external: bool = False,
        role: str | None = None,
    ) -> str:
        """Add a C4 Software System or External System element."""
        tag = "[External System]" if external else "[Software System]"
        kind = "external" if external else "system"
        return self._render_element(x, y, w, h, name, tag, description, role=role or self._pick_role(kind))

    def container(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        name: str,
        technology: str,
        description: str | Sequence[str] = "",
        *,
        database: bool = False,
        queue: bool = False,
        role: str | None = None,
    ) -> str:
        """Add a C4 Container element (optionally rendered as a cylinder3 database or queue role)."""
        if database:
            kind, shape = "database", "cylinder"
        elif queue:
            kind, shape = "queue", "rect"
        else:
            kind, shape = "container", "rect"
        tag = f"[Container: {technology}]" if technology else "[Container]"
        return self._render_element(
            x,
            y,
            w,
            h,
            name,
            tag,
            description,
            role=role or self._pick_role(kind),
            shape=shape,
        )

    def component(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        name: str,
        technology: str,
        description: str | Sequence[str] = "",
        *,
        role: str | None = None,
    ) -> str:
        """Add a C4 Component element."""
        tag = f"[Component: {technology}]" if technology else "[Component]"
        return self._render_element(
            x,
            y,
            w,
            h,
            name,
            tag,
            description,
            role=role or self._pick_role("component"),
        )

    def boundary(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        title: str,
        *,
        kind: str = "System Boundary",
        role: str | None = None,
    ) -> str:
        """Add a dashed C4 System, Container, or Enterprise boundary zone."""
        zone_title = f"{title} [{kind}]" if kind else title
        return self.page.zone(x, y, w, h, zone_title, role=role or self._pick_role("boundary"))

    def rel(
        self,
        source: str,
        target: str,
        label: str,
        technology: str = "",
        *,
        points: Sequence[tuple[float, float]] = (),
        exit_port: tuple[float, float] | None = None,
        entry_port: tuple[float, float] | None = None,
        dashed: bool | None = None,
        kind: str | None = None,
        **edge_kwargs,
    ) -> str:
        """Add a labeled C4 relationship edge with optional [technology] second line."""
        if not label or not label.strip():
            raise ValueError("C4 rel() requires a non-empty relationship label.")
        edge_lines: str | list[str] = (
            [label.strip(), f"[{technology.strip()}]"] if technology.strip() else label.strip()
        )
        resolved_kind = kind or ("dash" if dashed else "flow")
        return self.page.edge(
            source,
            target,
            label=edge_lines,
            points=points,
            kind=resolved_kind,
            dashed=dashed,
            exit_port=exit_port,
            entry_port=entry_port,
            **edge_kwargs,
        )

    def legend(
        self,
        x: float,
        y: float,
        w: float = 320,
        *,
        title: str = "C4 Legend",
        items: Sequence[tuple[str, str]] | None = None,
        elements: Sequence[tuple[str, str]] | None = None,
        footnote: str | Sequence[str] | None = None,
    ) -> str:
        """Add a C4 legend box.

        Backward compatible: when ``elements`` is None the box is a compact edge-only
        legend (delegated to ``page.legend``).  When ``elements`` is provided, small
        20x12 colored swatches with matching role fill+stroke and label text are drawn
        inside the same legend frame, above the edge samples; the frame height is sized
        to fit elements + edges + footnote cleanly.
        """
        default_items: list[tuple[str, str]] = [
            ("flow", "Sync call"),
            ("dash", "Async event"),
        ]
        if elements is None:
            return self.page.legend(x, y, w, items or default_items, title=title, footnote=footnote)

        preset = self.page.preset
        roles = preset.get("roles") or {}
        zone_cfg = roles.get("zone") if isinstance(roles.get("zone"), dict) else {}
        frame_fill = str(preset.get("legend_fill") or zone_cfg.get("fill") or "#F8FAFC")
        frame_stroke = str(preset.get("legend_stroke") or zone_cfg.get("stroke") or "#64748B")
        text_color = str(preset.get("text_color") or "#12213A")
        edge_items: list[tuple[str, str]] = list(items) if items else list(default_items)
        fn_lines: list[str] = _normalize_lines(footnote) if footnote else []

        swatch_h = 20.0
        edge_row_h = 20.0
        fn_row_h = 14.0
        frame_h = (
            12.0  # top pad
            + 20.0  # title row
            + 4.0  # gap
            + len(elements) * swatch_h
            + (6.0 if elements else 0.0)
            + len(edge_items) * edge_row_h
            + ((6.0 + len(fn_lines) * fn_row_h) if fn_lines else 0.0)
            + 12.0  # bottom pad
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
            x + 10.0,
            y + 8.0,
            w - 20.0,
            18.0,
            title,
            font_size=12,
            color=text_color,
            bold=True,
            align="left",
            layer="labels",
        )

        ry = y + 32.0
        for role_or_kind, label in elements:
            resolved_role = role_or_kind if role_or_kind in roles else self._pick_role(role_or_kind)
            cfg = roles.get(resolved_role) if isinstance(roles.get(resolved_role), dict) else {}
            s_fill = str(cfg.get("fill") or (roles.get("card") or {}).get("fill") or "#E2E8F0")
            s_stroke = str(cfg.get("stroke") or (roles.get("card") or {}).get("stroke") or "#64748B")
            self.page._append_vertex(
                "",
                x + 10.0,
                ry + 3.0,
                20.0,
                12.0,
                f"rounded=0;fillColor={s_fill};strokeColor={s_stroke};strokeWidth=1;shadow=0;",
                layer="labels",
                record_rect=False,
            )
            self.page.text(
                x + 38.0,
                ry,
                w - 48.0,
                18.0,
                label,
                font_size=11,
                color=text_color,
                align="left",
                layer="labels",
            )
            ry += swatch_h

        if elements:
            ry += 6.0

        for kind, label in edge_items:
            line_y = ry + 9.0
            self.page.edge(
                points=[(x + 10.0, line_y), (x + 34.0, line_y)],
                kind=kind,
                start="none",
                end="block",
                dashed=(kind == "dash"),
                stroke_width=1.4,
            )
            self.page.text(
                x + 42.0,
                ry,
                w - 52.0,
                18.0,
                label,
                font_size=11,
                color=text_color,
                align="left",
                layer="labels",
            )
            ry += edge_row_h

        if fn_lines:
            ry += 6.0
            for line in fn_lines:
                self.page.text(
                    x + 10.0,
                    ry,
                    w - 20.0,
                    14.0,
                    line,
                    font_size=10,
                    color=str(preset.get("muted_color") or "#5C6B82"),
                    align="left",
                    layer="labels",
                )
                ry += fn_row_h

        return frame_cid
