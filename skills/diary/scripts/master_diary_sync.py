#!/usr/bin/env python3
"""
Master Diary Sync Script v2
Two-mode operation:
  --inject-only : Scan the approved project collection and create a new global note.
  --sync-only   : Push the global diary to Notion and Obsidian.

Usage:
  python master_diary_sync.py --inject-only
  python master_diary_sync.py --sync-only
  Choose an explicit mode. Without a mode the script exits without syncing.
"""

import os
import sys
import tempfile
import shutil
import subprocess
from datetime import datetime
from pathlib import Path

# --- Configuration ---
GLOBAL_DIARY_ROOT = Path(os.environ.get("GLOBAL_DIARY_ROOT", ""))
OBSIDIAN_DAILY_NOTES = Path(os.environ["OBSIDIAN_DAILY_NOTES"]) if os.environ.get("OBSIDIAN_DAILY_NOTES", "").strip() else None
NOTION_SYNC_SCRIPT = Path(__file__).resolve().parent / "sync_to_notion.py"


def get_desktop():
    root = Path(os.environ.get("DESKTOP_PATH", ""))
    if not root.is_absolute() or root.is_symlink() or not root.is_dir():
        sys.exit("Set DESKTOP_PATH to an approved absolute project collection directory")
    return root


def get_today():
    return datetime.now().strftime("%Y-%m-%d")


def get_global_path(date_str):
    y, m, _ = date_str.split("-")
    path = GLOBAL_DIARY_ROOT / y / m / f"{date_str}.md"
    if path.resolve() != GLOBAL_DIARY_ROOT.resolve() / y / m / path.name:
        sys.exit("Unexpected link under GLOBAL_DIARY_ROOT")
    return path


# ── INJECT MODE ───────────────────────────────────────────────

def scan_project_diaries(date_str):
    """Find all project diaries for today on the desktop."""
    desktop = get_desktop()
    results = []

    for project_dir in sorted(desktop.iterdir()):
        if project_dir.is_symlink() or not project_dir.is_dir():
            continue
        diary_dir = project_dir / "diary"
        if diary_dir.is_symlink() or not diary_dir.is_dir():
            continue

        # Validation: Check for naked YYYY-MM-DD.md which is forbidden in projects
        naked_diary = diary_dir / f"{date_str}.md"
        if naked_diary.exists():
            print(f"⚠️  WARNING: Found naked diary in project '{project_dir.name}': {naked_diary}")
            print(f"   Ironclad Rule: Project diaries MUST have a suffix (e.g., {date_str}-{project_dir.name}.md)")

        # Support both flat and YYYY/MM hierarchical structures
        for md_file in sorted(diary_dir.rglob(f"{date_str}-*.md")):
            # Skip the naked one if it exists to prevent accidental injection
            if md_file.is_symlink() or not md_file.is_file():
                continue
            results.append({
                "path": md_file,
                "project": project_dir.name,
                "content": md_file.read_text(encoding="utf-8"),
            })

    return results


def inject_into_global(global_path, project_diaries, date_str):
    """Publish a complete new note without replacing an existing diary."""
    sections = [
        f"# 📔 全域日誌：{date_str}",
        "## 今日全域回顧 (Global Summary)",
        "## 🚀 專案進度 (Project Accomplishments)",
    ]
    for diary in project_diaries:
        content = diary["content"]
        sections.append(f"### 📁 {diary['project']}\n{content}")
    sections.append("## 💡 改善與學習 (Improvements & Learnings)")
    global_path.parent.mkdir(parents=True, exist_ok=True)
    # Stage privately in the same directory. A link publishes the completed
    # bytes only if the destination does not exist, even with concurrent writers.
    stage = tempfile.NamedTemporaryFile(dir=global_path.parent, prefix=".diary-",
                                        mode="w", encoding="utf-8", delete=False)
    staged = Path(stage.name)
    try:
        with stage:
            stage.write("\n\n".join(sections) + "\n")
            stage.flush()
            os.fsync(stage.fileno())
        os.link(staged, global_path)
    finally:
        staged.unlink()
    return global_path


def run_inject(date_str):
    """Create today's first global note only with an authorized project scan."""
    print(f"=== INJECT MODE: {date_str} ===")
    global_path = get_global_path(date_str)
    if os.path.lexists(global_path):
        sys.exit("Global diary exists. Preserve it and merge approved entries manually.")

    diaries = scan_project_diaries(date_str)
    if not diaries:
        sys.exit("No matching project diaries. No global file created.")
    print(f"🔍 Found {len(diaries)} valid project diaries.")
    for d in diaries:
        print(f"   - {d['project']}: {d['path']}")

    try:
        result = inject_into_global(global_path, diaries, date_str)
    except FileExistsError:
        sys.exit("Another writer created the global diary. Inspect it before merging.")
    except OSError as error:
        sys.exit(f"Could not publish the note. Check the directory and hard-link support: {error}")
    print(f"✅ Injected into global diary: {result}")
    print("⏸️  Now hand off to AI for intelligent rewrite (Step 3).")


