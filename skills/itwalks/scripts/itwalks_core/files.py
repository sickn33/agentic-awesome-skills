"""Files: what lies beside itwalks.py (the page, phone.h, robots/, references/), and what the commands may write over.
Files of the user are read elsewhere: robot files in load.py, foreign.py and urdf.py, --servos in servos.py, --wiring in wiring.py, a gait in gait.py, a controller in controllers.py."""
from __future__ import annotations

import json
import shlex
import sys
from pathlib import Path

from .basics import Problem

HERE = Path(__file__).resolve().parent.parent          # the folder of itwalks.py, viewer.html and phone.h; robots/ and references/ lie beside that folder


def alone(what):
    """For somebody who has only the scripts, without what belongs beside them: the same command with everything. Without itwalks_core/ itwalks.py says it by itself."""
    return Problem(f"{what}: this is only a part of itwalks, without the files that belong beside it. The same with all of them (needs git and uv, https://docs.astral.sh/uv):\n"
                   f"  uvx --from git+https://github.com/abdumutalipabay0/itwalks itwalks {shlex.join(sys.argv[1:])}")


def beside(*names):
    """The text of a file next to itwalks.py. `walk`, `exam` and `race` ask before they compute: without this, minutes of search ended in a traceback."""
    gone = [n for n in names if not (HERE / n).is_file()]
    if gone:
        raise alone(f"no {gone[0]}")
    return (HERE / names[0]).read_text(encoding="utf-8")


PAGE = ("robot.html", "result.json", "walk.mp4", "walk.gif")                           # what `walk` and `exam` leave in a folder
WALKED = ("robot.xml", "controller.py", "gait.json", "parts.md", "report.md", "changed.json", *PAGE)      # what `walk` leaves
DRAWN = "Drawn by itwalks"                                                             # stands in the pictures of `check`, where nobody sees it


def ours(f):
    """Did an earlier run write this file? Then the next one may write it again. A folder of `walk` has states.npz; everywhere else the file itself has to show it."""
    if f.name in PAGE and (f.parent / "states.npz").is_file():
        return True
    if f.name in PAGE[2:]:                                     # a film cannot show it, but it came with a page
        return ours(f.with_name("robot.html"))
    try:
        raw = f.read_bytes()
        if not raw:                                            # `mktemp` leaves such a file: nothing in it can be lost
            return True
        if f.suffix.lower() == ".html":
            return b" itwalks</title>" in raw and b"const DATA=" in raw
        if f.suffix.lower() == ".json":
            x = json.loads(raw)
            return "exam_version" in x if isinstance(x, dict) else bool(x) and all({"servo", "hottest", "walked", "verdict"} <= set(y) for y in x)        # of `exam`, of `motors`
        return DRAWN.encode() in raw
    except (OSError, ValueError, TypeError, RecursionError):
        return False


def not_over(out, by, names, reads=None):
    """No command writes over a file that somebody made. Asked before the work begins. out: the folder; by: the command; names: what it will write there; reads: the drawing, which `walk` keeps even in a folder of its own."""
    if out.exists() and not out.is_dir():
        raise Problem(f"-o {out}: that is a file, and {by} needs a folder. Name a new one, like -o {out.with_name(out.stem + '-' + by)}")
    own, drawing = by == "walk" and (out / "states.npz").is_file(), reads and Path(reads).is_file()
    there = [n for n in names if (out / n).exists() and (drawing and (out / n).samefile(reads) or not own and not ours(out / n))]
    if there:
        raise Problem(f"-o {out}: there {'are' if len(there) > 1 else 'is'} {', '.join(there)} in it, and {by} would write over {'them' if len(there) > 1 else 'it'}. Name a new folder, like -o {out / by}")


def one_file(path, by):
    """The same for a command that writes one file. -> its path, and the folder is there."""
    path = Path(path)
    if path.is_dir():
        raise Problem(f"-o {path}: that is a folder, and {by} writes one file. Name it too, like -o {path / by}{'.html' if by == 'race' else '.json'}")
    if path.is_file() and not ours(path):
        raise Problem(f"{path} is there already, itwalks did not write it, and {by} would write over it. Name another file, like -o {path.with_name(path.stem + '-' + by + path.suffix)}")
    path.parent.mkdir(parents=True, exist_ok=True)
    return path
