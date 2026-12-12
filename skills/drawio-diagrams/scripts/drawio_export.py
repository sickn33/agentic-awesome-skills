#!/usr/bin/env python3
"""Cross-platform Draw.io Desktop CLI exporter using only the Python standard library.

On macOS, launches draw.io.app via Launch Services using `open -a` with kqueue
NOTE_EXITSTATUS tracking instead of invoking the inner Electron binary directly.
That avoids electron/electron#52815 while keeping relative paths, stdio streams,
and real exit codes.

On headless Linux when DISPLAY and WAYLAND_DISPLAY are unset, wraps draw.io
including explicit DRAWIO_BIN overrides in `xvfb-run -a` when available.

On Windows, checks standard Draw.io Desktop installation paths when `draw.io.exe`
is not on PATH.
"""

from __future__ import annotations

import argparse
import os
import re
import select
import shutil
import signal
import subprocess
import sys
import tempfile
import time
import unicodedata
import uuid
import xml.etree.ElementTree as ET
from collections.abc import Callable
from contextlib import closing, suppress
from pathlib import Path

# Darwin sys/event.h defines NOTE_EXITSTATUS; Python exposes only NOTE_EXIT.
NOTE_EXITSTATUS = 0x04000000

VALID_FORMATS = frozenset({"png", "svg", "pdf", "xml"})

_LONG_VALUE_FLAGS = frozenset(
    [
        "timeout",
        "output",
        "format",
        "layout",
        "mermaid-image",
        "quality",
        "embed-svg-fonts",
        "border",
        "scale",
        "width",
        "height",
        "size",
        "page-index",
        "layers",
        "page-range",
        "zoom",
        "theme",
        "svg-theme",
        "svg-links-target",
        "html-theme",
        "html-zoom",
        "html-lightbox",
        "html-layers",
        "html-tags",
        "html-fit",
        "html-link-target",
        "html-link-color",
        "html-edit-link",
    ]
)

_SHORT_VALUE_FLAGS = dict(
    zip(
        "ofqbsplgz",
        ("output", "format", "quality", "border", "scale", "page-index", "layers", "page-range", "zoom"),
        strict=True,
    )
)


def resolve_macos_app() -> Path | None:
    """Locate draw.io.app on macOS."""
    env_app = os.environ.get("DRAWIO_APP")
    if env_app:
        p = Path(env_app).expanduser()
        if p.exists():
            return p
    for candidate in (Path("/Applications/draw.io.app"), Path.home() / "Applications/draw.io.app"):
        if candidate.exists():
            return candidate
    return None


def _windows_cli_candidates() -> list[Path]:
    """Return standard Windows Draw.io Desktop executable locations."""
    candidates: list[Path] = []
    for env_var, rel in (
        ("ProgramFiles", Path("draw.io/draw.io.exe")),
        ("ProgramFiles(x86)", Path("draw.io/draw.io.exe")),
        ("LOCALAPPDATA", Path("Programs/draw.io/draw.io.exe")),
    ):
        base = os.environ.get(env_var)
        if base:
            candidates.append(Path(base) / rel)
    candidates.append(Path(r"C:\Program Files\draw.io\draw.io.exe"))
    return candidates


def resolve_cli_binary() -> str | None:
    """Locate a non-macOS CLI executable (or explicit DRAWIO_BIN override)."""
    env_bin = os.environ.get("DRAWIO_BIN")
    if env_bin:
        return env_bin
    for name in ("drawio", "draw.io", "draw.io.exe"):
        found = shutil.which(name)
        if found:
            return found
    if sys.platform == "win32":
        for candidate in _windows_cli_candidates():
            if candidate.is_file():
                return str(candidate)
    return None


def _maybe_wrap_xvfb(cmd: list[str]) -> list[str]:
    """Wrap Linux CLI command in `xvfb-run -a` when running headless."""
    if not sys.platform.startswith("linux"):
        return cmd
    if os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY"):
        return cmd
    if Path(cmd[0]).name == "xvfb-run":
        return cmd
    xvfb = shutil.which("xvfb-run")
    return [xvfb, "-a", *cmd] if xvfb else cmd


