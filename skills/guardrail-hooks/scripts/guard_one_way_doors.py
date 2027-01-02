#!/usr/bin/env python3
"""PreToolUse guard for shell commands: an irreversible or public action needs a human's click.

A template. Replace the rules in CONFIG with your own one-way doors, or keep CONFIG and
pass a JSON file with the same keys (`--config <file>` or ONE_WAY_DOORS_CONFIG=<file>);
keys in the file replace the ones here.

Why it exists (receipt, 2026-10-12). Asked whether a tool belonged in a post's opening
line, the owner answered "up to you". The agent stretched that into "my call: delete the
live post and repost tomorrow". Nothing was deleted, but only judgment stood in the way:
the delete was one CLI call, and the publishing client's delete method was callable from
any inline script. The fix was this hook, not a sentence in the instructions.

Why it is this narrow (same day). The first version also gated process kills, `rm -rf`,
HTTP DELETE and destructive git, and scanned ALL command text. It fired twice on a
benchmark session whose heredoc merely CONTAINED a scoped `pkill -f` for its own proxy,
and the owner said "I don't want those questions." A guard that asks too often trains
the human to click yes, which is worse than no guard. So:
  - command rules are matched against what the shell actually runs, with heredoc bodies
    cut out first (text written to a file is not a command);
  - code rules are matched inside heredoc bodies and inside local scripts the command
    runs by path (`python cleanup.py`), and they name API calls, not CLI strings (a script
    that mentions a command in a docstring is not running it).
  - not seen, among others: `python -c` / `node -e` code, a script run after `cd`,
    `./script`, `python -m`, `uv run x.py`, piped code, a path with spaces. To hold
    inline code too, also list a code rule's pattern under command_rules.

Modes (CONFIG["mode"], or ONE_WAY_DOORS_MODE):
  ask    print permissionDecision "ask": Claude Code shows the human a prompt, even in
         auto mode. In a non-interactive run (-p) nobody can answer, so the call is denied.
  deny   print permissionDecision "deny": the call is refused and the reason goes to the agent.
  block  exit 2 with the reason on stderr. The most portable form: Codex and Cursor also
         treat exit 2 as a block, while Codex does not support "ask" (read 2026-10-24).

Input: the PreToolUse JSON on stdin. The command is read from tool_input.command (Claude
Code, Codex) or from a top-level "command" (Cursor's beforeShellExecution). Bind only to shell events. Invalid payloads and configuration errors block (exit 2).

Test after every edit: run the test_hooks.py beside this file (python .claude/hooks/test_hooks.py once installed).
"""
import json
import os
import re
import sys
from pathlib import Path

CONFIG = {
    "mode": "ask",
    # Matched against the shell text with heredoc bodies removed. [regex, what it is].
    # EXAMPLES: replace with the commands that are one-way doors for YOU.
    "command_rules": [
        [r"\bgh\s+(repo|gist|release)\s+delete\b", "GitHub repo, gist or release delete"],
        [r"\bnpm\s+(publish|unpublish)\b", "npm publish or unpublish"],
        [r"\bpublish_cli\.py\s+(post|delete)\b", "your publishing CLI posting or deleting (example)"],
        # Uncomment only if force-push is never routine for you; it was cut from the
        # original after it fired on ordinary work.
        # [r"\bgit\s+push\b[^\n;&|]*\s(--force\b|--force-with-lease\b|-f\b)", "force-push"],
    ],
    # Matched inside heredoc bodies and inside local scripts the command runs.
    # Name the API call itself, never a CLI string a script might merely mention.
    "code_rules": [
        [r"\.delete_post\s*\(", "a publishing client's delete call (example)"],
        [r"/posts/[^\s'\"]*/publish\b", "a publish endpoint (example)"],
    ],
    # Scripts not opened and scanned (regex on the forward-slash path), because their
    # dangerous subcommands are already covered by command_rules, e.g. r"(^|/)tools/[^/]+$".
    "skip_scripts": [],
    "reason_prefix": "Irreversible or public action, needs the owner's explicit OK: ",
    "reason_suffix": ". Agent: never approve this on the owner's behalf.",
}

# Match complete body lines, including zero lines. An empty heredoc must
# never swallow the command between its terminator and a second heredoc.
HEREDOC = re.compile(
    r"""<<-?[ \t]*\\?['"]?([\w.-]+)(?![\w.-])['"]?([^\n]*)\n"""
    r"""(?:[^\n]*\n)*?[ \t]*\1[ \t\r]*(?:\n|$)"""
)
RUNS_FILE = re.compile(
    r"\b(?:python3?|py|node|bun|deno\s+run)\s+(?:-[\w-]+\s+)*([^\s;&|<>]+\.(?:py|mjs|cjs|js|ts))"
)
# The wiring canary. It always answers, whatever the config's rules, so a person can prove the
# hook runs with `true guard-canary`: a command that does nothing when the hook is not wired.
CANARY = re.compile(r"\btrue\s+guard-canary\b")
# This guard's own test runner holds the code rules' samples; scanning it would ask on every test run.
OWN_TESTS = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_hooks.py"))


