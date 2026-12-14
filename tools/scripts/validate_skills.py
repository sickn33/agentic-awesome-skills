import os
import re
import argparse
import sys
import io
import yaml
from collections.abc import Mapping
from _corpus_inventory import CorpusInventory, SkillFile
from _project_paths import find_repo_root
from _yaml_loader import normalize_yaml_value, safe_load


def configure_utf8_output() -> None:
    """Best-effort UTF-8 stdout/stderr on Windows without dropping diagnostics."""
    if sys.platform != "win32":
        return

    for stream_name in ("stdout", "stderr"):
        stream = getattr(sys, stream_name)
        try:
            stream.reconfigure(encoding="utf-8", errors="backslashreplace")
            continue
        except Exception:
            pass

        buffer = getattr(stream, "buffer", None)
        if buffer is not None:
            setattr(
                sys,
                stream_name,
                io.TextIOWrapper(buffer, encoding="utf-8", errors="backslashreplace"),
            )

WHEN_TO_USE_PATTERNS = [
    re.compile(r"^##\s+When\s+to\s+Use", re.MULTILINE | re.IGNORECASE),
    re.compile(r"^##\s+Use\s+this\s+skill\s+when", re.MULTILINE | re.IGNORECASE),
    re.compile(r"^##\s+When\s+to\s+Use\s+This\s+Skill", re.MULTILINE | re.IGNORECASE),
    re.compile(r"^##\s+When\s+to\s+activate\s+this\s+skill", re.MULTILINE | re.IGNORECASE),
]
SOURCE_REPO_PATTERN = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
VALID_SOURCE_TYPES = {"official", "community", "self"}

def has_when_to_use_section(content):
    return any(pattern.search(content) for pattern in WHEN_TO_USE_PATTERNS)


def parse_frontmatter(content, rel_path=None):
    """
    Parse frontmatter using PyYAML for robustness.
    Returns a dict of key-values and a list of error messages.
    """
    fm_match = re.search(r'^---\s*\n(.*?)\n?---(?:\s*\n|$)', content, re.DOTALL)
    if not fm_match:
        return None, ["Missing or malformed YAML frontmatter"]
    
    fm_text = fm_match.group(1)
    fm_errors = []
    try:
        metadata = safe_load(fm_text) or {}
        metadata = normalize_yaml_value(metadata)
        if not isinstance(metadata, Mapping):
            return None, ["Frontmatter must be a YAML mapping/object."]
        
        # Identification of the specific regression issue for better reporting
        if "description" in metadata:
            desc = metadata["description"]
            if not desc or (isinstance(desc, str) and not desc.strip()):
                fm_errors.append("description field is empty or whitespace only.")
            elif desc == "|":
                fm_errors.append("description contains only the YAML block indicator '|', likely due to a parsing regression.")
        
        return dict(metadata), fm_errors
    except yaml.YAMLError as e:
        return None, [f"YAML Syntax Error: {e}"]

def collect_validation_results(skills_dir, strict_mode=False, inventory=None):
    if inventory is None:
        inventory = CorpusInventory(skills_dir)
    return _validate_files(skills_dir, strict_mode, inventory.skill_files(skills_dir))


def _validate_subtrees(args):
    skills_dir, strict_mode, roots = args
    files = (
        entry
        for root in roots
        if not os.path.islink(root)  # Match os.walk with followlinks=False.
        for entry in CorpusInventory(root).skill_files(root)
    )
    return _validate_files(skills_dir, strict_mode, files)


def _collect_cli_results(skills_dir, strict_mode):
    # Split only at the first level. Each subtree retains the canonical walk,
    # and ordered map keeps diagnostics in depth-first discovery order.
    root, children, names = next(os.walk(skills_dir), (skills_dir, [], []))
    roots = [os.path.join(root, child) for child in children if not child.startswith(".")]
    workers = min(8, (getattr(os, "process_cpu_count", os.cpu_count)() or 1))
    if workers < 2 or len(roots) < 256:
        return collect_validation_results(skills_dir, strict_mode)

    from multiprocessing import Pool

    files = [SkillFile(root)] if "SKILL.md" in names else []
    results = _validate_files(skills_dir, strict_mode, files)
    batches = [(skills_dir, strict_mode, roots[i:i + 64]) for i in range(0, len(roots), 64)]
    try:
        pool = Pool(workers)
    except (OSError, ImportError):
        return collect_validation_results(skills_dir, strict_mode)
    with pool:
        for batch in pool.imap(_validate_subtrees, batches):
            results["skill_count"] += batch["skill_count"]
            for key in ("errors", "warnings", "advisories"):
                results[key].extend(batch[key])
    return results


