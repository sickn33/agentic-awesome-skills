import os
import json
import pathlib
import shutil
import re
import sys
from collections.abc import Mapping
from datetime import date, datetime
from typing import TypedDict

import yaml
from _category_suggestions import CategoryVocabulary
from _corpus_inventory import CorpusInventory
from _project_paths import find_repo_root
from _yaml_loader import safe_load
from plugin_compatibility import build_report as build_plugin_compatibility_report
from plugin_compatibility import compatibility_by_path as plugin_compatibility_by_path

# Ensure UTF-8 output for Windows compatibility
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')


CATEGORY_RULES = [
    {
        "name": "security",
        "keywords": [
            "security", "auth", "authentication", "authorization", "oauth", "jwt",
            "cryptography", "encryption", "vulnerability", "threat", "pentest",
            "xss", "sqli", "gdpr", "pci", "compliance",
        ],
    },
    {
        "name": "testing",
        "keywords": [
            "test", "testing", "tdd", "qa", "e2e", "playwright", "cypress",
            "pytest", "jest", "benchmark", "evaluation", "end to end",
        ],
        "strong_keywords": ["playwright", "cypress", "pytest", "jest", "e2e", "end to end"],
    },
    {
        "name": "automation",
        "keywords": [
            "automation", "workflow", "trigger", "integration", "slack",
            "airtable", "calendar", "gmail", "google", "hubspot", "notion",
            "zendesk", "stripe", "shopify", "sendgrid", "clickup", "n8n",
            "zapier", "make", "zoom",
        ],
    },
    {
        "name": "devops",
        "keywords": [
            "docker", "kubernetes", "k8s", "helm", "terraform", "deploy",
            "deployment", "cicd", "gitops", "observability", "monitoring",
            "grafana", "prometheus", "incident", "sre", "tracing",
        ],
    },
    {
        "name": "cloud",
        "keywords": [
            "aws", "azure", "gcp", "cloud", "serverless", "lambda", "storage",
            "functions", "cdn", "azure", "azd",
        ],
    },
    {
        "name": "database",
        "keywords": [
            "database", "sql", "postgres", "postgresql", "mysql", "mongodb",
            "redis", "orm", "schema", "migration", "query", "prisma",
        ],
    },
    {
        "name": "ai-ml",
        "keywords": [
            "ai", "ml", "llm", "agent", "agents", "gpt", "embedding",
            "vector", "rag", "prompt", "model", "training", "inference",
            "pytorch", "tensorflow", "hugging", "openai",
        ],
    },
    {
        "name": "mobile",
        "keywords": [
            "mobile", "android", "ios", "swift", "swiftui", "kotlin",
            "flutter", "expo", "react native", "app store", "play store",
            "jetpack compose",
        ],
    },
    {
        "name": "game-development",
        "keywords": [
            "game", "unity", "unreal", "godot", "threejs", "3d", "2d",
            "shader", "rendering", "webgl", "physics",
        ],
    },
    {
        "name": "frontend",
        "keywords": [
            "web", "frontend", "react", "nextjs", "vue", "angular", "svelte",
            "tailwind", "css", "html", "browser", "extension", "component",
            "ui", "ux", "javascript", "typescript",
        ],
    },
    {
        "name": "backend",
        "keywords": [
            "backend", "api", "fastapi", "django", "flask", "express",
            "node", "server", "middleware", "graphql", "rest",
        ],
    },
    {
        "name": "data-science",
        "keywords": [
            "data", "analytics", "pandas", "numpy", "statistics",
            "matplotlib", "plotly", "seaborn", "scipy", "notebook",
        ],
    },
    {
        "name": "writing",
        "keywords": [
            "content", "copy", "copywriting", "writing", "documentation",
            "transcription", "transcribe", "seo", "blog", "markdown",
        ],
    },
    {
        "name": "education",
        "keywords": [
            "education", "student", "syllabus", "exam", "study",
            "teacher", "curriculum", "classroom", "school",
            "examprep", "roadmap", "academic", "university",
        ],
    },
    {
        "name": "business",
        "keywords": [
            "business", "product", "market", "sales", "finance", "startup",
            "legal", "customer", "competitive", "pricing", "kpi",
        ],
    },
    {
        "name": "architecture",
        "keywords": [
            "architecture", "adr", "microservices", "ddd", "domain",
            "cqrs", "saga", "patterns",
        ],
    },
]

