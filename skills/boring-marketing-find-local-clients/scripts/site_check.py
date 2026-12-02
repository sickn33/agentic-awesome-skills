#!/usr/bin/env python3
"""First-pass site check for a list of local businesses. Stdlib only, no key.

Fetches each homepage the way a phone browser asks for it and reports what a
ranking needs from the HTML: does it load, on HTTPS, with a mobile viewport, a
tappable phone link near the top, and (optionally) the promise an ad makes.

It reads HTML, not pixels. "Near the top" means the first tel: link sits inside
<header> or within the first ~600 characters of visible text. That is a proxy
for the first screen; confirm the shortlist by eye at 390px wide.

Usage:
    python3 site_check.py businesses.csv > sites.csv     # uses a site/website/url column
    python3 site_check.py https://example.com other.com   # or URLs directly
    python3 site_check.py businesses.csv --promise "24/7" --promise "same day"

Output columns: input, final_url, status, https, seconds, viewport, tel_links,
tel_near_top, number_text_near_top, promise_near_top, flags, title.
Flags: ssl_error, timeout, dns_error, http_error, bad_url, parked, js_only, no_site, no_https.

Exit codes: 0 ok, 1 bad args.
"""

import argparse
import csv
import http.client
import ipaddress
import re
import socket
import ssl
import sys
import time
import urllib.error
from urllib.parse import urljoin, urlsplit
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser

UA = ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 "
      "(KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1")
TOP_CHARS = 600
PROMISE_CHARS = 800
PHONE_RE = re.compile(r"\(?\b\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}\b")
PARKED_RE = re.compile(r"domain (is )?for sale|buy this domain|this domain (may be|is) for sale|parked free|domain parking", re.I)
URL_COLUMNS = ("site", "website", "url", "domain", "web")