def _validate_files(skills_dir, strict_mode, files):
    errors = []
    warnings = []
    advisories = []
    skill_count = 0

    # Pre-compiled regex
    security_disclaimer_pattern = re.compile(
        r"> \*\*⚠️ AUTHORIZED USE ONLY\*\*\s*\n"
        r"> This skill is for educational purposes or authorized security assessments only\.\s*\n"
        r"> You must have explicit, written permission from the system owner before using this tool\.\s*\n"
        r"> Misuse of this tool is illegal and strictly prohibited\.",
    )
    offensive_confirmation_pattern = re.compile(
        r"Mandatory confirmation gate[\s\S]{0,900}"
        r"exact target URL, IP, account, or resource[\s\S]{0,900}"
        r"Wait for explicit confirmation in the current conversation",
        re.IGNORECASE,
    )

    valid_risk_levels = ["none", "safe", "critical", "offensive", "unknown"]
    date_pattern = re.compile(r'^\d{4}-\d{2}-\d{2}$')  # YYYY-MM-DD format

    for skill_file in files:
        root = skill_file.directory
        skill_count += 1
        skill_path = os.path.join(root, "SKILL.md")
        if os.path.islink(skill_path):
            warnings.append(f"⚠️  {os.path.relpath(skill_path, skills_dir)}: Skipping symlinked SKILL.md")
            continue
        rel_path = os.path.relpath(skill_path, skills_dir)

        try:
            content = skill_file.read_text()
        except Exception as e:
            errors.append(f"❌ {rel_path}: Unreadable file - {str(e)}")
            continue

        # 1. Frontmatter Check
        metadata, fm_errors = parse_frontmatter(content, rel_path)
        if metadata is None:
            errors.append(f"❌ {rel_path}: Missing or malformed YAML frontmatter")
            continue # Cannot proceed without metadata

        if fm_errors:
            for fe in fm_errors:
                errors.append(f"❌ {rel_path}: YAML Structure Error - {fe}")

        # 2. Metadata Schema Checks
        if "name" not in metadata:
            errors.append(f"❌ {rel_path}: Missing 'name' in frontmatter")
        elif metadata["name"] != os.path.basename(root):
            errors.append(f"❌ {rel_path}: Name '{metadata['name']}' does not match folder name '{os.path.basename(root)}'")

        if "description" not in metadata or metadata["description"] is None:
            errors.append(f"❌ {rel_path}: Missing 'description' in frontmatter")
        else:
            # agentskills-ref checks for short descriptions
            desc = metadata["description"]
            if not isinstance(desc, str):
                errors.append(f"❌ {rel_path}: 'description' must be a string, got {type(desc).__name__}")
            elif not desc.strip() or re.fullmatch(
                r"(?:one sentence\s*[-–—]\s*what this skill does and when to invoke it[.!]?|Replace with the concrete task and when to invoke it, under 200 characters)",
                desc.strip(), re.IGNORECASE,
            ):
                errors.append(f"❌ {rel_path}: Description is empty or contains the skill-template placeholder")
            elif len(desc) > 300: # increased limit for multi-line support
                errors.append(f"❌ {rel_path}: Description is oversized ({len(desc)} chars). Must be concise.")

        # Risk Validation (Quality Bar)
        if "risk" not in metadata:
            msg = f"⚠️  {rel_path}: Missing 'risk' label (defaulting to 'unknown')"
            if strict_mode: errors.append(msg.replace("⚠️", "❌"))
            else: warnings.append(msg)
        elif metadata["risk"] not in valid_risk_levels:
            errors.append(f"❌ {rel_path}: Invalid risk level '{metadata['risk']}'. Must be one of {valid_risk_levels}")

        # Source Validation
        if "source" not in metadata:
            msg = f"⚠️  {rel_path}: Missing 'source' attribution"
            if strict_mode: errors.append(msg.replace("⚠️", "❌"))
            else: warnings.append(msg)

        source_repo = metadata.get("source_repo")
        if source_repo is not None:
            if not isinstance(source_repo, str) or not SOURCE_REPO_PATTERN.fullmatch(source_repo.strip()):
                errors.append(
                    f"❌ {rel_path}: Invalid 'source_repo' format. Must be OWNER/REPO, got '{source_repo}'"
                )

        source_type = metadata.get("source_type")
        if source_type is not None:
            if not isinstance(source_type, str) or source_type not in VALID_SOURCE_TYPES:
                errors.append(
                    f"❌ {rel_path}: Invalid 'source_type' value. Must be one of {sorted(VALID_SOURCE_TYPES)}"
                )

        # Date Added Validation (optional field)
        if "date_added" in metadata:
            date_added = metadata["date_added"]
            if not isinstance(date_added, str) or not date_pattern.match(date_added):
                errors.append(f"❌ {rel_path}: Invalid 'date_added' format. Must be YYYY-MM-DD (e.g., '2024-01-15'), got '{metadata['date_added']}'")
        else:
            msg = f"ℹ️  {rel_path}: Missing 'date_added' field (optional, but recommended)"
            advisories.append(msg)

        # 3. Content Checks (Triggers)
        if not has_when_to_use_section(content):
            msg = f"⚠️  {rel_path}: Missing '## When to Use' section"
            if strict_mode: errors.append(msg.replace("⚠️", "❌"))
            else: warnings.append(msg)

        # 4. Security Guardrails
        if metadata.get("risk") == "offensive":
            if not security_disclaimer_pattern.search(content):
                errors.append(f"🚨 {rel_path}: OFFENSIVE SKILL MISSING THE EXACT AUTHORIZED-USE DISCLAIMER")
            if not offensive_confirmation_pattern.search(content):
                errors.append(f"🚨 {rel_path}: OFFENSIVE SKILL MISSING THE MANDATORY PER-ACTION CONFIRMATION GATE")

        # 5. Dangling Links Validation
        # Look for markdown links: [text](href)
        links = re.findall(r'\[[^\]]*\]\(([^)]+)\)', content)
        for link in links:
            link_clean = link.split('#')[0].strip()
            # Skip empty anchors, external links, and edge cases
            if not link_clean or link_clean.startswith(('http://', 'https://', 'mailto:', '<', '>')):
                continue
            if os.path.isabs(link_clean):
                continue

            # Check if file exists relative to this skill file
            target_path = os.path.normpath(os.path.join(root, link_clean))
            if not os.path.exists(target_path):
                errors.append(f"❌ {rel_path}: Dangling link detected. Path '{link_clean}' (from '...({link})') does not exist locally.")

    return {
        "skill_count": skill_count,
        "warnings": warnings,
        "advisories": advisories,
        "errors": errors,
        "strict_mode": strict_mode,
    }