# ── SYNC MODE ─────────────────────────────────────────────────

def sync_to_notion(global_path):
    """Push global diary to Notion."""
    print("🚀 Syncing to Notion...")
    if not NOTION_SYNC_SCRIPT.exists():
        print(f"❌ Notion sync script not found: {NOTION_SYNC_SCRIPT}")
        return False

    env = os.environ.copy()
    if "NOTION_TOKEN" not in env or not env["NOTION_TOKEN"]:
        print("❌ NOTION_TOKEN is not set in environment.")
        return False
    if "NOTION_DIARY_DB" not in env or not env["NOTION_DIARY_DB"]:
        print("❌ NOTION_DIARY_DB is not set in environment.")
        return False

    try:
        result = subprocess.run(
            [sys.executable, str(NOTION_SYNC_SCRIPT), str(global_path)],
            env=env, cwd=global_path.parent, capture_output=True, text=True, check=True, timeout=120
        )
        print(result.stdout)
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Notion sync failed:\n{e.stderr}")
        return False


def backup_to_obsidian(global_path):
    # Copy global diary to Obsidian vault.
    print("📂 Backing up to Obsidian...")
    
    # Safety Check: If path is empty, it shouldn't backup
    if OBSIDIAN_DAILY_NOTES is None:
        print("ℹ️  Obsidian path is not set (empty). Skipping backup.")
        return False
        
    if not OBSIDIAN_DAILY_NOTES.exists():
        print(f"⚠️  Obsidian path not found: {OBSIDIAN_DAILY_NOTES}. Skipping backup.")
        return False
    try:
        dest = OBSIDIAN_DAILY_NOTES / global_path.name
        with global_path.open("rb") as source, dest.open("xb") as target:
            shutil.copyfileobj(source, target)
        print(f"✅ Backed up to: {dest}")
        return True
    except Exception as e:
        print(f"❌ Obsidian backup failed: {e}")
        return False


def run_qmd_embed():
    """Update semantic vector index."""
    print("🧠 Updating QMD Semantic Index...")
    try:
        # Run qmd embed in the project root
        project_root = GLOBAL_DIARY_ROOT.parent
        subprocess.run(["qmd", "embed"], cwd=project_root, check=True, text=True)
        print("✅ QMD Embedding completed.")
        return True
    except FileNotFoundError:
        print("⚠️  QMD not installed. Skipping semantic update.")
    except Exception as e:
        print(f"❌ QMD Embedding failed: {e}")
    return False


def run_sync(date_str):
    """Execute sync-only mode."""
    print(f"=== SYNC MODE: {date_str} ===")
    global_path = get_global_path(date_str)

    if not global_path.is_file():
        print(f"❌ Global diary not found: {global_path}")
        print("   Check the authorized diary root and date before syncing.")
        sys.exit(1)

    if OBSIDIAN_DAILY_NOTES is not None and (
        not OBSIDIAN_DAILY_NOTES.is_absolute() or not OBSIDIAN_DAILY_NOTES.is_dir()
    ):
        sys.exit("Check OBSIDIAN_DAILY_NOTES before syncing")

    # 4a. Notion
    notion_ok = sync_to_notion(global_path)

    # 4b. Obsidian
    obsidian_ok = backup_to_obsidian(global_path)

    # 5. Semantic Update
    if os.environ.get("DIARY_EMBED_AUTHORIZED") == "1":
        run_qmd_embed()

    print(f"Sync results: Notion={notion_ok}, Obsidian={obsidian_ok}")
    if not notion_ok or (OBSIDIAN_DAILY_NOTES is not None and not obsidian_ok):
        sys.exit(1)


# ── MAIN ──────────────────────────────────────────────────────

def main():
    if not GLOBAL_DIARY_ROOT.is_absolute() or not GLOBAL_DIARY_ROOT.is_dir():
        sys.exit("Set GLOBAL_DIARY_ROOT to an existing absolute private directory")
    if len(sys.argv) != 2:
        sys.exit("Expected exactly one argument")
    date_str = get_today()
    mode = sys.argv[1]
    if mode == "--inject-only":
        run_inject(date_str)
    elif mode == "--sync-only":
        run_sync(date_str)
    else:
        sys.exit("Choose --inject-only or --sync-only explicitly; no default cloud sync")


if __name__ == "__main__":
    main()
