"""The two papers of a walk: report.md, how it did, and parts.md, what to buy, how to wire it and how to test a servo.
The page is made in page.py, the program for the board in sketch.py."""
from __future__ import annotations

import math
import shlex
from pathlib import Path

import numpy as np

from .basics import harmless
from .battery import C_RATE, MUCH, amps_text, divider, named_supply, under_load
from .battery_table import POWER
from .board_code import DRIVERS
from .pose import stance
from .servo_table import SERVOS
from .servos import bench, bought, by_kind, moves, ratios, volts_limit
from .sketch import first_pose, ino_of
from .verdict import lift_says
from .wiring import PINS, boards_of, either, horns, joint_ways, middles, pins_of, sent, spare_analog

REPORT = '''# {name}: {verdict}

{lead}

| | |
|---|---|
| Speed | {speed:.2f} m/s ({distance_10s:.2f} m in 10 s; with all faults at once typically {typical:.2f} m) |
| Weight, joints | {mass:.2f} kg, {joints} servos ({servos}) |
| Learned in | {seconds_to_learn:.0f} s, {walks_tried} walks tried |
{exam}| Finer physics | {fine:.2f} m in 10 s{finefell} |
| Loose gears | {play} |
| Shove it survives | {push} |
| Sensor | {sensor} |
| Steers | {steers} |

{slower}

All faults at once means: friction 0.5-1.2, part masses ±20%, servos at {weak} of their strength, 0-40 ms delay, {loose:g} degrees of play in every gear, sensor noise,
a crooked start and a nudge of 0.2 m/s from a random side, all in the same world.
The heat of the servos is an estimate: {inertia}.

{problems}{notes}
{feeding}## Files

- `robot.html`: the walk in 3D, one file, opens in any browser
{video}{ino}- `parts.md`: {buy}
- `robot.xml` and `controller.py`: the same in MuJoCo and numpy
- `gait.json`, `result.json`: all the numbers

This is a simulation. Loose gears, delay, weak motors and slippery floors are tested, but parts do not bend and cables do not drag,
and a servo can be worse than its label in more ways than these. A robot that fails here will very likely fail on the bench; one that walks here has earned a prototype, not a guarantee.
'''


def power_table(res, robot=None):
    """The feeding and the weight of the robot, for report.md. robot: with it, how long the supply lasts that was named."""
    p, kg, out = res.get("power"), res.get("weights"), ""
    if p:
        est = " (estimate: no believable stall current is listed for this servo)" if p["estimated"] else ""
        fed = res.get("supply")
        gives = fed and fed["says"].removesuffix(f" ({fed['read']})")
        if fed:
            got, kinds = named_supply(fed["text"]), {s["name"]: s for s in robot.servos.values()} if robot else {}
            t = under_load(got["sup"], *kinds.values(), robot.nu, p["walking"])["range"]["minutes"] if len(kinds) == 1 else None
            out += f"""## Power

You named the supply: {fed['read']}. The exam counted with it.

| | |
|---|---|
| It gives the servos | {gives} |
| Current while walking | {amps_text(p['walking_range'])} on average, {amps_text(p['peak_range'])} at the hardest moment{est}, counted at {p['volts']:g} V |
| All servos blocked at once | {p['all_stalled']:g} A |
""" + ("" if got["straight"] else f"| The regulator has to give | at least {p['regulator']:g} A continuous |\n") + (f"| Walks for | about {t[0]:g} to {t[1]:g} minutes, with a poor and with a good one of this supply |\n" if t else "") + """
These are estimates: current is taken as proportional to torque, with stall current from the data sheet. Standing up, a blocked leg or a fall draw more than walking: measure before you trust it.

"""
        else:
            out += f"""## Power

| | |
|---|---|
| Servo voltage | {p['volts']:g} V |
| Current while walking | {amps_text(p['walking_range'])} on average, {amps_text(p['peak_range'])} at the hardest moment{est} |
| All servos blocked at once | {p['all_stalled']:g} A |
| Regulator | {p['volts']:g} V, at least {p['regulator']:g} A continuous |
| Battery | {p['cells']} lithium cells in series ({p['cells']}S), {p['watts']:.0f} W on average, up to {p['battery_peak']:.0f} A |

| Pack | Weight | Walks for | Must deliver |
|---|---|---|---|
""" + "".join(f"| {p['cells']}S {x['mah']} mAh | about {x['grams']} g | about {x['minutes']} min | {x['c']:g}C |\n" for x in p["packs"]) + f"""
{'' if p['packs'] else 'No common pack up to 8000 mAh can give that peak. '}These are estimates. Current is taken as proportional to torque, with stall current from the data sheet; the range comes from what
servos of this type draw just to turn, and the regulator is sized for its upper end; 85% regulator efficiency, 1.5 W for the controller, 130 Wh per kg of battery and 80% of its charge used. Packs that would have to give more than {C_RATE:g}C are left out.
Standing up, a blocked leg or a fall draw more than walking: measure before you trust it.

"""
    if kg:
        more = res.get("spare_kg")
        out += f"""## Weight

| | |
|---|---|
| Servos | {kg['servos']:.2f} kg |
| Legs, without servos | {kg['limbs']:.2f} kg |
| Trunk, without servos | {kg['trunk']:.2f} kg: this has to cover the frame, the battery and the electronics |
"""
        if more is not None:
            out += (f"| Can carry on top | {'more than ' if res['spare_kg_more'] else 'about '}{more:.2f} kg on the trunk, with this gait |\n" if more else
                    f"| Can carry on top | nothing to speak of: with {res['mass'] * .1:.2f} kg more this gait fails or a servo overheats |\n")
        out += "\n"
    return out