def validate_skills(skills_dir, strict_mode=False, check_warning_budget=False, base_dir=None):
    configure_utf8_output()

    if strict_mode and check_warning_budget:
        raise ValueError("--check-warning-budget cannot be combined with --strict")

    print(f"🔍 Validating skills in: {skills_dir}")
    print(f"⚙️  Mode: {'STRICT (CI)' if strict_mode else 'Standard (Dev)'}")

    collect = _collect_cli_results if __name__ == "__main__" else collect_validation_results
    results = collect(skills_dir, strict_mode=strict_mode)
    warnings = results["warnings"]
    advisories = results["advisories"]
    errors = results["errors"]
    skill_count = results["skill_count"]

    # Reporting
    print(f"\n📊 Checked {skill_count} skills.")
    
    if warnings:
        print(f"\n⚠️  Found {len(warnings)} Warnings:")
        for w in warnings:
            print(w)

    if advisories:
        print(f"\nℹ️  Found {len(advisories)} Advisories:")
        for advisory in advisories:
            print(advisory)

    if errors:
        print(f"\n❌ Found {len(errors)} Critical Errors:")
        for e in errors:
            print(e)
        return False

    if strict_mode and warnings:
        print("\n❌ STRICT MODE: Failed due to warnings.")
        return False

    if check_warning_budget:
        from check_validation_warning_budget import load_warning_budget

        budget_root = base_dir if base_dir is not None else os.path.dirname(os.path.abspath(skills_dir))
        maximum = load_warning_budget(budget_root)
        actual = len(warnings)
        if actual <= maximum:
            print(f"✅ Validation warnings within budget: {actual}/{maximum}")
        else:
            print(f"❌ Validation warnings exceed budget: {actual}/{maximum}")
            return False

    print("\n✨ All skills passed validation!")
    return True

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Validate Agentic Awesome Skills")
    parser.add_argument("--strict", action="store_true", help="Fail on warnings (for CI)")
    parser.add_argument(
        "--check-warning-budget",
        action="store_true",
        help="Also enforce tools/config/validation-budget.json using the same validation scan (standard mode only)",
    )
    args = parser.parse_args()

    base_dir = str(find_repo_root(__file__))
    skills_path = os.path.join(base_dir, "skills")
    
    try:
        success = validate_skills(
            skills_path,
            strict_mode=args.strict,
            check_warning_budget=args.check_warning_budget,
            base_dir=base_dir,
        )
    except Exception as exc:
        print(f"❌ Validation failed: {exc}", file=sys.stderr)
        sys.exit(1)
    if not success:
        sys.exit(1)
