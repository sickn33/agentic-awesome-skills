"""Offline unit tests for scripts/build_bib.py."""

from __future__ import annotations

import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import build_bib as bb  # noqa: E402
import search_papers as sp  # noqa: E402
from _common import url_host_is  # noqa: E402

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class TestBuildBibCore(unittest.TestCase):
    def _load_fixture_entries(self) -> list[bb.BibEntry]:
        arxiv_recs = sp.parse_arxiv_xml((FIXTURES_DIR / "arxiv_sample.xml").read_text(encoding="utf-8"))
        openalex_recs = sp.parse_openalex_json(
            json.loads((FIXTURES_DIR / "openalex_sample.json").read_text(encoding="utf-8"))
        )
        crossref_recs = sp.parse_crossref_json(
            json.loads((FIXTURES_DIR / "crossref_sample.json").read_text(encoding="utf-8"))
        )
        entries: list[bb.BibEntry] = []
        for rec in arxiv_recs + openalex_recs + crossref_recs:
            d = rec.to_dict()
            entries.append(
                bb.BibEntry(
                    entry_type=d["entry_type"],
                    title=d["title"],
                    authors=d["authors"],
                    year=d["year"],
                    venue=d["venue"],
                    volume=d["volume"],
                    number=d["number"],
                    pages=d["pages"],
                    month=d["month"],
                    doi=d["doi"],
                    arxiv_id=d["arxiv_id"],
                    primary_category=d["primary_category"],
                    url=d["url"],
                    abstract=d["abstract"],
                    citation_count=d["citation_count"],
                    source=d["source"],
                )
            )
        return entries

    def test_default_out_dir_is_paper_research(self) -> None:
        args = bb.build_arg_parser().parse_args([])
        self.assertEqual(args.out_dir, "paper-research")

    def test_dedupe_merges_arxiv_openalex_crossref_and_upgrades_preprint(self) -> None:
        raw_entries = self._load_fixture_entries()
        self.assertEqual(len(raw_entries), 6)

        merged, added, dups = bb.deduplicate_and_merge([], raw_entries)
        self.assertEqual(len(merged), 4)
        self.assertEqual(added, 4)
        self.assertEqual(dups, 2)

        upgraded = merged[0]
        self.assertEqual(upgraded.cite_key, "garcia2024retrieval")
        self.assertEqual(upgraded.entry_type, "inproceedings")
        self.assertEqual(upgraded.doi, "10.1145/3600001.3600002")
        self.assertEqual(upgraded.arxiv_id, "2401.12345")
        self.assertEqual(upgraded.venue, "Proceedings of ACL & NLP 2024")
        self.assertEqual(upgraded.citation_count, 42)
        self.assertEqual(len(upgraded.authors), 4)

        keys = [e.cite_key for e in merged]
        self.assertIn("garcia2024retrievala", keys)
        self.assertEqual(len(keys), len(set(keys)))

    def test_latex_escaping_and_round_trip_idempotency(self) -> None:
        sample = "100% of A & B: #1_test ($50) ~ ^ {braces}"
        escaped = bb.escape_latex(sample)
        self.assertIn(r"\%", escaped)
        self.assertIn(r"\&", escaped)
        self.assertIn(r"\#", escaped)
        self.assertIn(r"\_", escaped)
        self.assertIn(r"\$", escaped)
        self.assertIn(r"\{braces\}", escaped)
        self.assertEqual(bb.unescape_latex(escaped), sample)

        entries, _, _ = bb.deduplicate_and_merge([], self._load_fixture_entries())
        bib_v1 = bb.render_bibtex(entries)
        parsed = bb.parse_bibtex_text(bib_v1)
        self.assertEqual(len(parsed), len(entries))
        bib_v2 = bb.render_bibtex(parsed)
        self.assertEqual(bib_v1, bib_v2)

    def test_incremental_merge_preserves_existing_keys_and_matrix_notes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            batch1_recs = sp.parse_arxiv_xml((FIXTURES_DIR / "arxiv_sample.xml").read_text(encoding="utf-8"))
            (cache_dir / "search_results.json").write_text(
                json.dumps({"papers": [r.to_dict() for r in batch1_recs]}, indent=2),
                encoding="utf-8",
            )

            # Default --input automatically reads <out-dir>/.cache/search_results.json.
            rc1 = bb.main(["--out-dir", str(out_dir)])
            self.assertEqual(rc1, 0)

            matrix_path = out_dir / "literature_matrix.md"
            matrix_text = matrix_path.read_text(encoding="utf-8")
            self.assertIn("| Source Scope | Topic/Tag | Summary / Notes |", matrix_text)
            self.assertIn("| `abstract-only` |", matrix_text)
            self.assertNotIn("_TBD_", matrix_text)
            self.assertIn("We propose an end-to-end citation_verification pipeline", matrix_text)
            # Manually edit 1 row's summary note + upgrade Source Scope to full-text.
            lines = matrix_text.splitlines()
            for idx, ln in enumerate(lines):
                if "`garcia2024retrieval`" in ln:
                    parts = ln.split("|")
                    parts[6] = " `full-text` "
                    parts[8] = " Graph citation audit — Core baseline for gap 1 "
                    lines[idx] = "|".join(parts)
            matrix_path.write_text("\n".join(lines) + "\n", encoding="utf-8")

            oa_recs = sp.parse_openalex_json(
                json.loads((FIXTURES_DIR / "openalex_sample.json").read_text(encoding="utf-8"))
            )
            cr_recs = sp.parse_crossref_json(
                json.loads((FIXTURES_DIR / "crossref_sample.json").read_text(encoding="utf-8"))
            )
            batch2_path = cache_dir / "batch2.json"
            batch2_path.write_text(
                json.dumps({"papers": [r.to_dict() for r in oa_recs + cr_recs]}, indent=2),
                encoding="utf-8",
            )

            rc2 = bb.main(["--input", str(batch2_path), "--out-dir", str(out_dir)])
            self.assertEqual(rc2, 0)

            final_bib = (out_dir / "references.bib").read_text(encoding="utf-8")
            final_matrix = matrix_path.read_text(encoding="utf-8")

            self.assertIn("@inproceedings{garcia2024retrieval,", final_bib)
            self.assertIn("garcia2024retrievala", final_bib)
            self.assertIn("kowalski2023bibtex", final_bib)
            self.assertIn("| `garcia2024retrieval` |", final_matrix)
            garcia_line = [ln for ln in final_matrix.splitlines() if "`garcia2024retrieval`" in ln][0]
            self.assertIn("| `full-text` |", garcia_line)
            self.assertIn("Graph citation audit", garcia_line)
            self.assertIn("Core baseline for gap 1", final_matrix)
            self.assertIn("10.1145/3600001.3600002", final_matrix)
            kowalski_line = [ln for ln in final_matrix.splitlines() if "`kowalski2023bibtex`" in ln][0]
            self.assertIn("| `abstract-only` |", kowalski_line)
            self.assertIn("Evaluates LaTeX escaping and key stability.", kowalski_line)

    def test_source_scope_legacy_matrix_upgrade_and_json_override(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            out_dir.mkdir(parents=True, exist_ok=True)
            legacy_matrix = out_dir / "literature_matrix.md"
            legacy_matrix.write_text(
                "\n".join(
                    [
                        "# Literature Matrix",
                        "",
                        "| Cite Key | Title | Authors | Year | Venue | DOI/URL | Method/Contribution | Limitations | Relevance/Novelty Notes |",
                        "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
                        "| `garcia2024retrieval` | Old Title | José García | 2024 | arXiv | - | Legacy note | Legacy limit | Legacy rel |",
                    ]
                )
                + "\n",
                encoding="utf-8",
            )
            parsed_notes = bb.parse_existing_matrix_notes(legacy_matrix)
            self.assertEqual(
                parsed_notes["garcia2024retrieval"],
                ("abstract-only", "", "Legacy note", "Legacy limit", "Legacy rel"),
            )

            json_path = out_dir / "papers.json"
            json_path.write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Open Access Full Text Paper",
                                "authors": ["Ada Lovelace"],
                                "year": 2025,
                                "venue": "Open Science Journal",
                                "doi": "10.1000/oa.2025.1",
                                "source": "openalex",
                                "source_scope": "full-text",
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )
            rc = bb.main(["--input", str(json_path), "--out-dir", str(out_dir)])
            self.assertEqual(rc, 0)
            rendered = legacy_matrix.read_text(encoding="utf-8")
            self.assertIn("| `lovelace2025open` |", rendered)
            lovelace_line = [ln for ln in rendered.splitlines() if "`lovelace2025open`" in ln][0]
            self.assertIn("| `full-text` |", lovelace_line)
            self.assertIn("| Open Science Journal |", lovelace_line)

    def test_ieee_citation_formatting_real_metadata_only(self) -> None:
        full_entry = bb.BibEntry(
            cite_key="kowalski2023bibtex",
            entry_type="article",
            title="BibTeX Hygiene in Automated Academic Writing",
            authors=["Łukasz Kowalski", "Alice Smith"],
            year=2023,
            month="Nov.",
            venue="Information Processing & Management",
            volume="60",
            number="6",
            pages="100123-100139",
        )
        self.assertEqual(
            bb.format_ieee_citation(full_entry),
            '[kowalski2023bibtex] Ł. Kowalski and A. Smith, "BibTeX Hygiene in Automated Academic Writing," Information Processing & Management, vol. 60, no. 6, pp. 100123-100139, Nov. 2023.',
        )

        # Missing vol/no/pp/month must be cleanly omitted (never fabricated).
        partial_entry = bb.BibEntry(
            cite_key="nguyen2021legacy",
            entry_type="misc",
            title="Legacy Preprint Without DOI",
            authors=["Bob Nguyen"],
            year=2021,
            venue="arXiv preprint",
            arxiv_id="2105.09876",
        )
        ieee_partial = bb.format_ieee_citation(partial_entry)
        self.assertEqual(
            ieee_partial,
            '[nguyen2021legacy] B. Nguyen, "Legacy Preprint Without DOI," arXiv preprint arXiv:2105.09876, 2021.',
        )
        self.assertNotIn("vol.", ieee_partial)
        self.assertNotIn("no.", ieee_partial)
        self.assertNotIn("pp.", ieee_partial)

    def test_export_ris_combined_and_standalone(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            entries = self._load_fixture_entries()
            (cache_dir / "search_results.json").write_text(
                json.dumps({"papers": [e.__dict__ for e in entries]}),
                encoding="utf-8",
            )

            rc1 = bb.main(["--out-dir", str(out_dir), "--export-ris"])
            self.assertEqual(rc1, 0)
            ris_path = out_dir / "papers.ris"
            self.assertTrue(ris_path.exists())
            ris_text = ris_path.read_text(encoding="utf-8")
            self.assertIn("TY  - CONF", ris_text)
            self.assertIn("TY  - JOUR", ris_text)
            self.assertIn("ID  - garcia2024retrieval", ris_text)
            self.assertIn("AU  - José García", ris_text)
            self.assertIn("DO  - 10.1145/3600001.3600002", ris_text)
            self.assertIn("ER  - ", ris_text)
            self.assertEqual(ris_text.count("ER  - "), 4)

            # Standalone RIS export directly from existing references.bib (no JSON needed).
            (cache_dir / "search_results.json").unlink()
            ris_path.unlink()
            rc2 = bb.main(["--out-dir", str(out_dir), "--export-ris"])
            self.assertEqual(rc2, 0)
            self.assertTrue(ris_path.exists())
            self.assertEqual(ris_path.read_text(encoding="utf-8").count("ER  - "), 4)

    def test_check_links_reports_ok_broken_and_missing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            out_dir.mkdir(parents=True, exist_ok=True)
            bib_path = out_dir / "references.bib"
            bib_path.write_text(
                "\n\n".join(
                    [
                        "@article{ok2024paper,\n  title = {Good Paper},\n  year = {2024},\n  doi = {10.1000/ok}\n}",
                        "@misc{broken2024paper,\n  title = {Dead Link Paper},\n  year = {2024},\n  url = {https://dead.example.org/404}\n}",
                        "@misc{nolink2024paper,\n  title = {No Link Paper},\n  year = {2024}\n}",
                    ]
                )
                + "\n",
                encoding="utf-8",
            )

            def fake_probe(url: str, timeout: int = 10) -> tuple[bool, int | None, str]:
                if "10.1000/ok" in url:
                    return (True, 200, "OK")
                return (False, 404, "HTTP 404: Not Found")

            report = bb.check_bib_links(bib_path, probe_fn=fake_probe)
            self.assertEqual(report["total"], 3)
            self.assertEqual(len(report["ok"]), 1)
            self.assertEqual(len(report["broken"]), 1)
            self.assertEqual(len(report["missing"]), 1)
            self.assertEqual(report["broken"][0]["cite_key"], "broken2024paper")
            self.assertEqual(report["missing"][0]["cite_key"], "nolink2024paper")

            # CLI exit code is 1 when broken/missing exist, and 0 when all pass.
            with mock.patch.object(bb, "probe_http_link", side_effect=fake_probe):
                rc_fail = bb.main(["--out-dir", str(out_dir), "--check-links"])
                self.assertEqual(rc_fail, 1)

            bib_path.write_text(
                "@article{ok2024paper,\n  title = {Good Paper},\n  year = {2024},\n  doi = {10.1000/ok}\n}\n",
                encoding="utf-8",
            )
            with mock.patch.object(bb, "probe_http_link", side_effect=fake_probe):
                rc_pass = bb.main(["--out-dir", str(out_dir), "--check-links"])
                self.assertEqual(rc_pass, 0)

    def test_language_detection_and_vi_en_matrix_switching(self) -> None:
        self.assertEqual(
            bb.detect_language("Kiểm tra trùng ý tưởng về RAG citation verification giúp mình"),
            "vi",
        )
        self.assertEqual(
            bb.detect_language("Check novelty for retrieval augmented generation verification"),
            "en",
        )

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            entries = self._load_fixture_entries()
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "metadata": {"query": "retrieval augmented generation"},
                        "papers": [e.__dict__ for e in entries],
                    }
                ),
                encoding="utf-8",
            )

            # 1. Explicit --lang vi --allow-untranslated renders Vietnamese headers with flagged snippets.
            rc_vi = bb.main(["--out-dir", str(out_dir), "--lang", "vi", "--allow-untranslated", "--export-ris"])
            self.assertEqual(rc_vi, 0)
            matrix_path = out_dir / "literature_matrix.md"
            vi_text = matrix_path.read_text(encoding="utf-8")
            self.assertIn("# Ma trận Tổng quan Tài liệu", vi_text)
            self.assertNotIn("(Literature Matrix)", vi_text)
            self.assertIn("| Nguồn & Chỉ số | DOI/URL | Phạm vi nguồn | Chủ đề / Nhãn | Tóm tắt / Ghi chú |", vi_text)
            self.assertNotIn("(Title)", vi_text)
            self.assertNotIn("_Chưa phân tích_", vi_text)
            self.assertIn("We propose an end-to-end citation_verification pipeline", vi_text)
            self.assertIn("_[Chưa dịch sang tiếng Việt]_", vi_text)
            # Original English title & BibTeX/RIS remain canonical.
            self.assertIn("Retrieval-Augmented Verification: Stopping 100% of Citation Hallucinations & Drift", vi_text)
            bib_text = (out_dir / "references.bib").read_text(encoding="utf-8")
            self.assertIn("@inproceedings{garcia2024retrieval,", bib_text)
            ris_text = (out_dir / "papers.ris").read_text(encoding="utf-8")
            self.assertIn("TI  - Retrieval-Augmented Verification", ris_text)
            self.assertIn("VL  - 60", ris_text)

            # Edit 1 row with Vietnamese notes + upgrade to full-text.
            vi_lines = vi_text.splitlines()
            for idx, ln in enumerate(vi_lines):
                if "`garcia2024retrieval`" in ln:
                    parts = ln.split("|")
                    parts[6] = " `full-text` "
                    parts[8] = " Kiểm chứng trích dẫn RAG — Baseline cốt lõi "
                    vi_lines[idx] = "|".join(parts)
            matrix_path.write_text("\n".join(vi_lines) + "\n", encoding="utf-8")

            # 2. Re-run with explicit --lang auto --allow-untranslated preserves existing Vietnamese matrix + notes.
            rc_auto = bb.main(["--out-dir", str(out_dir), "--lang", "auto", "--allow-untranslated"])
            self.assertEqual(rc_auto, 0)
            auto_text = matrix_path.read_text(encoding="utf-8")
            self.assertIn("# Ma trận Tổng quan Tài liệu", auto_text)
            self.assertNotIn("(Literature Matrix)", auto_text)
            garcia_auto = [ln for ln in auto_text.splitlines() if "`garcia2024retrieval`" in ln][0]
            self.assertIn("| `full-text` |", garcia_auto)
            self.assertIn("Kiểm chứng trích dẫn RAG", garcia_auto)

            # 3. Switching to --lang en updates headers while preserving custom notes & auto summaries.
            rc_en = bb.main(["--out-dir", str(out_dir), "--lang", "en"])
            self.assertEqual(rc_en, 0)
            en_text = matrix_path.read_text(encoding="utf-8")
            self.assertIn("# Literature Matrix", en_text)
            self.assertIn("| Venue & Metrics | DOI/URL | Source Scope | Topic/Tag | Summary / Notes |", en_text)
            garcia_en = [ln for ln in en_text.splitlines() if "`garcia2024retrieval`" in ln][0]
            self.assertIn("| `full-text` |", garcia_en)
            self.assertIn("Kiểm chứng trích dẫn RAG", garcia_en)

    def test_verify_draft_citations_pass_and_fail(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            drafts_dir = out_dir / "drafts"
            drafts_dir.mkdir(parents=True, exist_ok=True)
            entries, _, _ = bb.deduplicate_and_merge([], self._load_fixture_entries())
            bib_path = out_dir / "references.bib"
            bib_path.write_text(bb.render_bibtex(entries), encoding="utf-8")

            good_draft = drafts_dir / "good.tex"
            good_draft.write_text(
                (
                    "Contact author@example.com for code.\n"
                    "Prior work \\cite{garcia2024retrieval, kowalski2023bibtex} "
                    "and \\citep[Section 2]{garcia2024retrievala} show strong results.\n"
                ),
                encoding="utf-8",
            )
            # Write a literature_matrix where garcia2024retrieval is full-text and others are abstract-only.
            matrix_path = out_dir / "literature_matrix.md"
            matrix_path.write_text(
                bb.render_literature_matrix(
                    entries,
                    existing_notes={"garcia2024retrieval": ("full-text", "", "M", "L", "R")},
                ),
                encoding="utf-8",
            )

            import io as _io

            stdout_buf = _io.StringIO()
            with mock.patch.object(sys, "stdout", stdout_buf):
                rc_pass = bb.main(["--out-dir", str(out_dir), "--verify-draft", str(good_draft)])
            self.assertEqual(rc_pass, 0)
            verify_out = stdout_buf.getvalue()
            self.assertIn("[WARNING] Cited abstract-only papers (2)", verify_out)
            self.assertIn("kowalski2023bibtex", verify_out)
            self.assertIn("[INFO] Unused entries in references.bib (1): nguyen2021legacy", verify_out)

            bad_draft = drafts_dir / "bad.tex"
            bad_draft.write_text(
                "As claimed in \\cite{garcia2024retrieval, hallucinated2025fake}.\n",
                encoding="utf-8",
            )
            rc_fail = bb.main(["--out-dir", str(out_dir), "--verify-draft", str(bad_draft)])
            self.assertEqual(rc_fail, 1)

    def test_preprint_to_published_upgrade_logs_and_preserves_key(self) -> None:
        import io as _io

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "My Upgrade Project" / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)

            arxiv_recs = sp.parse_arxiv_xml((FIXTURES_DIR / "arxiv_sample.xml").read_text(encoding="utf-8"))
            batch1_path = cache_dir / "search_results.json"
            batch1_path.write_text(
                json.dumps({"papers": [r.to_dict() for r in arxiv_recs]}),
                encoding="utf-8",
            )
            self.assertEqual(bb.main(["--out-dir", str(out_dir)]), 0)

            oa_recs = sp.parse_openalex_json(
                json.loads((FIXTURES_DIR / "openalex_sample.json").read_text(encoding="utf-8"))
            )
            batch2_path = cache_dir / "published.json"
            batch2_path.write_text(
                json.dumps({"papers": [r.to_dict() for r in oa_recs]}),
                encoding="utf-8",
            )
            stdout_buf = _io.StringIO()
            with mock.patch.object(sys, "stdout", stdout_buf):
                rc2 = bb.main(["--input", str(batch2_path), "--out-dir", str(out_dir)])
            self.assertEqual(rc2, 0)

            out_text = stdout_buf.getvalue()
            self.assertIn("[upgraded preprint -> published] garcia2024retrieval:", out_text)
            self.assertIn("Proceedings of ACL & NLP 2024", out_text)
            self.assertIn("doi:10.1145/3600001.3600002", out_text)

            bib_text = (out_dir / "references.bib").read_text(encoding="utf-8")
            self.assertIn("@inproceedings{garcia2024retrieval,", bib_text)
            self.assertIn("eprint = {2401.12345}", bib_text)

    def test_topic_tag_and_legacy_11col_matrix_preservation(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            out_dir.mkdir(parents=True, exist_ok=True)
            matrix_path = out_dir / "literature_matrix.md"

            # Seed an 11-column legacy matrix (without Topic/Tag) + manual notes.
            matrix_path.write_text(
                "\n".join(
                    [
                        "# Literature Matrix",
                        "",
                        "| Cite Key | Title | Authors | Year | Venue | DOI/URL | Source Scope | IEEE Reference | Method/Contribution | Limitations | Relevance/Novelty Notes |",
                        "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
                        '| `garcia2024retrieval` | Retrieval-Augmented Verification | José García | 2024 | arXiv | - | `full-text` | [garcia2024retrieval] J. García, "Retrieval-Augmented Verification," 2024. | Old 11-col method | Old 11-col limit | Old 11-col rel |',
                    ]
                )
                + "\n",
                encoding="utf-8",
            )
            json_path = out_dir / "tagged.json"
            json_path.write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Retrieval-Augmented Verification",
                                "authors": ["José García"],
                                "year": 2024,
                                "venue": "arXiv preprint",
                                "arxiv_id": "2401.12345",
                                "source": "arxiv",
                                "tag": "rag-audit",
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )
            self.assertEqual(bb.main(["--input", str(json_path), "--out-dir", str(out_dir)]), 0)

            upgraded_8 = matrix_path.read_text(encoding="utf-8")
            self.assertIn("| `full-text` | rag-audit |", upgraded_8)
            self.assertIn("Old 11-col method", upgraded_8)
            self.assertIn("Old 11-col limit", upgraded_8)
            self.assertIn("Old 11-col rel", upgraded_8)

            # Manually append a second tag in the compact 8-col matrix and re-run with a different tag.
            matrix_path.write_text(
                upgraded_8.replace("| `full-text` | rag-audit |", "| `full-text` | rag-audit, manual-tag |"),
                encoding="utf-8",
            )
            json_path.write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Retrieval-Augmented Verification",
                                "authors": ["José García"],
                                "year": 2024,
                                "venue": "arXiv preprint",
                                "arxiv_id": "2401.12345",
                                "source": "arxiv",
                                "tag": "survey-2",
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )
            self.assertEqual(bb.main(["--input", str(json_path), "--out-dir", str(out_dir)]), 0)
            final_8 = matrix_path.read_text(encoding="utf-8")
            self.assertIn("| `full-text` | rag-audit, manual-tag, survey-2 |", final_8)
            self.assertIn("Old 11-col method", final_8)


