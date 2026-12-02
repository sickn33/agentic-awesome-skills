# Local EPUB 3 & Accessibility 1.1 Audit Harness

This self-contained Python `pytest` module builds synthetic `.epub` 3.3 archives and audits them with real **`EPUBCheck==5.4.0`** alongside bounded, XXE-safe `lxml==6.1.3` / `zipfile` checks for container/OPF/spine integrity, `nav` fragment targets, `schema:access*` metadata, document language, and `<img>` `alt` attributes.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `lxml==6.1.3`, `pytest==9.1.1`, Java `21.0.12`, and **`EPUBCheck==5.4.0`**:

```bash
pip install lxml==6.1.3 pytest==9.1.1
java -jar /path/to/epubcheck-5.4.0/epubcheck.jar --version    # or set EPUBCHECK_JAR
pytest -W error -v test_epub_a11y.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/epub-accessibility-audit/references/epub-accessibility-harness.md"
git show "${COMMIT_SHA}:${PATH_IN_REPO}" > reference.md
```

```bash
mkdir -p out
python3 - reference.md out python <<'PY'
import pathlib, re, sys
md = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8-sig")
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
lang = sys.argv[3]; ext = {"javascript": "mjs", "python": "py", "bash": "sh"}.get(lang, "txt")
blocks = re.findall(r"(?ms)^```" + re.escape(lang) + r"[ \t]*\n(.*?)^```[ \t]*$", md)
for i, body in enumerate(blocks, 1):
    (out / f"block{i}.{ext}").write_bytes(body.encode("utf-8"))
    print(out / f"block{i}.{ext}", len(body.encode("utf-8")))
PY
cp out/block1.py test_epub_a11y.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
import io
import json
import os
from pathlib import Path, PurePosixPath
import posixpath
import shutil
import stat
import subprocess
import tempfile
from urllib.parse import unquote, urlsplit
import zipfile

from lxml import etree
import pytest


MAX_ARCHIVE_INPUT_BYTES = 64 * 1024 * 1024
MAX_MEMBERS = 2000
MAX_MEMBER_BYTES = 16 * 1024 * 1024
MAX_TOTAL_BYTES = 64 * 1024 * 1024

REQUIRED_A11Y_PROPS = (
    "schema:accessMode",
    "schema:accessibilityFeature",
    "schema:accessibilityHazard",
)
RECOMMENDED_A11Y_PROPS = (
    "schema:accessibilitySummary",
    "schema:accessModeSufficient",
)

XML_PARSER = etree.XMLParser(resolve_entities=False, no_network=True, dtd_validation=False)


@dataclass(frozen=True)
class EpubFinding:
    code: str
    category: str  # "STRUCTURAL" | "A11Y_AUTO" | "A11Y_RECOMMENDED" | "PROJECT_POLICY" | "SECURITY"
    severity: str  # "ERROR" | "WARN"
    message: str


@dataclass
class EpubAuditReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT" | "UNSAFE_ARCHIVE"
    structural_valid: bool | None = None
    structural_status: str = "NOT_TESTED"  # "PASS" | "FAIL" | "NOT_TESTED"
    automated_a11y_valid: bool = False
    epubcheck_errors: int | None = None
    findings: list[EpubFinding] = field(default_factory=list)
    human_eval_required: str = (
        "Automated EPUBCheck and metadata checks never prove full accessibility compliance; human evaluation of reading order, descriptive alt text, and assistive technology behavior remains mandatory."
    )


def _resolve_epubcheck_cmd() -> list[str]:
    jar = os.environ.get("EPUBCHECK_JAR")
    if jar:
        java_bin = shutil.which("java")
        if not java_bin:
            pytest.fail("java binary not found on PATH while EPUBCHECK_JAR is set")
        return [java_bin, "-jar", jar]
    cli = shutil.which("epubcheck")
    if cli:
        return [cli]
    pytest.fail("Neither EPUBCHECK_JAR nor epubcheck executable is configured")


def _check_safe_zip(zf: zipfile.ZipFile) -> tuple[bool, str | None]:
    infos = zf.infolist()
    if len(infos) > MAX_MEMBERS:
        return False, f"Archive member count {len(infos)} exceeds bound {MAX_MEMBERS}"
    total_size = 0
    seen: set[str] = set()
    for info in infos:
        name = info.orig_filename
        if "\\" in name or name.startswith("/") or "\x00" in name or ".." in PurePosixPath(name).parts:
            return False, f"Unsafe archive path {name!r}"
        if stat.S_ISLNK((info.external_attr >> 16) & 0o170000):
            return False, f"Archive symlink member {name!r} is disallowed"
        if name in seen:
            return False, f"Duplicate archive entry {name!r}"
        seen.add(name)
        if info.file_size > MAX_MEMBER_BYTES:
            return False, f"Member {name!r} uncompressed size {info.file_size} exceeds limit"
        total_size += info.file_size
        if total_size > MAX_TOTAL_BYTES:
            return False, f"Total uncompressed archive size exceeds limit {MAX_TOTAL_BYTES}"
    return True, None


def _read_member(zf: zipfile.ZipFile, member_path: str) -> bytes:
    info = zf.getinfo(member_path)
    if info.file_size > MAX_MEMBER_BYTES:
        raise ValueError(f"Member {member_path} exceeds size limit")
    data = zf.read(info)
    if len(data) > MAX_MEMBER_BYTES:
        raise ValueError(f"Actual uncompressed bytes for {member_path} exceed limit")
    return data


def _resolve_rel(base_file: str, rel_href: str) -> tuple[str | None, str]:
    """Safely normalize relative archive hrefs (e.g. ../ch1.xhtml#s1) and return (archive_path, fragment)."""
    parsed = urlsplit(rel_href.strip())
    if parsed.scheme or parsed.netloc:
        return None, ""
    raw_path = unquote(parsed.path)
    frag = unquote(parsed.fragment)
    if "\\" in raw_path or raw_path.startswith("/") or "\x00" in raw_path:
        return None, frag
    if not raw_path:
        return base_file, frag
    base_dir = posixpath.dirname(base_file)
    joined = posixpath.join(base_dir, raw_path) if base_dir else raw_path
    normalized = posixpath.normpath(joined)
    if normalized in (".", "..") or normalized.startswith("../") or normalized.startswith("/"):
        return None, frag
    return normalized, frag


def audit_epub(
    epub_path: Path,
    *,
    run_epubcheck: bool = False,
    require_summary_policy: bool = False,
) -> EpubAuditReport:
    """Audit EPUB archive offline. Enable the JVM only for trusted or sandboxed inputs."""
    if not epub_path.is_file():
        return EpubAuditReport(status="INVALID_INPUT", findings=[EpubFinding("FILE_NOT_FOUND", "STRUCTURAL", "ERROR", str(epub_path))])

    try:
        with epub_path.open("rb") as stream:
            archive = stream.read(MAX_ARCHIVE_INPUT_BYTES + 1)
    except OSError as exc:
        return EpubAuditReport(status="INVALID_INPUT", findings=[EpubFinding("FILE_READ_FAILED", "STRUCTURAL", "ERROR", str(exc))])
    if len(archive) > MAX_ARCHIVE_INPUT_BYTES:
        return EpubAuditReport(
            status="UNSAFE_ARCHIVE",
            findings=[EpubFinding("ARCHIVE_INPUT_SIZE_EXCEEDED", "SECURITY", "ERROR", "Compressed archive exceeds the input limit")],
        )

    try:
        with zipfile.ZipFile(io.BytesIO(archive)) as zf:
            safe_ok, unsafe_msg = _check_safe_zip(zf)
            if not safe_ok:
                return EpubAuditReport(
                    status="UNSAFE_ARCHIVE",
                    findings=[EpubFinding("UNSAFE_ARCHIVE_MEMBER", "SECURITY", "ERROR", unsafe_msg or "unsafe")],
                )
    except zipfile.BadZipFile as exc:
        return EpubAuditReport(status="INVALID_INPUT", findings=[EpubFinding("BAD_ZIP", "STRUCTURAL", "ERROR", str(exc))])

    findings: list[EpubFinding] = []
    ec_err_count: int | None = None
    structural_valid: bool | None = None
    structural_status = "NOT_TESTED"
    if run_epubcheck:
        cmd = _resolve_epubcheck_cmd()
        ec_err_count = 0
        structural_valid = False
        structural_status = "FAIL"
        with tempfile.TemporaryDirectory(prefix="epubcheck-out-") as tmp:
            report_json = Path(tmp) / "epubcheck.json"
            inspected_epub = Path(tmp) / "input.epub"
            try:
                inspected_epub.write_bytes(archive)
                proc = subprocess.run([*cmd, str(inspected_epub), "--json", str(report_json)], capture_output=True, text=True, timeout=45, check=False)
            except (OSError, subprocess.SubprocessError) as exc:
                findings.append(EpubFinding("EPUBCHECK_EXEC_FAILED", "STRUCTURAL", "ERROR", f"EPUBCheck execution failed: {exc}"))
            else:
                if not report_json.is_file():
                    findings.append(
                        EpubFinding("EPUBCHECK_NO_REPORT", "STRUCTURAL", "ERROR", f"EPUBCheck produced no JSON report (rc={proc.returncode})")
                    )
                else:
                    try:
                        ec_data = json.loads(report_json.read_text(encoding="utf-8"))
                    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
                        findings.append(EpubFinding("EPUBCHECK_INVALID_REPORT", "STRUCTURAL", "ERROR", f"Invalid EPUBCheck JSON report: {exc}"))
                    else:
                        checker = ec_data.get("checker", {})
                        ec_err_count = int(checker.get("nFatal", 0)) + int(checker.get("nError", 0))
                        for msg in ec_data.get("messages", []):
                            if msg.get("severity") in ("FATAL", "ERROR"):
                                findings.append(EpubFinding(f"EPUBCHECK_{msg.get('ID', 'ERR')}", "STRUCTURAL", "ERROR", str(msg.get("message"))))
                        structural_valid = proc.returncode == 0 and ec_err_count == 0
                        structural_status = "PASS" if structural_valid else "FAIL"

    with zipfile.ZipFile(io.BytesIO(archive)) as zf:
        archive_names = set(zf.namelist())
        if "META-INF/container.xml" not in archive_names:
            findings.append(EpubFinding("MISSING_CONTAINER_XML", "STRUCTURAL", "ERROR", "Archive missing META-INF/container.xml"))
            return EpubAuditReport(
                status="FAIL",
                structural_valid=structural_valid,
                structural_status=structural_status,
                epubcheck_errors=ec_err_count,
                findings=findings,
            )

        try:
            container_xml = etree.fromstring(_read_member(zf, "META-INF/container.xml"), parser=XML_PARSER)
        except (KeyError, ValueError, etree.XMLSyntaxError) as exc:
            findings.append(EpubFinding("MALFORMED_CONTAINER_XML", "STRUCTURAL", "ERROR", f"container.xml parse failure: {exc}"))
            return EpubAuditReport(
                status="FAIL",
                structural_valid=structural_valid,
                structural_status=structural_status,
                epubcheck_errors=ec_err_count,
                findings=findings,
            )

        rootfile_elems = container_xml.xpath("//*[local-name()='rootfile']/@full-path")
        if not rootfile_elems or rootfile_elems[0] not in archive_names:
            findings.append(EpubFinding("MISSING_OPF", "STRUCTURAL", "ERROR", "container.xml missing valid rootfile OPF"))
            return EpubAuditReport(
                status="FAIL",
                structural_valid=structural_valid,
                structural_status=structural_status,
                epubcheck_errors=ec_err_count,
                findings=findings,
            )

        opf_path = rootfile_elems[0]
        try:
            opf_xml = etree.fromstring(_read_member(zf, opf_path), parser=XML_PARSER)
        except (KeyError, ValueError, etree.XMLSyntaxError) as exc:
            findings.append(EpubFinding("MALFORMED_OPF_XML", "STRUCTURAL", "ERROR", f"{opf_path} parse failure: {exc}"))
            return EpubAuditReport(
                status="FAIL",
                structural_valid=structural_valid,
                structural_status=structural_status,
                epubcheck_errors=ec_err_count,
                findings=findings,
            )

        dc_langs = [el.text.strip() for el in opf_xml.xpath("//*[local-name()='language']") if el.text and el.text.strip()]
        if not dc_langs:
            findings.append(EpubFinding("MISSING_DC_LANGUAGE", "A11Y_AUTO", "ERROR", "package.opf metadata missing non-empty dc:language"))

        present_meta_props = {
            m.get("property"): (m.text or "").strip()
            for m in opf_xml.xpath("//*[local-name()='meta' and @property]")
        }
        for req_prop in REQUIRED_A11Y_PROPS:
            if not present_meta_props.get(req_prop):
                findings.append(EpubFinding("MISSING_A11Y_METADATA", "A11Y_AUTO", "ERROR", f"Missing required EPUB a11y metadata property {req_prop!r}"))
        for rec_prop in RECOMMENDED_A11Y_PROPS:
            if not present_meta_props.get(rec_prop):
                findings.append(EpubFinding("MISSING_RECOMMENDED_A11Y_METADATA", "A11Y_RECOMMENDED", "WARN", f"Missing recommended EPUB a11y metadata property {rec_prop!r}"))
        if require_summary_policy and not present_meta_props.get("schema:accessibilitySummary"):
            findings.append(
                EpubFinding(
                    "PROJECT_POLICY_MISSING_ACCESSIBILITY_SUMMARY",
                    "PROJECT_POLICY",
                    "ERROR",
                    "Strict project policy requires recommended property 'schema:accessibilitySummary'",
                )
            )

        manifest_items: dict[str, dict[str, Any]] = {}
        manifest_hrefs: set[str] = set()
        nav_path: str | None = None
        for item in opf_xml.xpath("//*[local-name()='manifest']/*[local-name()='item']"):
            item_id = item.get("id", "")
            href = item.get("href", "")
            props = (item.get("properties") or "").split()
            resolved, _ = _resolve_rel(opf_path, href)
            if resolved is None:
                findings.append(EpubFinding("INVALID_MANIFEST_HREF", "STRUCTURAL", "ERROR", f"Manifest item {item_id!r} has invalid href {href!r}"))
                continue
            manifest_items[item_id] = {"href": resolved, "media_type": item.get("media-type", ""), "props": props}
            manifest_hrefs.add(resolved)
            if resolved not in archive_names:
                findings.append(EpubFinding("MISSING_MANIFEST_RESOURCE", "STRUCTURAL", "ERROR", f"Manifest item {item_id!r} targets missing file {resolved!r}"))
            if "nav" in props:
                nav_path = resolved

        spine_idrefs = [ir.get("idref", "") for ir in opf_xml.xpath("//*[local-name()='spine']/*[local-name()='itemref']")]
        if not spine_idrefs:
            findings.append(EpubFinding("EMPTY_SPINE", "STRUCTURAL", "ERROR", "package.opf spine has no itemref entries"))
        for idref in spine_idrefs:
            if idref not in manifest_items:
                findings.append(EpubFinding("INVALID_SPINE_IDREF", "STRUCTURAL", "ERROR", f"Spine idref {idref!r} missing from manifest"))

        ids_by_doc: dict[str, set[str]] = {}
        for info in manifest_items.values():
            if info["media_type"] == "application/xhtml+xml" and info["href"] in archive_names:
                try:
                    doc = etree.fromstring(_read_member(zf, info["href"]), parser=XML_PARSER)
                except (KeyError, ValueError, etree.XMLSyntaxError) as exc:
                    findings.append(EpubFinding("MALFORMED_XHTML", "STRUCTURAL", "ERROR", f"{info['href']} parse failure: {exc}"))
                    continue
                ids_by_doc[info["href"]] = set(doc.xpath("//@id"))
                lang_attr = doc.get("{http://www.w3.org/XML/1998/namespace}lang") or doc.get("lang")
                if not lang_attr or not lang_attr.strip():
                    findings.append(EpubFinding("MISSING_HTML_LANG", "A11Y_AUTO", "ERROR", f"{info['href']} missing xml:lang / lang on <html>"))
                for img in doc.xpath("//*[local-name()='img']"):
                    if img.get("alt") is None:
                        findings.append(EpubFinding("MISSING_IMG_ALT", "A11Y_AUTO", "ERROR", f"{info['href']} <img> missing alt attribute (src={img.get('src')!r})"))

        if not nav_path or nav_path not in archive_names:
            findings.append(EpubFinding("MISSING_NAV_DOCUMENT", "STRUCTURAL", "ERROR", "EPUB 3 manifest missing properties='nav' document"))
        else:
            try:
                nav_doc = etree.fromstring(_read_member(zf, nav_path), parser=XML_PARSER)
            except (KeyError, ValueError, etree.XMLSyntaxError) as exc:
                findings.append(EpubFinding("MALFORMED_NAV_XML", "STRUCTURAL", "ERROR", f"{nav_path} parse failure: {exc}"))
            else:
                for href in nav_doc.xpath("//*[local-name()='nav']//*[local-name()='a']/@href"):
                    target_file, frag = _resolve_rel(nav_path, href)
                    if target_file is None:
                        findings.append(EpubFinding("INVALID_NAV_TARGET", "STRUCTURAL", "ERROR", f"Nav link {href!r} escapes archive or uses disallowed scheme"))
                    elif target_file not in archive_names:
                        findings.append(EpubFinding("MISSING_NAV_TARGET", "STRUCTURAL", "ERROR", f"Nav link points to missing file {target_file!r}"))
                    elif target_file not in manifest_hrefs:
                        findings.append(EpubFinding("UNMANIFESTED_NAV_TARGET", "STRUCTURAL", "ERROR", f"Nav link targets file {target_file!r} absent from package.opf manifest"))
                    elif frag and frag not in ids_by_doc.get(target_file, set()):
                        findings.append(EpubFinding("MISSING_NAV_FRAGMENT", "STRUCTURAL", "ERROR", f"Nav link {href!r} points to missing fragment #{frag} in {target_file!r}"))

    error_findings = [f for f in findings if f.severity == "ERROR"]
    a11y_ok = not any(f.category == "A11Y_AUTO" and f.severity == "ERROR" for f in findings)
    structural_ok = structural_valid is True if run_epubcheck else True
    return EpubAuditReport(
        status="PASS" if (structural_ok and a11y_ok and not error_findings) else "FAIL",
        structural_valid=structural_valid,
        structural_status=structural_status,
        automated_a11y_valid=a11y_ok,
        epubcheck_errors=ec_err_count,
        findings=findings,
    )


def inspect_epub_python_only(epub_path: Path, *, require_summary_policy: bool = False) -> EpubAuditReport:
    """Run bounded ZIP/XML inspection without launching external EPUBCheck/JVM (for untrusted archives)."""
    return audit_epub(epub_path, run_epubcheck=False, require_summary_policy=require_summary_policy)


def _write_synthetic_epub(
    target: Path,
    *,
    nav_href: str = "ch1.xhtml#s1",
    include_a11y_meta: bool = True,
    include_summary_meta: bool = True,
    include_alt: bool = True,
    include_lang: bool = True,
    extra_member: tuple[str, bytes] | None = None,
) -> Path:
    summary_line = (
        '\n    <meta property="schema:accessibilitySummary">Structured text with alt text on figures.</meta>'
        if include_summary_meta
        else ""
    )
    meta_a11y = (
        f"""    <meta property="schema:accessMode">textual</meta>
    <meta property="schema:accessMode">visual</meta>
    <meta property="schema:accessModeSufficient">textual</meta>
    <meta property="schema:accessibilityFeature">alternativeText</meta>
    <meta property="schema:accessibilityFeature">structuralNavigation</meta>
    <meta property="schema:accessibilityHazard">none</meta>{summary_line}"""
        if include_a11y_meta
        else ""
    )
    pkg_lang_attr = ' xml:lang="en"' if include_lang else ""
    lang_attrs = ' xml:lang="en" lang="en"' if include_lang else ""
    img_tag = '<img src="fig1.png" alt="Figure 1 diagram"/>' if include_alt else '<img src="fig1.png"/>'
    # Tiny 1x1 transparent PNG bytes
    tiny_png = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00"
        b"\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    with zipfile.ZipFile(target, "w") as zf:
        zf.writestr("mimetype", b"application/epub+zip", compress_type=zipfile.ZIP_STORED)
        zf.writestr(
            "META-INF/container.xml",
            '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
        )
        zf.writestr(
            "EPUB/package.opf",
            f"""<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"{pkg_lang_attr}>
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">urn:uuid:00000000-0000-4000-8000-000000000002</dc:identifier>
    <dc:title>Sample Accessible Book</dc:title>
    <dc:language>en</dc:language>
    <meta property="dcterms:modified">2026-12-01T00:00:00Z</meta>
{meta_a11y}
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
    <item id="fig1" href="fig1.png" media-type="image/png"/>
  </manifest>
  <spine><itemref idref="ch1"/></spine>
</package>""",
        )
        zf.writestr(
            "EPUB/nav.xhtml",
            f'<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"{lang_attrs}><head><title>Navigation</title></head><body><nav epub:type="toc"><ol><li><a href="{nav_href}">Chapter 1</a></li></ol></nav></body></html>',
        )
        zf.writestr(
            "EPUB/ch1.xhtml",
            f'<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"{lang_attrs}><head><title>Ch 1</title></head><body><h1 id="s1">Chapter 1</h1><p>{img_tag}</p></body></html>',
        )
        zf.writestr("EPUB/fig1.png", tiny_png)
        if extra_member is not None:
            zf.writestr(extra_member[0], extra_member[1])
    return target


def test_valid_accessible_epub_passes_epubcheck_and_a11y_with_human_caveat(tmp_path: Path) -> None:
    epub = _write_synthetic_epub(tmp_path / "valid.epub")
    report = audit_epub(epub, run_epubcheck=True)
    assert report.status == "PASS", report.findings
    assert report.structural_valid is True
    assert report.automated_a11y_valid is True
    assert report.epubcheck_errors == 0
    assert "human evaluation" in report.human_eval_required.lower()


def test_navigation_missing_fragment_or_file_fails(tmp_path: Path) -> None:
    broken_frag = _write_synthetic_epub(tmp_path / "bad_frag.epub", nav_href="ch1.xhtml#missing-anchor")
    report = audit_epub(broken_frag, run_epubcheck=True)
    assert report.status == "FAIL"
    assert report.structural_valid is False
    assert "MISSING_NAV_FRAGMENT" in {f.code for f in report.findings}

    broken_file = _write_synthetic_epub(tmp_path / "bad_file.epub", nav_href="ghost.xhtml#s1")
    report2 = audit_epub(broken_file, run_epubcheck=True)
    assert report2.status == "FAIL"
    assert report2.structural_valid is False
    assert "MISSING_NAV_TARGET" in {f.code for f in report2.findings}


def test_structurally_valid_epub_missing_a11y_metadata_alt_and_lang_fails_a11y_only(tmp_path: Path) -> None:
    inaccessible = _write_synthetic_epub(
        tmp_path / "inaccessible.epub", include_a11y_meta=False, include_alt=False, include_lang=False
    )
    report = audit_epub(inaccessible, run_epubcheck=True)
    assert report.structural_valid is True  # EPUBCheck passes structurally
    assert report.automated_a11y_valid is False
    assert report.status == "FAIL"
    codes = {f.code for f in report.findings}
    assert {"MISSING_A11Y_METADATA", "MISSING_IMG_ALT", "MISSING_HTML_LANG"} <= codes


def test_reject_unsafe_traversal_archive_and_corrupt_zip(tmp_path: Path) -> None:
    traversal = _write_synthetic_epub(tmp_path / "traversal.epub", extra_member=("../escape.txt", b"bad"))
    assert audit_epub(traversal).status == "UNSAFE_ARCHIVE"

    corrupt = tmp_path / "corrupt.epub"
    corrupt.write_bytes(b"NOT_A_ZIP")
    assert audit_epub(corrupt).status == "INVALID_INPUT"


def test_relative_dotdot_path_normalization_missing_container_and_unmanifested_nav(tmp_path: Path) -> None:
    resolved_target, frag = _resolve_rel("EPUB/nav/toc.xhtml", "../ch1.xhtml#s1")
    assert resolved_target == "EPUB/ch1.xhtml" and frag == "s1"

    missing_container = tmp_path / "no_container.epub"
    with zipfile.ZipFile(missing_container, "w") as zf:
        zf.writestr("mimetype", b"application/epub+zip")
    r_missing = audit_epub(missing_container)
    assert r_missing.status == "FAIL"
    assert "MISSING_CONTAINER_XML" in {f.code for f in r_missing.findings}

    # Unmanifested file inside ZIP linked from nav must fail UNMANIFESTED_NAV_TARGET
    unmanifested = _write_synthetic_epub(
        tmp_path / "unmanifested.epub",
        nav_href="unlisted.xhtml#x",
        extra_member=("EPUB/unlisted.xhtml", b'<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en"><head><title>U</title></head><body><p id="x">U</p></body></html>'),
    )
    r_unman = audit_epub(unmanifested)
    assert r_unman.status == "FAIL"
    assert "UNMANIFESTED_NAV_TARGET" in {f.code for f in r_unman.findings}


def test_missing_only_accessibility_summary_distinguishes_spec_warning_from_project_policy(tmp_path: Path) -> None:
    no_summary_epub = _write_synthetic_epub(tmp_path / "no_summary.epub", include_summary_meta=False)

    r_spec = audit_epub(no_summary_epub, run_epubcheck=True, require_summary_policy=False)
    assert r_spec.structural_status == "PASS"
    assert r_spec.structural_valid is True
    assert r_spec.automated_a11y_valid is True
    assert r_spec.status == "PASS"
    warn_msgs = [f for f in r_spec.findings if f.code == "MISSING_RECOMMENDED_A11Y_METADATA"]
    assert len(warn_msgs) == 1 and warn_msgs[0].severity == "WARN" and "schema:accessibilitySummary" in warn_msgs[0].message

    r_policy = audit_epub(no_summary_epub, run_epubcheck=True, require_summary_policy=True)
    assert r_policy.structural_status == "PASS"
    assert r_policy.automated_a11y_valid is True  # EPUB Accessibility 1.1 spec satisfied; fails project policy only
    assert r_policy.status == "FAIL"
    assert any(f.code == "PROJECT_POLICY_MISSING_ACCESSIBILITY_SUMMARY" and f.category == "PROJECT_POLICY" for f in r_policy.findings)


def test_python_only_inspection_skips_jvm_and_reports_structural_not_tested(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    def _forbid_jvm(*_args: object, **_kwargs: object) -> object:
        raise AssertionError("JVM/EPUBCheck must not be invoked in Python-only mode")

    monkeypatch.setattr(subprocess, "run", _forbid_jvm)
    valid_epub = _write_synthetic_epub(tmp_path / "py_only_valid.epub")
    r_ok = inspect_epub_python_only(valid_epub)
    assert r_ok.status == "PASS"
    assert r_ok.structural_status == "NOT_TESTED"
    assert r_ok.structural_valid is None
    assert r_ok.epubcheck_errors is None
    assert r_ok.automated_a11y_valid is True

    bad_nav = _write_synthetic_epub(tmp_path / "py_only_bad_nav.epub", nav_href="ch1.xhtml#missing-anchor")
    r_bad = inspect_epub_python_only(bad_nav)
    assert r_bad.status == "FAIL"
    assert r_bad.structural_status == "NOT_TESTED"
    assert r_bad.structural_valid is None
    assert "MISSING_NAV_FRAGMENT" in {f.code for f in r_bad.findings}

def test_default_and_size_limit_do_not_start_java(tmp_path, monkeypatch):
    fixture = _write_synthetic_epub(tmp_path / "default.epub")

    def unexpected_java(*args, **kwargs):
        pytest.fail("the default must never start EPUBCheck")

    monkeypatch.setattr(subprocess, "run", unexpected_java)
    assert audit_epub(fixture).structural_status == "NOT_TESTED"

    def unexpected_zip(*args, **kwargs):
        pytest.fail("the archive limit must run before ZIP parsing")

    monkeypatch.setitem(globals(), "MAX_ARCHIVE_INPUT_BYTES", 8)
    monkeypatch.setattr(zipfile, "ZipFile", unexpected_zip)
    result = audit_epub(fixture)
    assert result.status == "UNSAFE_ARCHIVE"
    assert result.findings[0].code == "ARCHIVE_INPUT_SIZE_EXCEEDED"
```
