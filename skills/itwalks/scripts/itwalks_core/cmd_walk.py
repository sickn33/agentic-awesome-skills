"""The commands `check`, `walk` and `sketch`: they ask the other parts in order, write the files and say what came out.
How it walks and whether that is good is worked out in the other parts, not here."""
from __future__ import annotations

import json
import math
import re
from pathlib import Path

import numpy as np

from .basics import NoGraphics, Problem, few
from .battery import amps_text
from .board_code import DRIVERS
from .exam import SHOVES, drawn_into, feeding, stand
from .exports import controller, drawings, export_xml
from .files import WALKED, beside, not_over, one_file
from .foreign import size_says, weighed
from .gait import read_gait, steer_text
from .learn import practise
from .limits import QUICK
from .load import call_it, load_robot
from .nearest import instead, nearest_says
from .page import leave_page, live
from .papers import REPORT, parts, power_table
from .pictures import snapshot
from .pose import kneels, scissors, stance, stand_so
from .robot import weights
from .robot_json import with_servo
from .rules import EXAM, HOT, OFF
from .servos import own_strength, servo_asked, servo_list
from .simulation import Sim, with_play
from .sketch import ino_of, remote_fits, sketch, write_sketch
from .steering import finish
from .supply import supply_asked
from .verdict import INERTIA, TOO_FAST, cannot_stand, carry_says, drawn_into_says, exam_rows, heading_says, how_weak, lift_says, verdict_line, worth_a_look
from .wiring import at_place, boards_of, button_pin, either, horn_pose, horns, middles, not_reached, pins_for, pins_of, plugs


def hopeless(robot, supply, threads=None):
    """What is wrong with body or battery, if it is wrong whatever the search finds. Found in seconds, not after minutes of searching."""
    if supply and robot.amps is not None:                 # with the lower end of what trained walks asked for
        fails = feeding(robot, supply, float((robot.amps * (robot.idle + (1 - robot.idle) * QUICK["walk"][0])).sum()))[0]["fails"]
        if fails:
            return fails
    sim = Sim(with_play(robot, robot.play, fine=False), threads)
    st = stand(robot, sim, robot.home[robot.qadr], np.random.default_rng(96))
    sim.close()
    return cannot_stand(robot, st)


def tell_program(r, ino, board, a, imu):
    """Where the program for the board lies, and what plugs in where. a: the options --phone and --button."""
    print(f"Board program: {ino}\n  " + {"pins": f"its {r.nu} servos plug straight into the pins of an {'ESP32' if a.phone else either(pins_of(r))}" + (". With a PCA9685 servo board instead: --board pca9685" if not r.wiring else ""),
                                         "pca9685": f"its {r.nu} servos plug into " + ("a PCA9685 servo board." if boards_of(r) < 2 else f"{boards_of(r)} PCA9685 servo boards, 16 on each.") + (" Straight into the pins of the controller instead: --board pins" if pins_for(r.nu) and not r.wiring else ""),
                                         None: "its servos sit on a bus"}[board])
    if r.wiring:
        lost = [n for n, t in zip(r.names, r.wiring["told"]) if not t]
        print("  As `wiring` says: " + ", ".join(f"{n} {at_place(r, i)}" for i, n in enumerate(r.names)) + (f". Not known: which way {few(lost, 4)} turn{'s' * (len(lost) == 1)}. In the setup t and f find it, before the robot stands" if lost else ""))
    if a.button:
        pin, no = button_pin(r, board, a.button, a.phone, imu)
        print(f"  Button: between pin {pin} and ground. It works once a setup is saved" + "".join(f". Not on {k}: {why}" for k, why in no.items()))
    if a.phone:
        text = ino.read_text(encoding="utf-8")
        net, line = re.search(r'WIFI_NAME\[\] = "(.*?)"', text)[1], text[:text.index("const char WIFI_PASSWORD")].count("\n") + 1
        print(f"  Phone: an ESP32 with this program opens the WiFi \"{net}\", page http://192.168.4.1. Its password stands in line {line} of {ino.name}. phone.h beside it belongs to it. Not yet tried on a real ESP32, only against stand-ins")