class TestV11BuildBibFeatures(unittest.TestCase):
    def test_expanded_latex_and_pandoc_citation_variants(self) -> None:
        text = (
            r"\cite{a,b} \citep[see][p. 4]{c} \citet{d} \parencite{e} "
            r"\textcite{f} \autocite{g}"
            " [@h; @i]"
        )
        self.assertEqual(bb.extract_draft_citations(text), list("abcdefghi"))

    def test_prune_bib_exports_only_draft_citations(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            bib, draft, output = root / "references.bib", root / "draft.tex", root / "submission.bib"
            bib.write_text(
                "@article{used, title={Used}, author={A Author}, year={2024}}\n"
                "@article{unused, title={Unused}, author={B Author}, year={2023}}\n",
                encoding="utf-8",
            )
            draft.write_text(r"\citep{used}", encoding="utf-8")
            selected = bb.prune_bib(draft, bib, output)
            self.assertEqual([entry.cite_key for entry in selected], ["used"])
            self.assertIn("@article{used,", output.read_text(encoding="utf-8"))
            self.assertNotIn("@article{unused,", output.read_text(encoding="utf-8"))

    def test_prune_bib_cli_creates_submission_file(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp)
            (out_dir / "references.bib").write_text(
                "@article{present, title={Paper}, author={A Author}, year={2024}}\n",
                encoding="utf-8",
            )
            draft = out_dir / "draft.md"
            draft.write_text("[@present]", encoding="utf-8")
            self.assertEqual(bb.main(["--out-dir", tmp, "--prune-bib", str(draft)]), 0)
            self.assertTrue((out_dir / "references_submission.bib").exists())

    def test_apa_and_acm_reference_formatting(self) -> None:
        entry = bb.BibEntry(
            cite_key="smith2024", title="A Study of Citations",
            authors=["Jane Smith", "John Doe"], year=2024,
            venue="Journal of Research", doi="10.1000/example",
            volume="12", number="2", pages="20-30",
        )
        apa = bb.format_reference(entry, "apa")
        acm = bb.format_reference(entry, "acm")
        self.assertIn("Smith, J.", apa)
        self.assertIn("(2024)", apa)
        self.assertIn("10.1000/example", apa)
        self.assertIn("A Study of Citations", acm)
        self.assertIn("Journal of Research", acm)

    def test_matrix_has_eight_compact_columns_with_real_metrics(self) -> None:
        entry = bb.BibEntry(
            cite_key="smith2024",
            title="A Paper",
            authors=["Jane Smith"],
            year=2024,
            venue="Nature Medicine",
            abstract="Real empirical abstract explaining the study cleanly.",
            extra_fields={"rank_quartile": "2yr-IF: 32.0 (h=815)"},
        )
        matrix = bb.render_literature_matrix([entry], style="apa")
        header = next(line for line in matrix.splitlines() if line.startswith("| Cite Key"))
        row = next(line for line in matrix.splitlines() if "`smith2024`" in line)
        self.assertEqual(header.count("|") - 1, 8)
        self.assertIn("Venue & Metrics", header)
        self.assertIn("Summary / Notes", header)
        self.assertEqual(row.count("|") - 1, 8)
        self.assertIn("Nature Medicine · 2yr-IF: 32.0 (h=815)", row)
        self.assertIn("Real empirical abstract explaining the study cleanly.", row)

    def test_acm_style_cli_outputs_acm_reference_and_compact_matrix(self) -> None:
        import io as _io

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp)
            source = out_dir / "results.json"
            source.write_text(json.dumps({"papers": [{
                "title": "An ACM Style Paper",
                "authors": ["A Author"],
                "year": 2024,
                "venue": "NeurIPS",
                "entry_type": "inproceedings",
            }]}), encoding="utf-8")
            stdout_buf = _io.StringIO()
            with mock.patch.object(sys, "stdout", stdout_buf):
                self.assertEqual(
                    bb.main(["--input", str(source), "--out-dir", tmp, "--style", "acm"]), 0
                )
            self.assertIn("A Author. 2024. An ACM Style Paper. NeurIPS.", stdout_buf.getvalue())
            matrix = (out_dir / "general" / "general_matrix.md").read_text(encoding="utf-8")
            self.assertIn("NeurIPS · CORE A*", matrix)
            self.assertFalse((out_dir / "literature_matrix.md").exists())

    def test_matrix_static_conference_rank_and_preprint_clean_venue(self) -> None:
        conference = bb.BibEntry(cite_key="acl2024", venue="ACL 2024")
        preprint = bb.BibEntry(
            cite_key="arxiv2024", venue="arXiv preprint", arxiv_id="2401.12345",
            extra_fields={"rank_quartile": "CORE A*"},
        )
        matrix = bb.render_literature_matrix([conference, preprint])
        rows = [line for line in matrix.splitlines() if line.startswith("| `")]
        self.assertIn("| ACL 2024 · CORE A* |", rows[0])
        self.assertIn("| arXiv preprint |", rows[1])
        self.assertNotIn("CORE A*", rows[1])

    def test_invalid_cached_rank_is_not_emitted(self) -> None:
        entry = bb.BibEntry(
            cite_key="acl2024",
            venue="ACL 2024",
            extra_fields={"rank_quartile": "Q5"},
        )
        row = next(
            line for line in bb.render_literature_matrix([entry]).splitlines()
            if line.startswith("| `acl2024`")
        )
        self.assertIn("| ACL 2024 · CORE A* |", row)
        self.assertNotIn("Q5", row)

    def test_pdf_ready_is_a_supported_preserved_scope(self) -> None:
        self.assertEqual(bb._normalize_source_scope("pdf-ready"), "pdf-ready")

    def test_pdf_ready_citations_are_flagged_until_read(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            entry = bb.BibEntry(cite_key="paper2024", title="A Paper", year=2024)
            bib = root / "references.bib"
            draft = root / "draft.tex"
            matrix = root / "literature_matrix.md"
            bib.write_text(bb.render_bibtex([entry]), encoding="utf-8")
            draft.write_text(r"\cite{paper2024}", encoding="utf-8")
            matrix.write_text(
                bb.render_literature_matrix(
                    [entry],
                    existing_notes={"paper2024": ("pdf-ready", "", "_TBD_", "_TBD_", "_TBD_")},
                ),
                encoding="utf-8",
            )
            audit = bb.audit_draft_citations(draft, bib, matrix)
        self.assertEqual(audit["pdf_ready_cited"], ["paper2024"])


class TestV111BuildBibFeatures(unittest.TestCase):
    def test_retracted_bibtex_persistence_round_trip_and_monotonic_merge(self) -> None:
        retracted = bb.BibEntry(
            cite_key="doe2024bad",
            entry_type="article",
            title="Fabricated Results",
            authors=["Jane Doe"],
            year=2024,
            venue="Journal of Errors",
            doi="10.1000/bad.2024",
            retracted=True,
            retraction_reason="OpenAlex is_retracted=true",
        )
        clean = bb.BibEntry(
            cite_key="smith2024clean",
            entry_type="article",
            title="Verified Study",
            authors=["John Smith"],
            year=2024,
            venue="Journal of Science",
            doi="10.1000/clean.2024",
            retracted=False,
        )

        bib_v1 = bb.render_bibtex([retracted, clean])
        self.assertIn("% [RETRACTED] OpenAlex is_retracted=true\n@article{doe2024bad,", bib_v1)

        parsed = bb.parse_bibtex_text(bib_v1)
        self.assertEqual(len(parsed), 2)
        self.assertTrue(parsed[0].retracted)
        self.assertEqual(parsed[0].retraction_reason, "OpenAlex is_retracted=true")
        self.assertFalse(parsed[1].retracted)
        self.assertEqual(bb.render_bibtex(parsed), bib_v1)

        # Merging a clean arXiv record with a retracted Crossref record preserves retracted=True.
        preprint = bb.BibEntry(
            cite_key="doe2024bad",
            entry_type="misc",
            title="Fabricated Results",
            authors=["Jane Doe"],
            year=2024,
            venue="arXiv preprint",
            arxiv_id="2401.99999",
            retracted=False,
        )
        merged = bb.merge_entries(preprint, retracted)
        self.assertTrue(merged.retracted)
        self.assertEqual(merged.retraction_reason, "OpenAlex is_retracted=true")

    def test_retracted_prefix_in_literature_matrix(self) -> None:
        retracted = bb.BibEntry(
            cite_key="doe2024bad",
            entry_type="article",
            title="Fabricated Results",
            authors=["Jane Doe"],
            year=2024,
            venue="Journal of Errors",
            retracted=True,
        )
        already_prefixed = bb.BibEntry(
            cite_key="roe2024bad",
            entry_type="article",
            title="[RETRACTED] Already Prefixed Paper",
            authors=["Richard Roe"],
            year=2024,
            venue="Journal of Errors",
            retracted=True,
        )
        matrix = bb.render_literature_matrix([retracted, already_prefixed])
        self.assertIn("| `doe2024bad` | [RETRACTED] Fabricated Results |", matrix)
        self.assertIn("| `roe2024bad` | [RETRACTED] Already Prefixed Paper |", matrix)
        self.assertNotIn("[RETRACTED] [RETRACTED]", matrix)

    def test_verify_draft_blocks_retracted_from_bib_even_without_cache(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            out_dir.mkdir(parents=True, exist_ok=True)
            retracted = bb.BibEntry(
                cite_key="doe2024bad",
                entry_type="article",
                title="Fabricated Results",
                authors=["Jane Doe"],
                year=2024,
                doi="10.1000/bad.2024",
                retracted=True,
                retraction_reason="Crossref updated-by:retraction",
            )
            bib_path = out_dir / "references.bib"
            bib_path.write_text(bb.render_bibtex([retracted]), encoding="utf-8")
            # Intentionally no .cache/ directory exists.
            draft_path = out_dir / "draft.tex"
            draft_path.write_text(r"Prior work \cite{doe2024bad} claimed strong results.", encoding="utf-8")

            audit = bb.audit_draft_citations(draft_path, bib_path)
            self.assertEqual(audit["retracted_cited"], ["doe2024bad"])
            rc = bb.main(["--out-dir", str(out_dir), "--verify-draft", str(draft_path)])
            self.assertEqual(rc, 1)

    def test_verify_draft_blocks_retracted_from_cache_json_fallback(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            # references.bib lacks % [RETRACTED], but .cache/search_results.json flags it.
            bib_path = out_dir / "references.bib"
            bib_path.write_text(
                "@article{doe2024bad,\n  title = {Fabricated Results},\n  author = {Jane Doe},\n"
                "  year = {2024},\n  doi = {10.1000/bad.2024}\n}\n",
                encoding="utf-8",
            )
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Fabricated Results",
                                "authors": ["Jane Doe"],
                                "year": 2024,
                                "doi": "10.1000/bad.2024",
                                "retracted": True,
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )
            draft_path = out_dir / "draft.md"
            draft_path.write_text("As shown in [@doe2024bad], results varied.", encoding="utf-8")

            rc = bb.main(["--out-dir", str(out_dir), "--verify-draft", str(draft_path)])
            self.assertEqual(rc, 1)

    def test_export_prisma_en_and_vi_from_screening_stats(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)

            # Seed realistic screening_stats.json + search_results.json with 1 duplicate & mixed scopes.
            (cache_dir / "screening_stats.json").write_text(
                json.dumps(
                    {
                        "updated_at": "2026-12-18T10:00:00+00:00",
                        "runs": [{"query": "citation verification"}],
                        "screening_totals": {
                            "identified_by_source": {"arxiv": 5, "openalex": 6, "crossref": 4},
                            "total_identified": 15,
                            "excluded_by_year": 3,
                            "excluded_by_citations": 2,
                            "excluded_by_retraction": 1,
                            "excluded_by_limit": 5,
                            "duplicates_removed_in_search": 0,
                            "retained_after_search": 4,
                        },
                    }
                ),
                encoding="utf-8",
            )
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Paper Alpha Fulltext",
                                "authors": ["Alice Smith"],
                                "year": 2025,
                                "doi": "10.1000/alpha",
                                "source": "arxiv",
                                "source_scope": "full-text",
                            },
                            {
                                "title": "Paper Alpha Fulltext",
                                "authors": ["Alice Smith"],
                                "year": 2025,
                                "doi": "10.1000/alpha",
                                "source": "openalex",
                                "source_scope": "abstract-only",
                            },
                            {
                                "title": "Paper Beta PDF Ready",
                                "authors": ["Bob Lee"],
                                "year": 2024,
                                "doi": "10.1000/beta",
                                "source": "crossref",
                                "source_scope": "pdf-ready",
                            },
                            {
                                "title": "Paper Gamma Abstract Only",
                                "authors": ["Cara Diaz"],
                                "year": 2024,
                                "doi": "10.1000/gamma",
                                "source": "openalex",
                                "source_scope": "abstract-only",
                            },
                        ]
                    }
                ),
                encoding="utf-8",
            )

            rc_en = bb.main(["--out-dir", str(out_dir), "--lang", "en", "--export-prisma"])
            self.assertEqual(rc_en, 0)
            prisma_path = out_dir / "prisma_summary.md"
            self.assertTrue(prisma_path.exists())
            en_text = prisma_path.read_text(encoding="utf-8")
            self.assertIn("# PRISMA 2020 Systematic Review Flow Summary", en_text)
            self.assertIn("`.cache/screening_stats.json`", en_text)
            self.assertIn("| **Identification** | Records identified from databases | 15 |", en_text)
            self.assertIn("| **Identification** | Duplicate records removed | 1 |", en_text)
            self.assertIn("| **Screening** | Records screened | 14 |", en_text)
            self.assertIn("| **Included** | **Final studies included** | **3** | `full-text`: 1, `pdf-ready`: 1, `abstract-only`: 1 |", en_text)
            self.assertIn("IDENTIFICATION: Records identified from databases", en_text)

            # Standalone Vietnamese export
            rc_vi = bb.main(["--out-dir", str(out_dir), "--lang", "vi", "--allow-untranslated", "--export-prisma", "--input"])
            self.assertEqual(rc_vi, 0)
            vi_text = prisma_path.read_text(encoding="utf-8")
            self.assertIn("Tổng hợp Sàng lọc PRISMA 2020", vi_text)
            self.assertIn("`full-text`: 1, `pdf-ready`: 1, `abstract-only`: 1", vi_text)

    def test_export_prisma_falls_back_to_research_log_when_stats_missing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            out_dir.mkdir(parents=True, exist_ok=True)
            (out_dir / "research_log.md").write_text(
                "# Research Log\n\n"
                "| Timestamp (UTC) | Query | Year From | Tag | Results by Source | Papers Kept |\n"
                "| :--- | :--- | :--- | :--- | :--- | :--- |\n"
                "| 2026-12-18 10:00:00Z | test | 2023 | rag | arxiv:3, openalex:4, crossref:ERR | 5 |\n",
                encoding="utf-8",
            )
            e1 = bb.BibEntry(cite_key="a2024", title="Paper A", year=2024, source_scope="full-text")
            e2 = bb.BibEntry(cite_key="b2024", title="Paper B", year=2024, source_scope="abstract-only")
            (out_dir / "references.bib").write_text(bb.render_bibtex([e1, e2]), encoding="utf-8")
            (out_dir / "literature_matrix.md").write_text(bb.render_literature_matrix([e1, e2]), encoding="utf-8")

            rc = bb.main(["--out-dir", str(out_dir), "--export-prisma"])
            self.assertEqual(rc, 0)
            prisma_text = (out_dir / "prisma_summary.md").read_text(encoding="utf-8")
            self.assertIn("`research_log.md (fallback)`", prisma_text)
            self.assertIn("arxiv: 3, openalex: 4", prisma_text)
            self.assertIn("`full-text`: 1, `pdf-ready`: 0, `abstract-only`: 1", prisma_text)

    def test_skill_md_under_85_lines_and_rubric(self) -> None:
        skill_text = (REPO_ROOT / "SKILL.md").read_text(encoding="utf-8")
        skill_lines = skill_text.splitlines()
        self.assertLess(len(skill_lines), 85)
        self.assertIn("references/reviewer_rubric.md", skill_text)

        rubric_path = REPO_ROOT / "references" / "reviewer_rubric.md"
        self.assertTrue(rubric_path.exists())
        rubric_text = rubric_path.read_text(encoding="utf-8")
        self.assertIn("Rebuttal", rubric_text)
        self.assertIn("Ablation", rubric_text)