def servo_test_steps(robot, res, ino=""):
    """The ten-minute test of one servo, with the weights for this robot, for parts.md. ino: the program that moves it."""
    rows, example, first, least, others = [], "", "", {x["servo"]: x["grams"] for x in res.get("must_lift") or []}, []
    for name, joints, s, k, listed in by_kind(robot):
        most, arm = bench(listed)
        grams = lambda torque: f"{bench(torque, arm)[0]} g"
        load = max((res.get("load", {}).get(j, 0) * s["torque"] / k for j in joints), default=0)
        rows.append(f"| {name} | {arm} cm | {most} g | {least.get(name) or bench(moves(s) / k, arm)[0]} g | {grams(load) if load else 'see `report.md`'} |")
        first, example = first or name, example or f"{grams(.7 * listed)} at {arm} cm"
        known = SERVOS.get(name, {})
        if known.get("tests"):
            others += [f"What others found with {'one built like the' if known['basis'] == 'similar' else 'the'} {name}, at {arm} cm: " + ", ".join(f"{5 * round(t / 9.81 / arm * 2e4)} g ({who})" for t, who in known["tests"]) + "."]
    at = {s["volts"]: name for name, _, s, _, _ in by_kind(robot) if s.get("volts")}
    volts = ", and measure the volts at its plug while it lifts: the weights are for " + " and ".join(f"{v:g} V" + f" ({name})" * (len(at) > 1) for v, name in at.items()) + ". With more volts it lifts more, and a weak one can pass" if at else ""
    deg = round(abs(joint_ways(robot)[0][0]) * ratios(robot)[0])                             # of the servo itself: it is tested without its gear
    small = next((n for n, _, s, _, _ in by_kind(robot) if n in SERVOS and s.get("bus", "pwm") in DRIVERS), "")
    return ["## Test one servo first (ten minutes)", "",
            "Listings are often kinder than the servo, and copies can have half the torque. A stick, a clamp, a bottle of water and a kitchen scale tell you.", "",
            "| Servo | Arm | We count | Must lift for this robot | Must hold for ten minutes |", "|---|---|---|---|---|", *rows, "", *[y for x in others for y in (x, "")],
            *[f"`itwalks.py servo {shlex.quote(small)} --test-sketch` writes a small program for this test alone. It lifts slowly, holds, comes back and repeats. With the program of the robot it goes like this:", ""] * bool(small and ino),
            "1. Screw a light, stiff stick to the horn and mark the arm length on it, measured from the middle of the shaft.",
            "2. Clamp the servo to the edge of a table, shaft level. Use the supply that the robot will get" + volts + ". Plug only this servo into place 0 of the wiring table (the first joint)"
            + (f", upload `{ino}` with the Arduino IDE, open its Serial Monitor (9600 baud)" if ino else "") + " and send `c`. "
            "Now put the horn on so that the stick points away from the table, a little below level.",
            f"3. Hang the bottle at the mark and send `t`: the servo moves {deg} degrees up and comes back. If it goes down, send `f`. Begin with half the weight of the third column and add water until it no longer comes up past level. "
            "Do not let it push against a weight it cannot lift for more than a second or two, and let it cool in between.",
            "4. Weigh the bottle: the heaviest that it still lifted counts. If that is less than the fourth column, do not buy more of this servo. "
            "If it is only a little more, the robot still walks in the simulation, but its servos may get too hot after some minutes: step 5 tells.",
            f"5. Give your own result to itwalks, for example " + (f"`walk robot.json --servo-test \"{example}\"`, or `\"servo_test\": \"{example}\"` in `robot.json`" if isinstance(robot.source, dict) else
                                                                   f"`walk {shlex.quote(harmless(Path(robot.source).stem, 60) + Path(robot.source).suffix)} --servo {shlex.quote(first)}{f' --stand {shlex.quote(robot.stands)}' if robot.stands else ''} --servo-test \"{example}\"`") + ". It then computes with your servo instead of our table.",
            "6. Hang on the weight of the last column, stick level, for ten minutes. Warm is fine; too hot to touch means that this servo will not last in this robot.", ""]


