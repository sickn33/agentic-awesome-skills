#!/usr/bin/env python3
"""
NotebookLM Skill Scripts Package
Environment setup is explicit through scripts/setup_environment.py.
Importing this package and normal commands never install dependencies or Chrome.
"""

import sys
from pathlib import Path


def ensure_venv_and_run():
    """Report whether the explicit virtual environment exists (no installation)."""
    skill_dir = Path(__file__).parent.parent
    venv_dir = skill_dir / ".venv"

    in_venv = hasattr(sys, 'real_prefix') or (
        hasattr(sys, 'base_prefix') and sys.base_prefix != sys.prefix
    )

    if in_venv:
        if Path(sys.prefix) == venv_dir:
            return True

    if not venv_dir.exists():
        print("⚠️  No skill virtual environment found")
        print("   Run explicit setup: python3 scripts/setup_environment.py")
        print("   Install Chrome separately when authorized: python3 scripts/setup_environment.py --browser")
        return False

    print("\n⚠️  Running outside virtual environment")
    print("   Recommended: Use scripts/run.py to ensure clean execution")
    print("   Or activate: source .venv/bin/activate")
    return True


# Environment setup is explicit through scripts/setup_environment.py; importing this package
# must never install dependencies or launch browsers.
