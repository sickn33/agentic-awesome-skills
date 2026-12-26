"""The command `servo`: what the table knows about one servo, its numbers for a simulation (--model), and the program to test one (--test-sketch).
The table itself is in servo_table.py. Whether a servo carries a robot is asked with `limits`."""
from __future__ import annotations

import json
import math
import re
import shlex
import sys
import urllib.parse
from pathlib import Path

from .basics import Problem, harmless
from .board_code import DRIVERS
from .files import HERE, alone
from .rules import CTRL_DT, EXAM
from .servo_table import SERVOS
from .servos import KG_CM, another, bench, find_servo, moves, own_numbers, proof, servo, servo_from_text, stall_amps
from .sketch import JUMP, first_pins, test_sketch

# Rotor inertia that others found by fitting recorded motion, kg m2 at the horn: github.com/Rhoban/bam, read 25 Dec 2026. Only to say how far our rule is off
FITTED = {"STS3215": .0261, "STS3215-12V": .028, "XL-320": .0011, "MX-64": .012}


def servo_numbers(s):
    """Where the strength of this servo comes from, for whoever passes the answer on."""
    out = dict(name=s["name"], torque=s["torque"], moves=moves(s), kg_cm=round(moves(s) / KG_CM, 1), volts=s.get("volts"), basis=s.get("basis", "yours"), says=proof(s))
    if s.get("tested"):
        out["says"] = s["tested"]
    f = HERE.parent / "references" / "servos.json"           # not there if somebody took only the scripts
    row = next((x for x in json.loads(f.read_text(encoding="utf-8"))["servos"] if x["name"] == s["name"]), None) if f.is_file() else None
    if row:
        out.update({"tests": [dict(kg_cm=round(x["torque"] / KG_CM, 1), who=x["who"]) for x in row["tests"]]} if row.get("tests") and not s.get("tested") else dict(copies=row["copies"]), notes=row["notes"], sources=[dict(what=x["what"], url=x["url"]) for x in row["sources"]])
    return out


def servo_model(s):
    """One servo as a simulation should have it: {what: dict(value, unit, says)} in SI units, each with where it comes from, and the lines for a MuJoCo file.
    These are the numbers of `Robot._finish` and `EXAM`; a test compares them."""
    E, info, top = EXAM, servo_numbers(s), moves(s)
    f = HERE.parent / "references" / "servos.json"
    row = next((x for x in json.loads(f.read_text(encoding="utf-8"))["servos"] if x["name"] == s["name"]), {}) if f.is_file() else {}
    lone = not f.is_file() and s["name"] in SERVOS                   # our number, but who said it stands in the file that is not here

    def said(key):
        """Who says it, by kind: "measured (habr.com, arxterra.com), listed (towerpro.com.tw)"."""
        if lone and key not in ("lift", "torque"):                   # for the strength `basis` knows it
            return "from our table"
        by = {}
        for x in row.get("sources", []):
            if key in x["what"]:
                site = urllib.parse.urlparse(x["url"] or "").netloc.removeprefix("www.")
                by.setdefault(x["basis"], []).extend([site] if site and site not in by.get(x["basis"], []) else [])
        return ", ".join(word + (f" ({', '.join(by[k])})" if by[k] else "") for k, word in (("measured", "measured"), ("similar", "from a similar one"), ("listed", "listed"), ("estimate", "an estimate")) if k in by)

    m = {}
    put = lambda key, value, unit, says: m.update({key: dict(value=float(f"{value:.3g}"), unit=unit, says=says)})
    lo, hi = E["strength"]
    listed, mine = row.get("claimed"), s.get("tested")
    from_ = mine.rstrip(".") if mine else said("lift" if top < s["torque"] * .999 else "torque") or info["says"]
    T = not mine and s.get("tests")
    if not mine:
        from_ += ", " + proof(s).partition(": ")[2] if T else f", {s['copies']} cop{'y' if s['copies'] == 1 else 'ies'}" if s.get("copies") else "" if "nobody" in from_ or s.get("basis") == "yours" else ", nobody's test found"
        from_ += f"; stalled {s['torque']:.3g}, but it lifts less" if top < s["torque"] * .999 else f"; the shop says {listed:.3g}" if listed and abs(listed - top) > .02 * top else ""
    put("torque", top, "N m", from_ + f". Copies, heat and battery: try {lo:.0%} to {hi:.0%} of it, cheap copies {E['copies'][0]:.0%} to {E['copies'][1]:.0%}")
    put("speed", s["speed"], "rad/s", (said("speed") or "an estimate, borrowed from a servo of that strength" if s.get("basis") != "yours" or s.get("tested") else "yours or borrowed") + ". Without load; the torque falls evenly to zero there")
    fit = FITTED.get(s["name"])
    put("inertia", .04 * top / s["speed"], "kg m2", "our rule (0.04 s x torque / speed), nobody measured it. " + (f"github.com/Rhoban/bam fitted {fit:.3g} to recorded motion of this servo" if fit else
        "For four bus servos fitted by github.com/Rhoban/bam the fit gave 0.5 to 1.9 times our rule") + ". Try half and double")
    put("friction", .02 * top, "N m", "our rule, 2% of the torque")
    put("stiffness", top / math.radians(8), "N m/rad", f"our rule: full torque when it is 8 degrees off. No data sheet says it; try {E['stiff'][0]} to {E['stiff'][1]} degrees")
    put("play", 2, "degrees", "our rule for every hobby servo. One course text gives 2 to 4 for SG90 and MG90S, without a method (applied-ee.github.io)")
    put("delay", (E["delay"] - 1) * CTRL_DT, "s", "at most; try 0, 0.02 and 0.04. Worked out, not measured: a pulse every 20 ms waits up to 20, the servo itself needs 10 to 20 more")
    put("lasting", (s.get("rated") or E["warm"]) * s["torque"], "N m", ("the maker's limit for long work" if s.get("rated") else f"{E['warm']:.0%} of the torque: our calculation, makers allow 20 to 33%") + ". Root mean square over a walk")
    amps, sure = stall_amps(s)
    if amps:
        put("amps", amps, "A", (said("stall_amps") or "yours" if s.get("amps") else "an estimate") + ". Stalled; less load, fewer amps in proportion")
    put("weight", s["mass"], "kg", said("mass") or "yours or borrowed")
    v = {k: x["value"] for k, x in m.items()}
    lines = dict(joint=f'<joint damping="{top / s["speed"]:.3g}" armature="{v["inertia"]:g}" frictionloss="{v["friction"]:g}"/>', actuator=f'<position kp="{v["stiffness"]:g}" forcerange="-{v["torque"]:g} {v["torque"]:g}"/>')
    return dict(name=s["name"], volts=s.get("volts"), model=m, mujoco=lines)


