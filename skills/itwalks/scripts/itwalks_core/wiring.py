"""Which servo is plugged in where: pins of the boards, the key `wiring` of a robot that is put together already, and how servo angles belong to joint angles.
Nothing is sent to a board. The program for it is written in sketch.py."""
from __future__ import annotations

import json
import math
import re
import types
from pathlib import Path

import mujoco
import numpy as np

from .basics import Problem, few
from .pose import linked, lowest
from .robot_json import known_keys
from .rules import G
from .servos import bus_of, ratios

# Free pins of common boards, in the order of the joints. Not in them: the serial port, the pins of a motion sensor (I2C), A0 for the battery, pins that decide how a
# chip starts (strapping), and on an ESP32 those that can only listen. A Pico makes its pulses in pairs: no two pins of its list share one
PINS = {
    "Uno, Nano": ("defined(__AVR_ATmega328P__) || defined(__AVR_ATmega4809__) || defined(ARDUINO_ARCH_RENESAS)", [*range(2, 13), "A1"]),
    "Mega": ("defined(__AVR_ATmega2560__)", [*range(2, 13), *range(22, 35)]),
    "ESP32": ("defined(CONFIG_IDF_TARGET_ESP32)", [13, 18, 19, 23, 25, 26, 27, 32, 33, 4, 16, 17, 14]),
    "Pico": ("defined(ARDUINO_ARCH_RP2040) || defined(ARDUINO_ARCH_MBED_RP2040)", [2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 20, 21]),
}
# What `wiring` may say: how a robot is put together that stands on the table already. For each joint, or once for all of them
EACH = {"pulse", "angle", "at", "direction", "trim", "travel"}
# The boards by the names that people use, and every pin that can move a servo there: more than `PINS` takes for a new robot. And how many servos the board can move
CALLED = dict(uno="Uno, Nano", nano="Uno, Nano", promini="Uno, Nano", mega="Mega", mega2560="Mega", esp32="ESP32", pico="Pico")
CAN = {"Uno, Nano": ([*range(2, 14), *(f"A{i}" for i in range(6))], "2 to 13 and A0 to A5", 12), "Mega": ([*range(2, 54), *(f"A{i}" for i in range(16))], "2 to 53 and A0 to A15", 48),
       "ESP32": ([0, 2, 4, 5, *range(12, 20), 21, 22, 23, 25, 26, 27, 32, 33], "0, 2, 4, 5, 12 to 19, 21 to 23, 25 to 27, 32 and 33", 16), "Pico": ([*range(23), 26, 27, 28], "0 to 22 and 26 to 28", 16)}
# Pins that a button cannot have, for each board of PINS: serial port, battery (A0), strapping, no pull-up inside; then those of a motion sensor or a servo board
BUSY = {"Uno, Nano": ({0, 1, 13, "A0", *range(20, 99), "A6", "A7"}, {"A4", "A5"}), "Mega": ({0, 1, 13, "A0", *range(54, 99)}, {20, 21}),
        "ESP32": ({0, 1, 2, 3, *range(5, 13), 15, 20, 24, *range(28, 32), *range(34, 99), *(f"A{i}" for i in range(20))}, {21, 22}),
        "Pico": ({*range(23, 99), "A0", "A3", "A4", "A5", *(f"A{i}" for i in range(6, 20))}, {4, 5})}


