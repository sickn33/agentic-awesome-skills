"""What a walk leaves for MuJoCo: robot.xml with its shapes, and controller.py, which plays the gait without itwalks.
The program for a real board is written in sketch.py."""
from __future__ import annotations

import json
import math
import shutil
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np

from .gait import steers
from .rules import WAVES

CONTROLLER = '''"""{name}: the gait found by itwalks, as plain numpy. All angles in radians.

    act(t, qpos, qvel, {takes}) -> {{joint: angle}}

Call it 50 times a second with the time in seconds. It starts from the standing pose, whatever t it first gets. qpos and qvel are
those of robot.xml; this gait {reads}.
forward: 1 = full speed, 0 = stand still, -1 = back. side: 1 = left, -1 = right. turn: 1 = left, -1 = right. {can}

In MuJoCo, without names, and with go=0 to stand still, so that forward=0 can also mean stepping on the spot:

    model = mujoco.MjModel.from_xml_path("robot.xml"); data = mujoco.MjData(model)
    mujoco.mj_resetDataKeyframe(model, data, 0)
    c = Controller(model); data.ctrl[:] = c.act(model, data)
"""
import numpy as np

JOINTS = {names}
FREQ = {freq!r}      # steps per second
HOME = np.array({home})      # the standing pose
LOW, HIGH = np.array([{lo},
                      {hi}])
GAIT = np.array({gait})      # offset, sin, cos, sin 2a, cos 2a; one column per joint
STEER = {steer}      # what forward - 1, side and turn add to GAIT
BACK = {back!r}     # how hard it may go backwards
FEEDBACK = np.array({fb})   # per joint: roll, pitch, heading, and their rates / 10
YAW0, QADR, VADR = {yaw!r}, {qadr}, {vadr}


class Controller:
    def __init__(self, model=None):
        self.k, self.stick, self.ref = 0, np.array([1.0, 0, 0, 1]), 0.0

    def act(self, model, data, forward=1, side=0, turn=0, go=1):
        self.k += 1
        return self.targets((self.k - 1) * 0.02, data.qpos, data.qvel, forward, side, turn, go)

    def targets(self, t, qpos, qvel, forward=1, side=0, turn=0, go=1, dt=0.02):
        """t: seconds since the first step. dt: since the last one."""
        want = np.array([np.clip(forward, -BACK, 1), np.clip(side, -1, 1), np.clip(turn, -1, 1), float(bool(go))])
        self.stick += np.clip(want - self.stick, -2.5 * dt, 2.5 * dt)       # a command takes effect over 0.4 s
        v, s, r, on = self.stick
        e = np.array([v - 1, s, r * (1 - 0.6 * abs(v))])            # turns less sharply while it also walks
        a = 2 * np.pi * FREQ * t
        W = GAIT if STEER is None else GAIT + np.tensordot(e, STEER, 1)
        u = HOME + min(1, t / 0.4) * on * (np.array([1, np.sin(a), np.cos(a), np.sin(2 * a), np.cos(2 * a)]) @ W)
        if FEEDBACK.any():
            w, x, y, z = qpos[QADR + 3:QADR + 7]
            c, s = np.cos(YAW0 / 2), -np.sin(YAW0 / 2)
            w, x, y, z = w * c - z * s, x * c + y * s, y * c - x * s, w * s + z * c
            roll = np.arctan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y))
            pitch = np.arcsin(np.clip(2 * (w * y - z * x), -1, 1))
            yaw = np.arctan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z))
            if STEER is not None and abs(e[2]) > 0.02:
                self.ref = yaw                                      # while it turns, any heading is the right one
            yaw = (yaw - self.ref + np.pi) % (2 * np.pi) - np.pi
            g = qvel[VADR + 3:VADR + 6]
            c, s = np.cos(YAW0), np.sin(YAW0)
            sig = np.array([roll, pitch, yaw, (c * g[0] - s * g[1]) / 10, (s * g[0] + c * g[1]) / 10, g[2] / 10])
            u = u + FEEDBACK @ np.clip(sig, -1, 1)
        return np.clip(u, LOW, HIGH)


_walk, _t, _last, _going = None, 0.0, 0.0, False


def act(t, qpos, qvel, {takes}):
    global _walk, _t, _last, _going
    if _walk is None or t < _last:                  # the first call, or the clock was set back: a new start
        _walk, _t, _last, _going = Controller(), 0.0, t, False
        _walk.stick[3] = 0
    dt, _last = min(t - _last, 0.1), t              # after a pause it goes on where it was
    go = any(({asked}))
    if _going:
        _t += dt
    elif go:                                        # until it is told to walk for the first time it just stands
        _going, _walk.stick[3], dt = True, 1, 0.02
    u = _walk.targets(_t, qpos, qvel, {passes}, go=go, dt=dt * _going)
    return {{n: float(x) for n, x in zip(JOINTS, u)}}
'''