def rewrite_launch_services_args(argv: list[str], cwd: Path | None = None) -> tuple[list[str], bool]:
    """Convert relative input/output paths to absolute paths for Launch Services."""
    base = cwd or Path.cwd()

    def absolutize(path_str: str) -> str:
        return path_str if os.path.isabs(path_str) else str((base / path_str).resolve())

    args: list[str] = []
    batch = False
    index = 0
    while index < len(argv):
        token = argv[index]
        if token == "--":
            args.extend(("--", *(absolutize(p) for p in argv[index + 1 :])))
            break
        option = ""
        if token.startswith("--"):
            flag, separator, attached = token[2:].partition("=")
            batch |= (not separator) and flag in {"export", "version", "help"}
            if flag in _LONG_VALUE_FLAGS:
                option = flag
                if separator:
                    if option == "output" and attached:
                        token = "--output=" + absolutize(attached)
                    option = ""
        elif token.startswith("-") and len(token) > 1:
            batch |= token in {"-V", "-h"}
            for pos, flag in enumerate(token[1:], start=1):
                batch |= flag == "x"
                if flag in _SHORT_VALUE_FLAGS:
                    option = _SHORT_VALUE_FLAGS[flag]
                    attached = token[pos + 1 :]
                    if attached:
                        if option == "output":
                            token = token[: pos + 1] + absolutize(attached)
                        option = ""
                    break
        else:
            token = absolutize(token)
        args.append(token)
        index += 1
        if option and index < len(argv) and not argv[index].startswith("-"):
            value = argv[index]
            args.append(absolutize(value) if option == "output" and value else value)
            index += 1
    return args, batch


def _terminate_macos_drawio(pattern: str, app_pid: int | None) -> None:
    """Terminate a timed-out macOS draw.io instance matching our unique launch_id."""
    pids_to_kill: set[int] = set()
    res = subprocess.run(
        ["/usr/bin/pgrep", "-u", str(os.getuid()), "-f", pattern],
        check=False,
        capture_output=True,
        text=True,
    )
    for tok in res.stdout.split():
        if tok.isdigit():
            pids_to_kill.add(int(tok))
    if app_pid is not None and not pids_to_kill:
        # Only signal cached app_pid if pgrep couldn't inspect it; verify via ps first.
        ps_out = subprocess.run(
            ["/bin/ps", "-p", str(app_pid), "-o", "command="],
            check=False,
            capture_output=True,
            text=True,
        ).stdout
        if re.search(pattern, ps_out):
            pids_to_kill.add(app_pid)
    for pid in pids_to_kill:
        with suppress(ProcessLookupError, PermissionError):
            os.kill(pid, signal.SIGTERM)
    if pids_to_kill:
        time.sleep(0.2)
        for pid in pids_to_kill:
            with suppress(ProcessLookupError, PermissionError):
                os.kill(pid, signal.SIGKILL)


def _macos_launch_services_run(app_path: Path, raw_args: list[str], timeout: float) -> tuple[int | None, str, str]:
    """Execute draw.io batch CLI via macOS Launch Services and return (returncode_or_None, stdout, stderr)."""
    args, _ = rewrite_launch_services_args(raw_args)
    launch_id = "--drawio-launch=" + uuid.uuid4().hex
    pattern = re.escape(app_path.name) + r"/Contents/MacOS/.* " + launch_id

    with tempfile.TemporaryDirectory(prefix="drawio-export-") as tmp:
        out_path = Path(tmp) / "stdout"
        err_path = Path(tmp) / "stderr"
        out_path.touch()
        err_path.touch()

        cmd = [
            "/usr/bin/open",
            "-a",
            str(app_path),
            "-g",
            "-n",
            "-W",
            "--stdout",
            str(out_path),
            "--stderr",
            str(err_path),
            "--args",
            launch_id,
            *args,
        ]

        deadline = time.monotonic() + timeout
        status: int | None = None
        app_pid: int | None = None
        kevent_registered = False
        with closing(select.kqueue()) as queue, subprocess.Popen(cmd) as launcher:
            events: list[select.kevent] = []
            while launcher.poll() is None:
                if time.monotonic() > deadline:
                    launcher.kill()
                    launcher.wait()
                    _terminate_macos_drawio(pattern, app_pid)
                    raise TimeoutError(f"draw.io export timed out after {timeout}s")
                pids = subprocess.run(
                    ["/usr/bin/pgrep", "-u", str(os.getuid()), "-f", pattern],
                    check=False,
                    capture_output=True,
                    text=True,
                ).stdout.split()
                if len(pids) == 1 and pids[0].isdigit():
                    app_pid = int(pids[0])
                    ev = select.kevent(
                        app_pid,
                        filter=select.KQ_FILTER_PROC,
                        flags=select.KQ_EV_ADD | select.KQ_EV_ONESHOT,
                        fflags=select.KQ_NOTE_EXIT | NOTE_EXITSTATUS,
                    )
                    try:
                        events = queue.control([ev], 1, 0)
                        kevent_registered = True
                    except ProcessLookupError:
                        kevent_registered = False
                    break
                time.sleep(0.02)

            remaining = max(0.1, deadline - time.monotonic())
            try:
                launcher_rc = launcher.wait(timeout=remaining)
            except subprocess.TimeoutExpired as exc:
                launcher.kill()
                launcher.wait()
                _terminate_macos_drawio(pattern, app_pid)
                raise TimeoutError(f"draw.io export timed out after {timeout}s") from exc

            if launcher_rc:
                status = launcher_rc
            elif kevent_registered:
                events = events or queue.control([], 1, 0.3)
                if events and (events[0].fflags & NOTE_EXITSTATUS):
                    status = os.waitstatus_to_exitcode(events[0].data & 0xFFFF)

        stdout = out_path.read_text(encoding="utf-8", errors="replace")
        stderr = err_path.read_text(encoding="utf-8", errors="replace")
        if status is not None and status < 0:
            status = 128 - status
        return status, stdout, stderr


