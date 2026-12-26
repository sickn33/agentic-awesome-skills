"""The command `limits`: puts the question of the command line together, and says the answer of limits.py in plain sentences or as JSON.
No sentence may promise a walk."""
from __future__ import annotations

import argparse
import json
import math
import re
import types
import urllib.parse
from pathlib import Path

from .basics import Problem, cm, print_json, rnd
from .battery import amps_text, minutes_of, real_robots, supplies_for, to_buy, under_load
from .battery_table import POWER
from .body import feet_at, fitted, leg_length, planted, spread, upper_lower
from .cmd_servo import servo_numbers
from .files import HERE
from .limits import Scales, fed_level, for_count, holds_at, limits, limits_fed, quick_power
from .load import ON_PAGE, load_robot, sized
from .robot import Robot, weights
from .rules import EXAM
from .servo_table import SERVOS
from .servos import KG_CM, moves, servo, servo_from_text
from .supply import find_supply, supply_asked

OURS = {"weight": ("The weight", "--weight (kg, everything together)"), "leg length": ("The leg length", "--leg (m, upper plus lower leg)"),
        "feet": ("How far out the feet stand", "--feet (m, along the floor from a foot to the servo that lifts its leg)")}
LEVELS = dict(sinks="it sinks", drops="it stands, but goes down when it walks", doubtful="it stands, but has little left for walking", race="it stands, and walking is worth a try")
NOT_COUNTED = "Only the servos are counted. Give the controller its own converter or battery, with ground joined: a dip that servos survive can restart a Raspberry Pi, an ESP32 or an Arduino."


def lever(robot, joint):
    """How far the foot stands out from the shaft of this joint, seen from above, m: the lever that the weight pulls on. The feet may be pulled in, see `stance`."""
    return max((float(abs(J[2, robot.names.index(joint)])) for J in robot.jac), default=0.0)


def preset(name):
    """What references/presets.json says about a robot that somebody else published, or None."""
    f = HERE.parent / "references" / "presets.json"
    return next((x for x in json.loads(f.read_text(encoding="utf-8"))["presets"] if x["id"] == name), None) if f.is_file() else None


def body_asked(a, base, own):
    """The robot that `limits` or `diagnose` is asked about: base (own: from a file) with the servo, leg, feet and weight of the arguments. source: its robot.json. built: what
    is known of it if somebody published it. total: the weight that was asked for, with what it carries, or None. light: what servos and legs weigh, if that is more than the total.
    every: all links of a leg as a multiple of upper plus lower."""
    carry = getattr(a, "carry", None)
    for value, least, most, what in ((a.leg, .01, 2, "--leg is in meters: 14 cm is 0.14"), (a.weight, .02, 200, "--weight is the total in kilograms: 900 g is 0.9"), (a.feet, .005, 1.5, "--feet is in meters: 12 cm is 0.12"),
                                     (carry, .001, 200, "--carry is in kilograms, on top of the robot: a phone is 0.2")):
        if value is not None and not least < value < most:
            raise Problem(f"{what}, got {value:g}")
    if a.feet and not spread(base.source):
        raise Problem("--feet is for legs that stand out to the side: hexapods, spiders, crab, lizard. This one has its legs under the body: give --leg")
    built, ref = None if own else preset(base.name), servo_from_text(a.servo) if a.servo else None
    source = fitted(base.source, ref) if ref and not own and not built else base.source
    # people measure upper plus lower leg; the tool counts every link. First servo and leg, then the feet, then the weight: each step changes what the next one starts from
    every = leg_length(source) / upper_lower(source)
    source, _ = sized(source, ref, None, a.leg and a.leg * every)
    source = feet_at(source, a.feet) if a.feet else source
    total = (a.weight or Robot(source).mass) + carry if carry else a.weight
    source, light = sized(source, None, total)
    return types.SimpleNamespace(source=source, built=built, light=light, every=every, total=total)