def nums(a):
    return ", ".join(f"{float(v):.4f}" for v in a)


def controller(robot, gait):
    r = lambda a: json.dumps(np.round(np.array(a, float), 5).tolist())
    dr = steers(gait)
    if dr:
        cannot = [v for k, v in (("back", "go backwards"), ("side", "step sideways"), ("turn", "turn")) if not dr[k]]
        can = f"This robot did not learn to {' or '.join(cannot)}." if cannot else "It learned all of these."
    else:
        can = "This robot only walks forward and stops."
    more = [k for k in ("side", "turn") if dr and dr[k]]       # act() takes only what the robot can do: `exam` tests turning by the name
    back = float(dr["back"]) if dr else 0.0
    return CONTROLLER.format(name=robot.name, freq=round(gait["freq"], 5), home=r(robot.home[robot.qadr]), gait=r([gait[k] for k in WAVES]),
                             lo=r(robot.range[:, 0]), hi=r(robot.range[:, 1]), names=json.dumps(robot.names, ensure_ascii=False),
                             steer=f"np.array({r(dr['waves'])})" if dr else None, back=back, can=can,
                             takes=", ".join(["forward=1", *(f"{k}=0" for k in more)]), passes=", ".join(["forward", *(f"{k}={k}" for k in more)]),
                             asked=", ".join(["forward > 0" if not back else "forward", *more]) + "," * (not more),
                             reads="uses the tilt and the turning rates in them" if np.any(gait["fb"]) else "does not read them",
                             fb=r(gait["fb"]), qadr=int(robot.fq), vadr=int(robot.fv), yaw=round(math.atan2(robot.R0[1, 0], robot.R0[0, 0]), 5))


def drawings(robot):
    """The shape files that go into mesh/ beside robot.xml. -> their folder now, {name there: the file, or its bytes if `mend` took it out of a URDF}"""
    s = robot.spec
    d = (Path(robot.source).resolve().parent if not isinstance(robot.source, dict) else Path(".")) / (s.meshdir or ".")
    if s.assets:
        return d, {x.file: s.assets[x.file] for x in s.meshes}
    used = sorted({d / x.file for x in s.meshes if x.file})
    return d, {f.name if sum(g.name == f.name for g in used) == 1 else f"{k}-{f.name}": f for k, f in enumerate(used)}


def export_xml(robot, path):
    s = robot.spec
    if not list(s.keys):
        for a in s.actuators:
            lo, hi = robot.range[robot.names.index(a.target)]
            a.ctrllimited, a.ctrlrange = 1, [lo, hi]
        s.add_key(name="home", qpos=robot.home, ctrl=robot.home[robot.qadr])
        s.compile()
    xml = s.to_xml()
    if s.meshes:                                                 # changed in the text: with other paths in the spec MuJoCo would look for the drawings there, beside the old file
        (d, files), here, root = drawings(robot), Path(path).parent / "mesh", ET.fromstring(xml)       # they come along, so that the folder can be sent to somebody and names no place on this computer
        there = bool(s.assets) or all(f.is_file() for f in files.values())
        if there:
            here.mkdir(parents=True, exist_ok=True)
        if s.assets:
            for n, raw in files.items():
                (here / n).write_bytes(raw)
        elif there:
            names = {f: n for n, f in files.items()}
            for f, n in names.items():
                if f.resolve() != (here / n).resolve():
                    shutil.copyfile(f, here / n)
            for x in root.iter("mesh"):
                if x.get("file"):
                    x.set("file", names[d / x.get("file")])
        root.find("compiler").set("meshdir", "mesh" if there else str(d))
        xml = ET.tostring(root, encoding="unicode")
    head, rest = xml.split("\n", 1)
    Path(path).write_text(head + """
  <!-- Written by itwalks. How a servo is modelled: actuator forcerange = stall torque; joint damping = stall torque / no-load speed,
       so the torque that reaches the leg falls with speed and is zero at the no-load speed. -->
""" + rest, encoding="utf-8")
