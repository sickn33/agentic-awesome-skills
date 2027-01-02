#!/usr/bin/env python3
"""Export the customer reviews of your own app from App Store Connect to CSV or JSON.

Uses Apple's official API, so it sees the apps your key has access to, and it only reads.
Nothing to install: it needs Python 3.9 or newer and the openssl command, which macOS and Linux bring along.

    python3 export_reviews.py --app 1234567890 --key AuthKey_2X9R4HXF34.p8 --issuer 57246542-96fe-1a63-e053-0824d011072a

An individual key (App Store Connect > your name > Edit Profile) has no issuer ID: leave --issuer out.
"""
import argparse
import base64
import csv
import datetime as dt
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://api.appstoreconnect.apple.com"  # the only address this script talks to
COLUMNS = ["id", "date", "stars", "country", "version", "title", "review", "response", "response_date"]
ROLES = "Admin, App Manager, Customer Support, Developer or Marketing"


def sign(key_file, data):
    """ES256. openssl answers with ASN.1 (30 len 02 len r 02 len s); a token wants r and s as 32 bytes each."""
    try:
        der = subprocess.run(["openssl", "dgst", "-sha256", "-sign", key_file], input=data, capture_output=True, check=True).stdout
        n = der[3]
        r, s = der[4:4 + n], der[6 + n:6 + n + der[5 + n]]
        if der[0] != 0x30 or len(der) != 6 + len(r) + len(s):
            raise ValueError
        return b"".join(int.from_bytes(x, "big").to_bytes(32, "big") for x in (r, s))
    except FileNotFoundError:
        sys.exit("This script needs the openssl command.")
    except (subprocess.CalledProcessError, ValueError, IndexError, OverflowError):
        sys.exit("This isn't an App Store Connect private key (.p8).")


class Client:
    """Signs its own short-lived tokens, follows Apple's paging and waits when Apple asks to."""

    def __init__(self, key_file, key_id, issuer, wait=time.sleep):
        if not os.path.isfile(key_file):
            sys.exit(f"There is no key file {key_file}")
        self.key_file, self.key_id, self.issuer, self.wait = key_file, key_id, issuer, wait
        self.token, self.until, self.requests = "", 0, 0

    def auth(self):
        now = int(time.time())
        if now > self.until - 60:
            self.until = now + 15 * 60  # Apple accepts up to 20 minutes
            claims = {"iat": now, "exp": self.until, "aud": "appstoreconnect-v1"}
            claims.update({"iss": self.issuer} if self.issuer else {"sub": "user"})  # team key / individual key
            part = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=")
            text = b".".join(part(json.dumps(x).encode()) for x in ({"alg": "ES256", "kid": self.key_id, "typ": "JWT"}, claims))
            self.token = (text + b"." + part(sign(self.key_file, text))).decode()
        return "Bearer " + self.token

    def get(self, url):
        for attempt in range(6):
            self.requests += 1
            req = urllib.request.Request(url, headers={"Authorization": self.auth(), "User-Agent": "app-store-reviews-export/1.1"})
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    return json.load(r)
            except urllib.error.HTTPError as e:
                said = e.read(400).decode("utf-8", "replace")
                e.close()
                if e.code == 401:
                    sys.exit("Apple refused the key (401). Check the key ID and the issuer ID, and that the key wasn't revoked.\n"
                             "A team key needs --issuer. An individual key has none: leave --issuer out.")
                if e.code == 403:
                    sys.exit(f"The key may not read these reviews (403). Its role must be {ROLES}, with access to this app.")
                if e.code == 404:
                    sys.exit("The key's account has no app with this ID (404). Use the number after 'id' in your App Store link.")
                if e.code != 429 and e.code < 500:
                    sys.exit(f"Apple answered {e.code}: {said}")
                reason = f"HTTP {e.code}"
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                reason = str(e)
            pause = min(60, 2 ** attempt * 2)
            print(f"  {reason}, trying again in {pause} s", file=sys.stderr)
            self.wait(pause)
        sys.exit("Apple didn't answer. Please try again later.")

    def pages(self, path, **params):
        url = API + path + "?" + urllib.parse.urlencode(params)
        while url:
            page = self.get(url)
            yield page
            url = (page.get("links") or {}).get("next")
            if url and not url.startswith(API + "/"):
                sys.exit("Unexpected paging address: " + url)


def app_id(client, bundle):
    """com.example.app -> 1234567890, asked from Apple's API too."""
    try:
        for page in client.pages("/v1/apps", **{"filter[bundleId]": bundle, "fields[apps]": "bundleId", "limit": 200}):
            for x in page["data"]:
                if x["attributes"]["bundleId"].lower() == bundle.lower():
                    return x["id"]
    except SystemExit as e:
        sys.exit("The key may not look up bundle IDs (403). Use the number after 'id' in the App Store link." if "(403)" in str(e) else str(e))
    sys.exit(f"The key's account has no app with the bundle ID {bundle}.")


def utc(stamp):
    """Apple's time stamps, e.g. 2026-12-28T08:10:34-08:00"""
    return dt.datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone(dt.timezone.utc)


