#!/usr/bin/env python3
# AAS: reject incomplete source scans and detect inline metadata and recurring effects.
"""Lint a Remotion project for patterns that don't translate cleanly to HyperFrames.

The skill should run this *before* attempting a translation. If any blocker
findings come back, refactor, use an approved media render or verify a project-specific
adapter before continuing. PR #214 was closed without merging.

Usage:
    lint_source.py <path-to-remotion-src> [--json]

Output (default human-readable, --json for machine-readable):
    For each .ts/.tsx file, a list of findings with:
      - severity: blocker | warning | info
      - line, column
      - rule id
      - message
      - recommendation

Blockers (skill should refuse to translate):
  - r2hf/use-state            React state machine drives animation
  - r2hf/use-effect-deps      useEffect/useLayoutEffect without a literal empty dependency array
  - r2hf/use-reducer          useReducer drives animation
  - r2hf/async-metadata       calculateMetadata returns a Promise
  - r2hf/third-party-react-ui Imports a React UI library (shadcn, mui, antd, mantine, chakra)

Warnings (check for equivalent behavior before translating):
  - r2hf/lambda-import        @remotion/lambda configuration — drop, HF is single-machine
  - r2hf/delay-render         delayRender() — HF handles asset loading differently
  - r2hf/use-callback         useCallback — usually decorative, drop
  - r2hf/use-memo             useMemo — usually decorative, drop
  - r2hf/custom-hook          Custom hook (use*) defined locally; may need manual rewrite

Info (translate and document):
  - r2hf/static-file          staticFile("x") — convert to relative path
  - r2hf/interpolate-colors   interpolateColors — translate to GSAP color tween
"""

from __future__ import annotations

import argparse
import bisect
import os
import stat
import json
import re
import sys
from collections.abc import Iterable
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Callable

# Windows sizes stdio to the ANSI code page (cp1252), which cannot encode every glyph
# a finding message carries. These scripts emit UTF-8 on every platform; say so. Carry
# `errors` across: reconfigure() resets it to "strict", and CPython deliberately gives
# stderr "backslashreplace" so the diagnostic path can never itself raise — this script
# prints scanned filenames, and an unpaired surrogate in one would otherwise crash the
# reporter instead of being escaped.
for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8", errors=_stream.errors)

BLOCKER = "blocker"
WARNING = "warning"
INFO = "info"

THIRD_PARTY_UI_PACKAGES = {
    "@mui/material",
    "@mui/icons-material",
    "@chakra-ui/react",
    "@mantine/core",
    "antd",
    "@shadcn/ui",
    "@radix-ui",
    "@nextui-org/react",
}


@dataclass
class Finding:
    file: str
    line: int
    column: int
    severity: str
    rule: str
    message: str
    recommendation: str


@dataclass
class Rule:
    """A lint rule: a matcher that yields hits, plus the metadata each hit gets.

    A matcher is a function `src -> Iterable[(offset, override_message)]`. If
    `override_message` is None, the rule's default `message` is used; matchers
    that need to embed the matched text (custom-hook name, third-party package
    name) return the customized message instead.
    """

    rule_id: str
    severity: str
    matcher: Callable[[str], Iterable[tuple[int, str | None]]]
    message: str
    recommendation: str


def _regex_matcher(pattern: re.Pattern[str]) -> Callable[[str], Iterable[tuple[int, str | None]]]:
    def _match(src: str) -> Iterable[tuple[int, str | None]]:
        for m in pattern.finditer(src):
            yield m.start(), None

    return _match


def _use_effect_with_deps(src: str) -> Iterable[tuple[int, str | None]]:
    # Find use(Layout)?Effect(, walk to its matching ), and check if the call
    # ends with a literal empty dependency array. All other calls need review.
    for m in re.finditer(r"\buse(?:Layout)?Effect\s*\(", src):
        if src[src.rfind("\n", 0, m.start()) + 1:m.start()].lstrip().startswith("//"):
            continue
        end = _find_matching_paren(src, m.end() - 1)
        if end is None or not re.search(r",\s*\[\s*\]\s*,?\s*$", src[m.end():end]):
            yield m.start(), None


_CUSTOM_HOOK_DECL = re.compile(
    r"^[ \t]*(?:export\s+(?:default\s+)?)?(?:function|const|let|var)\s+(use[A-Z]\w+)\b",
    re.MULTILINE,
)
_REMOTION_BUILTIN_HOOKS = {"useCurrentFrame", "useVideoConfig"}


def _custom_hook(src: str) -> Iterable[tuple[int, str | None]]:
    for m in _CUSTOM_HOOK_DECL.finditer(src):
        name = m.group(1)
        if name in _REMOTION_BUILTIN_HOOKS:
            continue
        yield m.start(), f"Custom hook `{name}` defined locally — may need manual rewrite"


