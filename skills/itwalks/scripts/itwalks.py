#!/usr/bin/env python3
# /// script
# requires-python = ">=3.11"
# dependencies = ["mujoco==4.2.0", "numpy==2.4.6; python_version < '3.12'", "numpy==2.5.5; python_version >= '3.12'", "pillow==13.0.0"]
# ///
"""itwalks: describe a robot, and it learns to walk.  https://github.com/abdumutalipabay0/itwalks  (MIT)"""
from __future__ import annotations

import argparse
import os
import shlex
import sys
from pathlib import Path

if sys.version_info < (3, 11):
    sys.exit(f"itwalks needs Python 3.11 or newer; this is {sys.version.split()[0]}.\n"
             "Easiest: install uv (https://docs.astral.sh/uv) and run `uv run itwalks.py ...`: it fetches the right Python by itself.")

HERE = Path(__file__).resolve().parent


def not_whole(what):
    sys.exit(f"itwalks: {what}. The same with everything (needs git and uv, https://docs.astral.sh/uv):\n"
             f"  uvx --from git+https://github.com/abdumutalipabay0/itwalks itwalks {shlex.join(sys.argv[1:])}")


if not (HERE / "itwalks_core").is_dir():
    not_whole("this is itwalks.py alone, without the folder itwalks_core that belongs beside it")

if sys.platform.startswith("linux") and not os.environ.get("DISPLAY"):
    os.environ.setdefault("MUJOCO_GL", "egl")          # pictures without a screen

try:
    import mujoco
    import numpy  # noqa: F401              the parts need it; asked for here, so that one sentence says what is missing
except ImportError as e:
    sys.exit(f"itwalks needs mujoco, numpy and pillow ({e}).\n"
             f"  python3 -m venv .venv && .venv/bin/pip install --require-hashes -r {shlex.quote(str(HERE / 'requirements.txt'))}\nor run it with: uv run itwalks.py")
if int(mujoco.__version__.split(".")[0]) < 4:
    sys.exit(f'itwalks needs MuJoCo 4 or newer; this is {mujoco.__version__}. Run: pip install "mujoco>=4,<5"')

# The parts of the tool lie in itwalks_core/ beside this file. Python looks for them here, however this file was started: as a script, as an installed package, or loaded by a test.
# Among themselves they import with a dot. The name is ours alone, so nobody's core.py or walk.py is taken for them
sys.path.insert(0, str(HERE))
writes, sys.dont_write_bytecode = sys.dont_write_bytecode, True          # no __pycache__ in the skill: it may lie in somebody's repository, and saves less than a tenth of a second
try:
    from itwalks_core.basics import Problem
    from itwalks_core.cmd_diagnose import cmd_diagnose, yes_no
    from itwalks_core.cmd_exam import cmd_exam, cmd_motors, cmd_race
    from itwalks_core.cmd_limits import cmd_limits
    from itwalks_core.cmd_servo import cmd_servo
    from itwalks_core.cmd_walk import cmd_check, cmd_sketch, cmd_walk
    from itwalks_core.fault_finder import CAUSES, SYMPTOMS
    from itwalks_core.rules import HOT
    from itwalks_core.servo_table import SERVOS
except ImportError as e:
    if not (e.name or "").startswith("itwalks_core"):
        raise
    not_whole(f"the folder itwalks_core beside this file is not complete, or belongs to another version ({e})")
finally:
    del sys.path[0]
    sys.dont_write_bytecode = writes

__version__ = "0.3.0"


def __getattr__(name):
    """For tests and scripts that load this file: itwalks.load_robot, itwalks.EXAM and every other name of a part can be read here too.
    Who wants to replace one replaces it in the parts that use it, as tests/tool.py does."""
    for part in [m for k, m in sys.modules.items() if k.startswith("itwalks_core.")]:
        if name in vars(part) and not name.startswith("__"):
            return vars(part)[name]
    raise AttributeError(f"itwalks has no {name!r}")


