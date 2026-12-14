from __future__ import annotations

from pathlib import Path


def find_repo_root(start_path: str | Path) -> Path:
    current = Path(start_path).resolve()
    if current.is_file():
        current = current.parent

    for candidate in (current, *current.parents):
        if (candidate / "package.json").is_file() and (candidate / "README.md").is_file():
            return candidate

    raise FileNotFoundError(f"Could not find repository root from {start_path!r}")


def safe_user_path(path_value, base_dir="."):
    """Resolve a path under an explicit trusted base directory."""
    base_path = Path(base_dir).expanduser().resolve()
    resolved_path = Path(path_value).expanduser().resolve()
    try:
        resolved_path.relative_to(base_path)
    except ValueError as exc:
        raise ValueError(f"Path escapes allowed directory: {path_value}") from exc
    return resolved_path