_IMPORT_FROM = re.compile(r"from\s+['\"]([^'\"]+)['\"]")


def _third_party_react_ui(src: str) -> Iterable[tuple[int, str | None]]:
    for m in _IMPORT_FROM.finditer(src):
        pkg = m.group(1)
        if any(pkg == p or pkg.startswith(p + "/") for p in THIRD_PARTY_UI_PACKAGES):
            yield m.start(), f"Imports `{pkg}` — third-party React UI library has no HF equivalent"


RULES: list[Rule] = [
    Rule(
        "r2hf/use-state",
        BLOCKER,
        _regex_matcher(re.compile(r"\buseState\s*[(<]")),
        "useState detected — Remotion compositions that drive animation via React state are not deterministic frame-capture targets in HyperFrames",
        "Refactor into a pure frame calculation or keep an approved media render",
    ),
    Rule(
        "r2hf/use-reducer",
        BLOCKER,
        _regex_matcher(re.compile(r"\buseReducer\s*[(<]")),
        "useReducer detected — same issue as useState",
        "Use a verified project adapter or refactor into pure frame calculations",
    ),
    Rule(
        "r2hf/use-effect-deps",
        BLOCKER,
        _use_effect_with_deps,
        "useEffect/useLayoutEffect without a literal empty dependency list — side effects don't translate to HF's seek-driven model",
        "Move the side-effect work into a build step, or use the runtime interop pattern",
    ),
    Rule(
        "r2hf/async-metadata",
        BLOCKER,
        _regex_matcher(
            re.compile(
                r"\bcalculateMetadata\s*(?::[^=;\n]{0,160})?[=:]\s*\{?\s*async\b|\basync\s+calculateMetadata\b"
            )
        ),
        "calculateMetadata returns a Promise — HF needs composition metadata up front",
        "Resolve metadata at build time and pass concrete values, or use runtime interop",
    ),
    Rule(
        "r2hf/third-party-react-ui",
        BLOCKER,
        _third_party_react_ui,
        "Imports a third-party React UI library — no HF equivalent",
        "Use runtime interop, or rewrite the affected components as HTML+CSS",
    ),
    # Lambda is a warning, not a blocker: it's deployment config, orthogonal
    # to the rendered composition. The skill drops the import and translates
    # the rest. See references/escape-hatch.md.
    Rule(
        "r2hf/lambda-import",
        WARNING,
        _regex_matcher(re.compile(r"from\s+['\"]@remotion/lambda['\"]")),
        "@remotion/lambda is Remotion-specific distributed rendering — no HF equivalent today",
        "Drop the Lambda config; HF runs single-machine. Document the gap in TRANSLATION_NOTES.md.",
    ),
    Rule(
        "r2hf/delay-render",
        WARNING,
        _regex_matcher(re.compile(r"\bdelayRender\s*\(")),
        "delayRender() — HF waits on asset readiness via the Frame Adapter pattern",
        "Confirm the target waits for the same asset before removing the call",
    ),
    Rule(
        "r2hf/use-callback",
        WARNING,
        _regex_matcher(re.compile(r"\buseCallback\s*\(")),
        "useCallback — typically decorative for render performance, no HF equivalent needed",
        "Inline only if pure and independent of callback identity",
    ),
    Rule(
        "r2hf/use-memo",
        WARNING,
        _regex_matcher(re.compile(r"\buseMemo\s*\(")),
        "useMemo — typically decorative, no HF equivalent needed",
        "Compute inline only for pure, identity-independent values",
    ),
    Rule(
        "r2hf/custom-hook",
        WARNING,
        _custom_hook,
        "Custom hook defined locally — may need manual rewrite",
        "Inline the hook body if pure; bow out to runtime interop if it uses useState/useEffect",
    ),
    Rule(
        "r2hf/static-file",
        INFO,
        _regex_matcher(re.compile(r"\bstaticFile\s*\(")),
        "staticFile() reference — convert to a relative path in the HF composition",
        "Replace `staticFile(\"x.png\")` with `\"x.png\"` and copy the asset alongside the HTML",
    ),
    Rule(
        "r2hf/interpolate-colors",
        INFO,
        _regex_matcher(re.compile(r"\binterpolateColors\s*\(")),
        "interpolateColors() — translate to a GSAP color tween",
        "See references/timing.md for the GSAP equivalent",
    ),
]


