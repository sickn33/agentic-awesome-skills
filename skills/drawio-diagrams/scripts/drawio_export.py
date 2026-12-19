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
import struct
import subprocess
import sys
import tempfile
import time
import unicodedata
import uuid
import xml.etree.ElementTree as ET
import zlib
from collections.abc import Callable
from contextlib import closing, suppress
from pathlib import Path
from urllib.parse import unquote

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


_PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
_PNG_TEXT_CHUNKS = frozenset({b"tEXt", b"zTXt", b"iTXt"})
_EMBED_KEYS = frozenset({"mxfile", "mxGraphModel"})

_MAX_EMBED_BYTES = 64 * 1024 * 1024
_VALID_PNG_DEPTHS: dict[int, frozenset[int]] = {
    0: frozenset({1, 2, 4, 8, 16}),
    2: frozenset({8, 16}),
    3: frozenset({1, 2, 4, 8}),
    4: frozenset({8, 16}),
    6: frozenset({8, 16}),
}
_SVG_LENGTH_RE = re.compile(r"^(\d*\.?\d+)\s*(?:px|pt|em|%)?$")


def _decompress_bounded(buf: bytes, max_bytes: int = _MAX_EMBED_BYTES) -> bytes:
    """Decompress a bounded PNG text-chunk payload, refusing oversized or truncated streams."""
    d = zlib.decompressobj()
    out = d.decompress(buf, max_bytes + 1)
    if len(out) > max_bytes or not d.eof or d.unconsumed_tail:
        raise ValueError("compressed PNG payload exceeds limit or is truncated")
    return out


def _parse_embedded_drawio_xml(payload: str, origin: str, *, uncompressed: bool = False) -> ET.Element:
    """Parse a raw or URL-encoded embedded draw.io payload; accept <mxfile> or <mxGraphModel> roots."""
    candidate = payload.lstrip("\ufeff").strip()
    if not candidate:
        raise ValueError(f"{origin}: embedded diagram payload is empty")
    if not candidate.startswith("<"):
        candidate = unquote(candidate).strip()
    if len(candidate.encode("utf-8")) > _MAX_EMBED_BYTES:
        raise ValueError(f"{origin}: embedded diagram payload exceeds {_MAX_EMBED_BYTES} bytes")
    if "<!ENTITY" in candidate.upper():
        raise ValueError(f"{origin}: embedded diagram payload contains a forbidden <!ENTITY> declaration")
    try:
        root = ET.fromstring(candidate)
    except ET.ParseError as exc:
        raise ValueError(f"{origin}: embedded payload is not valid XML ({exc})") from exc
    if root.tag == "mxfile":
        diagrams = root.findall("diagram")
        if not diagrams:
            raise ValueError(f"{origin}: embedded <mxfile> has no <diagram> elements")
        if uncompressed:
            for diag in diagrams:
                if diag.find("mxGraphModel/root") is None:
                    raise ValueError(
                        f"{origin}: uncompressed <mxfile> requires every <diagram> to contain <mxGraphModel>/<root>"
                    )
    elif root.tag == "mxGraphModel":
        if root.find("root") is None:
            raise ValueError(f"{origin}: embedded <mxGraphModel> has no <root> element")
    else:
        raise ValueError(f"{origin}: expected <mxfile> or <mxGraphModel> root, got <{root.tag}>")
    return root