def too_light(total, light):
    return f"{total:g} kg in all is not possible: servos and legs alone weigh {light:.2f} kg. The answer is for that, without any body or battery."


def ask_link(name, s, total=None, leg=None, power=None, feet=None, count=None):
    """The same question on the page, to send to somebody: .../#ask=dog12,MG996R@70%,2kg,14cm,4+AA. name: a built-in body, s: its servo. feet: instead of a leg length
    how far out they stand, 12cm+out. count: how many servos, if not as many as the body has. As `askHash` in web/ask.js."""
    m = re.fullmatch(r"(.+)(-\d+legs)", name)
    body = (ON_PAGE.get(name) or (ON_PAGE.get(m[1], m[1]) + m[2] if m else name)) + (f"-{count}servos" if count else "")
    known, share = s["name"] in SERVOS, moves(s) / moves(servo(s["name"])) if s["name"] in SERVOS else 1
    parts = [body, (s["name"].replace(" ", "+") if known else f"{rnd(moves(s) / KG_CM, 1):g}kg") + (f"@{share:.0%}" if abs(share - 1) > .004 else ""), f"{rnd(total, 3):g}kg" if total else "",
             f"{rnd(100 * feet, 1):g}cm+out" if feet else f"{rnd(100 * leg, 1):g}cm" if leg else "",
             urllib.parse.quote(" ".join(re.sub(r"\s*,\s*", ", ", power).split()), safe="!~*'()").replace("%20", "+") if power else ""]
    while not parts[-1]:
        parts.pop()
    return "https://abdumutalipabay0.github.io/itwalks/#ask=" + ",".join(parts)


def feet_chart(source, here, threads=None):
    """The chart for legs that stand out to the side: the same legs, feet closer in and further out. here: dict(feet, holds, race, bare) of this robot. `feetChart` on the page."""
    rows, kg = [here], lambda x: None if x is None else round(x, 3)
    for side in ((1.3, 1.6), (.8, .65, .5)):
        last = here
        for x in side:                                       # outwards from this robot: the neighbor tells where to look
            feet = here["feet"] * x
            sc = Scales(Robot(planted(feet_at(source, feet))), threads)
            a, b = sc.limit(1.0, [v * last["feet"] / feet * y for v in (last["holds"], last["race"]) if v for y in (.85, 1.0, 1.18)])
            sc.close()
            # never promise that a robot holds more with its feet further out
            pick = (lambda new, old: None if None in (new, old) else min(new, old)) if x > 1 else (lambda new, old: max(new or 0, old or 0) or None)
            last = dict(feet=round(feet, 4), holds=kg(pick(a, last["holds"])), race=kg(pick(b, last["race"])), bare=kg(sc.bare))
            rows.append(last)
    return sorted(rows, key=lambda c: c["feet"])


def supply_says(s):
    """What the supply does to this robot. Volts and strength come as a range: cells of the same name differ that much."""
    span = lambda x, wide, coarse, fine: " to ".join(dict.fromkeys(f"{round(v / k) * k:.3g}" for k in [coarse if x[1] - x[0] > wide else fine] for v in x))
    left = lambda u: f"{span(u['volts'], 1, .5, .1)} V reach the servos, {span([100 * v for v in u['strength']], 10, 5, 1)}% of the strength we count"
    first, worse, standing = f"Supply: {s['read']}.", s["level"] != s["alone"], s["level"] == "sinks"
    if s["alone"] == "sinks":
        return [first + " It makes no difference: the servos are too weak on any supply."]
    if s["gives_up"]:
        first += f" {s['gives_up']}"
    elif worse:
        first += f" On this {LEVELS[s['level']]}: {'just standing' if standing else 'when it walks'}, {left(s['stand' if standing else 'walk'])}."
    elif s["perhaps"]:                       # enough at the lower end of the amps, not at the upper one
        stops = next((u for u in s["most"].values() if u["shuts_down"]), None)
        first += f" Perhaps enough: walking takes {amps_text(s['asks'])}, and " + (f"it gives about {stops['amps']:.1f} A." if stops else f"at the upper end {left(s['most']['walk'])}.")
    elif not s["dangers"]:
        first += f" When it walks, {left(s['walk'])}."
    if s["bad_example"] == s["good_example"]:
        return [first]
    bad, good = (("a regulator that falls short of its label", "one that really gives its amps") if "regulator" in (s["walk"]["limit"], s["peak"]["limit"]) else
                 ("a poor one", "a good one") if s["kind"] in POWER["supplies"] else ("weak or nearly empty cells", "good and full ones"))
    return [first, f"Supplies with the same name differ, and here that decides. With {bad} {LEVELS[s['bad_example']]}. With {good} {LEVELS[s['good_example']]}."]


