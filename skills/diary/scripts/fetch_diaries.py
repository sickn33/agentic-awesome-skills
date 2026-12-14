#!/usr/bin/env python3
"""
Fetch Diaries Context Preparer (Targeted Mode)
用於 Unified Diary System 方案 A。

此腳本不再全盤掃描，而是採用精準打擊：
接收 AI 傳入的「當前專案日記絕對路徑」，並同時讀取「今日的全域日記」。
將兩者並列印出在終端機，供 AI 進行不遺漏、不覆蓋的安全腦內融合。

Usage:
  python fetch_diaries.py <path_to_current_project_diary.md>
"""

import os
import sys
from datetime import datetime
from pathlib import Path


def safe_user_path(path_value, base_dir="."):
    """Resolve a CLI path under the current workspace."""
    if base_dir != ".":
        raise ValueError("Custom base directories are not supported for CLI paths")
    base_path = Path.cwd().resolve()
    resolved_path = Path(path_value).expanduser().resolve()
    try:
        resolved_path.relative_to(base_path)
    except ValueError as exc:
        raise ValueError(f"Path escapes allowed directory: {path_value}") from exc
    return resolved_path

# --- Configuration ---
GLOBAL_DIARY_ROOT = Path(os.environ.get("GLOBAL_DIARY_ROOT", ""))

def get_today():
    return datetime.now().strftime("%Y-%m-%d")

def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')

    if not GLOBAL_DIARY_ROOT.is_absolute() or not GLOBAL_DIARY_ROOT.is_dir():
        sys.exit("Set GLOBAL_DIARY_ROOT to an existing absolute private directory")
    if len(sys.argv) != 2:
        sys.exit("Expected exactly one argument")
    proj_diary_path = safe_user_path(sys.argv[1])
    if not proj_diary_path.exists():
        print(f"⚠️ 找不到專案日記: {proj_diary_path}")
        sys.exit(1)

    date_str = get_today()
    y, m, _ = date_str.split("-")
    global_diary_path = GLOBAL_DIARY_ROOT / y / m / f"{date_str}.md"

    if global_diary_path.resolve() != GLOBAL_DIARY_ROOT.resolve() / y / m / global_diary_path.name:
        sys.exit("Unexpected link under GLOBAL_DIARY_ROOT")
    # Read both inputs before displaying either one. Only absence is optional.
    try:
        global_content = global_diary_path.read_text(encoding="utf-8")
    except FileNotFoundError:
        global_content = None
    except (OSError, UnicodeError) as error:
        sys.exit(f"Could not read global diary: {error}")
    try:
        content = proj_diary_path.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as error:
        sys.exit(f"Could not read project diary: {error}")

    print(f"=== FETCH MODE: {date_str} ===")
    print(f"🌐 [現有全域日記] ({global_diary_path})")
    print("No global entry for today." if global_content is None else global_content)
    print(f"📁 [當前專案最新進度] ({proj_diary_path})")
    print(content)


if __name__ == "__main__":
    main()
