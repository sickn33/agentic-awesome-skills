"""Servos: find one by any spelling, by its strength or by a test of your own, and say what it moves, how many amps it takes and what other volts change.
The numbers themselves are in servo_table.py; what a servo does in the simulation is set in robot.py."""
from __future__ import annotations

import fnmatch
import json
import math
import re
import shlex
from pathlib import Path

import numpy as np

from .basics import Problem, harmless
from .battery_table import POWER
from .servo_table import SERVOS

KG_CM = .0980665            # N*m
IDLE = dict(pwm=(.14, .36), bus=(.06, .14))     # share of its stall current that a servo draws without load, where nobody lists it
LIFTED = r"([0-9.]+)\s*(g|kg|oz|lb)\s*(?:at|@|x)\s*([0-9.]+)\s*(mm|cm|m|in)(?![a-z])"
FILLER = ("servo", "servos", "kit", "digital", "analog", "motor", "motors", "metal", "gear", "x", "pcs")      # words around a name that say nothing about it
STRENGTH = r"(?:^|[^a-z0-9_.])([0-9]+(?:\.[0-9]+)?)\s*(kg|n[\s*.-]*cm|n[\s*.-]*m|oz)"
BASIS = dict(measured="measured", similar="measured on a similar one", estimate="our estimate, nobody's test found", listed="listed only, nobody's test found", yours="your number")
SPEED = r"([0-9]+(?:\.[0-9]+)?|\.[0-9]+)\s*(rad\s*/\s*s|rpm|(?:s|sec|seconds?)\s*(?:/|per)\s*60)"
VARIANT = ("hs", "hv", "pro", "plus", "mini", "max", "ii", "v2", "v3")      # behind a name with a space these mean another servo; behind a dash almost everything does
SAME = r"(?:180|270|360)(?:deg\w*)?|mg|\d+g|\d+pcs"                           # except these
GEAR = .9                   # what a gear or belt behind a servo lets through, if nobody says it: our estimate


def plain(name):
    return re.sub(r"[^a-z0-9]", "", str(name).lower())


def spellings():
    """Every way to write a known servo, without spaces and dashes -> its name in the table."""
    return {plain(x): name for name, s in SERVOS.items() for x in (name, *s["also"])}


def moves(s):
    """The torque a servo can move, N*m. Heat and current are counted against `torque`, which can be more."""
    return min(s.get("lift") or s["torque"], s["torque"])


def servo(ref):
    """Everything about a servo: a name from SERVOS in any spelling, your own numbers, or {name, test: "300 g at 4 cm"}: one that you measured."""
    if isinstance(ref, dict) and "test" in ref:
        s = servo(ref["name"])
        got, says = servo_test(ref["test"], s)
        mine = {k: v for k, v in s.items() if k != "lift"}
        mine.update(torque=got, listed=s["torque"], tested=says, basis="yours", copies=1)
        if moves(s) < s["torque"]:                 # a weak copy has less of both; a strong lift says nothing about heat
            mine.update(torque=max(got, s["torque"] * min(1, got / moves(s))), lift=got)
        if s.get("holds"):                         # a weak copy gives way sooner too
            mine["holds"] = s["holds"] * min(1, got / moves(s))
        return mine
    if isinstance(ref, dict):
        missing = {"torque", "speed", "mass"} - set(ref)
        if missing:
            raise Problem(f"custom servo needs {sorted(missing)} (N*m, rad/s, kg)")
        if not all(isinstance(ref[k], (int, float)) and ref[k] > 0 for k in ("torque", "speed", "mass", "lift", "volts", "volts_max", "amps", "holds", "rated", "listed") if k in ref):
            raise Problem("custom servo: torque, speed and mass must be numbers above 0 (N*m, rad/s, kg)")
        words = {k: harmless(v, 60) for k, v in ref.items() if isinstance(v, str)}           # they go into parts.md and into a command there
        return dict(dict(size=(.03, .02, .03), basis="yours"), **{**ref, **words, "name": words.get("name") or "custom"})
    name = spellings().get(plain(ref))
    if name:
        return dict(name=name, **SERVOS[name])
    raise Problem(f"unknown servo {ref!r}. Known: {', '.join(SERVOS)}; or give "
                  '{"torque": N*m, "speed": rad/s, "mass": kg}')