def read_wiring(w, robot):
    """`wiring`, checked: (None, why) if it is a text that says why this robot gets no program; else (dict, ""), with one number for each joint, in the order of the joints:
    place (pin, channel or id, as `how` says), way (1 or -1; `told`: did they say it), trim (half degrees of the servo), mid (the pose in which they know the pulse, rad: the setup goes there),
    zero (that pulse in us; for a bus servo its angle), per (us for each degree of the servo), least and most (us). Problem, in words, for whatever a program would have to guess."""
    if isinstance(w, str) and w.strip():
        return None, " ".join(w.split()).rstrip(".")
    known_keys(w, {"about", "board", "joints"} | EACH, "wiring")
    names, joints, how = robot.names, w.get("joints"), {"pin", "channel", "id"}
    if not isinstance(joints, dict):
        raise Problem(f'wiring: it needs "joints", with the place of every servo, like {{"{names[0]}": {{"pin": 2, "direction": 1}}, ...}}')
    for n, x in joints.items():
        if n not in names:
            raise Problem(f"wiring: there is no joint {n!r}. This robot has {', '.join(names)}")
        known_keys(x, how | EACH, f"wiring of {n}")
        if len(how & set(x)) != 1:
            raise Problem(f'wiring: {n} needs one of these: "pin" (of the board), "channel" (of a PCA9685 servo board) or "id" (of a bus servo)')
    lost = [n for n in names if n not in joints]
    if lost:
        raise Problem(f"wiring: nothing is said about {few(lost)}. A program that has to guess can break something: name every joint, or leave `wiring` out")
    how = {k for x in joints.values() for k in how & set(x)}
    if len(how) > 1:
        raise Problem(f"wiring: some joints have {' and others '.join(f'a {k}' for k in sorted(how))}. The program moves all servos in the same way")
    how, board, rows = how.pop(), None, [{**{k: w[k] for k in EACH if k in w}, **joints[n]} for n in names]

    def number(x, lo, hi, what):
        if isinstance(x, bool) or not isinstance(x, (int, float)) or not lo <= x <= hi:
            raise Problem(f"wiring: {what}, from {lo:g} to {hi:g}, not {x!r}")
        return float(x)

    if how == "pin":
        called = str(w.get("board", ""))
        board = CALLED.get(re.sub(r"arduino|raspberrypi|[^a-z0-9]", "", called.lower().replace("raspberry pi", "")))
        if not board:
            raise Problem("wiring: " + (f"itwalks does not know the pins of the board {called!r}" if called else "these are the pins of which board?") + '. "board" can be Uno, Nano, Pro Mini, Mega, ESP32 or Pico')
        can, says, most = CAN[board]
        if len(names) > most:
            raise Problem(f"wiring: {called} moves {most} servos at most, and this robot has {len(names)}")
    place = []
    for n, x in zip(names, rows):
        p = x[how]
        if how == "pin":
            m = re.fullmatch(r"(?i)(?:gpio|gp|d|pin)?\s*(\d{1,2})|(a\d{1,2})", str(p).strip())
            p = None if not m or isinstance(p, bool) else m[2].upper() if m[2] else int(m[1])
            first = {"Uno, Nano": 14, "Mega": 54}.get(board, 99)                     # there A0 has a number too
            p = f"A{p - first}" if isinstance(p, int) and p >= first else p
            if p not in can:
                raise Problem(f"wiring: {n} is on pin {x[how]}, and there {called} cannot move a servo. It can on {says}")
        else:
            p = int(number(p, 0, *((63, f"the channel of {n} is a number (16 is channel 0 of a second servo board, at address 0x41)") if how == "channel" else (252, f"the id of {n} is a number"))))
        place.append(p)
    same = lambda p: (p // 2 % 8, p % 2) if board == "Pico" else p                   # a Pico makes its pulses in 16 halves of 8 pairs
    for i, p in enumerate(place):
        k = next((k for k in range(i) if same(place[k]) == same(p)), None)
        if k is not None:
            raise Problem(f"wiring: {how} {p} is given to {names[k]} and to {names[i]}" if place[k] == p else f"wiring: the pins {place[k]} ({names[k]}) and {p} ({names[i]}) of a Pico always get the same pulse. Move one of the two wires")
    out = dict(how=how, board=board, called=called if how == "pin" else "", place=place, about=str(w.get("about", "")))
    way, trim, mid, zero, per, least, most_ = [], [], [], [], [], [], []
    for i, (n, x) in enumerate(zip(names, rows)):
        d = x.get("direction")
        if d is not None and (isinstance(d, bool) or d not in (1, -1)):
            raise Problem(f'wiring: the direction of {n} is 1 (a longer pulse turns the joint the positive way) or -1, not {d!r}. Not known? Leave it out, and find it with t and f in the setup')
        way.append(int(d or 0))
        trim.append(round(2 * number(x.get("trim", 0), -30, 30, f"the trim of {n} is a number of degrees")))
        lo, hi = np.degrees(robot.range[i])
        if x.get("at") == "middle":
            a = math.degrees(plain_middles(robot)[i])
        elif "at" in x:
            a = number(x["at"], -360, 360, f'"at" of {n} is the angle of the joint in degrees, or "middle"')
        elif isinstance(robot.source, dict) or robot.posed:
            a = math.degrees(robot.filed[i])
        else:
            raise Problem(f'wiring: at which angle of the joint does the servo of {n} get this {"angle" if how == "id" else "pulse"}? The file does not say how the robot stands, so nobody can guess it: add "at", in degrees, or --stand')
        if not lo - .1 <= a <= hi + .1:
            raise Problem(f"wiring: {n} is described at {a:g} degrees, and it turns only from {lo:.0f} to {hi:.0f}. The setup would send it there: describe a pose that it can take")
        if how == "id":
            for k in ("pulse", "travel"):
                if k in x:
                    raise Problem(f'wiring: "{k}" is for servos that get pulses. For the bus servo of {n} write "angle": what it shows in that pose, in degrees, where 180 is its middle')
            if "angle" not in x:
                raise Problem(f'wiring: {n} has no "angle": what its servo shows when the joint is at {a:g} degrees, from 0 to 360, where 180 is its middle')
            z, turn = number(x["angle"], 0, 360, f'"angle" of {n} is a number of degrees'), (360, 0, 360)
        else:
            if "angle" in x:
                raise Problem(f'wiring: "angle" is for bus servos. For {n} write "pulse", in microseconds: 90 degrees in the Servo library of Arduino are 1472')
            t = x.get("travel", 180)
            turn = t if isinstance(t, list) else [t, 500, 2500]
            if len(turn) != 3 or not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in turn) or not (60 <= turn[0] <= 360 and 400 <= turn[1] < turn[2] <= 2800):
                raise Problem(f'wiring: "travel" of {n} is how many degrees its servo turns between a pulse of 500 and one of 2500 us, like 180 or 270, or all three, like [120, 900, 2100]. Not {t!r}')
            if "pulse" not in x:
                raise Problem(f'wiring: {n} has no "pulse": what its servo gets when the joint is at {a:g} degrees, in microseconds. Is its horn not on yet? Then "pulse": 1500, and it goes on in the setup')
            z = number(x["pulse"], *turn[1:], f'"pulse" of {n} is a number of microseconds' + (" (90 degrees in the Servo library of Arduino are 1472)" if isinstance(x["pulse"], (int, float)) and x["pulse"] <= 360 else ""))
        for a_, v in zip((mid, zero, per, least, most_), (math.radians(a), z, (turn[2] - turn[1]) / turn[0], float(turn[1]), float(turn[2]))):
            a_.append(v)
    near = (np.array(zero) - 1500) / np.array(per)
    if how != "id" and np.abs(near).max() <= 9:              # as far as a horn can be off that sits on the best tooth: that is a trim, and the setup can change it. 1472 us are -2.5 degrees
        trim, zero = [t + round(2 * float(v)) for t, v in zip(trim, near)], [1500.0] * len(names)
    out.update(told=np.array(way) != 0, way=np.where(np.array(way) == 0, 1, way), trim=np.array(trim), mid=np.array(mid), zero=np.array(zero), per=np.array(per), least=np.array(least), most=np.array(most_))
    robot.wiring = out                                       # `not_reached` looks there
    for when, q in (("standing", robot.filed), ("standing", robot.home[robot.qadr]), ("in the setup", out["mid"])):
        if not_reached(robot, q, q):
            raise Problem(f"wiring: {when}, {not_reached(robot, q, q)}")
    return out, ""