class TestV112NotesAndAbstractStates(unittest.TestCase):
    def test_notes_json_populates_matrix_escapes_markdown_and_persists_across_rebuilds(self) -> None:
        import io as _io
        import re as _re

        long_abstract = (
            "We propose a comprehensive retrieval-augmented citation verification architecture "
            "evaluated across multiple scientific domains, measuring claim precision, recall, "
            "and hallucination suppression over 12,000 real academic claims with detailed ablations "
            "and statistical significance tests across five open-weight and frontier language models."
        )
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Full Abstract Study on Grounded Citations",
                                "authors": ["Ada Lovelace"],
                                "year": 2025,
                                "venue": "ACL 2025",
                                "doi": "10.1000/lovelace.2025",
                                "abstract": long_abstract,
                                "source": "openalex",
                                "tag": "rag-audit",
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )
            notes_input = cache_dir / "notes_batch.json"
            notes_input.write_text(
                json.dumps(
                    {
                        "lovelace2025full": {
                            "method": "Graph | Claim verification\nTwo-stage pipeline",
                            "limitations": "English only | No PDF tables",
                            "relevance": "Core baseline\nDirect contrast for gap 1",
                        }
                    }
                ),
                encoding="utf-8",
            )

            stdout_buf = _io.StringIO()
            with mock.patch.object(sys, "stdout", stdout_buf):
                rc = bb.main(
                    ["--out-dir", str(out_dir), "--lang", "en", "--notes-json", str(notes_input)]
                )
            self.assertEqual(rc, 0)
            out_text = stdout_buf.getvalue()
            self.assertNotIn("Unmatched keys", out_text)
            self.assertNotIn("Unanalyzed entries", out_text)

            matrix_path = out_dir / "literature_matrix.md"
            matrix_text = matrix_path.read_text(encoding="utf-8")
            row = next(ln for ln in matrix_text.splitlines() if "`lovelace2025full`" in ln)
            cells = [c.strip() for c in _re.split(r"(?<!\\)\|", row.strip()[1:-1])]
            self.assertEqual(len(cells), 8)
            self.assertIn(r"**Method:** Graph \| Claim verification<br>Two-stage pipeline", cells[7])
            self.assertIn(r"**Limits:** English only \| No PDF tables", cells[7])
            self.assertIn("**Relevance:** Core baseline<br>Direct contrast for gap 1", cells[7])

            # Durable cache exists and restores notes even if literature_matrix.md is deleted and rebuilt.
            notes_cache = cache_dir / "analysis_notes.json"
            self.assertTrue(notes_cache.exists())
            matrix_path.unlink()
            rc_rebuild = bb.main(["--out-dir", str(out_dir), "--lang", "en"])
            self.assertEqual(rc_rebuild, 0)
            rebuilt_text = matrix_path.read_text(encoding="utf-8")
            self.assertIn(r"Graph \| Claim verification<br>Two-stage pipeline", rebuilt_text)

            # Standalone --notes-json works directly against references.bib without search_results.json.
            (cache_dir / "search_results.json").unlink()
            standalone_notes = cache_dir / "notes_update.json"
            standalone_notes.write_text(
                json.dumps({"lovelace2025full": {"relevance": "Updated standalone relevance"}}),
                encoding="utf-8",
            )
            rc_standalone = bb.main(["--out-dir", str(out_dir), "--notes-json", str(standalone_notes)])
            self.assertEqual(rc_standalone, 0)
            updated_text = matrix_path.read_text(encoding="utf-8")
            self.assertIn("Updated standalone relevance", updated_text)
            self.assertIn(r"Graph \| Claim verification<br>Two-stage pipeline", updated_text)

    def test_notes_json_warns_unmatched_and_bare_bib_unanalyzed_keys(self) -> None:
        import io as _io

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            # Bare references.bib with no abstract in cache -> 2nd entry stays unanalyzed until noted.
            (out_dir / "references.bib").write_text(
                "@article{smith2025analyzed,\n  title = {Analyzed Study Alpha},\n  author = {Alice Smith},\n  year = {2025}\n}\n\n"
                "@article{lee2025unanalyzed,\n  title = {Unanalyzed Study Beta},\n  author = {Bob Lee},\n  year = {2025}\n}\n",
                encoding="utf-8",
            )
            notes_path = cache_dir / "partial_notes.json"
            notes_path.write_text(
                json.dumps(
                    {
                        "smith2025analyzed": {
                            "method": "Claim-level retrieval audit",
                            "limitations": "Small evaluation set",
                            "relevance": "High overlap",
                        },
                        "ghost2025missing": {
                            "method": "Nonexistent key",
                            "limitations": "None",
                            "relevance": "None",
                        },
                    }
                ),
                encoding="utf-8",
            )

            stdout_buf = _io.StringIO()
            with mock.patch.object(sys, "stdout", stdout_buf):
                rc = bb.main(["--out-dir", str(out_dir), "--notes-json", str(notes_path)])
            self.assertEqual(rc, 0)
            out = stdout_buf.getvalue()
            self.assertIn("[WARNING] Unmatched keys in --notes-json (not in references.bib) (1): ghost2025missing", out)
            self.assertIn("[WARNING] Unanalyzed entries still needing --notes-json (1): lee2025unanalyzed", out)

            # Missing notes file returns exit code 2 cleanly.
            rc_err = bb.main(["--out-dir", str(out_dir), "--notes-json", str(cache_dir / "does_not_exist.json")])
            self.assertEqual(rc_err, 2)

    def test_empty_abstract_uses_distinct_placeholder_while_open_abstract_auto_populates(self) -> None:
        import io as _io

        long_abstract = (
            "Comprehensive benchmark for scientific literature synthesis and verification "
            "evaluating retrieval precision, deduplication accuracy, citation faithfulness, "
            "and systematic screening reproducibility across multiple open academic indexes."
        )
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Paywalled Publisher Study Without Open Abstract",
                                "authors": ["Clara Diaz"],
                                "year": 2024,
                                "venue": "Closed Science Journal",
                                "doi": "10.1016/j.closed.2024.001",
                                "abstract": "",
                                "source": "crossref",
                            },
                            {
                                "title": "Open Abstract Study",
                                "authors": ["David Park"],
                                "year": 2025,
                                "venue": "Open AI Journal",
                                "doi": "10.1000/open.2025.002",
                                "abstract": long_abstract,
                                "source": "openalex",
                            },
                        ]
                    }
                ),
                encoding="utf-8",
            )

            stdout_buf = _io.StringIO()
            with mock.patch.object(sys, "stdout", stdout_buf):
                rc_vi = bb.main(["--out-dir", str(out_dir), "--lang", "vi", "--allow-untranslated"])
            self.assertEqual(rc_vi, 0)
            out_vi = stdout_buf.getvalue()
            self.assertIn("[INFO] Entries with no open abstract from API (1): diaz2024paywalled", out_vi)
            self.assertNotIn("Unanalyzed entries", out_vi)

            matrix_path = out_dir / "literature_matrix.md"
            vi_text = matrix_path.read_text(encoding="utf-8")
            diaz_vi = next(ln for ln in vi_text.splitlines() if "`diaz2024paywalled`" in ln)
            park_vi = next(ln for ln in vi_text.splitlines() if "`park2025open`" in ln)
            self.assertIn("_Không có abstract mở từ API (chỉ có tiêu đề/metadata)_", diaz_vi)
            self.assertNotIn("_Chưa phân tích_", vi_text)
            self.assertIn("Comprehensive benchmark for scientific literature synthesis", park_vi)

            # Switching to English translates untouched missing-abstract placeholder cleanly.
            rc_en = bb.main(["--out-dir", str(out_dir), "--lang", "en"])
            self.assertEqual(rc_en, 0)
            en_text = matrix_path.read_text(encoding="utf-8")
            diaz_en = next(ln for ln in en_text.splitlines() if "`diaz2024paywalled`" in ln)
            self.assertIn("_No open abstract from API (title/metadata only)_", diaz_en)

    def test_short_abstract_enforces_inferred_and_fulltext_guardrail_unless_fulltext(self) -> None:
        long_abstract = (
            "This study conducts a thorough multi-dataset empirical analysis of retrieval-augmented "
            "citation verification, comparing dense retrieval, reranking, and claim entailment "
            "models across five academic benchmarks with significance testing and error analysis."
        )
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Short Snippet Paper",
                                "authors": ["Eva Chen"],
                                "year": 2024,
                                "doi": "10.1000/short.2024",
                                "abstract": "Briefly discusses neural citation checking for RAG.",
                                "source": "crossref",
                            },
                            {
                                "title": "Detailed Full Abstract Paper",
                                "authors": ["Frank Wu"],
                                "year": 2025,
                                "doi": "10.1000/full.2025",
                                "abstract": long_abstract,
                                "source": "openalex",
                            },
                        ]
                    }
                ),
                encoding="utf-8",
            )
            notes_path = cache_dir / "notes.json"
            notes_path.write_text(
                json.dumps(
                    {
                        "chen2024short": {
                            "method": "Neural citation checker for RAG",
                            "limitations": "Only brief snippet available",
                            "relevance": "Related framing",
                        },
                        "wu2025detailed": {
                            "method": "Dense retrieval plus entailment verification",
                            "limitations": "Evaluated on CS benchmarks",
                            "relevance": "Direct baseline",
                        },
                    }
                ),
                encoding="utf-8",
            )

            rc = bb.main(["--out-dir", str(out_dir), "--lang", "en", "--notes-json", str(notes_path)])
            self.assertEqual(rc, 0)
            matrix_path = out_dir / "literature_matrix.md"
            text = matrix_path.read_text(encoding="utf-8")
            chen_row = next(ln for ln in text.splitlines() if "`chen2024short`" in ln)
            wu_row = next(ln for ln in text.splitlines() if "`wu2025detailed`" in ln)

            self.assertIn("[Inferred: Title + Snippet] Neural citation checker for RAG", chen_row)
            self.assertIn("[NEEDS FULL-TEXT CHECK]", chen_row)
            self.assertNotIn("[Inferred: Title + Snippet]", wu_row)
            self.assertNotIn("[NEEDS FULL-TEXT CHECK]", wu_row)

            # Once confirmed full-text via source_scope, short-snippet guardrail is lifted.
            notes_ft = cache_dir / "notes_ft.json"
            notes_ft.write_text(
                json.dumps(
                    {
                        "chen2024short": {
                            "source_scope": "full-text",
                            "method": "Verified full-text neural checker",
                            "limitations": "No non-English split",
                            "relevance": "Confirmed baseline",
                        }
                    }
                ),
                encoding="utf-8",
            )
            rc_ft = bb.main(["--out-dir", str(out_dir), "--lang", "en", "--notes-json", str(notes_ft)])
            self.assertEqual(rc_ft, 0)
            ft_row = next(ln for ln in matrix_path.read_text(encoding="utf-8").splitlines() if "`chen2024short`" in ln)
            self.assertIn("| `full-text` |", ft_row)
            self.assertIn("**Method:** Verified full-text neural checker", ft_row)
            self.assertNotIn("[Inferred: Title + Snippet]", ft_row)

    def test_no_matrix_keeps_papers_state_for_verify_draft_and_standalone_export_matrix(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "State Persisted Paper",
                                "authors": ["Grace Hopper"],
                                "year": 2025,
                                "venue": "Nature",
                                "rank_quartile": "2yr-IF: 21.6 (h=1985)",
                                "doi": "10.1038/s41586-025-00001-0",
                                "abstract": "Concise real abstract for matrix auto-fill.",
                                "source": "openalex",
                                "source_scope": "abstract-only",
                                "tag": "systems",
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )

            # --no-matrix skips literature_matrix.md while saving durable .cache/papers_state.json.
            rc = bb.main(["--out-dir", str(out_dir), "--no-matrix"])
            self.assertEqual(rc, 0)
            self.assertFalse((out_dir / "literature_matrix.md").exists())
            self.assertTrue((cache_dir / "papers_state.json").exists())

            # --verify-draft still catches abstract-only citations via papers_state.json!
            draft = out_dir / "draft.tex"
            draft.write_text(r"See \cite{hopper2025state}.", encoding="utf-8")
            audit = bb.audit_draft_citations(draft, out_dir / "references.bib", matrix_path=out_dir / "literature_matrix.md")
            self.assertEqual(audit["abstract_only_cited"], ["hopper2025state"])

            # Standalone --export-matrix regenerates the 8-col matrix from references.bib + .cache/!
            (cache_dir / "search_results.json").unlink()
            rc_exp = bb.main(["--out-dir", str(out_dir), "--export-matrix"])
            self.assertEqual(rc_exp, 0)
            self.assertTrue((out_dir / "literature_matrix.md").exists())
            mat = (out_dir / "literature_matrix.md").read_text(encoding="utf-8")
            self.assertIn("Nature · 2yr-IF: 21.6 (h=1985)", mat)

    def test_multi_topic_isolation_prevents_mixing_and_overwrites(self) -> None:
        or_bytes = (FIXTURES_DIR / "openreview_sample.json").read_bytes()
        epmc_bytes = (FIXTURES_DIR / "epmc_sample.json").read_bytes()

        def fake_fetch(url: str, headers=None, timeout: int = 15, **kwargs) -> bytes:
            _ = (headers, timeout, kwargs)
            return or_bytes if url_host_is(url, "openreview.net") else epmc_bytes

        with tempfile.TemporaryDirectory() as tmp:
            root_out = Path(tmp) / "paper-research"
            with mock.patch.object(sp, "fetch_url", side_effect=fake_fetch), mock.patch.object(
                sp, "rank_venue", side_effect=lambda venue, *a, **k: "None"
            ):
                self.assertEqual(
                    sp.main(
                        ["--query", "verification", "--source", "openreview", "--year-from", "2025", "--topic", "RAG Audit", "--out-dir", str(root_out)]
                    ),
                    0,
                )
                self.assertEqual(
                    sp.main(
                        ["--query", "oncology", "--source", "epmc", "--year-from", "2024", "--topic", "Clinical LLM", "--out-dir", str(root_out)]
                    ),
                    0,
                )

            with mock.patch.object(bb, "rank_venue", return_value="None"):
                self.assertEqual(
                    bb.main(
                        [
                            "--out-dir",
                            str(root_out),
                            "--topic",
                            "RAG Audit",
                            "--lang",
                            "en",
                            "--export-ris",
                            "--export-csv",
                            "--export-prisma",
                        ]
                    ),
                    0,
                )
                self.assertEqual(
                    bb.main(
                        [
                            "--out-dir",
                            str(root_out),
                            "--topic",
                            "Clinical LLM",
                            "--lang",
                            "vi",
                            "--allow-untranslated",
                            "--export-ris",
                            "--export-csv",
                            "--export-prisma",
                        ]
                    ),
                    0,
                )

            rag_dir = root_out / "rag-audit"
            clin_dir = root_out / "clinical-llm"

            # 3-layer layout: <slug>_matrix.md, <slug>_log.md at root; exports/* inside exports/.
            self.assertTrue((rag_dir / "rag-audit_matrix.md").exists())
            self.assertTrue((rag_dir / "rag-audit_log.md").exists())
            for exp_name in ("references.bib", "papers.ris", "papers.csv", "prisma_summary.md"):
                self.assertTrue((rag_dir / "exports" / exp_name).exists(), exp_name)
                self.assertTrue((clin_dir / "exports" / exp_name).exists(), exp_name)
            self.assertTrue((clin_dir / "clinical-llm_matrix.md").exists())
            self.assertTrue((clin_dir / "clinical-llm_log.md").exists())

            # Metadata headers present under H1 and as % comments at top of references.bib.
            rag_mat = (rag_dir / "rag-audit_matrix.md").read_text(encoding="utf-8")
            clin_mat = (clin_dir / "clinical-llm_matrix.md").read_text(encoding="utf-8")
            self.assertIn("- **Topic:** RAG Audit", rag_mat)
            self.assertIn("- **Created:**", rag_mat)
            self.assertIn("- **Last updated:**", rag_mat)
            self.assertIn("- **Chủ đề:** Clinical LLM", clin_mat)
            self.assertIn("- **Ngày tạo:**", clin_mat)
            self.assertIn("- **Cập nhật lần cuối:**", clin_mat)

            rag_bib = (rag_dir / "exports" / "references.bib").read_text(encoding="utf-8")
            self.assertIn("% Topic: RAG Audit", rag_bib)
            self.assertIn("% Created:", rag_bib)
            self.assertIn("% Last updated:", rag_bib)

            rag_pri = (rag_dir / "exports" / "prisma_summary.md").read_text(encoding="utf-8")
            self.assertIn("- **Topic:** RAG Audit", rag_pri)
            clin_pri = (clin_dir / "exports" / "prisma_summary.md").read_text(encoding="utf-8")
            self.assertIn("- **Chủ đề:** Clinical LLM", clin_pri)

            # Isolation checks.
            self.assertIn("rostova2025grounded", rag_mat)
            self.assertIn("| rag-audit |", rag_mat)
            self.assertNotIn("patel2024clinical", rag_mat)

            self.assertIn("patel2024clinical", clin_mat)
            self.assertIn("| clinical-llm |", clin_mat)
            self.assertNotIn("rostova2025grounded", clin_mat)

            # --verify-draft and --prune-bib read/write against exports/ seamlessly.
            draft = rag_dir / "draft.tex"
            draft.write_text(r"See \cite{rostova2025grounded}.", encoding="utf-8")
            self.assertEqual(
                bb.main(["--out-dir", str(root_out), "--topic", "RAG Audit", "--verify-draft", str(draft)]),
                0,
            )
            self.assertEqual(
                bb.main(["--out-dir", str(root_out), "--topic", "RAG Audit", "--prune-bib", str(draft)]),
                0,
            )
            self.assertTrue((rag_dir / "exports" / "references_submission.bib").exists())

    def test_no_topic_auto_creates_subfolder_and_never_dumps_to_root(self) -> None:
        arxiv_bytes = (FIXTURES_DIR / "arxiv_sample.xml").read_bytes()
        epmc_bytes = (FIXTURES_DIR / "epmc_sample.json").read_bytes()

        def fake_fetch(url: str, headers=None, timeout: int = 15, **kwargs) -> bytes:
            _ = (headers, timeout, kwargs)
            return arxiv_bytes if url_host_is(url, "arxiv.org") else epmc_bytes

        with tempfile.TemporaryDirectory() as tmp:
            root_out = Path(tmp) / "paper-research"
            with mock.patch.object(sp, "fetch_url", side_effect=fake_fetch), mock.patch.object(
                sp, "rank_venue", return_value="None"
            ):
                # Run 1: Vietnamese Counter-UAS query WITHOUT --topic.
                self.assertEqual(
                    sp.main(
                        [
                            "--query",
                            "Tìm bài báo về drone cảm tử Counter-UAS",
                            "--source",
                            "arxiv",
                            "--out-dir",
                            str(root_out),
                        ]
                    ),
                    0,
                )
                # Build WITHOUT --topic: auto-discovers the created subfolder and keeps exports/ inside.
                with mock.patch.object(bb, "rank_venue", return_value="None"):
                    self.assertEqual(
                        bb.main(
                            [
                                "--out-dir",
                                str(root_out),
                                "--export-ris",
                                "--export-csv",
                                "--export-prisma",
                            ]
                        ),
                        0,
                    )

                # Run 2: unrelated topic WITHOUT --topic creates a second distinct subfolder.
                self.assertEqual(
                    sp.main(
                        [
                            "--query",
                            "clinical LLM hallucination",
                            "--source",
                            "epmc",
                            "--out-dir",
                            str(root_out),
                        ]
                    ),
                    0,
                )

            # ZERO files may exist directly inside paper-research/ root!
            root_files = [p.name for p in root_out.iterdir() if p.is_file()]
            self.assertEqual(root_files, [])

            subdirs = sorted(p.name for p in root_out.iterdir() if p.is_dir())
            self.assertEqual(len(subdirs), 2)
            cuas_slug = next(s for s in subdirs if "drone" in s)
            clin_slug = next(s for s in subdirs if "clinical" in s)
            self.assertNotEqual(cuas_slug, clin_slug)

            cuas_dir = root_out / cuas_slug
            self.assertTrue((cuas_dir / f"{cuas_slug}_matrix.md").exists())
            self.assertTrue((cuas_dir / f"{cuas_slug}_log.md").exists())
            for exp_name in ("references.bib", "papers.ris", "papers.csv", "prisma_summary.md"):
                self.assertTrue((cuas_dir / "exports" / exp_name).exists(), exp_name)
            self.assertTrue((root_out / clin_slug / f"{clin_slug}_log.md").exists())

    def test_strict_notes_blocks_untranslated_vi_and_passes_after_notes_json(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / "rag-vi" / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "English Abstract Paper",
                                "authors": ["Ada Lovelace"],
                                "year": 2024,
                                "doi": "10.1000/en.2024",
                                "abstract": "This paper proposes a rigorous verification pipeline for RAG citation grounding.",
                                "source": "openalex",
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )
            # Without Vietnamese --notes-json, --strict-notes MUST fail with exit code 1.
            with mock.patch.object(bb, "rank_venue", return_value="None"):
                rc_fail = bb.main(
                    ["--out-dir", str(out_dir), "--topic", "rag-vi", "--lang", "vi", "--strict-notes"]
                )
            self.assertEqual(rc_fail, 1)

            notes_vi = cache_dir / "notes_vi.json"
            notes_vi.write_text(
                json.dumps(
                    {
                        "lovelace2024english": {
                            "method": "Quy trình kiểm chứng trích dẫn RAG",
                            "limitations": "Chưa mở rộng sang đa ngôn ngữ",
                            "relevance": "Trực tiếp giải quyết kiểm chứng nguồn",
                        }
                    },
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )
            with mock.patch.object(bb, "rank_venue", return_value="None"):
                rc_ok = bb.main(
                    [
                        "--out-dir",
                        str(out_dir),
                        "--topic",
                        "rag-vi",
                        "--lang",
                        "vi",
                        "--notes-json",
                        str(notes_vi),
                        "--strict-notes",
                    ]
                )
            self.assertEqual(rc_ok, 0)
            mat = (out_dir / "rag-vi" / "rag-vi_matrix.md").read_text(encoding="utf-8")
            self.assertNotIn("_[Chưa dịch sang tiếng Việt]_", mat)
            self.assertIn("Quy trình kiểm chứng trích dẫn RAG", mat)

        outline_text = (Path(__file__).resolve().parent.parent / "references" / "paper_outline.md").read_text(
            encoding="utf-8"
        )
        self.assertNotIn("Datasets / Benchmarks", outline_text)
        self.assertNotIn("Key Metrics", outline_text)
        self.assertNotIn("paper-research/novelty_report.md", outline_text)
        self.assertNotIn("paper-research/references.bib", outline_text)

    def test_lang_vi_fails_without_notes_json_unless_allow_untranslated(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / "vi-gate" / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "English Only Abstract",
                                "authors": ["Grace Hopper"],
                                "year": 2024,
                                "doi": "10.1000/vi.gate",
                                "abstract": "This study investigates zero-hallucination citation auditing in RAG systems.",
                                "source": "openalex",
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )
            with mock.patch.object(bb, "rank_venue", return_value="None"):
                rc_blocked = bb.main(["--out-dir", str(out_dir), "--topic", "vi-gate", "--lang", "vi"])
            self.assertEqual(rc_blocked, 1)
            # Final matrix file MUST NOT contain raw English snippet prefixed with marker.
            self.assertFalse((out_dir / "vi-gate" / "vi-gate_matrix.md").exists())

            with mock.patch.object(bb, "rank_venue", return_value="None"):
                rc_opt_out = bb.main(
                    ["--out-dir", str(out_dir), "--topic", "vi-gate", "--lang", "vi", "--allow-untranslated"]
                )
            self.assertEqual(rc_opt_out, 0)
            mat_opt_out = (out_dir / "vi-gate" / "vi-gate_matrix.md").read_text(encoding="utf-8")
            self.assertIn("_[Chưa dịch sang tiếng Việt]_", mat_opt_out)

    def test_dump_notes_template_contains_all_keys_and_no_abstract_marker(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / "tpl-test" / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Paper With Abstract",
                                "authors": ["Ada Lovelace"],
                                "year": 2025,
                                "doi": "10.1000/tpl.1",
                                "abstract": "Verifies citation grounding on open benchmarks.",
                                "source": "openalex",
                                "off_topic_suspect": False,
                            },
                            {
                                "title": "Unrelated Paywalled Paper",
                                "authors": ["Bob Smith"],
                                "year": 2024,
                                "doi": "10.1000/tpl.2",
                                "abstract": "",
                                "source": "crossref",
                                "off_topic_suspect": True,
                            },
                        ]
                    }
                ),
                encoding="utf-8",
            )
            with mock.patch.object(bb, "rank_venue", return_value="None"):
                rc = bb.main(
                    [
                        "--out-dir",
                        str(out_dir),
                        "--topic",
                        "tpl-test",
                        "--lang",
                        "en",
                        "--dump-notes-template",
                    ]
                )
            self.assertEqual(rc, 0)
            tpl_path = cache_dir / "notes_batch.json"
            self.assertTrue(tpl_path.exists())
            tpl = json.loads(tpl_path.read_text(encoding="utf-8"))
            self.assertEqual(len(tpl), 2)
            self.assertEqual(tpl["lovelace2025paper"]["abstract"], "Verifies citation grounding on open benchmarks.")
            self.assertFalse(tpl["lovelace2025paper"]["off_topic_suspect"])
            self.assertEqual(tpl["smith2024unrelated"]["abstract"], "NO_ABSTRACT")
            self.assertTrue(tpl["smith2024unrelated"]["off_topic_suspect"])
            self.assertEqual(tpl["smith2024unrelated"]["method"], "")

            # Verify partial analysis_notes.json values are preserved when regenerating template.
            notes_in = cache_dir / "partial.json"
            notes_in.write_text(
                json.dumps({"lovelace2025paper": {"method": "Saved method"}}),
                encoding="utf-8",
            )
            self.assertEqual(
                bb.main(
                    [
                        "--out-dir",
                        str(out_dir),
                        "--topic",
                        "tpl-test",
                        "--notes-json",
                        str(notes_in),
                        "--dump-notes-template",
                    ]
                ),
                0,
            )
            tpl2 = json.loads(tpl_path.read_text(encoding="utf-8"))
            self.assertEqual(tpl2["lovelace2025paper"]["method"], "Saved method")

    def test_verify_report_rejects_forbidden_columns_placeholders_and_bad_keys(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            topic_dir = out_dir / "rep-test"
            exports_dir = topic_dir / "exports"
            exports_dir.mkdir(parents=True, exist_ok=True)
            bib_path = exports_dir / "references.bib"
            bib_path.write_text(
                "@article{lovelace2025ground,\n"
                "  title = {Grounded Citations},\n"
                "  author = {Ada Lovelace},\n"
                "  year = {2025}\n"
                "}\n\n"
                "% [RETRACTED]\n"
                "@article{bad2024retracted,\n"
                "  title = {Retracted Study},\n"
                "  author = {Bad Author},\n"
                "  year = {2024}\n"
                "}\n",
                encoding="utf-8",
            )

            bad_report = topic_dir / "bad_report.md"
            bad_report.write_text(
                "# Report\n\n"
                "## 2. Closest Prior Art Comparison\n"
                "| Cite Key | Year | Source Scope | Topic/Tag | Core Method | Datasets / Benchmarks | Key Metrics | Overlap | Difference |\n"
                "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n"
                "| `lovelace2025ground` | 2025 | `abstract-only` | rag | Verification | [NEEDS FULL-TEXT CHECK] | [NEEDS FULL-TEXT CHECK] | Direct | _Chưa phân tích_ |\n"
                "| `ghost2026missing` | 2026 | `abstract-only` | rag | Unknown | - | - | None | - |\n"
                "\nSee also \\cite{bad2024retracted}.\n",
                encoding="utf-8",
            )
            res_bad = bb.verify_report(bad_report, bib_path)
            self.assertFalse(res_bad["ok"])
            self.assertIn("Datasets / Benchmarks", res_bad["forbidden_headers"])
            self.assertIn("Key Metrics", res_bad["forbidden_headers"])
            self.assertEqual(res_bad["fulltext_spam_cells"], 2)
            self.assertIn("ghost2026missing", res_bad["missing_keys"])
            self.assertIn("bad2024retracted", res_bad["retracted_cited"])
            self.assertEqual(
                bb.main(["--out-dir", str(out_dir), "--topic", "rep-test", "--verify-report", str(bad_report)]),
                1,
            )

            good_report = topic_dir / "rep-test_report.md"
            good_report.write_text(
                "# Report\n\n"
                "## 2. Closest Prior Art Comparison\n"
                "| Cite Key | Year | Source Scope | Topic/Tag | Core Method | Overlap with Proposed Idea | Concrete Difference |\n"
                "| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n"
                "| `lovelace2025ground` | 2025 | `abstract-only` | rag | Citation grounding | High overlap | No graph stage |\n",
                encoding="utf-8",
            )
            res_good = bb.verify_report(good_report, bib_path)
            self.assertTrue(res_good["ok"], res_good["errors"])
            self.assertEqual(
                bb.main(["--out-dir", str(out_dir), "--topic", "rep-test", "--verify-report", str(good_report)]),
                0,
            )

    def test_matrix_sorts_on_topic_full_abstracts_first_and_off_topic_last(self) -> None:
        long_abs = (
            "This paper studies radar and electro-optical sensor fusion for counter-UAS drone "
            "detection and tracking in cluttered urban airspace, reporting strong detection recall "
            "and low false-alarm rates across multi-weather field trials and simulated swarms."
        )
        short_abs = "Brief note on drone tracking."
        entries = [
            bb.BibEntry(cite_key="offtopic2024soil", title="Soil Moisture Sensors", year=2024, doi="10.1000/soil", abstract=long_abs, abstract_status="full"),
            bb.BibEntry(cite_key="noabs2024drone", title="Paywalled Drone Study", year=2024, doi="10.1000/noabs", abstract="", abstract_status="missing"),
            bb.BibEntry(cite_key="short2024drone", title="Short Drone Note", year=2024, doi="10.1000/short", abstract=short_abs, abstract_status="short"),
            bb.BibEntry(cite_key="full2025drone", title="Full Counter-UAS Fusion", year=2025, doi="10.1000/full", abstract=long_abs, abstract_status="full"),
        ]
        ot_map = {"doi:10.1000/soil": True, "doi:10.1000/full": False}
        matrix = bb.render_literature_matrix(entries, lang="en", off_topic_map=ot_map)
        keys_in_order = [
            ln.split("|")[1].strip("` ")
            for ln in matrix.splitlines()
            if ln.startswith("| `")
        ]
        self.assertEqual(
            keys_in_order,
            ["full2025drone", "short2024drone", "noabs2024drone", "offtopic2024soil"],
        )

    def test_merge_entries_combines_discovery_method_and_min_hop(self) -> None:
        p1 = bb.BibEntry(
            title="Shared Paper Title",
            authors=["Ada Lovelace"],
            year=2024,
            doi="10.1000/shared",
            source="openalex",
            discovery_method="protocol",
            hop=None,
            openalex_id="W100",
        )
        p2 = bb.BibEntry(
            title="Shared Paper Title",
            authors=["Ada Lovelace"],
            year=2024,
            doi="10.1000/shared",
            source="openalex-backward",
            discovery_method="snowball",
            hop=2,
            seed_id="WSEED",
            openalex_id="W100",
        )
        merged = bb.merge_entries(p1, p2)
        self.assertEqual(merged.discovery_method, "both")
        self.assertEqual(merged.hop, 2)
        self.assertEqual(merged.seed_id, "WSEED")
        self.assertEqual(merged.openalex_id, "W100")

        p3 = bb.BibEntry(
            title="Shared Paper Title",
            authors=["Ada Lovelace"],
            year=2024,
            doi="10.1000/shared",
            source="openalex-forward",
            discovery_method="snowball",
            hop=1,
            seed_id="WSEED2",
        )
        merged2 = bb.merge_entries(merged, p3)
        self.assertEqual(merged2.discovery_method, "both")
        self.assertEqual(merged2.hop, 1)

    def test_export_prisma_dual_branch_hybrid_en_and_vi(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "Protocol Study",
                                "authors": ["A. One"],
                                "year": 2024,
                                "doi": "10.1000/p1",
                                "source": "arxiv",
                                "discovery_method": "protocol",
                            },
                            {
                                "title": "Overlap Study",
                                "authors": ["B. Two"],
                                "year": 2024,
                                "doi": "10.1000/p2",
                                "source": "openalex",
                                "discovery_method": "both",
                                "hop": 1,
                            },
                            {
                                "title": "Snowball Unique Study",
                                "authors": ["C. Three"],
                                "year": 2023,
                                "doi": "10.1000/p3",
                                "source": "openalex-forward",
                                "discovery_method": "snowball",
                                "hop": 2,
                            },
                        ]
                    }
                ),
                encoding="utf-8",
            )
            (cache_dir / "screening_stats.json").write_text(
                json.dumps(
                    {
                        "updated_at": "2026-12-21T00:00:00+00:00",
                        "runs": [{"kind": "protocol"}, {"kind": "snowball"}],
                        "screening_totals": {
                            "identified_by_source": {"arxiv": 4, "openalex": 6, "openalex_forward": 5},
                            "total_identified": 15,
                            "excluded_by_year": 2,
                            "excluded_by_citations": 1,
                            "excluded_by_retraction": 0,
                            "excluded_by_limit": 8,
                            "duplicates_removed_in_search": 1,
                            "retained_after_search": 3,
                        },
                        "protocol_totals": {
                            "identified_by_source": {"arxiv": 4, "openalex": 6},
                            "total_identified": 10,
                        },
                        "snowball_totals": {
                            "seed_count": 1,
                            "identified_by_source": {"openalex_forward": 5},
                            "total_identified": 5,
                            "by_hop": {
                                "hop_1": {"identified": 3, "kept": 1, "backward": 0, "forward": 1, "duplicates": 0},
                                "hop_2": {"identified": 2, "kept": 1, "backward": 0, "forward": 1, "duplicates": 0},
                            },
                            "overlap_with_protocol": 1,
                            "unique_from_snowball": 1,
                        },
                    }
                ),
                encoding="utf-8",
            )

            with mock.patch.object(bb, "rank_venue", return_value="None"):
                self.assertEqual(bb.main(["--out-dir", str(out_dir), "--lang", "en", "--export-prisma"]), 0)
            en_prisma = (out_dir / "prisma_summary.md").read_text(encoding="utf-8")
            self.assertIn("Identification (Databases)", en_prisma)
            self.assertIn("Identification (Other methods)", en_prisma)
            self.assertIn("| **Identification (Databases)** | Records from databases & registers | 10 |", en_prisma)
            self.assertIn("| **Identification (Other methods)** | Citation searching / Snowballing (1 seed(s)) | 5 |", en_prisma)
            self.assertIn("Overlap with protocol search | 1 |", en_prisma)
            self.assertIn("Unique records from snowballing | 1 |", en_prisma)
            self.assertIn("Total records identified | 15 |", en_prisma)
            self.assertIn("hop_1: 1, hop_2: 1", en_prisma)

            self.assertEqual(bb.main(["--out-dir", str(out_dir), "--lang", "vi", "--export-prisma"]), 0)
            vi_prisma = (out_dir / "prisma_summary.md").read_text(encoding="utf-8")
            self.assertIn("Định danh (CSDL)", vi_prisma)
            self.assertIn("Định danh (Khác)", vi_prisma)
            self.assertIn("ĐỊNH DANH (CSDL)", vi_prisma)
            self.assertIn("SÀNG LỌC:", vi_prisma)
            self.assertIn("GIỮ LẠI:", vi_prisma)
            self.assertNotIn("IDENTIFICATION", vi_prisma)
            self.assertNotIn("Duplicates removed", vi_prisma)
            self.assertNotIn("SCREENING:", vi_prisma)
            self.assertNotIn("INCLUDED:", vi_prisma)
            self.assertIn("Bài mới duy nhất nhờ lần trích dẫn | 1 |", vi_prisma)

            # Strict --lang en purity check: zero Vietnamese diacritics or placeholders.
            self.assertIsNone(bb.VIETNAMESE_DIACRITIC_RE.search(en_prisma))
            self.assertNotIn("Chưa phân tích", en_prisma)

    def test_export_csv_bom_unicode_escaping_formula_guard_and_retracted(self) -> None:
        import csv as _csv
        import io as _io

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "paper-research"
            cache_dir = out_dir / ".cache"
            cache_dir.mkdir(parents=True, exist_ok=True)
            (cache_dir / "search_results.json").write_text(
                json.dumps(
                    {
                        "papers": [
                            {
                                "title": "=SUM(A1:A2) Khảo sát, \"MPC\" thuần túy",
                                "authors": ["Nguyễn Văn A", "@EvilAuthor"],
                                "year": 2025,
                                "venue": "Journal, Vol 1",
                                "rank_quartile": "CORE A*",
                                "doi": "10.1000/vn.2025",
                                "abstract": "Dòng 1 có dấu phẩy, \"trích dẫn\"\nDòng 2 tiếp theo.",
                                "citation_count": 42,
                                "source": "openalex-forward",
                                "source_scope": "abstract-only",
                                "tag": "+formula-tag",
                                "discovery_method": "snowball",
                                "hop": 2,
                                "retracted": True,
                                "retraction_reason": "Data fabrication",
                            },
                            {
                                "title": "Clean Paper",
                                "authors": ["Grace Hopper"],
                                "year": 2024,
                                "venue": "ACL",
                                "doi": "10.1000/clean.2024",
                                "abstract": "\tTab leading abstract",
                                "citation_count": 10,
                                "source": "arxiv",
                                "source_scope": "full-text",
                                "tag": "rag",
                                "discovery_method": "both",
                                "hop": 1,
                                "retracted": False,
                            },
                        ]
                    }
                ),
                encoding="utf-8",
            )

            with mock.patch.object(bb, "rank_venue", return_value="None"):
                self.assertEqual(bb.main(["--out-dir", str(out_dir), "--export-csv"]), 0)

            csv_path = out_dir / "papers.csv"
            raw_bytes = csv_path.read_bytes()
            self.assertTrue(raw_bytes.startswith(b"\xef\xbb\xbf"))

            rows = list(_csv.reader(_io.StringIO(raw_bytes.decode("utf-8-sig"), newline="")))
            self.assertEqual(tuple(rows[0]), bb.CSV_COLUMNS)
            self.assertEqual(len(rows), 3)

            r1 = dict(zip(rows[0], rows[1]))
            self.assertTrue(r1["title"].startswith("'=SUM(A1:A2)"))
            self.assertIn("Khảo sát, \"MPC\" thuần túy", r1["title"])
            self.assertIn("Dòng 1 có dấu phẩy, \"trích dẫn\" Dòng 2 tiếp theo.", r1["abstract"])
            self.assertEqual(r1["tag"], "'+formula-tag")
            self.assertEqual(r1["retracted"], "RETRACTED: Data fabrication")
            self.assertEqual(r1["discovery_method"], "snowball")
            self.assertEqual(r1["hop"], "2")
            self.assertEqual(r1["citations"], "42")
            self.assertEqual(r1["rank_quartile"], "CORE A*")
            self.assertTrue(r1["ieee_reference"].startswith("["))

            # Embedded newlines, commas, and quotes round-trip cleanly via RFC 4180 CSV quoting.
            nl_csv = bb.render_csv(
                [
                    bb.BibEntry(
                        cite_key="nl2025test",
                        title='Title, with "quotes"',
                        abstract="Line 1\nLine 2, \"quoted\"",
                        retracted=False,
                    )
                ]
            )
            nl_rows = list(_csv.reader(_io.StringIO(nl_csv, newline="")))
            self.assertEqual(dict(zip(nl_rows[0], nl_rows[1]))["abstract"], "Line 1\nLine 2, \"quoted\"")

            r2 = dict(zip(rows[0], rows[2]))
            self.assertEqual(r2["retracted"], "NO")
            self.assertEqual(r2["discovery_method"], "both")
            self.assertEqual(r2["hop"], "1")
            self.assertEqual(r2["abstract"], "Tab leading abstract")

            # Formula guard directly handles tab, CR, @, and non-numeric leading '-'.
            self.assertEqual(bb.sanitize_csv_cell("\tTab"), "'\tTab")
            self.assertEqual(bb.sanitize_csv_cell("@cmd"), "'@cmd")
            self.assertEqual(bb.sanitize_csv_cell("\rmacro"), "'\rmacro")
            self.assertEqual(bb.sanitize_csv_cell("-1+1"), "'-1+1")
            self.assertEqual(bb.sanitize_csv_cell(-5), "-5")

            # Standalone --export-csv hydrates from .cache/search_results.json cleanly.
            csv_path.unlink()
            self.assertEqual(bb.main(["--out-dir", str(out_dir), "--export-csv"]), 0)
            standalone_rows = list(_csv.reader(_io.StringIO(csv_path.read_text(encoding="utf-8-sig"), newline="")))
            self.assertEqual(len(standalone_rows), 3)
            sr1 = dict(zip(standalone_rows[0], standalone_rows[1]))
            self.assertEqual(sr1["retracted"], "RETRACTED: Data fabrication")
            self.assertEqual(sr1["discovery_method"], "snowball")
            self.assertEqual(sr1["hop"], "2")


if __name__ == "__main__":
    unittest.main()
