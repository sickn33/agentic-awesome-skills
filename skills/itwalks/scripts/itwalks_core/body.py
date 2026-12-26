"""Changes the body of a robot.json: longer legs, feet further out, more pairs of legs, another weight. Only the description changes, nothing is simulated.
The page does the same in web/body.js: when you change one, change the other."""
from __future__ import annotations

import copy
import math

import numpy as np

from .basics import Problem, rnd
from .rules import PRINTED
from .servos import servo

PLACES = {2: ("front", "back"), 3: ("front", "mid", "back"), 4: ("front", "second", "third", "back"), 5: ("front", "second", "third", "fourth", "back")}


def leg_limbs(source):
    """The limbs that count as legs when somebody asks for longer ones: the pairs. A spine or a tail belongs to the body."""
    pairs = [l for l in source["limbs"] if l.get("mirror")]
    return pairs or [l for l in source["limbs"] if not l.get("on")]


def leg_length(source):
    """The longest leg, m: the sum of its links, the short one at the hip included."""
    return max((sum(float(np.linalg.norm(k["to"])) for k in l["links"] if "to" in k) for l in leg_limbs(source)), default=0.0)


def longer_legs(source, k):
    """The same robot with every leg link k times as long. Thickness, feet, servos and trunk stay; a longer link weighs more."""
    r = copy.deepcopy(source)
    for l in leg_limbs(r):
        for x in l["links"]:
            sits = x.get("extra", []) + ([x["foot"]] if "foot" in x else []) if "to" in x else []       # what sits on a link moves along with it
            for part, keys in [(x, ("from", "to"))] + [(y, ("at", "from", "to")) for y in sits]:
                part.update({key: [v * k for v in part[key]] for key in keys if key in part})
    return r


def leg_pairs(source):
    """The pairs of legs, front to back, if all are alike: then there can be more or fewer of them. The same as legPairs in web/body.js."""
    turns = lambda axis: "level" if isinstance(axis, list) and abs(axis[2]) < 1e-3 else axis        # each leg may lift in its own direction
    used, like = {l["on"] for l in source["limbs"] if l.get("on")}, lambda l: [(turns(k["axis"]), "to" in k, "foot" in k) for k in l["links"]]
    legs = [l for l in source["limbs"] if l.get("mirror") and not l.get("on")]
    if len(legs) < 2 or any(like(l) != like(legs[0]) or any(f"{l['name']}{k}" in used for k in range(len(l["links"]))) for l in legs):
        return []
    return sorted(legs, key=lambda l: -l["at"][0])


def with_legs(source, n):
    """The same robot on n pairs of legs, evenly between the first and the last, with a longer body if they need the room. The same as `pairs` in web/body.js,
    so that a link from the page and the command line mean the same robot."""
    o = copy.deepcopy(source)
    o.pop("wiring", None)                                    # it has other joints now
    legs = leg_pairs(o)
    m, r4 = len(legs), lambda v: rnd(v, 4)
    if not legs or n not in PLACES:
        raise Problem(f"{source.get('name', 'this robot')} cannot have {2 * n:g} legs: 4, 6, 8 or 10, and only for a body whose legs are all alike")
    n = int(n)
    if n == m:
        return o
    long, mix = max(1, (n - 1) / (m - 1) * .8), lambda a, b, u: [r4(v * (1 - u) + w * u) for v, w in zip(a, b)]
    rest, made = [l for l in o["limbs"] if l not in legs], []
    taken = {l["name"] for l in rest}
    names = PLACES[n] if not taken & set(PLACES[n]) else [f"pair{i + 1}" for i in range(n)]
    for i in range(n):
        x = i / (n - 1) * (m - 1)
        k = min(m - 2, int(x))
        a, b, u = legs[k], legs[k + 1], x - k
        l = copy.deepcopy(a if u < .5 else b)
        l["name"], l["at"] = names[i], mix(a["at"], b["at"], u)
        l["at"][0] = r4(l["at"][0] * long)
        for q, f, g in zip(l["links"], a["links"], b["links"]):
            q.update({key: mix(f[key], g[key], u) for key in ("to", "from", "axis") if isinstance(f.get(key), list) and isinstance(g.get(key), list)})
        made.append(l)
    first = min(o["limbs"].index(legs[0]), len(rest))
    o["limbs"] = rest[:first] + made + rest[first:]
    big = max((s for s in o["body"] if isinstance(s.get("size"), list)), key=lambda s: math.prod(s["size"]), default=None)
    if long > 1 and big:
        half, c = big["size"][0] / 2, big.get("at", [0])[0]
        for s in o["body"]:
            if s is not big and "at" in s:                   # what sits at an end stays there
                x = s["at"][0] - c
                s["at"][0] = r4(s["at"][0] + math.copysign((long - 1) * half, x) if abs(x) > .5 * half else c + x * long)
        big["size"][0] = r4(big["size"][0] * long)
    return o