def limits_tell(out, count, volts, bare, legs):
    """The answer of the command in plain sentences. Two limits, never one: what holds standing still is far more than what can walk. No sentence may promise a walk."""
    kg = lambda x: f"{round(100 * x) * 10} g" if x < .995 else f"{x:.1f} kg"
    s, m, number = out.get("supply") or {}, out["max_kg"], re.fullmatch(r"([\d.]+ kg cm) servo", out["servo"])
    alone, size = s.get("alone", out["level"]), f"with its feet {cm(out['feet'])} out" if "feet" in out else f"with {cm(out['leg'])} legs"
    who = (f"{count} servos of {number[1]}" if number else f"{count} {out['servo']}" if out["servo"] in SERVOS else f"{count} of these servos") + (f" at {volts:g} V" if volts and not s else "")
    says = [*s.get("dangers", []), *(supply_says(s) if s.get("verdict") else [])]
    if s and not s["verdict"]:
        says.append(f"Supply: {s['read']}. The volts or amps of this servo are not known, so nobody can say what this supply does to it. That is not an all-clear.")
    if m["holds"] is None and out["load"] < .5:                          # its servos hardly work, and still it does not stand
        return says + [f"{size[0].upper() + size[1:]} this robot does not get off the floor, however light it is: its body sags onto the floor or close to it. Stronger servos hardly help. "
                       + ("Put the feet closer to the body." if "feet" in out else "It needs longer legs or a flatter body.")]
    if m["holds"] is None:
        return says + [f"{who} are too weak for this robot. {size[0].upper() + size[1:]} they cannot even hold up the bare servos and legs, {kg(bare)}. "
                       + ("Feet closer to the body" if "feet" in out else "Shorter legs") + " or stronger servos."]
    if out["posts"]:
        return says + ["Its legs stand like posts, so its servos carry almost nothing while it stands. That says little about how heavy it may be, and nothing about walking. Only `walk` shows that."]
    says.append(("With a supply that keeps its volts " if s.get("level", alone) != alone else "In simulation ") + f"{who} hold this robot up to about {kg(m['holds'])} in all {size}, standing still. "
                f"At {out['mass']:.2f} kg {LEVELS[alone]}." + (" Even at its lightest there is little left for walking." if not m["race"] else "" if alone == "race" else f" For walking keep it well under {kg(m['race'])}: that is the edge, no target."))
    if legs < 3:
        says.append("On two legs balance decides, and standing says nothing about that. Only `walk` shows it.")
    if out["gets_up"] is False and s.get("level", alone) not in ("sinks", "drops"):      # None: on two or three feet it is balance that decides
        says.append("It holds this pose, but it cannot get up by itself: lift it onto its feet, also after every fall.")
    if alone == "doubtful" and out["load"] > EXAM["hot"]:
        says.append(f"Just standing takes {out['load']:.0%} of {'what is left of ' if s else ''}their strength ({out['joint']}). Above half they overheat within minutes.")
    five = out.get("at_5_volts")
    if five and five["level"] != out["level"]:
        says.append(f"On 5 V {LEVELS[five['level']]}" + (f": then they hold about {kg(five['holds'])}." if five["level"] == "sinks" else "."))
    if "feet" in out:
        says.append(f"Its feet stand {cm(out['feet'])} out, along the floor from the servo that lifts the leg. That is what counts, not the length of the leg: twice as far out needs twice the strength.")
    else:
        says.append(f"This counts on its stance: seen from above, the foot is {cm(out['lever'])} away from the hardest-working servo ({out['joint']}). Further out it needs more strength in the same proportion.")
    return says


