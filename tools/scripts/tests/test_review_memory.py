import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import review_memory as memory


class ReviewTests(unittest.TestCase):
    def test_strict_records(self):
        item = dict(path="skills/test/SKILL.md", line=20, source="chainguard", key="f"*64)
        row = dict(pr=1, head="a"*40, base="b"*40, items=[item],
                   scans=[dict(source=s, status="available", count=1, summaries=0) for s in memory.SOURCES])
        item["id"] = memory.digest([1, row["head"], row["base"], item["key"]])
        memory.validate(row)
        for edit in (dict(head="c"*40), dict(raw="unsafe"), dict(pr=True), dict(scans=[])):
            with self.assertRaises(ValueError):
                memory.validate({**row, **edit})
        for edit in (dict(path="../x"), dict(source="unknown"), dict(excerpt="private"), dict(id="x")):
            with self.assertRaises(ValueError):
                memory.validate({**row, "items":[{**item, **edit}]})


if __name__ == "__main__":
    unittest.main()
