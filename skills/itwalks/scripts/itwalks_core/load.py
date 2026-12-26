"""Opens the robot that somebody named: a file, or one that comes along (`crab`, `dog8`), with the servo, weight and legs they asked for.
What a robot is, stands in robot.py."""
from __future__ import annotations

import copy
import json
import re
from pathlib import Path

from .basics import Problem, few
from .body import feet_at, fits_scale, heavier_trunk, leg_length, longer_legs, spread, upper_lower, weighed_says, with_legs
from .files import HERE, alone
from .foreign import unweighed
from .robot import Robot
from .robot_json import with_servo
from .urdf import xacro_says
from .wiring import wired

ON_PAGE = {"dog": "dog12", "hexapod": "hexapod18"}       # built-in bodies that have another name in the links of the page


def load_robot(ref, terrain="flat", servo_name=None, test=None, stand=None, wiring=None, weigh=None, leg=None, feet=None):
    """wiring: a FILE.json with what a robot.json has in its key `wiring`."""
    if wiring:
        if Path(ref).suffix.lower() not in (".xml", ".urdf", ".mjcf"):
            raise Problem("--wiring is for a .xml or .urdf. A robot.json has the key `wiring` for it")
        return wired(load_robot(ref, terrain, servo_name, test, stand, None, weigh, leg, feet), wiring)
    p, legs = Path(ref), None
    if (leg or feet) and p.is_file() and p.suffix != ".json":
        raise Problem("--leg and --feet are for a robot.json. In a MuJoCo or URDF file it is not clear what is leg: change it there")
    if stand and (not p.is_file() or p.suffix == ".json"):
        raise Problem("--stand is for a .xml or .urdf. A robot.json is drawn in its standing pose")
    if not p.is_file():                 # a folder called `dog` must not hide the built-in dog
        ref = next((ours for ours, theirs in ON_PAGE.items() if theirs == str(ref).lower()), ref)
        legs = re.fullmatch(r"(.+)-(\d+)legs", str(ref))
        built = HERE.parent / "robots" / f"{legs[1] if legs else ref}.json"
        if not built.exists():
            names = sorted(q.stem for q in (HERE.parent / "robots").glob("*.json"))
            if not names:
                raise Problem(f"no file {ref!r}") if p.suffix else alone(f"no file {ref!r} and no built-in robots")
            raise Problem(f"no file {ref!r}. Built-in robots: {', '.join(names)}; with another number of legs: spider-4legs")
        p = built
    if p.suffix == ".json":
        try:
            src = json.loads(p.read_text(encoding="utf-8-sig"))
        except ValueError as e:
            raise Problem(f"{p}: not valid JSON: {e}")
        if legs:
            src = {**with_legs(src, int(legs[2]) / 2), "name": str(ref)}
        if test:
            src.update({"servo_test": test}, **({"servo": servo_name} if servo_name else {}))
        try:
            Robot(src) if weigh or leg or feet else None               # its mistakes come first
            src, says = changed(src, servo_name, weigh, leg, feet)
            r = Robot(src, terrain, servo_name)
            r.weighed, r.changed = says, bool(weigh or leg or feet)
            return r
        except (ValueError, KeyError, TypeError) as e:
            raise Problem(f"{p}: {e}")
    if p.suffix.lower() in (".xml", ".urdf", ".mjcf"):
        try:
            if test and not servo_name:
                raise Problem("--servo-test also needs --servo: which servo did you test?")
            return Robot(str(p), terrain, {"name": servo_name, "test": test} if test else servo_name, stand=stand, weigh=weigh)
        except ValueError as e:
            raise cannot_read(p, e)
    raise Problem(xacro_says(p) if p.suffix.lower() == ".xacro" else f"{p}: need a robot .json, a MuJoCo .xml or a .urdf")


def cannot_read(path, e):
    """What MuJoCo says about a file it cannot read, and what to do about it."""
    if "mass and inertia of moving bodies" in str(e):
        none = unweighed(path)
        return Problem(f"{path}: " + (f"{len(none)} moving part{'s have' if len(none) > 1 else ' has'} no weight ({few(none)})." if none else "a moving part has no weight, or its inertia is zero.") + f" Write both into the file: the weight in kg, with the servos, screws and cells that sit on the part. ({str(e).splitlines()[-1]})")
    return Problem(f"{path}: MuJoCo cannot read it: {e}")


def call_it(robot, path):
    """A robot.xml is called as it calls itself (model="..."), else like its folder: that says more than "robot"."""
    if robot.name == "robot" and Path(path).is_file():
        own = re.sub(r"[^\w-]+", "-", robot.spec.modelname or "").strip("-")[:40]
        robot.name = own if own.lower() not in ("", "mujoco-model", "robot", "model", "scene") else re.sub(r"[^\w-]+", "-", Path(path).resolve().parent.name).strip("-") or robot.name


def changed(source, servo_name=None, weigh=None, leg=None, feet=None):
    """A robot.json with other legs or another weight, as --leg, --feet (m) and --weigh (kg) ask for. Also what to say about the weight."""
    known = [("--leg", leg, .01, 2, "--leg is in meters, upper plus lower leg: 9 cm is 0.09"), ("--feet", feet, .005, 1.5, "--feet is in meters: 8 cm is 0.08")]
    for _, v, least, most, what in known:
        if v is not None and not least < v < most:
            raise Problem(f"{what}, got {v:g}")
    if feet and not spread(source):
        raise Problem("--feet is for legs that stand out to the side: hexapods, spiders, crab, lizard. This one has its legs under the body: give --leg")
    if leg:
        source = longer_legs(source, leg / upper_lower(source))
    if feet:
        source = feet_at(source, feet)
    if not weigh:
        return source, ""
    source = with_servo(source, servo_name) if servo_name else source                        # it was weighed with these
    drawn, twice = Robot(source).mass, Robot(heavier_trunk(source, 2)).mass
    return heavier_trunk(source, fits_scale(weigh, drawn, twice - drawn) / (twice - drawn)), weighed_says(weigh, drawn)


def sized(source, servo_name=None, total=None, leg=None):
    """A robot.json as somebody describes it: this servo everywhere, this total weight (kg), this leg length (m). Also returns what servos and legs alone
    weigh if that is more than the total, else None: then the trunk weighs next to nothing."""
    r = with_servo(source, servo_name) if servo_name else copy.deepcopy(source)
    if leg:
        r = longer_legs(r, leg / leg_length(r))
    if not total:
        return r, None
    now = Robot(r)
    trunk = Robot(heavier_trunk(r, 2)).mass - now.mass       # what gets heavier: not the decoration, and a battery drawn as decoration weighs something too
    bare = now.mass - trunk
    return heavier_trunk(r, max(total - bare, .001) / trunk), bare if total < bare else None