# Legs out to the side, as spiders and hexapods have them: there the length of a leg says little. What counts is how far out the foot stands from the servo that
# lifts it: that is the lever the weight pulls on. `lifting`, `spread`, `feet_at` and `planted` do the same as in web/body.js, so that page and command line agree.

def lifting(limb):
    """A leg that stands out to the side: its first servo swings it, on a short level piece, the others lift it about one level axis. dict(swing, links: the lifting
    ones, side: the level direction across that axis, out: how far the foot stands from the servo that lifts it, m), or None."""
    swing, *links = limb["links"] if limb.get("mirror") and limb.get("links") else [{}]
    axis = links[0]["axis"] if links else None
    a = axis if isinstance(axis, list) else {"roll": (1, 0, 0), "pitch": (0, 1, 0)}.get(axis)
    if swing.get("axis") != "yaw" or "to" in swing and abs(swing["to"][2]) > .3 * math.hypot(*swing["to"]) or not a or abs(a[2]) > .05 * math.hypot(*a) or any("to" not in k or k["axis"] != axis for k in links):
        return None
    n = math.hypot(a[0], a[1])
    way = sum((k["to"][1] * a[0] - k["to"][0] * a[1]) / n for k in links)
    k = (-1 if (way or swing.get("to", (0, 0, 0))[1]) < 0 else 1) / n
    return dict(swing=swing, links=links, side=(-a[1] * k, a[0] * k), out=abs(way))


def spread(source):
    """How far out the feet stand from the servos that lift them, along the floor, m. 0 if the legs are under the body."""
    return max((l["out"] for l in map(lifting, source["limbs"]) if l), default=0.0)


def feet_at(source, out):
    """The same robot with its feet so far out. The legs stay as long as they are and the body as high as it is, only the angles change, as on the bench. Where the
    legs do not reach that far the body comes down, to half at the most, and from there on the legs get longer."""
    was, o, r4 = spread(source), copy.deepcopy(source), lambda v: rnd(v, 4)
    if not was or abs(out - was) < 1e-4:
        return source
    for l in filter(None, map(lifting, o["limbs"])):
        links, side, y = l["links"], l["side"], l["out"] * out / was
        at, drop = lambda k: k["to"][0] * side[0] + k["to"][1] * side[1], -sum(k["to"][2] for k in links)
        size = lambda k: math.hypot(at(k), k["to"][2])

        def grow(q):
            for k in links if q > 1 else ():
                k.update({f: [r4(v * q) for v in k[f]] for f in ("to", "from") if f in k})

        def move(k, p, z):
            d = p - at(k)
            k["to"] = [r4(k["to"][0] + d * side[0]), r4(k["to"][1] + d * side[1]), r4(z)]
        if len(links) > 2:                                   # too many joints for one answer
            grow(y / l["out"])
            continue
        a, b = links[0], links[1] if len(links) > 1 else None
        knee, share = -1 if b and at(a) * drop + a["to"][2] * l["out"] < 0 else 1, .97 if b else 1          # the knee stays on its side, and never gets straight
        grow(math.hypot(y, .5 * drop) / (share * (size(a) + (size(b) if b else 0))))
        A, B = size(a), size(b) if b else 0
        low = math.sqrt(max(0, (share * (A + B)) ** 2 - y ** 2))
        h = min(drop, low) if b else low
        d = math.hypot(y, h)
        if not b:
            move(a, y, -h)
            continue
        t = math.atan2(-h, y) + knee * math.acos(min(1, max(-1, (A * A + d * d - B * B) / (2 * A * d))))
        p, z = A * math.cos(t), A * math.sin(t)
        move(a, p, z)
        move(b, y - p, -h - z)
    return o


