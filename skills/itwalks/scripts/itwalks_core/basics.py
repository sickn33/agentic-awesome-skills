"""What every other part may use: the two errors that are said without a traceback, numbers and weights as text, and names out of strange files made harmless.
Nothing here knows a robot or a servo."""
from __future__ import annotations

import json
import math
import re


class Problem(Exception):
    """Something the person or their agent can fix; printed without a traceback."""


class NoGraphics(Problem):
    """This computer cannot draw. Everything but pictures and video still works."""


def harmless(name, most=40):
    """A name out of somebody's file, where it must stay a name: not Python, C, HTML, a table, a command or a path."""
    return re.sub(r"[^\w .,'()+-]+", "-", str(name)).strip(" .-")[:most].rstrip(" .-")


def few(names, most=3):
    names = list(dict.fromkeys(names))
    return ", ".join(harmless(n, 60) for n in names[:most]) + (f" and {len(names) - most} more" if len(names) > most else "")


def shown_path(text):
    """An address out of somebody's file, for the answer: only what an address has."""
    return re.sub(r"[^\w ./:$()+-]", "-", text)[:120]


def rnd(v, n=2):
    """The same rounding as in JavaScript."""
    return math.floor(v * 10 ** n + .5) / 10 ** n


def say(v, n=1):
    v = rnd(v, n)
    return str(int(v)) if v == int(v) else repr(v)


def amp(v):
    return say(v, 1 if v < 10 else 0)


def digits(v):
    """A number as short as JavaScript writes it."""
    return str(int(v)) if v == int(v) else repr(v)


def first(*values):
    return next((v for v in values if v is not None), None)


def number(v):
    """v if it is a number that can be used, else None."""
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) else None


def percent(v):
    return f"{say(100 * v, 0)}%"


def weight_text(m):
    return f"{max(1, math.floor(100 * m + .5))}0 g" if m < .995 else f"{say(m, 2)} kg"


def grams(kg):
    return f"{1000 * kg:.0f} g" if kg < .9995 else f"{kg:.2f} kg".replace("0 kg", " kg")


def cm(x):
    return f"{100 * x:.1f}".removesuffix(".0") + " cm"


def print_json(out):
    # small lists and entries on one line: an agent pays for every line it reads. No string holds a line break, so only the space between things goes
    print(re.sub(r"([\[{])\n\s+([^\[\]{}]*?)\n\s*([\]}])", lambda m: m[1] + re.sub(r"\n\s*", " ", m[2]) + m[3], json.dumps(out, indent=1)))