def tell_model(text, as_json):
    """`servo NAME --model`: what somebody needs who writes a simulation of their own."""
    out = servo_model(servo(servo_from_text(text)))
    if as_json:
        print(json.dumps(out, indent=1))
        return 0
    print(f"{out['name']} for a simulation" + (f", at {out['volts']:g} V" if out["volts"] else ""))
    for k, x in out["model"].items():
        print(f"  {k:<10}{x['value']:g} {x['unit']}".ljust(30) + x["says"])
    print("\nIn a MuJoCo file, angles in radians, for each joint:\n  " + "\n  ".join(out["mujoco"].values()))
    print("Play: a second hinge at the same place with a range of 2 degrees. `exam` tests with all of this, also with weak copies.")
    return 0


def tell_test(a):
    """`servo NAME --test-sketch`: the program for one servo from the drawer, how to weigh with it, and how to tell itwalks what came out."""
    s = servo(servo_from_text(a.text))
    text, (most, arm) = test_sketch(s, a.board or "pins"), bench(moves(s))
    name = re.sub(r"[^A-Za-z0-9_-]", "_", harmless(s["name"])) + "-test"
    ino, known, plain_ = Path(a.out or ".", name, name + ".ino"), SERVOS.get(s["name"], {}), s.get("bus", "pwm") == "pwm"
    if ino.is_file() and not ino.read_text(encoding="utf-8", errors="replace").startswith("// One "):
        raise Problem(f"{ino} is there already, and it is not from here. Name another folder with -o")
    ino.parent.mkdir(parents=True, exist_ok=True)
    ino.write_text(text, encoding="utf-8")
    own = f"{bench(.7 * moves(s), arm)[0]} g at {arm} cm"
    if a.json:
        print(json.dumps(dict(servo=s["name"], program=str(ino), arm_cm=arm, counted_g=most, begin_with_g=bench(moves(s) / 2, arm)[0], volts=s.get("volts"), then=f'--servo-test "GRAMS g at {arm} cm"'), indent=1))
        return 0
    where = "The id has to be 1" if not plain_ else "Signal wire to channel 0 of the servo board" if a.board == "pca9685" else f"Signal wire to {first_pins()}"
    T = [5 * round(t / 9.81 / arm * 2e4) for t, _ in known.get("tests", [])]
    tests = f"; tests{' of a similar one' * (known['basis'] == 'similar')} gave {T[0]}{f' to {T[-1]}' * (len(T) > 1)} g" if T else f" ({proof(s)})"
    print(f"""{s['name']}: the program for its test is {ino}
You need a stiff, light stick, a clamp, a bottle on a string, water, a kitchen scale, and the supply that the robot will get{f' ({s["volts"]:g} V at the plug)' if s.get('volts') else ''}.
  1. Clamp the servo to the edge of a table, shaft level. {where}. Upload the program, open the Serial Monitor (9600 baud) and send c. {JUMP['pwm' if plain_ else 'bus']}.
  2. Mark the stick {arm} cm from the middle of the shaft. Screw it on so that it points away from the table and hangs a little, about 20 degrees.
  3. Hang the bottle at the mark, with {bench(moves(s) / 2, arm)[0]} g to begin with. Send t: it lifts slowly past level, waits a moment and comes back. It goes down? Bottle off, send f, and put the stick on anew.
  4. Add water until the stick no longer comes past level. Few tries with such a weight, and a rest between: a servo that is blocked burns.
  5. Weigh the bottle. The heaviest that still came up counts. We count {most} g for this servo{tests}.
  6. Tell itwalks, and it counts with your servo instead of our table. With {own}, say:
       itwalks.py limits dog8 --servo "{s['name'] + ' ' if known else ''}{own}" --weight 0.6      will it carry a robot of this weight?
       itwalks.py walk robot.json --servo-test "{own}"      for a .xml or .urdf also with --servo {shlex.quote(s['name'] if known else a.text)}
Test two or three: copies of one name differ, some lift half. Send r to repeat it, and h to hold a smaller weight level for ten minutes: too hot to touch is too much.
No real board has run this program yet, only a simulated one.""")
    return 0


