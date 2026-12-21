"""Report license evidence in canonical skills without inferring redistribution rights."""

import json
import re
from collections import Counter
from pathlib import Path

from _project_paths import find_repo_root
from sync_source_credits import read_skills


def text(value):
    return value.strip() if isinstance(value, str) and value.strip() else None


def audit(root: Path):
    imports = json.loads((root / "data/source-credits.json").read_text(encoding="utf-8"))["imports"]
    rows = []
    for sid, meta in read_skills(root):
        directory = root / "skills" / sid
        notices = sorted(
            item.name for item in directory.iterdir()
            if re.match(r"^(?:upstream-)?(?:licen[cs]e|copying|notice)(?:[.-]|$)", item.name, re.I)
            and not item.is_symlink() and item.is_file()
        )
        record = imports.get(sid, {})
        declared = text(meta.get("license"))
        imported = text(record.get("license"))
        if not declared or declared == "NOASSERTION":
            status = "unresolved"
        elif imported and imported != declared:
            status = "discrepancy"
        else:
            status = "declared"
        rows.append({
            "path": f"skills/{sid}", "status": status, "license": declared or "NOASSERTION",
            "license_in_frontmatter": declared is not None,
            "license_source": text(meta.get("license_source")),
            "license_attribution": text(meta.get("license_attribution")),
            "import_source": record.get("source"), "import_license": imported,
            "notices": notices,
        })
    return {"schemaVersion": 1, "total": len(rows),
            "counts": Counter(row["status"] for row in rows), "skills": rows}


if __name__ == "__main__":
    print(json.dumps(audit(Path(find_repo_root(__file__))), indent=2, ensure_ascii=False))