def proof(s):
    """Where the strength of a servo of our table comes from. Tests that differ are all named: "22 copies" beside the middle one would be wrong where 20 of them lifted less than half of it."""
    T, says = s.get("tests"), BASIS[s.get("basis", "yours")]
    if not T or s["basis"] not in ("measured", "similar"):
        return says + ", 1 copy" * (s.get("basis") == "measured" and s.get("copies") == 1)
    one = [f"{t / KG_CM:.1f} ({who})" for t, who in T]
    return f"{says}: the middle of {', '.join(one[:-1])} and {one[-1]}"


def lifted(m):
    """A match of LIFTED -> N*m, or None if it is no number."""
    try:
        return 9.81 * float(m[1]) * dict(g=.001, kg=1, oz=.02835, lb=.4536)[m[2]] * float(m[3]) * dict(mm=.001, cm=.01, m=1, **{"in": .0254})[m[4]]
    except (TypeError, ValueError):
        return None


def like(torque, **own):
    """A servo of which only the torque is known. Speed, weight, size and volts are borrowed from the known PWM servo nearest in strength: an estimate."""
    near = min((n for n, s in SERVOS.items() if "bus" not in s and s["basis"] != "estimate"), key=lambda n: abs(math.log(SERVOS[n]["torque"] / torque)))
    s = SERVOS[near]
    return near, dict(own, torque=round(torque, 4), speed=s["speed"], mass=s["mass"], size=s["size"], volts=s["volts"])


def find_servo(text):
    """What somebody types into a search field: "mg 996r", "20kg", "1.9 Nm", "600 g at 10 cm", "MG996R 600 g at 10 cm". Returns hits, the best first:
    {name, servo, why, says}. `servo` can stand in robot.json as it is. why: "name": this one. "like": the text is a part of its name. "below": a known one,
    the nearest that is not stronger than the number. "number": a servo of just that strength. "test": the person's own, by what it lifted."""
    text = str(text).lower().replace(",", ".")
    test, kg = re.search(LIFTED, text), lambda torque: f"{torque / KG_CM:.1f} kg cm"
    words, names = re.findall(r"[a-z0-9]+", text.replace(test[0], " ") if test else text), spellings()
    hit = lambda name, why: dict(name=name, servo=name, why=why, says=f"{kg(moves(SERVOS[name]))}, {proof(SERVOS[name])}")
    keys = ["".join(words[i:j]) for i in range(len(words)) for j in range(i + 1, min(i + 4, len(words)) + 1)]
    key = max((k for k in keys if k in names), key=len, default=None)
    if key and test:
        return [dict(name=names[key], servo=dict(name=names[key], test=test[0]), why="test", says=servo_test(test[0], servo(names[key]))[1])]
    parts_of = lambda key: [n for n in SERVOS if any(key in k for k, x in names.items() if x == n)]
    if key:
        return [hit(names[key], "name")] + [hit(n, "like") for n in parts_of(plain(names[key])) if n != names[key]]
    if test:
        torque = lifted(test)
        if not torque:
            return []
        near, own = like(torque, name="My servo", basis="yours")
        return [dict(name="My servo", servo=own, why="test", says=f"{kg(torque)}, your measurement. Speed and weight are an estimate, borrowed from the {near}.")]
    m = re.search(STRENGTH, text) or re.fullmatch(r"\s*([0-9]{1,2}(?:\.[0-9]+)?)()\s*", text)
    if m:
        torque = float(m[1]) * {"kg": KG_CM, "": KG_CM, "nm": 1, "ncm": .01, "oz": .0070616}[plain(m[2])]
        if not .001 < torque < 50:
            return []
        below = sorted((n for n, s in SERVOS.items() if moves(s) <= torque * 1.001), key=lambda n: -moves(SERVOS[n]))[:3]
        name = f"{round(torque / KG_CM, 1):g} kg cm servo"
        near, own = like(torque, name=name, basis="listed")
        return [hit(n, "below") for n in below] + [dict(name=name, servo=own, why="number", says="The number as you typed it. Sellers are often too kind: in a test of 16 servos the middle one gave 74% of its listing. "
                                                                                             f"Speed and weight are an estimate, borrowed from the {near}.")]
    for part in ("".join(words), "".join(x for x in words if x not in FILLER)):
        if len(part) > 1 and parts_of(part):
            return [hit(n, "like") for n in parts_of(part)]
    return []


