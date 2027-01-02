#!/usr/bin/env python3
"""Sorts app reviews into topics, with counts and quotes that are checked instead of believed.

    python3 topics.py split reviews.json     numbers the reviews and writes them to app-reviews/part-1.txt, part-2.txt ...
                                             (read every part, then write app-reviews/topics.txt)
    python3 topics.py check                  counts the topics, compares every quote, says which reviews are missing
    python3 topics.py check --by version,month    the same and the shares per app version, month, country or stars

Reads the CSV or JSON of export_reviews.py, answers of App Store Connect's API, Google Play's monthly review files and the
exports of most review tools. Python 3.9 or newer, nothing to install, no network.
"""
import argparse
import csv
import datetime as dt
import io
import json
import os
import re
import sys
import textwrap

FOLDER, NUMBERED = "app-reviews", "numbered.json"
PART = 24000  # characters per part, so that an agent can read a part in one go
# The names of the columns in the files mentioned above. If a file has several, the first name here wins.
NAMES = {
    "text": "reviewtext reviewbody reviewcontent review reviews body content text comment comments message feedback description",
    "title": "reviewtitle title subject headline",
    "stars": "starrating reviewrating stars rating score star ratingvalue",
    "version": "appversionname appversion reviewversion versionname applicationversion version",
    "date": "reviewlastupdatedateandtime reviewsubmitdateandtime reviewdate date createddate createdat created reviewedat publishedat "
            "updatedat updated submissiondate lastmodified datetime at time",
    "country": "territory country storefront store reviewerlanguage language",
    "answer": "response developerreplytext developerresponse reply replytext responsebody",
}
KEY = re.compile(r"(^|[\s>*`_#-])(NO TOPIC|TOPIC|KIND|REVIEWS|QUOTE\s*#?\s*\d+)\**\s*:\**")
KINDS = {"problem": "Problems", "wish": "Wishes", "praise": "Praise"}


# ---------- reading a file ----------

def decode(b):
    """Google Play's files are UTF-16; old spreadsheets save Windows letters."""
    for mark, code in ((b"\xff\xfe", "utf-16"), (b"\xfe\xff", "utf-16"), (b"\xef\xbb\xbf", "utf-8-sig")):
        if b.startswith(mark):
            return b.decode(code, "replace")
    for side, code in ((1, "utf-16-le"), (0, "utf-16-be")):
        if b[side:400:2].count(0) > len(b[:400]) / 4:
            return b.decode(code, "replace")
    try:
        return b.decode("utf-8")
    except UnicodeDecodeError:
        return b.decode("cp1252", "replace")


def table(text):
    """Column names and rows of a JSON list or a CSV, whose separator is the one the first row uses most."""
    if text.lstrip()[:1] in ("[", "{"):
        try:
            d = json.loads(text)
        except ValueError:
            sys.exit("This file starts like JSON, but it isn't complete.")
        if isinstance(d, dict):
            d = next((v for v in d.values() if isinstance(v, list)), [])
        items = [{**x, **x["attributes"]} if isinstance(x.get("attributes"), dict) else x for x in d if isinstance(x, dict)]
        head = list(dict.fromkeys(k for x in items for k in x))
        return head, [[x.get(k) for k in head] for x in items]
    first = re.sub(r'"[^"]*"', "", text.lstrip("\r\n").split("\n", 1)[0])
    csv.field_size_limit(10 ** 8)
    rows = [r for r in csv.reader(io.StringIO(text), delimiter=max(",;\t", key=first.count)) if any(c.strip() for c in r)]
    return (rows[0], rows[1:]) if rows else ([], [])


def star(s):
    """5 · "5.0" · "4 stars" · "★★☆☆☆" -> 1 to 5"""
    full = s.count("★")
    if 0 < full <= 5 and not re.search(r"\d", s):
        return full
    m = re.match(r"\s*([1-5])(?:[.,]0+)?\s*(?:★|\*|stars?|/\s*5)?\s*$", s, re.I)
    return int(m[1]) if m else None


