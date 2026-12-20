import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[3]
TOOLS_SCRIPTS_DIR = REPO_ROOT / "tools" / "scripts"
if str(TOOLS_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_SCRIPTS_DIR))


def load_module(relative_path: str, module_name: str):
    module_path = REPO_ROOT / relative_path
    spec = importlib.util.spec_from_file_location(module_name, module_path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    return module


repair_descriptions = load_module(
    "tools/scripts/repair_description_usage_summaries.py",
    "repair_description_usage_summaries",
)


class RepairDescriptionUsageSummariesTests(unittest.TestCase):
    def test_build_repaired_description_adds_usage_summary(self):
        description = (
            "Comprehensive performance optimization guide for React and Next.js applications, "
            "maintained by Vercel. Contains 45 rules across 8 categories."
        )
        body = """
# Vercel React Best Practices

Comprehensive performance optimization guide for React and Next.js applications, maintained by Vercel. Contains 45 rules across 8 categories.

## When to Use

- Writing new React components or Next.js pages
- Reviewing code for performance issues
- Refactoring existing React/Next.js code
"""
        repaired = repair_descriptions.build_repaired_description(description, body)
        self.assertEqual(
            repaired,
            "Comprehensive performance optimization guide for React and Next.js applications, maintained by Vercel. Use when writing new React components or Next.js pages, reviewing code for performance issues, or refactoring existing React/Next.js code.",
        )

    def test_build_repaired_description_skips_explicit_usage_descriptions(self):
        description = "Optimize React apps. Use when writing or reviewing React and Next.js code."
        body = """
# Skill

Optimize React apps.

## When to Use
- Writing React code
"""
        repaired = repair_descriptions.build_repaired_description(description, body)
        self.assertIsNone(repaired)

    def test_build_repaired_description_uses_body_sentence_when_description_is_label(self):
        description = "(React · TypeScript · Suspense-First · Production-Grade)"
        body = """
# Frontend Development Guidelines

(React · TypeScript · Suspense-First · Production-Grade)

You are a senior frontend engineer operating under strict architectural and performance standards.

## When to Use
- Creating components or pages
- Adding new features
- Fetching or mutating data
"""
        repaired = repair_descriptions.build_repaired_description(description, body)
        self.assertEqual(
            repaired,
            "You are a senior frontend engineer operating under strict architectural and performance standards. Use when creating components or pages, adding new features, or fetching or mutating data.",
        )

    def test_update_skill_file_rewrites_mirrored_description(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            skill_path = Path(temp_dir) / "SKILL.md"
            skill_path.write_text(
                """---
name: react-best-practices
description: "Comprehensive performance optimization guide for React and Next.js applications, maintained by Vercel. Contains 45 rules across 8 categories."
risk: unknown
source: community
---

# Vercel React Best Practices

Comprehensive performance optimization guide for React and Next.js applications, maintained by Vercel. Contains 45 rules across 8 categories.

## When to Use
- Writing new React components or Next.js pages
- Reviewing code for performance issues
- Refactoring existing React/Next.js code
""",
                encoding="utf-8",
            )

            changed, new_description = repair_descriptions.update_skill_file(skill_path)

            self.assertTrue(changed)
            self.assertIn("Use when writing new React components", new_description)
            updated = skill_path.read_text(encoding="utf-8")
            self.assertIn('description: "Comprehensive performance optimization guide for React and Next.js applications, maintained by Vercel. Use when writing new React components or Next.js pages, reviewing code for performance issues, or refactoring existing React/Next.js code."', updated)


    def test_is_substantial_capability_counts_words_in_any_script(self):
        # A short Arabic sentence is a real sentence: counting it as zero words
        # made every non-English description look unsubstantial.
        self.assertTrue(
            repair_descriptions.is_substantial_capability(
                "هذه المهارة تساعدك على بناء الأشياء بسرعة"
            )
        )
        # ... and the English threshold still holds.
        self.assertFalse(repair_descriptions.is_substantial_capability("Too short"))
        self.assertTrue(
            repair_descriptions.is_substantial_capability(
                "This skill helps you build things with the platform"
            )
        )

    def test_first_sentence_ends_at_a_non_latin_terminator(self):
        self.assertEqual(
            repair_descriptions.first_sentence("هذه جملة أولى. وهذه ثانية"),
            "هذه جملة أولى.",
        )
        self.assertEqual(
            repair_descriptions.first_sentence("第一句。第二句"),
            "第一句。",
        )

    def test_select_capability_sentence_prefers_a_real_body_sentence_for_non_english(self):
        description = "مقدمة عربية قصيرة."
        # The first paragraph mirrors the description (with punctuation
        # differences only), so it must be skipped like the English case; the
        # second is the real capability sentence.
        body = (
            "مقدمة عربية قصيرة -- بعلامات مختلفة!\n\n"
            "هذه الفقرة تشرح ما تفعله المهارة فعلاً بجملة جوهرية عن النشر والتشغيل الآمن."
        )
        self.assertEqual(
            repair_descriptions.select_capability_sentence(description, body),
            "هذه الفقرة تشرح ما تفعله المهارة فعلاً بجملة جوهرية عن النشر والتشغيل الآمن.",
        )



    def test_substantial_capability_counts_unspaced_cjk_characters(self):
        # A Chinese capability sentence has no spaces, so `\w+` alone saw one
        # word and the panel's own CJK descriptions were judged unsubstantial.
        self.assertTrue(
            repair_descriptions.is_substantial_capability(
                "分析职业健康数据、识别工作相关健康风险，并提供个性化建议"
            )
        )
        self.assertFalse(repair_descriptions.is_substantial_capability("简短说明"))

    def test_normalize_for_match_keeps_words_in_any_script(self):        # [^a-z0-9] erased every non-Latin word, so all Arabic text normalized
        # to the same empty string and any paragraph "matched" any description.
        self.assertNotEqual(
            repair_descriptions.normalize_for_match("مقدمة عربية قصيرة."),
            repair_descriptions.normalize_for_match("هذه الفقرة تشرح شيئاً آخر تماماً."),
        )
        self.assertEqual(
            repair_descriptions.normalize_for_match("Use when: building apps!"),
            repair_descriptions.normalize_for_match("use when building apps"),
        )


if __name__ == "__main__":
    unittest.main()