def run_drawio_cli(raw_args: list[str], *, timeout: float = 60.0) -> tuple[int | None, str, str]:
    """Invoke draw.io CLI safely on macOS, Linux, or Windows."""
    explicit_bin = os.environ.get("DRAWIO_BIN")
    if explicit_bin:
        cmd = _maybe_wrap_xvfb([explicit_bin, *raw_args])
        res = subprocess.run(cmd, check=False, capture_output=True, text=True, timeout=timeout)
        return res.returncode, res.stdout, res.stderr

    if sys.platform == "darwin":
        app = resolve_macos_app()
        if app is None:
            raise FileNotFoundError(
                "draw.io.app not found in /Applications or ~/Applications. "
                "Install Draw.io Desktop (e.g. `brew install --cask drawio`) or set DRAWIO_APP."
            )
        return _macos_launch_services_run(app, raw_args, timeout=timeout)

    binary = resolve_cli_binary()
    if binary is None:
        raise FileNotFoundError(
            "drawio CLI not found in PATH or standard install locations. Install Draw.io Desktop or set DRAWIO_BIN."
        )
    cmd = _maybe_wrap_xvfb([binary, *raw_args])
    res = subprocess.run(cmd, check=False, capture_output=True, text=True, timeout=timeout)
    return res.returncode, res.stdout, res.stderr


def slugify_page(name: str, index: int) -> str:
    """Create a filesystem-safe ASCII/Unicode slug for a diagram page name."""
    norm = unicodedata.normalize("NFKC", name).strip().lower()
    slug = re.sub(r"[^\w-]+", "-", norm, flags=re.UNICODE).strip("-_")
    return slug or f"page-{index:02d}"


def list_pages(drawio_file: Path) -> list[tuple[int, str, str]]:
    """Return [(1-based index, diagram_id, diagram_name), ...] from a .drawio file."""
    root = ET.parse(drawio_file).getroot()
    pages: list[tuple[int, str, str]] = []
    for idx, diag in enumerate(root.findall("diagram"), start=1):
        pages.append((idx, diag.get("id") or f"page-{idx}", diag.get("name") or f"Page {idx}"))
    return pages


def build_export_args(
    source: Path,
    output: Path,
    fmt: str,
    *,
    page_index: int | None = None,
    scale: float = 2.0,
    border: int = 15,
    theme: str = "light",
    embed_diagram: bool = False,
    embed_svg_fonts: bool = False,
    uncompressed: bool = False,
    crop: bool = False,
) -> list[str]:
    """Assemble deterministic draw.io CLI arguments for a single export target."""
    if fmt not in VALID_FORMATS:
        raise ValueError(f"Unsupported format '{fmt}'. Expected one of: {', '.join(sorted(VALID_FORMATS))}")
    args = ["--export", "--disable-update", "--format", fmt]
    if fmt != "xml":
        args.extend(["--theme", theme, "--border", str(border)])
    if page_index is not None and fmt != "xml":
        args.extend(["--page-index", str(page_index)])
    if fmt == "png":
        args.extend(["--scale", str(int(scale) if scale == int(scale) else scale)])
        if embed_diagram:
            args.append("--embed-diagram")
    elif fmt == "svg":
        if embed_diagram:
            args.append("--embed-diagram")
        args.extend(["--embed-svg-fonts", "true" if embed_svg_fonts else "false"])
    elif fmt == "pdf":
        if embed_diagram:
            args.append("--embed-diagram")
        if crop:
            args.append("--crop")
    elif fmt == "xml" and uncompressed:
        args.append("--uncompressed")
    args.extend(["--output", str(output), str(source)])
    return args