def days(values):
    """Dates as 2026-12-31. 03/04/2026 can be read in two ways, so the whole column decides."""
    parts = [re.match(r"\s*(\d{1,2})([./-])(\d{1,2})\2(\d{4})", s) for s in values]
    day_first = any(p and (int(p[1]) > 12 or p[2] == ".") for p in parts) and not any(p and int(p[3]) > 12 for p in parts)
    out = []
    for s, p in zip(values, parts):
        try:
            if p:
                a, b = int(p[1]), int(p[3])
                out.append(dt.date(int(p[4]), b if day_first else a, a if day_first else b).isoformat())
            elif re.match(r"\s*\d{13}\s*$", s):
                out.append(dt.datetime.fromtimestamp(int(s) / 1000, dt.timezone.utc).date().isoformat())
            elif re.match(r"\s*\d{4}-\d\d-\d\dT[\d:.]+[+-]\d\d:\d\d\s*$", s):
                out.append(dt.datetime.fromisoformat(s.strip()).astimezone(dt.timezone.utc).date().isoformat())
            else:
                m = re.match(r"\s*(\d{4}-\d\d-\d\d)", s)
                out.append(dt.date.fromisoformat(m[1]).isoformat() if m else written(s))
        except (ValueError, OverflowError, OSError):
            out.append("")
    return out


def written(s):
    """Dec 31, 2026 · 31 December 2026"""
    for a, b in ((r"([A-Za-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})", "{0} {1} {2}"), (r"(\d{1,2})\.? ([A-Za-z]{3})[a-z]*\.? (\d{4})", "{1} {0} {2}")):
        m = re.search(a, s)
        if m:
            return dt.datetime.strptime(b.format(*m.groups()), "%b %d %Y").date().isoformat()
    return ""


def read(file):
    try:
        with open(file, "rb") as f:
            head, rows = table(decode(f.read()).lstrip("\ufeff"))
    except OSError as e:
        sys.exit(f"Can't read {file}: {e.strerror}")
    plain = [re.sub(r"[^a-z]", "", str(h).lower()) for h in head]
    at = {k: next((plain.index(n) for n in names.split() if n in plain), None) for k, names in NAMES.items()}
    if at["text"] is None and at["title"] is None:
        sys.exit("No column with the review text. The file has: " + ", ".join(str(h) for h in head[:15]) + ". Name that column 'review'.")

    def get(r, k):
        v = r[at[k]] if at[k] is not None and at[k] < len(r) else None
        v = "" if v is None else json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else str(v)
        v = " ".join(v.split())
        return v[1:] if re.match(r"'[=+\-@]", v) else v  # the apostrophe that keeps spreadsheets from running a review

    dates = days([get(r, "date") for r in rows])
    found = [{"stars": star(get(r, "stars")), "version": get(r, "version"), "date": d, "country": get(r, "country"), "title": get(r, "title"),
              "text": get(r, "text"), "answered": bool(get(r, "answer"))} for r, d in zip(rows, dates)]
    return [{"n": i, **r} for i, r in enumerate((r for r in found if r["title"] or r["text"]), 1)], at["answer"] is not None


# ---------- split ----------

def words(r):
    return " — ".join(x for x in (r["title"], r["text"]) if x)