class PageReader(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.header = 0
        self.text = []
        self.text_len = 0
        self.title = ""
        self.in_title = False
        self.viewport = False
        self.tel_links = 0
        self.first_tel_offset = None
        self.first_tel_in_header = False
        self.scripts = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style", "noscript", "template", "svg"):
            self.skip += 1
            if tag == "script":
                self.scripts += 1
        elif tag == "header":
            self.header += 1
        elif tag == "title":
            self.in_title = True
        elif tag == "meta" and (a.get("name") or "").lower() == "viewport":
            self.viewport = True
        elif tag == "a" and (a.get("href") or "").strip().lower().startswith("tel:"):
            self.tel_links += 1
            if self.first_tel_offset is None:
                self.first_tel_offset = self.text_len
                self.first_tel_in_header = self.header > 0

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript", "template", "svg") and self.skip:
            self.skip -= 1
        elif tag == "header" and self.header:
            self.header -= 1
        elif tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data.strip()
            return
        if self.skip:
            return
        chunk = " ".join(data.split())
        if chunk:
            self.text.append(chunk)
            self.text_len += len(chunk) + 1

    def visible(self):
        return " ".join(self.text)


def normalize(url):
    url = (url or "").strip()
    if not url:
        return ""
    if not re.match(r"^https?://", url, re.I):
        url = "https://" + url
    return url


class PublicConnection(http.client.HTTPConnection):
    def __init__(self, host, port):
        super().__init__(host, port, timeout=15)
        self.default_port = 443

    def connect(self):
        records = socket.getaddrinfo(self.host, self.port, type=socket.SOCK_STREAM)
        addresses = list(dict.fromkeys(record[4][0] for record in records))
        for address in addresses:
            ip = ipaddress.ip_address(address)
            if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
                ip = ip.ipv4_mapped
            if not ip.is_global or ip.is_multicast:
                raise ValueError("Site must resolve only to public addresses")
        if not addresses:
            raise OSError("Site has no addresses")

        # Connect to the checked addresses, keeping the original hostname for
        # the Host header and TLS validation. A redirect gets its own fresh check.
        for address in addresses:
            try:
                raw = socket.create_connection((address, self.port), self.timeout)
                break
            except OSError as error:
                last_error = error
        else:
            raise last_error
        try:
            context = ssl.create_default_context()
            default_minimum = context.minimum_version
            context.minimum_version = ssl.TLSVersion.TLSv1_2
            if default_minimum > ssl.TLSVersion.TLSv1_2:
                context.minimum_version = default_minimum
            self.sock = context.wrap_socket(raw, server_hostname=self.host)
        except BaseException:
            raw.close()
            raise


def fetch_public_page(url):
    for _ in range(6):
        host_url = urlsplit(url)
        if (host_url.scheme != "https" or not host_url.hostname
                or host_url.username is not None or host_url.password is not None):
            raise ValueError("Site must be a public HTTPS URL without credentials")
        port = host_url.port
        if port is None:
            port = 443
        if port == 0:
            raise ValueError("Site port must be positive")
        path = host_url.path or "/"
        if host_url.query:
            path += "?" + host_url.query
        connection = PublicConnection(host_url.hostname.encode("idna").decode("ascii"), port)
        try:
            connection.request("GET", path, headers={"User-Agent": UA, "Accept": "text/html"})
            with connection.getresponse() as response:
                if response.status in {301, 302, 303, 307, 308} and response.headers.get("Location"):
                    url = urljoin(url, response.headers["Location"])
                    continue
                if response.status >= 400:
                    raise urllib.error.HTTPError(url, response.status, response.reason, response.headers, None)
                body = response.read(1_500_000)
                return url, response.status, body.decode(response.headers.get_content_charset() or "utf-8", "replace")
        finally:
            connection.close()
    raise ValueError("Site exceeded the redirect limit")


def check(url, promises):
    row = {"input": url, "final_url": "", "status": "", "https": "", "seconds": "",
           "viewport": "", "tel_links": "", "tel_near_top": "", "number_text_near_top": "",
           "promise_near_top": "", "flags": "", "title": ""}
    target = normalize(url)
    if not target:
        row["flags"] = "no_site"
        return row
    if target.lower().startswith("http://"):
        row["https"] = False
        row["flags"] = "no_https"
        return row
    flags = []
    start = time.time()
    try:
        row["final_url"], row["status"], body = fetch_public_page(target)
    except urllib.error.HTTPError as e:
        row["status"] = e.code
        row["flags"] = "http_error"
        row["seconds"] = round(time.time() - start, 1)
        return row
    except ssl.SSLError:
        row["flags"] = "ssl_error"
        row["seconds"] = round(time.time() - start, 1)
        return row
    except socket.gaierror:
        row["flags"] = "dns_error"
        row["seconds"] = round(time.time() - start, 1)
        return row
    except (socket.timeout, TimeoutError):
        row["flags"] = "timeout"
        row["seconds"] = round(time.time() - start, 1)
        return row
    except (ValueError, http.client.HTTPException, OSError):
        # A malformed value in the site column (text with spaces, "ftp://", a
        # dropped connection mid-read) must not stop the rest of the batch.
        row["flags"] = "bad_url"
        row["seconds"] = round(time.time() - start, 1)
        return row

    row["seconds"] = round(time.time() - start, 1)
    row["https"] = row["final_url"].lower().startswith("https://")
    page = PageReader()
    try:
        page.feed(body)
    except Exception:  # malformed HTML should not stop the batch
        pass
    text = page.visible()
    row["title"] = page.title[:120]
    row["viewport"] = page.viewport
    row["tel_links"] = page.tel_links
    row["tel_near_top"] = bool(page.first_tel_offset is not None and
                               (page.first_tel_in_header or page.first_tel_offset <= TOP_CHARS))
    row["number_text_near_top"] = bool(PHONE_RE.search(text[:TOP_CHARS]))
    if promises:
        top = text[:PROMISE_CHARS].lower()
        row["promise_near_top"] = "; ".join(f"{p}:{'yes' if p.lower() in top else 'no'}" for p in promises)
    if PARKED_RE.search(text[:3000]):
        flags.append("parked")
    if len(text) < 200 and page.scripts >= 3:
        flags.append("js_only")
    row["flags"] = ";".join(flags)
    return row


def read_urls(paths):
    urls = []
    for item in paths:
        if item.lower().endswith(".csv"):
            with open(item, newline="", encoding="utf-8-sig") as f:
                reader = csv.DictReader(f)
                cols = {c.lower().strip(): c for c in (reader.fieldnames or [])}
                col = next((cols[c] for c in URL_COLUMNS if c in cols), None)
                if not col:
                    print(f"{item}: no site/website/url column found", file=sys.stderr)
                    sys.exit(1)
                urls.extend(r.get(col, "") for r in reader)
        else:
            urls.append(item)
    return urls


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("inputs", nargs="+", help="a CSV with a site column, or URLs")
    p.add_argument("--promise", action="append", default=[], help='phrase to look for near the top, e.g. "24/7" (repeatable)')
    p.add_argument("--workers", type=int, default=6)
    args = p.parse_args(argv)

    urls = read_urls(args.inputs)
    with ThreadPoolExecutor(max_workers=max(1, min(12, args.workers))) as pool:
        rows = list(pool.map(lambda u: check(u, args.promise), urls))

    w = csv.DictWriter(sys.stdout, fieldnames=list(rows[0].keys()) if rows else ["input"])
    w.writeheader()
    for r in rows:
        w.writerow(r)
    broken = sum(1 for r in rows if r["flags"] and r["flags"] != "js_only")
    no_tel = sum(1 for r in rows if r["tel_near_top"] is False)
    print(f"{len(rows)} sites checked; {broken} broken or missing; {no_tel} with no tel: link near the top (confirm by eye).",
          file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
