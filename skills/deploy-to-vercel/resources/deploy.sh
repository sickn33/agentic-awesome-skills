#!/bin/bash

# Vercel Deployment Script (via claimable deploy endpoint)
# Usage: bash deploy.sh [project-path] [--save-archive snapshot.tgz | --confirm-upload review-id]
# Returns: JSON with previewUrl, claimUrl, deploymentId, projectId

set -euo pipefail
umask 077
unset TAR_OPTIONS GZIP

DEPLOY_ENDPOINT="https://claude-skills-deploy.vercel.com/api/deploy"
if [[ "${1:-}" == "--codex" ]]; then
    DEPLOY_ENDPOINT="https://codex-deploy-skills.vercel.sh/api/deploy"
    shift
fi

# Detect framework from package.json
detect_framework() {
    local pkg_json="$1"

    if [ ! -f "$pkg_json" ]; then
        echo "null"
        return
    fi

    local content=$(cat "$pkg_json")

    # Helper to check if a package exists in dependencies or devDependencies.
    # Use exact matching by default, with a separate prefix matcher for scoped
    # package families like "@remix-run/".
    has_dep_exact() {
        echo "$content" | grep -q "\"$1\""
    }

    has_dep_prefix() {
        echo "$content" | grep -q "\"$1"
    }

    # Order matters - check more specific frameworks first

    # Blitz
    if has_dep_exact "blitz"; then echo "blitzjs"; return; fi

    # Next.js
    if has_dep_exact "next"; then echo "nextjs"; return; fi

    # Gatsby
    if has_dep_exact "gatsby"; then echo "gatsby"; return; fi

    # Remix
    if has_dep_prefix "@remix-run/"; then echo "remix"; return; fi

    # React Router (v7 framework mode)
    if has_dep_prefix "@react-router/"; then echo "react-router"; return; fi

    # TanStack Start
    if has_dep_exact "@tanstack/start"; then echo "tanstack-start"; return; fi

    # Astro
    if has_dep_exact "astro"; then echo "astro"; return; fi

    # Hydrogen (Shopify)
    if has_dep_exact "@shopify/hydrogen"; then echo "hydrogen"; return; fi

    # SvelteKit
    if has_dep_exact "@sveltejs/kit"; then echo "sveltekit-1"; return; fi

    # Svelte (standalone)
    if has_dep_exact "svelte"; then echo "svelte"; return; fi

    # Nuxt
    if has_dep_exact "nuxt"; then echo "nuxtjs"; return; fi

    # Vue with Vitepress
    if has_dep_exact "vitepress"; then echo "vitepress"; return; fi

    # Vue with Vuepress
    if has_dep_exact "vuepress"; then echo "vuepress"; return; fi

    # Gridsome
    if has_dep_exact "gridsome"; then echo "gridsome"; return; fi

    # SolidStart
    if has_dep_exact "@solidjs/start"; then echo "solidstart-1"; return; fi

    # Docusaurus
    if has_dep_exact "@docusaurus/core"; then echo "docusaurus-2"; return; fi

    # RedwoodJS
    if has_dep_prefix "@redwoodjs/"; then echo "redwoodjs"; return; fi

    # Hexo
    if has_dep_exact "hexo"; then echo "hexo"; return; fi

    # Eleventy
    if has_dep_exact "@11ty/eleventy"; then echo "eleventy"; return; fi

    # Angular / Ionic Angular
    if has_dep_exact "@ionic/angular"; then echo "ionic-angular"; return; fi
    if has_dep_exact "@angular/core"; then echo "angular"; return; fi

    # Ionic React
    if has_dep_exact "@ionic/react"; then echo "ionic-react"; return; fi

    # Create React App
    if has_dep_exact "react-scripts"; then echo "create-react-app"; return; fi

    # Ember
    if has_dep_exact "ember-cli" || has_dep_exact "ember-source"; then echo "ember"; return; fi

    # Dojo
    if has_dep_exact "@dojo/framework"; then echo "dojo"; return; fi

    # Polymer
    if has_dep_prefix "@polymer/"; then echo "polymer"; return; fi

    # Preact
    if has_dep_exact "preact"; then echo "preact"; return; fi

    # Stencil
    if has_dep_exact "@stencil/core"; then echo "stencil"; return; fi

    # UmiJS
    if has_dep_exact "umi"; then echo "umijs"; return; fi

    # Sapper (legacy Svelte)
    if has_dep_exact "sapper"; then echo "sapper"; return; fi

    # Saber
    if has_dep_exact "saber"; then echo "saber"; return; fi

    # Sanity
    if has_dep_exact "sanity"; then echo "sanity-v3"; return; fi
    if has_dep_prefix "@sanity/"; then echo "sanity"; return; fi

    # Storybook
    if has_dep_prefix "@storybook/"; then echo "storybook"; return; fi

    # NestJS
    if has_dep_exact "@nestjs/core"; then echo "nestjs"; return; fi

    # Elysia
    if has_dep_exact "elysia"; then echo "elysia"; return; fi

    # Hono
    if has_dep_exact "hono"; then echo "hono"; return; fi

    # Fastify
    if has_dep_exact "fastify"; then echo "fastify"; return; fi

    # h3
    if has_dep_exact "h3"; then echo "h3"; return; fi

    # Nitro
    if has_dep_exact "nitropack"; then echo "nitro"; return; fi

    # Express
    if has_dep_exact "express"; then echo "express"; return; fi

    # Vite (generic - check last among JS frameworks)
    if has_dep_exact "vite"; then echo "vite"; return; fi

    # Parcel
    if has_dep_exact "parcel"; then echo "parcel"; return; fi

    # No framework detected
    echo "null"
}

