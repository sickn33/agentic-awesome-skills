#!/usr/bin/env python3
"""
preflight_audit.py — Zero-dependency manifest readiness auditor, live GitHub ledger
eligibility checker, and MCPMails Open Directory submitter for `mcp-ledger-blitz`.

Usage examples:
  # Audit local repo + check all verified GitHub ledgers for eligible targets
  python3 scripts/preflight_audit.py --repo FlicLabs/mcpmails-mcp --local-path /path/to/mcpmails-mcp

  # Audit remote GitHub repo + output JSON for automation/swarms
  python3 scripts/preflight_audit.py --repo FlicLabs/mcpmails-mcp --json

  # Submit directly to MCPMails Open MCP & Agent Skills Directory
  python3 scripts/preflight_audit.py --repo OWNER/REPO --submit-mcpmails-directory \
    --email you@domain.com --kind mcp_server --mcp-endpoint https://api.domain.com/mcp
"""

from __future__ import annotations

import argparse
import base64
import datetime as dt
import json
import pathlib
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
DEFAULT_LEDGERS_FILE = SCRIPT_DIR.parent / "references" / "github-ledgers.json"
DEFAULT_WEB_DIRS_FILE = SCRIPT_DIR.parent / "references" / "web-directories.json"
DEFAULT_DIRECTORY_API = "https://mcpmails.com/api/directory/submit"

OPEN_AGENT_PLUGIN_ALLOWED_KEYS = {
    "$schema",
    "name",
    "version",
    "description",
    "author",
    "homepage",
    "repository",
    "license",
    "keywords",
    "extensions",
}
VALID_MCP_TRANSPORTS = {"stdio", "streamable-http", "sse"}
SKILL_NAME_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
SERVER_NAME_RE = re.compile(r"^[a-zA-Z0-9.-]+/[a-zA-Z0-9._-]+$")


def run_gh(args: list[str], stdin_data: str | None = None) -> tuple[int, str, str]:
    proc = subprocess.run(
        ["gh", *args],
        input=stdin_data,
        text=True,
        capture_output=True,
    )
    return proc.returncode, proc.stdout, proc.stderr


def gh_json(args: list[str], stdin_data: str | None = None, allow_partial_graphql: bool = False) -> Any | None:
    rc, out, _ = run_gh(args, stdin_data=stdin_data)
    if not out.strip():
        return None
    if rc != 0 and not allow_partial_graphql:
        return None
    try:
        return json.loads(out)
    except json.JSONDecodeError:
        return None