def by_hand(r, out, s):
    """The sum that everybody can check on paper: what one foot carries in a step, how far from the servo that lifts it, and what that servo has. Weights in kg, `arm` in m, the rest in kg cm.
    None where it says nothing: on two or three feet balance decides, and legs like posts have no lever."""
    n, arm = len(r.feet), out.get("feet") or out["lever"]
    if n < 4 or out["posts"] or arm < .005:
        return None
    foot = out["mass"] * (.5 if n < 8 else .25)              # half of the feet down. Of four: two, a half each. Of six: three, and the one that is alone on its side carries a half. Of eight: four, a quarter each
    needs, has = foot * arm * 100, moves(s) / KG_CM
    return dict(share=.5 if n < 8 else .25, aim=2 if out.get("feet") else 3, foot=round(foot, 2), arm=round(arm, 3), needs=round(needs, 1), servo=round(has, 1), times=round(has / needs, 1))


def by_hand_says(h, side):
    return (f"By hand: in a step one foot carries up to {'half' if h['share'] == .5 else 'a quarter'} of the weight, {h['foot']:.2f} kg, and stands {cm(h['arm'])} from the servo that {'lifts it' if side else 'works hardest'}"
            f"{'' if side else ', further in a long step'}. That takes {h['needs']:g} kg cm. The servo has {h['servo']:g}, {h['times']:g} times as much. "
            + ("That is a fair margin." if h["times"] >= h["aim"] else ("That is too little. " if h["times"] < 1 else "") + f"Aim for {'2 to 3' if side else 'at least 3'} times: copies are often weaker than the listing, and a servo near its limit overheats."))


def what_weighs(r):
    """Where the kilograms are, and what is left for body, battery, electronics and load."""
    x = weights(r)
    return x and dict(servos=round(x["servos"], 2), legs=round(x["limbs"], 2), left=round(max(0, x["trunk"]), 2))


def to_change(out, level, hand, s):
    """One change at a time that would get this robot to "worth a try", or at least on its feet: sizes and weights that the chart has already simulated, and the strength of a servo with a margin of
    two (three for legs under the body, whose lever grows in a step), with names from our table. Nobody has simulated those servos here: run them. level: on a supply that keeps its volts."""
    if level == "race" or out["posts"]:
        return []
    key, rows, mass, m = "feet" if "feet" in out else "leg", [], out["mass"], out["max_kg"]
    for limit, then in (("race", "race"), ("holds", "doubtful"))[:1 if level == "doubtful" else 2]:
        fits = [c[key] for c in out["chart"] if c[key] < .999 * out[key] and (c[limit] or 0) >= mass]
        if fits and not (rows and rows[0]["to"] == max(fits)):
            rows.append(dict(change=key, to=max(fits), then=then))
    for limit, then in (("race", "race"), ("holds", "doubtful")):
        if m[limit] and m[limit] < mass:
            rows.append(dict(change="weight", to=math.floor(100 * m[limit]) / 100, then=then))
            break
    if hand:
        want, bus = hand["aim"] * hand["needs"], bool(s.get("bus"))
        fits = lambda x: moves(x) / KG_CM >= want * (1 + out["servos"] * (x["mass"] - s["mass"]) / mass)         # a heavier servo has itself to carry too
        for kind in dict.fromkeys((s.get("class"), "mini", "standard")):         # first what fits into the same place
            names = [n for n, x in sorted(SERVOS.items(), key=lambda q: -q[1]["seen"]) if x.get("class") == kind and bool(x.get("bus")) == bus and fits(x)]
            if names:
                break
        rows.append(dict(change="servo", to=round(want, 1), names=sorted(names[:3], key=lambda n: moves(SERVOS[n]))))
    return rows


