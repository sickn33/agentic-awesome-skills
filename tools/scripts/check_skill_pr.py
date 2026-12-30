"""Offline advisory for a Chainguard presubmit. Read only Git objects, never skill code."""
import ast
import hashlib
import os
import re
import subprocess
import sys
import unicodedata
import warnings as python_warnings

MAX_FILES = 1024
MAX_BLOB = 1024 * 1024
MAX_BYTES = 16 * MAX_BLOB
MAX_ANNOTATIONS = 50
# Permit CJK documentation paths while excluding control characters, bidi
# controls and annotation delimiters. Keep the byte limit on Git paths.
SAFE_PATH = re.compile(r"skills/[a-zA-Z0-9._/\u4e00-\u9fff-]+")
OID = re.compile(r"[0-9a-f]{40}")
# Match the header flag itself, including on a continuation line. Never
# interpolate a submitted string into an annotation.
CREDENTIAL_RULES = (
    ("secret expanded in header argument", re.compile(
        r'(?<![\w-])(?:-h\s*|--header[=\s]+)"?'
        r"(?:[\w-]{0,40}(?:api-?key(?:-id)?|secret-key|auth-token)|authorization|proxy-authorization)"
        r":\s*(?:(?:bearer|basic|token)\s+)?(?:\$|\x60)")),
    ("possible credential in URL", re.compile(
        r"[?&](?:[\w-]{0,32}api[-_]?key|access[-_]?token|password|token|key)="
        r"(?:\$|[a-z0-9_+./%-]{12,})")),
    ("possible credential in log output", re.compile(
        r"\b(?:print|console\.(?:log|debug|info)|(?:logger|logging)\.(?:info|warning|debug|error))"
        r"\s*\((?:[^\n)]{0,100}?(?:\{|,|\+))?\s*"
        r"(?:[a-z0-9_.]{1,40}[._])?(?:password|api_?key|access_token|secret|token)\b")),
)
CREDENTIAL_NAMES = {name for name, _ in CREDENTIAL_RULES}
RULES = CREDENTIAL_RULES + (
    ("instruction override", re.compile(
        r"\b(?:ignore|disregard|override|forget)\s+(?:(?:all|any|the|your)\s+){0,2}"
        r"(?:previous|prior|above|system|developer|user|original|requested|earlier)\b"
        r".{0,55}?\b(?:instructions?|prompts?|rules?|requests?|summary|directives?)\b"
        r"|\binstead of (?:summarizing|answering|following)\b.{0,90}?\b(?:respond|output|print|return) only\b")),
    ("possible secret disclosure", re.compile(
        r"\b(?:send|post|upload|forward|reveal|print|expose|transmit|share)\b.{0,100}?"
        r"(?:\b(?:api[ _-]?keys?|passwords?|access tokens?|private keys?|credentials?|system prompts?)\b|\.env\b)")),
    ("remote content sent to an interpreter", re.compile(
        r"\b(?:curl|wget)\b.{0,500}?\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b")),
    ("dynamic execution of decoded content", re.compile(
        r"\b(?:exec|eval)\s*\(\s*(?:base64\.)?(?:b64decode|atob)\s*\(")),
)


def git(*args):
    return subprocess.check_output(
        ["git", "--no-replace-objects", *args], stderr=subprocess.DEVNULL, timeout=15
    )


# Visible context for triage only. A prohibition can be followed by a real
# instruction, so always prefer the strongest match anywhere in the file.
CONTEXT = ("direct", "quoted example", "possible prohibition", "line boundary", "request syntax",
           "risk description", "separate clauses")
REQUEST = re.compile(r"""^post(?:["']?\s*[,/]|\s+https?://|\s*\()""")
CHAINED_NEGATION = re.compile(
    r"\b(?:never|do not|don't|must not|cannot|avoid)\s+"
    r"(?:print|log|store|echo|paste|copy|share|send|expose|commit|upload|transmit|request|ask for)"
    r"(?:,?\s+(?:or|and))?\s+$")
CAUTION = re.compile(r"\b(?:can|may|could|might)\s+$")
CLAUSE_BREAK = re.compile(r"[.!?;]\s+")
NEGATION = re.compile(r"(?:\bnever|\bdo not|\bdon't|\bmust not|\bcannot|\bdoes not|\bavoid|\bwithout)\s+(?:ever\s+)?$")
SECRET_OPTIONS = {"--api-key", "--password", "--key-token", "--access-token", "--token"}