FAMILY_CATEGORY_RULES = [
    ("azure-", "cloud"),
    ("aws-", "cloud"),
    ("gcp-", "cloud"),
    ("apify-", "web-scraping"),
    ("google-", "automation"),
    ("n8n-", "automation"),
    ("makepad-", "desktop"),
    ("robius-", "desktop"),
    ("avalonia-", "desktop"),
    ("hig-", "design"),
    ("fp-", "programming-languages"),
    ("fp-ts-", "programming-languages"),
    ("blender-", "3d-modeling"),
    ("ldraw-", "3d-modeling"),
    ("threejs-", "3d-modeling"),
    ("react-", "frontend"),
    ("vue-", "frontend"),
    ("angular-", "frontend"),
    ("browser-", "frontend"),
    ("expo-", "mobile"),
    ("swiftui-", "mobile"),
    ("android-", "mobile"),
    ("ios-", "mobile"),
    ("hugging-face-", "ai-ml"),
    ("agent-", "ai-ml"),
    ("agents-", "ai-ml"),
    ("ai-", "ai-ml"),
    ("claude-", "ai-ml"),
    ("context-", "memory"),
    ("fal-", "ai-ml"),
    ("yann-", "ai-ml"),
    ("llm-", "llm-development"),
    ("rag-", "llm-development"),
    ("embedding-", "llm-development"),
    ("odoo-", "business"),
    ("product-", "product"),
    ("data-", "data-science"),
    ("wiki-", "knowledge-management"),
    ("documentation-", "documentation"),
    ("copy", "writing"),
    ("audio-", "audio"),
    ("video-", "video"),
    ("api-", "backend"),
    ("django-", "backend"),
    ("fastapi-", "backend"),
    ("backend-", "backend"),
    ("python-", "programming-languages"),
    ("bash-", "programming-languages"),
    ("code-", "development"),
    ("codebase-", "development"),
    ("error-", "debugging"),
    ("framework-", "development"),
    ("debugging-", "debugging"),
    ("javascript-", "programming-languages"),
    ("go-", "programming-languages"),
    ("performance-", "debugging"),
    ("dbos-", "backend"),
    ("conductor-", "project-management"),
    ("workflow-", "automation"),
    ("git-", "version-control"),
    ("github-actions-", "devops"),
    ("github-", "version-control"),
    ("gitlab-ci", "devops"),
    ("gitlab-", "version-control"),
    ("skill-", "skill-authoring"),
    ("cc-skill-", "agent-tooling"),
    ("tdd-", "testing"),
    ("test-", "testing"),
    ("security-", "security"),
    ("database-", "database"),
    ("c4-", "architecture"),
    ("deployment-", "devops"),
    ("incident-", "reliability"),
    ("terraform-", "cloud"),
]

def tokenize(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def infer_category(skill_id, skill_name, description):
    for prefix, category in FAMILY_CATEGORY_RULES:
        if skill_id.startswith(prefix):
            return category

    normalized_name = skill_name if isinstance(skill_name, str) else ""
    normalized_description = description if isinstance(description, str) else ""
    combined_text = f"{skill_id} {normalized_name} {normalized_description}".lower()
    token_set = set(tokenize(combined_text))
    scores = {}

    for rule in CATEGORY_RULES:
        score = 0
        strong_keywords = {keyword.lower() for keyword in rule.get("strong_keywords", [])}
        for keyword in rule["keywords"]:
            keyword_lower = keyword.lower()
            if " " in keyword_lower:
                if keyword_lower in combined_text:
                    score += 4 if keyword_lower in strong_keywords else 3
                continue

            if keyword_lower in token_set:
                score += 3 if keyword_lower in strong_keywords else 2
            elif keyword_lower in combined_text:
                score += 1

        if score > 0:
            scores[rule["name"]] = score

    if not scores:
        return None

    ranked = sorted(scores.items(), key=lambda item: (-item[1], item[0]))
    best_category, best_score = ranked[0]
    second_score = ranked[1][1] if len(ranked) > 1 else 0

    if best_score < 4:
        return None

    if best_score < 8 and (best_score - second_score) < 2:
        return None

    return best_category


def normalize_category(category):
    if not isinstance(category, str):
        return category
    return category.strip().lower()

def normalize_yaml_value(value):
    if isinstance(value, Mapping):
        return {key: normalize_yaml_value(val) for key, val in value.items()}
    if isinstance(value, list):
        return [normalize_yaml_value(item) for item in value]
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, (bytes, bytearray)):
        return bytes(value).decode("utf-8", errors="replace")
    return value


def coerce_metadata_text(value: object) -> str | None:
    if value is None or isinstance(value, (Mapping, list, tuple, set)):
        return None
    if isinstance(value, str):
        return value
    return str(value)


