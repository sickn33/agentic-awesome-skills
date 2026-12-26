"""robot.json, our own way to describe a robot: checks it and builds the MuJoCo model from it.
Files that other people drew are read in urdf.py and foreign.py; how one robot.json becomes another one, with longer legs say, stands in body.py."""
from __future__ import annotations

import json
import math

import mujoco
import numpy as np

from .basics import Problem
from .rules import G, PRINTED
from .servos import plain, servo, spellings

AXES = {"roll": (1, 0, 0), "pitch": (0, 1, 0), "yaw": (0, 0, 1), "x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}
TRAVEL = {"forward": 0, "left": -90, "right": 90, "backward": 180}
SHAPES = {"box": G.mjGEOM_BOX, "sphere": G.mjGEOM_SPHERE, "capsule": G.mjGEOM_CAPSULE,
          "cylinder": G.mjGEOM_CYLINDER, "ellipsoid": G.mjGEOM_ELLIPSOID}
SHAPE = {"shape", "size", "at", "rotate", "radius", "length", "width", "from", "to", "mass", "density", "color", "ghost", "name", "about"}
LIMB = {"name", "links", "mirror", "on", "at", "color", "servo", "about"}
LINK = SHAPE | {"axis", "range", "servo", "foot", "extra"}


def rgba(c, default=(.85, .85, .87)):
    if c is None:
        return [*default, 1]
    if isinstance(c, str) and c.startswith("#") and len(c) == 7:
        return [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)] + [1]
    raise Problem(f"color must look like #rrggbb, got {c!r}")


def vec(v, what, n=3):
    if not (isinstance(v, (list, tuple)) and len(v) == n and all(isinstance(x, (int, float)) for x in v)):
        raise Problem(f"{what} must be {n} numbers in meters, got {v!r}")
    return np.array(v, float)


def known_keys(d, allowed, where):
    """A misspelled `mass` would otherwise be a wrong robot with a right verdict."""
    if not isinstance(d, dict):
        raise Problem(f"{where}: expected {{...}}, got {d!r}")
    if set(d) - allowed:
        raise Problem(f"{where}: unknown key(s) {sorted(set(d) - allowed)}; it can have {sorted(allowed)}")
    for k in ("mirror", "ghost"):
        if not isinstance(d.get(k, False), bool):
            raise Problem(f"{where}: {k} must be true or false without quotes, got {d[k]!r}")


def add_shape(body, s, where, color, flip=1.0, collide=True):
    """One solid. Sizes are full lengths in meters; a capsule/cylinder may run `from` -> `to`."""
    kind = s.get("shape", "capsule" if "to" in s else "box")
    if kind not in SHAPES:
        raise Problem(f"{where}: unknown shape {kind!r}. Known: {', '.join(SHAPES)}")
    g = body.add_geom(type=SHAPES[kind], rgba=rgba(s.get("color"), color[:3]))
    m = np.array([1, flip, 1.0])
    if "to" in s:
        a, b = vec(s.get("from", [0, 0, 0]), where) * m, vec(s["to"], where) * m
        if np.linalg.norm(b - a) < 1e-4:
            raise Problem(f"{where}: `from` and `to` are the same point")
        r = float(s.get("radius", .01))
        if kind == "box":
            d = b - a
            w = s.get("width", 2 * r)
            g.pos, g.size = (a + b) / 2, [w / 2, r, np.linalg.norm(d) / 2]
            q = np.zeros(4)
            mujoco.mju_quatZ2Vec(q, d / np.linalg.norm(d))
            g.quat = q
        else:
            g.fromto, g.size = [*a, *b], [r, 0, 0]
    else:
        g.pos = vec(s.get("at", [0, 0, 0]), where) * m
        if kind == "sphere":
            g.size = [float(s.get("radius", .02)), 0, 0]
        elif kind in ("capsule", "cylinder"):
            g.size = [float(s.get("radius", .01)), float(s.get("length", .05)) / 2, 0]
        else:
            g.size = vec(s.get("size"), f"{where} size") / 2
        if "rotate" in s:
            e = np.radians(vec(s["rotate"], f"{where} rotate")) * [flip, 1, flip]
            q = np.zeros(4)
            mujoco.mju_euler2Quat(q, e, "XYZ")
            g.quat = q
    if "mass" in s:
        g.mass = float(s["mass"])
    else:
        g.density = float(s.get("density", PRINTED))
    if not collide or s.get("ghost"):
        g.contype = g.conaffinity = 0
        g.group = 1
        if "mass" not in s:
            g.density = 50
    else:
        g.contype, g.conaffinity = 1, 0
    return g


def add_servo(parent, pos, sv, axis):
    """The servo sits in the parent part, at the joint."""
    g = parent.add_geom(type=G.mjGEOM_BOX, pos=pos, size=np.array(sv["size"]) / 2, mass=sv["mass"],
                        rgba=[.13, .14, .17, 1], contype=0, conaffinity=0, group=1)
    if abs(axis[1]) < .5:                     # keep the long side in the plane of the limb
        q = np.zeros(4)
        mujoco.mju_axisAngle2Quat(q, np.array([0, 0, 1.0]), math.pi / 2)
        g.quat = q