def parse_simple_yaml_frontmatter(text: str) -> dict[str, str] | None:
    """Zero-dependency parser for top-level SKILL.md YAML frontmatter keys."""
    m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n?", text, re.S)
    if not m:
        return None
    block = m.group(1)
    lines = block.splitlines()
    result: dict[str, str] = {}
    i = 0
    while i < len(lines):
        line = lines[i]
        if not line.strip() or line.lstrip().startswith("#") or line.startswith((" ", "\t")):
            i += 1
            continue
        kv = re.match(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$", line)
        if not kv:
            i += 1
            continue
        key, val = kv.group(1), kv.group(2).strip()
        if val in (">-", ">", "|-", "|"):
            buf: list[str] = []
            i += 1
            while i < len(lines) and (lines[i].startswith((" ", "\t")) or not lines[i].strip()):
                buf.append(lines[i].strip())
                i += 1
            sep = " " if val.startswith(">") else "\n"
            result[key] = sep.join(part for part in buf if part).strip()
            continue
        if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
            val = val[1:-1]
        result[key] = val
        i += 1
    return result


class FileAccessor:
    """Reads repo files from either a local checkout or remotely via `gh api`."""

    def __init__(self, local_path: pathlib.Path | None, repo: str | None) -> None:
        self.local_path = local_path
        self.repo = repo
        self._tree_paths: set[str] | None = None

    def _ensure_remote_tree(self) -> set[str]:
        if self._tree_paths is not None:
            return self._tree_paths
        self._tree_paths = set()
        if not self.repo:
            return self._tree_paths
        data = gh_json(["api", f"/repos/{self.repo}/git/trees/HEAD?recursive=1"])
        if isinstance(data, dict):
            for entry in data.get("tree", []):
                if isinstance(entry, dict) and entry.get("path"):
                    self._tree_paths.add(entry["path"])
        return self._tree_paths

    def exists(self, rel_path: str) -> bool:
        if self.local_path:
            return (self.local_path / rel_path).exists()
        return rel_path in self._ensure_remote_tree()

    def read_text(self, rel_path: str) -> str | None:
        if self.local_path:
            p = self.local_path / rel_path
            if p.is_file():
                return p.read_text(encoding="utf-8", errors="replace")
            return None
        if not self.repo or not self.exists(rel_path):
            return None
        data = gh_json(["api", f"/repos/{self.repo}/contents/{rel_path}"])
        if isinstance(data, dict) and data.get("encoding") == "base64" and data.get("content"):
            try:
                return base64.b64decode(data["content"]).decode("utf-8", errors="replace")
            except Exception:
                return None
        return None

    def list_skill_mds(self) -> list[str]:
        if self.local_path:
            skills_root = self.local_path / "skills"
            if not skills_root.is_dir():
                return []
            return sorted(
                str(p.relative_to(self.local_path))
                for p in skills_root.glob("*/SKILL.md")
                if p.is_file()
            )
        paths = self._ensure_remote_tree()
        return sorted(p for p in paths if re.match(r"^skills/[^/]+/SKILL\.md$", p))

    def has_workflow(self) -> bool:
        if self.local_path:
            wf_dir = self.local_path / ".github" / "workflows"
            return wf_dir.is_dir() and any(wf_dir.glob("*.y*ml"))
        paths = self._ensure_remote_tree()
        return any(re.match(r"^\.github/workflows/[^/]+\.ya?ml$", p) for p in paths)


def audit_manifests(accessor: FileAccessor, repo: str | None) -> dict[str, Any]:
    checks: list[dict[str, Any]] = []
    repo_meta: dict[str, Any] = {}

    def record(name: str, status: str, detail: str) -> None:
        checks.append({"check": name, "status": status, "detail": detail})

    # 1. GitHub Repository Metadata (if --repo provided and gh available)
    if repo and shutil.which("gh"):
        meta = gh_json(["api", f"/repos/{repo}"])
        if isinstance(meta, dict) and meta.get("full_name"):
            created_str = meta.get("created_at", "")
            age_days = None
            if created_str:
                try:
                    created_dt = dt.datetime.fromisoformat(created_str.replace("Z", "+00:00"))
                    age_days = max(0, (dt.datetime.now(dt.timezone.utc) - created_dt).days)
                except ValueError:
                    age_days = None
            topics = meta.get("topics") or []
            releases = gh_json(["api", f"/repos/{repo}/releases?per_page=1"])
            latest_tag = releases[0].get("tag_name") if isinstance(releases, list) and releases else None
            repo_meta = {
                "full_name": meta.get("full_name"),
                "html_url": meta.get("html_url"),
                "homepage": meta.get("homepage") or "",
                "description": meta.get("description") or "",
                "stars": int(meta.get("stargazers_count", 0)),
                "archived": bool(meta.get("archived", False)),
                "age_days": age_days,
                "topics": topics,
                "latest_release": latest_tag,
                "license": (meta.get("license") or {}).get("spdx_id"),
            }
            record(
                "github.topics",
                "pass" if len(topics) >= 10 else "warn",
                f"{len(topics)}/20 GitHub topics configured",
            )
            record(
                "github.release",
                "pass" if latest_tag else "warn",
                f"Latest release: {latest_tag}" if latest_tag else "No tagged GitHub Release found (add v1.0.0 for Glama Maintenance A)",
            )

    def load_json(path: str) -> tuple[dict[str, Any] | None, str | None]:
        raw = accessor.read_text(path)
        if raw is None:
            return None, "missing"
        try:
            parsed = json.loads(raw)
            return parsed, None
        except json.JSONDecodeError as exc:
            return None, f"invalid JSON: {exc}"

    # 2. server.json (Official MCP Registry)
    srv, err = load_json("server.json")
    if srv is None:
        record("server.json", "warn" if err == "missing" else "fail", f"Official MCP Registry manifest {err}")
    else:
        issues: list[str] = []
        sname = str(srv.get("name", ""))
        if not SERVER_NAME_RE.match(sname):
            issues.append(f"invalid name '{sname}'")
        desc = str(srv.get("description", ""))
        if not (1 <= len(desc) <= 100):
            issues.append(f"description length {len(desc)} (must be 1..100)")
        title = str(srv.get("title", ""))
        if title and len(title) > 100:
            issues.append(f"title length {len(title)} (>100)")
        if not srv.get("icons"):
            issues.append("missing icons array")
        record(
            "server.json",
            "pass" if not issues else "fail",
            f"OK ({sname}, desc={len(desc)} chars)" if not issues else "; ".join(issues),
        )

    # 3. Claude Code plugin + marketplace
    clp, clp_err = load_json(".claude-plugin/plugin.json")
    clm, clm_err = load_json(".claude-plugin/marketplace.json")
    if clp is None and clm is None:
        record(".claude-plugin", "warn", "Missing .claude-plugin/{plugin,marketplace}.json")
    else:
        issues = []
        if clp is None:
            issues.append(f"plugin.json {clp_err}")
        elif not str(clp.get("privacyPolicyUrl", "")).startswith("https://"):
            issues.append("plugin.json missing https:// privacyPolicyUrl (recommended for directory profile)")
        if clm is None:
            issues.append(f"marketplace.json {clm_err}")
        elif clp and clm.get("plugins"):
            p0 = clm["plugins"][0]
            if p0.get("name") != clp.get("name"):
                issues.append(f"plugin name mismatch: {p0.get('name')} != {clp.get('name')}")
        record(".claude-plugin", "pass" if not issues else "warn", "Valid Claude Code plugin & marketplace" if not issues else "; ".join(issues))

    # 4. Cursor plugin
    curp, curp_err = load_json(".cursor-plugin/plugin.json")
    curm, curm_err = load_json(".cursor-plugin/marketplace.json")
    if curp is None and curm is None:
        record(".cursor-plugin", "warn", "Missing .cursor-plugin/{plugin,marketplace}.json")
    else:
        issues = []
        if curp is None:
            issues.append(f"plugin.json {curp_err}")
        else:
            author_keys = set((curp.get("author") or {}).keys())
            extra_author = author_keys - {"name", "email"}
            if extra_author:
                issues.append(f"author has disallowed keys: {sorted(extra_author)}")
            logo = curp.get("logo")
            if logo and not accessor.exists(logo):
                issues.append(f"logo not found: {logo}")
        if curm is None:
            issues.append(f"marketplace.json {curm_err}")
        record(".cursor-plugin", "pass" if not issues else "fail", "Valid Cursor plugin manifests" if not issues else "; ".join(issues))

    # 5. Codex plugin
    codex, codex_err = load_json(".codex-plugin/plugin.json")
    if codex is None:
        record(".codex-plugin/plugin.json", "warn" if codex_err == "missing" else "fail", f"Codex plugin manifest {codex_err}")
    else:
        record(".codex-plugin/plugin.json", "pass", f"Valid Codex plugin ({codex.get('name', '?')})")

    # 6. Open Agent Plugins 1.0.0 (plugin.json + mcp.json)
    oap, oap_err = load_json("plugin.json")
    if oap is None:
        record("plugin.json", "warn" if oap_err == "missing" else "fail", f"Open Agent Plugins 1.0.0 manifest {oap_err}")
    else:
        issues = []
        if oap.get("$schema") != "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json":
            issues.append("missing/non-standard $schema")
        extra = set(oap.keys()) - OPEN_AGENT_PLUGIN_ALLOWED_KEYS
        if extra:
            issues.append(f"disallowed keys (additionalProperties:false): {sorted(extra)}")
        record("plugin.json", "pass" if not issues else "fail", "Valid Open Agent Plugins 1.0.0 plugin.json" if not issues else "; ".join(issues))

    amcp, amcp_err = load_json("mcp.json")
    if amcp is None:
        record("mcp.json", "warn" if amcp_err == "missing" else "fail", f"Open Agent Plugins 1.0.0 mcp.json {amcp_err} (required if repo includes MCP server)")
    else:
        issues = []
        if amcp.get("$schema") != "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json":
            issues.append("missing $schema (https://agent-plugins.org/schemas/1.0.0/mcp.schema.json)")
        servers = amcp.get("mcpServers") or {}
        for sname, cfg in servers.items():
            t = (cfg or {}).get("type")
            if t not in VALID_MCP_TRANSPORTS:
                issues.append(f"{sname}.type='{t}' (must be one of {sorted(VALID_MCP_TRANSPORTS)})")
        record("mcp.json", "pass" if not issues else "fail", "Valid Open Agent Plugins 1.0.0 mcp.json" if not issues else "; ".join(issues))

    # 7. glama.json
    glama, glama_err = load_json("glama.json")
    if glama is None:
        record("glama.json", "warn" if glama_err == "missing" else "fail", f"Glama ownership manifest {glama_err}")
    else:
        issues = []
        if glama.get("$schema") != "https://glama.ai/mcp/schemas/server.json":
            issues.append("unexpected $schema")
        if not isinstance(glama.get("maintainers"), list) or not glama["maintainers"]:
            issues.append("maintainers array missing/empty")
        record("glama.json", "pass" if not issues else "fail", f"Valid glama.json (maintainers={glama.get('maintainers')})" if not issues else "; ".join(issues))

    # 8. skills/*/SKILL.md
    skill_paths = accessor.list_skill_mds()
    if not skill_paths:
        record("skills/*/SKILL.md", "warn", "No skills/*/SKILL.md files found")
    else:
        skill_issues = []
        valid_skills = []
        for sp in skill_paths:
            folder = pathlib.PurePosixPath(sp).parent.name
            raw = accessor.read_text(sp) or ""
            fm = parse_simple_yaml_frontmatter(raw)
            if not fm:
                skill_issues.append(f"{sp}: missing YAML frontmatter")
                continue
            name = fm.get("name", "")
            desc = fm.get("description", "")
            if name != folder:
                skill_issues.append(f"{sp}: name '{name}' != folder '{folder}'")
            elif not SKILL_NAME_RE.match(name):
                skill_issues.append(f"{sp}: invalid slug '{name}'")
            if not (1 <= len(desc) <= 1024):
                skill_issues.append(f"{sp}: description length {len(desc)} invalid (1..1024)")
            valid_skills.append(name)
        record(
            "skills/*/SKILL.md",
            "pass" if not skill_issues else "fail",
            f"{len(valid_skills)} valid skill(s): {', '.join(valid_skills)}" if not skill_issues else "; ".join(skill_issues),
        )

    # 9. Trust & CI files
    for doc in ("LICENSE", "SECURITY.md", "CHANGELOG.md"):
        record(doc, "pass" if accessor.exists(doc) else "warn", "Present" if accessor.exists(doc) else f"Missing {doc}")
    record(".github/workflows", "pass" if accessor.has_workflow() else "warn", "CI workflow present" if accessor.has_workflow() else "No GitHub Actions workflow found")

    summary = {
        "pass": sum(1 for c in checks if c["status"] == "pass"),
        "warn": sum(1 for c in checks if c["status"] == "warn"),
        "fail": sum(1 for c in checks if c["status"] == "fail"),
    }
    return {"repo_meta": repo_meta, "summary": summary, "checks": checks}


def batch_fetch_repo_states(repos: list[str]) -> dict[str, dict[str, Any]]:
    """Fetch archived + star count for up to 150+ repos in ~4 GraphQL calls."""
    states: dict[str, dict[str, Any]] = {}
    chunk_size = 35
    for idx in range(0, len(repos), chunk_size):
        chunk = repos[idx : idx + chunk_size]
        fragments = []
        alias_map: dict[str, str] = {}
        for j, full in enumerate(chunk):
            if "/" not in full:
                continue
            owner, name = full.split("/", 1)
            alias = f"r{j}"
            alias_map[alias] = full
            fragments.append(
                f'{alias}: repository(owner: {json.dumps(owner)}, name: {json.dumps(name)}) '
                "{ isArchived stargazerCount hasIssuesEnabled }"
            )
        if not fragments:
            continue
        query = "query { " + " ".join(fragments) + " }"
        payload = json.dumps({"query": query})
        res = gh_json(["api", "graphql", "--input", "-"], stdin_data=payload, allow_partial_graphql=True)
        data = (res or {}).get("data") if isinstance(res, dict) else None
        if not isinstance(data, dict):
            continue
        for alias, full in alias_map.items():
            node = data.get(alias)
            if isinstance(node, dict):
                states[full.lower()] = {
                    "archived": bool(node.get("isArchived", False)),
                    "stars": int(node.get("stargazerCount", 0)),
                    "has_issues": bool(node.get("hasIssuesEnabled", True)),
                    "exists": True,
                }
            else:
                states[full.lower()] = {"archived": False, "stars": 0, "has_issues": False, "exists": False}
    return states


def find_existing_submissions(search_terms: list[str]) -> dict[str, list[dict[str, str]]]:
    """Find open/merged/closed PRs & issues mentioning any search term via GitHub Search API."""
    found: dict[str, list[dict[str, str]]] = {}
    seen_urls: set[str] = set()
    for term in search_terms:
        clean = term.strip()
        if not clean:
            continue
        for page in (1, 2):
            encoded = urllib.parse.quote(f'"{clean}"')
            data = gh_json(["api", f"/search/issues?q={encoded}&per_page=100&page={page}"])
            items = (data or {}).get("items") if isinstance(data, dict) else None
            if not items:
                break
            for it in items:
                repo_url = it.get("repository_url", "")
                html_url = it.get("html_url", "")
                if not repo_url or html_url in seen_urls:
                    continue
                seen_urls.add(html_url)
                m = re.search(r"/repos/([^/]+/[^/]+)$", repo_url)
                if not m:
                    continue
                repo_key = m.group(1).lower()
                found.setdefault(repo_key, []).append(
                    {
                        "url": html_url,
                        "state": it.get("state", "unknown"),
                        "kind": "pr" if "pull_request" in it else "issue",
                        "title": it.get("title", ""),
                    }
                )
            if len(items) < 100:
                break
    return found


def evaluate_ledgers(
    ledgers: list[dict[str, Any]],
    lanes: set[str] | None,
    search_terms: list[str],
    project_stars: int,
    project_age_days: int | None,
    skip_github_check: bool,
) -> dict[str, Any]:
    filtered = [x for x in ledgers if (not lanes or x["lane"] in lanes)]
    live_states: dict[str, dict[str, Any]] = {}
    existing: dict[str, list[dict[str, str]]] = {}

    if not skip_github_check and shutil.which("gh"):
        active_repos = [x["repo"] for x in filtered if not x.get("skip_reason")]
        live_states = batch_fetch_repo_states(active_repos)
        existing = find_existing_submissions(search_terms)

    eligible: list[dict[str, Any]] = []
    already_submitted: list[dict[str, Any]] = []
    skipped: list[dict[str, Any]] = []

    for entry in filtered:
        repo = entry["repo"]
        key = repo.lower()
        star_gate = int(entry.get("star_gate") or 0)
        static_skip = entry.get("skip_reason")

        # Check already submitted first so users see existing coverage clearly
        hits = existing.get(key, [])
        if hits:
            already_submitted.append({**entry, "existing": hits})
            continue

        # Check known star/age gates dynamically if project qualifies
        if key == "hesreallyhim/awesome-claude-code":
            if (project_age_days is not None and project_age_days >= 14) or project_stars >= 100:
                static_skip = None
            else:
                skipped.append({**entry, "reason": f"Requires age >= 14d or >= 100 stars (current: age={project_age_days}d, stars={project_stars})"})
                continue
        elif key == "alexmili/awesome-mcp":
            if (project_age_days is not None and project_age_days >= 30) and project_stars >= 10:
                static_skip = None
            else:
                skipped.append({**entry, "reason": f"Requires age >= 30d and >= 10 stars (current: age={project_age_days}d, stars={project_stars})"})
                continue
        elif star_gate > 0:
            if project_stars >= star_gate:
                static_skip = None
            else:
                skipped.append({**entry, "reason": f"Star gate: requires >= {star_gate} stars (current: {project_stars})"})
                continue

        if static_skip:
            skipped.append({**entry, "reason": static_skip})
            continue

        state = live_states.get(key)
        if state:
            if not state["exists"]:
                skipped.append({**entry, "reason": "Repository not found / inaccessible on GitHub"})
                continue
            if state["archived"]:
                skipped.append({**entry, "reason": "Repository archived on GitHub"})
                continue
            eligible.append({**entry, "target_stars": state["stars"]})
        else:
            eligible.append({**entry, "target_stars": None})

    eligible.sort(key=lambda r: (r["repo"].lower() != "fliclabs/awesome-mcp-and-skills", -(r.get("target_stars") or 0)))
    return {
        "total_considered": len(filtered),
        "eligible_count": len(eligible),
        "already_submitted_count": len(already_submitted),
        "skipped_count": len(skipped),
        "eligible": eligible,
        "already_submitted": already_submitted,
        "skipped": skipped,
    }


def submit_to_mcpmails_directory(args: argparse.Namespace, repo_meta: dict[str, Any]) -> dict[str, Any]:
    if not args.email:
        raise ValueError("--email is required when using --submit-mcpmails-directory")

    repo_url = f"https://github.com/{args.repo}" if args.repo else args.website_url
    name = args.name or (args.repo.split("/", 1)[1] if args.repo and "/" in args.repo else "")
    description = args.description or repo_meta.get("description") or ""
    if not name:
        raise ValueError("--name (or --repo) is required for directory submission")
    if not description or len(description.strip()) < 15:
        raise ValueError("--description is required and must be at least 15 characters")
    if not (repo_url or args.website_url or args.mcp_endpoint):
        raise ValueError("Provide at least one of --repo, --website-url, or --mcp-endpoint")

    tags = [t.strip() for t in (args.tags or "").split(",") if t.strip()]
    if not tags and repo_meta.get("topics"):
        tags = list(repo_meta["topics"])[:8]

    default_tagline = description if len(description) <= 120 else description[:117].rsplit(" ", 1)[0].rstrip(" ,;:-") + "..."
    payload: dict[str, Any] = {
        "name": name,
        "slug": args.slug or None,
        "kind": args.kind,
        "tagline": args.tagline or default_tagline,
        "description": description,
        "category": args.category,
        "repo_url": repo_url if repo_url and "github.com/" in repo_url else None,
        "website_url": args.website_url or repo_meta.get("homepage") or None,
        "mcp_endpoint": args.mcp_endpoint or None,
        "x402_endpoint": args.x402_endpoint or None,
        "install_cmd": args.install_cmd or None,
        "auth_type": args.auth_type,
        "tags": tags,
        "submitter_email": args.email,
        "submitter_name": args.submitter_name or None,
        "marketing_opt_in": not args.no_marketing_opt_in,
        "source": "skill_cli",
    }
    payload = {k: v for k, v in payload.items() if v is not None and v != ""}

    if args.dry_run:
        return {"ok": True, "dry_run": True, "endpoint": args.directory_api_url, "payload": payload}

    req = urllib.request.Request(
        args.directory_api_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "mcp-ledger-blitz/1.0.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            return json.loads(body)
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(err_body)
            if isinstance(parsed, dict):
                return {"ok": False, "status": exc.code, **parsed}
        except json.JSONDecodeError:
            pass
        return {"ok": False, "status": exc.code, "error": err_body}
    except urllib.error.URLError as exc:
        return {"ok": False, "error": str(exc)}


def print_human_report(manifest_res: dict[str, Any], ledger_res: dict[str, Any] | None, submit_res: dict[str, Any] | None) -> None:
    meta = manifest_res.get("repo_meta") or {}
    if meta:
        print(f"=== Target Repository: {meta.get('full_name')} ===")
        print(
            f"Stars: {meta.get('stars')} | Age: {meta.get('age_days')}d | "
            f"Release: {meta.get('latest_release') or 'none'} | Topics: {len(meta.get('topics') or [])}/20"
        )
    s = manifest_res["summary"]
    print(f"\n=== Phase 0: Auto-Discovery Readiness Audit (pass={s['pass']}, warn={s['warn']}, fail={s['fail']}) ===")
    icon_map = {"pass": "PASS", "warn": "WARN", "fail": "FAIL"}
    for chk in manifest_res["checks"]:
        print(f"  [{icon_map[chk['status']]}] {chk['check']}: {chk['detail']}")

    if ledger_res is not None:
        print(
            f"\n=== Phase 2: GitHub Ledger Eligibility "
            f"(eligible={ledger_res['eligible_count']}, already_submitted={ledger_res['already_submitted_count']}, "
            f"skipped={ledger_res['skipped_count']} / {ledger_res['total_considered']} audited) ==="
        )
        if ledger_res["eligible"]:
            print("\nTop Eligible Unsubmitted Ledgers:")
            for item in ledger_res["eligible"][:40]:
                stars = f"{item['target_stars']:,}★" if item.get("target_stars") is not None else "n/a"
                print(f"  - [{item['lane']}] {item['repo']} ({stars}, via={item['submit_via']}) -> {item['target_file']}")
            if len(ledger_res["eligible"]) > 40:
                print(f"  ... and {len(ledger_res['eligible']) - 40} more (pass --json for full list)")
        if ledger_res["already_submitted"]:
            print(f"\nAlready Submitted ({ledger_res['already_submitted_count']} repos — skipped to prevent duplicates):")
            for item in ledger_res["already_submitted"][:15]:
                urls = ", ".join(f"{h['url']} [{h['state']}]" for h in item["existing"][:2])
                print(f"  - {item['repo']}: {urls}")
            if len(ledger_res["already_submitted"]) > 15:
                print(f"  ... and {len(ledger_res['already_submitted']) - 15} more")

    if submit_res is not None:
        print("\n=== Phase 1: MCPMails Open Directory Submission ===")
        print(json.dumps(submit_res, indent=2))


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Audit MCP/Skill auto-discovery manifests, find eligible GitHub ledgers, and submit to MCPMails Open Directory."
    )
    parser.add_argument("--repo", help="GitHub repository in OWNER/REPO format (e.g. FlicLabs/mcpmails-mcp)")
    parser.add_argument("--local-path", help="Local filesystem checkout path to audit manifests directly")
    parser.add_argument("--search-term", help="Search slug/domain used to detect existing PRs/issues (defaults to repo name)")
    parser.add_argument("--lanes", help="Comma-separated lane filter (mcp_servers,remote_mcp,agent_skills,openclaw,ai_agents,x402_commerce,verticals)")
    parser.add_argument("--ledgers-file", default=str(DEFAULT_LEDGERS_FILE), help="Path to github-ledgers.json")
    parser.add_argument("--skip-github-check", action="store_true", help="Skip live GitHub ledger queries (offline manifest audit only)")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON output")

    # MCPMails Open Directory submission options
    parser.add_argument("--submit-mcpmails-directory", action="store_true", help="Submit project to POST https://mcpmails.com/api/directory/submit")
    parser.add_argument("--directory-api-url", default=DEFAULT_DIRECTORY_API, help="Override directory submission API URL")
    parser.add_argument("--email", help="Submitter email (required for --submit-mcpmails-directory)")
    parser.add_argument("--submitter-name", help="Submitter name")
    parser.add_argument("--name", help="Project display name")
    parser.add_argument("--slug", help="Optional custom URL slug for /directory/<slug>")
    parser.add_argument("--kind", default="mcp_server", choices=["mcp_server", "agent_skill", "plugin", "x402_api"], help="Listing kind")
    parser.add_argument("--tagline", help="Short one-line tagline")
    parser.add_argument("--description", help="Concise factual project description")
    parser.add_argument("--category", default="developer-tools", help="Directory category slug")
    parser.add_argument("--website-url", help="Project website URL (https://...)")
    parser.add_argument("--mcp-endpoint", help="Hosted Streamable HTTP MCP endpoint URL")
    parser.add_argument("--x402-endpoint", help="Live HTTP x402 endpoint URL")
    parser.add_argument("--install-cmd", help="One-line CLI install command (e.g. npx skills add OWNER/REPO)")
    parser.add_argument("--auth-type", default="none", choices=["none", "api_key", "oauth", "x402"], help="Authentication method")
    parser.add_argument("--tags", help="Comma-separated tags")
    parser.add_argument("--no-marketing-opt-in", action="store_true", help="Set marketing_opt_in=0")
    parser.add_argument("--dry-run", action="store_true", help="Print directory submission payload without sending POST")

    args = parser.parse_args()

    if not args.repo and not args.local_path and not args.submit_mcpmails_directory:
        parser.error("Provide at least one of --repo, --local-path, or --submit-mcpmails-directory")

    local_path = pathlib.Path(args.local_path).resolve() if args.local_path else None
    if local_path and not local_path.is_dir():
        print(f"Error: --local-path does not exist: {local_path}", file=sys.stderr)
        return 2

    accessor = FileAccessor(local_path=local_path, repo=args.repo)
    manifest_res = audit_manifests(accessor, args.repo)

    ledger_res = None
    ledgers_path = pathlib.Path(args.ledgers_file)
    if ledgers_path.is_file() and (args.repo or args.search_term):
        ledgers = json.loads(ledgers_path.read_text(encoding="utf-8"))
        lanes = {x.strip() for x in args.lanes.split(",") if x.strip()} if args.lanes else None
        terms: list[str] = []
        if args.search_term:
            terms.append(args.search_term)
        elif args.repo and "/" in args.repo:
            repo_short = args.repo.split("/", 1)[1]
            terms.append(repo_short)
            if repo_short.endswith("-mcp"):
                terms.append(repo_short[:-4])
        meta = manifest_res.get("repo_meta") or {}
        ledger_res = evaluate_ledgers(
            ledgers=ledgers,
            lanes=lanes,
            search_terms=list(dict.fromkeys(terms)),
            project_stars=int(meta.get("stars") or 0),
            project_age_days=meta.get("age_days"),
            skip_github_check=args.skip_github_check,
        )

    submit_res = None
    if args.submit_mcpmails_directory:
        try:
            submit_res = submit_to_mcpmails_directory(args, manifest_res.get("repo_meta") or {})
        except ValueError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 2

    if args.json:
        print(
            json.dumps(
                {
                    "manifest_audit": manifest_res,
                    "ledger_eligibility": ledger_res,
                    "directory_submission": submit_res,
                },
                indent=2,
            )
        )
    else:
        print_human_report(manifest_res, ledger_res, submit_res)

    if submit_res is not None and not submit_res.get("ok"):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