def split(a):
    rs, answers = read(a.file)
    everything = len(rs)
    if a.stars:
        wanted = {int(x) for x in re.findall(r"[1-5]", a.stars)}
        rs = [r for r in rs if r["stars"] in wanted]
    for option, column in (("version", "version"), ("country", "country")):
        if getattr(a, option):
            wanted = {x.strip().lower() for x in getattr(a, option).split(",")}
            rs = [r for r in rs if r[column].lower() in wanted]
    if a.since or a.until:
        rs = [r for r in rs if r["date"] and (a.since or "") <= r["date"] <= (a.until or "9999")]
    if a.unanswered:
        if not answers:
            sys.exit("This file doesn't say which reviews were answered.")
        rs = [r for r in rs if not r["answered"]]
    if a.newest and len(rs) > a.newest:
        rs = sorted(sorted(rs, key=lambda r: r["date"], reverse=True)[:a.newest], key=lambda r: r["n"])
    if not rs:
        sys.exit(f"None of the {everything:,} reviews fits.")
    if os.path.exists(os.path.join(a.out, NUMBERED)):
        sys.exit(f"{a.out}/ holds an earlier run. Choose another folder with --out.")
    has = {k: any(r[k] for r in rs) for k in ("stars", "version", "date", "country")}
    form = " | ".join(["number"] + [k for k in has if has[k]] + ["title — text"])
    parts, size = [[]], 0
    for r in rs:
        line = " | ".join([str(r["n"])] + [(f"{r[k]}★" if k == "stars" and r[k] else str(r[k] or "-")) for k in has if has[k]] + [words(r)])
        line = "\n".join(textwrap.wrap(line, 1000, subsequent_indent="  ", break_long_words=False, break_on_hyphens=False))
        if size + len(line) > PART and parts[-1]:
            parts.append([])
            size = 0
        parts[-1].append(line)
        size += len(line) + 1
    os.makedirs(a.out, exist_ok=True)
    with open(os.path.join(a.out, ".gitignore"), "w") as f:
        f.write("*\n")  # customers' texts don't belong in the repository
    for i, lines in enumerate(parts, 1):
        with open(os.path.join(a.out, f"part-{i}.txt"), "w", encoding="utf-8") as f:
            f.write(f"{form}\n\n" + "\n".join(lines) + "\n")
    with open(os.path.join(a.out, NUMBERED), "w", encoding="utf-8") as f:
        json.dump(rs, f, ensure_ascii=False, indent=0)
    print(f"{summary(rs)}{f' (of {everything:,} in the file)' if everything > len(rs) else ''}")
    print(f"-> {a.out}/part-1.txt" + (f" to part-{len(parts)}.txt" if len(parts) > 1 else "") + f". Next: tell the person what you are going to read, read every part, write {a.out}/topics.txt, run check.")
    if len(parts) > 12:
        print(f"{len(parts)} parts are a lot to read. --newest 1000, --since or --stars 1,2,3 makes it less.")


def summary(rs):
    dates, stars = sorted(r["date"] for r in rs if r["date"]), [r["stars"] for r in rs if r["stars"]]
    return ", ".join(x for x in (f"{len(rs):,} review{'s' * (len(rs) != 1)}", f"{dates[0]} to {dates[-1]}" if dates else "",
                                 f"{average(stars)} on average" if stars else "") if x)


# ---------- check ----------

def percent(part, of):
    """12.5 is 13, as people round it. Python's own rounding makes it 12."""
    return f"{int(100 * part / of + 0.5)} %"


def average(stars):
    return f"{int(10 * sum(stars) / len(stars) + 0.5) / 10:.1f}★" if stars else ""


def same(s):
    """Typographic signs and line breaks may differ between a review and its quote, words may not."""
    for a, b in (("’‘`´", "'"), ("“”„«»", '"')):
        s = re.sub(f"[{a}]", b, s)
    return " ".join(s.replace("…", "...").split()).lower()


def contains(text, quote):
    """Is the quote in the text? "..." stands for words left out."""
    parts, at = [p.strip(" .,;:!?") for p in quote.split("...")], 0
    parts = [p for p in parts if len(p) > 2]
    for p in parts:
        i = text.find(p, at)
        if i < 0:
            return False
        at = i + len(p)
    return bool(parts)


def numbers(s):
    out = []
    for m in re.finditer(r"(\d+)(?:\s*[-–]\s*#?(\d+))?", s):
        a, b = int(m[1]), int(m[2] or m[1])
        out += range(a, b + 1) if 0 <= b - a < 500 else (a, b)
    return out