def fuse_for(amps):
    return next((f for f in (2, 3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100) if f >= 1.5 * amps), 150)


def to_feed(got, p, capacitor):
    """The rows of parts.md for the supply that was named (`named_supply`): that one, and what it needs. p: `power_plan`, None for a mix of servos."""
    b, n, cells = got["between"], got["cells"], got["kind"] in ("alkaline", "nimh") and got["size"] in ("AA", "AAA")
    top = p and (max(p["peak"], p["peak_range"][1]) if got["straight"] else max(p["peak"], p["peak_range"][1]) * p["volts"] / .85 / max(got["empty"], 1))
    rows = [(got["name"][:1].upper() + got["name"][1:], 1, "as you named it" + (f"; at the hardest moment it has to give about {top:.0f} A" if p else ""))]
    if cells:
        rows += [(f"Holder for {n} {got['size']} cells", 1, "with firm contacts and thick leads: thin springs cost volts")]
    if not got["straight"]:
        rows += [(POWER["between"][b["kind"]]["name"][:1].upper() + POWER["between"][b["kind"]]["name"][1:], b["count"], (f"{b['volts']:g} V out" if b["volts"] else f"set to {p['volts']:g} V" if p else "set to the volts of the servos")
                  + (f", {b['amps']:g} A, as you named it" if b["amps"] else "") + (f"; the servos ask for up to {p['regulator']:g} A for long" if p else ""))]
    rows += [("Fuse and switch", "1 each", (f"about {fuse_for(top):g} A" if p else "about one and a half times the amps you measure at the hardest moment") + f", in the plus wire, close to the {'battery' if n else 'supply'}"),
             ("Capacitor", *capacitor)]
    if got["lithium"]:
        rows += [("Low-voltage alarm and a charger for " + ("LiFe" if got["kind"] == "life" else "lithium") + " cells", "1 each", "an empty pack is a ruined pack")]
    elif got["kind"] in ("nimh", "nicd"):
        rows += [("Charger for " + ("NiCd" if got["kind"] == "nicd" else "NiMH") + " cells", 1, "not one for lithium")]
    if n:
        rows += [(f"Resistors {10 * divider(got['full']) - 10} kOhm and 10 kOhm", "optional", "so that the sketch notices a low battery, see Wiring")]
    return rows