def change_says(rows):
    words, then = [], dict(race="walking is worth a try", doubtful="it stands")
    for x in rows:
        words.append({"feet": lambda: f"feet {cm(x['to'])} out or closer ({then[x['then']]})", "leg": lambda: f"legs of {cm(x['to'])} or shorter ({then[x['then']]})",
                      "weight": lambda: f"{x['to']:.2f} kg or less ({then[x['then']]}, at the edge)",
                      "servo": lambda: f"servos that really give {x['to']:g} kg cm" + (f", such as {', '.join(x['names'])}: only the sum by hand says so, run them here too" if x["names"] else ": we know none of that kind")}[x["change"]]())
    return "One of these would change it: " + "; ".join(words) + "."


def test_one(r, out, s):
    """How to test one servo before somebody buys them all: weight, arm, time and what counts as passed. None if they have tested theirs. The long form is in parts.md, see `servo_test_steps`."""
    if s.get("tested"):
        return None
    has = moves(s) / KG_CM
    arm = next((c for c in (4, 5, 6, 8, 10, 12, 15, 20, 25) if 1000 * has / c <= 1600), 25)
    grams = lambda kg_cm: f"{int(float(f'{1000 * kg_cm / arm:.2g}'))} g"
    hold = out["load"] * s["torque"] / KG_CM
    name = s["name"] if s["name"] in SERVOS else ""
    return (f"Clamp it to a table edge, shaft level, with a stick on its horn, on the volts of the robot. Hang {grams(has)} at {arm} cm: it should lift that from just below level to above it. Start with half, and do not let it "
            f"push against a weight it cannot move for more than two seconds." + (f" Then {grams(hold)} at the same place for 10 minutes, stick level: that is what it holds while the robot stands. Warm is fine, too hot to touch is not." if .05 < out["load"] < 1 else "")
            + f" Lifts less? Count with what it did lift: --servo \"{(name + ' ' + grams(.7 * has)).strip()} at {arm} cm\".")


