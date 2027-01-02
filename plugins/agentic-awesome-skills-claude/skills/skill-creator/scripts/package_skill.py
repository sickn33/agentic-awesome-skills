#!/usr/bin/env python3
"""
Modified for the AAS catalog: corrected bundled workflow, validation and packaging safeguards (2026-10-23).

Skill Packager - Creates a .skill ZIP; host compatibility is not guaranteed

Usage:
    python3 scripts/package_skill.py <path/to/skill-folder> [output-directory]

Example:
    python3 scripts/package_skill.py skills/public/my-skill
    python3 scripts/package_skill.py skills/public/my-skill ./dist
"""

import sys
import zipfile
import tempfile
from pathlib import Path


def safe_user_path(path_value, base_dir="."):
    """Resolve a CLI path under the current workspace."""
    if base_dir != ".":
        raise ValueError("Custom base directories are not supported for CLI paths")
    base_path = Path.cwd().resolve()
    supplied = Path(path_value).expanduser().absolute()
    for part in (supplied, *supplied.parents):
        if part == base_path:
            break
        if part.is_symlink() or getattr(part, "is_junction", lambda: False)():
            raise ValueError(f"Refusing a linked path: {path_value}")
    resolved_path = supplied.resolve()
    try:
        resolved_path.relative_to(base_path)
    except ValueError as exc:
        raise ValueError(f"Path escapes allowed directory: {path_value}") from exc
    return resolved_path
from quick_validate import validate_skill


def should_include(file_path: Path, skill_path: Path) -> bool:
    relative = file_path.relative_to(skill_path)
    if any(part.casefold() in {".git", ".venv", "venv", "node_modules", "__pycache__", ".pytest_cache", "build", "dist"} for part in relative.parts):
        return False
    if any("\\" in part or ":" in part or any(ord(c) < 32 for c in part) for part in relative.parts):
        return False
    name = file_path.name.casefold()
    if name in {".env", ".netrc", ".npmrc", ".pypirc", "id_rsa", "id_ed25519"} or name.startswith(".env.") or file_path.suffix.lower() in {".pem", ".key", ".pyc", ".skill", ".p12", ".pfx"}:
        return False
    current = skill_path
    for part in relative.parts:
        current = current / part
        if current.is_symlink() or getattr(current, "is_junction", lambda: False)():
            return False
    try:
        file_path.resolve(strict=True).relative_to(skill_path.resolve(strict=True))
    except (OSError, ValueError):
        return False
    return file_path.is_file() and file_path.stat().st_nlink == 1


def package_skill(skill_path, output_dir=None):
    """
    Package a skill folder into a .skill file.

    Args:
        skill_path: Path to the skill folder
        output_dir: Optional output directory for the .skill file (defaults to current directory)

    Returns:
        Path to the created .skill file, or None if error
    """
    skill_path = safe_user_path(skill_path).resolve()

    # Validate skill folder exists
    if not skill_path.exists():
        print(f"❌ Error: Skill folder not found: {skill_path}")
        return None

    if not skill_path.is_dir():
        print(f"❌ Error: Path is not a directory: {skill_path}")
        return None

    # Validate SKILL.md exists
    skill_md = skill_path / "SKILL.md"
    if not should_include(skill_md, skill_path):
        print(f"❌ Error: SKILL.md not found in {skill_path}")
        return None

    # Run validation before packaging
    print("🔍 Validating skill...")
    valid, message = validate_skill(skill_path)
    if not valid:
        print(f"❌ Validation failed: {message}")
        print("   Please fix the validation errors before packaging.")
        return None
    print(f"✅ {message}\n")

    # Determine output location
    skill_name = skill_path.name
    if output_dir:
        output_path = safe_user_path(output_dir).resolve()
    else:
        output_path = Path.cwd()

    if output_path == skill_path or skill_path in output_path.parents:
        raise ValueError("Archive output must be outside the skill directory")
    output_path.mkdir(parents=True, exist_ok=True)
    skill_filename = output_path / f"{skill_name}.skill"
    if skill_filename.exists() or skill_filename.is_symlink():
        raise FileExistsError(f"Refusing to overwrite archive: {skill_filename}")

    # Create the .skill file (zip format)
    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_zip_path = Path(temp_dir) / "skill.zip"
            with zipfile.ZipFile(temp_zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
                # Walk through the skill directory
                for file_path in skill_path.rglob('*'):
                    if should_include(file_path, skill_path):
                        # Calculate the relative path within the zip
                        arcname = file_path.relative_to(skill_path.parent)
                        zipf.write(file_path, arcname)
                        print(f"  Added: {arcname}")
            with skill_filename.open("xb") as output, temp_zip_path.open("rb") as source:
                import shutil
                shutil.copyfileobj(source, output)

        print(f"\n✅ Successfully packaged skill to: {skill_filename}")
        return skill_filename

    except Exception as e:
        print(f"❌ Error creating .skill file: {e}")
        return None


def main():
    if len(sys.argv) not in (2, 3):
        print("Usage: python3 scripts/package_skill.py <path/to/skill-folder> [output-directory]")
        print("\nExample:")
        print("  python3 scripts/package_skill.py skills/public/my-skill")
        print("  python3 scripts/package_skill.py skills/public/my-skill ./dist")
        sys.exit(1)

    skill_path = safe_user_path(sys.argv[1])
    output_dir = safe_user_path(sys.argv[2]) if len(sys.argv) > 2 else None

    print(f"📦 Packaging skill: {skill_path}")
    if output_dir:
        print(f"   Output directory: {output_dir}")
    print()

    result = package_skill(skill_path, output_dir)

    if result:
        sys.exit(0)
    else:
        sys.exit(1)


if __name__ == "__main__":
    main()