def reviews(client, app, since=None, stars="", countries="", unanswered=False, limit=200):
    """Newest first. Stops at `since`, so a daily run is one request."""
    params = {"sort": "-createdDate", "limit": limit, "include": "response",
              "fields[customerReviews]": "rating,title,body,reviewerNickname,createdDate,territory,response",
              "fields[customerReviewResponses]": "responseBody,lastModifiedDate,state"}
    if stars:
        params["filter[rating]"] = stars
    if countries:
        params["filter[territory]"] = countries
    if unanswered:
        params["exists[publishedResponse]"] = "false"
    for page in client.pages(f"/v1/apps/{app}/customerReviews", **params):
        answers = {x["id"]: x["attributes"] for x in page.get("included") or [] if x["type"] == "customerReviewResponses"}
        for x in page["data"]:
            a = x["attributes"]
            if since and utc(a["createdDate"]).date() < since:
                return
            link = ((x.get("relationships") or {}).get("response") or {}).get("data") or {}
            r = answers.get(link.get("id"), {})
            yield {"id": x["id"], "date": a["createdDate"], "stars": a["rating"], "country": a["territory"], "version": "",
                   "title": a.get("title") or "", "review": a.get("body") or "", "response": r.get("responseBody") or "",
                   "response_date": r.get("lastModifiedDate") or "", "nickname": a.get("reviewerNickname") or ""}


def versions(client, app):
    """Review id -> app version. Apple's list of reviews has no version, but it can be asked for version by version."""
    out = {}
    for page in client.pages(f"/v1/apps/{app}/appStoreVersions", **{"limit": 200, "fields[appStoreVersions]": "versionString,platform"}):
        for v in page["data"]:
            for p in client.pages(f"/v1/appStoreVersions/{v['id']}/customerReviews", **{"limit": 200, "fields[customerReviews]": "rating"}):
                out.update((x["id"], v["attributes"]["versionString"]) for x in p["data"])
    return out


def cell(k, v):
    """What a spreadsheet understands: dates as dates, and no review run as a formula because it starts with = + - @"""
    if k in ("date", "response_date") and v:
        return utc(v).strftime("%Y-%m-%d %H:%M:%S")
    return "'" + v if isinstance(v, str) and v[:1] in ("=", "+", "-", "@", "\t", "\r") else v


def write(rows, out, columns):
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    if out.endswith(".json"):
        with open(out, "w", encoding="utf-8") as f:
            json.dump([{k: r[k] for k in columns} for r in rows], f, ensure_ascii=False, indent=1)
        return
    with open(out, "w", encoding="utf-8-sig", newline="") as f:  # with a mark, so that Excel reads umlauts and emoji
        w = csv.writer(f)
        w.writerow(columns)
        w.writerows([cell(k, r[k]) for k in columns] for r in rows)


def main(argv=None, wait=time.sleep):
    p = argparse.ArgumentParser(description="Export your app's App Store reviews to CSV or JSON with the App Store Connect API.")
    p.add_argument("--app", required=True, help="your app: the number after 'id' in its App Store link, the link, or the bundle ID")
    p.add_argument("--key", help="the .p8 file from App Store Connect (without it: ASC_PRIVATE_KEY_PATH, ASC_KEY_ID and ASC_ISSUER_ID, as for the asc tool)")
    p.add_argument("--key-id", help="default: taken from the file name (AuthKey_<id>.p8)")
    p.add_argument("--issuer", help="issuer ID, for a team key only")
    p.add_argument("--out", default="reviews.csv", help="reviews.csv (default) or a name ending in .json")
    p.add_argument("--since", type=dt.date.fromisoformat, help="only reviews from this day (UTC) on, e.g. 2027-01-01")
    p.add_argument("--stars", default="", help="only these ratings, e.g. 1,2")
    p.add_argument("--countries", default="", help="only these App Stores, three-letter codes, e.g. USA,DEU")
    p.add_argument("--unanswered", action="store_true", help="only reviews without a published response from you")
    p.add_argument("--versions", action="store_true", help="fill in the app version (one or more extra requests per version)")
    p.add_argument("--nicknames", action="store_true", help="include the reviewers' nicknames (personal data: left out by default)")
    a = p.parse_args(argv)
    link = re.search(r"(?:^|/)id(\d+)", a.app)
    app = link[1] if link else a.app.strip()
    if not app.isdigit() and not re.fullmatch(r"[\w-]+(\.[\w-]+)+", app):
        sys.exit("--app must be a number, an App Store link or a bundle ID, e.g. 1234567890 or com.example.app")
    if not a.key:  # these three belong together: an issuer ID from there says nothing about another key
        a.key, a.key_id, a.issuer = (given or os.environ.get(name) for given, name in (
            (None, "ASC_PRIVATE_KEY_PATH"), (a.key_id, "ASC_KEY_ID"), (a.issuer, "ASC_ISSUER_ID")))
    if not a.key:
        sys.exit("Add --key: the .p8 file from App Store Connect.")
    key_id = a.key_id or (re.search(r"_([A-Z0-9]{8,16})\.p8$", a.key) or [None, None])[1]
    if not key_id:
        sys.exit("Add --key-id: it isn't in the file name.")
    client = Client(a.key, key_id, a.issuer, wait)
    if not app.isdigit():
        app = app_id(client, app)
    rows = list(reviews(client, app, a.since, a.stars, a.countries.upper(), a.unanswered))
    if a.versions and rows:
        try:
            known = versions(client, app)
        except SystemExit as e:  # the reviews are here already: save them without the versions
            known = {}
            print("The version column stays empty: " + ("the key's role may not list the app's versions (403)." if "(403)" in str(e) else str(e)), file=sys.stderr)
        for r in rows:
            r["version"] = known.get(r["id"], "")
    write(rows, a.out, COLUMNS + (["nickname"] if a.nicknames else []))
    span = f", {rows[-1]['date'][:10]} to {rows[0]['date'][:10]}" if rows else ""
    print(f"{len(rows):,} review{'s' * (len(rows) != 1)}{span} -> {a.out} ({client.requests} request{'s' * (client.requests != 1)})")


if __name__ == "__main__":
    main()