def _png_text_payload(chunk_type: bytes, chunk_data: bytes, origin: str) -> tuple[str, str]:
    """Decode one tEXt/zTXt/iTXt chunk into (keyword, text); raise ValueError on malformed framing."""
    name = chunk_type.decode("latin-1")
    key_b, sep, rest = chunk_data.partition(b"\x00")
    if not sep:
        raise ValueError(f"{origin}: {name} chunk is missing its NUL separator")
    if chunk_type == b"tEXt":
        value_b = rest
    elif chunk_type == b"zTXt":
        if len(rest) < 2 or rest[0] != 0:
            raise ValueError(f"{origin}: malformed {name} chunk framing")
        value_b = _decompress_bounded(rest[1:], _MAX_EMBED_BYTES)
    else:  # iTXt: keyword NUL flag method language NUL translated NUL text
        if len(rest) < 2 or rest[0] not in (0, 1) or rest[1] != 0:
            raise ValueError(f"{origin}: malformed {name} chunk framing")
        parts = rest[2:].split(b"\x00", 2)
        if len(parts) != 3:
            raise ValueError(f"{origin}: malformed {name} chunk framing")
        _lang, _translated, text_b = parts
        if rest[0] == 1:
            text_b = _decompress_bounded(text_b, _MAX_EMBED_BYTES)
        value_b = text_b
    encoding = "utf-8" if chunk_type == b"iTXt" else "latin-1"
    try:
        value = value_b.decode(encoding)
    except UnicodeDecodeError as exc:
        raise ValueError(f"{origin}: {name} text is not valid {encoding} ({exc})") from exc
    return key_b.decode("latin-1"), value


def _verify_png_artifact(data: bytes, *, embed_diagram: bool) -> None:
    """Validate PNG signature, chunk CRCs, IHDR/IEND, and optionally the embedded draw.io text chunk."""
    if not data.startswith(_PNG_SIGNATURE):
        raise ValueError("invalid PNG signature")
    offset = len(_PNG_SIGNATURE)
    saw_ihdr = False
    saw_idat = False
    idat_closed = False
    saw_iend = False
    found_embed = False
    while offset + 12 <= len(data):
        length = struct.unpack(">I", data[offset : offset + 4])[0]
        chunk_type = data[offset + 4 : offset + 8]
        if length > 0x7FFFFFFF:
            raise ValueError(f"PNG chunk {chunk_type!r} declares length {length} > 0x7FFFFFFF")
        if not chunk_type.isalpha():
            raise ValueError(f"invalid PNG chunk type {chunk_type!r}")
        chunk_data = data[offset + 8 : offset + 8 + length]
        crc_end = offset + 12 + length
        if len(chunk_data) != length or crc_end > len(data):
            raise ValueError(f"truncated PNG chunk {chunk_type!r}")
        stored_crc = struct.unpack(">I", data[offset + 8 + length : crc_end])[0]
        if zlib.crc32(chunk_data, zlib.crc32(chunk_type)) & 0xFFFFFFFF != stored_crc:
            raise ValueError(f"CRC mismatch in PNG chunk {chunk_type!r}")
        if not saw_ihdr and chunk_type != b"IHDR":
            raise ValueError("PNG IHDR must be the first chunk")
        if chunk_type == b"IHDR":
            if saw_ihdr:
                raise ValueError("duplicate PNG IHDR chunk")
            if len(chunk_data) != 13:
                raise ValueError(f"invalid IHDR length {len(chunk_data)}")
            width, height = struct.unpack(">II", chunk_data[:8])
            if width <= 0 or height <= 0 or width > 0x7FFFFFFF or height > 0x7FFFFFFF:
                raise ValueError(f"invalid IHDR dimensions {width}x{height}")
            bit_depth = chunk_data[8]
            color_type = chunk_data[9]
            if color_type not in _VALID_PNG_DEPTHS or bit_depth not in _VALID_PNG_DEPTHS[color_type]:
                raise ValueError(f"invalid IHDR bit depth {bit_depth} for color type {color_type}")
            saw_ihdr = True
        elif chunk_type == b"IDAT":
            if idat_closed:
                raise ValueError("non-contiguous PNG IDAT chunks")
            saw_idat = saw_idat or bool(chunk_data)
        elif chunk_type in _PNG_TEXT_CHUNKS:
            if embed_diagram:
                key_b, sep, _rest = chunk_data.partition(b"\x00")
                if sep and key_b.decode("latin-1") in _EMBED_KEYS:
                    _keyword, value = _png_text_payload(chunk_type, chunk_data, origin="PNG text chunk")
                    _parse_embedded_drawio_xml(value, origin="PNG text chunk")
                    found_embed = True
            if saw_idat:
                idat_closed = True
        elif chunk_type == b"IEND":
            if length != 0:
                raise ValueError(f"IEND chunk must be empty, got {length} bytes")
            saw_iend = True
            idat_closed = True
            offset = crc_end
            break
        else:
            if saw_idat:
                idat_closed = True
        offset = crc_end
    if not saw_ihdr:
        raise ValueError("missing PNG IHDR chunk")
    if not saw_idat:
        raise ValueError("missing PNG IDAT chunk")
    if not saw_iend:
        raise ValueError("missing PNG IEND chunk")
    if offset != len(data):
        raise ValueError("trailing data after PNG IEND")
    if embed_diagram and not found_embed:
        raise ValueError("PNG is missing an embedded mxfile/mxGraphModel text chunk")


