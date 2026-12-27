"""Offline unit tests for scripts/search_papers.py."""

from __future__ import annotations

import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock
import urllib.error

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import search_papers as sp  # noqa: E402
import _venue_rank as vr  # noqa: E402
from _common import url_host_is  # noqa: E402

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class TestSearchPapersParsers(unittest.TestCase):
    def test_parse_arxiv_xml_extracts_fields_and_pdf_url(self) -> None:
        xml_text = (FIXTURES_DIR / "arxiv_sample.xml").read_text(encoding="utf-8")
        records = sp.parse_arxiv_xml(xml_text, abstract_chars=600)
        self.assertEqual(len(records), 2)

        first = records[0]
        self.assertEqual(first.arxiv_id, "2401.12345")
        self.assertEqual(first.year, 2024)
        self.assertEqual(first.authors, ["José García", "Alice Smith"])
        self.assertEqual(first.primary_category, "cs.CL")
        self.assertEqual(first.entry_type, "misc")
        self.assertEqual(first.source, "arxiv")
        self.assertIn("100% of Citation Hallucinations & Drift", first.title)
        self.assertEqual(first.url, "https://arxiv.org/abs/2401.12345")
        self.assertEqual(first.pdf_url, "https://arxiv.org/pdf/2401.12345.pdf")
        self.assertEqual(first.source_scope, "abstract-only")

    def test_parse_openalex_json_reconstructs_abstract(self) -> None:
        payload = json.loads((FIXTURES_DIR / "openalex_sample.json").read_text(encoding="utf-8"))
        records = sp.parse_openalex_json(payload, abstract_chars=600)
        self.assertEqual(len(records), 2)

        first = records[0]
        self.assertEqual(first.doi, "10.1145/3600001.3600002")
        self.assertEqual(first.arxiv_id, "2401.12345")
        self.assertEqual(first.venue, "Proceedings of ACL & NLP 2024")
        self.assertEqual(first.citation_count, 42)
        self.assertEqual(first.entry_type, "inproceedings")
        self.assertEqual(first.pdf_url, "https://arxiv.org/pdf/2401.12345.pdf")
        self.assertEqual(
            first.abstract,
            "We present a verified RAG framework that blocks hallucinated citations.",
        )

        second = records[1]
        self.assertEqual(second.volume, "12")
        self.assertEqual(second.number, "3")
        self.assertEqual(second.pages, "45-60")
        self.assertEqual(second.month, "Mar.")

    def test_parse_crossref_json_strips_jats_tags(self) -> None:
        payload = json.loads((FIXTURES_DIR / "crossref_sample.json").read_text(encoding="utf-8"))
        records = sp.parse_crossref_json(payload, abstract_chars=600)
        self.assertEqual(len(records), 2)

        first = records[0]
        self.assertEqual(first.doi, "10.1145/3600001.3600002")
        self.assertEqual(
            first.abstract,
            "A rigorous benchmark for citation verification & grounding.",
        )
        self.assertEqual(first.entry_type, "inproceedings")

        second = records[1]
        self.assertEqual(second.authors, ["Łukasz Kowalski"])
        self.assertEqual(second.year, 2023)
        self.assertEqual(second.month, "Nov.")
        self.assertEqual(second.volume, "60")
        self.assertEqual(second.number, "6")
        self.assertEqual(second.pages, "100123-100139")
        self.assertEqual(second.entry_type, "article")

    def test_abstract_truncation_respects_budget(self) -> None:
        text = "word " * 100
        truncated = sp.truncate_text(text.strip(), 50)
        self.assertLessEqual(len(truncated), 50)
        self.assertTrue(truncated.endswith("..."))
        self.assertEqual(sp.truncate_text(text.strip(), 0), text.strip())

    def test_parse_sources_validation(self) -> None:
        self.assertEqual(sp.parse_sources("all"), ["arxiv", "openalex", "crossref"])
        self.assertEqual(sp.parse_sources("arxiv, openalex, arxiv"), ["arxiv", "openalex"])
        with self.assertRaises(ValueError):
            sp.parse_sources("invalid_db")

    def test_default_out_dir_and_full_abstract_default(self) -> None:
        args = sp.build_arg_parser().parse_args(["--query", "test"])
        self.assertEqual(args.out_dir, "paper-research")
        self.assertEqual(args.abstract_chars, 0)