def wired(robot, path):
    """The same robot, put together as the file at `path` says."""
    try:
        robot.wiring, robot.unwired = read_wiring(json.loads(Path(path).read_text(encoding="utf-8-sig")), robot)
    except (OSError, ValueError) as e:
        raise Problem(f"--wiring {path}: cannot read it: {e}")
    return robot


def sent(robot, q):
    """What the servos of a robot with `wiring` get when its joints stand at q (rad): microseconds, or degrees of a bus servo. Computed from what somebody wrote down, not from the sketch: `same_walk` compares the two."""
    W = robot.wiring
    return W["zero"] + W["per"] * (W["way"] * np.degrees(q - W["mid"]) * ratios(robot) + W["trim"] / 2)


def not_reached(robot, lo, hi):
    """The first joint that cannot go from lo to hi (rad, one for each joint), because its servo has no such pulse, in words. "" if all can. A servo whose direction nobody knows has to reach it both ways."""
    W, unit = robot.wiring, "us" if robot.wiring["how"] != "id" else "degrees"
    for way in (1, -1):
        turned = dict(W, way=np.where(W["told"], W["way"], way))
        a, b = (sent(types.SimpleNamespace(wiring=turned, servos=robot.servos, names=robot.names), np.asarray(q)) for q in (lo, hi))
        for i, n in enumerate(robot.names):
            low, high, slack = min(a[i], b[i]), max(a[i], b[i]), .6 * W["per"][i]
            if low < W["least"][i] - slack or high > W["most"][i] + slack:
                reach = sorted(math.degrees(W["mid"][i]) + turned["way"][i] * ((v - W["zero"][i]) / W["per"][i] - W["trim"][i] / 2) / ratios(robot)[i] for v in (W["least"][i], W["most"][i]))
                return (f"{n} would need {low:.0f}" + (f" to {high:.0f}" if high - low > 1 else "") + f" {unit}, and its servo takes {W['least'][i]:g} to {W['most'][i]:g}: by `wiring` the joint reaches from {math.ceil(reach[0])} to {math.floor(reach[1])} degrees"
                        + ("" if W["told"][i] else ". Its direction is not given: with that it may fit"))
    return ""