def _svg_positive_length(value: str | None) -> float | None:
    """Return a positive float length from an SVG length value, or None when absent/invalid/non-positive."""
    if not value:
        return None
    match = _SVG_LENGTH_RE.match(value.strip())
    if match is None:
        return None
    number = float(match.group(1))
    return number if number > 0 else None


def _viewbox_dimensions(root: ET.Element) -> tuple[float, float] | None:
    """Return (width, height) from a 4-number viewBox when both are positive, else None."""
    viewbox = root.get("viewBox")
    if not viewbox:
        return None
    parts = viewbox.replace(",", " ").split()
    if len(parts) != 4:
        return None
    try:
        _min_x, _min_y, width, height = (float(part) for part in parts)
    except ValueError:
        return None
    if width > 0 and height > 0:
        return width, height
    return None


def _verify_svg_artifact(data: bytes, *, embed_diagram: bool) -> None:
    """Validate SVG XML root (namespace-aware), dimensions, and optional embedded draw.io payload."""
    if b"<!ENTITY" in data.upper():
        raise ValueError("SVG contains a forbidden <!ENTITY> declaration")
    try:
        root = ET.fromstring(data)
    except ET.ParseError as exc:
        raise ValueError(f"invalid SVG XML ({exc})") from exc
    if root.tag.rsplit("}", 1)[-1] != "svg":
        raise ValueError(f"expected <svg> root, got <{root.tag}>")
    has_dims = (
        _svg_positive_length(root.get("width")) is not None and _svg_positive_length(root.get("height")) is not None
    ) or _viewbox_dimensions(root) is not None
    if not has_dims:
        raise ValueError("<svg> is missing valid positive width/height or viewBox")
    if embed_diagram:
        content = root.get("content")
        if not content:
            raise ValueError("SVG is missing the content attribute required by --embed-diagram")
        _parse_embedded_drawio_xml(content, origin="SVG content attribute")


def _verify_pdf_artifact(data: bytes) -> None:
    """Validate the PDF header, startxref pointer, and the %%EOF trailer within the trailing bytes."""
    if not data.startswith(b"%PDF-"):
        raise ValueError("missing %PDF- header")
    if b"startxref" not in data[-2048:]:
        raise ValueError("missing startxref in trailing 2048 bytes")
    if b"%%EOF" not in data[-1024:]:
        raise ValueError("missing %%EOF trailer in trailing 1024 bytes")


def _verify_xml_artifact(data: bytes, *, uncompressed: bool = False) -> None:
    """Validate an XML export: <mxfile> with at least one <diagram>, or an <mxGraphModel> root."""
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError(f"invalid XML: not valid UTF-8 ({exc})") from exc
    _parse_embedded_drawio_xml(text, origin="XML export", uncompressed=uncompressed)


def verify_exported_artifact(path: Path, fmt: str, *, embed_diagram: bool = False, uncompressed: bool = False) -> None:
    """Structurally verify a freshly exported artifact (stdlib only: struct, zlib, ElementTree, urllib)."""
    fmt = fmt.strip().lower()
    if fmt not in VALID_FORMATS:
        raise ValueError(
            f"Unsupported format '{fmt}' for verification. Expected one of: {', '.join(sorted(VALID_FORMATS))}."
        )
    data = path.read_bytes()
    if fmt == "png":
        _verify_png_artifact(data, embed_diagram=embed_diagram)
    elif fmt == "svg":
        _verify_svg_artifact(data, embed_diagram=embed_diagram)
    elif fmt == "pdf":
        _verify_pdf_artifact(data)
    elif fmt == "xml":
        _verify_xml_artifact(data, uncompressed=uncompressed)
    else:
        raise ValueError(f"Unsupported format '{fmt}' for verification.")