def parts(robot, gait, res, board="pca9685", no_sketch="", phone=False, button=""):
    """parts.md: what to buy, which servo goes where, how it is wired. For somebody else's body only what the walk and its program need: the rest is in their design.
    board: as for `sketch`. no_sketch: why there is no program. phone, button: what its remote control needs."""
    sv = {n: robot.servos[n] for n in robot.names}
    if any(s.get("name") == "from model" for s in sv.values()):
        return f"# Parts for {robot.name}\n\nThis robot came with its own motors, so there is no shopping list. Joints, in the order of `controller.py`: {', '.join(robot.names)}.\n"
    n, p, imu, ours, mid = robot.nu, res.get("power"), bool(np.any(gait["fb"])), isinstance(robot.source, dict), np.degrees(middles(robot))
    count, spare, fed = {}, 1 if n <= 8 else 2, res.get("supply")
    got = named_supply(fed["text"]) if fed else None
    full = ours or bool(got)                                # somebody else's body with a named supply gets the whole list too: holder, fuse, charger and wiring hang on the supply, not on the body
    for s in sv.values():
        count[bought(s)] = count.get(bought(s), 0) + 1
    kinds = {s.get("bus", "pwm") for s in sv.values()}
    kind = kinds.pop() if len(kinds) == 1 else "mixed"
    volts = sorted({s["volts"] for s in sv.values() if s.get("volts")})
    v = f"{volts[0]:g} V" if len(volts) == 1 else " and ".join(f"{x:g} V" for x in volts) or "your servo's voltage"
    W, boards, pins = robot.wiring, boards_of(robot), pins_of(robot) if board == "pins" and kind in ("pwm", "mixed") else {}
    if phone and pins:
        pins = {"ESP32": pins["ESP32"]}
    slot = W["place"] if W else range(n)                    # the channel, or the id less one
    large = {bought(s) for s in sv.values() if s.get("class") == "standard" and not s.get("bus")}
    buy = [(f"{k} servo", f"{c} + {spare} spare" if full else c, f"with {'plastic ' * (k in large)}horns and screws; first only one, for the test below, then the others from one batch") for k, c in count.items()]
    if large:                                               # print.md: `solid.py` draws the seat of a large servo for this horn, and it is not in the bag
        teeth = "" if any(k.startswith("HS-") for k in large) else " 25T"
        buy += [(f"Round metal{teeth} horn", sum(count[k] for k in large), "one per servo, with its four M3 screws, if the parts were made with `solid.py`: they are drawn for it, and it is not in the bag of the servo"
                 + ("" if teeth else ". The shaft of a Hitec has 24 teeth, most others 25: look before you order"))]
    if pins:
        buy += [("Controller: " + either(pins).replace("Pico", "Raspberry Pi Pico"), 1,
                 "the servos plug straight into its pins; no servo board" + ("" if phone or len(pins) == len(PINS) else f". The others have too few pins for {n} servos"))]
    elif kind in ("pwm", "mixed"):
        buy += [("16-channel PCA9685 servo board", boards, "address" + "es" * (boards > 1) + " 0x40" + "".join(f", 0x{0x40 + b:02x}" for b in range(1, boards)) + (": close the address jumpers on the extra ones" if boards > 1 else "")),
                ("Controller: ESP32 (DevKit with a WROOM-32)", 1, "it opens the WiFi that the phone joins") if phone else
                ("Controller: Arduino Uno, Nano or ESP32", 1, "the sketch keeps its tables in flash, so an Uno is meant to be enough")]
    if kind == "feetech":
        buy += [("Feetech bus servo adapter board", 1, "serial in, three-wire servo bus out"),
                ("Controller with a second serial port: ESP32, Mega or Teensy", 1, "an Uno has only one, and it needs that for USB")]
    if kind == "dynamixel":
        buy += [("Controller: OpenRB-150", 1, "not an Uno or Mega with a DYNAMIXEL Shield: this sketch needs a second serial port")]
    if kind not in ("pwm", "mixed", "feetech", "dynamixel"):
        buy += [("Hiwonder bus servo controller board" if kind == "hiwonder" else "The servo maker's board or adapter for this bus", 1,
                 "itwalks has no sketch for this bus: the gait is in `controller.py`, the rest you write yourself")]
    if imu:
        buy += [("MPU6050 motion sensor", 1, "the sketch does not start without it, and lets the servos go after a fall; mount it flat in the trunk: x forward, y left, z up")]
    if not full:
        pass                                                # battery, regulator and fuse are in their own design
    elif got:
        buy += to_feed(got, p, (boards if kind == "pwm" and not pins else 1, "1000 uF, 16 V or more, across the servo supply" + (" at each servo board" if boards > 1 and kind == "pwm" and not pins else "")))
    elif p:
        est = " (from an estimated stall current)" if p["estimated"] else ""
        fuse = fuse_for(p["battery_peak"])
        fit = next((x for x in p["packs"] if x["minutes"] >= 10), None)
        size = (f"{fit['mah']} mAh gives about {fit['minutes']} min and weighs about {fit['grams']} g; it must deliver {fit['c']:g}C" if fit else
                f"about {p['ten_minutes']['mah']} mAh for ten minutes, about {p['ten_minutes']['grams']} g")
        buy += [("Step-down regulator for the servos", 1, f"{p['volts']:g} V out, at least {p['regulator']:g} A continuous{est}, input up to {4.2 * p['cells']:.1f} V"),
                (f"{p['cells']}S lithium battery ({3.7 * p['cells']:.1f} V)", 1, f"{size}. An estimate"),
                ("Fuse and switch", "1 each", f"about {fuse:g} A, in the battery's plus wire, close to the battery"),
                ("Capacitor", boards if kind == "pwm" and not pins else 1, f"1000 uF, {16 if p['volts'] <= 8 else 25} V or more, across the servo supply" + (" at each servo board" if boards > 1 and kind == "pwm" and not pins else "")),
                ("Low-voltage alarm and a lithium charger", "1 each", "an empty pack is a ruined pack"),
                (f"Resistors {10 * divider(4.2 * p['cells']) - 10} kOhm and 10 kOhm", "optional", "so that the sketch notices a low battery, see Wiring")]
    else:
        buy += [("Supply for the servos", len(volts) or 1, f"{v}; no current estimate for this mix of servos: add up the stall currents on their data sheets")]
    if full:
        buy += [("5 V supply for the controller", 1, "a small regulator of its own (1 A), so that a servo jerk cannot reset it" if not got or got["cells"] and got["empty"] > 6 else
                 "a small step-up/step-down converter of its own (1 A), so that a servo jerk cannot reset it: these cells fall too low for an ordinary regulator" if got["cells"] else
                 "of its own, a USB plug or a power bank for example, so that a servo jerk cannot reset it"),
                *[("Bluetooth serial module (HC-05)", "optional", "to steer from a phone")] * (not phone)]
    if button:
        buy += [("Push button", 1, f"between pin {button} of the controller and ground, no resistor")]
    ino = "" if no_sketch or kind not in ("pwm", "mixed", "feetech", "dynamixel") else ino_of(robot)
    feed = "Your servo supply" if not full else "Regulator output" if not got or not got["straight"] else "Plus (behind fuse and switch) and minus of the " + ("battery" if got["cells"] else "supply")
    if kind not in ("pwm", "mixed"):
        where = [(j, "bus", f"id {W['place'][i] if W else i + 1}") for i, j in enumerate(robot.names)]
        order = ("Give the servos their ids one at a time, before they go into the robot: new ones all have the same id." if not W else "The servos keep the ids that they have.",
                 "Chain the servos on the three-wire bus, one short chain per leg if your board has enough sockets."
                 if kind == "feetech" else "Chain the servos on the bus, in any order; the id decides, not the place.",
                 "Feed the servo voltage into the " + ("adapter board" if kind == "feetech" else "board's servo supply terminal") + ". Check on its data sheet that it accepts this voltage and current."
                 + (" A long chain drops voltage: feed it at both ends if the last servos are weak." if n > 8 else ""))
        if kind == "feetech":
            order += ("Adapter RX and TX go to the controller's second serial port (Serial1).",)
    elif pins:
        where = [(j, *(f"GP{x[i]}" if k == "Pico" else f"pin {x[i]}" for k, x in pins.items())) for i, j in enumerate(robot.names)]
        order = ("Servo plugs: the brown or black wire is ground, the red one plus, the third the signal. The signal goes to the pin in the table, and nothing else from the servo goes to the controller.",
                 f"{feed} to the red and black wires of all servos, over a rail or a terminal strip with thick wire. Servo current must not run through the controller, its 5 V pin or a breadboard.",
                 "A wire from the ground of the servo supply to a ground pin of the controller: without it the signals mean nothing.")
    else:
        where = [(j, f"0x{0x40 + slot[i] // 16:02x}", f"channel {slot[i] % 16}") if not sv[j].get("bus") else (j, "serial bus", f"not driven by this sketch (place {i + 1})")
                 for i, j in enumerate(robot.names)]
        order = ("Controller to the servo board" + "s" * (boards > 1) + ": SDA to SDA, SCL to SCL, " + ("3.3 V to VCC, ground to ground. On the usual ESP32 board SDA is pin 21 and SCL pin 22." if phone else "5 V to VCC (3.3 V on an ESP32), ground to ground."),
                 (f"{feed} to the V+ terminal of each servo board, each with its own pair of wires" if boards > 1 else f"{feed} to the servo board's V+ terminal") + ". V+ and VCC are different: never join them.",
                 "Servo plugs: the brown or black wire is ground. Servo current must not run through the Arduino or a breadboard."
                 + (" This is too much current for the thin copper of a servo board: take plus and minus to the servos from a rail of thick wire, and only the signal from the board."
                    if p and p["regulator"] / boards > 10 else ""))
    lines = [f"# Parts for {robot.name}", "", f"From the simulation: {n} servos, {robot.mass:.2f} kg. Everything about current, minutes and battery weight is an estimate, and no robot has been built from",
             "this list yet. Buy one servo first and test it as described below, before you buy the others.", ""]
    if robot.tested:
        lines += [robot.tested, ""]
    if res.get("must_lift"):
        lines += [f"**{lift_says(res['must_lift'], more=True)}** How: see below.", ""]
    if no_sketch:
        lines += [f"**There is no program for the board: {no_sketch}.**", ""]
    gives = fed and fed["says"].removesuffix(f" ({fed['read']})")
    verdict = res.get("verdict", "WALKS")
    if verdict != "WALKS":
        lines += ["**This robot does not walk yet, not even in simulation. Do not buy anything for it.**" if verdict == "DOES NOT WALK" else
                  "**The simulation found problems, see `report.md`. Fix them before you buy anything.**", ""]
    if kind == "mixed":
        lines += ["**This robot mixes PWM and serial-bus servos. The sketch can only drive the PWM ones; use one kind.**", ""]
    lines += ["## Shopping list" if full else "## What the walk and its program need", "", "| Part | How many | Notes |", "|---|---|---|", *(f"| {a} | {b} | {c} |" for a, b, c in buy), "",
              "Also wire that carries the current, plugs, screws, and the printed or cut parts of the body." + " Leave out what your own design already has." * (not ours) if full else
              "Everything else is in your own design. " + (f"Its supply has to give the servos {p['volts']:g} V and at least {p['regulator']:g} A." if p else f"Its supply has to give the servos {v}."), ""]
    if fed:
        lines += [f"The simulation counted with the supply that you named, {fed['read']}: {gives}." + (" **Do not connect it.**" if fed.get("fails") else f" It walks {fed['only']}." if fed.get("only") and verdict != "DOES NOT WALK" else ""), ""]
    kg = res.get("weights")
    if not ours:
        lines += [f"The simulation counted {robot.mass * 1000:.0f} g for the whole robot, as in your file. If the finished one weighs more, put the real figure into the file and run `walk` again."
                  + (f" In the simulation it still walked with {res['spare_kg'] * 1000:.0f} g more on the trunk." if res.get("spare_kg") else ""), ""]
    elif kg and p:
        lines += [f"The simulation counted {kg['trunk'] * 1000:.0f} g for the trunk without servos. Frame, battery, boards and wires must fit into that; "
                  "if they weigh more, put the real figure into `mass` and run `walk` again."
                  + (f" In the simulation it still walked with {res['spare_kg'] * 1000:.0f} g more on the trunk." if res.get("spare_kg") else ""), ""]
    lines += servo_test_steps(robot, res, ino)
    heads, turned, told = ["Joint", "Servo", *(pins or ("Board" if kind in ("pwm", "mixed") else "Bus", "Place"))], bool(mid.any()), horns(robot)
    if W:
        unit = "degrees" if W["how"] == "id" else "us"
        heads += ["Direction", "In the setup"]
        where = [(*x, {1: "1", -1: "-1"}[W["way"][i]] if W["told"][i] else "not known: `t`, then `f`", f"{sent(robot, middles(robot))[i]:.0f} {unit}") for i, x in enumerate(where)]
    if turned:
        heads += ["Joint in the setup" if W else "Middle", "In the file"]
    if robot.unwired:                                        # put together already, and nobody told us how
        return "\n".join([*lines, "## Wiring", "", "Leave it as it is: this robot is put together already, and it keeps its own program."]) + "\n"
    lines += ["## Which servo goes where", ""]
    if ours:
        lines += ["The end of the name: L is left, R is right. The number counts the joints of a limb from the trunk outwards.", ""]
    if W:
        lines += ["As `wiring` in the robot file says" + (f": {W['about'].rstrip('.')}" if W["about"] else "") + ". Horns and wires stay as they are. In the setup: what each servo gets after `c`" + " and where its joint has to stand then" * turned
                  + "; the view Build in `robot.html` shows it" * (verdict != "DOES NOT WALK") + ". If a joint stands elsewhere, its wire is on another place, or its horn sits differently.", ""]
    elif turned:
        lines += ["Middle: the angle of the joint, in the numbers of `robot.xml`, at which its servo stands in the middle of its way. In this pose the horns go on" + ("; the view Build in `robot.html` shows it" if verdict != "DOES NOT WALK" else "") + ". "
                  "In the file: the angle in " + (robot.posed or "the pose as drawn") + "." + (f" **{told}**" if told else ""), ""]
    lines += ["| " + " | ".join(heads) + " |", "|---" * len(heads) + "|",
              *(f"| {j} | {sv[j]['name']} | {' | '.join(places)} |" + f" {mid[i]:.0f} degrees | {math.degrees(robot.filed[i]):.0f} degrees |" * turned for i, (j, *places) in enumerate(where)), "", "## Wiring", ""]
    source = "Battery" if not got or got["cells"] else "Supply"
    steps = [f"{source} plus to the fuse, then the switch" + (f", then the regulator input. {source} minus straight to the regulator." if not got or not got["straight"] else ".")] * full + [*order]
    if imu:
        steps.append(("Motion sensor: SDA and SCL to A4 and A5 (Uno, Nano), 20 and 21 (Mega), 21 and 22 (ESP32) or GP4 and GP5 (Pico)" if pins else "Motion sensor: SDA and SCL next to the others")
                     + ", 3.3 V or 5 V as printed on the module, ground to ground.")
    if full and kind in ("pwm", "mixed", "feetech"):
        steps.append("The controller's own 5 V supply: a USB plug or a power bank goes into its USB socket." if got and not got["cells"] else
                     "The controller's own 5 V supply: its input to battery plus (after the switch) and minus, its output to the 5V pin of the controller (VIN on many ESP32 boards, VSYS on a Pico) and to ground. "
                     "Check with a meter that it gives 5 V, and take its plus wire off the controller while a USB cable is plugged in.")
    if full and (got["cells"] if got else p):
        steps.append(f"If you want the low-battery stop: battery plus (after the switch) to the {10 * divider(got['full'] if got else 4.2 * p['cells']) - 10} kOhm resistor, its other end to pin {'34' if phone else spare_analog(robot)} and to the 10 kOhm resistor, "
                     f"that one to ground. Then set `BATTERY_PIN = {'34' if phone else spare_analog(robot)}` in the sketch. Never connect the battery to a pin without them.")
    between = "" if pins else "adapter board" if kind == "feetech" else "controller board" if kind == "dynamixel" else "servo board" + "s" * (boards > 1)
    grounds = [x for x in ("servo supply" if not full else source.lower() + ", regulator" * (not got or not got["straight"]), between, "controller" * (kind != "dynamixel"), "sensor" * imu) if x]
    steps += ["Capacitor across the servo supply, stripe to minus."] * full + [f"All grounds together: {', '.join(grounds)}."]
    steps += ["Bluetooth module, if used: its TX to the controller's RX, its RX through a divider to TX. Unplug it while you upload."] * (full and not phone)
    lines += [f"{i + 1}. {t}" for i, t in enumerate(steps)]
    most = min(volts_limit(s)["volts"] for s in sv.values()) if volts else None
    lines += ["", "## Check before the first step", "", f"- Set the regulator to {v} with a meter before any servo is connected." if ours and not got else
              f"- Set the regulator to {got['between']['volts'] or (p or {}).get('volts') or volts[0]:g} V with a meter before any servo is connected." if got and not got["straight"] and volts else
              f"- **Do not connect this supply as it is.** These servos take {most:g} V at most, and it gives up to {got['full']:.1f} V: put a regulator between, set to {volts[0]:g} V." if got and most and got["full"] > MUCH * most else
              f"- Measure the supply with a meter before any servo is connected: these servos take {most:g} V at most, and it gives up to {got['full']:.1f} V when {'fresh' if got['cells'] else 'nothing is connected'}."
              + " That is above their data sheet: take a regulator, or cells that give less." * (got["full"] > 1.03 * most) if got and most else f"- Measure the servo supply with a meter before any servo is connected: it was counted with {v}.",
              "- Move every joint by hand through its whole range: nothing may rub, no cable may pull tight.",
              "- Robot in the air. " + (f"Upload `{ino}` with the Arduino IDE. " if ino else "") + "Serial Monitor at 9600 baud. The new sketch moves nothing by itself. Send `c`: all joints go " + ("where the table says" if W else "to their middle") + ", one servo after another. "
              "Each jumps there at full speed, and no program can prevent that: fingers away, and nothing in the way of the legs.",
              ("- Does every joint stand where the table says? If not, `o`, and find out why before you go on" if W else
               "- Screw the horns on so that every joint stands in its middle: the column Middle above" if turned else "- Screw the horns on so that the robot looks like the drawing") + ". Then go through the servos with `n`: `+` and `-` put each one straight, `t` moves it and says which way it should go, `f` reverses it.",
              "- `S` saves this for good, also when you upload a new gait for the same robot. `x` leaves the setup, and the robot stands."
              + "".join(f" That looks different from the drawing, on purpose. {x}" for x in stance(robot)) + " Its standing pose is another one than that of the setup." * turned,
              f"- From then on it gets up by itself whenever it has power: one servo after the other, then slowly, {math.ceil(first_pose(robot)[1])} s in all. If the board restarts meanwhile, the supply is too weak for it: a smaller `SLOW` in the sketch helps a little, a stronger supply for good.",
              "- First walk in the air, one hand on the switch: send `w`. It stops by itself 5 s after the last letter. Then on the floor, on something that is not slippery.",
              *(["- Tip it over by hand while it stands in the air: the servos must let go. If they do not, the motion sensor is mounted the wrong way round."] if imu else []),
              "- After a minute feel the servos. Too hot to touch means stop."]
    return "\n".join(lines) + "\n"