def own_numbers(text):
    """"ST3215-HS 20 kg cm, 11.1 rad/s, 68 g, 12 V, 2.7 A" -> a servo as its data sheet has it, or None if strength and speed are not both there."""
    t = str(text).lower().replace(",", ".")
    force, fast = re.search(STRENGTH, t), re.search(SPEED, t)
    if not force or not fast:
        return None
    unit = plain(force[2])
    torque = float(force[1]) * (KG_CM if unit == "kg" else 1 if unit == "nm" else .01 if unit == "ncm" else .0070616)
    speed = float(fast[1]) * (1 if fast[2].startswith("rad") else math.pi / 30) if not fast[2].startswith("s") else math.pi / 3 / max(float(fast[1]), 1e-6)
    if not (.001 < torque < 50 and .1 < speed < 200):
        raise Problem(f"servo {text!r}: {torque:.3g} N*m and {speed:.3g} rad/s are hard to believe. Write it like \"20 kg cm, 11.1 rad/s, 68 g\"")
    number = lambda unit: next((float(m[1]) for m in re.finditer(r"([0-9]+(?:\.[0-9]+)?)\s*" + unit + r"(?![a-z])", t) if m.start() != force.start(1)), None)
    near, s = like(torque)
    span = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*(?:-|to)\s*([0-9]+(?:\.[0-9]+)?)\s*v(?![a-z])", t)                # "6-12.6 V": what it may get, not where it has its strength
    if span:
        t = t[:span.start()] + " " * len(span[0]) + t[span.end():]
    grams, volts, amps = number("g(?:rams?)?"), number("v(?:olts?)?"), number("a(?:mps?)?")
    volts, vmax = volts or (float(span[2]) if span else None), span and float(span[2])
    name = re.sub(r"[\s,;:.(]+$", "", str(text)[:min([force.start(1), fast.start()] + ([span.start()] if span else []))]).strip() or f"{round(torque / KG_CM, 1):g} kg cm servo"
    guessed = [what for what, x in (("weight", grams), ("volts", volts), ("stall current", amps)) if not x]
    bus = next((x["bus"] for k, n in spellings().items() for x in [SERVOS[n]] if len(k) > 4 and k in plain(name) and x.get("bus")), "other" if re.search(r"\b(?:bus|serial)\b", t) else None)
    return dict(name=name, torque=round(torque, 4), speed=round(speed, 3), mass=grams / 1000 if grams else s["mass"], size=s["size"], volts=volts or s["volts"], basis="yours",
                **({"amps": amps} if amps else {}), **({"volts_max": vmax} if vmax else {}), **({"bus": bus} if bus else {}), **({"guessed": f"{', '.join(guessed)} borrowed from the {near}"} if guessed else {}))


def given(s):
    """(strength that somebody gave for a servo of our table, what the table has, its name there), N*m, if they are more than 10% apart. Else None."""
    name = bought(s)
    known = next((h["name"] for h in find_servo(name) if h["why"] == "name"), None) if not s.get("tested") and not another(name) else None
    if not known:
        return None
    theirs, ours = moves(s) / math.prod(s.get("gear") or [1]), moves(SERVOS[known])
    return (theirs, ours, known) if abs(theirs / ours - 1) > .1 else None