def _run_and_verify_export(cli_args: list[str], dest: Path, timeout: float) -> None:
    """Invoke draw.io CLI and confirm dest was freshly written and non-empty."""
    prev_mtime_ns = dest.stat().st_mtime_ns if dest.exists() else None
    rc, stdout, stderr = run_drawio_cli(cli_args, timeout=timeout)
    exists_non_empty = dest.is_file() and dest.stat().st_size > 0
    freshly_written = exists_non_empty and (prev_mtime_ns is None or dest.stat().st_mtime_ns != prev_mtime_ns)
    if rc is None:
        if not freshly_written:
            raise RuntimeError(
                f"draw.io exited before status could be read and did not update {dest}:\n{stdout}\n{stderr}"
            )
    elif rc != 0 or not freshly_written:
        raise RuntimeError(f"draw.io export failed (rc={rc}) for {dest}:\n{stdout}\n{stderr}")


def _export_atomically(dest: Path, make_args: Callable[[Path], list[str]], timeout: float) -> None:
    """Export into a fresh sibling temp file with the same extension, then atomically replace dest."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    suffix = dest.suffix or ".tmp"
    tmp_dest = dest.parent / f".{dest.stem}.{uuid.uuid4().hex[:8]}{suffix}"
    try:
        _run_and_verify_export(make_args(tmp_dest), tmp_dest, timeout)
        os.replace(tmp_dest, dest)
    finally:
        with suppress(OSError):
            if tmp_dest.exists():
                tmp_dest.unlink()


def export_drawio(
    source: Path | str,
    *,
    output: Path | str | None = None,
    out_dir: Path | str | None = None,
    formats: list[str] | tuple[str, ...] = ("png",),
    page_index: int | None = None,
    page_indices: list[int] | tuple[int, ...] | None = None,
    all_pages: bool = False,
    scale: float = 2.0,
    border: int = 15,
    theme: str = "light",
    embed_diagram: bool = False,
    embed_svg_fonts: bool = False,
    uncompressed: bool = False,
    crop: bool = False,
    timeout: float = 60.0,
) -> list[Path]:
    """Export one, selected, or all pages of a .drawio file atomically and verify output."""
    src = Path(source).resolve()
    if not src.is_file():
        raise FileNotFoundError(f"Input .drawio file not found: {src}")

    fmt_list = [f.strip().lower() for f in formats if f and f.strip()]
    if not fmt_list:
        raise ValueError("formats must contain at least one output format (png, svg, pdf, xml).")
    unknown = [f for f in fmt_list if f not in VALID_FORMATS]
    if unknown:
        raise ValueError(f"Unsupported format(s): {', '.join(unknown)}. Expected: {', '.join(sorted(VALID_FORMATS))}.")

    if all_pages and (page_index is not None or page_indices is not None):
        raise ValueError("Cannot combine all_pages=True with page_index or page_indices.")
    if page_index is not None and page_indices is not None:
        raise ValueError("Cannot combine page_index with page_indices.")
    if output is not None and (all_pages or page_indices is not None or len(fmt_list) > 1):
        raise ValueError("--output can only be used with a single page and a single format; use --out-dir instead.")

    pages = list_pages(src)
    if not pages:
        raise ValueError(f"No <diagram> pages found in {src}")
    total_pages = len(pages)

    if page_index is not None and not (1 <= page_index <= total_pages):
        raise ValueError(f"page_index {page_index} out of range 1..{total_pages}")
    if page_indices is not None:
        if not page_indices:
            raise ValueError("page_indices must not be empty.")
        for idx in page_indices:
            if not (1 <= idx <= total_pages):
                raise ValueError(f"page_indices value {idx} out of range 1..{total_pages}")

    exported: list[Path] = []
    if all_pages or page_indices is not None:
        target_dir = Path(out_dir or src.parent).resolve()
        selected = pages if all_pages else [pages[i - 1] for i in page_indices]  # type: ignore[union-attr]
        multiple = total_pages > 1

        page_formats = [f for f in fmt_list if f != "xml"]
        for idx, _did, dname in selected:
            stem = f"{idx:02d}-{slugify_page(dname, idx)}" if multiple else src.stem
            for fmt in page_formats:
                dest = target_dir / f"{stem}.{fmt}"
                _export_atomically(
                    dest,
                    lambda tmp, _fmt=fmt, _idx=idx: build_export_args(
                        src,
                        tmp,
                        _fmt,
                        page_index=_idx,
                        scale=scale,
                        border=border,
                        theme=theme,
                        embed_diagram=embed_diagram,
                        embed_svg_fonts=embed_svg_fonts,
                        uncompressed=uncompressed,
                        crop=crop,
                    ),
                    timeout,
                )
                exported.append(dest)

        if "xml" in fmt_list:
            # XML export represents the entire workbook once rather than per page.
            dest = target_dir / f"{src.stem}.xml"
            _export_atomically(
                dest,
                lambda tmp: build_export_args(
                    src,
                    tmp,
                    "xml",
                    uncompressed=uncompressed,
                ),
                timeout,
            )
            exported.append(dest)
    else:
        for fmt in fmt_list:
            if output is not None:
                dest = Path(output).resolve()
            else:
                target_dir = Path(out_dir or src.parent).resolve()
                suffix = f"-p{page_index}" if (page_index is not None and fmt != "xml") else ""
                dest = target_dir / f"{src.stem}{suffix}.{fmt}"
            _export_atomically(
                dest,
                lambda tmp, _fmt=fmt: build_export_args(
                    src,
                    tmp,
                    _fmt,
                    page_index=page_index,
                    scale=scale,
                    border=border,
                    theme=theme,
                    embed_diagram=embed_diagram,
                    embed_svg_fonts=embed_svg_fonts,
                    uncompressed=uncompressed,
                    crop=crop,
                ),
                timeout,
            )
            exported.append(dest)

    return exported


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Export .drawio diagrams via native draw.io Desktop CLI.")
    parser.add_argument("source", type=Path, help="Input .drawio file.")
    parser.add_argument("--output", type=Path, default=None, help="Output file path (single format, single page).")
    parser.add_argument(
        "--out-dir", type=Path, default=None, help="Output directory (for --all-pages or multi-format)."
    )
    parser.add_argument("--formats", default="png", help="Comma-separated formats: png,svg,pdf,xml (default: png).")
    parser.add_argument("--page-index", type=int, default=None, help="1-based page index to export.")
    parser.add_argument("--all-pages", action="store_true", help="Export every page in the .drawio file.")
    parser.add_argument("--scale", type=float, default=2.0, help="PNG scale factor (default: 2).")
    parser.add_argument("--border", type=int, default=15, help="Export border in px (default: 15).")
    parser.add_argument("--theme", default="light", choices=("light", "dark"), help="Export theme (default: light).")
    parser.add_argument(
        "--embed-diagram", action="store_true", help="Embed draw.io XML inside exported PNG, SVG, or PDF."
    )
    parser.add_argument("--embed-svg-fonts", action="store_true", help="Embed fonts in SVG (default: false).")
    parser.add_argument("--uncompressed", action="store_true", help="Write uncompressed XML when format=xml.")
    parser.add_argument("--crop", action="store_true", help="Crop PDF output to diagram bounds.")
    parser.add_argument("--timeout", type=float, default=60.0, help="Per-export timeout in seconds.")
    args = parser.parse_args(argv)

    fmt_list = [f.strip().lower() for f in args.formats.split(",") if f.strip()]
    try:
        files = export_drawio(
            args.source,
            output=args.output,
            out_dir=args.out_dir,
            formats=fmt_list,
            page_index=args.page_index,
            all_pages=args.all_pages,
            scale=args.scale,
            border=args.border,
            theme=args.theme,
            embed_diagram=args.embed_diagram,
            embed_svg_fonts=args.embed_svg_fonts,
            uncompressed=args.uncompressed,
            crop=args.crop,
            timeout=args.timeout,
        )
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    for path in files:
        print(path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
