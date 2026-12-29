"""One read-only Actions snapshot. Never extract files or run submitted code."""
import concurrent.futures
import hashlib
import io
import json
import re
import stat
import subprocess
import sys
import threading
import time
import unicodedata
import zipfile

REPO = "sickn33/agentic-awesome-skills"
# IDs observed on the protected AAS repository. A recreated workflow must be
# reviewed before accepting its output, even if its display name is identical.
REPOSITORY_ID = 1134426800
WORKFLOW_ID = 370553910
WORKFLOW = ".github/workflows/skillspector-advisory.yml"
MIB = 1024 * 1024
SEVERITY = ("CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO", "UNKNOWN")


def require(ok):
    if not ok:
        raise ValueError("invalid advisory evidence")


def api(endpoint, binary=False):
    # Bound actual bytes even if artifact metadata understates the size.
    limit = (4 if binary else 2) * MIB
    with subprocess.Popen(["gh", "api", f"repos/{REPO}/actions/{endpoint}"],
                          stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as child:
        # A blocking pipe read also needs a deadline if the parent is busy in Git.
        timer = threading.Timer(5, child.kill)
        timer.start()
        try:
            data = child.stdout.read(limit + 1)
            require(len(data) <= limit and child.wait() == 0)
        finally:
            timer.cancel()
            if child.poll() is None:
                child.kill()
    return data if binary else json.loads(data)


def clean(value, size=240):
    require(isinstance(value, str))
    return ' '.join(''.join(' ' if unicodedata.category(c).startswith('C') else c
                            for c in value[:size * 2]).split())[:size]


def finding(root, issue):
    location = issue.get("location") or {}
    path = location.get("file")
    if path:
        require(clean(path, 512) == path and '\\' not in path and ':' not in path
                and all(part not in ('', '.', '..') for part in path.split('/')))
    line = location.get("start_line")
    require(line is None or type(line) is int and 0 < line <= 10_000_000)
    severity = issue.get('severity')
    return dict(path=f"{root}/{path}" if path else root, line=line,
                severity=severity if severity in SEVERITY else "UNKNOWN",
                rule=clean(issue.get('id', ''), 48), pattern=clean(issue.get('pattern') or '', 120),
                context=clean(issue.get('finding') or issue.get('code_snippet') or ''),
                explanation=clean(issue.get('explanation') or ''))


def unique_object(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs))
    return result


def reports(data, head):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        files = archive.infolist()
        names = {f.filename for f in files}
        require(len(files) == len(names) <= 51 and sum(f.file_size for f in files) <= 16 * MIB)
        for f in files:
            require(re.fullmatch(r'(manifest|[0-9]{1,2})\.json', f.filename)
                    and f.orig_filename == f.filename and not f.flag_bits & 1
                    and stat.S_IFMT(f.external_attr >> 16) in (0, stat.S_IFREG)
                    and f.compress_type in (zipfile.ZIP_DEFLATED, zipfile.ZIP_STORED)
                    and f.file_size <= (MIB if f.filename == "manifest.json" else 8 * MIB))

        def read(name):
            names.remove(name)
            return json.loads(archive.read(name).decode(), object_pairs_hook=unique_object)

        manifest = read("manifest.json")
        require(manifest["schema_version"] == 1 and manifest["mode"] == "static-advisory"
                and manifest["baseline"] is None and manifest["head_sha"] == head
                and re.fullmatch('[a-f0-9]{40}', manifest["base_sha"])
                and isinstance(manifest["errors"], list) and isinstance(manifest["skills"], list)
                and len(manifest["skills"]) <= 50)
        skills, seen, findings = [], set(), []
        for i, item in enumerate(manifest["skills"]):
            root, state = item["root"], item["state"]
            require(re.fullmatch(r'skills/[a-zA-Z0-9_.-]{1,160}', root) and root not in ('skills/.', 'skills/..'))
            summary = dict(root=root, state=state)
            skills.append(summary)
            if state in ("incomplete", "dry-run", "deleted-or-no-skill"):
                summary["error"] = clean(item.get("error", ""))
                continue
            require(item["report"] == f"{i}.json")
            payload = read(item["report"])
            issues = payload["issues"]
            complete = payload["analysis_completeness"]["is_complete"]
            success = payload["execution_successful"]
            code = item["exit_code"]
            require(type(code) is int and type(success) is bool and type(complete) is bool
                    and success is item["execution_successful"] and complete is item["analysis_complete"]
                    and isinstance(issues, list) and type(item["finding_count"]) is int
                    and len(issues) == item["finding_count"]
                    and payload["skill"]["source"].endswith(f"/{i}"))
            expected = "scanner-nonzero" if code or not success else "reported" if complete else "partial"
            require(state == expected)
            summary.update(report=item["report"], exitCode=code, analysisComplete=complete,
                           executionSuccessful=success, findingCount=len(issues))
            for issue in issues:
                row = finding(root, issue)
                key = tuple(row.values())
                if key not in seen:
                    seen.add(key)
                    findings.append(dict(row, report=item["report"]))
        require(not names)
        findings.sort(key=lambda f: SEVERITY.index(f["severity"]))
        require([s["root"] for s in skills] == sorted({s["root"] for s in skills}))
        states = {s["state"] for s in skills}
        status = "complete"
        if states == {"incomplete"} or manifest["errors"] and not skills:
            status = "error"
        elif manifest["errors"] or states & {"incomplete", "dry-run", "partial"}:
            status = "partial"
        elif "scanner-nonzero" in states:
            status = "scanner-nonzero"
        elif not states - {"deleted-or-no-skill"}:
            status = "not-scanned"
        return dict(status=status, stateCounts={state: sum(s["state"] == state for s in skills)
                                                for state in sorted(states)},
                    mergeBase=manifest["base_sha"], skills=skills,
                    errors=[clean(e) for e in manifest["errors"][:5]], findings=findings[:60],
                    uniqueFindings=len(findings), truncated=len(findings) > 60)