def main(argv=None):
    # some of the thousands of bad gaits make the physics explode; they score zero, nobody needs a warning about each
    mujoco.set_mju_user_warning(lambda message: None)
    def whole(least):
        def read(text):
            if not text.isdigit() or int(text) < least:
                raise argparse.ArgumentTypeError(f"{text!r}: a whole number, at least {least}")
            return int(text)
        return read
    p = argparse.ArgumentParser(prog="itwalks", description="Describe a robot, and it learns to walk.")
    p.add_argument("--version", action="version", version=__version__)
    sub = p.add_subparsers(dest="cmd", required=True)
    servo_file = lambda q: q.add_argument("--servos", metavar="FILE.json", help='one servo per joint, for a .xml or .urdf: {"FL_hip": "MG996R", "*_knee": {"name": "MG996R", "ratio": 2}}. ratio: turns of the servo for one turn of the joint')
    pose = lambda q: q.add_argument("--stand", metavar="POSE", help='how it stands, for a .urdf or a .xml that does not say it: "*knee*=9, *hip*=43", in degrees as its joints count them. Without it: the keyframe of the file, else all joints at 0')
    wires = lambda q: q.add_argument("--wiring", metavar="FILE.json", help='how a robot is wired that is put together already, for a .xml or .urdf: {"board": "Nano", "joints": {"FL_hip": {"pin": 2, "direction": 1, "pulse": 1500, "at": 0}, ...}}. In a robot.json it is the key `wiring`')
    board = lambda q: (q.add_argument("--board", choices=("pins", "pca9685"), help="what the servos plug into: the pins of an Uno, Nano, Mega, ESP32 or Pico, or a PCA9685 servo board (default: pins for up to 8 servos)"),
                       q.add_argument("--phone", action="store_true", help="steer from a phone: the program is for an ESP32, which opens its own WiFi with one page of buttons. Not yet tried on a real ESP32"),
                       q.add_argument("--button", metavar="PIN", help="a push button between this pin and ground: a press, and it walks for 10 seconds; a press while it walks, and it stops"))
    scale = lambda q: q.add_argument("--weigh", type=float, metavar="GRAMS", help="what the whole robot weighs on a kitchen scale, battery included. What the drawing has too little or too much is counted in the trunk")
    battery = lambda q: q.add_argument("--power", metavar="WHAT", help='what feeds the servos, like "4 AA NiMH" or "2S LiPo 2200 mAh, 6 V 10 A BEC": the walk pulls its volts down, and the servos get weaker with them')
    for name, fn, text in (("check", cmd_check, "draw the robot from four sides and look for mistakes"),
                           ("limits", cmd_limits, "how heavy it may be on a servo, for several leg lengths, and how many amps: seconds, no training"),
                           ("diagnose", cmd_diagnose, "a built robot sinks, shakes, resets, gets hot or falls: what to look at first, how to test it, and what to ask next"),
                           ("walk", cmd_walk, "learn to walk, test it, write video, 3D page, Arduino sketch and report: 35 seconds to 14 minutes, two legs take longest"),
                           ("sketch", cmd_sketch, "write the program for the board again, from the robot and its gait.json: seconds, no search and no exam"),
                           ("servo", cmd_servo, "look a servo up in the table: strength, volts, amps and where each number comes from"),
                           ("motors", cmd_motors, "find the smallest servo this robot walks with"),
                           ("exam", cmd_exam, "test any robot with any controller: exam robot.xml controller.py --servo MG90S"),
                           ("race", cmd_race, "put several walks side by side in one 3D page")):
        q = sub.add_parser(name, help=text, description=text[:1].upper() + text[1:] + ".")
        q.set_defaults(fn=fn)
        if name == "servo":
            q.add_argument("text", help='a name or a part of it, a strength like "20kg", or your own test like "MG996R 600 g at 10 cm"')
            q.add_argument("--json", action="store_true", help="print all numbers and sources as JSON")
            q.add_argument("--test-sketch", action="store_true", help="write a small program that lifts a bottle of water with one servo, and say how to weigh: so you know yours before you design anything")
            q.add_argument("--board", choices=("pins", "pca9685"), help="for --test-sketch: the servo on a pin of the board (default), or on a PCA9685 servo board")
            q.add_argument("-o", "--out", help="for --test-sketch: the folder to write into (default: this one)")
            q.add_argument("--model", action="store_true", help="the servo for a simulation of your own: torque, speed, inertia, play, delay, each with where it comes from")
            continue
        if name not in ("limits", "diagnose"):               # they write nothing
            q.add_argument("-o", "--out", help="a folder for the 3D page, the video and the numbers, or a FILE.json for the numbers alone" if name == "exam" else "a folder for the picture, or a FILE.png" if name == "check" else "the folder to write into" if name == "walk" else "the folder to write into (default: that of the gait.json)" if name == "sketch" else "where to write")
        if name == "race":
            q.add_argument("runs", nargs="+", help="output folders of `walk`")
            q.add_argument("--title")
            continue
        q.add_argument("robot", help="robot.json, MuJoCo .xml, .urdf, or a built-in name such as crab", **(dict(nargs="?") if name == "diagnose" else {}))
        if name in ("check", "walk", "exam", "sketch"):
            wires(q)
        if name == "sketch":
            q.add_argument("gait", help="the gait.json that `walk` wrote for this robot")
            q.add_argument("--servo", help="the servo in every joint, for a .xml or .urdf")
            servo_file(q)
            pose(q)
            battery(q)
            board(q)
            continue
        if name == "exam":
            q.add_argument("controller", help="a .py with act(t), act(t, qpos, qvel) or act(t, qpos, qvel, forward=1, turn=0) -> {joint: angle} or a list, in radians, 50 times a second; or a controller.py or gait.json of this tool")
            q.add_argument("--servo", help='the servo in every joint: a name, the numbers of its data sheet like "20 kg cm, 11.1 rad/s, 68 g, 12 V", or your own test like "MG90S 450 g at 4 cm". Names: ' + ", ".join(SERVOS))
            servo_file(q)
            pose(q)
            battery(q)
            scale(q)
            q.add_argument("--trust", action="store_true", help="run a controller that is a .py file. It gets the rights that you have, and there is no sandbox: read a stranger's file first. A gait.json needs no trust, it holds only numbers")
            q.add_argument("--keep-servo", action="store_true", help="believe the torques and speeds in the file")
            q.add_argument("--json", action="store_true", help="print everything as JSON instead of the table")
            q.add_argument("--threads", type=whole(1))
            continue
        if name in ("limits", "diagnose"):
            q.add_argument("--servo", help='a name from the table, a strength like "20kg", or your own test like "MG996R 600 g at 10 cm"' + ('; several to compare: "SG90, MG90S, MG996R"' if name == "limits" else ""))
            q.add_argument("--weight", type=float, metavar="KG", help="what the whole robot weighs, battery and servos included")
            q.add_argument("--leg", type=float, metavar="M", help="length of one leg in meters: upper plus lower leg")
            q.add_argument("--feet", type=float, metavar="M", help="for legs out to the side (hexapod, spider): how far a foot stands from the servo that lifts its leg, along the floor, in meters")
            if name == "limits":
                q.add_argument("--carry", type=float, metavar="KG", help="what it should carry, on top of the robot's own weight")
                q.add_argument("--count", type=int, metavar="N", help="how many of the servos this supply feeds, if there is one supply for each half of them")
            q.add_argument("--power", metavar="WHAT", help='what feeds the servos and what sits between: "4 AA", "2S LiPo 2200 mAh 25C, 5 A buck", "two 18650", "5 V 3 A adapter"')
            q.add_argument("--json", action="store_true", help="print everything as JSON")
            q.add_argument("--threads", type=whole(1))
            if name == "diagnose":
                q.add_argument("--symptom", required=True, metavar="WHAT", help=", ".join(SYMPTOMS) + '; or in the person\'s words: "collapses", "jitters", "brownout", "gets hot", "can\'t stand up"')
                q.add_argument("--count", type=int, metavar="N", help="how many servos the supply feeds, if not as many as the body has")
                for flag, what in (("rest", "at a servo plug, robot switched on, no load on the legs"), ("standing", "at the same plug while it stands or tries to"), ("battery", "at the battery at that same moment")):
                    q.add_argument(f"--volts-{flag}", type=float, metavar="V", help="measured " + what)
                for flag, what in (("lifted-ok", "held in the air, do all legs move as they should?"), ("touch-stops", "does the shaking stop when somebody holds the leg lightly?"),
                                   ("swap-follows", "two equal servos swapped: did the fault move along with the servo?"), ("alone-ok", "does the bad servo work well when it is the only one plugged in?"),
                                   ("brain-ok", "with its own power, does the controller keep running while the servos move?"), ("at-once", "did it smoke or get hot the moment the battery was plugged in?")):
                    q.add_argument(f"--{flag}", type=yes_no, metavar="yes|no", help=what)
                q.add_argument("--tried", action="append", metavar="CAUSE", help="what they changed already without success: --tried regulator. Causes: " + ", ".join(CAUSES))
                q.add_argument("--skip", action="append", metavar="QUESTION", help="a question that nobody can answer, by its option: --skip volts-standing. It is not asked again")
            continue
        q.add_argument("--terrain", default="flat", help="flat, slope:DEG, stairs:HEIGHT_M, rough:HEIGHT_M")
        q.add_argument("--threads", type=whole(1))
        if name != "motors":
            q.add_argument("--servo", help='use this servo in every joint: a name, or numbers like "20 kg cm, 11.1 rad/s, 68 g, 12 V". Names: ' + ", ".join(SERVOS))
            servo_file(q)
            q.add_argument("--servo-test", metavar="WHAT", help='what your own servo lifted, like "300 g at 4 cm": replaces the torque in our table')
        if name == "motors":
            q.add_argument("--servos", metavar="NAMES", help="which servos to try, like \"SG90,MG90S,MG996R\", or all. Without it: at most eight that people really use and that can hold this robot")
        if name != "check":
            q.add_argument("--walks", type=whole(1), help="how many walks to try (default 10000, or 24000 for fewer than four feet)")
            q.add_argument("--seed", type=whole(0), default=0)
            q.add_argument("--start", help="begin from this gait.json")
            g = q.add_mutually_exclusive_group()
            g.add_argument("--imu", action="store_true", help="let the gait use a motion sensor (default for 2 feet)")
            g.add_argument("--no-imu", action="store_true", help="never use one")
        if name in ("walk", "check"):
            pose(q)
            battery(q)
            scale(q)
            q.add_argument("--leg", type=float, metavar="M", help="for a robot.json: other legs, so long, upper plus lower leg, in meters")
            q.add_argument("--feet", type=float, metavar="M", help="for a robot.json with legs out to the side: how far the feet stand from the servo that lifts the leg, along the floor, in meters")
        if name == "walk":
            board(q)
            q.add_argument("--no-video", action="store_true")
            q.add_argument("--no-steer", action="store_true", help="do not learn to turn, go back and step sideways")
            q.add_argument("--once", action="store_true", help="do not practise longer when it fails")
            q.add_argument("--max-load", type=float, default=HOT, metavar="SHARE",
                           help=f"average torque a servo may use, as a share of stall torque (default {HOT}; 1 = go all out, servos will overheat)")
    a = p.parse_args(argv)
    junk = Path("MUJOCO_LOG.TXT")             # MuJoCo drops this where you stand when a trial gait blows up
    keep = junk.exists()
    try:
        return a.fn(a)
    except Problem as e:
        print(f"itwalks: {e}", file=sys.stderr)
        return 2
    except KeyboardInterrupt:
        print("\nitwalks: stopped. A folder that it had begun is not complete.", file=sys.stderr)
        return 130
    finally:
        if not keep and junk.exists():
            junk.unlink()


if __name__ == "__main__":
    sys.exit(main())