def limits_ask(a, chart=True):
    """Everything that `limits --json` prints, from the arguments of the command. The keys: references/limits.md. chart=False: without other sizes and what hangs on them, in half the time."""
    if Path(a.robot).suffix.lower() in (".xml", ".urdf", ".mjcf"):
        raise Problem("limits reads a robot.json or a built-in name. In a MuJoCo or URDF file it is not clear what is leg, servo or trunk. For the file itself: `exam FILE controller.py --servo NAME` with its own "
                      "controller, `walk FILE --servo NAME` without one. For weight, amps and battery: the nearest built-in body with --weight and --leg or --feet")
    base, own = load_robot(a.robot), Path(a.robot).is_file()
    power, supply = supply_asked(a.power)
    if a.count is not None and (not supply or not 1 <= a.count <= base.nu):
        raise Problem(f"--count says how many of the {base.nu} servos the supply of --power feeds: 1 to {base.nu}, and only together with --power")
    body = body_asked(a, base, own)
    source, built, light, every = body.source, body.built, body.light, body.every
    feet, r = spread(source), Robot(planted(source))
    legs, bare = [leg_length(source)] if feet or not chart else None, r.mass - weights(r)["trunk"]       # legs out to the side get a chart of their own
    out = limits_fed(r, supply, legs, a.threads, count=a.count) if supply else dict(limits(r, None, legs, a.threads), power=quick_power(r, threads=a.threads))
    s = next(v for v in r.servos.values() if v["name"] == out["servo"])
    out.update(leg=round(out["leg"] / every, 4), lever=round(lever(r, out["joint"]), 3), chart=[dict(c, leg=round(c["leg"] / every, 4)) for c in out["chart"]])
    if feet:
        here = dict(feet=round(feet, 4), **out["max_kg"], bare=round(bare, 3))
        out.update(feet=round(feet, 4), chart=feet_chart(source, here, a.threads) if chart else [here])
    if not supply and not s.get("bus") and (s.get("volts") or 0) > 5.4:  # 5 V supplies are as common as 6 V ones
        five = under_load(find_supply("5 V 90 A supply"), s, 1, .01)["strength"]
        out["at_5_volts"] = dict(strength=five, level=fed_level(out, five, five), holds=round(holds_at(out["copies"], five), 3))
    ours = [] if own or built else [k for k, x in (("weight", a.weight), ("feet", a.feet) if feet else ("leg length", a.leg)) if not x]
    hand, weighs, fed = by_hand(r, out, s), what_weighs(r), out.get("supply") or {}
    change = to_change(dict(out, servos=r.nu), fed.get("alone", out["level"]), hand, s) if chart else []
    tell = limits_tell(out, r.nu, s.get("volts"), bare, len(r.feet))
    if hand:                                                 # what everybody can check comes before what only the simulation says, and after the dangers and the supply
        tell.insert(len(fed.get("dangers") or []) + (len(supply_says(fed)) if fed.get("verdict") else 0), by_hand_says(hand, bool(feet)))
    more = []
    if weighs and not light and (a.weight or own) and weighs["servos"] + weighs["legs"] > .5 * out["mass"]:
        more.append(f"Of the {out['mass']:.2f} kg the {r.nu} servos weigh {weighs['servos']:.2f} kg and the legs about {weighs['legs']:.2f}: {weighs['left']:.2f} kg are left for body, battery and electronics. Is that enough?")
    if a.carry:
        more.append(f"The {a.carry:g} kg that it carries are part of the {out['mass']:.2f} kg and sit in the middle of the body. A long or tall load tips it sooner: only `walk` with the load drawn into the body shows that.")
    if change:
        more.append(change_says(change))
    if supply:
        more += [f"Counted for {a.count} of the {r.nu} servos on this supply. The rest needs its own, with ground joined."] * bool(a.count and a.count != r.nu) + [NOT_COUNTED]
    out["says"] = ([too_light(body.total, light)] if light else []) + tell + more + [f"{OURS[k][0]} is ours, not yours. If you know it, give {OURS[k][1]}." for k in ours]
    out = dict(robot=r.name, servos=r.nu, says=out.pop("says"), **out, ours=ours, by_hand=hand and {k: v for k, v in hand.items() if k not in ("share", "aim")}, weighs=weighs, change=change, servo_numbers=servo_numbers(s), test_one=test_one(r, out, s))
    if fed.get("verdict"):
        fed.update(count=a.count or r.nu, minutes=minutes_of(fed["walk"]["minutes"], fed["most"]["walk"]["minutes"]))
    if out["power"]:
        part = for_count(out["power"], (a.count or r.nu) / r.nu)
        out["buy"] = to_buy(s, part, fed)
        out["supplies"] = supplies_for(s, a.count or r.nu, part) if chart else []
        out["real"] = [{k: x[k] for k in ("n", "servo", "runs", "who", "url")} for x in real_robots(s, r.nu)]
    if built:
        out["published"] = {k: built[k] for k in ("project", "note", "differs", "builders")}
    if not own:
        out["link"] = ask_link(r.name, s, body.total, a.leg and a.leg * every, power, a.feet, a.count != r.nu and a.count)
        if a.leg and every > 1.005:
            out["link_leg"] = f"The link counts every piece of the leg, also the short one at the hip: {cm(a.leg * every)} there are your {cm(a.leg)}."
    return out


def servos_asked(text):
    """--servo with several: "SG90, MG90S or 20kg". A comma inside "MG996R 1,5 kg at 10 cm" separates nothing."""
    return [x for x in re.split(r"(?i)\s*(?:,(?!\d+ ?(?:g|kg|oz|lb)\s*(?:at|@|x)\b)|;|\bor\b|\bvs\.?(?= ))\s*", text or "") if x]


