"""Private, opt-in advisory history. No Exa key or paid database fallback."""
import hashlib
import http.client
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import urllib.parse
import zipfile

HOME = Path.home() / ".local/share/aas-maintenance"
REPO = "sickn33/agentic-awesome-skills"
SOURCES = {
    "exa-radar": ("radar-report.json", ("discovery", "docsDrift", "security", "seo")),
    "upstream-monitor": ("triage-queue.json", ("queue", "held", "anomalies")),
}
ID = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,149}")


def skill_path(value):
    return isinstance(value, str) and len(value) <= 500 and all(
        ID.fullmatch(part) for part in value.split("/"))


def require(ok):
    if not ok:
        raise ValueError("Unverified maintenance evidence")


def gh(path):
    return subprocess.check_output(["gh", "api", "--hostname", "github.com",
                                    f"repos/{REPO}/actions/{path}"], timeout=30,
                                   stderr=subprocess.DEVNULL)


def normalize(source, report):
    telemetry = report["telemetry"]
    require(telemetry["exaEnabled"] is True)
    rows = []
    for section in SOURCES[source][1]:
        require(isinstance(report[section], list))
        for index, item in enumerate(report[section]):
            skills = sorted({s for s in item.get("skillIds", []) if skill_path(s)})
            # Keep stable identifiers and artifact offsets, never raw external text.
            identity = [section, item.get("fingerprint") or item["url"],
                        item.get("package"), item.get("kind"), item.get("technologies")]
            digest = hashlib.sha256(json.dumps(identity, sort_keys=True).encode()).hexdigest()
            priority = str(item.get("priority", "")).removeprefix("P")
            rows.append(dict(section=section, index=index, key=digest, skills=skills,
                             priority=int(priority) if priority in ("0", "1", "2", "3") else None))
    require(len(rows) <= 10000 and len(json.dumps(rows)) <= 2000000)
    return rows


def artifact(source, run):
    rid = run["id"]
    require(type(rid) is int and run["head_repository"]["full_name"] == REPO
            and run["head_branch"] == "main" and run["conclusion"] == "success"
            and run["event"] in ("schedule", "workflow_dispatch")
            and run["path"] == f".github/workflows/{source}.yml"
            and re.fullmatch("[0-9a-f]{40}", run["head_sha"]))
    prefix = "exa-radar" if source == "exa-radar" else "upstream-weekly"
    matches = [a for a in json.loads(gh(f"runs/{rid}/artifacts"))["artifacts"]
               if a["name"] == f"{prefix}-{rid}" and not a["expired"]]
    require(len(matches) == 1)
    meta = matches[0]
    require(type(meta["id"]) is int and 0 < meta["size_in_bytes"] <= 8000000
            and meta["workflow_run"]["head_sha"] == run["head_sha"])
    raw = gh(f'artifacts/{meta["id"]}/zip')
    require("sha256:" + hashlib.sha256(raw).hexdigest() == meta["digest"])
    name = SOURCES[source][0]
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        require(archive.namelist().count(name) == 1 and archive.getinfo(name).file_size <= 8000000)
        report = json.loads(archive.read(name))
    return dict(source=source, run=rid, sha=run["head_sha"], digest=meta["digest"],
                observed=run["created_at"], findings=normalize(source, report))


def free_project(project, org, organizations, target):
    require(target["id"] == project and target["org_id"] == org
            and target["name"] == "aas-maintenance-evidence"
            and [o["plan"] for o in organizations if o["id"] == org] in (["free_extended"], ["free"]))