def coerce_metadata_list(value: object) -> list[str]:
    if isinstance(value, set):
        values = [coerce_metadata_text(item) for item in sorted(value, key=str)]
    elif isinstance(value, (list, tuple)):
        values = [coerce_metadata_text(item) for item in value]
    elif isinstance(value, str):
        values = value.split(",") if "," in value else value.split()
    else:
        return []
    return list(dict.fromkeys(item.strip() for item in values if item and item.strip()))

def parse_frontmatter(content: str, *, inventory=None) -> dict[str, object]:
    """
    Parses YAML frontmatter, sanitizing unquoted values containing @.
    Handles single values and comma-separated lists by quoting the entire line.
    """
    fm_match = re.search(r'^---\s*\n(.*?)\n?---(?:\s*\n|$)', content, re.DOTALL)
    if not fm_match:
        return {}
    
    yaml_text = fm_match.group(1)
    
    # Process line by line to handle values containing @ and commas
    sanitized_lines = []
    for line in yaml_text.splitlines():
        # Match "key: value" (handles keys with dashes like 'package-name')
        match = re.match(r'^(\s*[\w-]+):\s*(.*)$', line)
        if match:
            key, val = match.groups()
            val_s = val.strip()
            # If value contains @ and isn't already quoted, wrap the whole string in double quotes
            if '@' in val_s and not (val_s.startswith('"') or val_s.startswith("'")):
                # Escape any existing double quotes within the value string
                safe_val = val_s.replace('"', '\\"')
                line = f'{key}: "{safe_val}"'
        sanitized_lines.append(line)
    
    sanitized_yaml = '\n'.join(sanitized_lines)
    
    try:
        parsed = (inventory.load_frontmatter(sanitized_yaml, safe_load)
                  if inventory is not None else safe_load(sanitized_yaml)) or {}
        parsed = normalize_yaml_value(parsed)
        if not isinstance(parsed, Mapping):
            print("⚠️ YAML frontmatter must be a mapping/object")
            return {}
        return dict(parsed)
    except yaml.YAMLError as e:
        print(f"⚠️ YAML parsing error: {e}")
        return {}

def _unique_keys(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError(f"Duplicate taxonomy key: {key!r}")
        result[key] = value
    return result


def _taxonomy_file(path):
    try:
        with path.open(encoding="utf-8") as handle:
            return json.load(handle, object_pairs_hook=_unique_keys)
    except (OSError, ValueError) as exc:
        raise ValueError(f"Invalid taxonomy file {path}: {exc}") from exc


def load_category_files(data):
    definitions = _taxonomy_file(data / "skill-categories.json")
    payload = _taxonomy_file(data / "category-overrides.json")
    return definitions, payload


def load_category_assignments():
    """Load reviewed facets once, independently of generated release snapshots."""
    data = pathlib.Path(find_repo_root(__file__)) / "data"
    return validate_category_assignments(*load_category_files(data))


def validate_category_assignments(definitions, payload):
    if not all(isinstance(obj, dict) and obj.get("schemaVersion") == 1 for obj in (definitions, payload)):
        raise ValueError("Unsupported category schema version")
    groups = definitions.get("groups")
    if not isinstance(groups, list) or not groups:
        raise ValueError("Missing category groups")
    groups_seen = set()
    categories = []
    labels = set()
    for group in groups:
        if (not isinstance(group, dict) or not isinstance(group.get("name"), str)
                or not group["name"].strip() or group["name"].casefold() in groups_seen
                or not isinstance(group.get("categories"), list) or not group["categories"]):
            raise ValueError("Invalid category group")
        groups_seen.add(group["name"].casefold())
        for item in group["categories"]:
            if (not isinstance(item, dict)
                    or any(not isinstance(item.get(k), str) or not item[k].strip() for k in ("id", "label", "scope"))
                    or item["label"].casefold() in labels):
                raise ValueError("Invalid category definition")
            categories.append(item["id"])
            labels.add(item["label"].casefold())
    allowed = set(categories)
    technologies = definitions.get("technologies", {})
    if len(allowed) != len(categories) or not allowed or not isinstance(technologies, dict):
        raise ValueError("Categories must be unique across groups")
    for key in [*categories, *technologies]:
        if (not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key) or len(key) > 64
                or key in ("all", "uncategorized")):
            raise ValueError(f"Invalid facet ID: {key!r}")
    for key, label in technologies.items():
        # Core accepts at most 64 characters, including the "tech-" prefix.
        if (len(key) > 59 or not isinstance(label, str) or not label.strip()
                or label != label.strip() or len(label) > 96 or not label.isprintable()
                or any(c in label for c in "<>|`")
                or label.casefold() in labels):
            raise ValueError(f"Invalid technology definition: {key!r}")
        labels.add(label.casefold())
    CategoryVocabulary(definitions)  # Reject ambiguous names and alias collisions before writing.

    primary = payload.get("overrides")
    secondary = payload.get("technologies", {})
    if not isinstance(primary, dict) or not isinstance(secondary, dict):
        raise ValueError("Category assignments must be objects keyed by skill ID")
    for skill_id, category in primary.items():
        if (not re.fullmatch(r"[a-z0-9][a-z0-9_-]*", skill_id)
                or not isinstance(category, str) or category not in allowed):
            raise ValueError(f"Invalid primary category for {skill_id!r}: {category!r}")
    for skill_id, values in secondary.items():
        if (skill_id not in primary or not isinstance(values, list) or not values
                or any(not isinstance(item, str) or item not in technologies for item in values)
                or len(set(values)) != len(values)):
            raise ValueError(f"Invalid technology assignments for {skill_id!r}: {values!r}")
    # These are saved-search aliases only. They never contribute to counts.
    retired = payload.get("retiredFilters", {})
    if not isinstance(retired, dict):
        raise ValueError("Retired filters must be an object")
    former = {}
    for key, ids in retired.items():
        if (key in allowed or key in ("uncategorized", "all") or len(key) > 64
                or not re.fullmatch(r"[a-z0-9][a-z0-9&-]*", key) or not isinstance(ids, list) or not ids):
            raise ValueError(f"Invalid retired filter: {key!r}")
        for skill_id in ids:
            if not isinstance(skill_id, str) or skill_id not in primary or skill_id in former:
                raise ValueError(f"Invalid retired filter membership: {skill_id!r}")
            former[skill_id] = key
    return primary, secondary, former