def _find_matching_paren(src: str, open_idx: int) -> int | None:
    """Given the index of an open `(`, return the index of its matching `)`.

    Skips parens that appear inside `'...'`, `"..."`, or `` `...` `` string
    literals. Returns None if no matching close paren is found.

    This is good enough for hand-written Remotion source. It does not handle
    template-literal interpolations `${...}` recursively or comments — both
    are uncommon in Remotion code we expect to lint and would only matter
    if the unbalanced paren landed inside such a region.
    """
    if open_idx >= len(src) or src[open_idx] != "(":
        return None
    depth = 0
    i = open_idx
    in_str: str | None = None
    # Bound work for malformed or very long calls and mark them for review.
    limit = min(len(src), open_idx + 65536)
    while i < limit:
        c = src[i]
        if in_str is not None:
            if c == "\\":
                i += 2
                continue
            if c == in_str:
                in_str = None
            i += 1
            continue
        if c in ("'", '"', "`"):
            in_str = c
            i += 1
            continue
        if c == "(":
            depth += 1
        elif c == ")":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return None


def source_files(root: Path) -> list[Path]:
    def fail(error: OSError) -> None:
        raise error

    if root.is_symlink() or (hasattr(root, "is_junction") and root.is_junction()):
        raise ValueError("linked input")
    if not root.is_dir():
        return [root]
    files = []
    total = 0
    for parent, directories, names in os.walk(root, onerror=fail):
        directories[:] = [d for d in directories if d not in {"node_modules", ".git"}]
        for name in directories:
            child = Path(parent, name)
            if child.is_symlink() or (hasattr(child, "is_junction") and child.is_junction()):
                raise ValueError("linked directory")
        for name in names:
            path = Path(parent, name)
            if path.suffix.lower() not in {".ts", ".tsx", ".jsx", ".js", ".mjs", ".cjs", ".mts", ".cts"}:
                continue
            total += path.lstat().st_size
            files.append(path)
            if len(files) > 4096 or total > 32 * 1024 * 1024:
                raise ValueError("source tree too large")
    if not files:
        raise ValueError("no source files")
    return sorted(files)


def lint_file(path: Path) -> list[Finding]:
    entry = path.lstat()
    if not stat.S_ISREG(entry.st_mode) or entry.st_nlink != 1 or entry.st_size > 1024 * 1024:
        raise ValueError("expected an unlinked regular source file of at most 1 MiB")
    # Remotion sources are UTF-8. Left to the platform default, a source carrying an
    # em dash or a curly quote raises UnicodeDecodeError on Windows before any rule runs.
    src = path.read_text(encoding="utf-8")
    findings: list[Finding] = []

    starts = [0] + [m.end() for m in re.finditer("\n", src)]

    def loc(offset: int) -> tuple[int, int]:
        line = bisect.bisect_right(starts, offset)
        return line, offset - starts[line - 1] + 1

    for rule in RULES:
        for offset, override_message in rule.matcher(src):
            if len(findings) >= 5000:
                raise ValueError("too many findings in one file")
            line, col = loc(offset)
            findings.append(
                Finding(
                    str(path),
                    line,
                    col,
                    rule.severity,
                    rule.rule_id,
                    override_message or rule.message,
                    rule.recommendation,
                )
            )

    findings.sort(key=lambda f: (f.file, f.line, f.column))
    return findings


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("path", type=Path, help="Directory or file to lint")
    ap.add_argument("--json", action="store_true", help="Emit JSON instead of human-readable output")
    args = ap.parse_args()

    all_findings: list[Finding] = []
    try:
        files = source_files(args.path)
        for f in files:
            all_findings.extend(lint_file(f))
            if len(all_findings) > 10000:
                raise ValueError("too many findings")
    except (OSError, ValueError) as error:
        print(f"error: incomplete scan: {ascii(str(error))}", file=sys.stderr)
        return 2

    blockers = sum(1 for f in all_findings if f.severity == BLOCKER)
    warnings = sum(1 for f in all_findings if f.severity == WARNING)
    infos = sum(1 for f in all_findings if f.severity == INFO)

    if args.json:
        json.dump(
            {
                "files_scanned": len(files),
                "blockers": blockers,
                "warnings": warnings,
                "infos": infos,
                "findings": [asdict(f) for f in all_findings],
            },
            sys.stdout,
            indent=2,
        )
        sys.stdout.write("\n")
    else:
        for f in all_findings:
            print(f"{ascii(f.file)}:{f.line}:{f.column} [{f.severity}] {f.rule}: {ascii(f.message)}")
            print(f"    -> {f.recommendation}")
        print()
        print(f"{len(files)} files scanned · {blockers} blocker · {warnings} warning · {infos} info")
        if blockers:
            print("RECOMMENDATION: do not attempt translation. Refactor or use an approved media render.")

    return 1 if blockers else 0


if __name__ == "__main__":
    sys.exit(main())
