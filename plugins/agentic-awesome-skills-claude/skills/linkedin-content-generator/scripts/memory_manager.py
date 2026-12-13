"""Optional project memory for LinkedIn drafts. See SKILL.md before enabling."""
import argparse
import json
import os
import stat
import tempfile
from pathlib import Path
from datetime import datetime

MEMORY_FILE = os.environ.get("LINKEDIN_CONTENT_MEMORY")
MAX_BYTES = 64 * 1024
HEADER = "<!-- linkedin-content-generator v1 -->\n"
MEMORY_TEMPLATE = """# LinkedIn Content Memory

This file is the preference template for the LinkedIn Content Skill.
Generators only use a project file selected with LINKEDIN_CONTENT_MEMORY.
Use memory_manager.py add or read with that same path.

---

## 🧠 Core Identity & Tone
- **Primary Niche:** (Update this — e.g. "AI & Technology", "Marketing", "SaaS")
- **Tone:** Professional, insightful, concise, and story-driven.
- **Voice:** First-person. Confident but humble. Write to one person, not an audience.
- **Formatting Preference:** Short paragraphs (1-2 sentences). Aggressive line breaks. Bullet points over dense paragraphs.
- **Emojis:** Use sparingly — 2-3 max per post, only where they genuinely add value.
- **CTA Style:** Specific and value-driven. Never "like and share" — always give a reason.

---

## 🎯 Successful Hooks
> Add hooks that received high engagement here.
- (Empty — use `/feedback` to add your first successful hook)

---

## 📈 Top Performing Formats
> Note which content formats get the best reactions.
- (Empty — use `/feedback` to log your best performing format)

---

## 🔑 High-Performing Topics
> Track which topics resonate most with your audience.
- (Empty — use `/feedback` to log topics that hit well)

---

## 🚫 What to Avoid
> Patterns, phrases, or formats that underperformed.
- Avoid cliché openers like "In today's fast-paced world..."
- Avoid posting without a clear CTA
- Avoid hashtag stuffing (max 5)

---

## 📝 Positive Feedback Log
"""


def memory_path():
    if not MEMORY_FILE:
        raise ValueError("Select an absolute LINKEDIN_CONTENT_MEMORY path for this project")
    path = Path(MEMORY_FILE)
    if not path.is_absolute() or path.suffix != ".md" or ".." in path.parts:
        raise ValueError("Expected an absolute .md path without parent traversal")
    parent = path.parent.resolve(strict=True)
    skill = Path(__file__).resolve().parents[1]
    if parent == skill or skill in parent.parents:
        raise ValueError("Store preferences outside the installed skill")
    return parent / path.name


def load(path):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
        raise ValueError("Expected an unlinked regular project file")
    if os.name == "posix" and (info.st_uid != os.getuid() or info.st_mode & 0o077):
        raise ValueError("Use an owner-only file (mode 0600)")
    fd = os.open(path, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0))
    with os.fdopen(fd, "rb") as stream:
        if not os.path.samestat(info, os.fstat(fd)):
            raise ValueError("Memory changed during access")
        data = stream.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES or not data.startswith(HEADER.encode()):
        raise ValueError("Expected project memory with its original header, at most 64 KiB")
    return data.decode("utf-8")[len(HEADER):]


def ensure_memory_exists():
    path = memory_path()
    try:
        load(path)
    except FileNotFoundError:
        fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        with os.fdopen(fd, "wb") as stream:
            stream.write((HEADER + MEMORY_TEMPLATE).encode())
    return path


def read_memory():
    if MEMORY_FILE:
        path = memory_path()
        try:
            return load(path)
        except FileNotFoundError:
            pass
    return "No saved preferences for this project."


def update(entry):
    path = ensure_memory_exists() if entry else memory_path()
    previous = load(path)
    data = (HEADER + (previous + entry if entry else MEMORY_TEMPLATE)).encode()
    if len(data) > MAX_BYTES:
        raise ValueError("Feedback exceeds the 64 KiB limit")
    fd, temporary = tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(data)
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def append_feedback(content_id, feedback_text, tags=""):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    entry = f"\n### [{timestamp}] — {content_id}\n- **What worked:** {feedback_text}\n"
    if tags:
        entry += f"- **Tags:** `{tags.strip()}`\n"
    if len((HEADER + MEMORY_TEMPLATE + entry).encode()) > MAX_BYTES:
        raise ValueError("Feedback exceeds the 64 KiB limit")
    update(entry)
    print(json.dumps({"status": "success", "entry_id": content_id, "timestamp": timestamp}))


def clear_memory():
    update(None)
    print(json.dumps({"status": "success", "message": "Selected memory reset to defaults."}))


def main():
    parser = argparse.ArgumentParser(description="LinkedIn Content Skill — Memory Manager")
    subparsers = parser.add_subparsers(dest="command", required=True)

    add_parser = subparsers.add_parser("add", help="Save positive feedback to memory")
    add_parser.add_argument("--id", required=True)
    add_parser.add_argument("--feedback", required=True)
    add_parser.add_argument("--tags", required=False, default="")

    subparsers.add_parser("read", help="Display current memory")
    clear_parser = subparsers.add_parser("clear", help="Reset memory to defaults")
    clear_parser.add_argument("--confirm", action="store_true", required=True)

    args = parser.parse_args()

    if args.command == "add":
        append_feedback(args.id, args.feedback, args.tags)
    elif args.command == "read":
        print(read_memory())
    elif args.command == "clear":
        clear_memory()


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError) as exc:
        raise SystemExit(str(exc)) from exc
