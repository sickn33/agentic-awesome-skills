"""Private advisory history on the same verified free project as monitor evidence."""
import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from maintenance_evidence import HOME, connect, require

SOURCES = ("codeRabbit", "skillSpector", "chainguard")
REASONS = {
    "false_positive": {"license_text", "quoted_example", "guardrail", "unreachable", "wrong_scope"},
    "confirmed": {"reproduced", "source_verified", "fixed"},
    "reopen": {"changed_context", "needs_review", "correction"},
}


def digest(value):
    return hashlib.sha256(json.dumps(value, separators=(",", ":"), ensure_ascii=False).encode()).hexdigest()


def validate(row):
    require(set(row) == {"pr", "base", "head", "scans", "items"})
    require(type(row["pr"]) is int and 0 < row["pr"] < 2**31)
    for field in ("base", "head"):
        require(re.fullmatch("[a-f0-9]{40}", row[field]))
    require([s["source"] for s in row["scans"]] == list(SOURCES))
    for scan in row["scans"]:
        require(set(scan) == {"source", "status", "count", "summaries"})
        require(re.fullmatch("[a-z-]{1,32}", scan["status"]))
        require(all(type(scan[k]) is int and 0 <= scan[k] <= 10000 for k in ("count", "summaries")))
    require(isinstance(row["items"], list) and len(row["items"]) <= 2000)
    for item in row["items"]:
        require(set(item) == {"source", "line", "path", "key", "id"})
        require(item["source"] in SOURCES and type(item["line"]) is int and 0 <= item["line"] < 2**31)
        require(re.fullmatch("[a-zA-Z0-9_.@+/-]{1,500}", item["path"]))
        require(not set(item["path"].split("/")) & {"", ".", ".."})
        require(re.fullmatch("[a-f0-9]{64}", item["key"]))
        require(item["id"] == digest([row["pr"], row["head"], row["base"], item["key"]]))


def private(path, limit):
    st = path.lstat()
    require(not path.is_symlink() and path.is_file() and st.st_uid == os.getuid()
            and not st.st_mode & 0o077 and st.st_size <= limit)
    return path.read_bytes()


def sync(sql, args):
    sql("""CREATE TABLE IF NOT EXISTS public.aas_review_snapshots(
        hash text PRIMARY KEY, observed timestamptz NOT NULL DEFAULT now(), data jsonb NOT NULL)""")
    sql("""CREATE TABLE IF NOT EXISTS public.aas_review_decisions(
        seq bigserial PRIMARY KEY, decided timestamptz NOT NULL DEFAULT now(),
        observation text NOT NULL, previous bigint NOT NULL, verdict text NOT NULL,
        reason text NOT NULL, UNIQUE(observation,previous))""")
    skipped = 0
    batch = []
    for path in sorted(HOME.glob("review-*.pending"))[:100]:
        try:
            raw = private(path, 1024 * 1024)
            row = json.loads(raw)
            validate(row)
            require(path.name == "review-" + digest(row) + ".pending")
            batch.append((path, row))
        except (ValueError, KeyError, TypeError, OSError):
            skipped += 1
    if batch:
        values = [dict(hash=digest(row), data=row) for _, row in batch]
        sql("""INSERT INTO public.aas_review_snapshots(hash,data)
            SELECT x->>'hash',x->'data' FROM jsonb_array_elements($1::jsonb) x
            ON CONFLICT (hash) DO UPDATE SET observed=now()""", [json.dumps(values)])
        for path, _ in batch:
            path.unlink(missing_ok=True)
    if args.command == "decide":
        require(re.fullmatch("[a-f0-9]{64}", args.id) and args.reason in REASONS[args.verdict])
        require(args.previous >= 0)
        changed = sql("""INSERT INTO public.aas_review_decisions(observation,previous,verdict,reason)
            SELECT $1::text,$2::bigint,$3::text,$4::text
            WHERE EXISTS (SELECT 1 FROM public.aas_review_snapshots s
              WHERE s.data->'items' @> jsonb_build_array(jsonb_build_object('id',$1::text)))
            AND $2::bigint = COALESCE((SELECT max(seq) FROM public.aas_review_decisions WHERE observation=$1),0)
            ON CONFLICT DO NOTHING RETURNING seq""", [args.id, args.previous, args.verdict, args.reason])
        require(len(changed) == 1)
    scans = sql("""SELECT observed, data FROM public.aas_review_snapshots
        ORDER BY observed DESC,hash LIMIT 300""")
    decisions = sql("""SELECT d.seq::text AS revision, d.decided, d.verdict, d.reason,
        evidence.item->>'key' AS key,evidence.item->>'source' AS source,
        evidence.item->>'path' AS path, evidence.item->'line' AS line,
        evidence.data->'pr' AS pr,evidence.data->>'head' AS head,d.observation AS id
        FROM (SELECT * FROM public.aas_review_decisions ORDER BY seq DESC LIMIT 2000) d
        JOIN LATERAL (SELECT s.data,item FROM public.aas_review_snapshots s,
        jsonb_array_elements(s.data->'items') item WHERE item->>'id'=d.observation LIMIT 1)
        evidence ON true ORDER BY d.seq""")
    for record in scans:
        validate(record["data"])
    output = dict(updated=dt.datetime.now(dt.timezone.utc).isoformat(), snapshots=scans, decisions=decisions)
    with tempfile.NamedTemporaryFile(mode="w", dir=HOME, delete=False) as out:
        json.dump(output, out)
    os.replace(out.name, HOME / "review-memory.json")
    print(json.dumps(dict(processed=len(batch), skipped=skipped, snapshots=len(scans), decisions=len(decisions))))


def main():
    import fcntl
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["sync", "decide"])
    parser.add_argument("--id")
    parser.add_argument("--verdict", choices=list(REASONS))
    parser.add_argument("--reason")
    parser.add_argument("--previous", type=int)
    args = parser.parse_args()
    require(not HOME.is_symlink() and HOME.stat().st_uid == os.getuid() and not HOME.stat().st_mode & 0o077)
    private(HOME / "reviews.enabled", 64)
    with (HOME / "reviews.enabled").open("rb") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        sync(connect(json.loads(private(HOME / "config.json", 16384))), args)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("Review memory unavailable or stale decision:", type(error).__name__, file=sys.stderr)
        sys.exit(1)