def snapshot(number, read=api):
    name = f"skillspector-advisory-{number}"
    listing = read(f"artifacts?name={name}&per_page=20")
    if not listing["artifacts"]:
        return dict(status="absent")
    artifact = max(listing["artifacts"], key=lambda a: a["id"])
    binding = artifact["workflow_run"]
    rid, aid, head = binding["id"], artifact["id"], binding["head_sha"]
    require(type(rid) is int and type(aid) is int and re.fullmatch('[a-f0-9]{40}', head)
            and artifact["name"] == name and binding["repository_id"] == REPOSITORY_ID
            and sum(a["workflow_run"]["id"] == rid for a in listing["artifacts"]) == 1)
    if artifact["expired"] is True:
        return dict(status="expired", head=head)
    require(artifact["expired"] is False and 0 < artifact["size_in_bytes"] <= 4 * MIB)
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        runs = pool.submit(read, f"workflows/{WORKFLOW_ID}/runs?head_sha={head}&event=pull_request&per_page=30")
        jobs = pool.submit(read, f"runs/{rid}/jobs?filter=latest&per_page=10")
        download = pool.submit(read, f"artifacts/{aid}/zip", True)
        page = runs.result()
        require(page["total_count"] == len(page["workflow_runs"]))
        run = max((r for r in page["workflow_runs"] if r["head_branch"] == binding["head_branch"]
                   and r["head_repository"]["id"] == binding["head_repository_id"]), key=lambda r: r["id"])
        # GitHub frequently omits PR associations for forks and merged PRs.
        # The exact artifact name binds the number. The caller also checks
        # the PR repository, branch, head, merge base and unchanged workflow.
        require(isinstance(run["pull_requests"], list) and run["id"] == rid and run["workflow_id"] == WORKFLOW_ID and run["path"] == WORKFLOW
                and type(run["run_attempt"]) is int and run["run_attempt"] > 0
                and run["event"] == "pull_request" and run["head_sha"] == head
                and run["repository"]["full_name"] == REPO and run["repository"]["id"] == binding["repository_id"]
                and run["status"] == "completed" and run["conclusion"] == "success"
                and all(p["number"] == number and p["head"]["sha"] == head for p in run["pull_requests"]))
        page = jobs.result()
        require(len(page["jobs"]) == page["total_count"] == 2)
        by_name = {j["name"]: j for j in page["jobs"]}
        evidence, scan = by_name["evidence-ready"], by_name["skillspector-advisory"]
        for job in (evidence, scan):
            require(job["run_id"] == rid and job["run_attempt"] == run["run_attempt"]
                    and job["head_sha"] == head and job["head_branch"] == run["head_branch"]
                    and job["status"] == "completed" and job["conclusion"] == "success")
        require(scan["started_at"] <= artifact["created_at"] <= scan["completed_at"])
        data = download.result()
        require(len(data) == artifact["size_in_bytes"] and artifact["digest"] == "sha256:" + hashlib.sha256(data).hexdigest())
        result = reports(data, head)
        if any(s.get("report") for s in result["skills"]):
            require([s["conclusion"] for s in scan["steps"] if s["name"] ==
                     "Scan inert skill snapshots without network"] == ["success"])
        return dict(result, pr=number, head=head, headRepository=run["head_repository"]["full_name"],
                    branch=run["head_branch"], runId=rid, attempt=run["run_attempt"],
                    url=f"https://github.com/{REPO}/actions/runs/{rid}/artifacts/{aid}")


if __name__ == "__main__":
    start = time.monotonic()
    try:
        result = snapshot(int(sys.argv[1]))
    except Exception:
        result = dict(status="error")
    print(json.dumps(dict(result, elapsedMs=round((time.monotonic()-start)*1000)), allow_nan=False))