def another(text):
    """(what was typed, the known servo that is a part of it): an ST3215-HS is not an ST3215. None if the name is known as it stands, or not at all."""
    names, t = spellings(), re.sub(LIFTED, " ", str(text).lower().replace(",", "."))
    if plain(t) in names:
        return None
    for word in re.finditer(r"[a-z0-9]+(?:[-_/.][a-z0-9]+)*", t):
        if plain(word[0]) in names:
            after = re.match(r"\s+([a-z0-9]+)\b", t[word.end():])
            if after and after[1] in VARIANT and plain(word[0] + after[1]) not in names:
                return word[0].upper() + after[0].upper(), names[plain(word[0])]
            return None
        bits = re.split(r"[-_/.]", word[0])
        for k in range(len(bits) - 1, 0, -1):
            known = names.get("".join(bits[:k]))
            if known and not re.fullmatch(SAME, bits[k]) and bits[k] not in names:
                return word[0].upper(), known
    return None


def servo_from_text(text):
    """What somebody typed after --servo -> what can stand in robot.json."""
    own, near = own_numbers(text), another(text)
    if own:
        return own
    if near:
        raise Problem(f"{near[0]} is not in the table. It holds the {near[1]} ({moves(SERVOS[near[1]]) / KG_CM:.1f} kg cm, {SERVOS[near[1]]['speed']:g} rad/s), which may be a different servo. "
                      f'Give the numbers of yours: --servo "{near[0]} 20 kg cm, 11.1 rad/s, 68 g, 12 V, 2.7 A" (strength, speed without load, weight, volts, amps when blocked)')
    hits = find_servo(text)
    best = next((h for h in hits if h["why"] in ("name", "test", "number")), hits[0] if len(hits) == 1 else None)
    if not best:
        raise Problem(f"unknown servo {text!r}. " + (f"Did you mean {', '.join(h['name'] for h in hits)}?" if hits else f"Known: {', '.join(SERVOS)}; or a strength like \"20kg\", your own test like \"600 g at 10 cm\", or the numbers of the data sheet: \"20 kg cm, 11.1 rad/s, 68 g, 12 V\""))
    return best["servo"]


def geared(ref):
    """One entry of --servos: a name, own numbers, or a dict of these with `ratio`: how many turns of the servo make one turn of the joint."""
    if not isinstance(ref, dict):
        return servo(servo_from_text(ref))
    core = {k: v for k, v in ref.items() if k not in ("ratio", "efficiency")}
    if "name" in core and not {"torque", "speed", "test"} & set(core):
        s = servo(servo_from_text(core.pop("name")))
        if set(core) - {"mass", "volts", "amps", "volts_max", "lift", "holds"}:
            raise Problem(f"a servo in --servos: unknown {sorted(core)}. It takes a name, or torque (N*m), speed (rad/s) and mass (kg), and ratio")
        s = dict(s, **core)
    else:
        s = servo(core)
    k, eff = ref.get("ratio", 1), ref.get("efficiency", GEAR)
    if not isinstance(k, (int, float)) or isinstance(k, bool) or not .05 < k < 50 or not isinstance(eff, (int, float)) or not 0 < eff <= 1:
        raise Problem(f"ratio {k!r}, efficiency {eff!r}: ratio 2 means that the servo turns twice for one turn of the joint; efficiency is at most 1")
    if k == 1:
        return s
    out = dict(s, name=f"{s['name']} {k:g}:1", speed=s["speed"] / k, gear=[k, eff], amps=stall_amps(s)[0], volts_max=volts_limit(s)["volts"] if s.get("volts") else None)
    out.update({x: s[x] * k * eff for x in ("torque", "lift", "holds") if s.get(x)})
    return {a: b for a, b in out.items() if b is not None}


def each_servo(path):
    """--servos FILE.json: {joint: servo}. "*_knee" stands for all joints with such a name, "*" for the rest."""
    try:
        d = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    except (OSError, ValueError) as e:
        raise Problem(f"{path}: cannot read it: {e}. It should say for each joint which servo is in it: {{\"FL_hip\": \"MG996R\", \"*_knee\": {{\"name\": \"MG996R\", \"ratio\": 2}}}}")
    if not isinstance(d, dict) or not d:
        raise Problem(f"{path}: should be {{joint: servo}}")
    return dict(each=d)