def cmd_check(a):
    if a.power:
        supply_asked(a.power)                        # before anything is drawn
    r = load_robot(a.robot, a.terrain, servo_asked(a), a.servo_test, a.stand, a.wiring, a.weigh and a.weigh / 1000, a.leg, a.feet)
    call_it(r, a.robot)
    for x in filter(None, (r.tested, r.weighed)):
        print(x)
    png = Path(a.out or f"{r.name}-check.png")
    if png.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp") or png.is_dir():         # a folder, as for `walk` and `exam`
        png = png / f"{r.name}-check.png"
    middle = png.with_name(f"{png.stem.removesuffix('-check')}-horns{png.suffix}")
    setup = png.with_name(f"{png.stem.removesuffix('-check')}-setup{png.suffix}")
    elsewhere = bool(r.wiring and np.abs(middles(r) - r.home[r.qadr]).max() > .05)       # the pose of `wiring` is not the one of the drawing
    for p in (png, *[middle] * bool(horns(r)), *[setup] * elsewhere):
        one_file(p, "check")
    blind = None
    try:
        snapshot(r, png)
    except NoGraphics as e:                              # the numbers below still count
        blind = str(e)
    sim = Sim(r, a.threads)
    z = np.zeros((1, r.nu))
    M = sim.run(dict(off=z, sin=z, cos=z, sin2=z, cos2=z, fb=np.zeros((1, r.nu, 6)), freq=np.ones(1)), 2.0)
    sim.close()
    load = M["torque_rms"][0] / r.full
    print(f"{r.name}: {r.nu} joints ({servo_list(r)}), {r.mass:.2f} kg, body {r.height * 100:.0f} cm above ground, "
          f"{len(r.feet)} feet, left-right symmetric: {'yes' if r.symmetric else 'no'}")
    kg = weights(r)
    if kg:
        print(f"weights: servos {kg['servos']:.2f} kg, legs {kg['limbs']:.2f} kg, trunk {kg['trunk']:.2f} kg (the trunk's figure has to cover frame, battery and electronics)")
    notes, sound = own_strength(r) + r.notes + r.doubts, True
    try:
        weighed(r)
    except Problem as e:
        notes.append(str(e))
        sound = False
    into = drawn_into(r, [r.home])
    if into:
        notes.append(drawn_into_says(into) + ".")
    notes += filter(None, [kneels(r), size_says(r)])
    far = [n for n, x, h, mid in zip(r.names, r.range, r.home[r.qadr], middles(r)) if not r.servos[n].get("bus") and r.servos[n]["name"] != "from model" and np.abs(np.array([*x, h]) - mid).max() > math.radians(91)]
    if r.unwired:
        notes.append(f"There will be no program for the board: {r.unwired}.")
    if r.wiring:
        print(f"wiring{' (' + r.wiring['called'] + ')' if r.wiring['called'] else ''}: " + ", ".join(f"{n} {at_place(r, i)}{'' if r.wiring['told'][i] else ' (direction not known)'}" for i, n in enumerate(r.names)))
        if not_reached(r, *r.range.T):
            notes.append(f"Wiring: {not_reached(r, *r.range.T)}. `walk` needs a `range` that fits.")
        if elsewhere and not blind:
            snapshot(r, setup, horn_pose(r))
            notes.append(f"{setup} shows how it should stand with the pulses of `wiring`. Does yours?")
    elif far:
        notes.append(f"{far[0]} may turn more than 90 degrees from its middle. An ordinary PWM servo cannot: the sketch stops it there. Give it a range of 180 degrees in all, or less.")
    if max(r.size, r.height) > 3:
        notes.append(f"It is {max(r.size, r.height):.1f} m large. Lengths are in meters: was one of them written in millimeters?")
    if abs(r.com0[1] - r.home[r.fq + 1]) > .05 * r.size:
        notes.append(f"Its weight sits {abs(r.com0[1] - r.home[r.fq + 1]) * 1000:.0f} mm off the middle. Is a part of the body missing on the other side?")
    if M["fell"][0]:
        notes.append("It cannot even stand: it tips over or folds in 2 s. Put the feet under and around the body.")
    if not r.symmetric:
        notes.append("Not left-right symmetric, so the search is harder. " + ("Use \"mirror\": true for paired limbs if that was not on purpose." if isinstance(r.source, dict) else "Compare the left with the right side, seen in the direction +x in which it walks: places, weights, ranges."))
    if len(r.feet) < 2:
        notes.append("Fewer than two feet reach the ground as drawn. " + ("Check the lowest points of the legs." if isinstance(r.source, dict) else stand_so(r)))
    if scissors(r):
        notes.append("All leg joints turn around the same sideways axis, so no foot can step sideways: such robots turn slowly or not at all. In our tests those with one joint per leg that turns the hip or moves the foot "
                     "sideways all learned it: robot-json.md, \"Which legs can turn\".")
    k, rows = int(load.argmax()), []
    if sound and (load[k] > HOT or M["fell"][0] or a.power):
        no = hopeless(r, a.power, a.threads)
        rows = instead(r, a.power, a.threads) if no or load[k] > EXAM["warm"] else []
        if no:
            notes.append("As it is, `walk` would not even search: " + " ".join(no))
    if load[k] > HOT and not rows:
        notes.append(f"Just standing, {r.names[k]} already holds {load[k]:.0%} of its stall torque. Stronger servo, shorter legs or less weight.")
    notes += stance(r)
    if horns(r):
        if not blind:
            snapshot(r, middle, horn_pose(r))
        notes.append(horns(r) + ("" if blind else f" {middle} shows the pose in which they go on."))
    if a.power:
        notes.append("Battery, before the first step: " + feeding(r, a.power, 0.0 if r.amps is None else float((r.amps * (r.idle + (1 - r.idle) * sum(QUICK["walk"]) / 2)).sum()))[0]["says"] + ". `walk` counts with its own amps.")      # as in `walk`
    if r.overlaps:
        notes.append("Parts that overlap as drawn (fine at a joint): " + ", ".join("+".join(p) for p in r.overlaps[:6]))
    for n in notes:
        print(" -", n)
    if rows:
        print("\n".join(nearest_says(rows, a)))
    print(f"No picture: {blind}. Without one, look at robot.html after `walk`: is it the robot you meant?" if blind else f"Now LOOK at {png}: is it the robot you meant?")
    return 1 if M["fell"][0] else 0