def planted(source):
    """For the question whether it stands as somebody built it: its feet stay where they are. `_ease` pulls feet in as long as every joint keeps room for a step;
    a swinging servo close to its end has none, and standing does not load that servo."""
    o = copy.deepcopy(source)
    for l in filter(None, map(lifting, o["limbs"])):
        a, b = l["swing"].get("range", (-45, 45))
        l["swing"]["range"] = [a, rnd(-.16 * a, 4)] if -a > b else [rnd(-.16 * b, 4), b]
    return o


def upper_lower(source):
    """The longest leg as people measure it, m: upper plus lower leg, without a first piece that only goes out to the side. `leg_length` counts that piece too.
    `measure` in web/body.js."""
    best = 0.0
    for l in source["limbs"]:
        links = [k for k in l["links"] if "to" in k] if l.get("mirror") else []
        while len(links) > 1 and links[0]["axis"] != links[-1]["axis"] and abs(links[0]["to"][2]) < .3 * math.hypot(*links[0]["to"]):
            links = links[1:]
        best = max(best, sum(math.hypot(*k["to"]) for k in links))
    return best or leg_length(source)


def fitted(source, ref):
    """A built-in body in the size of its servos, until somebody gives a size. Nobody builds a hexapod with 19 cm legs on 9 g servos: on the small ones it comes with legs
    and body of two thirds, on the big ones half as large again. The same as `fitted` in web/body.js, with its reasons."""
    tiny = lambda s: servo(s or "MG996R")["mass"] < .03
    if tiny(source.get("servo")) == tiny(ref):
        return source
    size, load = (.68, .45) if tiny(ref) else (1.5, 2)
    o, r4 = copy.deepcopy(source), lambda v: rnd(v, 4)
    grow = lambda d, *keys: d.update({k: [r4(v * size) for v in d[k]] if isinstance(d[k], list) else r4(d[k] * size) for k in keys if k in d})
    for l in o["limbs"]:
        grow(l, "at")
        for k in l["links"]:
            grow(k, "to", "from")
    for x in o["body"]:
        grow(x, "size", "at", "to", "from", "radius", "length", "width")
        if not x.get("ghost"):
            x.update(mass=r4(x["mass"] * load)) if "mass" in x else x.update(density=r4(x.get("density", PRINTED) * load))
    return o


def heavier_trunk(source, k):
    """The same robot with everything in the trunk but its servos k times as heavy. Decoration keeps its gram."""
    r = copy.deepcopy(source)
    for x in r["body"]:
        if not x.get("ghost"):
            x.update(mass=k * x["mass"]) if "mass" in x else x.update(density=k * float(x.get("density", PRINTED)))
    return r


def fits_scale(real, drawn, trunk):
    """What the trunk has to weigh so that the whole robot weighs what the scale says, kg, or a Problem. drawn: the whole robot in the file, trunk: its trunk."""
    g, rest = lambda kg: f"{1000 * kg:.0f} g", trunk + real - drawn
    if not trunk > 0:
        raise Problem("--weigh puts the difference into the trunk, and the trunk of this drawing weighs nothing. Give it a weight first")
    if real < .005 or real > 5 * max(drawn, .02):
        raise Problem(f"--weigh {1000 * real:g}: that is {'less than a coin' if real < .005 else f'{real / drawn:.0f} times what the drawing weighs, {g(drawn)}'}. It is in grams, the whole robot with battery: 0.4 kg is --weigh 400. "
                      + ("" if real < .005 else "If the scale is right, the drawing is not this robot: correct it first"))
    if rest <= .02 * trunk:
        raise Problem(f"--weigh {1000 * real:g}: servos and legs of the drawing weigh {g(drawn - trunk)} already, so nothing is left for the trunk. Weigh it again with its battery, or correct the weights of the legs in the file")
    return rest


def weighed_says(real, drawn):
    more = round(1000 * (real - drawn))
    return f"Weight: {1000 * real:.0f} g in all, as you gave it. The drawing has {1000 * drawn:.0f} g" + (f": the {abs(more)} g {'more' if more > 0 else 'less'} are counted in the trunk." if more else " too.")