def servo_of(each, joint):
    """The servo of this joint in `each`: the exact name first, then the first pattern that fits."""
    key = joint if joint in each else next((k for k in each if fnmatch.fnmatchcase(joint, k)), None)
    if key is None:
        return None
    try:
        return geared(each[key])
    except Problem as e:
        raise Problem(f"--servos, {key!r}: {e}")


def servo_asked(a):
    """The servos of the command line: --servo for every joint, or --servos FILE.json with one for each."""
    if getattr(a, "servos", None):
        if a.servo or getattr(a, "servo_test", None):
            raise Problem("--servos FILE.json names the servo of every joint; leave out --servo and --servo-test (\"*\" in the file stands for all other joints)")
        if Path(a.robot).suffix.lower() not in (".xml", ".urdf", ".mjcf"):
            raise Problem("--servos is for a .xml or .urdf. In a robot.json every link can have its own `servo`")
        return each_servo(a.servos)
    return servo_from_text(a.servo) if a.servo else None


def bought(s):
    """The name that a servo has in the shop: without the gear that --servos put behind it."""
    return re.sub(r" [\d.]+:1$", "", s["name"]) if s.get("gear") else s["name"]


def servo_list(robot):
    c = {}
    for n in robot.names:
        s = robot.servos[n]
        x = given(s)
        name = s["name"] + (f" ({x[0] / KG_CM:.2g} kg cm as given, our table {x[1] / KG_CM:.2g})" if x else "")
        c[name] = c.get(name, 0) + 1
    return ", ".join(f"{v}x {k}" for k, v in c.items())


def own_strength(robot):
    """Whoever types the number of a shop gets the verdict of that number. Said once for every such servo, because our table may say no."""
    kinds, out = {bought(s): given(s) for s in robot.servos.values() if given(s)}, []
    for name, (theirs, ours, known) in kinds.items():
        s = SERVOS[known]
        out.append(f"Counted with {theirs / KG_CM:.2g} kg cm for the {name}, as it was typed in. Our table has {ours / KG_CM:.2g}" + f" for the {known}" * (known != name) + f" at {s['volts']:g} V" * bool(s.get("volts")) + f", {proof(s)}"
                   + (". With that the result may be another one." + f" Try it: --servo {shlex.quote(known)}." if theirs > ours else ", which is more."))
    return out


def by_kind(robot):
    """(name in the shop, its joints, the servo, what its gear does to the torque, the strength that our table or its listing gives it) for each kind of servo in the robot."""
    kinds = {}
    for n in robot.names:
        kinds.setdefault(bought(robot.servos[n]), []).append(n)
    for name, joints in kinds.items():
        s = robot.servos[joints[0]]
        k = math.prod(s.get("gear") or [1])                                                 # it is tested without its gear
        yield name, joints, s, k, moves(not given(s) and SERVOS.get(name) or dict(torque=s.get("listed", s["torque"]) / k))      # the weights to try do not depend on the test


def bus_of(robot):
    """How its servos are spoken to: pwm, feetech ... For a mix with PWM servos: pwm, and True."""
    kinds = {s.get("bus", "pwm") for s in robot.servos.values()}
    return (kinds.pop(), False) if len(kinds) == 1 else ("pwm", True)


def ratios(robot):
    """How many times further a servo turns than its joint, for servos that sit behind a gear (`gear`: [ratio, efficiency], from --servos)."""
    return np.array([float((robot.servos[n].get("gear") or [1])[0]) for n in robot.names])


def volts_limit(servo):
    """The most volts a servo may get, and where that comes from: its own `volts_max`, power.json, or a guess from the volts of its numbers."""
    if servo.get("volts_max"):
        return dict(volts=servo["volts_max"], basis="sheet", url=None)
    known = POWER["servo_volts"].get(servo.get("name"))
    if isinstance(known, list) and servo.get("name") != "guess":
        return dict(volts=known[0], basis=known[1], url=POWER["sources"][known[2]]["url"])
    row = next((g for g in POWER["servo_volts"]["guess"] if servo["volts"] <= g[0] + 1e-9), None)
    return dict(volts=row[1] if row else servo["volts"], basis="estimate", url=None)