def parse(answer, rs):
    """The topics of topics.txt. The same title twice is one topic, so additions can be written below."""
    by, text = {r["n"]: r for r in rs}, {r["n"]: same(words(r)) for r in rs}
    topics, none, unknown, wrong, now = [], set(), set(), [], None
    marks = list(KEY.finditer(answer))
    for i, m in enumerate(marks):
        key, value = m[2], re.sub(r"```\w*", "", answer[m.end():marks[i + 1].start() if i + 1 < len(marks) else None]).strip()
        if key == "TOPIC":
            title = value.split("\n")[0].strip(" \"“”*`") or "Untitled"
            now = next((t for t in topics if same(t["title"]) == same(title)), None)
            if not now:
                now = {"title": title, "kind": "problem", "ids": set(), "quotes": []}
                topics.append(now)
        elif key == "NO TOPIC":
            now = None
            for n in numbers(re.split(r"\n\s*\n|\n(?=\D)", value)[0]):
                (none if n in by else unknown).add(n)
        elif now and key == "KIND":
            if not now["ids"]:
                now["kind"] = "praise" if re.search("prais|lik", value, re.I) else "wish" if re.search("wish|request|idea", value, re.I) else "problem"
        elif now and key == "REVIEWS":
            for n in numbers(re.split(r"\n\s*\n", value)[0]):
                (now["ids"] if n in by else unknown).add(n)
        elif now:
            n, q = int(re.sub(r"\D", "", key)), " ".join(re.split(r"\n\s*\n", value)[0].split()).strip(" \"“”„'‘’*`")
            if not q or any(same(q) == same(x["text"]) for x in now["quotes"]):
                continue
            if contains(text.get(n, ""), same(q)):
                now["quotes"].append({"n": n, "text": q})
            else:
                other = next((r["n"] for r in rs if contains(text[r["n"]], same(q))), None)
                wrong.append(f"“{q[:90]}” is in review {other}, not in {n}" if other else f"“{q[:90]}” isn't word for word in review {n}")
    return [t for t in topics if t["ids"]], none, sorted(unknown), wrong


def notes(t, rs, by):
    """What a count alone doesn't say: nearly all on one version, or first seen late in the period."""
    mine, out = [by[n] for n in t["ids"]], []
    versions, total = [r["version"] for r in mine if r["version"]], [r["version"] for r in rs]
    if len(mine) >= 4 and versions:
        v = max(sorted(set(versions)), key=versions.count)
        on = versions.count(v)
        if on >= 0.8 * len(mine) and total.count(v) < 0.6 * len(rs):
            out.append(f"all on version {v}" if on == len(mine) else f"{on} of {len(mine)} on version {v}")
    dates, all_dates = sorted(r["date"] for r in mine if r["date"]), sorted(r["date"] for r in rs if r["date"])
    if len(dates) >= 4:
        a, b, c = (dt.date.fromisoformat(x).toordinal() for x in (all_dates[0], all_dates[-1], dates[0]))
        if c > (a + b) / 2:
            out.append(f"first on {dates[0]}")
    return ", ".join(out)


def grid(head, rows):
    cell = lambda s: str(s).replace("|", "\\|")
    return "\n".join("| " + " | ".join(cell(c) for c in r) + " |" for r in ([head, ["---"] * len(head)] + rows))


def check(a):
    try:
        with open(os.path.join(a.folder, NUMBERED), encoding="utf-8") as f:
            rs = json.load(f)
    except OSError:
        sys.exit(f"{a.folder}/ has no numbered reviews yet. Start with: topics.py split <file>")
    try:
        with open(os.path.join(a.folder, "topics.txt"), encoding="utf-8") as f:
            topics, none, unknown, wrong = parse(f.read(), rs)
    except OSError:
        sys.exit(f"Write the topics to {a.folder}/topics.txt first.")
    if not topics:
        sys.exit("No topics in the form TOPIC: / KIND: / REVIEWS: / QUOTE <number>: found in topics.txt.")
    by = {r["n"]: r for r in rs}
    topics.sort(key=lambda t: (list(KINDS).index(t["kind"]), -len(t["ids"])))
    left = sorted(set(by) - none - set().union(*(t["ids"] for t in topics)))
    print(f"{summary(rs)}. {len(none) + len(left)} in no topic.\n")
    for kind, name in KINDS.items():
        rows = []
        for t in (t for t in topics if t["kind"] == kind):
            stars = [by[n]["stars"] for n in t["ids"] if by[n]["stars"]]
            rows.append([t["title"], len(t["ids"]), percent(len(t["ids"]), len(rs)) if 100 * len(t["ids"]) >= len(rs) else "<1 %", average(stars), notes(t, rs, by)])
        if rows:
            print(f"**{name}**\n\n" + grid(["Topic", "Reviews", "Share", "Stars", "Worth knowing"], rows) + "\n")
    for what in a.by:
        show(what, topics, rs, by)
    print("**Quotes**\n")
    for t in topics:
        for q in t["quotes"][:3]:
            r = by[q["n"]]
            about = [f"no. {r['n']}", f"{r['stars']}★" if r["stars"] else "", r["version"], r["country"], r["date"]]
            print(f"- {t['title']}: “{q['text']}” ({', '.join(x for x in about if x)})")
    todo = [f"In no topic and not under NO TOPIC: {'reviews' if len(left) > 1 else 'review'} {', '.join(map(str, left))}" if left else "",
            f"There is no review {', '.join(map(str, unknown))}" if unknown else "", *wrong]
    if any(todo):
        print("\nTO CORRECT in topics.txt before you report anything (additions go below, the same TOPIC title continues the topic):")
        print("\n".join(f"- {x}" for x in todo if x))
        sys.exit(1)
    print("\nAll reviews are sorted and all quotes are word for word in their reviews. The person can't see these tables, so their answer has to hold the numbers and quotes.")