def cmd_walk(a):
    beside("viewer.html", *["phone.h"] * a.phone)
    asked = servo_asked(a)
    r = load_robot(a.robot, a.terrain, asked, a.servo_test, a.stand, a.wiring, a.weigh and a.weigh / 1000, a.leg, a.feet)
    weighed(r)
    for x in filter(None, (r.tested, r.weighed)):
        print(x)
    call_it(r, a.robot)
    if len(r.feet) < 2 and not isinstance(r.source, dict):
        raise Problem("fewer than two feet reach the floor in the standing pose (--stand, else the key `home`, else all joints at 0). " + stand_so(r))
    out = Path(a.out or f"{r.name}-walk")
    same = lambda p, f: p.is_file() and p.read_bytes() == (f if isinstance(f, bytes) else f.is_file() and f.read_bytes())
    not_over(out, "walk", [*WALKED, ino_of(r), ino_of(r).rpartition("/")[0] + "/phone.h", *(f"mesh/{n}" for n, f in drawings(r)[1].items() if not same(out / "mesh" / n, f))], a.robot)
    if a.power:                                      # it practises with the volts that are left; the exam then counts with the amps of the walk that was found
        r.supply = a.power                           # until then as in `quick_power`: servos in the middle of what trained walks asked of them
        first, fed = feeding(r, a.power, 0.0 if r.amps is None else float((r.amps * (r.idle + (1 - r.idle) * sum(QUICK["walk"]) / 2)).sum()))
        r.fed = np.maximum(fed, OFF)                 # nothing can be learned where the servos are off; the exam counts those worlds
        print(f"Battery, before the first step: {first['says']}")
    board = plugs(r, a.board)                        # before it learns: it may be impossible
    if r.wiring and not_reached(r, *r.range.T):
        raise Problem(f"wiring: {not_reached(r, *r.range.T)}. The walk may use the whole `range` of a joint: make it so narrow in the robot file, or correct `wiring`")
    remote_fits(r, board, a.phone, a.button, a.imu or (len(r.feet) < 4 and not a.no_imu))
    start = read_gait(a.start, r) if a.start else None
    no = hopeless(r, a.power, a.threads)
    if no:
        print(f"DOES NOT WALK: {' '.join(no)}\nSo it did not search for a gait, and nothing was written: none could help. Change this first, then run it again. Looking for the nearest that holds ...", flush=True)
        print("\n".join(nearest_says(instead(r, a.power, a.threads), a)))
        return 1
    out.mkdir(parents=True, exist_ok=True)
    imu = a.imu or (len(r.feet) < 4 and not a.no_imu)
    print(f"{r.name}: {r.nu} servos, {r.mass:.2f} kg, {len(r.feet)} feet, terrain {a.terrain}, "
          f"{'with' if imu else 'without'} a motion sensor. Learning...", flush=True)
    told = [r.weighed] * bool(r.weighed) + own_strength(r) + r.notes + [*filter(None, [kneels(r), size_says(r)])] + stance(r) + [horns(r)] * bool(horns(r))
    for x in told[bool(r.weighed):]:                 # the weight stands above already
        print(" -", x)
    r.max_load = a.max_load
    gait, res, states = practise(r, a.walks, imu, a.seed, a.threads, start, a.once, lambda s: print(s, flush=True))
    fall = res.pop("_fall", None)
    finish(r, gait, res, a.threads, not a.no_steer, lambda s: print(s, flush=True))
    res["nearest"] = instead(r, a.power, a.threads, res)
    res.update(robot=r.name, terrain=a.terrain, servos=servo_list(r), imu=imu, **({"weighed": r.weighed} if r.weighed else {}))
    if r.changed:
        (out / "changed.json").write_text(json.dumps(with_servo(r.source, asked) if asked else r.source, indent=1), encoding="utf-8")
    else:
        (out / "changed.json").unlink(missing_ok=True)
    (out / "gait.json").write_text(json.dumps(gait), encoding="utf-8")
    np.savez_compressed(out / "states.npz", states=states[::4].astype("f4"), source=json.dumps(r.source if isinstance(r.source, dict) else "robot.xml"), name=r.name,        # the copy beside it: no path of this computer
                        terrain=a.terrain, servo=json.dumps(asked) if isinstance(asked, dict) else asked or "")
    hot = max(res["load"].items(), key=lambda kv: kv[1])
    own = any(v["name"] == "from model" for v in r.servos.values())       # its motors speak a language of their own
    mute = own or any(v.get("bus", "pwm") not in DRIVERS for v in r.servos.values())       # no sketch for these
    ino, no_ino = write_sketch(r, gait, out, board, a.phone, a.button) if not mute else (None, "" if own else "itwalks cannot speak the bus of these servos")
    mute = ino is None
    left = leave_page(out, r, states, res, fall, live(r, gait), not a.no_video, ino_of(r) if ino else "")
    video = left["video"] and left["video"].name
    (out / "controller.py").write_text(controller(r, gait), encoding="utf-8")
    (out / "parts.md").write_text(parts(r, gait, res, board or "pca9685", no_ino, a.phone, a.button), encoding="utf-8")
    export_xml(r, out / "robot.xml")
    (out / "result.json").write_text(json.dumps(res, indent=1), encoding="utf-8")
    lead = {"WALKS": "It walks in simulation, stays up when the world changes, and no servo is overloaded.",
            "WALKS, WITH PROBLEMS": "It walks in simulation, but fix what is listed below before you build it.",
            "DOES NOT WALK": "Do not build this one yet."}[res["verdict"]]
    needs = lift_says(res.get("must_lift"), more=True)
    probs = "## What to fix\n\n" + "\n".join(f"- {p}" for p in res["problems"]) + "\n" if res["problems"] else ""
    if res["nearest"]:
        probs += "\n## The nearest that holds\n\n" + "\n".join(re.sub(r"^     (.*)", r"  `\1`", x) for x in nearest_says(res["nearest"], a)) + "\n"
    if worth_a_look(res):
        probs += "\n## Look at it on the page\n\nNo part of the verdict.\n\n" + "\n".join(f"- {x}" for x in worth_a_look(res)) + "\n"
    notes = "\n## Good to know\n\n" + "\n".join(f"- {x}" for x in told) + "\n" if told else ""
    n, blind = res["disturbed"]["worlds"], res.get("walked_without_sensor", 0)
    sens = "none needed" if not imu else (f"MPU6050 or similar. With its signal cut this gait kept walking in {blind} of {n} worlds"
                                          + (": a gait without a sensor is worth a try, `--no-imu`" if blind >= EXAM["clean"] * n else ""))
    (out / "report.md").write_text(REPORT.format(
        **{k: v for k, v in res.items() if k not in ("problems", "disturbed", "play", "verdict")}, name=r.name, verdict=verdict_line(res), lead=lead + (f"\n\n**{needs}**" if needs else ""), problems=probs, notes=notes, loose=r.play, typical=res["disturbed"]["median_distance"],
        push="not even 0.1 m/s in the ideal world" if not res["shove"] else f"{res['shove']:.1f} m/s{' or more' * (res['shove'] >= SHOVES[-1])} in the ideal world, in at least 29 of 32 tries from eight sides",
        play="; ".join(f"{v:.2f} m/s with {k} degrees of play in every servo" if v else f"falls with {k} degrees" for k, v in res["play"].items()),
        exam="".join(f"| {a} | {b} |\n" for a, b in exam_rows(res)[1:]), fine=res["fine_physics"]["distance"],
        finefell=", but it falls" if res["fine_physics"]["fell"] else "", sensor=sens, video=f"- `{video}`: the walk as a video\n" if video else "",
        buy="the joints in their order; no shopping list, because the robot has its own motors" if own else "what to buy, which servo goes on which channel, how to wire it",
        ino=(f"- No program for the board: {no_ino}\n" if no_ino else "") if mute else f"- `{ino.relative_to(out).as_posix()}`: the gait for real servos, with remote control over the serial port{' and a page for the phone (an ESP32 opens its own WiFi; not yet tried on a real one)' * a.phone}\n",
        steers="not tried (--no-steer)" if a.no_steer else steer_text(res) if "steering" in res or res["verdict"] != "DOES NOT WALK" else "not tried",
        weak=how_weak(res), slower=TOO_FAST, inertia=INERTIA, feeding=power_table(res, r)), encoding="utf-8")
    print(f"\n{verdict_line(res)}: {res['speed']:.2f} m/s, {res['disturbed']['walked']}/{res['disturbed']['worlds']} changed worlds, "
          f"hottest servo {hot[0]} at {hot[1]:.0%} of stall torque")
    print("Battery: " + (res["supply"]["says"] if res["supply"] else "counted with full volts: name the battery with --power"))
    for x in own_strength(r):
        print("Servo: " + x)
    if needs:
        print(needs)
    if res["verdict"] != "DOES NOT WALK":
        if res.get("heading"):
            print("Keeps its line: " + heading_says(res["heading"]))
        if not a.no_steer:
            print("Steers: " + steer_text(res))
        print("Can carry: " + carry_says(res))
        p = res["power"]
        if p:
            print(f"Power: {amps_text(p['walking_range'])} walking, {amps_text(p['peak_range'])} at most, at {p['volts']:g} V{' (estimate)' if p['estimated'] else ''}"
                  + ("" if res["supply"] else f"; a battery for ten minutes weighs about {p['ten_minutes']['grams']} g"))
    for p in res["problems"]:
        print(" -", p)
    for x in worth_a_look(res):
        print("Look at it:", x)
    if res["nearest"]:
        print("\n".join(nearest_says(res["nearest"], a)))
    if r.changed:
        print(f"The drawing with these changes: {out / 'changed.json'}")
    if ino:
        tell_program(r, ino, board, a, imu)
    elif no_ino:
        print(f"No board program: {no_ino}")
    print(f"Open this for the person: {left['page']}" + (f"\nTo send to a friend: {left['video']}" if video else ""))
    print(f"See {out}/report.md, {out}/parts.md")
    return 0 if res["verdict"] != "DOES NOT WALK" else 1


