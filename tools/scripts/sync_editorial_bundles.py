#!/usr/bin/env python3
from __future__ import annotations

import argparse
import errno
import json
import os
import re
import shutil
import stat
import tempfile
import time
import uuid
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Callable, NamedTuple, cast

import yaml

from _project_paths import find_repo_root
from plugin_compatibility import build_report as build_plugin_compatibility_report
from plugin_compatibility import compatibility_by_skill_id, sync_plugin_compatibility
from plugin_compatibility import parse_frontmatter
from update_readme import configure_utf8_output, load_metadata


SAFE_SKILL_ID_RE = re.compile(
    r"^(?!.*(?:^|/)\.{1,2}(?:/|$))[A-Za-z0-9._-]+(?:/[A-Za-z0-9._-]+)*$"
)
SAFE_BUNDLE_ID_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$")
AGENT_PLUGIN_NAME_RE = re.compile(
    r"^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$"
)
AGENT_PLUGIN_SCHEMA_URL = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"
AGENT_PLUGIN_ALLOWED_FIELDS = {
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
AGENT_SKILL_ALLOWED_FIELDS = {
    "name",
    "description",
    "license",
    "compatibility",
    "metadata",
    "allowed-tools",
}
FRONTMATTER_BLOCK_RE = re.compile(
    r"\A---[ \t]*\r?\n.*?\r?\n---[ \t]*(?:\r?\n|\Z)",
    re.DOTALL,
)
REPO_URL = "https://github.com/sickn33/agentic-awesome-skills"
CATALOG_URL = "https://aaskills.tech/"
PRIVACY_POLICY_URL = f"{REPO_URL}/blob/main/PRIVACY.md"
TERMS_OF_SERVICE_URL = f"{REPO_URL}/blob/main/TERMS.md"
FLAGSHIP_BUNDLE_ID = "aas-agent-mcp-builder"
FLAGSHIP_ASSET_SOURCES = {
    "assets/logo.png": Path("apps") / "web-app" / "public" / "web-app-manifest-512x512.png",
    "assets/composer-icon.png": Path("apps") / "web-app" / "public" / "favicon-96x96.png",
}
AUTHOR = {
    "name": "sickn33 and contributors",
    "url": REPO_URL,
}
ROOT_CLAUDE_PLUGIN_NAME = "agentic-awesome-skills"
ROOT_CODEX_PLUGIN_NAME = "agentic-awesome-skills"
ROOT_CLAUDE_PLUGIN_DIRNAME = "agentic-awesome-skills-claude"
EDITORIAL_BUNDLES_PATH = Path("data") / "editorial-bundles.json"
EDITORIAL_TEMPLATE_PATH = Path("tools") / "templates" / "editorial-bundles.md.tmpl"
CLAUDE_MARKETPLACE_PATH = Path(".claude-plugin") / "marketplace.json"
CLAUDE_PLUGIN_PATH = Path(".claude-plugin") / "plugin.json"
CODEX_MARKETPLACE_PATH = Path(".agents") / "plugins" / "marketplace.json"
CODEX_ROOT_PLUGIN_PATH = Path("plugins") / ROOT_CODEX_PLUGIN_NAME / ".codex-plugin" / "plugin.json"
CLAUDE_ROOT_PLUGIN_PATH = Path("plugins") / ROOT_CLAUDE_PLUGIN_DIRNAME / ".claude-plugin" / "plugin.json"
ACRONYM_TOKENS = {
    "ab": "A/B",
    "adb": "ADB",
    "adr": "ADR",
    "ads": "ADS",
    "ai": "AI",
    "api": "API",
    "apis": "APIs",
    "app": "App",
    "apps": "Apps",
    "aso": "ASO",
    "aws": "AWS",
    "bat": "BAT",
    "ci": "CI",
    "cli": "CLI",
    "cms": "CMS",
    "crm": "CRM",
    "cro": "CRO",
    "css": "CSS",
    "csv": "CSV",
    "dag": "DAG",
    "dbt": "dbt",
    "ddd": "DDD",
    "devops": "DevOps",
    "docx": "DOCX",
    "dx": "DX",
    "e2e": "E2E",
    "expo": "Expo",
    "fastapi": "FastAPI",
    "github": "GitHub",
    "gitlab": "GitLab",
    "grafana": "Grafana",
    "html": "HTML",
    "ios": "iOS",
    "jwt": "JWT",
    "k8s": "K8s",
    "kpi": "KPI",
    "langfuse": "Langfuse",
    "langgraph": "LangGraph",
    "linux": "Linux",
    "llm": "LLM",
    "llms": "LLMs",
    "mcp": "MCP",
    "nextjs": "Next.js",
    "nodejs": "Node.js",
    "oauth2": "OAuth2",
    "odoo": "Odoo",
    "openai": "OpenAI",
    "owasp": "OWASP",
    "pdf": "PDF",
    "php": "PHP",
    "postgres": "Postgres",
    "pr": "PR",
    "prd": "PRD",
    "pwa": "PWA",
    "python": "Python",
    "rag": "RAG",
    "rails": "Rails",
    "react": "React",
    "rest": "REST",
    "rpc": "RPC",
    "saas": "SaaS",
    "seo": "SEO",
    "shopify": "Shopify",
    "slack": "Slack",
    "slo": "SLO",
    "sre": "SRE",
    "sql": "SQL",
    "sso": "SSO",
    "stripe": "Stripe",
    "svg": "SVG",
    "swiftui": "SwiftUI",
    "tailwind": "Tailwind",
    "tdd": "TDD",
    "ts": "TS",
    "tsx": "TSX",
    "ui": "UI",
    "ux": "UX",
    "uv": "uv",
    "webgl": "WebGL",
    "xcode": "Xcode",
    "xml": "XML",
    "yaml": "YAML",
    "zod": "Zod",
}


def _read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def _json_bytes(payload: dict[str, Any]) -> bytes:
    return (json.dumps(payload, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def _safe_output_path(root: Path, path: Path) -> None:
    current = root
    for part in path.relative_to(root).parts:
        current /= part
        if current.is_symlink():
            raise ValueError(f"Output path must not contain a symlink: {current}")


def _write_output(root: Path, path: Path, content: bytes) -> None:
    _safe_output_path(root, path)
    if path.exists():
        if not path.is_file():
            raise ValueError(f"Unsupported output file type: {path}")
        if path.read_bytes() == content:
            return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)


def _clean_group_label(group: str) -> str:
    return re.sub(r"^[^A-Za-z0-9]+", "", group).strip()


def _bundle_plugin_name(bundle_id: str) -> str:
    return f"agentic-bundle-{bundle_id}"


def _bundle_codex_plugin_name(bundle_id: str) -> str:
    return f"aasb-{bundle_id}"


def _bundle_skill_destination_id(skill_id: str) -> str:
    return skill_id.rsplit("/", 1)[-1]


def _bundle_has_flat_skill_layout(bundle: dict[str, Any]) -> bool:
    destination_ids = [
        _bundle_skill_destination_id(skill["id"])
        for skill in bundle["skills"]
    ]
    return len(destination_ids) == len(set(destination_ids))


def _agent_skill_metadata_value(value: Any) -> str:
    if isinstance(value, str):
        return value
    if isinstance(value, bool):
        return "true" if value else "false"
    if value is None:
        return "null"
    if isinstance(value, (int, float)):
        return str(value)
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def _portable_skill_markdown(content: str) -> str:
    frontmatter_match = FRONTMATTER_BLOCK_RE.match(content)
    if not frontmatter_match:
        raise ValueError("Portable skill export requires a YAML frontmatter block.")

    original = parse_frontmatter(content)
    if not original:
        raise ValueError("Portable skill export could not parse YAML frontmatter.")

    portable: dict[str, Any] = {}
    for required_field in ("name", "description"):
        value = original.get(required_field)
        if not isinstance(value, str) or not value.strip():
            raise ValueError(
                f"Portable skill export requires a non-empty '{required_field}' string."
            )
        portable[required_field] = value

    for optional_string_field in ("license", "compatibility"):
        value = original.get(optional_string_field)
        if value is not None:
            if not isinstance(value, str) or not value.strip():
                raise ValueError(
                    f"Portable skill export field '{optional_string_field}' must be a string."
                )
            portable[optional_string_field] = value

    metadata: dict[str, str] = {}
    original_metadata = original.get("metadata")
    if original_metadata is not None:
        if not isinstance(original_metadata, dict):
            raise ValueError("Portable skill export metadata must be an object.")
        metadata.update(
            {
                str(key): _agent_skill_metadata_value(value)
                for key, value in original_metadata.items()
            }
        )

    for key, value in original.items():
        if key in AGENT_SKILL_ALLOWED_FIELDS:
            continue
        metadata_key = f"aas-{key.replace('_', '-')}"
        if metadata_key in metadata:
            raise ValueError(
                f"Portable skill export metadata collision for '{metadata_key}'."
            )
        metadata[metadata_key] = _agent_skill_metadata_value(value)

    if metadata:
        portable["metadata"] = metadata

    allowed_tools = original.get("allowed-tools")
    if allowed_tools is not None:
        if isinstance(allowed_tools, list):
            allowed_tools = " ".join(str(tool).strip() for tool in allowed_tools if str(tool).strip())
        if not isinstance(allowed_tools, str) or not allowed_tools.strip():
            raise ValueError("Portable skill export allowed-tools must be a non-empty string.")
        portable["allowed-tools"] = allowed_tools

    dumped_frontmatter = yaml.safe_dump(
        portable,
        allow_unicode=True,
        default_flow_style=False,
        sort_keys=False,
        width=4096,
    )
    body = content[frontmatter_match.end():].lstrip("\r\n")
    return f"---\n{dumped_frontmatter}---\n\n{body}"


def _validate_agent_plugin_manifest(manifest: dict[str, Any]) -> None:
    unknown_fields = set(manifest) - AGENT_PLUGIN_ALLOWED_FIELDS
    if unknown_fields:
        raise ValueError(
            f"Agent Plugins manifest contains unsupported field: {sorted(unknown_fields)[0]}"
        )

    if manifest.get("$schema") != AGENT_PLUGIN_SCHEMA_URL:
        raise ValueError("Agent Plugins manifest must use the canonical 1.0.0 schema URL.")

    name = manifest.get("name")
    if not isinstance(name, str) or not AGENT_PLUGIN_NAME_RE.fullmatch(name) or len(name) > 64:
        raise ValueError(f"Invalid Agent Plugins manifest name: {name!r}")

    string_fields = ("version", "description", "homepage", "repository", "license")
    for field in string_fields:
        if field in manifest and not isinstance(manifest[field], str):
            raise ValueError(f"Agent Plugins manifest field '{field}' must be a string.")

    author = manifest.get("author")
    if author is not None:
        if not isinstance(author, dict):
            raise ValueError("Agent Plugins manifest author must be an object.")
        unknown_author_fields = set(author) - {"name", "email", "url"}
        if unknown_author_fields:
            raise ValueError(
                "Agent Plugins manifest author contains unsupported field: "
                f"{sorted(unknown_author_fields)[0]}"
            )
        if any(not isinstance(value, str) for value in author.values()):
            raise ValueError("Agent Plugins manifest author fields must be strings.")

    keywords = manifest.get("keywords")
    if keywords is not None and (
        not isinstance(keywords, list) or any(not isinstance(keyword, str) for keyword in keywords)
    ):
        raise ValueError("Agent Plugins manifest keywords must be an array of strings.")

    extensions = manifest.get("extensions")
    if extensions is not None and (
        not isinstance(extensions, dict)
        or any(not isinstance(value, dict) for value in extensions.values())
    ):
        raise ValueError("Agent Plugins manifest extensions must map namespaces to objects.")


def _bundle_agent_plugin_manifest(
    metadata: dict[str, Any],
    bundle: dict[str, Any],
) -> dict[str, Any]:
    manifest = {
        "$schema": AGENT_PLUGIN_SCHEMA_URL,
        "name": _bundle_plugin_name(bundle["id"]),
        "version": metadata["version"],
        "description": (
            f'Portable skills-only "{bundle["name"]}" plugin from Agentic Awesome Skills.'
        ),
        "author": AUTHOR,
        "homepage": REPO_URL,
        "repository": REPO_URL,
        "license": "MIT",
        "keywords": [
            "agent-plugins",
            "agent-skills",
            "bundle",
            bundle["id"],
            "agentic-awesome-skills",
        ],
    }
    _validate_agent_plugin_manifest(manifest)
    return manifest


def _humanize_skill_label(skill_id: str) -> str:
    tokens = re.split(r"[-_]+", skill_id.split("/")[-1])
    words = [ACRONYM_TOKENS.get(token.lower(), token.capitalize()) for token in tokens if token]
    return " ".join(words)


def _string_list(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    return [str(item).strip() for item in value if str(item).strip()]


def _bundle_codex_short_description(bundle: dict[str, Any], category: str, skill_count: int) -> str:
    positioning = str(bundle.get("positioning", "")).strip()
    if positioning:
        return positioning
    return f"{category} · {skill_count} curated skills"


def _format_codex_audience(prefix: str, values: list[str]) -> str:
    if not values:
        return ""
    return f"{prefix}: {', '.join(values)}."


def _bundle_codex_long_description(bundle: dict[str, Any]) -> str:
    audience = str(bundle.get("audience") or bundle["description"]).strip()
    positioning = str(bundle.get("positioning", "")).strip()
    why = str(bundle.get("why", "")).strip()
    recommended_for = _string_list(bundle.get("recommendedFor"))
    not_for = _string_list(bundle.get("notFor"))
    highlights = [
        _humanize_skill_label(skill["id"])
        for skill in bundle["skills"][:2]
        if skill.get("id")
    ]
    remaining = len(bundle["skills"]) - len(highlights)

    if not highlights:
        coverage = f'Includes {len(bundle["skills"])} curated skills from Agentic Awesome Skills.'
    elif remaining > 0:
        coverage = f"Covers {', '.join(highlights)}, and {remaining} more skills."
    elif len(highlights) == 1:
        coverage = f"Covers {highlights[0]}."
    else:
        coverage = f"Covers {' and '.join(highlights)}."

    parts = [positioning or audience]
    if why and why not in parts:
        parts.append(why)
    parts.extend(
        part
        for part in (
            _format_codex_audience("Recommended for", recommended_for),
            _format_codex_audience("Not for", not_for),
            coverage,
        )
        if part
    )
    return " ".join(parts)


def _format_count_label(count: int) -> str:
    return f"{count:,}"


def _validate_bundle_skill_id(skill_id: str) -> None:
    if not SAFE_SKILL_ID_RE.fullmatch(skill_id):
        raise ValueError(f"Invalid skill id in editorial bundles manifest: {skill_id!r}")


def _validate_bundle_id(bundle_id: str) -> None:
    if not SAFE_BUNDLE_ID_RE.fullmatch(bundle_id):
        raise ValueError(f"Invalid editorial bundle id: {bundle_id!r}")


def _validate_editorial_bundles(root: Path, payload: dict[str, Any]) -> list[dict[str, Any]]:
    bundles = payload.get("bundles")
    if not isinstance(bundles, list) or not bundles:
        raise ValueError("data/editorial-bundles.json must contain a non-empty 'bundles' array.")

    seen_bundle_ids: set[str] = set()
    seen_bundle_names: set[str] = set()
    skills_root = root / "skills"

    for bundle in bundles:
        if not isinstance(bundle, dict):
            raise ValueError("Each editorial bundle must be an object.")

        bundle_id = str(bundle.get("id", "")).strip()
        bundle_name = str(bundle.get("name", "")).strip()
        if not bundle_id or not bundle_name:
            raise ValueError("Each editorial bundle requires non-empty 'id' and 'name'.")
        _validate_bundle_id(bundle_id)
        if bundle_id in seen_bundle_ids:
            raise ValueError(f"Duplicate editorial bundle id: {bundle_id}")
        if bundle_name in seen_bundle_names:
            raise ValueError(f"Duplicate editorial bundle name: {bundle_name}")

        seen_bundle_ids.add(bundle_id)
        seen_bundle_names.add(bundle_name)

        plugin_name = _bundle_plugin_name(bundle_id)
        if len(plugin_name) > 64:
            raise ValueError(f"Bundle plugin name exceeds 64 characters: {plugin_name}")

        for key in ("group", "emoji", "tagline", "audience", "description"):
            if not str(bundle.get(key, "")).strip():
                raise ValueError(f"Editorial bundle '{bundle_id}' is missing required field '{key}'.")

        for key in ("recommendedFor", "notFor", "defaultPrompts"):
            if key in bundle and not _string_list(bundle[key]):
                raise ValueError(f"Editorial bundle '{bundle_id}' field '{key}' must be a non-empty string array.")

        skills = bundle.get("skills")
        if not isinstance(skills, list) or not skills:
            raise ValueError(f"Editorial bundle '{bundle_id}' must include a non-empty 'skills' array.")

        seen_skill_ids: set[str] = set()
        for skill in skills:
            if not isinstance(skill, dict):
                raise ValueError(f"Editorial bundle '{bundle_id}' contains a non-object skill entry.")
            skill_id = str(skill.get("id", "")).strip()
            summary = str(skill.get("summary", "")).strip()
            _validate_bundle_skill_id(skill_id)
            if skill_id in seen_skill_ids:
                raise ValueError(f"Editorial bundle '{bundle_id}' contains duplicate skill '{skill_id}'.")
            if not summary:
                raise ValueError(f"Editorial bundle '{bundle_id}' skill '{skill_id}' is missing summary.")
            skill_path = (skills_root / skill_id).resolve(strict=False)
            if not skill_path.exists():
                raise ValueError(f"Editorial bundle '{bundle_id}' references missing skill '{skill_id}'.")
            seen_skill_ids.add(skill_id)

    _validate_bundle_migrations(payload, bundles)
    return bundles


def _validate_bundle_migrations(payload: dict[str, Any], bundles: list[dict[str, Any]]) -> None:
    by_id = {bundle["id"]: bundle for bundle in bundles}
    aliases: dict[str, str] = {}
    for bundle in bundles:
        values = bundle.get("aliases", [])
        if not isinstance(values, list) or any(not isinstance(v, str) or not v.strip() for v in values):
            raise ValueError("Bundle aliases must be non-empty strings.")
        for alias in values:
            key = re.sub(r"[^a-z0-9]+", "-", alias.lower()).strip("-")
            if key in by_id and key != bundle["id"]:
                raise ValueError(f"Alias shadows active bundle: {alias}")
            if key in aliases and aliases[key] != bundle["id"]:
                raise ValueError(f"Ambiguous bundle alias: {alias}")
            aliases[key] = bundle["id"]
    migrations = payload.get("migrations", [])
    if not isinstance(migrations, list):
        raise ValueError("Bundle migrations must be an array.")
    retired = set()
    for migration in migrations:
        if not isinstance(migration, dict):
            raise ValueError("Bundle migration must be an object.")
        old, target = migration.get("from"), migration.get("to")
        if not isinstance(old, str) or not SAFE_BUNDLE_ID_RE.fullmatch(old):
            raise ValueError("Invalid retired bundle ID.")
        if old in by_id or old in retired:
            raise ValueError(f"Retired bundle is active or duplicated: {old}")
        retired.add(old)
        if not isinstance(target, str) or target not in by_id:
            raise ValueError(f"Missing migration target: {target}")
        if old not in by_id[target].get("aliases", []):
            raise ValueError(f"Missing migration alias: {old}")
        preserved = migration.get("preservedSkills")
        if not isinstance(preserved, list) or not preserved or any(not isinstance(v, str) for v in preserved):
            raise ValueError(f"Missing preserved skill inventory: {old}")
        target_ids = {skill["id"] for skill in by_id[target]["skills"]}
        if len(preserved) != len(set(preserved)) or not set(preserved) <= target_ids:
            raise ValueError(f"Migration loses or duplicates skills: {old}")


def _bundle_target_status(bundle: dict[str, Any], compatibility: dict[str, dict[str, Any]]) -> dict[str, Any]:
    bundle_skills = [compatibility[skill["id"]] for skill in bundle["skills"] if skill["id"] in compatibility]
    complete_compatibility = len(bundle_skills) == len(bundle["skills"])
    flat_skill_layout = _bundle_has_flat_skill_layout(bundle)
    codex_supported = complete_compatibility and all(
        skill["targets"]["codex"] == "supported" for skill in bundle_skills
    )
    claude_supported = complete_compatibility and all(
        skill["targets"]["claude"] == "supported" for skill in bundle_skills
    )
    return {
        "codex": codex_supported,
        "claude": claude_supported,
        "agent_plugins": codex_supported and claude_supported and flat_skill_layout,
        "manual_setup": any(skill["setup"]["type"] == "manual" for skill in bundle_skills),
    }


def _render_bundle_plugin_status(bundle_status: dict[str, Any]) -> str:
    codex_status = "Codex plugin-safe" if bundle_status["codex"] else "Codex pending hardening"
    claude_status = "Claude plugin-safe" if bundle_status["claude"] else "Claude pending hardening"
    parts = [codex_status, claude_status]
    if bundle_status["agent_plugins"]:
        parts.append("Agent Plugins 1.0 portable")
    elif bundle_status["codex"] and bundle_status["claude"]:
        parts.append("Agent Plugins pending flat skill layout")
    if bundle_status["manual_setup"]:
        parts.append("Requires manual setup")
    return " · ".join(parts)


def _render_bundle_sections(
    bundles: list[dict[str, Any]],
    compatibility: dict[str, dict[str, Any]],
) -> str:
    lines: list[str] = []
    current_group: str | None = None

    for bundle in bundles:
        group = bundle["group"]
        if group != current_group:
            if lines:
                lines.extend(["", "---", ""])
            lines.append(f"## {group}")
            lines.append("")
            current_group = group

        bundle_status = _bundle_target_status(bundle, compatibility)
        lines.append(f'### {bundle["emoji"]} {bundle["tagline"]}')
        lines.append("")
        lines.append(f'_{bundle["audience"]}_')
        lines.append("")
        lines.append(f'**Plugin status:** {_render_bundle_plugin_status(bundle_status)}')
        lines.append("")
        for skill in bundle["skills"]:
            skill_status = compatibility.get(skill["id"], {})
            plugin_info = skill_status.get("setup", {}) if isinstance(skill_status, dict) else {}
            suffix = " _(manual setup)_" if plugin_info.get("type") == "manual" else ""
            lines.append(
                f'- [`{skill["id"]}`](../../skills/{skill["id"]}/): {skill["summary"]}{suffix}'
            )
        lines.append("")

    return "\n".join(lines).strip() + "\n"


def render_bundles_doc(
    root: Path,
    metadata: dict[str, Any],
    bundles: list[dict[str, Any]],
    compatibility: dict[str, dict[str, Any]],
) -> str:
    template = (root / EDITORIAL_TEMPLATE_PATH).read_text(encoding="utf-8")
    return (
        template.replace("{{bundle_sections}}", _render_bundle_sections(bundles, compatibility).rstrip())
        .replace("{{total_skills_label}}", metadata["total_skills_label"])
        .replace("{{bundle_count}}", str(len(bundles)))
    )


def _root_claude_plugin_manifest(metadata: dict[str, Any], supported_skill_count: int) -> dict[str, Any]:
    supported_label = _format_count_label(supported_skill_count)
    return {
        "name": ROOT_CLAUDE_PLUGIN_NAME,
        "version": metadata["version"],
        "description": (
            f"Plugin-safe Claude Code distribution of Agentic Awesome Skills with "
            f"{supported_label} supported skills."
        ),
        "author": AUTHOR,
        "homepage": REPO_URL,
        "repository": REPO_URL,
        "license": "MIT",
        "keywords": [
            "claude-code",
            "skills",
            "agentic-skills",
            "plugin-safe",
            "productivity",
        ],
    }


def _root_codex_plugin_manifest(metadata: dict[str, Any], supported_skill_count: int) -> dict[str, Any]:
    supported_label = _format_count_label(supported_skill_count)
    return {
        "name": ROOT_CODEX_PLUGIN_NAME,
        "version": metadata["version"],
        "description": "Plugin-safe Codex plugin for the Agentic Awesome Skills library.",
        "author": AUTHOR,
        "homepage": REPO_URL,
        "repository": REPO_URL,
        "license": "MIT",
        "keywords": [
            "codex",
            "skills",
            "agentic-skills",
            "developer-tools",
            "plugin-safe",
        ],
        "skills": "./skills/",
        "interface": {
            "displayName": "Agentic Awesome Skills",
            "shortDescription": (
                f"{supported_label} plugin-safe skills for coding, security, product, and ops workflows."
            ),
            "longDescription": (
                "Install a plugin-safe Codex distribution of Agentic Awesome Skills. "
                "Skills that still need hardening or target-specific setup remain available in the repo "
                "but are excluded from this plugin."
            ),
            "developerName": AUTHOR["name"],
            "category": "Productivity",
            "capabilities": ["Interactive", "Write"],
            "websiteURL": CATALOG_URL,
            "privacyPolicyURL": PRIVACY_POLICY_URL,
            "termsOfServiceURL": TERMS_OF_SERVICE_URL,
            "defaultPrompt": [
                "Use @brainstorming to plan a new feature.",
                "Use @test-driven-development to fix a bug safely.",
                "Use @lint-and-validate to verify this branch.",
            ],
            "brandColor": "#111827",
        },
    }


def _bundle_claude_plugin_manifest(metadata: dict[str, Any], bundle: dict[str, Any]) -> dict[str, Any]:
    return {
        "name": _bundle_plugin_name(bundle["id"]),
        "version": metadata["version"],
        "description": (
            f'Editorial "{bundle["name"]}" bundle for Claude Code from Agentic Awesome Skills.'
        ),
        "author": AUTHOR,
        "homepage": REPO_URL,
        "repository": REPO_URL,
        "license": "MIT",
        "keywords": [
            "claude-code",
            "skills",
            "bundle",
            bundle["id"],
            "agentic-awesome-skills",
        ],
    }


def _bundle_codex_plugin_manifest(metadata: dict[str, Any], bundle: dict[str, Any]) -> dict[str, Any]:
    category = _clean_group_label(bundle["group"])
    plugin_name = _bundle_codex_plugin_name(bundle["id"])
    skill_count = len(bundle["skills"])
    is_productized = bool(str(bundle.get("positioning", "")).strip() or _string_list(bundle.get("defaultPrompts")))
    description = (
        f'Install the "{bundle["name"]}" workflow plugin from Agentic Awesome Skills.'
        if is_productized
        else f'Install the "{bundle["name"]}" editorial skill bundle from Agentic Awesome Skills.'
    )
    interface = {
        "displayName": bundle["name"],
        "shortDescription": _bundle_codex_short_description(bundle, category, skill_count),
        "longDescription": _bundle_codex_long_description(bundle),
        "developerName": AUTHOR["name"],
        "category": category,
        "capabilities": ["Interactive", "Write"],
        "websiteURL": CATALOG_URL,
        "privacyPolicyURL": PRIVACY_POLICY_URL,
        "termsOfServiceURL": TERMS_OF_SERVICE_URL,
        "brandColor": "#111827",
    }
    if bundle["id"] == FLAGSHIP_BUNDLE_ID:
        interface.update(
            {
                "composerIcon": "./assets/composer-icon.png",
                "logo": "./assets/logo.png",
            }
        )
    default_prompts = _string_list(bundle.get("defaultPrompts")) or [
        f'Use the "{bundle["name"]}" skills to help me complete this task.',
        f'Review this project with the "{bundle["name"]}" workflow.',
    ]
    interface["defaultPrompt"] = default_prompts

    return {
        "name": plugin_name,
        "version": metadata["version"],
        "description": description,
        "author": AUTHOR,
        "homepage": REPO_URL,
        "repository": REPO_URL,
        "license": "MIT",
        "keywords": [
            "codex",
            "skills",
            "bundle",
            bundle["id"],
            "productivity",
        ],
        "skills": "./skills/",
        "interface": interface,
    }


def _bundle_claude_marketplace_entry(metadata: dict[str, Any], bundle: dict[str, Any]) -> dict[str, Any]:
    plugin_name = _bundle_plugin_name(bundle["id"])
    return {
        "name": plugin_name,
        "version": metadata["version"],
        "description": (
            f'Install the "{bundle["name"]}" editorial skill bundle for Claude Code.'
        ),
        "author": AUTHOR,
        "homepage": REPO_URL,
        "repository": REPO_URL,
        "license": "MIT",
        "keywords": [
            "claude-code",
            "skills",
            "bundle",
            bundle["id"],
            "marketplace",
        ],
        "source": f"./plugins/{plugin_name}",
    }


def _render_claude_marketplace(
    metadata: dict[str, Any],
    bundles: list[dict[str, Any]],
    bundle_support: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    plugins = [
        {
            "name": ROOT_CLAUDE_PLUGIN_NAME,
            "version": metadata["version"],
            "description": (
                "Expose the plugin-safe Claude Code subset of Agentic Awesome Skills "
                "through a single marketplace entry."
            ),
            "author": AUTHOR,
            "homepage": REPO_URL,
            "repository": REPO_URL,
            "license": "MIT",
            "keywords": [
                "claude-code",
                "skills",
                "agentic-skills",
                "plugin",
                "marketplace",
            ],
            "source": f"./plugins/{ROOT_CLAUDE_PLUGIN_DIRNAME}",
        }
    ]
    plugins.extend(
        _bundle_claude_marketplace_entry(metadata, bundle)
        for bundle in bundles
        if bundle_support[bundle["id"]]["claude"]
    )
    return {
        "name": ROOT_CLAUDE_PLUGIN_NAME,
        "owner": AUTHOR,
        "metadata": {
            "description": (
                "Claude Code marketplace entries for the plugin-safe Agentic Awesome Skills "
                "library and its compatible editorial bundles."
            ),
            "version": metadata["version"],
        },
        "plugins": plugins,
    }


def _codex_bundle_source_name(bundle_id: str, support: dict[str, Any]) -> str:
    # Codex resolves a root plugin.json before .codex-plugin/plugin.json.
    if support["agent_plugins"]:
        return _bundle_codex_plugin_name(bundle_id)
    return _bundle_plugin_name(bundle_id)


def _bundle_plugin_packages(
    bundles: list[dict[str, Any]],
    bundle_support: dict[str, dict[str, Any]],
) -> Iterator[tuple[str, dict[str, Any], set[str], bool]]:
    for bundle in bundles:
        bundle_id = bundle["id"]
        support = bundle_support[bundle_id]
        if not support["codex"] and not support["claude"]:
            continue
        targets = {target for target in ("agent_plugins", "codex", "claude") if support[target]}
        yield _bundle_plugin_name(bundle_id), bundle, targets, support["agent_plugins"]
        if support["agent_plugins"]:
            yield _codex_bundle_source_name(bundle_id, support), bundle, {"codex"}, True


def _generated_bundle_paths(plugins_root: Path) -> Iterator[Path]:
    for pattern in ("agentic-bundle-*", "aasb-*"):
        for candidate in plugins_root.glob(pattern):
            if candidate.is_dir() or candidate.is_symlink():
                yield candidate


def _bundle_plugin_manifests(
    metadata: dict[str, Any], bundle: dict[str, Any], targets: set[str]
) -> Iterator[tuple[str, dict[str, Any]]]:
    if "agent_plugins" in targets:
        yield "plugin.json", _bundle_agent_plugin_manifest(metadata, bundle)
    if "claude" in targets:
        yield ".claude-plugin/plugin.json", _bundle_claude_plugin_manifest(metadata, bundle)
    if "codex" in targets:
        yield ".codex-plugin/plugin.json", _bundle_codex_plugin_manifest(metadata, bundle)


def _render_codex_marketplace(
    bundles: list[dict[str, Any]],
    bundle_support: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    plugins: list[dict[str, Any]] = [
        {
            "name": ROOT_CODEX_PLUGIN_NAME,
            "source": {
                "source": "local",
                "path": f"./plugins/{ROOT_CODEX_PLUGIN_NAME}",
            },
            "policy": {
                "installation": "AVAILABLE",
                "authentication": "ON_INSTALL",
            },
            "category": "Productivity",
        }
    ]

    for bundle in bundles:
        bundle_id = bundle["id"]
        support = bundle_support[bundle_id]
        if not support["codex"]:
            continue
        source_name = _codex_bundle_source_name(bundle_id, support)
        plugins.append(
            {
                "name": _bundle_codex_plugin_name(bundle_id),
                "source": {
                    "source": "local",
                    "path": f"./plugins/{source_name}",
                },
                "policy": {
                    "installation": "AVAILABLE",
                    "authentication": "ON_INSTALL",
                },
                "category": _clean_group_label(bundle["group"]),
            }
        )

    return {
        "name": ROOT_CODEX_PLUGIN_NAME,
        "interface": {
            "displayName": "Agentic Awesome Skills",
        },
        "plugins": plugins,
    }


def _remove_tree(path: Path, retries: int = 3, delay_seconds: float = 0.1) -> None:
    last_error: OSError | None = None
    for attempt in range(retries):
        try:
            shutil.rmtree(path)
            return
        except OSError as exc:
            if exc.errno != errno.ENOTEMPTY or attempt == retries - 1:
                raise
            last_error = exc
            time.sleep(delay_seconds * (attempt + 1))

    if last_error is not None:
        raise last_error


class MirroredFile(NamedTuple):
    content: bytes
    mode: int | None = None  # Generated files use the default non-executable mode.


Inventory = dict[str, MirroredFile | None]  # None represents a directory.


class SkillInventory:
    def __init__(self, root: Path) -> None:
        self.skills_root = (root / "skills").resolve()
        # Nested skills and in-tree symlinks can share a resolved source path.
        self.files: dict[Path, MirroredFile] = {}
        self.trees: dict[str, Inventory] = {}
        self.portable_markdown: dict[str, MirroredFile] = {}

    def _tree(self, skill_id: str) -> Inventory:
        if skill_id in self.trees:
            return self.trees[skill_id]
        _validate_bundle_skill_id(skill_id)
        source = (self.skills_root / skill_id).resolve(strict=True)
        source.relative_to(self.skills_root)
        if not source.is_dir():
            raise ValueError(f"Expected canonical skill directory is missing: {skill_id}")

        tree: Inventory = {}

        def collect(directory: Path, prefix: str, ancestors: set[Path]) -> None:
            with os.scandir(directory) as children:
                for child in children:
                    path = Path(child.path)
                    filename = prefix + child.name
                    if child.is_symlink():
                        path = path.resolve(strict=True)
                        path.relative_to(self.skills_root)
                        mode = path.stat().st_mode
                    else:
                        mode = child.stat(follow_symlinks=False).st_mode
                    if stat.S_ISDIR(mode):
                        if path in ancestors:
                            raise ValueError(f"Cycle in canonical skill directory: {path}")
                        tree[filename] = None
                        collect(path, filename + "/", ancestors | {path})
                    elif stat.S_ISREG(mode):
                        if path not in self.files:
                            self.files[path] = MirroredFile(path.read_bytes(), stat.S_IMODE(mode))
                        tree[filename] = self.files[path]
                    else:
                        raise ValueError(f"Unsupported canonical skill file type: {path}")

        collect(source, "", {source})
        if tree.get("SKILL.md") is None:
            raise ValueError(f"Canonical skill '{skill_id}' is missing SKILL.md")
        self.trees[skill_id] = tree
        return tree

    def add_skills(self, inventory: Inventory, skill_ids: list[str], portable: bool = False) -> None:
        inventory["skills"] = None
        for skill_id in skill_ids:
            tree = self._tree(skill_id)
            destination = _bundle_skill_destination_id(skill_id) if portable else skill_id
            parts = destination.split("/")
            for count in range(1, len(parts) + 1):
                inventory["skills/" + "/".join(parts[:count])] = None
            prefix = f"skills/{destination}/"
            inventory.update((prefix + name, entry) for name, entry in tree.items())
            if portable:
                if skill_id not in self.portable_markdown:
                    # _tree requires SKILL.md to be a regular file.
                    primary = cast(MirroredFile, tree["SKILL.md"])
                    text = primary.content.decode("utf-8").replace("\r\n", "\n").replace("\r", "\n")
                    self.portable_markdown[skill_id] = MirroredFile(
                        _portable_skill_markdown(text).encode("utf-8"), primary.mode
                    )
                inventory[prefix + "SKILL.md"] = self.portable_markdown[skill_id]


def _add_generated_file(inventory: Inventory, relative_path: str, content: bytes) -> None:
    for parent in Path(relative_path).parents:
        if parent != Path("."):
            inventory[parent.as_posix()] = None
    inventory[relative_path] = MirroredFile(content)


def _inventory_drift(destination: Path, inventory: Inventory) -> str | None:
    if destination.is_symlink():
        raise ValueError(f"Plugin directory must not be a symlink: {destination}")
    if not destination.is_dir():
        if destination.exists() and not destination.is_file():
            raise ValueError(f"Unsupported plugin destination file type: {destination}")
        return f"missing plugin directory: {destination}"

    seen: set[str] = set()
    drift: list[str] = []

    def inspect(directory: Path | str, prefix: str) -> None:
        with os.scandir(directory) as children:
            for child in sorted(children, key=lambda entry: entry.name):
                name = prefix + child.name
                if child.is_symlink():
                    raise ValueError(f"{destination} contains unexpected symlink: {name}")
                seen.add(name)
                expected = inventory.get(name)
                if child.is_dir(follow_symlinks=False):
                    if name not in inventory or expected is not None:
                        drift.append(f"unexpected mirrored directory: {name}")
                    inspect(child.path, name + "/")
                elif child.is_file(follow_symlinks=False):
                    if expected is None:
                        drift.append(f"unexpected mirrored file: {name}")
                        continue
                    info = child.stat(follow_symlinks=False)
                    actual_mode = stat.S_IMODE(info.st_mode)
                    mode_matches = (actual_mode == expected.mode if expected.mode is not None
                                    else not (actual_mode & 0o111))
                    if not mode_matches:
                        drift.append(f"incorrect mirrored file mode: {name}")
                    elif info.st_size != len(expected.content):
                        drift.append(f"stale mirrored file: {name}")
                    else:
                        with open(child.path, "rb") as stream:
                            if stream.read() != expected.content:
                                drift.append(f"stale mirrored file: {name}")
                else:
                    raise ValueError(f"Unsupported plugin destination file type: {child.path}")

    inspect(destination, "")
    missing = inventory.keys() - seen
    if missing:
        return f"missing mirrored entry: {min(missing)}"
    return min(drift) if drift else None


def _assert_json_matches(
    path: Path,
    expected: dict[str, Any],
    label: str,
    allowed_root: Path,
) -> None:
    _safe_output_path(allowed_root, path)
    if not path.is_file():
        raise ValueError(f"{label} is missing: {path}")
    if path.read_bytes() != _json_bytes(expected):
        raise ValueError(f"{label} is out of sync: {path}")


def _bundle_asset_sources(root: Path, bundle: dict[str, Any]) -> dict[str, Path]:
    if bundle["id"] != FLAGSHIP_BUNDLE_ID:
        return {}

    asset_sources = {}
    resolved_root = root.resolve()
    for relative_path, configured_source in FLAGSHIP_ASSET_SOURCES.items():
        source_path = root / configured_source
        current_path = root
        for part in configured_source.parts:
            current_path /= part
            if current_path.is_symlink():
                raise ValueError(
                    f"Flagship plugin source asset path must not contain a symlink: {source_path}"
                )
        if not source_path.is_file():
            raise ValueError(f"Flagship plugin source asset is missing: {source_path}")
        try:
            source_path.resolve(strict=True).relative_to(resolved_root)
        except ValueError as exc:
            raise ValueError(
                f"Flagship plugin source asset must stay within the repository: {source_path}"
            ) from exc
        asset_sources[relative_path] = source_path
    return asset_sources


def _root_plugin_inventories(
    metadata: dict[str, Any],
    compatibility: dict[str, dict[str, Any]],
    sources: SkillInventory,
) -> Iterator[tuple[str, Inventory]]:
    for target, name, render in (
        ("codex", ROOT_CODEX_PLUGIN_NAME, _root_codex_plugin_manifest),
        ("claude", ROOT_CLAUDE_PLUGIN_DIRNAME, _root_claude_plugin_manifest),
    ):
        skill_ids = _supported_skill_ids(compatibility, target)
        inventory: Inventory = {}
        sources.add_skills(inventory, skill_ids)
        _add_generated_file(inventory, f".{target}-plugin/plugin.json",
                            _json_bytes(render(metadata, len(skill_ids))))
        yield name, inventory


def _bundle_plugin_inventory(
    root: Path,
    metadata: dict[str, Any],
    bundle: dict[str, Any],
    targets: set[str],
    portable: bool,
    sources: SkillInventory,
) -> Inventory:
    inventory: Inventory = {}
    sources.add_skills(inventory, [skill["id"] for skill in bundle["skills"]], portable)
    for relative_path, manifest in _bundle_plugin_manifests(metadata, bundle, targets):
        _add_generated_file(inventory, relative_path, _json_bytes(manifest))
    for relative_path, source in _bundle_asset_sources(root, bundle).items():
        _add_generated_file(inventory, relative_path, source.read_bytes())
    return inventory


def check_editorial_bundle_plugins(
    root: Path,
    metadata: dict[str, Any],
    bundles: list[dict[str, Any]],
    compatibility: dict[str, dict[str, Any]],
) -> None:
    bundle_support = {
        bundle["id"]: _bundle_target_status(bundle, compatibility)
        for bundle in bundles
    }
    claude_skill_ids = _supported_skill_ids(compatibility, "claude")
    for path, expected, label in (
        (CODEX_MARKETPLACE_PATH, _render_codex_marketplace(bundles, bundle_support), "Codex marketplace"),
        (CLAUDE_MARKETPLACE_PATH, _render_claude_marketplace(metadata, bundles, bundle_support), "Claude marketplace"),
        (CLAUDE_PLUGIN_PATH, _root_claude_plugin_manifest(metadata, len(claude_skill_ids)), "root Claude plugin manifest"),
    ):
        _assert_json_matches(root / path, expected, label, root)

    plugins_root = root / "plugins"
    _safe_output_path(root, plugins_root)
    packages = list(_bundle_plugin_packages(bundles, bundle_support))
    expected_bundle_names = {name for name, *_ in packages}
    actual_bundle_names = {path.name for path in _generated_bundle_paths(plugins_root)}
    if actual_bundle_names != expected_bundle_names:
        missing = sorted(expected_bundle_names - actual_bundle_names)
        unexpected = sorted(actual_bundle_names - expected_bundle_names)
        detail = f"missing {missing[0]}" if missing else f"unexpected {unexpected[0]}"
        raise ValueError(f"Generated bundle plugin directories are out of sync: {detail}")

    sources = SkillInventory(root)

    def inventories() -> Iterator[tuple[str, Inventory]]:
        yield from _root_plugin_inventories(metadata, compatibility, sources)
        for name, bundle, targets, portable in packages:
            yield name, _bundle_plugin_inventory(root, metadata, bundle, targets, portable, sources)

    _process_plugins(plugins_root, inventories(), check=True)


def _process_plugins(
    plugins_root: Path, inventories: Iterator[tuple[str, Inventory]], *, check: bool = False,
) -> None:
    # Build snapshots on the caller thread. Workers only read completed inventories
    # and own disjoint sibling directories, including their staging and backup paths.
    jobs = list(inventories)
    if len({name.casefold() for name, _ in jobs}) != len(jobs):
        raise ValueError("Duplicate plugin destination")

    def process(job: tuple[str, Inventory]) -> None:
        name, inventory = job
        destination = plugins_root / name
        if not check:
            _sync_plugin_inventory(destination, inventory)
            return
        drift = _inventory_drift(destination, inventory)
        if drift:
            kind = "Root" if name in (ROOT_CODEX_PLUGIN_NAME, ROOT_CLAUDE_PLUGIN_DIRNAME) else "Bundle"
            raise ValueError(f"{kind} plugin {name}: {drift}")

    # map reports errors in manifest order. Join running swaps before pruning or raising.
    with ThreadPoolExecutor(max_workers=4) as pool:
        for _ in pool.map(process, jobs):
            pass


def _remove_path(path: Path) -> None:
    if path.is_symlink() or path.is_file():
        path.unlink()
        return
    if path.exists():
        _remove_tree(path)


def _replace_directory_atomically(
    destination_root: Path,
    populate: Callable[[Path], None],
) -> None:
    parent = destination_root.parent
    parent.mkdir(parents=True, exist_ok=True)

    staging_root = Path(
        tempfile.mkdtemp(
            prefix=f".{destination_root.name}.staging-",
            dir=parent,
        )
    )
    backup_root = parent / f".{destination_root.name}.backup-{uuid.uuid4().hex}"
    replaced_existing = False

    try:
        populate(staging_root)

        if destination_root.exists() or destination_root.is_symlink():
            os.replace(destination_root, backup_root)
            replaced_existing = True

        os.replace(staging_root, destination_root)
    except Exception:
        if replaced_existing and not destination_root.exists():
            os.replace(backup_root, destination_root)
        raise
    else:
        if replaced_existing:
            _remove_path(backup_root)
    finally:
        if staging_root.exists():
            _remove_path(staging_root)


def _supported_skill_ids(
    compatibility: dict[str, dict[str, Any]],
    target: str,
) -> list[str]:
    return sorted(
        skill_id
        for skill_id, skill in compatibility.items()
        if skill["targets"][target] == "supported"
    )


def _sync_plugin_inventory(destination: Path, inventory: Inventory) -> None:
    if _inventory_drift(destination, inventory) is None:
        return

    def populate(staging_root: Path) -> None:
        # Inventories include empty directories and may list children first.
        directories = sorted(
            (name for name, entry in inventory.items() if entry is None),
            key=lambda name: name.count("/"),
        )
        for name in directories:
            os.mkdir(os.path.join(staging_root, name))

        for relative_path, entry in inventory.items():
            if entry is None:
                continue
            path = os.path.join(staging_root, relative_path)
            # Write the cached snapshot directly, without reopening canonical files.
            with open(path, "xb") as stream:
                stream.write(entry.content)
            if entry.mode is not None and stat.S_IMODE(os.stat(path).st_mode) != entry.mode:
                os.chmod(path, entry.mode)

    _replace_directory_atomically(destination, populate)


def sync_editorial_bundle_plugins(
    root: Path,
    metadata: dict[str, Any],
    bundles: list[dict[str, Any]],
    bundle_support: dict[str, dict[str, Any]],
    *,
    sources: SkillInventory | None = None,
) -> None:
    plugins_root = root / "plugins"
    _safe_output_path(root, plugins_root)
    if sources is None:
        sources = SkillInventory(root)
    packages = list(_bundle_plugin_packages(bundles, bundle_support))
    expected_plugin_names = {name for name, *_ in packages}
    inventories = (
        (name, _bundle_plugin_inventory(root, metadata, bundle, targets, portable, sources))
        for name, bundle, targets, portable in packages
    )
    _process_plugins(plugins_root, inventories)

    stale_plugin_roots = [
        plugins_root / "antigravity-awesome-skills",
        plugins_root / "antigravity-awesome-skills-claude",
    ]
    for stale_root in stale_plugin_roots:
        if stale_root.is_dir():
            _remove_tree(stale_root)

    for candidate in plugins_root.glob("antigravity-bundle-*"):
        if candidate.is_dir():
            _remove_tree(candidate)

    for candidate in _generated_bundle_paths(plugins_root):
        if candidate.name not in expected_plugin_names:
            _remove_path(candidate)


def load_editorial_bundles(root: Path) -> list[dict[str, Any]]:
    root = Path(root)
    payload = _read_json(root / EDITORIAL_BUNDLES_PATH)
    return _validate_editorial_bundles(root, payload)


def sync_editorial_bundles(root: Path, *, compatibility_report=None) -> None:
    metadata = load_metadata(str(root))
    if compatibility_report is None:
        compatibility_report = sync_plugin_compatibility(root)
    compatibility = compatibility_by_skill_id(compatibility_report)
    bundles = load_editorial_bundles(root)
    bundle_support = {
        bundle["id"]: _bundle_target_status(bundle, compatibility)
        for bundle in bundles
    }

    plugins_root = root / "plugins"
    _safe_output_path(root, plugins_root)
    sources = SkillInventory(root)
    _process_plugins(plugins_root, _root_plugin_inventories(metadata, compatibility, sources))

    _write_output(
        root, root / "docs" / "users" / "bundles.md",
        render_bundles_doc(root, metadata, bundles, compatibility).encode("utf-8"),
    )
    claude_skill_ids = _supported_skill_ids(compatibility, "claude")
    for path, manifest in (
        (CLAUDE_PLUGIN_PATH, _root_claude_plugin_manifest(metadata, len(claude_skill_ids))),
        (CLAUDE_MARKETPLACE_PATH, _render_claude_marketplace(metadata, bundles, bundle_support)),
        (CODEX_MARKETPLACE_PATH, _render_codex_marketplace(bundles, bundle_support)),
    ):
        _write_output(root, root / path, _json_bytes(manifest))
    sync_editorial_bundle_plugins(root, metadata, bundles, bundle_support, sources=sources)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Sync editorial bundle docs and plugin marketplaces.")
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate the editorial bundles manifest and exit without writing files.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    root = find_repo_root(__file__)
    if args.check:
        metadata = load_metadata(str(root))
        compatibility_report = build_plugin_compatibility_report(root / "skills")
        compatibility = compatibility_by_skill_id(compatibility_report)
        bundles = load_editorial_bundles(root)
        expected_doc = render_bundles_doc(root, metadata, bundles, compatibility)
        current_doc = (root / "docs" / "users" / "bundles.md").read_text(encoding="utf-8")
        if current_doc != expected_doc:
            raise SystemExit("docs/users/bundles.md is out of sync with data/editorial-bundles.json")
        try:
            check_editorial_bundle_plugins(root, metadata, bundles, compatibility)
        except ValueError as exc:
            raise SystemExit(str(exc)) from exc
        print("✅ Editorial bundles, marketplaces, manifests, and plugin mirrors are in sync.")
        return 0
    sync_editorial_bundles(root)
    print("✅ Editorial bundles synced.")
    return 0


if __name__ == "__main__":
    configure_utf8_output()
    raise SystemExit(main())