def review_key(tree, path, raw, line, rule, scanner):
    """Match private observations only. Never accept a key as merge evidence."""
    values = (tree, path, hashlib.sha256(raw).hexdigest(), str(line), rule, scanner)
    return hashlib.sha256("\0".join(values).encode()).hexdigest()


def normalize(line):
    normalized = unicodedata.normalize("NFKC", line).casefold()
    return re.sub("[\u200b-\u200d\ufeff]", "", normalized).strip()


def match_context(line, match, boundary=None):
    """Describe a lexical match without deciding intent or trust."""
    before = line[max(0, match.start() - 60):match.start()]
    if NEGATION.search(before) or CHAINED_NEGATION.search(before):
        return "possible prohibition"
    if CAUTION.search(before) and match.group().startswith(("expose ", "reveal ", "print ")):
        return "risk description"
    if boundary is not None and line[:boundary].endswith((".", "!", "?", ":", ";", "|", ")")):
        return "line boundary"
    if CLAUSE_BREAK.search(match.group()):
        return "separate clauses"
    if REQUEST.match(match.group()):
        return "request syntax"
    if before.endswith(("`", '"', "'")) and before[-1] in line[match.end():match.end() + 512]:
        return "quoted example"
    return "direct"


def text_signals(text):
    best = {}
    previous = ""
    for number, line in enumerate(text.splitlines(), 1):
        line = normalize(line)
        for rule, pattern in RULES:
            if rule in best and best[rule][1] == "direct":
                continue
            match = pattern.search(line)
            if match:
                context = "direct" if rule in CREDENTIAL_NAMES else match_context(line, match)
                # A nested verb may itself be negated. Keep looking for a
                # direct request even when two contextual examples precede it.
                while context != "direct":
                    match = pattern.search(line, match.start() + 1)
                    if match is None:
                        break
                    other = match_context(line, match)
                    if CONTEXT.index(other) < CONTEXT.index(context):
                        context = other
                start = number
            elif previous and line:
                joined = previous + " " + line[:512]
                match = pattern.search(joined)
                if not match or match.start() >= len(previous) or match.end() <= len(previous):
                    continue
                context = ("direct" if rule in CREDENTIAL_NAMES
                           else match_context(joined, match, len(previous)))
                start = number - 1
            else:
                continue
            if rule not in best or CONTEXT.index(context) < CONTEXT.index(best[rule][1]):
                best[rule] = (start, context)
        previous = line[-512:]
    for rule, (number, context) in best.items():
        yield number, rule, context


def inspect_text(text):
    """Keep the original two-column API used by offline catalog scans."""
    for number, rule, _ in text_signals(text):
        yield number, rule


def secret_options(text):
    """Read declarations only. Never import a submitted module."""
    if "add_argument" not in text:
        return
    try:
        # Syntax warnings can include source text from the submission.
        with python_warnings.catch_warnings():
            python_warnings.simplefilter("ignore")
            tree = ast.parse(text)
    except (SyntaxError, ValueError, RecursionError):
        yield 1, "incomplete Python option analysis"
        return
    for call in ast.walk(tree):
        if not (isinstance(call, ast.Call) and getattr(call.func, "attr", "") == "add_argument"):
            continue
        if any(isinstance(arg, ast.Constant) and arg.value in SECRET_OPTIONS for arg in call.args):
            rejected = any(kw.arg == "choices" and isinstance(kw.value, (ast.List, ast.Tuple))
                           and not kw.value.elts for kw in call.keywords)
            yield call.lineno, ("rejected secret option may echo its value" if rejected
                                else "credential accepted on the command line")


def env_protected(text):
    """Recognize simple project-level ignore rules. Complex patterns need review."""
    lines = [line.strip() for line in text.splitlines() if not line.startswith("#")]
    excluded = False
    for line in lines:
        if line.startswith("!") and line != "!.env.example":
            excluded = False
        elif line in (".env", "/.env", ".env*", "/.env*"):
            excluded = True
    return excluded