def cmd_sketch(a):
    """Only the program, from a gait.json: no search and no exam, a second or two."""
    if a.phone:
        beside("phone.h")
    r = load_robot(a.robot, "flat", servo_asked(a), None, a.stand, a.wiring)
    call_it(r, a.robot)
    if a.power:
        supply_asked(a.power)
        r.supply = a.power                           # for the volts at which it stops
    gait = read_gait(a.gait, r)
    board, imu = plugs(r, a.board), bool(np.any(gait["fb"]))
    remote_fits(r, board, a.phone, a.button, imu)
    try:
        sketch(r, gait, board or "pca9685", "0000-0000" * a.phone, a.button or "")       # before a file is touched
    except Problem as e:
        raise Problem(f"no program for the board: {e}")
    out = Path(a.out or Path(a.gait).parent)
    was = out / ino_of(r)
    had = was.read_bytes() if was.is_file() else None
    ino, _ = write_sketch(r, gait, out, board, a.phone, a.button)
    if had not in (None, ino.read_bytes()):          # somebody may have changed it by hand
        old = next(p for k in range(1, 1000) if not (p := ino.with_name(f"{ino.name}.old{k if k > 1 else ''}")).exists())
        old.write_bytes(had)
        print(f"There was another program. It is now {old.name}")
    tell_program(r, ino, board, a, imu)
    print("Nothing was examined here: `exam` with the same two files says how this gait walks.")
    return 0