def show(what, topics, rs, by):
    """A count needs the number of reviews it comes from: 12 of 80 on one version can be worse than 20 of 400 on another."""
    value = {"month": lambda r: r["date"][:7], "stars": lambda r: f"{r['stars']}★" if r["stars"] else ""}.get(what, lambda r: r[what])
    total = {}
    for r in rs:
        total[value(r)] = total.get(value(r), 0) + 1
    total.pop("", None)
    if not total:
        print(f"The file has no {what} for its reviews.\n")
        return
    order = lambda v: [int(x) if x.isdigit() else -1 for x in re.split(r"\D+", v)] + [v]
    keys = sorted(total, key=order if what == "version" else str) if what in ("version", "month", "stars") else sorted(total, key=lambda v: -total[v])
    keys = keys[-8:] if what in ("version", "month") else keys[:8]
    print(f"**By {what}** (share of the reviews of that {what})\n")
    stars = {k: [r["stars"] for r in rs if r["stars"] and value(r) == k] for k in keys}
    about = [["(average stars)"] + [average(stars[k]) for k in keys],
             ["(1 and 2 stars)"] + [percent(sum(x < 3 for x in stars[k]), len(stars[k])) if stars[k] else "" for k in keys]]
    print(grid(["Topic"] + [f"{k} ({total[k]})" for k in keys], (about if any(stars.values()) and what != "stars" else []) + [[t["title"]] + [(lambda n: f"{n} · {percent(n, total[k])}" if n else "–")(
        sum(value(by[n]) == k for n in t["ids"])) for k in keys] for t in topics]) + "\n")


def several(text):
    names = [x.strip().lower() for x in text.split(",") if x.strip()]
    if not set(names) <= {"version", "month", "country", "stars"}:
        raise argparse.ArgumentTypeError("choose from version, month, country, stars")
    return names


def main(argv=None):
    p = argparse.ArgumentParser(description="Sort app reviews into topics, with checked counts and quotes.")
    sub = p.add_subparsers(dest="command", required=True)
    s = sub.add_parser("split", help="number the reviews and write them in parts")
    s.add_argument("file", help="CSV or JSON with one review per row")
    s.add_argument("--stars", help="only these ratings, e.g. 1,2,3")
    s.add_argument("--version", help="only these app versions, e.g. 8.2,8.1")
    s.add_argument("--country", help="only these countries, spelled as in the file")
    for option in ("--since", "--until"):
        s.add_argument(option, type=lambda x: dt.date.fromisoformat(x).isoformat(), help="a day, e.g. 2027-01-01")
    s.add_argument("--unanswered", action="store_true", help="only reviews without a public response")
    s.add_argument("--newest", type=int, help="only so many of the newest")
    s.add_argument("--out", default=FOLDER, help=f"folder (default: {FOLDER})")
    c = sub.add_parser("check", help="count topics.txt and compare its quotes")
    c.add_argument("folder", nargs="?", default=FOLDER)
    c.add_argument("--by", type=several, default=[], help="also count per version, month, country or stars, e.g. version,month")
    a = p.parse_args(argv)
    (split if a.command == "split" else check)(a)


if __name__ == "__main__":
    main()