def _run_and_verify_export(
    cli_args: list[str],
    dest: Path,
    timeout: float,
    *,
    fmt: str | None = None,
    embed_diagram: bool = False,
    uncompressed: bool = False,
) -> None:
    """Invoke draw.io CLI, confirm dest was freshly written, then structurally verify the artifact."""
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
    if fmt is not None:
        try:
            verify_exported_artifact(dest, fmt, embed_diagram=embed_diagram, uncompressed=uncompressed)
        except ValueError as exc:
            raise RuntimeError(f"exported artifact verification failed for {dest}: {exc}") from exc


def _export_atomically(
    dest: Path,
    make_args: Callable[[Path], list[str]],
    timeout: float,
    *,
    fmt: str | None = None,
    embed_diagram: bool = False,
    uncompressed: bool = False,
) -> None:
    """Export into a fresh sibling temp file with the same extension, then atomically replace dest."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    suffix = dest.suffix or ".tmp"
    tmp_dest = dest.parent / f".{dest.stem}.{uuid.uuid4().hex[:8]}{suffix}"
    try:
        _run_and_verify_export(
            make_args(tmp_dest), tmp_dest, timeout, fmt=fmt, embed_diagram=embed_diagram, uncompressed=uncompressed
        )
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

    targets: list[tuple[Path, Callable[[Path], list[str]], str]] = []
    if all_pages or page_indices is not None:
        target_dir = Path(out_dir or src.parent).resolve()
        selected = pages if all_pages else [pages[i - 1] for i in page_indices]  # type: ignore[union-attr]
        multiple = total_pages > 1

        page_formats = [f for f in fmt_list if f != "xml"]
        for idx, _did, dname in selected:
            stem = f"{idx:02d}-{slugify_page(dname, idx)}" if multiple else src.stem
            for fmt in page_formats:
                dest = target_dir / f"{stem}.{fmt}"
                targets.append(
                    (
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
                        fmt,
                    )
                )

        if "xml" in fmt_list:
            # XML export represents the entire workbook once rather than per page.
            dest = target_dir / f"{src.stem}.xml"
            targets.append(
                (
                    dest,
                    lambda tmp: build_export_args(
                        src,
                        tmp,
                        "xml",
                        uncompressed=uncompressed,
                    ),
                    "xml",
                )
            )
    else:
        for fmt in fmt_list:
            if output is not None:
                dest = Path(output).resolve()
            else:
                target_dir = Path(out_dir or src.parent).resolve()
                suffix = f"-p{page_index}" if (page_index is not None and fmt != "xml") else ""
                dest = target_dir / f"{src.stem}{suffix}.{fmt}"
            targets.append(
                (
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
                    fmt,
                )
            )

    # Transactional multi-file export: stage and verify every sibling temp file first, then swap them in.
    staged: list[tuple[Path, Path]] = []
    pending_tmp: Path | None = None
    try:
        for dest, make_args, fmt in targets:
            dest.parent.mkdir(parents=True, exist_ok=True)
            suffix = dest.suffix or ".tmp"
            tmp_dest = dest.parent / f".{dest.stem}.{uuid.uuid4().hex[:8]}{suffix}"
            pending_tmp = tmp_dest
            _run_and_verify_export(
                make_args(tmp_dest),
                tmp_dest,
                timeout,
                fmt=fmt,
                embed_diagram=embed_diagram and fmt != "xml",
                uncompressed=uncompressed,
            )
            staged.append((tmp_dest, dest))
            pending_tmp = None
        for tmp_dest, dest in staged:
            os.replace(tmp_dest, dest)
    finally:
        leftovers = [tmp_dest for tmp_dest, _dest in staged]
        if pending_tmp is not None:
            leftovers.append(pending_tmp)
        for tmp_dest in leftovers:
            with suppress(OSError):
                if tmp_dest.exists():
                    tmp_dest.unlink()

    return [dest for _tmp_dest, dest in staged]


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
