"""The example in examples/: 16 invented reviews, sorted once correctly and once with four mistakes."""
import contextlib
import io
import os
import shutil
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL = next(p for p in (os.path.join(ROOT, "skills", "app-store-reviews"), ROOT) if os.path.isdir(os.path.join(p, "scripts")))
EXAMPLES = os.path.join(ROOT, "examples")
sys.path.insert(0, os.path.join(SKILL, "scripts"))
import topics  # noqa: E402


def text(name):
    with open(os.path.join(EXAMPLES, name), encoding="utf-8") as f:
        return f.read()


class Example(unittest.TestCase):
    def check(self, sorted_in, *options):
        """What `topics.py check` prints for one of the two files, and its exit code."""
        with tempfile.TemporaryDirectory() as d, contextlib.redirect_stdout(io.StringIO()) as out:
            folder = os.path.join(d, "app-reviews")
            topics.main(["split", os.path.join(EXAMPLES, "reviews.csv"), "--out", folder])
            shutil.copy(os.path.join(EXAMPLES, sorted_in), os.path.join(folder, "topics.txt"))
            out.truncate(0); out.seek(0)
            try:
                topics.main(["check", folder, *options])
                code = 0
            except SystemExit as e:
                code = e.code
        return out.getvalue(), code

    def test_counts_and_quotes(self):
        said, code = self.check("topics.txt", "--by", "version")
        self.assertEqual((said, code), (text("expected.txt"), 0))
        self.assertIn("| Reminders stop or come late | 4 | 25 % | 1.8★ | all on version 3.2, first on 2026-12-20 |", said)

    def test_four_mistakes_are_caught(self):
        said, code = self.check("topics-with-mistakes.txt")
        self.assertEqual((said, code), (text("expected-with-mistakes.txt"), 1))
        self.assertEqual(said.split("TO CORRECT")[1].split("\n- ")[1:], [
            "In no topic and not under NO TOPIC: review 12",  # a complaint that was left out
            "There is no review 18",  # a count one too high
            "“Seit dem letzten Update kommt gar keine Erinnerung mehr” isn't word for word in review 2",  # one word added
            "“Would love a shared list for the whole family.” is in review 14, not in 5\n"])  # somebody else's words
        self.assertNotIn("gar keine", said.split("TO CORRECT")[0])  # a wrong quote isn't among the quotes to report

    def test_a_keyword_search_finds_the_wrong_reviews(self):
        """Why the reviews are read: 'reminder' stands in four of them too, but one is praise and the German complaint is missing."""
        rs, _ = topics.read(os.path.join(EXAMPLES, "reviews.csv"))
        found = {r["n"] for r in rs if "reminder" in topics.words(r).lower()}
        listed = topics.parse(text("topics.txt"), rs)[0][0]
        self.assertEqual((listed["title"], listed["ids"], found), ("Reminders stop or come late", {1, 2, 6, 8}, {1, 6, 8, 15}))


if __name__ == "__main__":
    unittest.main()