def at_place(robot, i):
    """pin 10, channel 3 or id 7: where the servo of joint i is plugged in, by `wiring`."""
    return f"{robot.wiring['how']} {robot.wiring['place'][i]}"


def plain_middles(robot):
    """`middles` of a robot that is not wired yet."""
    mid = robot.range.mean(1)
    if isinstance(robot.source, dict):
        mid[np.abs(robot.range).max(1) < 1.58] = 0          # up to 90 degrees each way, all that a servo has
    return np.where(np.abs(mid) < 1e-3, 0, mid)


def middles(robot):
    """The angle of every joint, in the numbers of the file, at which its servo stands in the middle of its way: the pose of the setup, in which the horns go on.
    Our own bodies are drawn in that pose, all angles 0. Somebody else's file may put 0 anywhere: there it is the middle of the joint's range. With `wiring` it is the pose that it describes."""
    return robot.wiring["mid"].copy() if robot.wiring else plain_middles(robot)


def horns(robot):
    """For somebody who would screw the horns on in the pose of the drawing: that this is wrong, and by how much. "" if the servos stand in their middle there."""
    if robot.wiring or any(s["name"] == "from model" for s in robot.servos.values()):          # wired: they are on
        return ""
    pairs = {}
    for n, a, b in zip(robot.names, np.degrees(middles(robot)), np.degrees(robot.filed)):
        if abs(a - b) > 3:
            pairs.setdefault((round(a), round(b)), []).append(n)
    if not pairs:
        return ""
    many, some = sum(map(len, pairs.values())), [f"{x[0]} at {a} degrees, not {b}" for (a, b), x in list(pairs.items())[:4]]
    more = many - len(some)
    return (f"The horns do not go on in {robot.posed or 'the pose that you drew'}: the program takes the middle of each joint's range. " + "; ".join(some) + (f"; and {more} more" if more else "")
            + ". For horns in that pose, let each range reach equally far to both sides of it.")