def compare_ask(a, names):
    """The same question for several servos, one line for each."""
    if len(names) > 8:
        raise Problem(f"at most eight servos at a time, got {len(names)}")
    rows, ours, seen = [], [], set()
    for name in names:
        out = limits_ask(argparse.Namespace(**{**vars(a), "servo": name}), chart=False)
        if out["servo"] in seen and not out["servo_numbers"]["basis"] == "yours":
            continue
        seen.add(out["servo"])
        n, fed, size = out["servo_numbers"], out.get("supply") or {}, "feet" if "feet" in out else "leg"
        ours = out["ours"]
        rows.append({"servo": out["servo"], "kg_cm": n["kg_cm"], "volts": n["volts"], "basis": n["basis"], "mass": out["mass"], size: out[size], "level": fed.get("level", out["level"]), "load": out["load"], "gets_up": out["gets_up"],
                     "max_kg": None if out["posts"] else out["max_kg"], "times": out["by_hand"] and out["by_hand"]["times"], "walk_amps": out["power"] and out["power"]["walk"], "stall_amps": out["power"] and out["power"]["stall"],
                     **({"supply": fed["verdict"]} if fed else {})})
    says = [f"times: how much stronger the servo is than the sum by hand asks for. Aim for {'2 to 3' if 'feet' in rows[0] else 'at least 3'}. The limits in kg are edges, no targets.",
            "basis says how sure the strength is: measured, similar, listed (only the seller says so) or yours."]
    if ours and len({(x["mass"], x.get("feet", x.get("leg"))) for x in rows}) > 1:
        says.append(f"Not the same robot in every line: without --weight and {'--feet' if 'feet' in rows[0] else '--leg'} it comes in a size of ours that fits the servo, small on 9 g servos and larger on standard ones, and heavier servos make it heavier.")
    if any((x["times"] or 0) >= 2 for x in rows):
        says.append("For servos much stronger than the robot needs, the amps for walking are on the high side: they count as a fixed share of the stall current, whatever the load. A supply that gets 'no' for such a servo may do.")
    return dict(robot=out["robot"], servos=out["servos"], compare=rows, ours=ours, says=says)