class PluginInfo(TypedDict):
    targets: dict[str, str]
    setup: dict[str, str | None]
    reasons: list[str]


class OptionalSkillMetadata(TypedDict, total=False):
    source_type: str
    source_repo: str
    license: str
    license_source: str
    license_attribution: str
    tags: list[str]
    technologies: list[str]
    former_category: str


class IndexedSkill(OptionalSkillMetadata):
    id: str
    path: str
    category: str | None
    name: str
    description: str
    risk: str
    source: str
    date_added: str | None
    plugin: PluginInfo


def generate_index(skills_dir, output_file, compatibility_report=None, inventory=None):
    print(f"🏗️ Generating index from: {skills_dir}")
    skills: list[IndexedSkill] = []
    definitions, assignments = load_category_files(pathlib.Path(find_repo_root(__file__)) / "data")
    category_overrides, technologies, former = validate_category_assignments(definitions, assignments)
    vocabulary = CategoryVocabulary(definitions, assignments)
    if inventory is None:
        inventory = CorpusInventory(skills_dir)
    skill_files = inventory.skill_files(skills_dir)
    if compatibility_report is None:
        compatibility_report = build_plugin_compatibility_report(pathlib.Path(skills_dir), inventory=inventory)
    compatibility_lookup = plugin_compatibility_by_path(compatibility_report)

    for skill_file in skill_files:
        root = skill_file.directory
        skill_path = os.path.join(root, "SKILL.md")
        if os.path.islink(skill_path):
            print(f"⚠️ Skipping symlinked SKILL.md: {skill_path}")
            continue
        dir_name = os.path.basename(root)
        parent_dir = os.path.basename(os.path.dirname(root))

        # Default values
        rel_path = os.path.relpath(root, os.path.dirname(skills_dir))
        # Force forward slashes for cross-platform JSON compatibility
        skill_info: IndexedSkill = {
            "id": dir_name,
            "path": rel_path.replace(os.sep, '/'),
            "category": parent_dir if parent_dir != "skills" else None,  # Will be overridden by frontmatter if present
            "name": dir_name.replace("-", " ").title(),
            "description": "",
            "risk": "unknown",
            "source": "unknown",
            "date_added": None,
            "plugin": {
                "targets": {
                    "codex": "supported",
                    "claude": "supported",
                },
                "setup": {
                    "type": "none",
                    "summary": "",
                    "docs": None,
                },
                "reasons": [],
            },
        }

        try:
            content = skill_file.read_text()
        except Exception as e:
            print(f"⚠️ Error reading {skill_path}: {e}")
            continue

        # Parse Metadata
        metadata = parse_frontmatter(content, inventory=inventory)

        # Merge Metadata (frontmatter takes priority)
        name = coerce_metadata_text(metadata.get("name"))
        description = coerce_metadata_text(metadata.get("description"))
        risk = coerce_metadata_text(metadata.get("risk"))
        source = coerce_metadata_text(metadata.get("source"))
        source_type = coerce_metadata_text(metadata.get("source_type"))
        source_repo = coerce_metadata_text(metadata.get("source_repo"))
        license_value = coerce_metadata_text(metadata.get("license"))
        license_source = coerce_metadata_text(metadata.get("license_source"))
        date_added = coerce_metadata_text(metadata.get("date_added"))
        tags_value = metadata.get("tags")
        nested_metadata = metadata.get("metadata")
        if tags_value is None and isinstance(nested_metadata, Mapping):
            tags_value = nested_metadata.get("tags")
        tags = coerce_metadata_list(tags_value)

        if name is not None:
            skill_info["name"] = name
        if description is not None:
            skill_info["description"] = description
        if risk is not None:
            skill_info["risk"] = risk
        if source is not None:
            skill_info["source"] = source
        if source_type is not None:
            skill_info["source_type"] = source_type
        if source_repo is not None:
            skill_info["source_repo"] = source_repo
        # Absent evidence must remain distinguishable from a permissive grant.
        skill_info["license"] = license_value or "NOASSERTION"
        attribution = coerce_metadata_text(metadata.get("license_attribution"))
        if attribution is not None:
            skill_info["license_attribution"] = attribution
        if license_source is not None:
            skill_info["license_source"] = license_source
        if date_added is not None:
            skill_info["date_added"] = date_added
        if tags:
            skill_info["tags"] = tags

        # A reviewed technology-neutral entry stays neutral. Only new skills use hints.
        if skill_info["id"] in category_overrides:
            skill_info["category"] = category_overrides[skill_info["id"]]
            assigned = technologies.get(dir_name)
        else:
            suggestion = vocabulary.suggest(dir_name, parent_dir, metadata, infer_category)
            # Keep custom contributor labels visible in previews until placement is resolved.
            skill_info["category"] = suggestion["previewCategory"]
            assigned = suggestion["technologies"]
        if assigned:
            skill_info["technologies"] = assigned
        if skill_info["id"] in former:
            skill_info["former_category"] = former[skill_info["id"]]
        skill_info["category"] = normalize_category(skill_info["category"])

        plugin_info = compatibility_lookup.get(skill_info["path"])
        if plugin_info:
            skill_info["plugin"] = {
                "targets": dict(plugin_info["targets"]),
                "setup": dict(plugin_info["setup"]),
                "reasons": list(plugin_info["reasons"]),
            }

        # Fallback for description if missing in frontmatter (legacy support)
        if not skill_info["description"]:
            body = content
            fm_match = re.search(r'^---\s*\n(.*?)\n---', content, re.DOTALL)
            if fm_match:
                body = content[fm_match.end():].strip()

            # Simple extraction of first non-header paragraph
            lines = body.split('\n')
            desc_lines = []
            for line in lines:
                if line.startswith('#') or not line.strip():
                    if desc_lines: break
                    continue
                desc_lines.append(line.strip())

            if desc_lines:
                skill_info["description"] = " ".join(desc_lines)[:250].strip()

        skills.append(skill_info)

    seen_ids: dict[str, str] = {}
    duplicate_ids: list[tuple[str, str, str]] = []
    for skill in skills:
        existing_path = seen_ids.get(skill["id"])
        if existing_path is not None:
            duplicate_ids.append((skill["id"], existing_path, skill["path"]))
        else:
            seen_ids[skill["id"]] = skill["path"]
    if duplicate_ids:
        details = "; ".join(
            f"{skill_id}: {first_path} conflicts with {second_path}"
            for skill_id, first_path, second_path in duplicate_ids
        )
        raise ValueError(f"Duplicate skill ids in generated index: {details}")

    # Sort validation: by name
    skills.sort(key=lambda x: (x["name"].lower(), x["id"].lower()))

    with open(output_file, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(skills, f, indent=2)
    
    print(f"✅ Generated rich index with {len(skills)} skills at: {output_file}")
    return skills

def mirror_canonical_index(output_path):
    """Mirror the root public manifest into data/ for compatibility consumers."""
    output_path = pathlib.Path(output_path)
    root = pathlib.Path(find_repo_root(__file__))
    root_index = root / "skills_index.json"
    if output_path.resolve() != root_index.resolve():
        return None

    data_index = root / "data" / "skills_index.json"
    data_index.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(output_path, data_index)
    print(f"✅ Mirrored canonical index to: {data_index}")
    return data_index

if __name__ == "__main__":
    base_dir = str(find_repo_root(__file__))
    skills_path = os.path.join(base_dir, "skills")
    output_path = os.path.join(base_dir, "skills_index.json")
    generate_index(skills_path, output_path)
    mirror_canonical_index(output_path)