def horn_pose(robot):
    """All servos in the middle, the robot just above the floor: qpos for a picture."""
    m, d = robot.model, mujoco.MjData(robot.model)
    d.qpos[:] = robot.home
    d.qpos[robot.qadr] = middles(robot)
    linked(m, d.qpos)
    mujoco.mj_forward(m, d)
    d.qpos[robot.fq + 2] += .1 * robot.size - min(lowest(m, d, g) for g in range(m.ngeom) if m.geom_bodyid[g] and m.geom_rgba[g, 3])
    return d.qpos.copy()


def joint_ways(robot):
    """For the setup of the real robot: how far to move each joint out of its middle, and in words where that takes the leg.
    The servo turns 30 degrees, if its joint has so much room; behind a gear (`ratios`) the joint turns less than that."""
    m, d, mid, gear = robot.model, mujoco.MjData(robot.model), middles(robot), ratios(robot)
    d.qpos[:] = robot.home
    d.qpos[robot.qadr] = mid
    linked(m, d.qpos)
    mujoco.mj_kinematics(m, d)
    R = d.xmat[robot.root].reshape(3, 3)                    # words are the robot's own: its front, its left
    out = []
    for i, j in enumerate(robot.joint):
        lo, hi = np.degrees(robot.range[i] - mid[i])
        most = round(30 / gear[i], 1)
        deg = most if hi > most - .1 else -most if lo < .1 - most else int(round(hi if hi >= -lo else lo))
        deg = int(deg) if deg == int(deg) else float(deg)
        own = m.jnt_bodyid[j]
        moves = [g for g in range(m.ngeom) if m.geom_bodyid[g] == own or robot._under(m, m.geom_bodyid[g], own)]
        solid = [g for g in moves if g in robot.solid] or moves
        feet = [f for f in robot.feet if f[0] == own or robot._under(m, f[0], own)]
        foot = min(feet[0][2], key=lambda g: lowest(m, d, g)) if len(feet) == 1 else None
        axis, at = R.T @ d.xaxis[j], d.xanchor[j]
        place = lambda g, k: R.T @ (d.geom_xpos[g] + d.geom_xmat[g].reshape(3, 3) @ (m.geom_aabb[g][:3] + m.geom_aabb[g][3:] * k) - at)
        flat = lambda p: p - axis * (axis @ p)              # what counts is the distance from the axis
        far = max((place(g, np.array(k) - 1) for g in ([foot] if len(feet) == 1 else solid) for k in np.ndindex(3, 3, 3)), key=lambda p: np.linalg.norm(flat(p)))
        what, p = "the foot" if len(feet) == 1 else "the far end", far
        if len(feet) == 1 and m.geom_type[foot] == G.mjGEOM_BOX:
            p = place(foot, np.zeros(3))
            if np.linalg.norm(flat(p)) < .6 * np.linalg.norm(flat(far)):         # an ankle: a flat foot tilts more than it travels
                o = flat(far - p)
                k = int(np.argmax(np.abs(o[:2])))
                what, p = f"the {('front', 'left')[k] if o[k] > 0 else ('back', 'right')[k]} edge of the foot", far
        q = np.zeros(4)
        mujoco.mju_axisAngle2Quat(q, axis, math.radians(deg))
        v = np.zeros(3)
        mujoco.mju_rotVecQuat(v, p, q)
        v = v - p
        order = np.argsort(-np.abs(v))
        words = [(("back", "forward"), ("right", "left"), ("down", "up"))[k][int(v[k] > 0)] for k in order if abs(v[k]) > .4 * abs(v[order[0]])]
        out.append((deg, f"{what} goes {' and '.join(words[:2])}"))
    return out