def build_spec(robot):
    """robot.json -> MjSpec. Every part is written in the robot's own frame, in its standing pose:
    x forward, y left, z up. No part has a rotated frame, so there is none to get wrong."""
    known = {"name", "servo", "body", "limbs", "color", "travel", "about", "wiring"}
    if set(robot) - known:
        raise Problem(f"unknown key(s) {sorted(set(robot) - known)}; a robot has {sorted(known)}")
    if not robot.get("body") or not robot.get("limbs"):
        raise Problem("a robot needs `body` (list of shapes) and `limbs` (list)")
    color = rgba(robot.get("color"), (.93, .45, .22))
    dflt = robot.get("servo", "MG996R")
    s = mujoco.MjSpec()
    s.compiler.degree = False
    s.modelname = robot.get("name", "robot")
    root = s.worldbody.add_body(name="base")
    if robot.get("travel", "forward") not in TRAVEL:
        raise Problem(f"travel must be one of {', '.join(TRAVEL)}")
    yaw = math.radians(TRAVEL[robot.get("travel", "forward")])
    root.quat = [math.cos(yaw / 2), 0, 0, math.sin(yaw / 2)]
    root.add_freejoint(name="free")
    for i, sh in enumerate(robot["body"]):
        known_keys(sh, SHAPE, f"body[{i}]")
        add_shape(root, sh, f"body[{i}]", color)
    bodies, meta = {}, []
    for li, limb in enumerate(robot["limbs"]):
        known_keys(limb, LIMB, f"limbs[{li}]")
        name = limb.get("name", f"limb{li}")
        links = limb.get("links")
        if not links:
            raise Problem(f"limb {name!r} needs `links`")
        for side, flip in (("L", 1.0), ("R", -1.0)) if limb.get("mirror") else (("", 1.0),):
            on = limb.get("on")
            parent, pname = root, "base"
            if on:
                pname = on if on in bodies else on + (side and "_" + side)
                if pname not in bodies:
                    raise Problem(f"limb {name!r} sits on {on!r}, which is not an earlier link. "
                                  f"Links so far: {', '.join(bodies) or 'none'}")
                parent = bodies[pname]
            pos = vec(limb.get("at", [0, 0, 0]), f"limb {name} at") * [1, flip, 1]
            col = rgba(limb.get("color"), color[:3])
            for k, ln in enumerate(links):
                where = f"limb {name} link {k}"
                known_keys(ln, LINK, where)
                ax = ln.get("axis", "pitch")
                ax = np.array(AXES[ax] if isinstance(ax, str) and ax in AXES else vec(ax, f"{where} axis"), float)
                if np.linalg.norm(ax) < 1e-6:
                    raise Problem(f"{where}: axis must not be [0, 0, 0]")
                ax = ax / np.linalg.norm(ax) * ([-1, 1, -1] if flip < 0 else [1, 1, 1])
                sv = servo(ln.get("servo", limb.get("servo", dflt)))
                add_servo(parent, pos, sv, ax)
                bname = f"{name}{k}" + (side and "_" + side)
                if bname in bodies:
                    raise Problem(f"two limbs are named {name!r}; give each its own name")
                b = parent.add_body(name=bname, pos=pos)
                rng = ln.get("range", [-60, 60])
                rng = np.radians(vec(rng, f"{where} range (degrees)", 2))
                if not rng[0] <= 0 <= rng[1]:
                    raise Problem(f"{where}: range must include 0, the pose as drawn")
                b.add_joint(name=bname, axis=ax, range=rng, limited=1)
                if "to" in ln:
                    add_shape(b, {**ln, "shape": ln.get("shape", "capsule"), "color": ln.get("color")}, where, col, flip)
                    pos = vec(ln["to"], f"{where} to") * [1, flip, 1]
                else:
                    pos = np.zeros(3)
                for sh in ln.get("extra", []) + ([ln["foot"]] if "foot" in ln else []):
                    known_keys(sh, SHAPE, f"{where} foot or extra")
                    sh = dict(sh)
                    if "at" not in sh and "to" not in sh:
                        sh["at"] = list(pos * [1, flip, 1])
                    add_shape(b, sh, f"{where} extra", col, flip)
                if "to" not in ln and not ln.get("extra") and "foot" not in ln:
                    # two servos stacked at one point: a bracket
                    b.add_geom(type=G.mjGEOM_SPHERE, size=[.008, 0, 0], mass=.005, contype=0, conaffinity=0,
                               group=1, rgba=[.13, .14, .17, 1])
                bodies[bname], parent = b, b
                meta.append((bname, sv))
    return s, dict(meta), (0, 2)


def with_servo(source, servo_name):
    """The robot.json with this servo in every joint."""
    r = json.loads(json.dumps(source))
    if spellings().get(plain(servo_name)) != spellings().get(plain(r.get("servo", "MG996R")), 0):
        r.pop("servo_test", None)                  # the test was made with the other servo
    r["servo"] = servo_name
    for l in r["limbs"]:
        l.pop("servo", None)
        for k in l.get("links", []):
            k.pop("servo", None)
    return r