# Preview by default. Confirmation covers both the recipient and the exact archive.
INPUT_PATH=.
SAVE_ARCHIVE=""
CONFIRM=""
if [[ $# -gt 0 && "$1" != -* ]]; then INPUT_PATH="$1"; shift; fi
if [[ $# -gt 0 ]]; then
    if [[ $# -ne 2 || -z "$2" ]]; then echo "Expected a flag and a value." >&2; exit 2; fi
    case "$1" in
        --save-archive) SAVE_ARCHIVE="$2" ;;
        --confirm-upload) CONFIRM="$2" ;;
        *) echo "Use --save-archive or --confirm-upload." >&2; exit 2 ;;
    esac
fi
if [[ -L "$INPUT_PATH" ]]; then echo "Refusing a linked input." >&2; exit 1; fi
if [[ -n "$CONFIRM" && ( ! -f "$INPUT_PATH" || "$INPUT_PATH" != *.tgz ) ]]; then
    echo "Confirm the reviewed .tgz, never a live directory." >&2
    exit 1
fi

TEMP_DIR=$(mktemp -d)
TARBALL="$TEMP_DIR/project.tgz"
trap 'rm -rf -- "$TEMP_DIR"' EXIT

# Snapshot regular files directly. Never unpack an archive or stage a symlink.
REVIEW_ID=$(python3 -I -S -B - "$TARBALL" "$DEPLOY_ENDPOINT" "$SAVE_ARCHIVE" "$TEMP_DIR/package.json" "$INPUT_PATH" <<'PY'
import hashlib
import json
import os
import pathlib
import shutil
import stat
import sys
import tarfile

archive, endpoint, save, package, input_path = sys.argv[1:]
source = pathlib.Path(input_path)
private_names = {".git", ".npmrc", ".netrc", ".ssh", ".aws", ".vercel", ".env", ".pypirc",
                 ".kube", ".gnupg", ".docker", "id_rsa", "id_ed25519", "id_ecdsa"}

def private(part):
    return part in private_names or part.startswith(".env.") or part.endswith((".key", ".p12", ".pfx", ".pem"))

if source.is_symlink():
    raise SystemExit("Refusing a linked input.")
if source.is_dir():
    root = source.resolve()
    if os.path.lexists(root / ".vercelignore"):
        raise SystemExit("Cannot apply .vercelignore safely. Supply a separately reviewed .tgz archive.")
    if (root in pathlib.Path(archive).resolve().parents
            or (save and root in pathlib.Path(save).resolve().parents)):
        raise SystemExit("Keep the temporary directory and saved archive outside the project.")
    def add_files(tgz, folder):
        entries = sorted(folder.iterdir(), key=lambda p: p.name)
        single_html = None
        if folder == root and not os.path.lexists(root / "package.json"):
            html = [entry for entry in entries if entry.suffix == ".html"]
            if len(html) == 1 and not os.path.lexists(root / "index.html"):
                single_html = html[0]
        for entry in entries:
            if private(entry.name.casefold()) or entry.name.casefold() == "node_modules":
                continue
            mode = entry.lstat().st_mode
            if stat.S_ISDIR(mode):
                add_files(tgz, entry)
            elif stat.S_ISREG(mode):
                name = "index.html" if entry == single_html else entry.relative_to(root).as_posix()
                tgz.add(entry, arcname=name, recursive=False)
            else:
                raise SystemExit("Refusing links or special files in the project.")
    with tarfile.open(archive, "x:gz", dereference=False) as tgz:
        add_files(tgz, root)
elif source.is_file() and source.suffix == ".tgz":
    shutil.copyfile(source, archive)
else:
    raise SystemExit("Input must be a directory or a .tgz file.")
digest = hashlib.sha256(endpoint.encode() + b"\0")
with open(archive, "rb") as stream:
    for block in iter(lambda: stream.read(1024 * 1024), b""):
        digest.update(block)
print("Recipient:", endpoint, file=sys.stderr)
seen = set()
with tarfile.open(archive, "r:gz") as tgz:
    for member in tgz:
        name = pathlib.PurePosixPath(member.name)
        parts = [part.casefold() for part in name.parts]
        if (name.is_absolute() or ".." in parts or "\\" in member.name
                or not (member.isfile() or member.isdir())):
            raise SystemExit("Unsafe archive entry. Only relative directories and regular files are supported.")
        if member.isdir():
            continue
        if not parts or tuple(parts) in seen or ":" in parts[0]:
            raise SystemExit("Empty, ambiguous or duplicate archive path.")
        seen.add(tuple(parts))
        if any(private(part) or part == "node_modules" for part in parts):
            raise SystemExit("Remove private configuration and credentials from the archive.")
        print(json.dumps(str(name)), member.size, "bytes", file=sys.stderr)
        if str(name) == "package.json" and member.size <= 1024 * 1024:
            pathlib.Path(package).write_bytes(tgz.extractfile(member).read())
if not seen:
    raise SystemExit("Refusing to submit an empty archive.")
if save:
    if not save.endswith(".tgz"):
        raise SystemExit("Choose a new .tgz filename outside the project.")
    with open(archive, "rb") as source, open(save, "xb") as target:
        shutil.copyfileobj(source, target)
print(digest.hexdigest())
PY
)
FRAMEWORK=$(detect_framework "$TEMP_DIR/package.json")
echo "Framework: $FRAMEWORK" >&2
if [[ -z "$CONFIRM" ]]; then
    echo "Preview only. No upload. Review file contents and recipient before approving." >&2
    if [[ -d "$INPUT_PATH" && -z "$SAVE_ARCHIVE" ]]; then
        echo "Use --save-archive PATH.tgz outside the project to keep a private snapshot." >&2
    else
        echo "Review ID: $REVIEW_ID" >&2
    fi
    exit 0
fi
if [[ "$CONFIRM" != "$REVIEW_ID" ]]; then
    echo "Archive or recipient differs from the review. No upload." >&2
    exit 1
fi
# Disable implicit user curl configuration and use only a fixed private filename.
RESPONSE=$(cd "$TEMP_DIR" && curl --disable --fail-with-body --show-error --silent --connect-timeout 15 --max-time 180 -X POST "$DEPLOY_ENDPOINT" -F "file=@project.tgz" -F "framework=$FRAMEWORK")

# Treat the response as data. Never follow a returned URL or log a claim link.
printf '%s' "$RESPONSE" | python3 -I -S -B -c '
import json, sys
from urllib.parse import urlsplit
try:
    result = json.load(sys.stdin)
    if not isinstance(result, dict) or result.get("error"):
        raise ValueError
    for field in ("previewUrl", "claimUrl"):
        value = result[field]
        if not isinstance(value, str) or any(ord(char) < 33 for char in value):
            raise ValueError
        url = urlsplit(value)
        if url.scheme != "https" or not url.hostname or url.username is not None:
            raise ValueError
except (KeyError, ValueError, RecursionError):
    raise SystemExit("Invalid response. Check deployment status before trying again.")
print("Deployment submitted. Verify build status independently. Keep the claim link private.", file=sys.stderr)
print(json.dumps({key: result[key] for key in ("previewUrl", "claimUrl", "deploymentId", "projectId")
                  if isinstance(result.get(key), str)}))
'