def connect(cfg):
    project, org = cfg["project"], cfg["organization"]
    require(ID.fullmatch(project) and ID.fullmatch(org))
    def neon(*args):
        return subprocess.check_output([cfg["cli"], *args, "--config-dir", cfg["config"],
                                        "--profile", cfg["profile"]], cwd=HOME, timeout=25,
                                       stderr=subprocess.DEVNULL, text=True).strip()
    target = json.loads(neon("api", "/projects/" + project))["project"]
    orgs = json.loads(neon("api", "/users/me/organizations"))["organizations"]
    free_project(project, org, orgs, target)
    url = neon("connection-string", "--project-id", project, "--database-name", "neondb")
    parsed = urllib.parse.urlsplit(url)
    require(parsed.scheme == "postgresql" and parsed.hostname == cfg["host"]
            and parsed.path == "/neondb" and parsed.username == "neondb_owner"
            and re.fullmatch(r"ep-[a-z0-9-]+\.c-\d+\.eu-central-1\.aws\.neon\.tech", parsed.hostname))
    host = "api." + parsed.hostname.split(".", 1)[1]

    def sql(query, params=()):
        db = http.client.HTTPSConnection(host, timeout=25)
        try:
            db.request("POST", "/sql", json.dumps(dict(query=query, params=params)),
                       {"Content-Type": "application/json", "Neon-Connection-String": url})
            reply = db.getresponse()
            if reply.status != 200:
                raise RuntimeError(f"Neon HTTP {reply.status}")
            return json.loads(reply.read(8000000))["rows"]
        finally:
            db.close()
    return sql


def sync():
    cfg = json.loads((HOME / "config.json").read_text())
    sql = connect(cfg)
    sql("""CREATE TABLE IF NOT EXISTS public.aas_monitor_history (
           run bigint PRIMARY KEY, source text NOT NULL, sha text NOT NULL,
           observed timestamptz NOT NULL, digest text NOT NULL, findings jsonb NOT NULL)""")
    known = {int(r["run"]) for r in sql("SELECT run FROM public.aas_monitor_history")}
    for source in SOURCES:
        listing = json.loads(gh(f"workflows/{source}.yml/runs?branch=main&status=success&per_page=5"))
        for run in listing["workflow_runs"]:
            if run["id"] in known or run["run_attempt"] != 1:
                continue
            try:
                entry = artifact(source, run)
            except (ValueError, KeyError, TypeError, zipfile.BadZipFile):
                print("Skipped incomplete, disabled or unverifiable report", run["id"], file=sys.stderr)
                continue
            sql("""INSERT INTO public.aas_monitor_history(run,source,sha,observed,digest,findings)
                   VALUES ($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT (run) DO NOTHING""",
                [entry[k] for k in ("run", "source", "sha", "observed", "digest")]
                + [json.dumps(entry["findings"])])
    sql("DELETE FROM public.aas_monitor_history WHERE observed < now() - interval '365 days'")
    latest = sql("""WITH ranked AS (
        SELECT *, row_number() OVER (PARTITION BY source ORDER BY observed DESC, run DESC) AS rn
        FROM public.aas_monitor_history WHERE observed >= now() - interval '14 days'
    ), frequency AS (
        SELECT f->>'key' AS key, count(DISTINCT h.run) AS times
        FROM public.aas_monitor_history h, jsonb_array_elements(h.findings) f GROUP BY 1
    )
    SELECT r.source,r.run::text,r.sha,to_char(r.observed AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS observed,
      COALESCE((SELECT jsonb_agg(f || jsonb_build_object('observations',frequency.times))
                FROM jsonb_array_elements(r.findings) f
                JOIN frequency ON frequency.key = f->>'key'), '[]'::jsonb) AS findings
    FROM ranked r WHERE rn=1 ORDER BY r.source""")
    require({r["source"] for r in latest} == set(SOURCES))
    with tempfile.NamedTemporaryFile(mode="w", dir=HOME, delete=False) as out:
        json.dump(latest, out)
    os.replace(out.name, HOME / "latest.json")
    for row in latest:
        print(row["source"], row["run"], len(row["findings"]), "advisory findings")


if __name__ == "__main__":
    try:
        sync()
    except Exception as error:
        print("Evidence refresh unavailable:", type(error).__name__, file=sys.stderr)
        sys.exit(1)