def either(names):
    """Uno, Nano, Mega or Pico"""
    names = [x for n in names for x in n.split(", ")]
    return " or ".join([", ".join(names[:-1])] * (len(names) > 1) + names[-1:])


def pins_for(n):
    """The boards that have pins for so many servos: name -> pins."""
    return {k: p for k, (_, p) in PINS.items() if len(p) >= n}


def pins_of(robot):
    """The boards that can move this robot from their own pins: name -> pins, joint 0 first. With `wiring` the one board that it names."""
    return {robot.wiring["board"]: robot.wiring["place"]} if robot.wiring and robot.wiring["board"] else pins_for(robot.nu)


def boards_of(robot):
    """How many PCA9685 its servos need."""
    return (max(robot.wiring["place"]) if robot.wiring and robot.wiring["how"] == "channel" else robot.nu - 1) // 16 + 1


def spare_analog(robot):
    """A pin that can measure the battery: A0, unless `wiring` has a servo there."""
    return next((f"A{i}" for i in range(4) if not robot.wiring or f"A{i}" not in robot.wiring["place"]), "A6")


def board_for(robot, asked=None):
    """What drives the servos: `pins` of the board itself or a `pca9685` servo board. None: servos on a bus, which need neither. `wiring` decides it, if there is one."""
    if robot.wiring:
        how, bus = robot.wiring["how"], bus_of(robot)[0] != "pwm"
        if bus != (how == "id"):
            raise Problem(f"wiring: it gives every servo a {how}, and the {robot.servos[robot.names[0]]['name']} " + ('sits on a serial bus, where it has an "id"' if bus else 'gets pulses, from a "pin" or a "channel"'))
        return dict(pin="pins", channel="pca9685", id=None)[how]
    if bus_of(robot)[0] != "pwm":
        return None
    if asked == "pins" and not pins_for(robot.nu):
        raise Problem(f"--board pins: no board that itwalks knows has pins for {robot.nu} servos (a Mega: {len(PINS['Mega'][1])}). Use --board pca9685")
    return asked or ("pins" if robot.nu <= 8 else "pca9685")


def plugs(robot, asked):
    """`board_for`, for what somebody typed after --board."""
    board = board_for(robot, asked)
    if robot.wiring and asked and asked != board:
        raise Problem(f"--board {asked}: `wiring` says something else, it gives every servo a {robot.wiring['how']}. Leave out one of the two")
    return board


def button_pin(robot, board, text, phone=False, imu=False):
    """A pin for --button, as the sketch writes it, and the boards on which it is not free: {board: why}."""
    m = re.fullmatch(r"(?i)\s*(?:gpio|gp|d|pin)?\s*(\d{1,2})\s*|\s*(a\d{1,2})\s*", str(text))
    if not m:
        raise Problem(f'--button {text}: name one pin, like 4 or A1')
    pin, no, pins = int(m[1]) if m[1] else m[2].upper(), {}, board_for(robot, board) == "pins"
    for k, (_, servos) in PINS.items():
        if phone and k != "ESP32" or pins and k not in pins_of(robot):
            continue
        servos = pins_of(robot)[k] if pins else servos
        if pins and pin in servos[:robot.nu]:
            no[k] = f"it moves {robot.names[servos.index(pin)]}"
        elif pin in BUSY[k][0] or pin in BUSY[k][1] and (imu or not pins):
            no[k] = "the board needs it for something else"
        else:
            no[k] = ""
    if all(no.values()):
        k = "ESP32" if phone else next(iter(no))
        free = [str(p) for p in PINS[k][1] if p not in BUSY[k][0] | BUSY[k][1] and not (pins and p in pins_of(robot)[k][:robot.nu])]
        raise Problem(f"--button {text}: that pin is not free on {'an ESP32' if phone else 'any of the boards'}. " + (f"Free on {'an ' if k == 'ESP32' else 'a '}{k}: {', '.join(free[:6])}" if free else "With --board pca9685 there are many"))
    return pin, {k: v for k, v in no.items() if v}
