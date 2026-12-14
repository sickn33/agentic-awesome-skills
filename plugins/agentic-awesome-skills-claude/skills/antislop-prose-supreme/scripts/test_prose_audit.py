#!/usr/bin/env python3
"""Portable regression tests for prose_audit.py covering parsing, context, profiles, DOCX, and --compare."""

from __future__ import annotations

import hashlib
import os
from pathlib import Path
import tempfile
import unittest
import zipfile

import prose_audit


def _build_docx(body_xml: str, footnotes_xml: str | None = None) -> str:
    doc = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        "<w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'>"
        f"<w:body>{body_xml}</w:body></w:document>"
    )
    tf = tempfile.NamedTemporaryFile(suffix=".docx", delete=False)
    tf.close()
    with zipfile.ZipFile(tf.name, "w") as zf:
        zf.writestr("word/document.xml", doc)
        if footnotes_xml is not None:
            fn = (
                '<?xml version="1.0" encoding="UTF-8"?>'
                "<w:footnotes xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'>"
                f"{footnotes_xml}</w:footnotes>"
            )
            zf.writestr("word/footnotes.xml", fn)
    return tf.name


class ProseAuditRegressionTests(unittest.TestCase):
    # --- Significance & statistical context contrast pairs ---

    def test_inline_math_significance_not_flagged(self) -> None:
        res = prose_audit.analyse("La differenza è significativa ($p = 0.01$).", lang_opt="it")
        self.assertNotIn("unsupported-significance", [f["category"] for f in res["findings"]])

    def test_word_or_does_not_masquerade_as_odds_ratio(self) -> None:
        res = prose_audit.analyse("The result is significant for sales or profit.", lang_opt="en")
        self.assertIn("unsupported-significance", [f["category"] for f in res["findings"]])

    def test_uppercase_OR_with_value_counts_as_stats_context(self) -> None:
        res = prose_audit.analyse("The result is significant (OR = 1.50, 95% CI [1.1, 2.1]).", lang_opt="en")
        self.assertNotIn("unsupported-significance", [f["category"] for f in res["findings"]])

    def test_italian_pronoun_ci_does_not_masquerade_as_confidence_interval(self) -> None:
        res = prose_audit.analyse("La differenza ci sembra significativa per il mercato.", lang_opt="it")
        self.assertIn("unsupported-significance", [f["category"] for f in res["findings"]])

    def test_uppercase_IC_with_interval_counts_as_stats_context(self) -> None:
        res = prose_audit.analyse("La differenza è significativa (95% IC [0.12, 0.48]).", lang_opt="it")
        self.assertNotIn("unsupported-significance", [f["category"] for f in res["findings"]])

    def test_profile_technical_downgrades_significance(self) -> None:
        res = prose_audit.analyse(
            "This is a significant architectural change.",
            lang_opt="en",
            profile="technical",
        )
        cats = [f["category"] for f in res["findings"]]
        sevs = [f["severity"] for f in res["findings"]]
        self.assertNotIn("unsupported-significance", cats)
        self.assertNotIn("P0", sevs)

    # --- --claims contrast pairs ---

    def test_claims_does_not_match_equilibrio_or_capacita_as_refs(self) -> None:
        para = (
            "equilibrio e capacità restano concetti molto discussi nella letteratura generale "
            "quando si osservano trasformazioni organizzative complesse nel corso del tempo "
            "senza indicare alcuna fonte precisa né alcun dato verificabile o documento "
            "primario a sostegno di questa affermazione puramente descrittiva e generica."
        )
        empty = prose_audit.paragraph_claims_audit(para)
        self.assertEqual(len(empty), 1)

    def test_claims_matches_real_equation_and_chapter_refs(self) -> None:
        para = (
            "equilibrio e capacità restano concetti molto discussi nella letteratura generale "
            "quando si osservano trasformazioni organizzative complesse nel corso del tempo "
            "come formalizzato in Eq. 2 e ripreso in dettaglio nel Cap. 3 della presente "
            "trattazione metodologica sulle dinamiche di adattamento."
        )
        empty = prose_audit.paragraph_claims_audit(para)
        self.assertEqual(len(empty), 0)

    # --- Protected regions ---

    def test_multiline_guillemet_quote_protected(self) -> None:
        res = prose_audit.analyse("«Nel panorama attuale\nquesto è importante.»", lang_opt="it")
        self.assertNotIn("filler-frame", [f["category"] for f in res["findings"]])

    def test_long_quote_over_4500_chars_protected(self) -> None:
        padding = "parola " * 700  # > 4900 chars
        res = prose_audit.analyse(f"«{padding}Nel panorama attuale questo è importante.»", lang_opt="it")
        self.assertNotIn("filler-frame", [f["category"] for f in res["findings"]])

    def test_markdown_blockquote_protected(self) -> None:
        text = "> Nel panorama attuale questo è importante.\n\nIl campione comprende 40 partecipanti."
        res = prose_audit.analyse(text, lang_opt="it")
        self.assertNotIn("filler-frame", [f["category"] for f in res["findings"]])

    def test_multiline_display_math_protected(self) -> None:
        text = "$$\n\\text{delve} = 1\n$$\n\nThe model estimates the parameter."
        res = prose_audit.analyse(text, lang_opt="en")
        self.assertNotIn("stock-vocabulary", [f["category"] for f in res["findings"]])

    # --- Cutoff disclaimers vs legitimate epistemic caution ---

    def test_legitimate_epistemic_caution_not_cutoff_disclaimer(self) -> None:
        text = (
            "Sulla base delle informazioni disponibili, non possiamo stabilire "
            "se la flessione delle vendite dipenda dal prezzo."
        )
        res = prose_audit.analyse(text, lang_opt="it")
        self.assertNotIn("cutoff-disclaimer", [f["category"] for f in res["findings"]])

    def test_actual_llm_cutoff_disclaimer_still_flagged(self) -> None:
        text = "Alla data del mio ultimo aggiornamento, il dato non era pubblico."
        res = prose_audit.analyse(text, lang_opt="it")
        self.assertIn("cutoff-disclaimer", [f["category"] for f in res["findings"]])

    # --- --compare: citations, swaps, coverage, DOCX footnotes ---

    def test_compare_catches_multiauthor_narrative_and_biblatex_citation_changes(self) -> None:
        cases = [
            ("(Rossi & Bianchi, 2022)", "(Verdi & Neri, 2022)"),
            ("Rossi (2022) lo dimostra.", "Verdi (2022) lo dimostra."),
            (r"\autocite{rossi}", r"\autocite{verdi}"),
            ("(Rossi 2022)", "(Verdi 2022)"),
            ("(Rossi, 2022a)", "(Verdi, 2022a)"),
            ("(Rossi, 2022; Bianchi, 2023)", "(Rossi, 2022; Verdi, 2023)"),
        ]
        for before, after in cases:
            with self.subTest(before=before):
                res = prose_audit.compare_preservation(before, after)
                self.assertEqual(res["status"], "changes-detected")
                self.assertTrue(res["diff"]["citations"]["dropped"])
                self.assertTrue(res["diff"]["citations"]["added"])

    def test_compare_detects_swapped_group_attribution_prose_and_colon_and_table(self) -> None:
        cases = [
            (
                "Il gruppo A converte al 20%, il gruppo B al 5%.",
                "Il gruppo A converte al 5%, il gruppo B al 20%.",
            ),
            (
                "Gruppo A: 20%. Gruppo B: 5%.",
                "Gruppo A: 5%. Gruppo B: 20%.",
            ),
            (
                "| Gruppo A | 20% |\n| Gruppo B | 5% |",
                "| Gruppo A | 5% |\n| Gruppo B | 20% |",
            ),
        ]
        for before, after in cases:
            with self.subTest(before=before):
                res = prose_audit.compare_preservation(before, after)
                self.assertEqual(res["status"], "attribution-shift-suspect")
                self.assertTrue(res["attribution_shifts"])
                self.assertTrue(res["semantic_verification_required"])

    def test_compare_preserved_reports_non_semantic_status_and_coverage(self) -> None:
        before = "Il gruppo A converte al 20%, il gruppo B al 5%."
        after = "Nel campione, il gruppo A converte al 20% e il gruppo B al 5%."
        res = prose_audit.compare_preservation(before, after)
        self.assertEqual(res["status"], "numeric-tokens-preserved")
        self.assertTrue(res["semantic_verification_required"])
        self.assertEqual(res["coverage"]["semantic_verification"], "required")
        self.assertIn("NOT semantic approval", res["note"])

    def test_docx_tables_and_footnotes_handled_with_visible_coverage(self) -> None:
        body = (
            "<w:p><w:r><w:t>Testo normale del capitolo.</w:t></w:r></w:p>"
            "<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Nel panorama attuale 42%</w:t></w:r></w:p></w:tc></w:tr></w:tbl>"
        )
        fn_a = "<w:footnote w:id='1'><w:p><w:r><w:t>Vedi Rossi (2022).</w:t></w:r></w:p></w:footnote>"
        fn_b = "<w:footnote w:id='1'><w:p><w:r><w:t>Vedi Verdi (2022).</w:t></w:r></w:p></w:footnote>"
        p1 = _build_docx(body, footnotes_xml=fn_a)
        p2 = _build_docx(body, footnotes_xml=fn_b)
        try:
            prose_text, cov_prose = prose_audit.read_input_with_coverage(p1, include_tables=False)
            self.assertIn("Testo normale", prose_text)
            self.assertNotIn("Nel panorama attuale", prose_text)
            self.assertEqual(cov_prose["tables"], "excluded-for-prose")
            self.assertEqual(cov_prose["footnotes"], "checked")

            t1, cov1 = prose_audit.read_input_with_coverage(p1, include_tables=True)
            t2, _ = prose_audit.read_input_with_coverage(p2, include_tables=True)
            self.assertIn("42%", t1)
            res = prose_audit.compare_preservation(t1, t2, coverage=cov1)
            self.assertEqual(res["status"], "changes-detected")
            self.assertEqual(res["coverage"]["footnotes"], "checked")
            self.assertIn("Rossi (2022)", res["diff"]["citations"]["dropped"])
            self.assertIn("Verdi (2022)", res["diff"]["citations"]["added"])
        finally:
            os.unlink(p1)
            os.unlink(p2)

    def test_sibling_skill_copies_identical_when_suite_root_present(self) -> None:
        suite_root = Path(os.environ.get("AAS_SKILLS_ROOT", Path(__file__).resolve().parents[2]))
        expected = [
            suite_root / "antislop-prose-supreme" / "scripts" / "prose_audit.py",
            suite_root / "compilative-thesis-supreme" / "scripts" / "prose_audit.py",
            suite_root / "experimental-thesis-supreme" / "scripts" / "prose_audit.py",
        ]
        missing = [str(p) for p in expected if not p.exists()]
        if "AAS_SKILLS_ROOT" in os.environ:
            self.assertFalse(missing, f"Required suite copies missing: {missing}")
        if missing:
            self.skipTest(f"Full 3-skill suite not present under {suite_root}; missing: {missing}")
        hashes = {hashlib.sha256(p.read_bytes()).hexdigest() for p in expected}
        self.assertEqual(len(hashes), 1, f"prose_audit.py diverged across {expected}")


if __name__ == "__main__":
    unittest.main()