class TestSearchPapersFiltersCachePdfAndCLI(unittest.TestCase):
    def test_year_from_and_min_citations_filtering_and_priority(self) -> None:
        arxiv_bytes = (FIXTURES_DIR / "arxiv_sample.xml").read_bytes()
        openalex_bytes = (FIXTURES_DIR / "openalex_sample.json").read_bytes()
        crossref_bytes = (FIXTURES_DIR / "crossref_sample.json").read_bytes()
        seen_urls: list[str] = []

        def fake_fetcher(url: str, headers: dict[str, str] | None = None, timeout: int = 15) -> bytes:
            seen_urls.append(url)
            if url_host_is(url, "arxiv.org"):
                return arxiv_bytes
            if url_host_is(url, "openalex.org"):
                return openalex_bytes
            return crossref_bytes

        result = sp.run_search(
            query="citation verification",
            sources=["arxiv", "openalex", "crossref"],
            limit=5,
            year_from=2024,
            min_citations=20,
            fetcher=fake_fetcher,
        )

        # OpenAlex URL must include both year and citation filters.
        oa_url = [u for u in seen_urls if url_host_is(u, "openalex.org")][0]
        self.assertIn("from_publication_date%3A2024-01-01", oa_url)
        self.assertIn("cited_by_count%3A%3E19", oa_url)
        # Crossref URL must include year filter.
        cr_url = [u for u in seen_urls if url_host_is(u, "crossref.org")][0]
        self.assertIn("from-pub-date%3A2024", cr_url)

        papers = result["papers"]
        # arXiv: 1 (2024 kept, 2021 filtered); OpenAlex: 1 (42>=20, 17 filtered); Crossref: 1 (38>=20, 2023/12 filtered)
        self.assertEqual(len(papers), 3)
        self.assertEqual(len([p for p in papers if p["citation_count"] is not None]), 2)

    def test_daily_cache_hit_stale_invalidation_and_no_cache_bypass(self) -> None:
        openalex_bytes = (FIXTURES_DIR / "openalex_sample.json").read_bytes()
        calls = {"count": 0}

        def fake_fetcher(url: str, headers: dict[str, str] | None = None, timeout: int = 15) -> bytes:
            calls["count"] += 1
            return openalex_bytes

        with tempfile.TemporaryDirectory() as tmp:
            cache_dir = Path(tmp) / "paper-research" / ".cache"

            # 1st call: cold cache -> calls network and writes cache.
            r1 = sp.run_search(
                query="rag verification",
                sources=["openalex"],
                limit=5,
                fetcher=fake_fetcher,
                cache_dir=cache_dir,
                use_cache=True,
                today_iso="2026-12-17",
            )
            self.assertFalse(r1["metadata"]["cache_hit"])
            self.assertEqual(calls["count"], 1)

            # 2nd call same day: hits cache -> 0 extra network calls.
            r2 = sp.run_search(
                query="rag verification",
                sources=["openalex"],
                limit=5,
                fetcher=fake_fetcher,
                cache_dir=cache_dir,
                use_cache=True,
                today_iso="2026-12-17",
            )
            self.assertTrue(r2["metadata"]["cache_hit"])
            self.assertEqual(calls["count"], 1)

            # 3rd call with use_cache=False (--no-cache): bypasses cache.
            r3 = sp.run_search(
                query="rag verification",
                sources=["openalex"],
                limit=5,
                fetcher=fake_fetcher,
                cache_dir=cache_dir,
                use_cache=False,
                today_iso="2026-12-17",
            )
            self.assertFalse(r3["metadata"]["cache_hit"])
            self.assertEqual(calls["count"], 2)

            # 4th call on next day: stale cache -> fetches fresh.
            r4 = sp.run_search(
                query="rag verification",
                sources=["openalex"],
                limit=5,
                fetcher=fake_fetcher,
                cache_dir=cache_dir,
                use_cache=True,
                today_iso="2026-12-18",
            )
            self.assertFalse(r4["metadata"]["cache_hit"])
            self.assertEqual(calls["count"], 3)

    def test_fetch_pdf_downloads_valid_pdf_and_rejects_html_paywall(self) -> None:
        papers = [
            {
                "title": "Retrieval-Augmented Verification",
                "authors": ["José García"],
                "year": 2024,
                "arxiv_id": "2401.12345",
                "pdf_url": "https://arxiv.org/pdf/2401.12345.pdf",
                "source_scope": "abstract-only",
            },
            {
                "title": "Paywalled Journal Article",
                "authors": ["Alice Smith"],
                "year": 2024,
                "arxiv_id": "",
                "pdf_url": "https://publisher.example.com/paywall.pdf",
                "source_scope": "abstract-only",
            },
        ]

        def fake_pdf_fetcher(url: str, headers: dict[str, str] | None = None, timeout: int = 20) -> bytes:
            if url_host_is(url, "arxiv.org"):
                return b"%PDF-1.7\n%fake pdf payload\n%%EOF"
            return b"<html><body>Please sign in to access this PDF</body></html>"

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            summary = sp.download_open_access_pdfs(papers, out_dir=out_dir, fetcher=fake_pdf_fetcher)

            self.assertEqual(summary["downloaded"], 1)
            self.assertEqual(summary["skipped"], 1)
            self.assertEqual(summary["failed"], 0)

            expected_pdf = out_dir / "pdfs" / "garcia2024retrieval.pdf"
            self.assertTrue(expected_pdf.exists())
            self.assertTrue(expected_pdf.read_bytes().startswith(b"%PDF"))
            self.assertEqual(papers[0]["source_scope"], "pdf-ready")
            self.assertEqual(papers[0]["suggested_source_scope"], "full-text")
            self.assertTrue(papers[0]["local_pdf"].endswith("pdfs/garcia2024retrieval.pdf"))
            self.assertEqual(papers[1].get("local_pdf", ""), "")

    def test_run_search_isolates_single_source_failure(self) -> None:
        arxiv_bytes = (FIXTURES_DIR / "arxiv_sample.xml").read_bytes()
        crossref_bytes = (FIXTURES_DIR / "crossref_sample.json").read_bytes()

        def fake_fetcher(url: str, headers: dict[str, str] | None = None, timeout: int = 15) -> bytes:
            if url_host_is(url, "arxiv.org"):
                return arxiv_bytes
            if url_host_is(url, "openalex.org"):
                raise urllib.error.HTTPError(
                    url=url, code=429, msg="Too Many Requests", hdrs=None, fp=io.BytesIO(b"")  # type: ignore[arg-type]
                )
            return crossref_bytes

        result = sp.run_search(
            query="citation verification",
            sources=["arxiv", "openalex", "crossref"],
            limit=5,
            year_from=2022,
            fetcher=fake_fetcher,
        )
        self.assertEqual(result["source_status"]["arxiv"]["status"], "ok")
        self.assertEqual(result["source_status"]["arxiv"]["count"], 1)
        self.assertEqual(result["source_status"]["openalex"]["status"], "error")
        self.assertIn("429", result["source_status"]["openalex"]["error"])
        self.assertEqual(result["source_status"]["crossref"]["status"], "ok")
        self.assertEqual(result["metadata"]["total_retrieved"], 3)

    def test_fetch_url_retries_on_transient_error(self) -> None:
        class DummyResp(io.BytesIO):
            def __enter__(self) -> "DummyResp":
                return self

            def __exit__(self, *args: object) -> None:
                self.close()

        calls = {"count": 0}

        def fake_urlopen(req: object, timeout: int = 15) -> DummyResp:
            calls["count"] += 1
            if calls["count"] == 1:
                raise urllib.error.HTTPError(
                    url="https://example.org",
                    code=503,
                    msg="Service Unavailable",
                    hdrs=None,  # type: ignore[arg-type]
                    fp=io.BytesIO(b""),
                )
            return DummyResp(b'{"ok": true}')

        slept: list[float] = []
        with mock.patch("urllib.request.urlopen", side_effect=fake_urlopen):
            data = sp.fetch_url("https://example.org", max_retries=2, sleep_fn=slept.append)

        self.assertEqual(data, b'{"ok": true}')
        self.assertEqual(calls["count"], 2)
        self.assertEqual(len(slept), 1)

    def test_cli_save_into_dot_cache_and_append_offline(self) -> None:
        arxiv_bytes = (FIXTURES_DIR / "arxiv_sample.xml").read_bytes()
        openalex_bytes = (FIXTURES_DIR / "openalex_sample.json").read_bytes()

        def fake_fetch_url(url: str, headers: dict[str, str] | None = None, timeout: int = 15) -> bytes:
            return arxiv_bytes if url_host_is(url, "arxiv.org") else openalex_bytes

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            stdout_buf = io.StringIO()
            with mock.patch.object(sp, "fetch_url", side_effect=fake_fetch_url), mock.patch.object(
                sys, "stdout", stdout_buf
            ):
                rc1 = sp.main(
                    ["--query", "rag verification", "--source", "arxiv", "--limit", "5", "--out-dir", str(out_dir)]
                )
                self.assertEqual(rc1, 0)

                rc2 = sp.main(
                    [
                        "--query",
                        "rag verification",
                        "--source",
                        "openalex",
                        "--limit",
                        "5",
                        "--append",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
                self.assertEqual(rc2, 0)

            stdout_text = stdout_buf.getvalue()
            # Compact 1-line-per-paper log: cite_key | year | citations | title | source | doi (no abstract).
            self.assertIn("garcia2024retrieval | 2024 | - |", stdout_text)
            self.assertIn("| arxiv | arXiv:2401.12345", stdout_text)
            self.assertIn("garcia2024retrieval | 2024 | 42 |", stdout_text)
            self.assertIn("| openalex | 10.1145/3600001.3600002", stdout_text)
            self.assertNotIn("citation_verification pipeline for scientific RAG", stdout_text)
            self.assertNotIn("blocks hallucinated citations", stdout_text)

            # Without --topic, search_papers.py auto-creates paper-research/rag-verification/.
            topic_dir = out_dir / "rag-verification"
            log_path = topic_dir / "rag-verification_log.md"
            self.assertTrue(log_path.exists())
            self.assertFalse((out_dir / "research_log.md").exists())
            log_lines = [ln for ln in log_path.read_text(encoding="utf-8").splitlines() if ln.startswith("|")]
            self.assertEqual(len(log_lines), 4)
            self.assertIn("| Timestamp (UTC) | Query | Year From | Tag | Results by Source | Papers Kept |", log_lines[0])
            self.assertIn("| rag verification | - | rag-verification | arxiv:2 | 2 |", log_lines[2])
            self.assertIn("| rag verification | - | rag-verification | openalex:2 | 2 |", log_lines[3])

            cache_file = topic_dir / ".cache" / "search_results.json"
            self.assertTrue(cache_file.exists())
            self.assertFalse((out_dir / "search_results.json").exists())
            self.assertFalse((out_dir / ".cache" / "search_results.json").exists())
            saved = json.loads(cache_file.read_text(encoding="utf-8"))
            self.assertEqual(saved["metadata"]["run_count"], 2)
            self.assertEqual(len(saved["papers"]), 4)
            # Full abstracts are preserved inside JSON for build_bib.py.
            self.assertIn("citation_verification pipeline for scientific RAG", saved["papers"][0]["abstract"])
            self.assertIn("blocks hallucinated citations.", saved["papers"][2]["abstract"])

    def test_tag_propagates_to_json_cache_and_research_log_with_spaces_in_path(self) -> None:
        arxiv_bytes = (FIXTURES_DIR / "arxiv_sample.xml").read_bytes()

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "My Research Project" / "paper-research"
            with mock.patch.object(sp, "fetch_url", return_value=arxiv_bytes):
                rc = sp.main(
                    [
                        "--query",
                        "rag verification",
                        "--source",
                        "arxiv",
                        "--tag",
                        "rag-audit",
                        "--year-from",
                        "2024",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
            self.assertEqual(rc, 0)

            topic_dir = out_dir / "rag-audit"
            saved = json.loads((topic_dir / ".cache" / "search_results.json").read_text(encoding="utf-8"))
            self.assertEqual(saved["metadata"]["tag"], "rag-audit")
            self.assertEqual(len(saved["papers"]), 1)
            self.assertEqual(saved["papers"][0]["tag"], "rag-audit")

            log_text = (topic_dir / "rag-audit_log.md").read_text(encoding="utf-8")
            self.assertIn("| rag verification | 2024 | rag-audit | arxiv:1 | 1 |", log_text)
            self.assertFalse((out_dir / "research_log.md").exists())

    def test_snowball_doi_and_openalex_id_backward_forward_and_cache(self) -> None:
        seed_payload = json.dumps(
            {
                "id": "https://openalex.org/W2741809807",
                "doi": "https://doi.org/10.18653/v1/2024.sdp-1.25",
                "display_name": "Zero-shot Scientific Claim Verification",
                "publication_year": 2024,
                "referenced_works": [
                    "https://openalex.org/W1111111111",
                    "https://openalex.org/W2222222222",
                ],
            }
        ).encode("utf-8")
        backward_payload = json.dumps(
            {
                "results": [
                    {
                        "id": "https://openalex.org/W1111111111",
                        "doi": "https://doi.org/10.1000/back.2022.1",
                        "display_name": "Foundational Prior Work on Claim Checking",
                        "publication_year": 2022,
                        "publication_date": "2022-05-01",
                        "type": "article",
                        "cited_by_count": 55,
                        "authorships": [{"author": {"display_name": "Ada Lovelace"}}],
                        "primary_location": {"source": {"display_name": "J. Verification"}},
                        "abstract_inverted_index": {"Prior": [0], "claim": [1], "work.": [2]},
                        "biblio": {"volume": "4", "issue": "1", "first_page": "1", "last_page": "12"},
                    }
                ]
            }
        ).encode("utf-8")
        forward_payload = json.dumps(
            {
                "results": [
                    {
                        "id": "https://openalex.org/W3333333333",
                        "doi": "https://doi.org/10.1000/fwd.2025.2",
                        "display_name": "Follow-up Citation Auditing Benchmark",
                        "publication_year": 2025,
                        "publication_date": "2025-02-10",
                        "type": "proceedings-article",
                        "cited_by_count": 12,
                        "authorships": [{"author": {"display_name": "Grace Hopper"}}],
                        "primary_location": {"source": {"display_name": "ACL 2025"}},
                        "abstract_inverted_index": {"Follow-up": [0], "benchmark.": [1]},
                    }
                ]
            }
        ).encode("utf-8")

        calls: list[str] = []

        def fake_fetch_url(url: str, headers: dict[str, str] | None = None, timeout: int = 15) -> bytes:
            calls.append(url)
            if "works/https://doi.org/" in url or "works/W2741809807" in url:
                return seed_payload
            if "filter=openalex%3A" in url:
                return backward_payload
            if "filter=cites%3AW2741809807" in url:
                return forward_payload
            raise AssertionError(f"Unexpected URL: {url}")

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "My Snowball Project" / "paper-research"
            stdout_buf = io.StringIO()
            with mock.patch.object(sp, "fetch_url", side_effect=fake_fetch_url), mock.patch.object(
                sys, "stdout", stdout_buf
            ):
                rc1 = sp.main(
                    [
                        "--snowball",
                        "https://doi.org/10.18653/v1/2024.sdp-1.25",
                        "--limit",
                        "5",
                        "--year-from",
                        "2022",
                        "--min-citations",
                        "10",
                        "--tag",
                        "snowball-seed",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
                self.assertEqual(rc1, 0)
                self.assertEqual(len(calls), 3)

                # Second call with OpenAlex ID hits network fresh (different normalized seed or same cache?),
                # wait: same DOI seed on same day hits cache (0 new calls), while --no-cache forces refresh.
                rc2 = sp.main(
                    [
                        "--snowball",
                        "10.18653/v1/2024.sdp-1.25",
                        "--limit",
                        "5",
                        "--year-from",
                        "2022",
                        "--min-citations",
                        "10",
                        "--tag",
                        "snowball-seed",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
                self.assertEqual(rc2, 0)
                self.assertEqual(len(calls), 3)  # Cache hit!

                # OpenAlex ID target + --no-cache triggers 3 fresh calls.
                rc3 = sp.main(
                    [
                        "--snowball",
                        "W2741809807",
                        "--limit",
                        "5",
                        "--year-from",
                        "2022",
                        "--min-citations",
                        "10",
                        "--tag",
                        "snowball-seed",
                        "--no-cache",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
                self.assertEqual(rc3, 0)
                self.assertEqual(len(calls), 6)

            stdout_text = stdout_buf.getvalue()
            self.assertIn("lovelace2022foundational | 2022 | 55 |", stdout_text)
            self.assertIn("| openalex-backward | 10.1000/back.2022.1", stdout_text)
            self.assertIn("hopper2025follow | 2025 | 12 |", stdout_text)
            self.assertIn("| openalex-forward | 10.1000/fwd.2025.2", stdout_text)
            self.assertIn("[CACHE HIT]", stdout_text)

            log_text = (out_dir / "snowball-seed" / "snowball-seed_log.md").read_text(encoding="utf-8")
            self.assertIn("snowball:10.18653/v1/2024.sdp-1.25", log_text)
            self.assertIn("snowball-seed", log_text)
            self.assertIn("openalex_backward:1, openalex_forward:1", log_text)

            with self.assertRaises(ValueError):
                sp.normalize_snowball_target("   ")
            self.assertEqual(
                sp.normalize_snowball_target("Attention Is All You Need"),
                ("title", "Attention Is All You Need"),
            )

    def test_fetch_fulltext_arxiv_html5_to_markdown_and_unavailable_skip(self) -> None:
        html_ok = (
            "<html><head><style>.x{color:red}</style><script>alert(1)</script></head>"
            "<body><nav>Navigation bar</nav><article>"
            "<h1>Retrieval-Augmented Verification</h1>"
            "<h2>1 Introduction</h2>"
            "<p>We evaluate citation precision with <math alttext=\"F_1 = 0.94\"><mi>F</mi></math> on real benchmarks. "
            "This paragraph provides sufficient technical context so the extracted full text passes length validation cleanly.</p>"
            "<ul><li>Zero-dependency HTML5 extraction</li><li>Preserves LaTeX math alttext</li></ul>"
            "</article><footer>Footer noise</footer></body></html>"
        ).encode("utf-8")
        html_unavailable = b"<html><body><p>HTML is not available for the source of this paper.</p></body></html>"

        papers = [
            {
                "title": "Retrieval-Augmented Verification",
                "authors": ["José García"],
                "year": 2024,
                "arxiv_id": "2401.12345",
                "source_scope": "abstract-only",
            },
            {
                "title": "Legacy Preprint Without HTML",
                "authors": ["Bob Nguyen"],
                "year": 2021,
                "arxiv_id": "2105.09876",
                "source_scope": "abstract-only",
            },
        ]

        def fake_html_fetcher(url: str, headers: dict[str, str] | None = None, timeout: int = 20) -> bytes:
            return html_ok if "2401.12345" in url else html_unavailable

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            summary = sp.fetch_arxiv_fulltext_markdown(papers, out_dir=out_dir, fetcher=fake_html_fetcher)

            self.assertEqual(summary["downloaded"], 1)
            self.assertEqual(summary["skipped"], 1)
            self.assertEqual(summary["failed"], 0)

            ft_path = out_dir / "fulltext" / "garcia2024retrieval.md"
            self.assertTrue(ft_path.exists())
            md_text = ft_path.read_text(encoding="utf-8")
            self.assertIn("## 1 Introduction", md_text)
            self.assertIn("`F_1 = 0.94`", md_text)
            self.assertIn("- Zero-dependency HTML5 extraction", md_text)
            self.assertNotIn("alert(1)", md_text)
            self.assertNotIn("Navigation bar", md_text)
            self.assertEqual(papers[0]["source_scope"], "full-text")
            self.assertEqual(papers[0]["suggested_source_scope"], "full-text")
            self.assertTrue(papers[0]["local_fulltext"].endswith("fulltext/garcia2024retrieval.md"))
            self.assertFalse((out_dir / "fulltext" / "nguyen2021legacy.md").exists())


class TestV11SearchFeatures(unittest.TestCase):
    def test_compat_text_writer_preserves_lf_newlines(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "output.txt"
            sp._write_text(path, "first\nsecond\n")
            self.assertEqual(path.read_bytes(), b"first\nsecond\n")

    def test_bm25_reorders_by_query_relevance(self) -> None:
        papers = [
            {"title": "Cooking with herbs", "abstract": "A recipe collection"},
            {"title": "Citation verification for RAG", "abstract": "citation citation verification"},
        ]
        self.assertEqual(sp.rerank_bm25("citation verification", papers)[0]["title"], papers[1]["title"])

    def test_bm25_preserves_order_for_equal_scores(self) -> None:
        papers = [{"title": "unrelated A"}, {"title": "unrelated B"}]
        self.assertEqual(sp.rerank_bm25("query", papers), papers)

    def test_arxiv_snowball_target_normalization(self) -> None:
        self.assertEqual(sp.normalize_snowball_target("2401.12345"), ("arxiv", "2401.12345"))
        self.assertEqual(sp.normalize_snowball_target("arXiv:2401.12345v2"), ("arxiv", "2401.12345"))

    def test_arxiv_snowball_resolves_seed_via_openalex(self) -> None:
        requested = []
        def fake_fetch(url, headers=None, timeout=15):
            requested.append(url)
            if "/abs/2401.12345" in url:
                return json.dumps({
                    "id": "https://openalex.org/W123",
                    "display_name": "Seed",
                    "publication_year": 2024,
                    "referenced_works": [],
                }).encode()
            return json.dumps({"results": []}).encode()
        result = sp.run_snowball("arXiv:2401.12345", fetcher=fake_fetch)
        self.assertEqual(result["metadata"]["seed_title"], "Seed")
        self.assertTrue(any("/abs/2401.12345" in url for url in requested))

    def test_cache_ttl_expires_old_cache(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "query.json"
            sp.write_daily_cache(path, {"papers": [], "metadata": {}, "source_status": {}},
                                 now_dt=sp.datetime(2025, 1, 1, tzinfo=sp.timezone.utc))
            self.assertIsNotNone(sp.load_daily_cache(path, "2025-01-01", cache_ttl_days=1))
            self.assertIsNone(sp.load_daily_cache(path, "2025-01-03", cache_ttl_days=1))

    def test_cache_ttl_zero_disables_cache_reads(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "query.json"
            sp.write_daily_cache(path, {"papers": [], "metadata": {}, "source_status": {}})
            self.assertIsNone(sp.load_daily_cache(path, cache_ttl_days=0))

    def test_clear_cache_cli_removes_only_known_cache_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp) / ".cache"
            cache.mkdir()
            (cache / "query_abcd.json").write_text("{}", encoding="utf-8")
            (cache / "search_results.json").write_text("{}", encoding="utf-8")
            (cache / "analysis_notes.json").write_text("{}", encoding="utf-8")
            (cache / "keep.txt").write_text("keep", encoding="utf-8")
            self.assertEqual(sp.main(["--clear-cache", "--out-dir", tmp]), 0)
            self.assertTrue((cache / "keep.txt").exists())
            self.assertFalse((cache / "query_abcd.json").exists())
            self.assertFalse((cache / "analysis_notes.json").exists())

    def test_doctor_checks_environment_and_connectivity(self) -> None:
        class FakeResponse:
            status = 200
            def __enter__(self): return self
            def __exit__(self, *args): return None
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(sp.urllib.request, "urlopen", return_value=FakeResponse()):
            checks = sp.run_doctor(Path(tmp))
        self.assertTrue(all(ok for _, ok, _ in checks))
        self.assertIn("PAPER_RESEARCH_EMAIL", [name for name, _, _ in checks])

    def test_cache_cli_defaults_to_one_day(self) -> None:
        self.assertEqual(sp.build_arg_parser().parse_args(["--query", "test"]).cache_ttl, 1)

    def test_cache_ttl_cli_value_reaches_search(self) -> None:
        result = {
            "metadata": {"query": "example", "total_retrieved": 0, "cache_hit": False},
            "source_status": {"openalex": {"status": "ok", "count": 0, "error": ""}},
            "papers": [],
        }
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(sp, "run_search", return_value=result) as search:
            self.assertEqual(
                sp.main(["--query", "example", "--source", "openalex", "--cache-ttl", "3", "--out-dir", tmp]),
                0,
            )
        self.assertEqual(search.call_args.kwargs["cache_ttl_days"], 3.0)

    def test_summary_displays_rank_or_explicit_none(self) -> None:
        paper = {"title": "Example", "venue": "NeurIPS", "rank_quartile": "CORE A*"}
        self.assertIn("[CORE A*]", sp.format_paper_summary_line("key", paper))
        paper["rank_quartile"] = "None"
        self.assertIn("[Rank: None]", sp.format_paper_summary_line("key", paper))

    def test_venue_quartiles_for_each_verified_percentile_band(self) -> None:
        self.assertEqual([vr.quartile_from_percentile(p) for p in (90, 60, 30, 10)],
                         ["Q1", "Q2", "Q3", "Q4"])

    def test_venue_percentile_invalid_values_return_none(self) -> None:
        for value in (None, -1, 0.9, 101, "90", True):
            with self.subTest(value=value):
                self.assertEqual(vr.quartile_from_percentile(value), "None")

    def test_openalex_journal_lookup_uses_verified_percentile(self) -> None:
        payload = {"summary_stats": {"2yr_mean_citedness": 5.2}, "topics": [{"percentile": 80}]}
        result = vr.journal_quartile("1234-567X", fetcher=lambda *a, **k: json.dumps(payload).encode())
        self.assertEqual(result, "Q1")

    def test_openalex_journal_lookup_uses_real_summary_stats_and_empty_is_none(self) -> None:
        nature_payload = {"summary_stats": {"2yr_mean_citedness": 21.59, "h_index": 1985}}
        self.assertEqual(
            vr.journal_quartile("0028-0836", fetcher=lambda *a, **k: json.dumps(nature_payload).encode()),
            "2yr-IF: 21.6 (h=1985)",
        )
        cites_only = {"summary_stats": {"2yr_mean_citedness": 5.2}}
        self.assertEqual(
            vr.journal_quartile("1234-567X", fetcher=lambda *a, **k: json.dumps(cites_only).encode()),
            "2yr-IF: 5.2",
        )
        empty_payload = {"summary_stats": {}}
        self.assertEqual(
            vr.journal_quartile("1234-567X", fetcher=lambda *a, **k: json.dumps(empty_payload).encode()),
            "None",
        )

    def test_conference_rankings_and_unknown_fallback(self) -> None:
        self.assertEqual(vr.conference_ranking("NeurIPS 2025"), "CORE A*")
        self.assertEqual(vr.conference_ranking("Proceedings of ACL 2024"), "CORE A*")
        self.assertEqual(vr.conference_ranking("EMNLP 2024"), "CORE A*")
        self.assertEqual(vr.conference_ranking("COLING 2024"), "CORE B")
        self.assertEqual(vr.conference_ranking("CTW"), "CORE C")
        self.assertEqual(vr.conference_ranking("Unknown Symposium"), "None")

    def test_unrelated_venue_acronym_text_does_not_get_a_rank(self) -> None:
        self.assertEqual(vr.conference_ranking("Journal of ACL Research"), "None")

    def test_preprints_never_receive_static_conference_rank(self) -> None:
        self.assertEqual(vr.rank_venue("arXiv preprint (NeurIPS submission)"), "None")

    def test_unknown_journals_without_issn_are_none(self) -> None:
        self.assertEqual(vr.rank_venue("Journal of Unverified Studies"), "None")


class TestV111SearchFeatures(unittest.TestCase):
    def test_openalex_retraction_parsing_and_select_field(self) -> None:
        payload = {
            "results": [
                {
                    "id": "https://openalex.org/W9001",
                    "doi": "https://doi.org/10.1000/retracted.oa",
                    "display_name": "Fabricated Benchmark Results",
                    "publication_year": 2024,
                    "is_retracted": True,
                    "cited_by_count": 11,
                    "authorships": [{"author": {"display_name": "Eve Mallory"}}],
                    "primary_location": {"source": {"display_name": "Journal of Tests"}},
                },
                {
                    "id": "https://openalex.org/W9002",
                    "doi": "https://doi.org/10.1000/clean.oa",
                    "display_name": "Verified Clean Study",
                    "publication_year": 2024,
                    "is_retracted": False,
                    "cited_by_count": 9,
                    "authorships": [{"author": {"display_name": "Ada Lovelace"}}],
                    "primary_location": {"source": {"display_name": "Journal of Tests"}},
                },
            ]
        }
        seen_urls: list[str] = []

        def fake_fetch(url: str, headers=None, timeout: int = 15) -> bytes:
            seen_urls.append(url)
            return json.dumps(payload).encode("utf-8")

        records = sp.search_openalex("benchmark", limit=5, fetcher=fake_fetch)
        self.assertEqual(len(records), 2)
        self.assertIn("is_retracted", seen_urls[0])
        self.assertIn("is_retracted", sp.OPENALEX_FULL_SELECT)
        self.assertTrue(records[0].retracted)
        self.assertIn("OpenAlex", records[0].retraction_reason or "")
        self.assertFalse(records[1].retracted)
        self.assertIsNone(records[1].retraction_reason)

    def test_crossref_retraction_signals_and_erratum_exclusion(self) -> None:
        payload = {
            "message": {
                "items": [
                    {
                        "DOI": "10.1000/orig.retracted",
                        "title": ["Original Paper Retracted via updated-by"],
                        "author": [{"given": "A", "family": "One"}],
                        "issued": {"date-parts": [[2023, 5]]},
                        "type": "journal-article",
                        "updated-by": [{"DOI": "10.1000/ret.notice", "type": "retraction"}],
                    },
                    {
                        "DOI": "10.1000/orig.withdrawn",
                        "title": ["Original Paper Withdrawn via updated-by"],
                        "author": [{"given": "B", "family": "Two"}],
                        "issued": {"date-parts": [[2023, 6]]},
                        "type": "journal-article",
                        "updated-by": [{"DOI": "10.1000/wd.notice", "type": "withdrawal"}],
                    },
                    {
                        "DOI": "10.1000/orig.relation",
                        "title": ["Original Paper Retracted via relation"],
                        "author": [{"given": "C", "family": "Three"}],
                        "issued": {"date-parts": [[2023, 7]]},
                        "type": "journal-article",
                        "relation": {"is-retracted-by": [{"id": "10.1000/ret.rel"}]},
                    },
                    {
                        "DOI": "10.1000/ret.notice",
                        "title": ["Retraction Notice: Original Paper"],
                        "author": [{"given": "D", "family": "Editor"}],
                        "issued": {"date-parts": [[2024, 1]]},
                        "type": "journal-article",
                        "update-to": [{"DOI": "10.1000/orig.retracted", "type": "retraction"}],
                    },
                    {
                        "DOI": "10.1000/clean.erratum",
                        "title": ["Clean Paper With Minor Correction"],
                        "author": [{"given": "E", "family": "Five"}],
                        "issued": {"date-parts": [[2024, 2]]},
                        "type": "journal-article",
                        "updated-by": [{"DOI": "10.1000/corr.1", "type": "correction"}],
                        "relation": {"is-corrected-by": [{"id": "10.1000/corr.1"}]},
                    },
                    {
                        "DOI": "10.1000/corr.notice",
                        "title": ["Erratum to Clean Paper"],
                        "author": [{"given": "F", "family": "Six"}],
                        "issued": {"date-parts": [[2024, 3]]},
                        "type": "journal-article",
                        "update-to": [{"DOI": "10.1000/clean.erratum", "type": "erratum"}],
                    },
                ]
            }
        }
        seen_urls: list[str] = []

        def fake_fetch(url: str, headers=None, timeout: int = 15) -> bytes:
            seen_urls.append(url)
            return json.dumps(payload).encode("utf-8")

        records = sp.search_crossref("test", limit=10, fetcher=fake_fetch)
        self.assertEqual(len(records), 6)
        self.assertIn("updated-by", seen_urls[0])
        self.assertIn("update-to", seen_urls[0])
        self.assertIn("relation", seen_urls[0])

        by_doi = {r.doi: r for r in records}
        self.assertTrue(by_doi["10.1000/orig.retracted"].retracted)
        self.assertTrue(by_doi["10.1000/orig.withdrawn"].retracted)
        self.assertTrue(by_doi["10.1000/orig.relation"].retracted)
        self.assertTrue(by_doi["10.1000/ret.notice"].retracted)
        self.assertFalse(by_doi["10.1000/clean.erratum"].retracted)
        self.assertFalse(by_doi["10.1000/corr.notice"].retracted)

    def test_exclude_retracted_flag_and_stdout_retracted_prefix(self) -> None:
        payload = {
            "results": [
                {
                    "id": "https://openalex.org/W1",
                    "doi": "https://doi.org/10.1000/bad",
                    "display_name": "Retracted Experiment",
                    "publication_year": 2024,
                    "is_retracted": True,
                    "cited_by_count": 50,
                    "authorships": [{"author": {"display_name": "Jane Doe"}}],
                    "primary_location": {"source": {"display_name": "Journal A"}},
                },
                {
                    "id": "https://openalex.org/W2",
                    "doi": "https://doi.org/10.1000/good",
                    "display_name": "Solid Study",
                    "publication_year": 2024,
                    "is_retracted": False,
                    "cited_by_count": 20,
                    "authorships": [{"author": {"display_name": "John Smith"}}],
                    "primary_location": {"source": {"display_name": "Journal B"}},
                },
            ]
        }
        raw_bytes = json.dumps(payload).encode("utf-8")

        kept_default = sp.run_search(
            query="study",
            sources=["openalex"],
            limit=5,
            fetcher=lambda *a, **k: raw_bytes,
            exclude_retracted=False,
        )
        self.assertEqual(len(kept_default["papers"]), 2)
        retracted_paper = [p for p in kept_default["papers"] if p["retracted"]][0]
        summary_line = sp.format_paper_summary_line("doe2024retracted", retracted_paper)
        self.assertIn("[RETRACTED] Retracted Experiment", summary_line)

        filtered = sp.run_search(
            query="study",
            sources=["openalex"],
            limit=5,
            fetcher=lambda *a, **k: raw_bytes,
            exclude_retracted=True,
        )
        self.assertEqual(len(filtered["papers"]), 1)
        self.assertEqual(filtered["papers"][0]["title"], "Solid Study")
        self.assertEqual(filtered["metadata"]["screening"]["excluded_by_retraction"], 1)

    def test_parse_openreview_v2_filters_replies_and_unwraps_fields(self) -> None:
        payload = json.loads((FIXTURES_DIR / "openreview_sample.json").read_text(encoding="utf-8"))
        records = sp.parse_openreview_json(payload)
        # Only the 2 root submissions with non-empty titles should remain (review & empty-title excluded).
        self.assertEqual(len(records), 2)

        first = records[0]
        self.assertEqual(first.title, "Grounded Reasoning via Sparse Verification Graphs")
        self.assertEqual(first.authors, ["Elena Rostova", "Minh Tran"])
        self.assertEqual(first.venue, "ICLR 2025 Poster")
        self.assertEqual(first.year, 2025)
        self.assertEqual(first.month, "Feb.")
        self.assertEqual(first.url, "https://openreview.net/forum?id=abc123")
        self.assertEqual(first.pdf_url, "https://openreview.net/pdf/abc123.pdf")
        self.assertEqual(first.entry_type, "inproceedings")
        self.assertEqual(first.source, "openreview")
        self.assertEqual(vr.rank_venue(first.venue), "CORE A*")

        second = records[1]
        self.assertEqual(second.year, 2024)
        self.assertEqual(second.entry_type, "misc")
        # Withdrawn submission must NEVER receive a conference rank.
        self.assertEqual(vr.rank_venue(second.venue), "None")

    def test_openreview_dict_authors_and_epmc_medline_initials(self) -> None:
        or_payload = {
            "notes": [
                {
                    "id": "O9vbXuTTqn",
                    "forum": "O9vbXuTTqn",
                    "replyto": None,
                    "pdate": 1765756800000,
                    "content": {
                        "title": {"value": "LegalCiteBench"},
                        "authors": {
                            "value": [
                                {"fullname": "Sijia Chen", "username": ""},
                                {"fullname": "Hang Yin", "username": "~Hang_Yin1"},
                            ]
                        },
                        "venue": {"value": "CoRR 2026"},
                        "pdf": {"value": "https://arxiv.org/pdf/2605.10186v1"},
                    },
                }
            ]
        }
        or_records = sp.parse_openreview_json(or_payload)
        self.assertEqual(len(or_records), 1)
        self.assertEqual(or_records[0].authors, ["Sijia Chen", "Hang Yin"])
        self.assertEqual(or_records[0].arxiv_id, "2605.10186")

        epmc_payload = {
            "resultList": {
                "result": [
                    {
                        "pmid": "99999",
                        "title": "Clinical Guide",
                        "pubYear": "2026",
                        "authorList": {
                            "author": [
                                {
                                    "fullName": "Borkowski AA",
                                    "firstName": "AA",
                                    "lastName": "Borkowski",
                                    "initials": "AA",
                                }
                            ]
                        },
                    }
                ]
            }
        }
        epmc_records = sp.parse_epmc_json(epmc_payload)
        self.assertEqual(len(epmc_records), 1)
        self.assertEqual(epmc_records[0].authors, ["A. A. Borkowski"])

    def test_search_openreview_retries_http_429(self) -> None:
        fixture_bytes = (FIXTURES_DIR / "openreview_sample.json").read_bytes()
        calls = {"count": 0}
        sleeps: list[float] = []

        class _FakeResp:
            def __enter__(self):
                return self

            def __exit__(self, *args):
                return None

            def read(self) -> bytes:
                return fixture_bytes

        def fake_urlopen(req, timeout=15):
            calls["count"] += 1
            if calls["count"] == 1:
                raise urllib.error.HTTPError(
                    req.full_url,
                    429,
                    "Too Many Requests",
                    hdrs={"Retry-After": "1"},
                    fp=io.BytesIO(b""),
                )
            return _FakeResp()

        with mock.patch.object(sp.urllib.request, "urlopen", side_effect=fake_urlopen), mock.patch.object(
            sp.time, "sleep", side_effect=sleeps.append
        ):
            records = sp.search_openreview("verification graphs", limit=5, year_from=2025)

        self.assertEqual(calls["count"], 2)
        self.assertEqual(sleeps, [1.0])
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0].year, 2025)

    def test_epmc_search_uses_core_json_and_extracts_biomedical_metadata(self) -> None:
        fixture_bytes = (FIXTURES_DIR / "epmc_sample.json").read_bytes()
        seen_urls: list[str] = []

        def fake_fetch(url: str, headers=None, timeout: int = 15) -> bytes:
            seen_urls.append(url)
            return fixture_bytes

        records = sp.search_epmc("oncology citation", limit=5, year_from=2023, min_citations=10, fetcher=fake_fetch)
        self.assertEqual(len(seen_urls), 1)
        self.assertIn("resultType=core", seen_urls[0])
        self.assertIn("format=json", seen_urls[0])
        # 2020 record filtered by year_from=2023; 2024 (35 cites) & 2023 retracted (18 cites) retained.
        self.assertEqual(len(records), 2)

        top = records[0]
        self.assertEqual(top.pmid, "39123456")
        self.assertEqual(top.pmcid, "PMC11223344")
        self.assertEqual(top.doi, "10.1038/s41591-024-00001-x")
        self.assertEqual(top.title, "Clinical LLM Citation Grounding in Oncology")
        self.assertEqual(top.abstract, "We evaluate clinical citation faithfulness across oncology decision-support benchmarks.")
        self.assertEqual(top.authors, ["Nadia Patel", "Lukas Weber"])
        self.assertEqual(top.venue, "Nature Medicine")
        self.assertEqual(top.issn, "1078-8956")
        self.assertEqual(top.volume, "30")
        self.assertEqual(top.number, "4")
        self.assertEqual(top.pages, "101-112")
        self.assertEqual(top.month, "Apr.")
        self.assertTrue(top.is_open_access)
        self.assertEqual(top.pdf_url, "https://europepmc.org/articles/PMC11223344?pdf=render")
        self.assertFalse(top.retracted)

        second = records[1]
        self.assertTrue(second.retracted)
        self.assertIn("Europe PMC", second.retraction_reason or "")

    def test_parse_sources_keeps_all_default_and_supports_openreview_epmc(self) -> None:
        self.assertEqual(sp.parse_sources("all"), ["arxiv", "openalex", "crossref"])
        self.assertEqual(sp.parse_sources("openreview"), ["openreview"])
        self.assertEqual(sp.parse_sources("epmc"), ["epmc"])
        self.assertEqual(
            sp.parse_sources("arxiv, openalex, openreview, epmc"),
            ["arxiv", "openalex", "openreview", "epmc"],
        )

    def test_screening_stats_saved_accumulated_and_cleared(self) -> None:
        or_bytes = (FIXTURES_DIR / "openreview_sample.json").read_bytes()
        epmc_bytes = (FIXTURES_DIR / "epmc_sample.json").read_bytes()

        def fake_fetch(url: str, headers=None, timeout: int = 15, **kwargs) -> bytes:
            _ = (headers, timeout, kwargs)
            if url_host_is(url, "openreview.net"):
                return or_bytes
            return epmc_bytes

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            with mock.patch.object(sp, "fetch_url", side_effect=fake_fetch), mock.patch.object(
                sp, "rank_venue", side_effect=lambda venue, *a, **k: vr.conference_ranking(venue)
            ):
                rc1 = sp.main(
                    ["--query", "verification", "--source", "openreview", "--year-from", "2025", "--topic", "stats-test", "--out-dir", str(out_dir)]
                )
                self.assertEqual(rc1, 0)
                rc2 = sp.main(
                    [
                        "--query",
                        "oncology",
                        "--source",
                        "epmc",
                        "--year-from",
                        "2023",
                        "--exclude-retracted",
                        "--topic",
                        "stats-test",
                        "--append",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
                self.assertEqual(rc2, 0)

            topic_dir = out_dir / "stats-test"
            stats_path = topic_dir / ".cache" / "screening_stats.json"
            self.assertTrue(stats_path.exists())
            stats = json.loads(stats_path.read_text(encoding="utf-8"))
            self.assertEqual(len(stats["runs"]), 2)
            totals = stats["screening_totals"]
            self.assertEqual(totals["identified_by_source"]["openreview"], 2)
            self.assertEqual(totals["identified_by_source"]["epmc"], 3)
            self.assertEqual(totals["total_identified"], 5)
            self.assertEqual(totals["excluded_by_year"], 2)
            self.assertEqual(totals["excluded_by_retraction"], 1)
            self.assertEqual(totals["retained_after_search"], 2)

            self.assertEqual(sp.main(["--clear-cache", "--topic", "stats-test", "--out-dir", str(out_dir)]), 0)
            self.assertFalse(stats_path.exists())

    def test_doctor_probes_all_five_free_sources(self) -> None:
        class FakeResponse:
            status = 200

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return None

        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(
            sp.urllib.request, "urlopen", return_value=FakeResponse()
        ):
            checks = sp.run_doctor(Path(tmp))
        names = [name for name, _, _ in checks]
        for expected in ("arXiv", "OpenAlex", "Crossref", "OpenReview", "Europe PMC"):
            self.assertIn(expected, names)

    def test_topic_slugification_path_safety_and_resolution(self) -> None:
        self.assertEqual(sp.slugify_topic("Điều khiển MPC thuần!"), "dieu-khien-mpc-thuan")
        self.assertEqual(sp.slugify_topic("../../etc/passwd"), "etc-passwd")
        self.assertEqual(sp.slugify_topic("   "), "")

        base = Path("paper-research")
        self.assertEqual(sp.resolve_topic_out_dir(base, ""), base)
        self.assertEqual(sp.resolve_topic_out_dir(base, "Pure MPC"), base / "pure-mpc")
        # Avoids double-nesting when out-dir already ends with the topic slug.
        self.assertEqual(sp.resolve_topic_out_dir(base / "pure-mpc", "pure-mpc"), base / "pure-mpc")

    def test_url_host_is_rejects_spoofed_hosts(self) -> None:
        self.assertTrue(sp.url_host_is("https://arxiv.org/abs/2401.12345", "arxiv.org"))
        self.assertTrue(sp.url_host_is("https://export.arxiv.org/api/query", "arxiv.org"))
        self.assertTrue(sp.url_host_is("https://doi.org/10.1000/xyz", "doi.org"))
        self.assertFalse(sp.url_host_is("https://arxiv.org.evil.test/abs/2401.12345", "arxiv.org"))
        self.assertFalse(sp.url_host_is("https://evil.test/?redirect=arxiv.org", "arxiv.org"))
        self.assertFalse(sp.url_host_is("https://notarxiv.org/abs/2401.12345", "arxiv.org"))
        self.assertFalse(sp.url_host_is("", "arxiv.org"))

    def test_snowball_fuzzy_title_clear_vs_ambiguous_and_pick(self) -> None:
        clear_payload = json.dumps(
            {
                "results": [
                    {
                        "id": "https://openalex.org/W9001",
                        "doi": "https://doi.org/10.1000/vericite.2025",
                        "display_name": "VeriCite: Reliable Citations in Retrieval-Augmented Generation",
                        "publication_year": 2025,
                        "cited_by_count": 40,
                        "authorships": [{"author": {"display_name": "Hong Qian"}}],
                        "referenced_works": ["https://openalex.org/W9002"],
                    },
                    {
                        "id": "https://openalex.org/W9099",
                        "doi": "https://doi.org/10.1000/unrelated.2024",
                        "display_name": "Quantum Error Correction with Surface Codes",
                        "publication_year": 2024,
                        "cited_by_count": 12,
                        "authorships": [{"author": {"display_name": "Alice Bob"}}],
                        "referenced_works": [],
                    },
                ]
            }
        ).encode("utf-8")
        ref_payload = json.dumps(
            {
                "results": [
                    {
                        "id": "https://openalex.org/W9002",
                        "doi": "https://doi.org/10.1000/ref.2023",
                        "display_name": "Foundations of Citation Auditing",
                        "publication_year": 2023,
                        "cited_by_count": 25,
                        "authorships": [{"author": {"display_name": "Grace Hopper"}}],
                        "primary_location": {"source": {"display_name": "ACL"}},
                        "referenced_works": [],
                    }
                ]
            }
        ).encode("utf-8")
        empty_payload = json.dumps({"results": []}).encode("utf-8")

        def clear_fetch(url: str, headers=None, timeout: int = 15, **kwargs) -> bytes:
            _ = (headers, timeout, kwargs)
            if "search=" in url:
                return clear_payload
            if "cites" in url:
                return empty_payload
            return ref_payload

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            stdout_buf = io.StringIO()
            with mock.patch.object(sp, "fetch_url", side_effect=clear_fetch), mock.patch.object(
                sp, "rank_venue", return_value="None"
            ), mock.patch.object(sys, "stdout", stdout_buf):
                rc = sp.main(
                    [
                        "--snowball",
                        "VeriCite Reliable Citations in Retrieval-Augmented Generation",
                        "--limit",
                        "5",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
            self.assertEqual(rc, 0)
            out_text = stdout_buf.getvalue()
            self.assertIn("[SEED RESOLVED]", out_text)
            self.assertIn("W9001", out_text)
            self.assertIn("10.1000/vericite.2025", out_text)

        ambig_payload = json.dumps(
            {
                "results": [
                    {
                        "id": "https://openalex.org/W8001",
                        "doi": "https://doi.org/10.1000/mpc.one",
                        "display_name": "Model Predictive Control for Mobile Robots",
                        "publication_year": 2023,
                        "cited_by_count": 30,
                        "authorships": [{"author": {"display_name": "Ada Lovelace"}}],
                        "referenced_works": [],
                    },
                    {
                        "id": "https://openalex.org/W8002",
                        "doi": "https://doi.org/10.1000/mpc.two",
                        "display_name": "Model Predictive Control for Mobile Robot",
                        "publication_year": 2024,
                        "cited_by_count": 20,
                        "authorships": [{"author": {"display_name": "Alan Turing"}}],
                        "referenced_works": ["https://openalex.org/W9002"],
                    },
                ]
            }
        ).encode("utf-8")

        def ambig_fetch(url: str, headers=None, timeout: int = 15, **kwargs) -> bytes:
            _ = (headers, timeout, kwargs)
            if "search=" in url:
                return ambig_payload
            if "cites" in url:
                return empty_payload
            return ref_payload

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            err_buf = io.StringIO()
            with mock.patch.object(sp, "fetch_url", side_effect=ambig_fetch), mock.patch.object(
                sys, "stderr", err_buf
            ):
                rc_amb = sp.main(
                    [
                        "--snowball",
                        "Model Predictive Control Mobile",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
            self.assertEqual(rc_amb, 2)
            self.assertIn("Ambiguous or weak title match", err_buf.getvalue())
            self.assertIn("W8001", err_buf.getvalue())
            self.assertIn("W8002", err_buf.getvalue())

            stdout_pick = io.StringIO()
            with mock.patch.object(sp, "fetch_url", side_effect=ambig_fetch), mock.patch.object(
                sp, "rank_venue", return_value="None"
            ), mock.patch.object(sys, "stdout", stdout_pick):
                rc_pick = sp.main(
                    [
                        "--snowball",
                        "Model Predictive Control Mobile",
                        "--pick",
                        "2",
                        "--out-dir",
                        str(out_dir),
                    ]
                )
            self.assertEqual(rc_pick, 0)
            self.assertIn("[SEED RESOLVED]", stdout_pick.getvalue())
            self.assertIn("Model Predictive Control for Mobile Robot", stdout_pick.getvalue())

    def test_snowball_multihop_depth2_cycle_caps_bm25_and_batch_fallback(self) -> None:
        works = {
            "W1000": {
                "id": "https://openalex.org/W1000",
                "doi": "https://doi.org/10.1000/seed",
                "display_name": "Seed Study on RAG Verification",
                "publication_year": 2024,
                "cited_by_count": 50,
                "authorships": [{"author": {"display_name": "S. Seed"}}],
                "referenced_works": ["https://openalex.org/W1001", "https://openalex.org/W1009"],
            },
            "W1001": {
                "id": "https://openalex.org/W1001",
                "doi": "https://doi.org/10.1000/wa",
                "display_name": "Hop One Citation Graph Verification",
                "publication_year": 2023,
                "cited_by_count": 40,
                "authorships": [{"author": {"display_name": "A. One"}}],
                "referenced_works": ["https://openalex.org/W1000", "https://openalex.org/W1002", "https://openalex.org/W1003"],
                "abstract_inverted_index": {"citation": [0], "graph": [1], "verification": [2]},
            },
            "W1009": {
                "id": "https://openalex.org/W1009",
                "doi": "https://doi.org/10.1000/wold",
                "display_name": "Too Old Study",
                "publication_year": 2015,
                "cited_by_count": 100,
                "authorships": [{"author": {"display_name": "O. Old"}}],
                "referenced_works": [],
            },
            "W1002": {
                "id": "https://openalex.org/W1002",
                "doi": "https://doi.org/10.1000/wb",
                "display_name": "Hop Two Graph Verification Benchmark",
                "publication_year": 2022,
                "cited_by_count": 15,
                "authorships": [{"author": {"display_name": "B. Two"}}],
                "referenced_works": ["https://openalex.org/W1001"],
                "abstract_inverted_index": {"citation": [0], "graph": [1], "benchmark": [2]},
            },
            "W1003": {
                "id": "https://openalex.org/W1003",
                "doi": "https://doi.org/10.1000/wc",
                "display_name": "Hop Two Unrelated Weather Forecast",
                "publication_year": 2022,
                "cited_by_count": 90,
                "authorships": [{"author": {"display_name": "C. Two"}}],
                "referenced_works": [],
                "abstract_inverted_index": {"rainfall": [0], "forecast": [1], "model": [2]},
            },
        }
        batch_414_triggered = {"done": False}

        def graph_fetch(url: str, headers=None, timeout: int = 15, **kwargs) -> bytes:
            _ = (headers, timeout, kwargs)
            decoded = sp.urllib.parse.unquote(url)
            if "/works/W1000" in decoded:
                return json.dumps(works["W1000"]).encode("utf-8")
            if "cites:" in decoded:
                return json.dumps({"results": []}).encode("utf-8")
            if "openalex:" in decoded:
                frag = decoded.split("openalex:", 1)[1].split(",", 1)[0].split("&", 1)[0]
                req_ids = [x for x in frag.split("|") if x]
                if len(req_ids) > 1 and not batch_414_triggered["done"]:
                    batch_414_triggered["done"] = True
                    raise sp.urllib.error.HTTPError(url, 414, "URI Too Long", {}, None)
                return json.dumps({"results": [works[i] for i in req_ids if i in works]}).encode("utf-8")
            return json.dumps({"results": []}).encode("utf-8")

        with mock.patch.object(sp, "rank_venue", return_value="None"):
            res = sp.run_snowball(
                seed="W1000",
                depth=2,
                direction="backward",
                year_from=2020,
                max_per_hop=1,
                max_nodes=2,
                query_hint="citation graph verification",
                fetcher=graph_fetch,
                use_cache=False,
            )

        self.assertTrue(batch_414_triggered["done"])
        papers = res["papers"]
        self.assertEqual(len(papers), 2)
        oa_ids = [p["openalex_id"] for p in papers]
        # Cycle back to W1000 ignored, W1009 filtered by year, BM25 picks W1002 over higher-cited W1003.
        self.assertEqual(oa_ids, ["W1001", "W1002"])
        self.assertEqual(papers[0]["hop"], 1)
        self.assertEqual(papers[1]["hop"], 2)
        self.assertTrue(all(p["discovery_method"] == "snowball" for p in papers))
        self.assertTrue(all(p["seed_id"] == "W1000" for p in papers))
        by_hop = res["metadata"]["screening"]["snowball"]["by_hop"]
        self.assertEqual(by_hop["hop_1"]["kept"], 1)
        self.assertEqual(by_hop["hop_2"]["kept"], 1)

    def test_hybrid_append_overlap_and_dual_branch_screening_stats(self) -> None:
        proto_openalex = json.dumps(
            {
                "results": [
                    {
                        "id": "https://openalex.org/W2001",
                        "doi": "https://doi.org/10.1000/p1",
                        "display_name": "Protocol Only Study",
                        "publication_year": 2024,
                        "cited_by_count": 10,
                        "authorships": [{"author": {"display_name": "P. One"}}],
                    },
                    {
                        "id": "https://openalex.org/W2002",
                        "doi": "https://doi.org/10.1000/p2",
                        "display_name": "Shared Overlap Study",
                        "publication_year": 2024,
                        "cited_by_count": 20,
                        "authorships": [{"author": {"display_name": "P. Two"}}],
                    },
                ]
            }
        ).encode("utf-8")
        seed_work = json.dumps(
            {
                "id": "https://openalex.org/W2000",
                "doi": "https://doi.org/10.1000/seed1",
                "display_name": "Hybrid Seed",
                "publication_year": 2024,
                "cited_by_count": 30,
                "authorships": [{"author": {"display_name": "S. Seed"}}],
                "referenced_works": ["https://openalex.org/W2002", "https://openalex.org/W2003"],
            }
        ).encode("utf-8")
        snow_back = json.dumps(
            {
                "results": [
                    {
                        "id": "https://openalex.org/W2002",
                        "doi": "https://doi.org/10.1000/p2",
                        "display_name": "Shared Overlap Study",
                        "publication_year": 2024,
                        "cited_by_count": 20,
                        "authorships": [{"author": {"display_name": "P. Two"}}],
                    },
                    {
                        "id": "https://openalex.org/W2003",
                        "doi": "https://doi.org/10.1000/p3",
                        "display_name": "Snowball Exclusive Study",
                        "publication_year": 2023,
                        "cited_by_count": 15,
                        "authorships": [{"author": {"display_name": "P. Three"}}],
                    },
                ]
            }
        ).encode("utf-8")

        def hybrid_fetch(url: str, headers=None, timeout: int = 15, **kwargs) -> bytes:
            _ = (headers, timeout, kwargs)
            decoded = sp.urllib.parse.unquote(url)
            if "/works/W2000" in decoded:
                return seed_work
            if "cites:" in decoded:
                return json.dumps({"results": []}).encode("utf-8")
            if "openalex:" in decoded:
                return snow_back
            return proto_openalex

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            with mock.patch.object(sp, "fetch_url", side_effect=hybrid_fetch), mock.patch.object(
                sp, "rank_venue", return_value="None"
            ):
                self.assertEqual(
                    sp.main(["--query", "hybrid", "--source", "openalex", "--limit", "5", "--topic", "hybrid", "--out-dir", str(out_dir)]),
                    0,
                )
                self.assertEqual(
                    sp.main(
                        [
                            "--snowball",
                            "W2000",
                            "--direction",
                            "backward",
                            "--limit",
                            "5",
                            "--topic",
                            "hybrid",
                            "--append",
                            "--out-dir",
                            str(out_dir),
                        ]
                    ),
                    0,
                )

            topic_dir = out_dir / "hybrid"
            saved = json.loads((topic_dir / ".cache" / "search_results.json").read_text(encoding="utf-8"))
            by_doi = {p["doi"]: p for p in saved["papers"]}
            self.assertEqual(len(by_doi), 3)
            self.assertEqual(by_doi["10.1000/p1"]["discovery_method"], "protocol")
            self.assertEqual(by_doi["10.1000/p2"]["discovery_method"], "both")
            self.assertEqual(by_doi["10.1000/p3"]["discovery_method"], "snowball")
            self.assertEqual(by_doi["10.1000/p3"]["hop"], 1)

            stats = json.loads((topic_dir / ".cache" / "screening_stats.json").read_text(encoding="utf-8"))
            self.assertEqual(stats["protocol_totals"]["total_identified"], 2)
            self.assertEqual(stats["snowball_totals"]["seed_count"], 1)
            self.assertEqual(stats["snowball_totals"]["total_identified"], 2)
            self.assertEqual(stats["snowball_totals"]["overlap_with_protocol"], 1)
            self.assertEqual(stats["snowball_totals"]["unique_from_snowball"], 1)
            self.assertEqual(stats["snowball_totals"]["by_hop"]["hop_1"]["kept"], 2)

    def test_openalex_and_crossref_retry_http_429_with_backoff(self) -> None:
        oa_ok = json.dumps(
            {
                "results": [
                    {
                        "id": "https://openalex.org/W4291",
                        "doi": "https://doi.org/10.1000/oa429",
                        "display_name": "RAG Verification Study",
                        "publication_year": 2024,
                        "cited_by_count": 12,
                        "authorships": [{"author": {"display_name": "Ada Lovelace"}}],
                    }
                ]
            }
        ).encode("utf-8")
        cr_ok = json.dumps(
            {
                "message": {
                    "items": [
                        {
                            "DOI": "10.1000/cr429",
                            "title": ["Citation Verification Methods"],
                            "author": [{"given": "Grace", "family": "Hopper"}],
                            "issued": {"date-parts": [[2024]]},
                        }
                    ]
                }
            }
        ).encode("utf-8")

        for label, search_fn, ok_bytes in (
            ("openalex", sp.search_openalex, oa_ok),
            ("crossref", sp.search_crossref, cr_ok),
        ):
            attempts = {"n": 0}
            sleeps: list[float] = []

            class _FakeResp:
                def __enter__(self):
                    return self

                def __exit__(self, *args):
                    return None

                def read(self):
                    return ok_bytes

            def fake_urlopen(req, timeout=15):
                _ = (req, timeout)
                attempts["n"] += 1
                if attempts["n"] <= 2:
                    raise sp.urllib.error.HTTPError(
                        "https://example.org", 429, "Too Many Requests", {}, None
                    )
                return _FakeResp()

            with mock.patch.object(sp.urllib.request, "urlopen", side_effect=fake_urlopen), mock.patch.object(
                sp.time, "sleep", side_effect=lambda d: sleeps.append(d)
            ):
                # Pass explicit deterministic backoff via default fetch_url.
                records = search_fn(query="verification", limit=3, fetcher=lambda url, headers=None, timeout=15: sp.fetch_url(
                    url, headers=headers, timeout=timeout, sleep_fn=lambda d: sleeps.append(d)
                ))
            self.assertEqual(len(records), 1, label)
            self.assertEqual(attempts["n"], 3, label)
            self.assertEqual(sleeps, [2.0, 4.0], label)

    def test_off_topic_suspect_flagging_and_stdout_marker(self) -> None:
        papers = [
            {
                "title": "Counter-UAS Drone Detection",
                "abstract": "Radar fusion for drone swarms.",
                "discovery_method": "protocol",
                "year": 2024,
                "source": "openalex",
            },
            {
                "title": "Agricultural Soil Moisture Trends",
                "abstract": "Irrigation schedules for maize crops.",
                "discovery_method": "protocol",
                "year": 2024,
                "source": "crossref",
            },
            {
                "title": "Foundational Signal Processing",
                "abstract": "Classic spectral analysis textbook.",
                "discovery_method": "snowball",
                "year": 2020,
                "source": "openalex-backward",
            },
        ]
        flagged = sp.flag_off_topic_records("counter drone detection", papers)
        self.assertEqual(flagged, 1)
        self.assertFalse(papers[0]["off_topic_suspect"])
        self.assertTrue(papers[1]["off_topic_suspect"])
        # Pure snowball papers are never flagged off-topic by keyword overlap alone.
        self.assertFalse(papers[2]["off_topic_suspect"])
        summary = sp.format_paper_summary_line("soil2024agri", papers[1])
        self.assertIn("[OFF-TOPIC?]", summary)


if __name__ == "__main__":
    unittest.main()