def cmd_servo(a):
    """What the table knows about a servo: name, strength and where it comes from. So that nobody has to read all 68, with their sources."""
    hits, near, own = find_servo(a.text), another(a.text), own_numbers(a.text)
    if not own and not (HERE.parent / "references" / "servos.json").is_file():    # its notes say, for one, that 20 copies of the MG90S gave less than half of our number
        print(alone("Only the numbers, without the sources and what we know about weak copies"), file=sys.stderr)
    if near and not own and not a.json and not a.model:              # `tell_model` refuses, and says the same
        print(f"{near[0]} is not in the table. This is the {near[1]}, which may be a different servo. If you know the numbers of yours, give them: --servo \"{near[0]} 20 kg cm, 11.1 rad/s, 68 g, 12 V\"")
    if a.model:
        return tell_model(a.text, a.json)
    if a.test_sketch:
        return tell_test(a)
    if own:
        hits = [dict(name=own["name"], why="number", says=f"{own['torque'] / KG_CM:.1f} kg cm, your number", servo=own)] + [h for h in hits if h["name"] in SERVOS]
    if not hits:
        raise Problem(f"no servo like {a.text!r} in the table of {len(SERVOS)}. Try a part of the name, a strength like \"20kg\", or what one lifted, like \"600 g at 10 cm\"")
    found = [dict(name=h["name"], why=h["why"], says=h["says"], servo=h["servo"], **{k: v for k, v in servo_numbers(servo(h["servo"])).items() if k not in ("name", "says")},
                  **{k: s[k] for k in ("speed", "mass", "amps", "volts_max", "class", "lift", "holds", "at") if s.get(k) is not None}, **(dict(asked=near[0], known=False) if near and not own else {})) for h in hits for s in [servo(h["servo"])]]
    if a.json:
        print(json.dumps(found, indent=1))
        return 0
    f = found[0]
    print(f"{f['name']}: {f['says']}" + (f", at {f['volts']:g} V" if f["volts"] else ""))
    facts = [f"{f['speed']:.3g} rad/s without load", f"{f['mass'] * 1000:.0f} g", f["class"] + " size" if f.get("class") else "", f"{f['amps']:g} A stalled" if f.get("amps") else "stall current is an estimate",
             f"at most {f['volts_max']:g} V" if f.get("volts_max") else "", f"holds {f['holds'] / KG_CM:.1f} kg cm once it stands, more than it lifts" if f.get("holds") else ""]
    print("  " + ", ".join(x for x in facts if x) + ".")
    if f.get("at"):
        print("  At other volts: " + ", ".join(f"{v:g} V {t / KG_CM:.1f} kg cm" for v, t in f["at"]) + ".")
    if f.get("notes"):
        print("  " + f["notes"])
    if own and own.get("guessed"):
        print(f"  Not given: {own['guessed']}.")
    print(*(f"  {', '.join(x['what'])}: {x['url']}" for x in f.get("sources") or [] if x["url"]), sep="\n")
    if len(found) > 1:
        print("Also: " + "; ".join(f"{x['name']} ({x['kg_cm']:g} kg cm)" for x in found[1:8]) + ("; and more" if len(found) > 8 else ""))
    if f["name"] in SERVOS and SERVOS[f["name"]].get("bus", "pwm") in DRIVERS:
        print(f"You have one? `servo {shlex.quote(f['name'])} --test-sketch` writes a small program that shows what yours lifts, with a stick and a bottle of water.")
    return 0