def cmd_limits(a):
    names = servos_asked(a.servo)
    if len(names) > 1:
        out = compare_ask(a, names)
        if a.json:
            print_json(out)
            return 0
        kg = lambda x: "-" if x is None else f"{x:.2f} kg"
        print(f"{out['robot']} on {out['servos']} servos of each kind\n\n{'servo':<16}{'strength':>12}{'basis':>10}{'weight':>9}{'size':>9}{'holds':>10}{'edge':>10}{'times':>7}{'walking':>16}   says")
        for x in out["compare"]:
            m = x["max_kg"] or dict(holds=None, race=None)
            print(f"{x['servo']:<16}{x['kg_cm']:>6g} kg cm{x['basis']:>10}{kg(x['mass']):>9}{cm(x.get('feet', x.get('leg'))):>9}{kg(m['holds']):>10}{kg(m['race']):>10}{x['times'] or '-':>7}{amps_text(x['walk_amps']) if x['walk_amps'] else '-':>16}   {LEVELS[x['level']]}"
                  + (f"; supply: {x['supply']}" if x.get("supply") else ""))
        print("", *(f" - {t}" for t in out["says"]), sep="\n")
        return 0
    out = limits_ask(a)
    if a.json:
        print_json(out)
        return 0
    n, x, kg = out["servo_numbers"], "feet" if "feet" in out else "leg", lambda x: "   -   " if x is None else f"{x:4.2f} kg" if x < 100 else f"{x:4.0f} kg"
    if "published" in out:
        print(out["published"]["note"], *(f"\n - A builder with {b['servo']}: {b['says']} {b['url']}" for b in out["published"]["builders"]), sep="", end="\n\n")
    print(f"{out['robot']}: {out['servos']}x {out['servo']}, {out['mass']:.2f} kg in all, " + (f"feet {cm(out['feet'])} out" if x == "feet" else f"legs {cm(out['leg'])}"))
    print(f"Servo strength: {n['kg_cm']:g} kg cm ({n['moves']:g} N*m){'' if not n['volts'] else ' at %g V' % n['volts']}, {n['says']}\n")
    print(*(f" - {t}" for t in out["says"]), sep="\n")
    if not out["posts"]:                                     # else these limits would only say how strong the drawing is
        print(f"\n{'feet out' if x == 'feet' else 'legs':>10}{'holds':>12}{'worth a try':>15}")
        for c in out["chart"]:
            print(f"{c[x] * 100:7.0f} cm{kg(c['holds']):>12}{kg(c['race']):>15}{'   this robot' if c[x] == out[x] else ''}")
        print(f"\nIf the servos are cheap or fake ones, with less strength:\n{'strength':>10}{'holds':>12}{'worth a try':>15}")
        for c in out["copies"]:
            print(f"{c['strength']:10.0%}{kg(c['holds']):>12}{kg(c['race']):>15}")
    p, s = out["power"], out.get("supply")
    if p:
        print(f"\nCurrent: {amps_text(p['stand_range'])} standing, {amps_text(p['walk'])} walking, {amps_text(p['peak'])} at the hardest moment, {p['stall']:g} A with all servos stalled at {p['volts']:g} V.")
        print(f"Regulator: {out['buy']['volts']:g} V, at least {out['buy']['amps']:g} A, for {p['cells']} or more lithium cells in a row. {out['buy']['note']}")
        print(*(f"Real robot: {x['n']} {x['servo']} on {x['runs']} ({x['who']}, {x['url']})" for x in out["real"]), sep="\n")
        if s and s["verdict"] in ("ok", "tight") and s["minutes"]:
            print(f"On this battery it walks about {s['minutes'][0]} to {s['minutes'][1]} minutes.")
        print(*(f" - {t}" for t in p["notes"]), sep="\n")
    if s and s["verdict"]:
        print(f"\nSupply: {s['read']}: {dict(ok='should do', tight='tight', no='too weak', danger='DO NOT CONNECT THIS')[s['verdict']]}")
        for k, what in (("stand", "standing"), ("walk", "walking"), ("peak", "at the hardest moment"), ("start_up", "all servos start at once")):
            u, v = s[k], s["most"].get(k, s[k])                          # what it takes at least, and at most
            if k == "peak" and s["walk"]["shuts_down"]:
                continue                                                 # a converter may hold a tenth of a second longer: no comfort if it gives up while it walks
            left = "it gives up, the servos reset" if u["shuts_down"] else "it may give up" if v["shuts_down"] else "{:.1f} to {:.1f} V at the servos, {:.0%} to {:.0%} of their strength".format(v["volts"][0], u["volts"][1], v["strength"][0], u["strength"][1])
            print(f"{what:>26}{amps_text(for_count(p, s['count'] / out['servos']).get(dict(stand='stand_range').get(k, k)) or [u['amps']] * 2):>14}   {left}")
        for title, lines in (("What helps, best first:", s["fix"]), ("What we assumed:", s["unsure"]), ("Also named, ask for each by itself:", s["others"])):
            if lines:
                print(title, *(f"\n - {t}" for t in lines), sep="")
    if out.get("supplies"):
        print("\nSupplies that pass the same check for these servos (tight: with a good and full one):", *(f" - {x['supply']}: {x['verdict']}, walks {x['walks']}" for x in out["supplies"]), sep="\n")
        print("Every battery needs a fuse close to its plus side and a charger for its kind.")
    if out["test_one"]:
        print(f"\nTest one servo before you buy them all: {out['test_one']}")
    if "link" in out:
        print(f"\nThe same question on the page, with the robot in 3D: {out['link']}" + (f"\n{out['link_leg']}" if "link_leg" in out else ""))
    print("\nOnly standing was simulated, and no robot has been built from this yet. Whether it walks: `walk`.")
    return 0