def strength_at(servo, v):
    """The share of its strength in the table that a servo has at these volts. Where somebody gives its strength at several volts (`at`): straight lines between these
    points, below the lowest in proportion to the volts. Otherwise in proportion below the volts of the table. Above the highest point half of what the volts promise, as
    measured servos gained, and never more than at the most volts it may get. The page: `strengthAt` in power.js."""
    r, most = v / servo["volts"], volts_limit(servo)["volts"]
    P = sorted([p["volts"], p["torque"]] if isinstance(p, dict) else p for p in servo.get("at") or [])      # servos.json has more in each point
    if len(P) < 2:
        return r if r <= 1 else 1 + .5 * (min(r, max(1, most / servo["volts"])) - 1)

    def torque(u):
        k = next((i for i, p in enumerate(P) if p[0] >= u), -1)
        (a, s), (b, t) = P[max(0, len(P) - 1 if k < 0 else k - 1)], P[max(0, k)]
        return s * (1 + .5 * (min(u, max(a, most)) / a - 1)) if k < 0 else s * u / a if k == 0 else s + (t - s) * (u - a) / (b - a)
    return torque(v) / torque(servo["volts"])


def stall_amps(s):
    """Stall current, and whether it is only an estimate. Known servos turn 41-76% of volts x stall amps into (stall torque x no-load
    speed). Without a figure take 55%. A listing that promises more than 85% cannot be right: then the current is raised to that."""
    if not s.get("volts"):
        return s.get("amps"), not s.get("amps")
    work = s.get("listed", s["torque"]) * s["speed"] / s["volts"]          # a weak copy does not draw less
    if not s.get("amps"):
        return work / .55, True
    return max(float(s["amps"]), work / .85), work / .85 > s["amps"]


def idle_share(s):
    """Least and most current without load, as shares of the stall current."""
    if s.get("idle"):
        return tuple(i / stall_amps(s)[0] for i in s["idle"])
    return IDLE["bus" if s.get("bus") else "pwm"]


def servo_test(text, known):
    """'300 g at 4 cm' -> torque in N*m, and what it means next to the number for this servo."""
    got, want = lifted(re.fullmatch(r"\s*" + LIFTED + r"\s*", str(text).lower().replace(",", "."))), moves(known)
    if got is None:
        raise Problem(f'servo test {text!r}: write what it lifted and how far from the shaft, like "300 g at 4 cm"')
    share = got / want
    facts = f"{text} is {got:.2f} N*m, {share:.0%} of the {want:.2f} N*m that itwalks counts for the {known['name']}"
    if not .1 <= share <= 1.6:
        raise Problem(f"servo test: {facts}. That is hard to believe. Check grams against kilograms, the distance (from the middle of the shaft), and the name of the servo")
    return got, "Servo test: " + facts + (
        ". As good as expected." if share >= .9 else
        ". Weaker than expected, as many copies are; everything here is computed with what you measured." if share >= .6 else
        ". Far below that: a bad copy, a supply that sags, or a different servo. Test a second one before you build with them.") + (
        f" More is normal at a higher voltage than {known['volts']:g} V." if share > 1.1 and known.get("volts") else "")


def bench(torque, arm=None, up=False):
    """(grams, cm from the shaft): a weight that a kitchen scale and a string can take. Two digits, more is not in the numbers. up: rounded up, for what a servo has to lift at least."""
    arm = arm or next((c for c in (4, 5, 6, 8, 10, 12, 15, 20, 25) if torque / 9.81 / c * 1e5 <= 1600), 25)
    g = torque / 9.81 / arm * 1e5
    step = max(1, 10 ** (math.floor(math.log10(g)) - 1))
    return (math.ceil(g / step - .1) if up else math.floor(g / step + .5)) * step, arm