def read_payload():
    """The hook JSON is UTF-8. On Windows, Python decodes a pipe with the ANSI code page
    and writes stderr in it too, so non-ASCII text arrives garbled (observed 2026-10-24,
    Python 3.13, Windows 11: a hook's section sign reached the transcript as U+FFFD).
    Read bytes, decode UTF-8, and write UTF-8."""
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8")
        except (AttributeError, ValueError):
            pass
    try:
        raw = sys.stdin.buffer.read(1_048_577)
        if len(raw) > 1_048_576:
            return None
        payload = json.loads(raw.decode("utf-8"))
    except Exception:
        return None
    return payload if isinstance(payload, dict) else None


def load_config():
    cfg = dict(CONFIG)
    path = os.environ.get("ONE_WAY_DOORS_CONFIG")
    if "--config" in sys.argv[1:]:
        i = sys.argv.index("--config")
        if i + 1 >= len(sys.argv) or not sys.argv[i + 1]:
            raise ValueError("Missing config path")
        path = sys.argv[i + 1]
    if path:
        source = Path(path)
        if not source.is_file() or source.is_symlink() or source.stat().st_size > 65536:
            raise ValueError("Invalid config file")
        custom = json.loads(source.read_text(encoding="utf-8"))
        if not isinstance(custom, dict) or set(custom) - set(cfg):
            raise ValueError("Invalid config fields")
        cfg.update(custom)
    cfg["mode"] = os.environ.get("ONE_WAY_DOORS_MODE", cfg["mode"])
    if not all(isinstance(cfg[k], str) for k in ("reason_prefix", "reason_suffix")):
        raise ValueError("Invalid reason")
    if cfg["mode"] not in ("ask", "deny", "block"):
        raise ValueError("Invalid hook mode")
    for key in ("command_rules", "code_rules"):
        if not isinstance(cfg[key], list):
            raise ValueError("Invalid rules")
        for rule in cfg[key]:
            if not isinstance(rule, list) or len(rule) != 2 or not all(isinstance(s, str) and s for s in rule):
                raise ValueError("Invalid rule")
            re.compile(rule[0], re.IGNORECASE)
    if not isinstance(cfg["skip_scripts"], list):
        raise ValueError("Invalid exemptions")
    for pattern in cfg["skip_scripts"]:
        re.compile(pattern)
    return cfg


def scan(text, rules):
    return [why for pat, why in rules if re.search(pat, text, re.IGNORECASE)]


def win(path):
    """Git Bash spells C:/x as /c/x; Windows Python can only open the former."""
    if os.name != "nt":
        return path
    m = re.match(r"^/([a-zA-Z])/(.*)", path)
    return f"{m.group(1).upper()}:/{m.group(2)}" if m else path


def main():
    payload = read_payload()
    if payload is None:
        sys.stderr.write("Invalid shell hook input. Check the host configuration.\n")
        return 2
    tool_input = payload.get("tool_input")
    command = (tool_input.get("command") if isinstance(tool_input, dict) else None) or payload.get("command")
    if not isinstance(command, str) or not command.strip():
        sys.stderr.write("Missing command. Match shell events only.\n")
        return 2

    cfg = load_config()
    folder = payload.get("cwd") or os.getcwd()
    if not isinstance(folder, str) or not Path(win(folder)).is_absolute():
        raise ValueError("Expected an absolute working directory")
    cwd = Path(win(folder)).resolve(strict=True)
    if not cwd.is_dir():
        raise ValueError("Invalid working directory")
    bodies = [m.group(0) for m in HEREDOC.finditer(command)]
    # Keep what follows the delimiter on the opener's line (`<<'EOF' && gh release delete …`): it runs.
    shell_only = HEREDOC.sub(lambda m: m.group(2) + "\n", command)

    hits = [f"{w} [command]" for w in scan(shell_only, cfg["command_rules"])]
    for body in bodies:
        hits += [f"{w} [inline script]" for w in scan(body, cfg["code_rules"])]

    for path in RUNS_FILE.findall(shell_only):
        path = win(path.strip("'\""))
        if any(re.search(p, path.replace("\\", "/")) for p in cfg["skip_scripts"]):
            continue
        candidate = cwd / path
        if os.path.realpath(candidate) == OWN_TESTS:
            continue
        if not candidate.resolve(strict=True).is_relative_to(cwd):
            raise ValueError("Outside working directory")
        if candidate.is_symlink() or not candidate.is_file() or candidate.stat().st_nlink != 1:
            raise ValueError("Expected regular script")
        with candidate.open("rb") as fh:
            data = fh.read(1_048_577)
        if len(data) > 1_048_576:
            raise ValueError("Oversized script")
        hits += [f"{w} [local script]" for w in scan(data.decode("utf-8"), cfg["code_rules"])]

    if hits:
        reason = cfg["reason_prefix"] + "; ".join(dict.fromkeys(hits)) + cfg["reason_suffix"]
    elif CANARY.search(shell_only):
        reason = "guard-canary: the one-way-door hook is wired and answered. Decline this; nothing ran."
    else:
        return 0
    if cfg["mode"] == "block":
        sys.stderr.write(reason + "\n")
        return 2
    decision = "deny" if cfg["mode"] == "deny" else "ask"
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": decision,
        "permissionDecisionReason": reason,
    }}))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, TypeError, RuntimeError, re.error):
        sys.stderr.write("Cannot validate shell hook settings or script. Review locally.\n")
        sys.exit(2)