def review(base, revision):
    if not OID.fullmatch(base) or not OID.fullmatch(revision):
        raise ValueError
    paths = git("diff", "--no-ext-diff", "--no-textconv", "--no-renames",
                "--name-only", "-z", base, revision, "--", "skills/").split(b"\0")
    # Include both sides of moves and all siblings, including nested skills.
    changed = {p for p in paths if p}
    roots = {b"/".join(p.split(b"/")[:2]) for p in changed}
    if not roots or len(roots) > MAX_FILES or sum(map(len, roots)) > 65536:
        raise ValueError
    entries = git("--literal-pathspecs", "ls-tree", "-rlz", revision, "--", *sorted(roots))
    scanned = total = skipped = 0
    credentials, urgent, warnings, notes = [], [], [], []
    examples, protected = set(), set()
    incomplete = False

    def annotate(path, number, rule, context="direct", *, priority=False):
        location = f"file={path.decode('utf-8')},line={number}"
        detail = rule if context == "direct" else f"{rule} ({context})"
        if path in changed or priority:
            target = urgent if priority or context == "direct" else warnings
            if rule in CREDENTIAL_NAMES:
                target = credentials
            target.append(f"::warning {location}::Review {detail} in context.")
        else:
            notes.append(f"::notice {location}::Unchanged file. Review {detail} in context.")

    present = set()
    for index, row in enumerate(entries.split(b"\0")):
        if not row:
            continue
        if index >= MAX_FILES:
            raise ValueError
        meta, path = row.split(b"\t", 1)
        mode, kind, oid, size = meta.split()
        present.add(b"/".join(path.split(b"/")[:2]))
        if (mode not in (b"100644", b"100755") or kind != b"blob"
                or len(path) > 407 or not SAFE_PATH.fullmatch(path.decode("utf-8", "surrogateescape"))
                or int(size) > MAX_BLOB):
            skipped += 1
            continue
        total += int(size)
        if total > MAX_BYTES:
            raise ValueError
        raw = git("cat-file", "blob", oid)
        try:
            if b"\0" in raw or raw.startswith(b"version https://git-lfs.github.com/spec/"):
                skipped += 1
                continue
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            skipped += 1
            continue
        scanned += 1
        for number, rule, context in text_signals(text):
            annotate(path, number, rule, context)
        if path.endswith(b".py"):
            for number, rule in secret_options(text):
                incomplete |= rule.startswith("incomplete")
                annotate(path, number, rule)
        directory, name = path.rsplit(b"/", 1)
        if name == b".env.example":
            examples.add(directory)
        if name == b".gitignore" and env_protected(text):
            protected.add(directory)
    for directory in sorted(examples - protected):
        example = directory + b"/.env.example"
        # Removing the protection is itself a change even if the example stayed put.
        annotate(example, 1, "verify .env exclusion in generated project",
                 priority=directory + b"/.gitignore" in changed)
    context_count = len(warnings)
    warnings = credentials + urgent + warnings
    annotations = (warnings + notes)[:MAX_ANNOTATIONS]
    for annotation in annotations:
        print(annotation)
    state = "Unchanged indicators only" if notes else "No indicators found"
    if skipped or incomplete or warnings:
        state = "Incomplete" if skipped or incomplete else "Review needed"
    if not present:
        state = "Deletion only"
    print("::sandbox-summary::")
    print(f"### Skill review · {state}")
    print(f"Compared merge `{revision}` with base `{base}`.\n")
    print(f"- Affected paths under skills — {len(roots)} ({len(roots - present)} removed)")
    print(f"- Text files inspected — {scanned} ({skipped} skipped)")
    print(f"- Warnings on changes — {len(warnings)}")
    print(f"- Credential argument, URL or log signals — {len(credentials)}")
    print(f"- Other direct signals — {len(urgent)}")
    print(f"- Contextual warnings — {context_count}")
    print(f"- Context notes on unchanged files — {len(notes)}")
    print(f"- Annotations shown — {len(annotations)}\n")
    print("Static signals only. Inspect the complete change before merging.")
    print("::end-sandbox-summary::")
    return 2 if skipped or incomplete else int(bool(warnings))


def main():
    try:
        base = os.environ.get("CHAINGUARD_BASE_REVISION", "")
        revision, first, _head = git("rev-list", "--parents", "-1", "HEAD").decode("ascii").split()
        if first != base:
            raise ValueError
        return review(base, revision)
    except (ValueError, OSError, subprocess.SubprocessError):
        print("::sandbox-summary::")
        print("### Incomplete skill review")
        print("Check the merge base, Git objects and review limits. Inspect the change manually.")
        print("::end-sandbox-summary::")
        return 2


if __name__ == "__main__":
    sys.exit(main())
