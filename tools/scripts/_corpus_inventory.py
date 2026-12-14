"""One invocation's canonical SKILL.md paths and lazily read content."""

import os
from copy import deepcopy
from pathlib import Path


class SkillFile:
    """A discovered file whose symlink policy is decided by each consumer."""

    def __init__(self, directory: str):
        self.directory = directory
        self._bytes: bytes | None = None
        self._text: str | None = None

    def read_bytes(self) -> bytes:
        if self._bytes is None:
            with open(os.path.join(self.directory, "SKILL.md"), "rb") as stream:
                self._bytes = stream.read()
        return self._bytes

    def read_text(self) -> str:
        if self._text is None:
            # Match UTF-8 text mode with universal newlines, while keeping the raw bytes.
            self._text = self.read_bytes().decode("utf-8").replace("\r\n", "\n").replace("\r", "\n")
        return self._text


class CorpusInventory:
    """Keep the original walk order for one root and share reads across stages."""

    def __init__(self, skills_dir: str | Path):
        self._skills_dir = os.fspath(skills_dir)
        self._root = Path(skills_dir).absolute()
        self._files: tuple[SkillFile, ...] | None = None
        self._frontmatter = {}

    def load_frontmatter(self, text, loader):
        """Cache successful parses by parser and exact post-extraction input."""
        key = (loader, text)
        if key not in self._frontmatter:
            self._frontmatter[key] = loader(text)
        return deepcopy(self._frontmatter[key])

    def skill_files(self, skills_dir: str | Path) -> tuple[SkillFile, ...]:
        if Path(skills_dir).absolute() != self._root:
            raise ValueError(f"Corpus inventory belongs to {self._root}, not {skills_dir}")

        if self._files is None:
            files = []
            for directory, children, names in os.walk(self._skills_dir):
                children[:] = [child for child in children if not child.startswith(".")]
                if "SKILL.md" in names:
                    files.append(SkillFile(directory))
            self._files = tuple(files)
        return self._files
